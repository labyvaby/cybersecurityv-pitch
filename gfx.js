// Быстрая отрисовка сцен: те же команды, что у canvas 2D (path, fill, stroke, градиенты), но весь кадр
// собирается в один массив треугольников и точек и уходит видеокарте за один вызов WebGL.
// Обычный canvas обрабатывает каждую грань и линию отдельно, и на встроенной графике это 11–20 кадров в секунду.
// Поддержано только то, чем пользуются сцены. Без WebGL Gfx() вернёт null, и сцены рисуют обычным canvas.
(function () {
  'use strict';
  var W = 3840, H = 1080, TAU = Math.PI * 2;

  window.Gfx = function (canvas, overlay) {
    var gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, depth: false, stencil: false });
    if (!gl) return null;

    // ---------- Память кадра ----------
    var STR = 6, VMAX = 330000, vb = new ArrayBuffer(VMAX * STR * 4), vf = new Float32Array(vb), vu = new Uint32Array(vb), nv = 0;
    var PMAX = 60000, pf = new Float32Array(PMAX * 8), np = 0, pend = 0;
    var LW = 128, ROWS = 512, lut = new Uint8Array(LW * ROWS * 4), rows = 3, fresh = 3, epoch = 0, keys = {}; // градиенты живут между кадрами: повторяются почти все
    var batches = [];
    (function () { // готовые профили света: 1 — мягкое пятно (blob), 2 — линейное затухание
      for (var i = 0; i < LW; i++) {
        var t = i / (LW - 1), a = [0, t < .35 ? 1 - t / .35 * .62 : .38 * (1 - (t - .35) / .65), 1 - t];
        for (var r = 1; r < 3; r++) { var o = (r * LW + i) * 4; lut[o] = lut[o + 1] = lut[o + 2] = 255; lut[o + 3] = Math.round(a[r] * 255); }
      }
    })();

    // Свет складывается с фоном страницы. У обычного canvas яркий свет фон перекрывал, поэтому вычитаем его здесь: цвета совпадают
    var BG = 'vec3(.028,.075,.15)';

    var DOT = 'precision mediump float;varying vec4 v;varying float g;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float s=1.-smoothstep(.35,1.,d),k=1.-smoothstep(.1,.36,d),a=mix(s,pow(1.-d,2.)*.6+k,g)*v.a;gl_FragColor=vec4(max(v.rgb+g*k*.4-' + BG + ',0.)*a,0.);}';

    // ---------- Программы ----------
    var T, PT, bufV, bufP, ring = [], turn = 0, tex, uPx;
    function program(vs, fs, names) {
      var p = gl.createProgram();
      [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (q) {
        var s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      });
      names.forEach(function (n, i) { gl.bindAttribLocation(p, i, n); });
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
      return p;
    }
    var gen = 0;
    function setup() {
      gen++;
      // m: строка таблицы (2 байта), вид заливки (0 цвет, 1 линейный, 2 круговой градиент), сложение света
      T = program('attribute vec2 p;attribute vec2 g;attribute vec4 c;attribute vec4 m;varying vec4 v;varying vec2 q;varying vec3 k;' +
        'void main(){v=c;q=g;k=vec3((m.x+m.y*256.+.5)/' + ROWS + '.,m.z,m.w);gl_Position=vec4(p.x/1920.-1.,1.-p.y/540.,0.,1.);}',
        'precision highp float;varying vec4 v;varying vec2 q;varying vec3 k;uniform sampler2D l;' +
        'void main(){vec4 c=v;float n=0.;if(k.y>.5){float t=k.y>1.5?length(q):q.x;c*=texture2D(l,vec2(clamp(t,0.,1.)*' + ((LW - 1) / LW) + '+' + (.5 / LW) + ',k.x));' +
        'n=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.*step(.002,c.a);}' + // шум прячет ступеньки на тёмных градиентах
        'gl_FragColor=vec4(max(c.rgb-k.z*' + BG + ',0.)*c.a+n,c.a*(1.-k.z));}', ['p', 'g', 'c', 'm']);
      PT = program('attribute vec3 p;attribute vec4 c;attribute float h;uniform float px;varying vec4 v;varying float g;void main(){v=c;g=h;gl_PointSize=max(1.3,p.z*px);gl_Position=vec4(p.x/1920.-1.,1.-p.y/540.,0.,1.);}',
        DOT, ['p', 'c', 'h']);
      uPx = gl.getUniformLocation(PT, 'px');
      ring = [0, 1, 2].map(function () { return [gl.createBuffer(), gl.createBuffer()]; }); tex = gl.createTexture(); // три набора по очереди: запись не ждёт видеокарту
      gl.bindTexture(gl.TEXTURE_2D, tex);
      [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); });
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, LW, ROWS, 0, gl.RGBA, gl.UNSIGNED_BYTE, lut);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0); gl.disable(gl.DEPTH_TEST);
    }
    try { setup(); } catch (err) { console.warn('Отрисовка без WebGL:', err.message); return null; }
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); });
    canvas.addEventListener('webglcontextrestored', setup);

    // ---------- Цвет ----------
    var C = [0, 0, 0, 1];
    function parse(s) { // 'rgba(r,g,b,a)', 'rgb(...)' или '#rrggbb' → C
      if (s.charCodeAt(0) === 35) { var h = parseInt(s.slice(1, 7), 16); C[0] = h >> 16; C[1] = h >> 8 & 255; C[2] = h & 255; C[3] = 1; return; }
      var i = s.indexOf('(') + 1, j, k;
      j = s.indexOf(',', i); C[0] = +s.slice(i, j); k = s.indexOf(',', j + 1); C[1] = +s.slice(j + 1, k); j = s.indexOf(',', k + 1);
      if (j < 0) { C[2] = parseFloat(s.slice(k + 1)); C[3] = 1; } else { C[2] = +s.slice(k + 1, j); C[3] = parseFloat(s.slice(j + 1)); }
    }
    function pack(r, g, b, a) { a = a < 0 ? 0 : a > 1 ? 1 : a; return (r & 255 | (g & 255) << 8 | (b & 255) << 16 | Math.round(a * 255) << 24) >>> 0; }
    function Grad(kind, x0, y0, r0, x1, y1, r1) { this.k = kind; this.x0 = x0; this.y0 = y0; this.r0 = r0; this.x1 = x1; this.y1 = y1; this.r1 = r1; this.s = []; }
    Grad.prototype.addColorStop = function (o, c) { parse(c); this.s.push([o, C[0], C[1], C[2], C[3]]); };
    function bake(g) { // градиент → строка таблицы
      var s = g.s, in0 = g.k === 2 ? g.r0 / g.r1 : 0, key = in0 + '|' + s.join(';'), r = keys[key];
      if (r) return r;
      if (rows >= ROWS) { draw(); rows = fresh = 3; keys = {}; epoch++; }
      r = keys[key] = rows++;
      for (var i = 0, j = 0, o = r * LW * 4; i < LW; i++, o += 4) {
        var t = i / (LW - 1); if (in0) t = Math.max(0, (t - in0) / (1 - in0));
        while (j < s.length - 2 && t > s[j + 1][0]) j++;
        var p = s[j], q = s[Math.min(j + 1, s.length - 1)], f = q[0] > p[0] ? (t - p[0]) / (q[0] - p[0]) : 1; f = f < 0 ? 0 : f > 1 ? 1 : f;
        for (var c = 0; c < 3; c++) lut[o + c] = p[c + 1] + (q[c + 1] - p[c + 1]) * f + .5;
        lut[o + 3] = Math.min(255, (p[4] + (q[4] - p[4]) * f) * 255 + .5);
      }
      return r;
    }

    // ---------- Состояние ----------
    var m = [1, 0, 0, 1, 0, 0], clips = [], stack = [], subs = [], cur = null, ux = 0, uy = 0, dash = null;
    var col = 0, meta = 0, GA = 0, GB = 0, GC = 0, GD = 0, GE = 0, GF = 0, grad = false; // g = A·x + B·y + C (координата градиента прямо из точки экрана)
    var X = {
      fillStyle: '#000000', strokeStyle: '#000000', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', globalAlpha: 1, globalCompositeOperation: 'source-over',
      shadowBlur: 0, shadowColor: '#000000', font: '', textAlign: 'start',
    };
    var SAVED = ['fillStyle', 'strokeStyle', 'lineWidth', 'lineCap', 'lineJoin', 'globalAlpha', 'globalCompositeOperation', 'shadowBlur', 'shadowColor', 'font', 'textAlign'];

    function paint(st, mul) { // возвращает false, если рисовать нечего
      var add = X.globalCompositeOperation === 'lighter' ? 1 : 0, al = X.globalAlpha * mul;
      if (typeof st === 'string') { parse(st); if (!(C[3] * al > .002)) return false; col = pack(C[0], C[1], C[2], C[3] * al); meta = add << 24 >>> 0; grad = false; return true; }
      var s = st.s, row, kind = st.k, n = s.length; if (!n) return false;
      if (kind === 2 && n === 2 && !st.r0 && s[1][4] === 0 && s[0][0] === 0 && s[1][0] === 1) { if (!(s[0][4] * al > .002)) return false; row = 2; col = pack(s[0][1], s[0][2], s[0][3], s[0][4] * al); }
      else { row = bake(st); col = pack(255, 255, 255, al); }
      meta = (row | kind << 16 | add << 24) >>> 0; grad = true;
      var det = m[0] * m[3] - m[1] * m[2] || 1e-9, a = m[3] / det, b = -m[2] / det, c = -m[1] / det, d = m[0] / det, e = -(a * m[4] + b * m[5]), f = -(c * m[4] + d * m[5]);
      if (kind === 1) { var dx = st.x1 - st.x0, dy = st.y1 - st.y0, L = dx * dx + dy * dy || 1e-9; dx /= L; dy /= L; GA = a * dx + c * dy; GB = b * dx + d * dy; GC = (e - st.x0) * dx + (f - st.y0) * dy; GD = GE = GF = 0; }
      else { var off = Math.hypot(st.x1 - st.x0, st.y1 - st.y0), k = 1 / (st.r1 + off); GA = a * k; GB = b * k; GC = (e - st.x0) * k; GD = c * k; GE = d * k; GF = (f - st.y0) * k; }
      return true;
    }
    function vert(x, y) {
      var o = nv++ * STR; vf[o] = x; vf[o + 1] = y;
      if (grad) { vf[o + 2] = GA * x + GB * y + GC; vf[o + 3] = GD * x + GE * y + GF; } else vf[o + 2] = vf[o + 3] = 0;
      vu[o + 4] = col; vu[o + 5] = meta;
    }
    function room(n) { if (nv + n > VMAX) draw(); }
    function tri(a, b, c, d, e, f) {
      if (clips.length) { fan([a, b, c, d, e, f]); return; }
      vert(a, b); vert(c, d); vert(e, f);
    }
    function cut(p, q) { // выпуклый многоугольник p обрезается выпуклым q
      for (var i = 0, n = q.length, s = area(q) > 0 ? 1 : -1; i < n && p.length; i += 2) {
        var ax = q[i], ay = q[i + 1], bx = q[(i + 2) % n] - ax, by = q[(i + 3) % n] - ay, out = [];
        for (var j = 0; j < p.length; j += 2) {
          var x0 = p[j], y0 = p[j + 1], k = (j + 2) % p.length, x1 = p[k], y1 = p[k + 1], d0 = (bx * (y0 - ay) - by * (x0 - ax)) * s, d1 = (bx * (y1 - ay) - by * (x1 - ax)) * s;
          if (d0 >= 0) out.push(x0, y0);
          if (d0 >= 0 !== d1 >= 0) { var f = d0 / (d0 - d1); out.push(x0 + (x1 - x0) * f, y0 + (y1 - y0) * f); }
        }
        p = out;
      }
      return p;
    }
    function area(p) { for (var i = 0, n = p.length, s = 0; i < n; i += 2) { var j = (i + 2) % n; s += p[i] * p[j + 1] - p[j] * p[i + 1]; } return s; }
    function fan(p) { // выпуклый многоугольник
      for (var c = 0; c < clips.length; c++) p = cut(p, clips[c]);
      for (var i = 4; i < p.length; i += 2) { vert(p[0], p[1]); vert(p[i - 2], p[i - 1]); vert(p[i], p[i + 1]); }
    }
    function solid(p) { // любой простой многоугольник
      var n = p.length, i, sg = 0, conv = true;
      if (n > 2 && Math.abs(p[0] - p[n - 2]) < .01 && Math.abs(p[1] - p[n - 1]) < .01) { p = p.slice(0, n - 2); n -= 2; }
      if (n < 6) return;
      room(n * 3);
      if (n > 6) for (i = 0; i < n && conv; i += 2) {
        var j = (i + 2) % n, k = (i + 4) % n, z = (p[j] - p[i]) * (p[k + 1] - p[j + 1]) - (p[j + 1] - p[i + 1]) * (p[k] - p[j]);
        if (z > .01) { if (sg < 0) conv = false; sg = 1; } else if (z < -.01) { if (sg > 0) conv = false; sg = -1; }
      }
      if (conv) { fan(p); return; }
      var s = area(p) > 0 ? 1 : -1, id = [], guard = 0; for (i = 0; i < n; i += 2) id.push(i);
      while (id.length > 3 && guard++ < 4000) { // отрезаем «уши»
        for (var e = 0, L = id.length, hit = false; e < L; e++) {
          var a = id[(e + L - 1) % L], b = id[e], c = id[(e + 1) % L], ax = p[a], ay = p[a + 1], bx = p[b], by = p[b + 1], cx = p[c], cy = p[c + 1];
          if (((bx - ax) * (cy - by) - (by - ay) * (cx - bx)) * s <= 0) continue;
          for (var ok = true, t = 0; t < L && ok; t++) {
            var q = id[t]; if (q === a || q === b || q === c) continue; var x = p[q], y = p[q + 1];
            if (((bx - ax) * (y - ay) - (by - ay) * (x - ax)) * s >= 0 && ((cx - bx) * (y - by) - (cy - by) * (x - bx)) * s >= 0 && ((ax - cx) * (y - cy) - (ay - cy) * (x - cx)) * s >= 0) ok = false;
          }
          if (!ok) continue;
          tri(ax, ay, bx, by, cx, cy); id.splice(e, 1); hit = true; break;
        }
        if (!hit) break;
      }
      if (id.length >= 3) { var r = []; id.forEach(function (o) { r.push(p[o], p[o + 1]); }); fan(r); }
    }

    // ---------- Линия: сплошная лента без наложений на стыках ----------
    function cap(x, y, nx, ny, w, dir) { // полукруг на конце
      var n = Math.max(3, Math.min(12, Math.ceil(w * 1.2))), a0 = Math.atan2(ny, nx), px = x + nx * w, py = y + ny * w;
      for (var i = 1; i <= n; i++) { var a = a0 + dir * Math.PI * i / n, qx = x + Math.cos(a) * w, qy = y + Math.sin(a) * w; tri(x, y, px, py, qx, qy); px = qx; py = qy; }
    }
    function ribbon(p0, closed, w) {
      var p = [p0[0], p0[1]], i, n; // убираем совпавшие точки
      for (i = 2; i < p0.length; i += 2) if (Math.abs(p0[i] - p[p.length - 2]) + Math.abs(p0[i + 1] - p[p.length - 1]) > .02) p.push(p0[i], p0[i + 1]);
      n = p.length / 2;
      if (closed && n > 2 && Math.abs(p[0] - p[n * 2 - 2]) + Math.abs(p[1] - p[n * 2 - 1]) < .02) { p.length -= 2; n--; }
      if (n < 2) return; if (n < 3) closed = false;
      room(n * 30 + 80);
      var seg = closed ? n : n - 1, D = [], round = X.lineCap === 'round' && w > 1.4, rj = X.lineJoin === 'round' || X.lineCap === 'round';
      for (i = 0; i < seg; i++) { var j = (i + 1) % n, dx = p[j * 2] - p[i * 2], dy = p[j * 2 + 1] - p[i * 2 + 1], L = Math.hypot(dx, dy) || 1e-6; D.push(-dy / L, dx / L, L); }
      // левый и правый край в начале каждого отрезка
      var lx, ly, rx, ry, fx, fy, gx, gy;
      function joint(i, a, b) { // стык отрезков a и b в точке i: [край a слева, справа, край b слева, справа]
        var x = p[i * 2], y = p[i * 2 + 1], n0x = D[a * 3], n0y = D[a * 3 + 1], n1x = D[b * 3], n1y = D[b * 3 + 1], c = n0x * n1x + n0y * n1y, mx = n0x + n1x, my = n0y + n1y, q = mx * mx + my * my;
        if (c > .72) { var k = 2 * w / q; mx *= k; my *= k; return [x + mx, y + my, x - mx, y - my, x + mx, y + my, x - mx, y - my]; }
        var turn = n0x * n1y - n0y * n1x > 0 ? 1 : -1, ix, iy; // внутренняя точка общая, снаружи — дуга или скос
        if (q > .02 && 2 * w / Math.sqrt(q) < Math.min(D[a * 3 + 2], D[b * 3 + 2])) { var kk = 2 * w / q * turn; ix = x + mx * kk; iy = y + my * kk; } else { ix = x; iy = y; }
        var ax = x - n0x * w * turn, ay = y - n0y * w * turn, bx = x - n1x * w * turn, by = y - n1y * w * turn;
        if (rj && w > 1) { var a0 = Math.atan2(ay - y, ax - x), an = Math.acos(Math.max(-1, Math.min(1, c))) * turn, N = Math.max(2, Math.min(10, Math.ceil(Math.abs(an) * Math.sqrt(w)))), ox = ax, oy = ay; for (var z = 1; z <= N; z++) { var aa = a0 + an * z / N, ex = x + Math.cos(aa) * w, ey = y + Math.sin(aa) * w; tri(ix, iy, ox, oy, ex, ey); ox = ex; oy = ey; } }
        else if (q > .12) { var mk = 2 * w / q * -turn, tx = x + mx * mk, ty = y + my * mk; tri(ix, iy, ax, ay, tx, ty); tri(ix, iy, tx, ty, bx, by); }
        else tri(ix, iy, ax, ay, bx, by);
        return turn > 0 ? [ix, iy, ax, ay, ix, iy, bx, by] : [ax, ay, ix, iy, bx, by, ix, iy];
      }
      if (closed) { var J0 = joint(0, n - 1, 0); fx = J0[0]; fy = J0[1]; gx = J0[2]; gy = J0[3]; lx = J0[4]; ly = J0[5]; rx = J0[6]; ry = J0[7]; }
      else { lx = p[0] + D[0] * w; ly = p[1] + D[1] * w; rx = p[0] - D[0] * w; ry = p[1] - D[1] * w; if (round) cap(p[0], p[1], D[0], D[1], w, 1); }
      for (i = 0; i < seg; i++) {
        var ex, ey, hx, hy, J = null;
        if (i < seg - 1) { J = joint(i + 1, i, i + 1); ex = J[0]; ey = J[1]; hx = J[2]; hy = J[3]; }
        else if (closed) { ex = fx; ey = fy; hx = gx; hy = gy; }
        else { var e = n * 2 - 2, u = i * 3; ex = p[e] + D[u] * w; ey = p[e + 1] + D[u + 1] * w; hx = p[e] - D[u] * w; hy = p[e + 1] - D[u + 1] * w; if (round) cap(p[e], p[e + 1], -D[u], -D[u + 1], w, 1); }
        tri(lx, ly, rx, ry, ex, ey); tri(rx, ry, hx, hy, ex, ey);
        if (J) { lx = J[4]; ly = J[5]; rx = J[6]; ry = J[7]; }
      }
    }
    function dashed(p, w) {
      var k = 0, left = dash[0], on = true, part = [p[0], p[1]];
      for (var i = 2; i < p.length; i += 2) {
        var x = p[i - 2], y = p[i - 1], dx = p[i] - x, dy = p[i + 1] - y, L = Math.hypot(dx, dy), at = 0;
        while (L - at > left) { at += left; var qx = x + dx * at / L, qy = y + dy * at / L; if (on) { part.push(qx, qy); ribbon(part, false, w); } on = !on; part = [qx, qy]; k = (k + 1) % dash.length; left = dash[k]; }
        left -= L - at; if (on) part.push(p[i], p[i + 1]);
      }
      if (on && part.length > 2) ribbon(part, false, w);
    }

    // ---------- Команды canvas ----------
    function put(x, y) { cur.p.push(m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]); ux = x; uy = y; }
    X.beginPath = function () { subs = []; cur = null; };
    X.moveTo = function (x, y) { cur = { p: [], z: false }; subs.push(cur); put(x, y); };
    X.lineTo = function (x, y) { if (!cur) X.moveTo(x, y); else put(x, y); };
    X.closePath = function () { if (cur) cur.z = true; cur = null; };
    X.rect = function (x, y, w, h) { X.moveTo(x, y); X.lineTo(x + w, y); X.lineTo(x + w, y + h); X.lineTo(x, y + h); X.closePath(); };
    X.ellipse = function (x, y, rx, ry, rot, a0, a1, ccw) {
      var d = a1 - a0; if (ccw) { if (d > 0) d -= TAU * Math.ceil(d / TAU); if (d < -TAU) d = -TAU; } else { if (d < 0) d += TAU * Math.ceil(-d / TAU); if (d > TAU) d = TAU; }
      var R = Math.max(rx, ry) * Math.max(Math.hypot(m[0], m[1]), Math.hypot(m[2], m[3])); if (!(R > 0)) return;
      var n = Math.max(3, Math.ceil(Math.abs(d) / (2 * Math.acos(Math.max(0, 1 - .16 / Math.max(R, .4)))))), c = Math.cos(rot), s = Math.sin(rot);
      for (var i = 0; i <= n; i++) { var a = a0 + d * i / n, ex = Math.cos(a) * rx, ey = Math.sin(a) * ry; X.lineTo(x + ex * c - ey * s, y + ex * s + ey * c); }
    };
    X.arc = function (x, y, r, a0, a1, ccw) { X.ellipse(x, y, r, r, 0, a0, a1, ccw); };
    X.quadraticCurveTo = function (cx, cy, x, y) { var x0 = ux, y0 = uy; for (var i = 1; i <= 24; i++) { var u = i / 24, v = 1 - u; put(v * v * x0 + 2 * v * u * cx + u * u * x, v * v * y0 + 2 * v * u * cy + u * u * y); } };
    X.fill = function () { if (paint(X.fillStyle, 1)) subs.forEach(function (s) { solid(s.p); }); };
    X.fillRect = function (x, y, w, h) {
      if (!paint(X.fillStyle, 1)) return;
      room(6); var a = m[0] * x + m[4], b = m[1] * x + m[5], c = m[2] * y, d = m[3] * y, e = m[0] * w, f = m[1] * w, g = m[2] * h, k = m[3] * h;
      fan([a + c, b + d, a + c + e, b + d + f, a + c + e + g, b + d + f + k, a + c + g, b + d + k]);
    };
    X.stroke = function () {
      var sc = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])), w = X.lineWidth * sc, min = 1 / px;
      if (X.shadowBlur > 0) { // свечение под линией: несколько широких прозрачных слоёв
        var b = X.shadowBlur / px, lc = X.lineCap; X.lineCap = 'round'; [[1.5, .03], [1.1, .045], [.75, .07], [.42, .1], [.18, .14]].forEach(function (q) { if (paint(X.shadowColor, q[1])) line(w + b * q[0]); }); X.lineCap = lc;
      }
      if (paint(X.strokeStyle, w < min ? w / min : 1)) line(Math.max(w, min));
    };
    function line(w) { subs.forEach(function (s) { if (s.p.length < 4) return; if (dash) dashed(s.z ? s.p.concat(s.p[0], s.p[1]) : s.p, w / 2); else ribbon(s.p, s.z, w / 2); }); }
    X.clip = function () { if (subs[0]) clips = clips.concat([subs[0].p.slice()]); };
    X.setLineDash = function (d) { dash = d.length ? d : null; };
    X.save = function () { var s = { m: m, clips: clips, dash: dash }; SAVED.forEach(function (k) { s[k] = X[k]; }); stack.push(s); m = m.slice(); };
    X.restore = function () { var s = stack.pop(); if (!s) return; m = s.m; clips = s.clips; dash = s.dash; SAVED.forEach(function (k) { X[k] = s[k]; }); };
    X.translate = function (x, y) { m[4] += m[0] * x + m[2] * y; m[5] += m[1] * x + m[3] * y; };
    X.scale = function (x, y) { m[0] *= x; m[1] *= x; m[2] *= y; m[3] *= y; };
    X.rotate = function (a) { var c = Math.cos(a), s = Math.sin(a), a0 = m[0], b0 = m[1], c0 = m[2], d0 = m[3]; m[0] = a0 * c + c0 * s; m[1] = b0 * c + d0 * s; m[2] = c0 * c - a0 * s; m[3] = d0 * c - b0 * s; };
    X.createLinearGradient = function (x0, y0, x1, y1) { return new Grad(1, x0, y0, 0, x1, y1, 0); };
    X.createRadialGradient = function (x0, y0, r0, x1, y1, r1) { return new Grad(2, x0, y0, r0, x1, y1, r1); };

    // мягкое пятно света: rgb — 'r,g,b'
    X.blob = function (x, y, rx, ry, rgb, a) {
      a *= X.globalAlpha; if (a < .004 || !(rx > 0) || !(ry > 0)) return;
      var i = rgb.indexOf(','), j = rgb.indexOf(',', i + 1); room(6);
      col = pack(+rgb.slice(0, i), +rgb.slice(i + 1, j), +rgb.slice(j + 1), a); meta = (1 | 2 << 16 | (X.globalCompositeOperation === 'lighter' ? 1 : 0) << 24) >>> 0; grad = false;
      var c = [-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1];
      for (var k = 0; k < 12; k += 2) { var ax = x + c[k] * rx, ay = y + c[k + 1] * ry, o = nv * STR; vert(m[0] * ax + m[2] * ay + m[4], m[1] * ax + m[3] * ay + m[5]); vf[o + 2] = c[k]; vf[o + 3] = c[k + 1]; }
    };
    // подписи (их мало) — обычным canvas поверх
    var shown = false, inked = false;
    X.fillText = function (s, x, y) {
      var o = overlay.getContext('2d'), k = overlay.width / W;
      if (!inked) { inked = true; o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, overlay.width, overlay.height); if (!shown) { shown = true; overlay.style.display = ''; } }
      o.setTransform(k * m[0], k * m[1], k * m[2], k * m[3], k * m[4], k * m[5]); o.font = X.font; o.textAlign = X.textAlign; o.fillStyle = X.fillStyle; o.globalAlpha = X.globalAlpha; o.fillText(s, x, y);
    };

    // ---------- Точки: копятся и выводятся на месте dots() ----------
    X.dot = function (x, y, s, c, a, h) {
      if (np >= PMAX || a < .012 || x < -40 || x > 3880 || y < -40 || y > 1120) return;
      var i = np++ * 8; pf[i] = x; pf[i + 1] = y; pf[i + 2] = s; pf[i + 3] = c[0]; pf[i + 4] = c[1]; pf[i + 5] = c[2]; pf[i + 6] = a; pf[i + 7] = h || 0;
    };
    var tv = 0;
    function close() { if (nv > tv) batches.push({ k: 0, f: tv, n: nv - tv }); tv = nv; }
    X.dots = function () { if (np > pend) { close(); batches.push({ k: 1, f: pend, n: np - pend }); pend = np; } };
    // своя программа сцены (волна на слайде 5): fn(gl, gen, px) рисует сама
    X.custom = function (fn) { close(); batches.push({ k: 2, fn: fn }); };
    X.program = program;

    // Грань с тонким контуром (броня): p — точки [x, y], c и e — цвета 0..1. Быстрее, чем path + fill + stroke
    X.facet = function (p, c, al, w, e, ea) {
      var n = p.length, i; room(n * 9); grad = false; meta = 0; col = pack(c[0] * 255, c[1] * 255, c[2] * 255, al);
      for (i = 2; i < n; i++) { vert(p[0][0], p[0][1]); vert(p[i - 1][0], p[i - 1][1]); vert(p[i][0], p[i][1]); }
      col = pack(Math.min(255, e[0] * 255), Math.min(255, e[1] * 255), Math.min(255, e[2] * 255), ea * Math.min(1, w * px)); w = Math.max(w, 1 / px) / 2;
      for (i = 0; i < n; i++) {
        var q = p[i], r = p[(i + 1) % n], dx = r[0] - q[0], dy = r[1] - q[1], L = Math.hypot(dx, dy); if (L < .05) continue; dx *= w / L; dy *= w / L;
        vert(q[0] - dy, q[1] + dx); vert(q[0] + dy, q[1] - dx); vert(r[0] - dy, r[1] + dx); vert(q[0] + dy, q[1] - dx); vert(r[0] + dy, r[1] - dx); vert(r[0] - dy, r[1] + dx);
      }
    };

    // Неподвижная фигура: первый раз рисуется командами fn, дальше её треугольники просто копируются
    var kept = {};
    X.keep = function (key, fn) {
      var q = kept[key], at;
      if (q && q.e === epoch) { room(q.n); vf.set(q.d, nv * STR); nv += q.n; return; }
      if (nv > VMAX / 3) draw();
      at = nv; var e = epoch, d0 = drawn; fn();
      if (epoch === e && drawn === d0) kept[key] = { e: e, n: nv - at, d: vf.slice(at * STR, nv * STR) };
    };

    // Облако точек, которое целиком считает видеокарта. data — по три числа на точку (vec3 a в шейдере);
    // код glsl получает a, t, u (vec4), w (vec4) и задаёт P (место), S (размер), C (цвет), A (яркость), B (ореол)
    var fields = {};
    X.field = function (key, data, n, glsl, t, u, w) {
      X.custom(function (gl, gen, px) {
        var f = fields[key];
        if (!f || f.gen !== gen) {
          f = fields[key] = { gen: gen, u: {}, b: gl.createBuffer() };
          f.p = program('attribute vec3 a;uniform float t,px;uniform vec4 u,w;varying vec4 v;varying float g;' + glsl.head +
            'void main(){vec2 P=vec2(-99.);float S=1.,A=0.,B=0.;vec3 C=vec3(1.);' + glsl.main + 'v=vec4(C,A);g=B;gl_PointSize=max(1.3,S*px);gl_Position=vec4(P.x/1920.-1.,1.-P.y/540.,A<.012?2.:0.,1.);}', DOT, ['a']);
          ['t', 'px', 'u', 'w'].forEach(function (k) { f.u[k] = gl.getUniformLocation(f.p, k); });
          gl.bindBuffer(gl.ARRAY_BUFFER, f.b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        }
        gl.useProgram(f.p); gl.bindBuffer(gl.ARRAY_BUFFER, f.b); gl.enableVertexAttribArray(0); gl.disableVertexAttribArray(1); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0);
        gl.uniform1f(f.u.t, t); gl.uniform1f(f.u.px, px); gl.uniform4fv(f.u.u, u); gl.uniform4fv(f.u.w, w || [0, 0, 0, 0]);
        gl.drawArrays(gl.POINTS, 0, n);
      });
    };

    // ---------- Вывод кадра ----------
    var px = 1, first = true, strips = null, drawn = 0;
    function draw() {
      close(); drawn++;
      var wait = np - pend; // точки, для которых dots() ещё не вызван (переполнение посреди кадра)
      if (gl.isContextLost()) { nv = tv = np = pend = 0; batches = []; return; }
      if (first) { first = false; gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.COLOR_BUFFER_BIT); }
      gl.bindTexture(gl.TEXTURE_2D, tex);
      if (rows > fresh) { gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, fresh, LW, rows - fresh, gl.RGBA, gl.UNSIGNED_BYTE, lut.subarray(fresh * LW * 4, rows * LW * 4)); fresh = rows; }
      turn = (turn + 1) % 3; bufV = ring[turn][0]; bufP = ring[turn][1];
      gl.bindBuffer(gl.ARRAY_BUFFER, bufV); gl.bufferData(gl.ARRAY_BUFFER, vf.subarray(0, Math.max(1, nv) * STR), gl.STREAM_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufP); gl.bufferData(gl.ARRAY_BUFFER, pf.subarray(0, Math.max(1, np) * 8), gl.STREAM_DRAW);
      run();
      if (strips) { // «сбой» картинки: полосы кадра рисуются ещё раз со сдвигом
        gl.enable(gl.SCISSOR_TEST);
        strips.forEach(function (s) { gl.scissor(0, s[0], canvas.width, s[1]); gl.viewport(s[2], 0, canvas.width, canvas.height); gl.clear(gl.COLOR_BUFFER_BIT); run(); });
        gl.disable(gl.SCISSOR_TEST); gl.viewport(0, 0, canvas.width, canvas.height); strips = null;
      }
      if (wait) pf.copyWithin(0, pend * 8, np * 8);
      nv = tv = pend = 0; np = wait; batches = [];
    }
    function run() {
      var now = -1;
      batches.forEach(function (b) {
        if (b.k !== now || b.k === 2) {
          now = b.k;
          if (b.k === 0) {
            gl.useProgram(T); gl.bindBuffer(gl.ARRAY_BUFFER, bufV);
            for (var i = 0; i < 4; i++) gl.enableVertexAttribArray(i);
            gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 8); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 24, 16); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, false, 24, 20);
          } else if (b.k === 1) {
            gl.useProgram(PT); gl.bindBuffer(gl.ARRAY_BUFFER, bufP); gl.uniform1f(uPx, px);
            for (i = 0; i < 3; i++) gl.enableVertexAttribArray(i); gl.disableVertexAttribArray(3);
            gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 12); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 32, 28);
          } else { gl.disableVertexAttribArray(2); gl.disableVertexAttribArray(3); b.fn(gl, gen, px); return; }
        }
        gl.drawArrays(b.k ? gl.POINTS : gl.TRIANGLES, b.f, b.n);
      });
    }
    X.begin = function () { first = true; inked = false; m = [1, 0, 0, 1, 0, 0]; clips = []; stack = []; dash = null; X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; X.lineCap = 'butt'; X.lineJoin = 'miter'; X.shadowBlur = 0; };
    X.end = function () { X.dots(); draw(); if (!inked && shown) { shown = false; overlay.style.display = 'none'; } };
    X.glitch = function (list) { strips = list; };
    X.size = function (k) { px = k; var w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } };
    return X;
  };
})();
