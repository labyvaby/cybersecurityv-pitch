// 3D-сцены слайдов 6–28 в едином стиле со слайдами 2–5: стеклянный сайт, карточки кода и светящиеся точки.
//   belt     — 6: конвейер кода от ИИ; после ворот проверки 9 карточек из 20 (45%) краснеют;
//   refuse   — 7: слева ИИ закрывается запретом, справа взломанный сайт остаётся без помощи;
//   abyss    — 8: мост от готового сайта к щиту обрывается посередине;
//   chain    — 9: стальная цепь, слабое звено которой — человек;
//   planet   — 10: рынок — планета из точек в разрезе, внутри слой SAM и золотое ядро SOM;
//   solution — 11: из спокойного моря точек собираются два щита;
//   stations — 12: домен, проверка сайта лучом, щит; между ними бежит код;
//   watchers — 13: чужие «глаза» смотрят на сайт и светят в каждую пробоину;
//   остальные слайды (14–28) — в scenes5.js.
// Общие детали (точки, щит, купол, море, карточка, плита) отдаются через Scene3D.kit.parts.
(function () {
  'use strict';
  var S = window.Scene3D;
  if (!S || !S.kit || !S.kit.site) return;
  var K = S.kit, ctx = K.ctx, cam = K.cam, foil = K.foil, ease = K.ease, easeBack = K.easeBack, clamp01 = K.clamp01, rnd = K.rnd, blob = K.blob;
  var reduce = K.reduce, TAU = Math.PI * 2, FOC = 1700, i;
  var BLUE = [.18, .49, 1], SKY = [.5, .76, 1], CYAN = [.49, .95, .9], VIO = [.62, .56, 1], GOLD = [1, .76, .36], RED = [1, .2, .25], GREEN = [.1, .85, .55], WHITE = [.9, .95, 1];

  function smooth(x) { x = clamp01(x); return x * x * (3 - 2 * x); }
  function mix(a, b, f) { return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }
  function str(c) { return Math.min(255, c[0] * 255 | 0) + ',' + Math.min(255, c[1] * 255 | 0) + ',' + Math.min(255, c[2] * 255 | 0); }
  function css(c, a) { return 'rgba(' + str(c) + ',' + a + ')'; }
  function path(p, open) { ctx.beginPath(); for (var i = 0; i < p.length; i++) { if (i) ctx.lineTo(p[i][0], p[i][1]); else ctx.moveTo(p[i][0], p[i][1]); } if (!open) ctx.closePath(); }
  function light(fn) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; fn(); ctx.restore(); }
  // свет: цвет округляется, чтобы готовых пятен было немного
  function halo(x, y, rx, ry, c, a) { light(function () { blob(x, y, rx, ry, [c[0], c[1], c[2]].map(function (v) { return Math.min(255, Math.round(v * 15) * 17); }).join(','), a); }); }
  function reg(name, fn) { // при «меньше движения» показываем собранный неподвижный кадр
    S.register(name, function (t, a, since, A) { ctx.save(); fn(reduce ? 4000 : t, a, reduce ? 1e5 : since, A || {}); ctx.restore(); });
  }

  // ---------- Точки: до 60 тысяч светящихся точек за кадр через WebGL, без него — обычным canvas ----------
  var D = (function () {
    var MAX = 60000, F = 8, buf = new Float32Array(MAX * F), n = 0, gl = null, cv = null, uPx = null, state = 0;
    var VS = 'attribute vec3 p;attribute vec4 c;attribute float h;uniform float px;varying vec4 v;varying float g;void main(){v=c;g=h;gl_PointSize=max(1.3,p.z*px);gl_Position=vec4(p.x/1920.-1.,1.-p.y/540.,0.,1.);}';
    var FS = 'precision mediump float;varying vec4 v;varying float g;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float s=1.-smoothstep(.35,1.,d),k=1.-smoothstep(.1,.36,d),a=mix(s,pow(1.-d,2.)*.6+k,g)*v.a;gl_FragColor=vec4((v.rgb+g*k*.4)*a,a);}';
    function init() {
      state = 2;
      try {
        cv = document.createElement('canvas');
        gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
        if (!gl) return;
        var pr = gl.createProgram();
        [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function (q) { var s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s); gl.attachShader(pr, s); });
        gl.linkProgram(pr);
        if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
        gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW);
        [['p', 3, 0], ['c', 4, 12], ['h', 1, 28]].forEach(function (q) { var l = gl.getAttribLocation(pr, q[0]); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, q[1], gl.FLOAT, false, 32, q[2]); });
        uPx = gl.getUniformLocation(pr, 'px'); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.clearColor(0, 0, 0, 0);
        cv.addEventListener('webglcontextlost', function () { state = 2; });
        state = 1;
      } catch (e) { state = 2; }
    }
    if (K.gx) return { add: K.gx.dot, flush: K.gx.dots }; // обычный путь: точки идут в общий кадр
    return {
      add: function (x, y, s, c, a, h) {
        if (n >= MAX || a < .012 || x < -40 || x > 3880 || y < -40 || y > 1120) return;
        var i = n++ * F; buf[i] = x; buf[i + 1] = y; buf[i + 2] = s; buf[i + 3] = c[0]; buf[i + 4] = c[1]; buf[i + 5] = c[2]; buf[i + 6] = a; buf[i + 7] = h || 0;
      },
      flush: function (al) { // выводит накопленное поверх уже нарисованного
        if (!n) return;
        if (!state) init();
        var px = K.px(), i;
        ctx.save(); ctx.setTransform(px, 0, 0, px, 0, 0); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = al == null ? 1 : al;
        if (state === 1) {
          var w = Math.max(1, Math.round(3840 * px)), h = Math.max(1, Math.round(1080 * px));
          if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
          gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(uPx, px);
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf.subarray(0, n * F)); gl.drawArrays(gl.POINTS, 0, n);
          ctx.drawImage(cv, 0, 0, 3840, 1080);
        } else for (i = 0; i < n * F; i += F) {
          var z = buf[i + 2] * (buf[i + 7] ? .5 : .85);
          ctx.fillStyle = css([buf[i + 3], buf[i + 4], buf[i + 5]], buf[i + 6]); ctx.fillRect(buf[i] - z / 2, buf[i + 1] - z / 2, z, z);
        }
        ctx.restore(); n = 0;
      },
    };
  })();

  // ---------- Фигуры из точек: x, y, z, нормаль, случайность, метка ----------
  function Shape() { this.a = []; }
  Shape.prototype.p = function (x, y, z, nx, ny, nz, tag) { this.a.push(x, y, z, nx || 0, ny || 0, nz || 0, Math.random(), tag || 0); return this; };
  Shape.prototype.done = function () { return new Float32Array(this.a); };
  function shieldShape() {
    var s = new Shape(), o = [[16, 1], [30, 6], [30, 17]], i;
    function cub(a, b, c, d, n) {
      for (var k = 1; k <= n; k++) {
        var u = k / n, v = 1 - u;
        o.push([0, 1].map(function (j) { return v * v * v * a[j] + 3 * v * v * u * b[j] + 3 * v * u * u * c[j] + u * u * u * d[j]; }));
      }
    }
    cub([30, 17], [30, 26], [24, 32], [16, 35], 16); cub([16, 35], [8, 32], [2, 26], [2, 17], 16); o.push([2, 6], [16, 1]);
    function line(pts, n, w, dz, tag) {
      var L = [0]; for (i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      for (var k = 0; k < n; k++) {
        var l = Math.random() * L[L.length - 1]; i = 1; while (L[i] < l) i++;
        var f = (l - L[i - 1]) / (L[i] - L[i - 1] || 1), an = Math.random() * TAU, r = Math.sqrt(Math.random()) * w;
        s.p((pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f - 16 + Math.cos(an) * r) / 17, (pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f - 18 + Math.sin(an) * r) / 17, rnd(-dz, dz), 0, 0, 0, tag);
      }
    }
    line(o, 2300, .55, .13, 1); line([[9.5, 14], [16, 26], [22.5, 14]], 1700, 1.15, .1, 2);
    for (var k = 0; k < 900;) { // лёгкая заливка щита
      var x = rnd(2, 30), y = rnd(1, 35), inside = false;
      for (var a = 0, b = o.length - 1; a < o.length; b = a++) if ((o[a][1] > y) !== (o[b][1] > y) && x < (o[b][0] - o[a][0]) * (y - o[a][1]) / (o[b][1] - o[a][1]) + o[a][0]) inside = !inside;
      if (inside) { s.p((x - 16) / 17, (y - 18) / 17, (Math.random() < .5 ? -1 : 1) * .12, 0, 0, 0, 3); k++; }
    }
    return s.done();
  }
  function sphereShape(n) {
    var s = new Shape(), inc = Math.PI * (3 - Math.sqrt(5));
    for (var i = 0; i < n; i++) {
      var y = 1 - (i + .5) / n * 2, r = Math.sqrt(1 - y * y), th = i * inc, x = Math.cos(th) * r, z = Math.sin(th) * r;
      var land = Math.sin(x * 3.1 + 1) * Math.cos(z * 2.7 - .6) + Math.sin(y * 4.2 + x * 2.2) * .7 + Math.sin(z * 6.1 + y * 3.4) * .35;
      s.p(x, y, z, x, y, z, land > .18 ? 1 : 0);
    }
    return s.done();
  }
  function capsule(s, a, b, r0, r1, n, flat) {
    var dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1e-6, ux = dx / L, uy = dy / L, uz = dz / L;
    for (var i = 0; i < n; i++) {
      var v = Math.random() * 2 - 1, an = Math.random() * TAU, c = Math.sqrt(1 - v * v), nx = Math.cos(an) * c, ny = v, nz = Math.sin(an) * c, t = Math.random();
      // точка на оболочке капсулы: на стенке нормаль перпендикулярна оси, на концах — полусферы
      var d = nx * ux + ny * uy + nz * uz;
      if (L > .02 && Math.random() < L / (L + r0 + r1)) { nx -= d * ux; ny -= d * uy; nz -= d * uz; var q = Math.hypot(nx, ny, nz) || 1; nx /= q; ny /= q; nz /= q; } else t = d > 0 ? 1 : 0;
      var r = r0 + (r1 - r0) * t;
      s.p(a[0] + dx * t + nx * r, a[1] + dy * t + ny * r, (a[2] + dz * t + nz * r) * (flat || 1), nx, ny, nz, 0);
    }
  }
  function personShape(pose, n) { // рост 2: голова у −1, ступни у +1
    var parts = [], k = n / 100;
    function add(a, b, r0, r1, q, flat) { parts.push({ a: a, b: b, r0: r0, r1: r1, n: q * k, f: flat || 1 }); }
    add([0, -.875, -.01], [0, -.835, 0], .12, .105, 13);
    add([0, -.74, 0], [0, -.62, 0], .06, .075, 3);
    add([-.13, -.565, 0], [.13, -.565, 0], .085, .085, 9, .8);
    add([0, -.5, 0], [0, -.14, 0], .19, .15, 26, .68);
    [-1, 1].forEach(function (d) {
      if (pose === 'pull') { add([d * .2, -.56, 0], [d * .5, -.5, -.05], .072, .056, 7); add([d * .5, -.5, -.05], [d * .84, -.56, -.02], .056, .044, 7); add([d * .88, -.57, -.02], [d * .92, -.57, -.02], .056, .05, 2); }
      else if (pose === 'work') { add([d * .21, -.55, 0], [d * .3, -.26, -.03], .07, .056, 7); add([d * .3, -.26, -.03], [d * .1, -.17, -.28], .056, .044, 7); }
      else { add([d * .21, -.55, 0], [d * .285, -.24, 0], .07, .056, 7); add([d * .285, -.24, 0], [d * .27, .07, -.06], .056, .046, 7); }
      var w = pose === 'pull' ? 1.7 : 1;
      add([d * .085, -.06, 0], [d * .115 * w, .45, -.02], .108, .076, 12); add([d * .115 * w, .45, -.02], [d * .145 * w, .9, .02], .076, .05, 10); add([d * .15 * w, .95, .02], [d * .17 * w, .965, -.12], .05, .042, 3);
    });
    function inside(p, c) {
      var dx = c.b[0] - c.a[0], dy = c.b[1] - c.a[1], dz = c.b[2] - c.a[2], L = dx * dx + dy * dy + dz * dz, z = p[2] / c.f;
      var t = clamp01(((p[0] - c.a[0]) * dx + (p[1] - c.a[1]) * dy + (z - c.a[2]) * dz) / (L || 1));
      return Math.hypot(p[0] - c.a[0] - dx * t, p[1] - c.a[1] - dy * t, z - c.a[2] - dz * t) < (c.r0 + (c.r1 - c.r0) * t) * .97;
    }
    var out = new Shape();
    parts.forEach(function (c) {
      var s = new Shape(); capsule(s, c.a, c.b, c.r0, c.r1, Math.round(c.n), c.f);
      for (var i = 0; i < s.a.length; i += 8) {
        var p = s.a.slice(i, i + 8), hid = false;
        for (var j = 0; j < parts.length && !hid; j++) hid = parts[j] !== c && inside(p, parts[j]);
        if (!hid) out.a.push.apply(out.a, p);
      }
    });
    return out.done();
  }
  function linkShape(n) { // звено цепи: овал из трубы, длинной стороной вдоль x
    var s = new Shape(), L = .5, R = .34, T = .115, P = 4 * L + TAU * R;
    for (var i = 0; i < n; i++) {
      var l = Math.random() * P, x, y, nx = 0, ny, a;
      if (l < 2 * L) { x = l - L; y = -R; ny = -1; }
      else if (l < 2 * L + Math.PI * R) { a = (l - 2 * L) / R - Math.PI / 2; x = L + Math.cos(a) * R; y = Math.sin(a) * R; nx = Math.cos(a); ny = Math.sin(a); }
      else if (l < 4 * L + Math.PI * R) { x = L - (l - 2 * L - Math.PI * R); y = R; ny = 1; }
      else { a = (l - 4 * L - Math.PI * R) / R + Math.PI / 2; x = -L + Math.cos(a) * R; y = Math.sin(a) * R; nx = Math.cos(a); ny = Math.sin(a); }
      var b = Math.random() * TAU, c = Math.cos(b), d = Math.sin(b);
      s.p(x + nx * c * T, y + ny * c * T, d * T, nx * c, ny * c, d, 0);
    }
    return s.done();
  }
  var SHIELD = shieldShape(), BALL = sphereShape(9000), BALL2 = sphereShape(3600), BALL3 = sphereShape(1300), HERO = personShape('pull', 9000), LINK = linkShape(760);

  // Вывод фигуры. o: x, y, s — место и размер; yaw, pitch, roll, spin — повороты; size — размер точки;
  // c0 → c1 — цвет от центра к краю; form 0..1 — сборка из разлёта (far, fall);
  // pick(x, y, z, rn, tag) → [цвет, яркость, размер] меняет отдельные точки, null — пропускает
  function cloud(pts, o, al) {
    var cy = Math.cos(o.yaw || 0), sy = Math.sin(o.yaw || 0), cp = Math.cos(o.pitch || 0), sp = Math.sin(o.pitch || 0), cr = Math.cos(o.roll || 0), sr = Math.sin(o.roll || 0), cx = Math.cos(o.spin || 0), sx = Math.sin(o.spin || 0);
    var form = o.form == null ? 1 : o.form, far = o.far || 900, z0 = o.size || 4, c1 = o.c1 || o.c0, back = o.back == null ? .3 : o.back, body = o.body == null ? .42 : o.body;
    if (form <= 0) return;
    for (var i = 0; i < pts.length; i += 8) {
      var X = pts[i], Y = pts[i + 1], Z = pts[i + 2], nx = pts[i + 3], ny = pts[i + 4], nz = pts[i + 5], rn = pts[i + 6], a = al, t, c = o.c0, zz = z0, pk = null;
      if (o.pick) { pk = o.pick(X, Y, Z, rn, pts[i + 7]); if (!pk) continue; }
      if (o.spin) { t = Y * cx - Z * sx; Z = Y * sx + Z * cx; Y = t; t = ny * cx - nz * sx; nz = ny * sx + nz * cx; ny = t; }
      t = X * cy + Z * sy; Z = -X * sy + Z * cy; X = t; t = Y * cp - Z * sp; Z = Y * sp + Z * cp; Y = t;
      if (nx || ny || nz) {
        var n1 = -nx * sy + nz * cy, nn = ny * sp + n1 * cp, rim = 1 - Math.abs(nn);
        rim *= rim; a *= (body + (1 - body) * rim) * (nn > .12 ? back : 1); c = mix(o.c0, c1, rim);
      }
      if (pk) { if (pk[0]) c = pk[0]; a *= pk[1]; zz *= pk[2] || 1; }
      var k = FOC / (FOC + Z * o.s), px = X * o.s * k, py = Y * o.s * k, qx = o.x + px * cr - py * sr, qy = o.y + px * sr + py * cr;
      if (form < 1) {
        var f = ease(clamp01(form * 1.7 - rn * .7)), an = rn * 97, d = (1 - f) * far;
        qx += Math.cos(an) * d * 1.6; qy += Math.sin(an * 1.7) * d * .5 + (1 - f) * (o.fall || 0); a *= clamp01(form * 3) * (.35 + .65 * f);
      }
      D.add(qx, qy, zz * k * (.75 + rn * .5), c, a, o.halo || 0);
    }
  }
  // щит из точек: контур и V ярче, заливка тише
  function shield(t, x, y, s, al, o) {
    o = o || {};
    var c0 = o.c0 || BLUE, c1 = o.c1 || CYAN, sweep = (t * .00045 + (o.ph || 0)) % 1.6 - .3;
    halo(x, y, s * 1.9, s * 1.9, c0, .5 * al * (o.form == null ? 1 : clamp01(o.form)));
    cloud(SHIELD, { x: x, y: y, s: s, yaw: o.yaw == null ? (reduce ? .25 : Math.sin(t * .0006 + (o.ph || 0)) * .6) : o.yaw, pitch: .06, size: (o.size || 5) * Math.pow(s / 230, .6), c0: c0, form: o.form, far: o.far, fall: o.fall,
      pick: function (X, Y, Z, rn, tag) {
        var g = Math.max(0, 1 - Math.abs((X + Y * .5 + 1.5) / 3 - sweep) * 9); // блик идёт наискосок
        return tag === 1 ? [mix(mix(c0, c1, .35 + rn * .4), WHITE, g), .85, 1 + g] : tag === 2 ? [mix(c1, WHITE, .25 + g * .7), .95, 1.1 + g] : [c0, .4 + g * .6, .8 + g];
      } }, al);
  }
  // купол из точек: верхняя полусфера, по ней сверху вниз проходит волна
  function dome(t, x, y, R, al, c0, c1) {
    var wave = (t * .0004) % 1.3;
    cloud(BALL2, { x: x, y: y, s: R, yaw: t * .00022, pitch: .3, size: 3.8, c0: c0, c1: c1, back: .5,
      pick: function (X, Y, Z, rn) { if (Y > .22) return null; var g = Math.max(0, 1 - Math.abs(.22 - Y - wave * 1.22) * 8); return [g > .05 ? mix(c1, WHITE, g * .7) : null, .62 + g, 1 + g * .8]; } }, al);
  }

  // ---------- Море точек ----------
  var SEA = new Float32Array(15000 * 3);
  for (i = 0; i < SEA.length; i += 3) { SEA[i] = Math.random() * 2 - 1; SEA[i + 1] = Math.random(); SEA[i + 2] = Math.random(); }
  // o: top — горизонт, lift — подъём воды у краёв, amp — высота волны, e — появление, col(x, гребень, rn) → цвет, n — сколько точек
  var SEAGL = { // та же формула для видеокарты; цвет задаёт сцена: o.gl — выражение от x, cr (гребень), rn
    main: 'float x=a.x,d=a.y,rn=a.z,k=1.15-.73*d,wx=x*1920./k,wz=d*2200.,H=1090.-u.x;' +
      'float q=sin(wx*.0022+t*.7+wz*.0012)*44.+sin(wx*.0051-t*1.05+wz*.0031)*22.+sin(wz*.006+wx*.0013+t*.9)*20.;' +
      'float z=clamp((abs(x)-.62)/.38,0.,1.),l=pow(z*z*(3.-2.*z),1.4),cr=clamp(q/150.+.5+l*.15,0.,1.),p=clamp(u.w*1.3-rn*.3,0.,1.);' +
      'P=vec2(1920.+x*1930.,1090.-H*pow(d,.75)-q*k*u.z-l*u.y*(.55+.45*d)+(1.-p)*160.);S=(2.6+rn*2.6)*k*1.3;C=col(x,cr,rn);A=(.22+.6*cr)*(1.-.3*d)*w.x*p;',
    head: 'const vec3 BLUE=vec3(.18,.49,1.),SKY=vec3(.5,.76,1.),CYAN=vec3(.49,.95,.9),VIO=vec3(.62,.56,1.),GOLD=vec3(1.,.76,.36),WHITE=vec3(.9,.95,1.);' +
      'vec3 deep(float c){return c>.72?mix(SKY,WHITE,(c-.72)*2.4):mix(vec3(.07,.2,.75),SKY,c/.72);}',
  };
  function sea(t, al, o) {
    if (K.gx && o.gl) {
      ctx.field('sea' + o.gl, SEA, o.n || 15000, { head: SEAGL.head + 'vec3 col(float x,float cr,float rn){return ' + o.gl + ';}', main: SEAGL.main }, t * .001, [o.top || 790, o.lift == null ? 160 : o.lift, o.amp || .75, o.e == null ? 1 : o.e], [al, 0, 0, 0]);
      return;
    }
    var T = t * .001, top = o.top || 790, H = 1090 - top, lift = o.lift == null ? 160 : o.lift, amp = o.amp || .75, n = (o.n || 15000) * 3, e = o.e == null ? 1 : o.e;
    for (var i = 0; i < n; i += 3) {
      var x = SEA[i], d = SEA[i + 1], rn = SEA[i + 2], k = 1.15 - .73 * d, wx = x * 1920 / k, wz = d * 2200;
      var w = Math.sin(wx * .0022 + T * .7 + wz * .0012) * 44 + Math.sin(wx * .0051 - T * 1.05 + wz * .0031) * 22 + Math.sin(wz * .006 + wx * .0013 + T * .9) * 20;
      var m = Math.abs(x), l = m > .62 ? Math.pow(smooth((m - .62) / .38), 1.4) : 0, cr = clamp01(w / 150 + .5 + l * .15), p = clamp01(e * 1.3 - rn * .3);
      D.add(1920 + x * 1930, 1090 - H * Math.pow(d, .75) - w * k * amp - l * lift * (.55 + .45 * d) + (1 - p) * 160, (2.6 + rn * 2.6) * k * 1.3, o.col(x, cr, rn), (.22 + .6 * cr) * (1 - .3 * d) * al * p, 0);
    }
  }
  function deep(cr) { return cr > .72 ? mix(SKY, WHITE, (cr - .72) * 2.4) : mix([.07, .2, .75], SKY, cr / .72); }

  // Стеклянная карточка: страница или код. q: {th, kind, id, sd}; возвращает M(u, v) — точку на карточке
  function card(x, y, w, h, yaw, al, q, o) {
    o = o || {};
    var C = cam(yaw, o.pitch || 0, x, y), th = q.th;
    function M(u, v) { return C(-w / 2 + w * u, -h / 2 + h * v, 0); }
    if (!o.noglow) light(function () { blob(x, y, w * .95, h * 1.05, th[0], (o.glow || .42) * al); });
    var m0 = M(0, 0), m1 = M(1, 1), g = ctx.createLinearGradient(m0[0], m0[1], m1[0], m1[1]), P = [m0, M(1, 0), m1, M(0, 1)];
    g.addColorStop(0, 'rgba(' + (o.top || th[0]) + ',' + .88 * al + ')'); g.addColorStop(1, 'rgba(' + (o.base || '16,34,82') + ',' + .95 * al + ')');
    path(P); ctx.fillStyle = g; ctx.fill();
    K.content(M, q, o.age == null ? 6000 : o.age, al);
    path(P); ctx.strokeStyle = 'rgba(' + (o.rim || '205,230,255') + ',' + .85 * al + ')'; ctx.lineWidth = o.lw || 2; ctx.stroke();
    return M;
  }
  function tick(x, y, r, al) { // зелёный значок проверки
    if (r < .5) return;
    halo(x, y, r * 2.6, r * 2.6, GREEN, .6 * al);
    ctx.fillStyle = 'rgba(24,199,132,' + al + ')'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,' + al + ')'; ctx.lineWidth = r * .26; ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(x - r * .42, y + r * .02); ctx.lineTo(x - r * .1, y + r * .36); ctx.lineTo(x + r * .46, y - r * .32); ctx.stroke();
  }
  // Стеклянная плита моста или дороги
  function plate(P, x0, x1, y, z0, z1, th, c, al, lit) {
    var v = [P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)], b = [P(x0, y + th, z0), P(x1, y + th, z0)];
    path([v[0], v[1], b[1], b[0]]); ctx.fillStyle = css(mix(c, WHITE, .35), .95 * al); ctx.fill();
    var g = ctx.createLinearGradient(v[3][0], v[3][1], v[0][0], v[0][1]);
    g.addColorStop(0, css(mix(c, [0, 0, .06], .82), .9 * al)); g.addColorStop(1, css(mix(c, [0, 0, .1], .45 - .25 * (lit || 0)), .88 * al));
    path(v); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = css(mix(c, WHITE, .6), .8 * al); ctx.lineWidth = 2; ctx.stroke();
  }

  K.parts = { BLUE: BLUE, SKY: SKY, CYAN: CYAN, VIO: VIO, GOLD: GOLD, RED: RED, GREEN: GREEN, WHITE: WHITE, smooth: smooth, mix: mix, str: str, css: css, path: path, light: light, halo: halo, reg: reg,
    D: D, cloud: cloud, shield: shield, dome: dome, sea: sea, deep: deep, card: card, tick: tick, plate: plate, person: personShape, GLPAL: SEAGL.head, BALL: BALL, BALL2: BALL2, BALL3: BALL3 };

  // ---------- 6. Конвейер кода ----------
  var LANES6 = [{ y: 806, s: .8, gap: 178, n: 26, sp: .052 }, { y: 1004, s: 1.2, gap: 264, n: 18, sp: .078 }];
  var BADTH = ['255,56,70', '255,178,130'];
  var CRACK6 = [[[.5, .42], [.36, .3], [.3, .08], [.2, 0]], [[.5, .42], [.68, .34], [.74, .14], [.9, .06]], [[.5, .42], [.44, .62], [.5, .8], [.42, 1]], [[.5, .42], [.72, .56], [.84, .74], [1, .78]], [[.36, .3], [.14, .42], [0, .4]], [[.44, .62], [.2, .74], [.1, 1]]];
  reg('belt', function (t, a, s) {
    var e = ease(s / 1200);
    halo(1920, 930, 2300, 360, BLUE, .3 * a * e);
    LANES6.forEach(function (L, li) {
      function gy(x) { var n = (x - 1920) / 1920; return L.y - n * n * (li ? 90 : 120); }
      light(function () { // полотно: два рельса и бегущие риски
        var x;
        [10, 34].forEach(function (d, k) {
          ctx.beginPath(); for (x = -20; x <= 3860; x += 60) { if (x < 0) ctx.moveTo(x, gy(x) + d * L.s); else ctx.lineTo(x, gy(x) + d * L.s); }
          ctx.strokeStyle = 'rgba(90,150,255,' + (k ? .3 : .6) * a * e + ')'; ctx.lineWidth = k ? 2 : 3; ctx.stroke();
        });
        ctx.beginPath(); for (x = (t * L.sp) % 60 - 60; x < 3900; x += 60) { ctx.moveTo(x, gy(x) + 12 * L.s); ctx.lineTo(x - 14, gy(x) + 32 * L.s); }
        ctx.strokeStyle = 'rgba(120,175,255,' + .28 * a * e + ')'; ctx.lineWidth = 2; ctx.stroke();
      });
      var tot = L.gap * L.n;
      for (var j = 0; j < L.n; j++) {
        var raw = j * L.gap + t * L.sp, lap = Math.floor(raw / tot), x = raw - lap * tot - 330, id = j - lap * L.n + 20000;
        var n = (x - 1920) / 1920, y = gy(x) - 56 * L.s, al = a * clamp01((s - 150 - Math.abs(n) * 500) / 500), past = x - 1920;
        if (al < .01 || x > 4000) continue;
        var bad = (id * 9 % 20) < 9 && past > 0, hit = Math.exp(-Math.pow(past / 70, 2)), w = 152 * L.s, h = 112 * L.s;
        // до ворот код ещё пишется: строки появляются по мере движения
        var M = card(x, y, w, h, -.5 * n, al, { th: bad ? BADTH : K.THEMES[(id % 2) * 2], kind: 0, id: id, sd: 0 }, { age: clamp01((x + 260) / 1500) * 5200, glow: bad ? .62 : .36, top: bad ? '190,28,44' : '30,70,170', base: bad ? '62,10,24' : '12,26,66', rim: bad ? '255,190,180' : null });
        if (bad) {
          ctx.lineJoin = 'round';
          [[5, 'rgba(255,50,60,' + .45 * al + ')'], [1.6, 'rgba(255,240,232,' + .95 * al + ')']].forEach(function (z) {
            ctx.beginPath();
            CRACK6.forEach(function (p, k) { if ((id + k) % 3 === 0) return; p.forEach(function (q, i) { var r = M(q[0], q[1]); if (i) ctx.lineTo(r[0], r[1]); else ctx.moveTo(r[0], r[1]); }); });
            ctx.strokeStyle = z[1]; ctx.lineWidth = z[0] * L.s; ctx.stroke();
          });
        }
        if (hit > .03) light(function () { path([M(0, 0), M(1, 0), M(1, 1), M(0, 1)]); ctx.fillStyle = 'rgba(190,225,255,' + hit * .75 * al + ')'; ctx.fill(); });
      }
      light(function () { // ворота проверки: световая завеса поперёк полотна
        var hgt = 150 * L.s, y1 = L.y + 34 * L.s, x0 = 1920 - 20 * L.s, x1 = 1920 + 20 * L.s, g = ctx.createLinearGradient(0, y1 - hgt, 0, y1), run = (t * .0011 + li * .4) % 1;
        g.addColorStop(0, 'rgba(90,170,255,0)'); g.addColorStop(.15, 'rgba(90,170,255,' + .55 * a * e + ')'); g.addColorStop(1, 'rgba(150,220,255,' + .3 * a * e + ')');
        path([[x0, y1 - hgt], [x1, y1 - hgt + 8], [x1, y1], [x0, y1 - 8]]); ctx.fillStyle = g; ctx.fill();
        ctx.strokeStyle = 'rgba(200,232,255,' + .9 * a * e + ')'; ctx.lineWidth = 3; ctx.stroke();
        blob(1920, y1 - hgt * run, 90 * L.s, 14, '190,235,255', .95 * a * e); blob(1920, y1 - hgt * .5, 120 * L.s, hgt * .8, '70,140,255', .5 * a * e);
      });
    });
  });

  // ---------- 7. Отказ ИИ ----------
  reg('refuse', function (t, a, s) {
    var x = 530, y = 590, R = 235, shut = ease((s - 2100) / 500), e = ease(s / 900), kick = s > 2100 ? Math.exp(-(s - 2100) / 260) : 0, live = 1 - shut;
    halo(x, y, 520, 480, shut > .5 ? RED : BLUE, (.34 + kick * .5) * a * e);
    cloud(BALL2, { x: x, y: y, s: R * (1 + kick * .06), yaw: t * .00035 * (1 - shut * .7), pitch: -.2, size: 4.6, c0: mix(BLUE, [.5, .12, .22], shut), c1: mix(CYAN, [1, .42, .4], shut), form: e, far: 500,
      pick: function (X, Y, Z) { var w = Math.sin(Y * 9 - t * .004 + X * 3) * live; return [null, .75 + .5 * w, 1 + .35 * w]; } }, a);
    D.flush();
    light(function () { // «голос» ИИ: эквалайзер, после отказа вытягивается в линию
      ctx.lineCap = 'round';
      for (var k = -7; k <= 7; k++) {
        var hh = live * (14 + 46 * Math.abs(Math.sin(t * .006 + k * 1.3)) * (1 - Math.abs(k) / 9)) + 3;
        ctx.strokeStyle = css(mix(WHITE, [1, .6, .58], shut), .85 * a * e * (1 - shut * .75)); ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(x + k * 19, y - hh); ctx.lineTo(x + k * 19, y + hh); ctx.stroke();
      }
    });
    if (s > 2100) { // знак запрета из стекла
      var r = R * (1.42 - .2 * shut);
      ctx.lineCap = 'round';
      [[34, 'rgba(120,10,28,' + .75 * shut * a + ')'], [26, 'rgba(255,62,76,' + .95 * shut * a + ')'], [4, 'rgba(255,214,206,' + shut * a + ')']].forEach(function (q, k) {
        ctx.strokeStyle = q[1]; ctx.lineWidth = q[0]; var d = k === 2 ? -8 : 0, c = r * .707;
        ctx.beginPath(); ctx.arc(x, y, r + d, 0, TAU); ctx.moveTo(x - c - d * .7, y - c + d * .7); ctx.lineTo(x + c - d * .7, y + c + d * .7); ctx.stroke();
      });
      light(function () { for (var w = 0; w < 2; w++) { var ph = (t * .00035 + w * .5) % 1; ctx.strokeStyle = 'rgba(255,80,90,' + (1 - ph) * .4 * shut * a + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r * (1.08 + ph * .4), 0, TAU); ctx.stroke(); } });
    }
    K.site.bad(t, a * e, 1e5 + s, null, { x: 3320, y: 590, s: .78, yaw: -.5 });
  });

  // ---------- 8. Обрыв ----------
  var SHARDS = [];
  for (i = 0; i < 64; i++) SHARDS.push({ x: rnd(-330, 330), ph: Math.random(), s: rnd(8, 34), sp: rnd(.5, 1.2), r: rnd(0, TAU), w: rnd(-.003, .003), k: rnd(.3, 1) });
  reg('abyss', function (t, a, s) {
    var P = cam(0, .3, 1920, 900), e = ease((s - 200) / 1200);
    light(function () { // провал светится снизу
      blob(1920, 1080, 560, 520, '255,50,64', .55 * a * e); blob(1920, 1120, 300, 700, '255,110,90', .35 * a * e);
      blob(250, 800, 620, 360, '50,120,255', .4 * a); blob(3590, 620, 620, 520, '255,60,74', .32 * a * e);
    });
    for (var k = 8; k >= 0; k--) [-1, 1].forEach(function (d) { // плиты: у краёв целые, к середине проседают
      var x0 = d * (300 + k * 232), lost = k < 1 ? 1 : k < 2 ? .45 : 0, ap = clamp01((s - 150 - (8 - k) * 70) / 400), m = P(x0, 0, 0);
      var bob = lost * (26 + Math.sin(t * .0016 + k * 2 + d) * 12), c = d < 0 ? mix(BLUE, [.2, .3, .9], .2) : mix([.9, .2, .28], [.45, .08, .16], k < 4 ? 0 : .35);
      ctx.save(); ctx.translate(m[0], m[1] + bob); ctx.rotate(-lost * d * .12); ctx.translate(-m[0], -m[1]);
      plate(P, Math.min(x0, x0 + d * 212), Math.max(x0, x0 + d * 212), 0, -130, 130, 22, c, a * ap * (1 - lost * .25), d < 0 ? .6 : .2); ctx.restore();
    });
    SHARDS.forEach(function (q) { // осколки падают в провал
      var u = (t * .00016 * q.sp + q.ph) % 1, y = 880 + u * u * 420 - (1 - u) * 40 * q.k, x = 1920 + q.x * (1 - u * .35), an = q.r + t * q.w, r = q.s * (1 - u * .4), al = a * e * Math.min(1, u * 8) * (1 - u);
      ctx.beginPath(); for (var i = 0; i < 3; i++) { var b = an + i * 2.1 + q.k; ctx.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r * .7); } ctx.closePath();
      ctx.fillStyle = (q.x < 0 ? 'rgba(60,130,255,' : 'rgba(255,70,84,') + .55 * al + ')'; ctx.fill(); ctx.strokeStyle = 'rgba(235,242,255,' + .9 * al + ')'; ctx.lineWidth = 1.6; ctx.stroke();
    });
    light(function () { // разряд между краями
      var f0 = Math.floor(t / 90), live = reduce || (f0 * 7) % 11 < 6;
      for (var b = 0; b < 2; b++) {
        ctx.beginPath();
        for (var i = 0; i <= 34; i++) { var u = i / 34, j = Math.sin(u * Math.PI), h = Math.sin(f0 * 12.9 + i * 78.2 + b * 37) * 43758.5; h = (h - Math.floor(h) - .5) * 74 * j + Math.sin(u * 7 + f0 * .7 + b * 2) * 26 * j; var x = 1650 + 540 * u, y = 872 - j * 40 + h; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
        ctx.strokeStyle = 'rgba(255,90,100,' + (live ? .5 : .12) * a * e + ')'; ctx.lineWidth = 9; ctx.stroke(); ctx.strokeStyle = 'rgba(255,236,230,' + (live ? .95 : .2) * a * e + ')'; ctx.lineWidth = 2.2; ctx.stroke();
      }
    });
    K.site.ok(t, a, 2600 + s, null, { x: 262, y: 690, s: .44, yaw: .42 });
    shield(t, 3575, 610, 215, a * e, { c0: [.85, .16, .26], c1: [1, .62, .5], form: ease((s - 500) / 1800), far: 420 });
    D.flush();
  });

  // ---------- 9. Слабое звено ----------
  var SPARK = [];
  for (i = 0; i < 130; i++) SPARK.push({ d: i % 2 ? 1 : -1, a: rnd(-2.6, -.5), v: rnd(.2, .75), ph: Math.random(), sp: rnd(.7, 1.5) });
  reg('chain', function (t, a, s) {
    var e = ease((s - 100) / 1400), pull = Math.pow(Math.max(0, Math.sin(t * .0013)), 6), cx = 1920, cy = 862 + pull * 3, H = 196, hx = .9 * H, hy = -.57 * H;
    halo(cx, cy + 20, 620, 420, RED, (.42 + pull * .35) * a * e); halo(cx, 1050, 2100, 150, [.25, .4, .9], .3 * a * e);
    [-1, 1].forEach(function (d) { // провисающая цепь от руки к краю экрана
      var x0 = cx + d * hx, y0 = cy + hy, N = 17, pts = [], sag = 170 - pull * 70, k;
      for (k = 0; k <= N; k++) { var u = k / N; pts.push([x0 + d * u * 2010, y0 + (640 - y0) * u * u + Math.sin(u * Math.PI) * sag + Math.sin(t * .0012 + k * .5) * 3 * u]); }
      for (k = N - 1; k >= 0; k--) {
        var p = pts[k], q = pts[k + 1], heat = Math.exp(-k / 2.2), ap = clamp01((e * (N + 4) - (N - k)) / 3), L = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (ap <= 0) continue;
        cloud(LINK, { x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2, s: L * .78, roll: Math.atan2(q[1] - p[1], q[0] - p[0]), spin: (k % 2 ? 1.25 : .2) + Math.sin(t * .001 + k) * .06, yaw: .12, size: 6.2 + k * .08,
          c0: mix([.2, .4, .9], [.9, .16, .2], heat), c1: mix([.82, .92, 1], [1, .66, .54], heat), back: .25, body: .5 }, a * ap);
      }
      halo(x0, y0, 130 + pull * 120, 130 + pull * 120, [1, .5, .35], (.5 + pull * .5) * a * e);
    });
    cloud(HERO, { x: cx + Math.sin(t * .05) * pull * 2, y: cy, s: H, yaw: Math.sin(t * .0005) * .22, size: 5, c0: [.95, .16, .22], c1: [1, .72, .62], body: .5, back: .12, form: ease((s - 300) / 1300), far: 420,
      pick: function (X, Y) { return [null, 1.1 + pull * .5 + (Math.sin(Y * 20 - t * .006) > .9 ? .5 : 0), 1]; } }, a);
    SPARK.forEach(function (q) { // искры там, где звено не держит
      var u = (t * .0009 * q.sp + q.ph) % 1, v = q.v * 230;
      D.add(cx + q.d * (hx + Math.abs(Math.cos(q.a)) * v * u * 1.2), cy + hy + Math.sin(q.a) * v * u + 210 * u * u, 7 * (1 - u * .5), mix([1, .85, .6], RED, u), (1 - u) * (.25 + .75 * pull) * a * e, 1);
    });
    D.flush();
  });

  // ---------- 10. Рынок: планета в разрезе ----------
  reg('planet', function (t, a, s) {
    var x = 2880, y = 540, R = 425, yaw = t * .00016, e1 = ease((s - 100) / 1300), e2 = ease((s - 900) / 1200), e3 = ease((s - 1700) / 1000), pul = 1 + Math.sin(t * .003) * .05;
    halo(x, y, R * 1.9, R * 1.7, BLUE, .5 * a * e1);
    function ring(a0, a1, al) { ctx.strokeStyle = 'rgba(170,205,255,' + al + ')'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.ellipse(x, y, R * 1.42, R * .34, -.3, a0, a1); ctx.stroke(); }
    light(function () { ring(Math.PI, TAU, .35 * a * e1); });
    function open(rot) { // вырез в передней правой четверти: он не вращается вместе с планетой
      var c = Math.cos(rot), q = Math.sin(rot);
      return function (X, Y, Z) { var vx = X * c + Z * q, vz = -X * q + Z * c; return vz < .1 && vx > -.35 && Y < .45; };
    }
    var cA = open(yaw), cB = open(-yaw * 1.6);
    cloud(BALL, { x: x, y: y, s: R, yaw: yaw, pitch: .22, size: 4.6, c0: [.12, .36, .95], c1: [.6, .84, 1], back: .55, form: e1, far: 700,
      pick: function (X, Y, Z, rn, land) { if (cA(X, Y, Z)) return null; return land ? [mix([.35, .66, 1], WHITE, rn * .35), 1.35, 1.25] : [null, .5, .8]; } }, a);
    halo(x, y, R * .85, R * .85, VIO, .2 * a * e2);
    cloud(BALL2, { x: x, y: y, s: R * .6, yaw: -yaw * 1.6, pitch: .22, size: 5, c0: [.4, .34, .98], c1: [.8, .76, 1], back: .5, form: e2, far: 400,
      pick: function (X, Y, Z, rn, land) { if (cB(X, Y, Z) && rn > .1) return null; return land ? [[.74, .68, 1], 1.2, 1.2] : [null, .7, .9]; } }, a);
    D.flush();
    // ядро SOM — плотное золото, чтобы цвет совпадал с точкой в списке
    halo(x, y, R * .5 * pul, R * .5 * pul, [1, .6, .13], .75 * a * e3);
    var r0 = R * .2 * pul * e3;
    if (r0 > 1) {
      var g = ctx.createRadialGradient(x - r0 * .35, y - r0 * .4, 0, x, y, r0);
      g.addColorStop(0, css([1, .95, .74], a)); g.addColorStop(.4, css([1, .78, .34], a)); g.addColorStop(1, css([.72, .4, .07], a));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r0, 0, TAU); ctx.fill();
    }
    cloud(BALL3, { x: x, y: y, s: R * .235 * pul, yaw: yaw * 3, pitch: .2, size: 4, c0: [.9, .5, .1], c1: [1, .78, .36], back: 0, body: .2, form: e3, far: 200 }, a);
    D.flush();
    light(function () {
      var k, an;
      for (k = 0; k < 12; k++) { an = k / 12 * TAU + t * .0002; var r1 = R * (.44 + .08 * Math.sin(t * .002 + k * 2)); ctx.strokeStyle = 'rgba(255,214,130,' + .28 * a * e3 + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * R * .27, y + Math.sin(an) * R * .27); ctx.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); ctx.stroke(); }
      ring(0, Math.PI, .7 * a * e1);
      for (k = 0; k < 4; k++) { an = t * .0005 + k * TAU / 4; if (Math.sin(an) < 0) continue; var ex = Math.cos(an) * R * 1.42, ey = Math.sin(an) * R * .34; blob(x + ex * Math.cos(.3) + ey * Math.sin(.3), y - ex * Math.sin(.3) + ey * Math.cos(.3), 34, 34, '210,235,255', .95 * a * e1); }
    });
  });

  // ---------- 11. Решение ----------
  reg('solution', function (t, a, s) {
    var e = ease(s / 1500), f = ease((s - 300) / 2300);
    halo(1920, 980, 2200, 320, BLUE, .4 * a * e);
    sea(t, a, { top: 850, lift: 60, amp: .6, e: e, gl: 'rn<.12?mix(CYAN,VIO,x*.5+.5):deep(cr)', col: function (x, cr, rn) { return rn < .12 ? mix(CYAN, VIO, x * .5 + .5) : deep(cr); } });
    shield(t, 440, 520, 275, a, { form: f, far: 900, fall: 480, size: 5.4 }); shield(t, 3400, 520, 275, a, { form: f, far: 900, fall: 480, size: 5.4, ph: 1.6 });
    D.flush();
    light(function () {
      [440, 3400].forEach(function (x, k) {
        for (var w = 0; w < 3; w++) { var ph = (t * .00022 + w / 3 + k * .15) % 1; ctx.strokeStyle = foil(w / 3 + ph * .3, (1 - ph) * .5 * a * f); ctx.lineWidth = 2.6; ctx.beginPath(); ctx.ellipse(x, 878, 190 + ph * 260, 38 + ph * 52, 0, 0, TAU); ctx.stroke(); }
      });
    });
  });

  // ---------- 12. Как это работает ----------
  var CYC = 7500, T0 = 800, SLOT = 2500, HOLD = 1500, RUN = [];
  for (i = 0; i < 150; i++) RUN.push({ u: Math.random(), l: Math.floor(rnd(-3, 4)), w: rnd(26, 96), sp: rnd(.8, 1.25), c: [BLUE, CYAN, VIO, GOLD, SKY][i % 5] });
  reg('stations', function (t, a, s, A) {
    var st = A.station || []; if (st.length < 3) return;
    var ph = Math.max(0, s - T0) % CYC, seg = Math.floor(ph / SLOT), in1 = ph - seg * SLOT, e = ease(s / 900), R = 148;
    var act = [0, 1, 2].map(function (k) { return reduce ? 1 : s < T0 || k !== seg ? 0 : ease(in1 / 250) * (in1 > HOLD ? 1 - ease((in1 - HOLD) / 900) : 1); });
    var C = st.map(function (r) { return [r.x + r.w / 2, r.y + r.h / 2 + 6]; });
    light(function () { // поток кода между станциями
      ctx.lineCap = 'round';
      [0, 1].forEach(function (k) {
        var x0 = C[k][0] + 235, x1 = C[k + 1][0] - 235, go = seg === k && in1 > HOLD - 500 ? 1 : .42;
        RUN.forEach(function (q, j) {
          if (j % 2 !== k) return;
          var u = (q.u + t * .00022 * q.sp) % 1, x = x0 + (x1 - x0) * u, y = C[k][1] + q.l * 15;
          ctx.strokeStyle = css(q.c, clamp01(u / .12) * clamp01((1 - u) / .12) * (.35 + .65 * go) * a * e); ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(Math.min(x1, x + q.w), y); ctx.stroke();
        });
        if (!reduce && seg === k && in1 > HOLD) { var xx = x0 + (x1 - x0) * (in1 - HOLD) / (SLOT - HOLD); blob(xx, C[k][1], 170, 80, '120,200,255', .9 * a); blob(xx, C[k][1], 40, 40, '240,250,255', a); }
      });
      C.forEach(function (c, k) { blob(c[0], c[1] + 176, 330, 56, ['24,199,132', '60,130,255', '130,150,255'][k], (.4 + .5 * act[k]) * a * e); blob(c[0], c[1], 300, 250, k ? '60,120,255' : '24,170,150', (.16 + .34 * act[k]) * a * e); });
    });
    var c = C[0], on = act[0]; // 1 — домен: планета из точек и галочка
    cloud(BALL2, { x: c[0], y: c[1], s: R * (1 + on * .05), yaw: t * .0003, pitch: .25, size: 4.6, c0: [.08, .5, .55], c1: [.5, 1, .86], back: .35, form: ease(s / 1100), far: 400,
      pick: function (X, Y, Z, rn, land) { return land ? [mix(CYAN, WHITE, rn * .4), .9 + .5 * on, 1.2] : [null, .4 + .25 * on, .8]; } }, a);
    c = C[2]; shield(t, c[0], c[1], R * .98 * (1 + act[2] * .06), a * (.72 + .28 * act[2]), { form: ease((s - 500) / 1300), far: 420, size: 6 }); // 3 — щит
    D.flush();
    if (s > T0) tick(C[0][0] + 108, C[0][1] + 100, 38 * easeBack(clamp01((s - T0) / 500)), a);
    light(function () { for (var w = 0; w < 3; w++) { var p = (t * .0004 + w / 3) % 1; ctx.strokeStyle = 'rgba(130,180,255,' + (1 - p) * (.25 + .5 * act[2]) * a * e + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(C[2][0], C[2][1], R * (1.15 + p * .42), 0, TAU); ctx.stroke(); } });
    var sc = (t * .00038) % 2; // 2 — сайт под лучом проверки
    K.site.ok(t, a * (.8 + .2 * act[1]), 1400 + s, null, { x: C[1][0], y: C[1][1] - 6, s: .4, scan: sc > 1 ? 2 - sc : sc });
  });

  // ---------- 13. Что видно снаружи ----------
  var EYES = [[420, 250, 92], [760, 420, 66], [250, 560, 70], [560, 690, 104], [880, 760, 54], [300, 880, 60], [720, 930, 48], [900, 190, 46], [120, 360, 44]];
  function eye(t, x, y, r, look, al, id) { // глаз из точек: веки, радужка кольцами, зрачок; моргает
    var bl = reduce ? 1 : (t * .001 + id * 1.37) % 4.6, op = bl < .16 ? Math.abs(bl - .08) / .08 : 1, k, j;
    halo(x, y, r * 2.4, r * 2, RED, .42 * al);
    for (k = 0; k < 240; k++) { var u = (k % 120) / 60 - 1; D.add(x + u * r * 1.45, y + (k < 120 ? -1 : 1) * (1 - u * u) * r * .74 * op, r * .07 + 2, [1, .45, .44], .9 * al, 0); }
    var ix = x + Math.cos(look) * r * .34, iy = y + Math.sin(look) * r * .16;
    for (j = 1; j <= 4; j++) for (k = 0; k < 12 + j * 14; k++) {
      var an = k / (12 + j * 14) * TAU + j * .3 + t * .0004 * (j % 2 ? 1 : -1), rr = r * (.2 + j * .075), dy = Math.sin(an) * rr;
      if (Math.abs(iy + dy - y) > r * .66 * op) continue;
      D.add(ix + Math.cos(an) * rr, iy + dy, r * .06 + 1.5, j === 4 ? [1, .6, .55] : [1, .22, .28], (j === 4 ? .95 : .7) * al, 0);
    }
    if (op > .5) D.add(ix, iy, r * .52, [1, .88, .82], al, 1);
  }
  reg('watchers', function (t, a, s) {
    var e = ease(s / 1000), sx = 3290, sy = 650, big = [3560, 205];
    var spots = K.site.bad(t, a * e, 1e5 + s, null, { x: sx, y: sy, s: .8, yaw: -.46, dry: true }) || [];
    EYES.forEach(function (q, k) { var ap = ease((s - 300 - k * 130) / 500); if (ap > 0) eye(t, q[0], q[1], q[2] * ap, Math.atan2(sy - q[1], sx - q[0]) * .9, a * ap * .85, k); });
    var per = 900, u = reduce ? .4 : (s % per) / per, h = spots[Math.floor(s / per) % Math.max(1, spots.length)];
    if (h && s > 700) light(function () { // луч в очередную пробоину
      var w = 26 + 20 * u, an = Math.atan2(h[1] - big[1], h[0] - big[0]) + Math.PI / 2, g = ctx.createLinearGradient(big[0], big[1], h[0], h[1]);
      g.addColorStop(0, 'rgba(255,120,110,' + .85 * a + ')'); g.addColorStop(1, 'rgba(255,60,70,' + .25 * a + ')');
      path([big, [h[0] + Math.cos(an) * w, h[1] + Math.sin(an) * w], [h[0] - Math.cos(an) * w, h[1] - Math.sin(an) * w]]); ctx.fillStyle = g; ctx.fill();
      blob(h[0], h[1], 150, 150, '255,110,100', (1 - u * .6) * a); ctx.strokeStyle = 'rgba(255,220,210,' + (1 - u) * a + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(h[0], h[1], 26 + 90 * u, 0, TAU); ctx.stroke();
    });
    eye(t, big[0], big[1], 118, h ? Math.atan2(h[1] - big[1], h[0] - big[0]) : 2, a * e, .5);
    D.flush();
  });
})();
