// 3D-сцены для текстовых слайдов. Каждая привязана к элементам слайда через data-anchor,
// поэтому объекты стоят точно рядом с текстом, а не «где-то на фоне».
//   build   — ленты кода с двух сторон собираются в сайт, страница меняет дизайн;
//   crowd   — зал из ста ноутбуков: вместе со счётчиком загораются 84, по залу ходит волна;
//   leak    — тот же сайт, но взломанный: стекло треснуло, данные утекают по тем же лентам наружу;
//   swarm   — волна из 48 185 точек-уязвимостей, 3 984 из них красные;
(function () {
  'use strict';
  var S = window.Scene3D;
  if (!S || !S.kit) return;
  var K = S.kit, ctx = K.ctx, cam = K.cam, poly = K.poly, foil = K.foil, ease = K.ease, clamp01 = K.clamp01, rnd = K.rnd;
  var reduce = K.reduce, TAU = Math.PI * 2;

  function glow(x, y, r, rgb, a) {
    if (a <= 0.003) return;
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function circleXZ(r, y, n) { var p = []; for (var i = 0; i <= n; i++) { var a = i / n * TAU; p.push([Math.cos(a) * r, y, Math.sin(a) * r]); } return p; }
  function bez(p0, p1, p2, u) { var v = 1 - u; return [v * v * p0[0] + 2 * v * u * p1[0] + u * u * p2[0], v * v * p0[1] + 2 * v * u * p1[1] + u * u * p2[1]]; }
  function expo(since, delay, dur) { var p = reduce ? 1 : clamp01((since - delay) / dur); return p === 1 ? 1 : 1 - Math.pow(2, -10 * p); }

  // ---------- build: «Кто уже вайбкодил?» ----------
  // С двух краёв экрана летят ленты кода, обвивают постамент и собираются в сайт:
  // четыре стеклянных слоя, на верхнем — настоящая страница, которая раз в 7 секунд
  // пересобирается в новый дизайн. Камера смотрит сверху, центр — якорь data-anchor="stack".
  (function () {
    var PITCH = .42, SW = 380, SD = 215, GAP = 100, TH = 15, BASE = 218, RR = 486;
    var SYNTAX = ['110,170,255', '124,242,230', '170,160,255', '247,200,115', '205,220,245'];
    var LEAKC = ['255,96,96', '255,150,120', '225,70,110', '255,205,125', '255,232,224']; // те же токены, но утекающие
    var CYC = 7000, T0 = 1900;
    // заражение: 0 — сайт цел (синий), 1 — взломан (красный). Меняется по слоям, цвета смешиваются функцией mx
    var bd = 0;
    function mx(blue, red) {
      if (bd <= 0) return blue; if (bd >= 1) return red;
      var a = blue.split(','), b = red.split(',');
      return a.map(function (c, i) { return Math.round(+c + (b[i] - c) * bd); }).join(',');
    }

    // осевая линия ленты: прямая от края экрана, затем полукруг вокруг постамента
    var PATH = [], PN = 150, plen = 0;
    function smooth(x) { x = clamp01(x); return x * x * (3 - 2 * x); }
    for (var i = 0; i <= PN; i++) {
      var u = i / PN, r = RR + 2500 * Math.pow(1 - u, 2.5), th = Math.PI - .12 + (Math.PI + .3) * smooth((u - .42) / .58);
      var pt = { x: Math.cos(th) * r, z: Math.sin(th) * r * (.6 + .4 * (1 - smooth((u - .3) / .4))), y: BASE * smooth(u * 1.35) - 40 * (1 - u), w: 30 + 304 * Math.pow(1 - smooth(u * 1.25), 1.3), u: u };
      if (i) { var q = PATH[i - 1]; plen += Math.hypot(pt.x - q.x, pt.z - q.z); }
      pt.l = plen; PATH.push(pt);
    }
    // строки кода: отрезки разной длины и цвета, как подсветка синтаксиса
    var LANES = 15, TOK = [];
    for (var ln = 0; ln < LANES; ln++) {
      var row = [], x = rnd(0, 200);
      while (x < plen) {
        var words = 2 + Math.floor(rnd(0, 5));
        for (var w = 0; w < words && x < plen; w++) {
          var len = rnd(26, 150);
          var ci = Math.floor(Math.pow(Math.random(), 1.2) * SYNTAX.length);
          row.push({ x: x, len: len, c: SYNTAX[ci], c2: LEAKC[ci], a: rnd(.75, 1) });
          x += len + 20;
        }
        x += rnd(70, 300);
      }
      TOK.push({ row: row, sp: rnd(.17, .24) });
    }

    function at(l) { // индекс на осевой по длине
      var lo = 0, hi = PN;
      while (hi - lo > 1) { var m = (lo + hi) >> 1; if (PATH[m].l <= l) lo = m; else hi = m; }
      var a = PATH[lo], b = PATH[hi];
      return lo + clamp01((l - a.l) / Math.max(1e-6, b.l - a.l));
    }

    // side = 1 — лента слева (проходит перед сайтом), -1 — справа (проходит сзади)
    function ribbon(P, t, since, side, al, out) {
      var N = PN + 1, pts = new Array(LANES), open = reduce ? 1 : out ? ease((since - 1500) / 2400) : ease((since - 100) / 1900);
      for (var ln = 0; ln < LANES; ln++) {
        var v = ln / (LANES - 1) * 2 - 1, arr = pts[ln] = new Array(N);
        for (var i = 0; i < N; i++) {
          var p = PATH[i], far = 1 - smooth(p.u * 1.3), tt = reduce ? 0 : t;
          var tw = Math.sin(p.u * 7 - tt * .00042 + (side < 0 ? 1.9 : 0)) * 1.05 * far;
          var up = Math.cos(tw) * v * p.w, dep = Math.sin(tw) * v * p.w;
          var y = p.y + up + Math.sin(p.u * 5.5 - tt * .0006 + (side < 0 ? 2.4 : 0)) * 95 * far;
          arr[i] = P(p.x * side, y, (p.z + dep) * side + (side < 0 ? 460 * far : 0));
        }
      }
      return { pts: pts, open: open, side: side, t: t, al: al, out: out };
    }
    function drawRibbon(R, front) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (R.open <= 0) { ctx.restore(); return; }
      var lim = R.out ? plen : plen * R.open, from = R.out ? plen * (1 - R.open) : 0;
      R.pts.forEach(function (arr, ln) {
        var T = TOK[ln], off = reduce ? 0 : (R.t * T.sp * (R.out ? 1.5 : 1)) % plen;
        if (R.out) off = plen - off; // утечка: от сайта к краям экрана
        T.row.forEach(function (k) {
          var l0 = (k.x + off) % plen, l1 = Math.min(plen, l0 + k.len);
          if (l0 > lim || l0 < from) return;
          var i0 = at(l0), i1 = at(Math.min(l1, lim)), mid = arr[Math.round((i0 + i1) / 2)];
          if ((mid[2] < 0) !== front) return;
          var u = (i0 + i1) / 2 / PN;
          var fade = clamp01(u / .05) * clamp01((1 - u) / .16);
          var wave = reduce ? .7 : .66 + .34 * Math.pow(.5 + .5 * Math.sin(u * 15 - R.t * .0026), 2);
          var a = k.a * fade * wave * (front ? 1 : .75) * R.al;
          if (a < .02) return;
          var next = R.pts[ln ? ln - 1 : 1][Math.round((i0 + i1) / 2)];
          var gap = Math.abs(next[1] - mid[1]);
          ctx.lineWidth = Math.max(1.6, Math.min(11, gap * .42));
          ctx.strokeStyle = 'rgba(' + (R.out ? k.c2 : k.c) + ',' + a + ')';
          ctx.beginPath();
          var f = Math.floor(i0), fr = i0 - f, s = arr[f], e = arr[Math.min(PN, f + 1)];
          ctx.moveTo(s[0] + (e[0] - s[0]) * fr, s[1] + (e[1] - s[1]) * fr);
          for (var j = f + 1; j < i1; j++) ctx.lineTo(arr[j][0], arr[j][1]);
          f = Math.floor(i1); fr = i1 - f; s = arr[f]; e = arr[Math.min(PN, f + 1)];
          ctx.lineTo(s[0] + (e[0] - s[0]) * fr, s[1] + (e[1] - s[1]) * fr);
          ctx.stroke();
        });
      });
      ctx.restore();
    }

    // скруглённый прямоугольник на плоскости y
    function rrect(P, x0, z0, x1, z1, rad, y) {
      var p = [], c = [[x1 - rad, z1 - rad, 0], [x0 + rad, z1 - rad, 1], [x0 + rad, z0 + rad, 2], [x1 - rad, z0 + rad, 3]];
      c.forEach(function (o) { for (var k = 0; k <= 5; k++) { var a = (o[2] + k / 5) * Math.PI / 2; p.push(P(o[0] + Math.cos(a) * rad, y, o[1] + Math.sin(a) * rad)); } });
      return p;
    }
    function trace(p) { for (var i = 0; i < p.length; i++) { if (i) ctx.lineTo(p[i][0], p[i][1]); else ctx.moveTo(p[i][0], p[i][1]); } ctx.closePath(); }

    function slab(P, y, al, flash, dark) {
      var top = rrect(P, -SW, -SD, SW, SD, 34, y), x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      top.forEach(function (q) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); });
      // торец стекла
      ctx.save();
      ctx.beginPath(); ctx.rect(-4000, -3000, 8000, 6000); trace(top); ctx.clip('evenodd');
      var e = ctx.createLinearGradient(x0, 0, x1, 0);
      e.addColorStop(0, 'rgba(' + mx('60,130,255', '255,60,74') + ',' + al + ')'); e.addColorStop(.34, 'rgba(' + mx('175,235,255', '255,196,180') + ',' + al + ')');
      e.addColorStop(.6, 'rgba(' + mx('90,150,255', '255,92,92') + ',' + al + ')'); e.addColorStop(1, 'rgba(' + mx('120,110,235', '190,48,104') + ',' + al + ')');
      ctx.fillStyle = e;
      for (var k = 4; k >= 1; k--) { ctx.beginPath(); trace(rrect(P, -SW, -SD, SW, SD, 34, y + TH * k / 4)); ctx.fill(); }
      ctx.restore();
      // грань
      var g = ctx.createLinearGradient(x0 + (x1 - x0) * .65, y0, x0 + (x1 - x0) * .35, y1);
      if (dark) { g.addColorStop(0, 'rgba(' + mx('9,20,44', '32,8,18') + ',' + .96 * al + ')'); g.addColorStop(1, 'rgba(' + mx('18,42,92', '86,18,32') + ',' + .94 * al + ')'); }
      else { g.addColorStop(0, 'rgba(' + mx('12,28,60', '38,9,20') + ',' + .9 * al + ')'); g.addColorStop(.55, 'rgba(' + mx('20,52,112', '92,20,36') + ',' + .84 * al + ')'); g.addColorStop(1, 'rgba(' + mx('40,96,190', '170,36,50') + ',' + .8 * al + ')'); }
      ctx.beginPath(); trace(top); ctx.fillStyle = g; ctx.fill();
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      if (flash > 0) { ctx.fillStyle = 'rgba(' + mx('124,220,255', '255,120,110') + ',' + .45 * flash * al + ')'; ctx.fill(); }
      ctx.strokeStyle = 'rgba(' + mx('120,190,255', '255,90,90') + ',' + (.14 + .4 * flash) * al + ')'; ctx.lineWidth = 12; ctx.stroke();
      ctx.strokeStyle = 'rgba(' + mx('205,235,255', '255,206,200') + ',' + .9 * al + ')'; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.restore();
    }

    // начинка нижних слоёв видна в зазорах с ближней стороны
    function box(P, x0, z0, x1, z1, y, h, rgb, a) {
      var v = [P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1), P(x0, y - h, z0), P(x1, y - h, z0), P(x1, y - h, z1), P(x0, y - h, z1)];
      [[0, 3, 7, 4, .5], [0, 1, 5, 4, .8], [4, 5, 6, 7, 1]].forEach(function (f) {
        ctx.beginPath(); trace([v[f[0]], v[f[1]], v[f[2]], v[f[3]]]);
        ctx.fillStyle = 'rgba(' + rgb.map(function (c) { return Math.round(c * f[4]); }).join(',') + ',' + a + ')'; ctx.fill();
        ctx.strokeStyle = 'rgba(' + mx('150,205,255', '255,150,150') + ',' + .5 * a + ')'; ctx.lineWidth = 1.2; ctx.stroke();
      });
    }
    function inner(P, li, y, t, al) {
      var k, a, p;
      if (li === 2) { // сервер: стойки с огоньками
        for (k = 0; k < 7; k++) {
          var bx = -SW + 34 + k * 102;
          box(P, bx, -SD + 24, bx + 78, -SD + 110, y, 44, mx('38,78,150', k === 4 ? '235,50,58' : '128,34,52').split(',').map(Number), al);
          for (var d = 0; d < 3; d++) {
            p = P(bx + 18 + d * 21, y - 22, -SD + 24);
            glow(p[0], p[1], 11, d === 2 ? mx('247,200,115', '255,210,140') : mx('124,242,230', '255,80,80'), (reduce || Math.sin(t * .006 + k * 2.1 + d * 1.7) > -.2 ? .95 : .2) * al);
          }
        }
      } else if (li === 1) { // данные: цилиндры баз
        for (k = 0; k < 5; k++) {
          var ox = -SW + 90 + k * 150;
          for (var s = 0; s < 3; s++) {
            var low = [], up = [], yy = y - s * 15;
            for (a = 0; a <= 28; a++) { var an = a / 28 * TAU; low.push(P(ox + Math.cos(an) * 52, yy, -SD + 78 + Math.sin(an) * 52)); up.push(P(ox + Math.cos(an) * 52, yy - 12, -SD + 78 + Math.sin(an) * 52)); }
            ctx.beginPath(); trace(low); ctx.fillStyle = 'rgba(' + mx('70,110,215', '196,52,74') + ',' + al + ')'; ctx.fill();
            ctx.beginPath(); trace(up); ctx.fillStyle = 'rgba(' + mx('48,92,178', k === 1 ? '240,66,66' : '132,32,52') + ',' + al + ')'; ctx.fill();
            ctx.strokeStyle = 'rgba(' + mx('170,190,255', '255,170,170') + ',' + .75 * al + ')'; ctx.lineWidth = 1.5; ctx.stroke();
          }
        }
      } else { // домен и TLS: бегущие линии
        for (k = 0; k < 5; k++) {
          var z = -SD + 36 + k * 44;
          poly(P, [[-SW + 40, y, z], [SW - 40, y, z]]); ctx.strokeStyle = 'rgba(' + mx('130,185,255', '255,130,130') + ',' + .4 * al + ')'; ctx.lineWidth = 1.6; ctx.stroke();
          var ru = reduce ? .4 : (t * .00022 * (1 + k * .13) + k * .31) % 1, rx = -SW + 40 + ru * (SW * 2 - 80);
          poly(P, [[Math.max(-SW + 40, rx - 110), y, z], [rx, y, z]]); ctx.strokeStyle = 'rgba(' + mx('190,240,255', '255,190,160') + ',' + .95 * al + ')'; ctx.lineWidth = 3.5; ctx.stroke();
        }
      }
    }

    // Три дизайна страницы. Координаты — пиксели страницы 720×400, c: w белый, g серый, a акцент, s подложка, i картинка
    var HEAD = [[22, 16, 34, 20, 10, 'a'], [66, 21, 86, 10, 5, 'w'], [400, 21, 52, 9, 4, 'g'], [468, 21, 52, 9, 4, 'g'], [536, 21, 52, 9, 4, 'g'], [612, 13, 86, 26, 13, 'a']];
    var PAGES = [
      { ac: [47, 125, 255], a2: [124, 242, 230], el: HEAD.concat([ // лендинг
        [22, 70, 300, 30, 8, 'w'], [22, 110, 232, 30, 8, 'w'], [22, 158, 260, 10, 5, 'g'], [22, 176, 214, 10, 5, 'g'], [22, 206, 128, 36, 18, 'a'], [164, 206, 100, 36, 18, 's'],
        [372, 62, 326, 190, 16, 'i'],
        [22, 274, 214, 104, 12, 's'], [253, 274, 214, 104, 12, 's'], [484, 274, 214, 104, 12, 's'],
        [38, 290, 30, 30, 15, 'a'], [269, 290, 30, 30, 15, 'a'], [500, 290, 30, 30, 15, 'a'],
        [38, 334, 130, 10, 5, 'w'], [269, 334, 150, 10, 5, 'w'], [500, 334, 112, 10, 5, 'w'], [38, 354, 90, 8, 4, 'g'], [269, 354, 104, 8, 4, 'g'], [500, 354, 120, 8, 4, 'g']]) },
      { ac: [255, 138, 92], a2: [247, 200, 115], el: HEAD.concat([ // магазин
        [22, 62, 676, 104, 16, 'i'],
        [22, 184, 156, 140, 14, 'i'], [195, 184, 156, 140, 14, 'i'], [368, 184, 156, 140, 14, 'i'], [542, 184, 156, 140, 14, 'i'],
        [22, 338, 104, 11, 5, 'w'], [195, 338, 120, 11, 5, 'w'], [368, 338, 92, 11, 5, 'w'], [542, 338, 110, 11, 5, 'w'],
        [22, 358, 62, 22, 11, 'a'], [195, 358, 62, 22, 11, 'a'], [368, 358, 62, 22, 11, 'a'], [542, 358, 62, 22, 11, 'a']]) },
      { ac: [150, 116, 255], a2: [124, 200, 255], el: [ // кабинет с графиками
        [16, 16, 130, 366, 16, 's'], [32, 34, 30, 30, 15, 'a'], [72, 43, 56, 11, 5, 'w'], [32, 92, 98, 24, 8, 'a'], [32, 132, 76, 10, 5, 'g'], [32, 160, 88, 10, 5, 'g'], [32, 188, 64, 10, 5, 'g'],
        [164, 16, 166, 84, 14, 's'], [346, 16, 166, 84, 14, 's'], [528, 16, 176, 84, 14, 's'], [180, 34, 84, 22, 6, 'w'], [362, 34, 66, 22, 6, 'w'], [544, 34, 92, 22, 6, 'w'], [180, 72, 60, 9, 4, 'g'], [362, 72, 74, 9, 4, 'g'], [544, 72, 52, 9, 4, 'g'],
        [164, 116, 540, 266, 16, 's']].concat([88, 132, 108, 176, 150, 204, 168, 224].map(function (h, k) { return [190 + k * 63, 362 - h, 38, h, 8, k % 3 === 1 ? 'b' : 'a']; })) },
    ];
    function page(P, y, t, since, al, bad) {
      var tt = since - T0, n = Math.max(0, Math.floor(tt / CYC)), ph = tt - n * CYC, pg = PAGES[n % 3];
      if (reduce || bad) { ph = 3000; pg = PAGES[0]; }
      var jolt = bad && !reduce && bd > .5 && since % 1700 < 140; // сбой: блоки страницы дёргаются
      if (ph < 0) return;
      pg.el.forEach(function (e, k) {
        var inn = ease((ph - k * 55) / 620), out = clamp01((ph - (CYC - 900) - k * 14) / 420);
        if (reduce) out = 0;
        var a = al * clamp01((ph - k * 55) / 260) * (1 - out);
        if (a <= .01) return;
        var lift = 4 + (1 - inn) * 100 + out * out * 90;
        if (bad && bd > .6 && !reduce && k % 4 === 1 && Math.sin(t * .011 + k * 2.3) > .55) a *= .2;
        var X = -SW + 20 + e[0] + (jolt ? rnd(-18, 18) : 0), Z = SD - 15 - e[1];
        var q = rrect(P, X, Z - e[3], X + e[2], Z, Math.min(e[4], e[3] / 2, e[2] / 2), y - lift);
        ctx.beginPath(); trace(q);
        var A = bad ? mx(pg.ac.join(), '255,62,74') : pg.ac, B = bad ? mx(pg.a2.join(), '255,160,110') : pg.a2, c = e[5];
        if (c === 'i') {
          var m = P(X, y - lift, Z), o = P(X + e[2], y - lift, Z - e[3]), g = ctx.createLinearGradient(m[0], m[1], o[0], o[1]);
          g.addColorStop(0, 'rgba(' + B + ',' + a + ')'); g.addColorStop(1, 'rgba(' + A + ',' + a + ')'); ctx.fillStyle = g;
        } else ctx.fillStyle = c === 'w' ? 'rgba(240,247,255,' + a + ')' : c === 'g' ? 'rgba(' + mx('160,188,228', '228,160,165') + ',' + .75 * a + ')' : c === 's' ? 'rgba(' + mx('120,170,255', '255,110,110') + ',' + .2 * a + ')' : 'rgba(' + (c === 'b' ? B : A) + ',' + a + ')';
        ctx.fill();
        if (c === 's') { ctx.strokeStyle = 'rgba(' + mx('170,205,255', '255,170,170') + ',' + .5 * a + ')'; ctx.lineWidth = 1.4; ctx.stroke(); }
        if (c === 'i' && e[2] > 130) { // «фото»: солнце и горы внутри картинки
          ctx.save(); ctx.clip();
          var yy = y - lift, z0 = Z - e[3], mt = function (f, d) { return P(X + e[2] * f, yy, z0 + e[3] * d); };
          ctx.beginPath(); trace([mt(-.1, 0), mt(.28, .62), mt(.5, .28), mt(.72, .74), mt(1.1, .1), mt(1.1, -.1), mt(-.1, -.1)]);
          ctx.fillStyle = 'rgba(10,26,60,' + .42 * a + ')'; ctx.fill();
          var sn = [], rs = Math.min(e[2], e[3]) * .13; for (var d = 0; d < 20; d++) sn.push(P(X + e[2] * .5 + Math.cos(d / 20 * TAU) * rs, yy, z0 + e[3] * .78 + Math.sin(d / 20 * TAU) * rs));
          ctx.beginPath(); trace(sn); ctx.fillStyle = 'rgba(255,255,255,' + .9 * a + ')'; ctx.fill();
          ctx.restore();
        }
        if (inn < 1 && inn > 0) { // вспышка в момент посадки
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.beginPath(); trace(q);
          ctx.strokeStyle = 'rgba(190,240,255,' + (1 - inn) * a + ')'; ctx.lineWidth = 4; ctx.stroke(); ctx.restore();
        }
      });
      // блик, пробегающий по странице после сборки
      var sh = reduce || bad ? -1 : (ph - 2600) / 1300;
      if (sh > 0 && sh < 1) {
        ctx.save(); ctx.beginPath(); trace(rrect(P, -SW, -SD, SW, SD, 34, y)); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
        var sx = -SW - 200 + sh * (SW * 2 + 400);
        [[90, .07], [46, .1], [14, .16]].forEach(function (b) {
          ctx.beginPath(); trace([P(sx - b[0], y, -SD), P(sx + b[0], y, -SD), P(sx + b[0] + 120, y, SD), P(sx - b[0] + 120, y, SD)]);
          ctx.fillStyle = 'rgba(220,240,255,' + b[1] * al + ')'; ctx.fill();
        });
        ctx.restore();
      }
    }

    // Пробоины: [x, z, высота над слоем, число трещин, длина] для каждого слоя снизу вверх
    var HIT = [[[190, -150, 2, 5, 150]], [[-140, -137, 42, 6, 170]], [[67, -148, 46, 6, 170]], [[70, -20, 3, 11, 330], [-262, 96, 3, 7, 170]]];
    var CRACK = HIT.map(function (L) {
      return L.map(function (h) {
        var out = [], first = [];
        function grow(x, z, a, len, n, t0, w) {
          var p = [[x, z]];
          for (var i = 0; i < n; i++) {
            a += rnd(-.42, .42); x += Math.cos(a) * len / n; z += Math.sin(a) * len / n * .8;
            if (Math.abs(x) > SW - 8 || Math.abs(z) > SD - 8) break;
            p.push([x, z]);
            if (i > 0 && w > 1 && Math.random() < .5) grow(x, z, a + (Math.random() < .5 ? -1 : 1) * rnd(.5, .9), len * .4, 3, t0 + (i + 1) / n * .5, 1);
          }
          if (p.length > 1) out.push({ p: p, t0: t0, w: w });
          return p;
        }
        for (var j = 0; j < h[3]; j++) first.push(grow(h[0], h[1], (j + rnd(-.25, .25)) / h[3] * TAU, h[4] * rnd(.6, 1.1), 6, 0, 2));
        // «паутина» вокруг удара: соседние трещины соединены перемычками
        [1, 2].forEach(function (lv) { first.forEach(function (p, j) { var q = first[(j + 1) % first.length]; if (p[lv] && q[lv]) out.push({ p: [p[lv], q[lv]], t0: lv * .2, w: 1 }); }); });
        return out;
      });
    });
    function damage(P, li, y, t, g, al) {
      if (g <= 0) return;
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalCompositeOperation = 'lighter';
      HIT[li].forEach(function (h, hi) {
        if (li === 3 || li === 0) CRACK[li][hi].forEach(function (c) {
          var f = clamp01((g - c.t0) / .5) * (c.p.length - 1); if (f <= 0) return;
          ctx.beginPath();
          for (var i = 0; i < c.p.length && i <= Math.ceil(f); i++) {
            var m = i ? c.p[i - 1] : c.p[0], k = Math.min(1, f - i + 1), n = i ? [m[0] + (c.p[i][0] - m[0]) * k, m[1] + (c.p[i][1] - m[1]) * k] : m, q = P(n[0], y - 5, n[1]);
            if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]);
          }
          ctx.strokeStyle = 'rgba(255,50,60,' + .3 * al + ')'; ctx.lineWidth = 5 + c.w * 3; ctx.stroke();
          ctx.strokeStyle = 'rgba(255,232,224,' + (.5 + .22 * c.w) * al + ')'; ctx.lineWidth = .8 + c.w * .7; ctx.stroke();
        });
        // волны от пробоины по плоскости слоя
        for (var w = 0; w < 2; w++) {
          var ph = reduce ? .5 : (t * .0006 + hi * .37 + li * .23 + w * .5) % 1;
          poly(P, circleXZ(ph * 120, 0, 40).map(function (p) { return [Math.max(-SW, Math.min(SW, h[0] + p[0])), y - h[2], Math.max(-SD, Math.min(SD, h[1] + p[2]))]; }));
          ctx.strokeStyle = 'rgba(255,110,100,' + (1 - ph) * .75 * g * al + ')'; ctx.lineWidth = 2.6; ctx.stroke();
        }
        var c0 = P(h[0], y - h[2], h[1]), pu = reduce ? .7 : .65 + .35 * Math.sin(t * .006 + li * 1.7 + hi);
        glow(c0[0], c0[1], 105, '255,50,50', .75 * pu * g * al); glow(c0[0], c0[1], 26, '255,235,220', .95 * g * al);
      });
      ctx.restore();
    }
    // струи: из каждой пробоины данные текут в свою точку кольца
    var FRONT = PATH.filter(function (p) { return p.z < -120 && p.u > .62; }), JETS = [];
    [[3, 0, .56], [3, 1, .08], [2, 0, .68], [1, 0, .24], [0, 0, .9]].forEach(function (j) {
      var P0 = [];
      for (var k = 0; k < 26; k++) P0.push({ u: k / 26 + rnd(-.015, .015), j: rnd(-1, 1), c: LEAKC[2 + k % 3], w: rnd(2, 4.2) });
      JETS.push({ li: j[0], h: HIT[j[0]][j[1]], to: FRONT[Math.round(j[2] * (FRONT.length - 1))], ps: P0 });
    });

    // bad: слайд 4 — тот же сайт, что на слайде 2, но его взламывают на глазах
    // o — сайт как деталь другого слайда: {x, y, s, yaw, scan, dry}. Без лент и выстрела; возвращает места пробоин на сцене
    function site(bad) { return function (t, alpha, since, A, o) {
      var r = A && A.stack && A.stack[0]; if (!r && !o) return;
      var sc = o ? o.s : r.w / 930, cx = o ? o.x : r.x + r.w / 2, cy = o ? o.y : r.y + r.h * .36;
      var yaw = (o && o.yaw || -.42) + (reduce ? 0 : Math.sin(t * .00028) * .16);
      var P = cam(yaw, PITCH, 0, 0), F = cam(0, PITCH, 0, 0), al = alpha;
      ctx.save(); ctx.translate(cx, cy); ctx.scale(sc, sc);
      var HITAT = 1150, hitK = bad && !o && !reduce ? clamp01(1 - (since - HITAT) / 420) * (since > HITAT ? 1 : 0) : 0;
      if (hitK) ctx.translate(rnd(-14, 14) * hitK, rnd(-9, 9) * hitK);
      function ill(li) { return !bad ? 0 : reduce ? 1 : ease((since - HITAT - (3 - li) * 260) / 900); }
      bd = ill(2);

      // свет за сайтом и пятно на полу
      var on = reduce ? 1 : ease((since - 300) / 1600), fl = F(0, BASE, 0);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.save(); ctx.translate(0, 20); ctx.scale(1.9, .8); glow(0, 0, 620, mx('50,110,255', '255,36,56'), .3 * on * al); ctx.restore();
      ctx.save(); ctx.translate(0, fl[1]); ctx.scale(1, .36); glow(0, 0, 900, mx('70,150,255', '255,50,64'), .42 * on * al); glow(0, 0, 480, mx('150,220,255', '255,150,130'), .4 * on * al); ctx.restore();
      ctx.restore();

      var L = null, Rr = null, ys = [];
      if (!o) { L = ribbon(F, t, since, 1, al, bad); Rr = ribbon(F, t, since, -1, al, bad); drawRibbon(Rr, false); drawRibbon(L, false); }

      var breath = reduce ? 1 : 1 + Math.sin(t * .0009) * .035;
      for (var li = 0; li < 4; li++) {
        var loc = bad ? since - 100 - li * 90 : since - 700 - li * 230, dr = reduce ? 1 : ease(loc / 800), a = al * (reduce ? 1 : clamp01(loc / 300));
        if (a <= .01) continue;
        var y = (1.5 - li * dr) * GAP * breath + (1 - dr) * 40, flash = reduce ? 0 : clamp01(1 - (loc - 560) / 700) * clamp01((loc - 420) / 140);
        ys[li] = y; bd = ill(li);
        if (bad) flash = reduce ? 0 : clamp01((since - HITAT - (3 - li) * 260) / 90) * clamp01(1 - (since - HITAT - (3 - li) * 260) / 800);
        slab(P, y, a, flash, li === 3);
        if (li < 3) inner(P, li, y, t, a); else page(P, y, t, since, a, bad);
        if (bad) damage(P, li, y, t, reduce ? 1 : clamp01((since - HITAT - (3 - li) * 260) / 1300), a);
      }
      bd = 0;
      if (o && o.scan != null && ys.length === 4) { // плоскость проверки проходит сквозь слои
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        var sy = ys[3] - 46 + (ys[0] - ys[3] + 92) * o.scan, rgbS = o.scanRgb || '90,170,255';
        [[0, .26, 3.4], [9, .1, 1.2], [-9, .1, 1.2], [20, .05, 1], [-20, .05, 1]].forEach(function (q) {
          ctx.beginPath(); trace(rrect(P, -SW - 46, -SD - 46, SW + 46, SD + 46, 40, sy + q[0]));
          ctx.fillStyle = 'rgba(' + rgbS + ',' + q[1] * al + ')'; ctx.fill(); ctx.strokeStyle = 'rgba(210,235,255,' + (q[0] ? .3 : .95) * al + ')'; ctx.lineWidth = q[2]; ctx.stroke();
        });
        ctx.restore();
      }
      if (!o) { drawRibbon(Rr, true); drawRibbon(L, true); }
      if (bad && !(o && o.dry)) {
        ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
        // данные вытекают из пробоин в ленты
        var run = reduce ? 1 : clamp01((since - HITAT - 500) / 1200);
        if (run > 0 && ys.length === 4) JETS.forEach(function (d) {
          var s = P(d.h[0], ys[d.li] - d.h[2], d.h[1]), e = F(d.to.x, d.to.y, d.to.z), c = [s[0] + (e[0] - s[0]) * .8, Math.min(s[1], e[1]) - 34];
          ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.quadraticCurveTo(c[0], c[1], e[0], e[1]);
          ctx.strokeStyle = 'rgba(255,70,70,' + .22 * run * al + ')'; ctx.lineWidth = 16; ctx.stroke();
          ctx.strokeStyle = 'rgba(255,150,120,' + .4 * run * al + ')'; ctx.lineWidth = 2; ctx.stroke();
          d.ps.forEach(function (p) {
            var u = reduce ? p.u : (t * .0004 + p.u) % 1, w = Math.sin(u * Math.PI) * p.j * 11, q = bez(s, c, e, u), b = bez(s, c, e, Math.max(0, u - .035));
            ctx.strokeStyle = 'rgba(' + p.c + ',' + clamp01(u / .08) * clamp01((1 - u) / .12) * run * al + ')'; ctx.lineWidth = p.w;
            ctx.beginPath(); ctx.moveTo(b[0] + w, b[1]); ctx.lineTo(q[0] + w, q[1]); ctx.stroke();
          });
          glow(e[0], e[1], 60, '255,120,90', .5 * run * al);
        });
        // выстрел, с которого всё начинается
        var sh = reduce || o ? -1 : (since - HITAT + 260) / 260;
        if (sh > 0 && since < HITAT + 300) {
          var aim = P(HIT[3][0][0], (ys[3] || 0) - 3, HIT[3][0][1]), gun = [2150, -90], k0 = Math.max(0, Math.min(1, sh) - .45), k1 = Math.min(1, sh), fa = since > HITAT ? 1 - (since - HITAT) / 300 : 1;
          var b0 = [gun[0] + (aim[0] - gun[0]) * (fa < 1 ? .55 + .45 * (1 - fa) : k0), gun[1] + (aim[1] - gun[1]) * (fa < 1 ? .55 + .45 * (1 - fa) : k0)], b1 = [gun[0] + (aim[0] - gun[0]) * k1, gun[1] + (aim[1] - gun[1]) * k1];
          [[26, '255,50,60', .3], [9, '255,120,110', .7], [3, '255,245,235', 1]].forEach(function (w) {
            ctx.strokeStyle = 'rgba(' + w[1] + ',' + w[2] * fa * al + ')'; ctx.lineWidth = w[0]; ctx.beginPath(); ctx.moveTo(b0[0], b0[1]); ctx.lineTo(b1[0], b1[1]); ctx.stroke();
          });
          glow(b1[0], b1[1], fa < 1 ? 420 : 120, '255,120,110', .9 * fa * al);
        }
      }
      ctx.restore();
      if (!o || !bad || ys.length < 4) return;
      var spots = [];
      HIT.forEach(function (L, li) { L.forEach(function (h) { var q = P(h[0], ys[li] - h[2], h[1]); spots.push([cx + q[0] * sc, cy + q[1] * sc]); }); });
      return spots;
    }; }
    S.register('build', site(false));
    S.register('leak', site(true));
    K.site = { ok: site(false), bad: site(true) };
  })();

  // ---------- crowd: «Вайбкодят уже все» ----------
  // Зал из ста ноутбуков — сто разработчиков. Вместе со счётчиком загораются ровно 84, шестнадцать остаются тёмными.
  // Дальше по залу ходит «волна», как на стадионе, а по краям экрана вверх улетают собранные сайты.
  (function () {
    var ROWS = [[26, 778], [23, 830], [20, 890], [17, 964], [14, 1052]], CX = 1920;
    var THEMES = [['47,125,255', '124,242,230'], ['124,242,230', '47,125,255'], ['150,116,255', '124,200,255'], ['255,138,92', '247,200,115'], ['47,125,255', '190,215,255']];
    var DUR = 2600, DELAY = 350, SEATS = [], id = 0;
    ROWS.forEach(function (R, ri) {
      var step = 3700 / R[0];
      for (var c = 0; c < R[0]; c++, id++) {
        var dx = (c - (R[0] - 1) / 2) * step, n = dx / 1920, rise = Math.pow(clamp01((Math.abs(n) - .4) / .6), 1.5);
        SEATS.push({ id: id, row: ri, x: CX + dx, n: n, y: R[1] - rise * (425 - ri * 66), s: step * .0078, on: (id + 14) * 37 % 100 >= 16,
          th: THEMES[(id * 7 + ri * 3) % 5], kind: (id * 5 + ri) % 3, sd: (id * .618) % 1, roll: -Math.sign(n) * rise * .16 });
      }
    });
    // порядок включения: от центра к краям
    SEATS.filter(function (q) { return q.on; }).sort(function (a, b) { return (Math.abs(a.n) + a.sd * .22) - (Math.abs(b.n) + b.sd * .22); })
      .forEach(function (q, i) { q.at = DELAY + DUR * Math.min(1, -Math.log2(1 - (i + .5) / 84) / 10); });

    // готовые пятна света: быстрее, чем градиент на каждый ноутбук в каждом кадре
    var GLOW = {};
    function blob(x, y, rx, ry, rgb, a) {
      if (a < .01) return;
      var c = GLOW[rgb];
      if (!c) {
        c = GLOW[rgb] = document.createElement('canvas'); c.width = c.height = 128;
        var g2 = c.getContext('2d'), g = g2.createRadialGradient(64, 64, 0, 64, 64, 64);
        g.addColorStop(0, 'rgba(' + rgb + ',1)'); g.addColorStop(.35, 'rgba(' + rgb + ',.38)'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
        g2.fillStyle = g; g2.fillRect(0, 0, 128, 128);
      }
      var old = ctx.globalAlpha; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(c, x - rx, y - ry, rx * 2, ry * 2); ctx.globalAlpha = old;
    }
    function path(p) { ctx.beginPath(); for (var i = 0; i < p.length; i++) { if (i) ctx.lineTo(p[i][0], p[i][1]); else ctx.moveTo(p[i][0], p[i][1]); } ctx.closePath(); }
    // M(u, v) — точка экрана: u 0..1 слева направо, v 0..1 сверху вниз
    function bar(M, u0, v0, u1, v1, css) { path([M(u0, v0), M(u1, v0), M(u1, v1), M(u0, v1)]); ctx.fillStyle = css; ctx.fill(); }
    function content(M, q, age, a) {
      var A = q.th[0], B = q.th[1], k, g;
      if (q.kind === 0) { // код печатается строка за строкой
        var LEN = [.5, .72, .4, .62, .8, .34, .58], IND = [0, .08, .16, .16, .08, .08, 0], cyc = reduce ? 9 : (age * .0016 + q.sd * 4) % 11;
        for (k = 0; k < 7; k++) {
          var f = clamp01(cyc - k); if (!f) break;
          var v = .12 + k * .115, u = .1 + IND[k], L = LEN[(k + q.id) % 7] * .85 * f, m = Math.min(L, .16);
          bar(M, u, v, u + m, v + .055, 'rgba(' + B + ',' + a + ')');
          if (L > .2) bar(M, u + .2, v, u + L, v + .055, 'rgba(225,235,255,' + .85 * a + ')');
        }
      } else if (q.kind === 1) { // лендинг
        bar(M, .08, .1, .22, .16, 'rgba(' + B + ',' + a + ')'); bar(M, .74, .1, .92, .16, 'rgba(255,255,255,' + .5 * a + ')');
        bar(M, .08, .27, .5, .36, 'rgba(255,255,255,' + .95 * a + ')'); bar(M, .08, .41, .4, .46, 'rgba(255,255,255,' + .45 * a + ')');
        bar(M, .08, .53, .28, .62, 'rgba(' + B + ',' + a + ')'); bar(M, .56, .26, .92, .62, 'rgba(' + B + ',' + .8 * a + ')');
        for (k = 0; k < 3; k++) bar(M, .08 + k * .29, .72, .34 + k * .29, .9, 'rgba(255,255,255,' + .28 * a + ')');
      } else { // графики
        bar(M, .08, .1, .4, .18, 'rgba(255,255,255,' + .9 * a + ')');
        for (k = 0; k < 6; k++) {
          g = .2 + .42 * (.5 + .5 * Math.sin(q.id + k * 1.4 + (reduce ? 0 : age * .0011)));
          bar(M, .1 + k * .14, .9 - g, .19 + k * .14, .9, 'rgba(' + (k % 2 ? B : '235,243,255') + ',' + .92 * a + ')');
        }
      }
    }

    function laptop(q, t, since, a) {
      var age = reduce ? 3000 : since - (q.at || 1e9), lit = q.on ? ease(age / 420) : 0, pop = reduce || !q.on ? 0 : clamp01(age / 120) * clamp01(1 - age / 900);
      // волна по залу: каждые 6 секунд слева направо
      var wv = 0;
      if (!reduce && since > 4200 && !q.solo) { var w = (since - 4200) % 6000 / 2600 * 2.6 - 1.3; wv = Math.exp(-Math.pow((q.n - w) / .13, 2)); }
      var inn = reduce ? 1 : ease((since - q.row * 60 - Math.abs(q.n) * 260) / 700), al = a * inn;
      if (al < .01) return;
      var x = q.x, y = q.y + (1 - inn) * 70 - wv * 26 * q.s - pop * 12 + (reduce ? 0 : Math.sin(t * .0011 + q.n * 5 + q.row * .7) * 4), s = q.s * (1 + wv * .06 + pop * .07);
      var C = cam(-q.n * .62, .36, 0, 0), cr = Math.cos(q.roll), sr = Math.sin(q.roll);
      function P(px, py, pz) { var r = C(px, py, pz), X = r[0] * s, Y = r[1] * s; return [x + X * cr - Y * sr, y + X * sr + Y * cr]; }
      function M(u, v) { return P(-44 + 88 * u, -4 - 58 * (1 - v), 1.5 + 17 * (1 - v)); }
      var A = q.th[0], br = lit * (.82 + .3 * wv + .5 * pop), mid = M(.5, .5);

      if (lit) { ctx.globalCompositeOperation = 'lighter'; blob(mid[0], mid[1], 118 * s, 92 * s, A, .62 * br * al); ctx.globalCompositeOperation = 'source-over'; }
      // корпус
      var b = [P(-48, 0, 0), P(48, 0, 0), P(50, 0, -58), P(-50, 0, -58)], e0 = P(-50, 4.5, -58), e1 = P(50, 4.5, -58);
      path([b[3], b[2], e1, e0]); ctx.fillStyle = lit ? 'rgba(120,170,240,' + (.3 + .6 * lit) * al + ')' : 'rgba(38,58,92,' + al + ')'; ctx.fill();
      path(b); ctx.fillStyle = 'rgba(17,34,64,' + al + ')'; ctx.fill();
      if (lit) { // свет экрана на клавиатуре
        var h0 = P(0, 0, 0), h1 = P(0, 0, -58), kg = ctx.createLinearGradient(h0[0], h0[1], h1[0], h1[1]);
        kg.addColorStop(0, 'rgba(' + A + ',' + .85 * br * al + ')'); kg.addColorStop(1, 'rgba(' + A + ',' + .1 * al + ')'); ctx.fillStyle = kg; ctx.fill();
      }
      ctx.strokeStyle = lit ? 'rgba(190,220,255,' + .55 * al + ')' : 'rgba(90,118,160,' + .5 * al + ')'; ctx.lineWidth = 1.3; ctx.stroke();
      ctx.strokeStyle = 'rgba(8,18,38,' + .75 * al + ')'; ctx.lineWidth = 3.4 * s; ctx.beginPath();
      for (var k = 0; k < 3; k++) { var k0 = P(-40, 0, -10 - k * 9), k1 = P(40, 0, -10 - k * 9); ctx.moveTo(k0[0], k0[1]); ctx.lineTo(k1[0], k1[1]); }
      ctx.stroke();
      // крышка и экран
      path([M(-.05, -.06), M(1.05, -.06), M(1.05, 1.05), M(-.05, 1.05)]);
      ctx.fillStyle = 'rgba(11,22,44,' + al + ')'; ctx.fill();
      ctx.strokeStyle = lit ? 'rgba(205,232,255,' + (.5 + .5 * lit) * al + ')' : 'rgba(90,118,160,' + .55 * al + ')'; ctx.lineWidth = lit ? 2 : 1.4; ctx.stroke();
      if (!lit) return;
      path([M(0, 0), M(1, 0), M(1, 1), M(0, 1)]);
      var m0 = M(0, 0), m1 = M(1, 1), sg = ctx.createLinearGradient(m0[0], m0[1], m1[0], m1[1]);
      sg.addColorStop(0, 'rgba(' + A + ',' + (q.kind ? .95 : .62) * lit * al + ')'); sg.addColorStop(1, 'rgba(22,44,100,' + lit * al + ')');
      ctx.fillStyle = sg; ctx.fill();
      content(M, q, age, lit * al);
      var fl = Math.max(pop, wv * .34);
      if (fl > .02) { path([M(0, 0), M(1, 0), M(1, 1), M(0, 1)]); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(200,228,255,' + fl * .8 * al + ')'; ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
    }

    // сайты-фонарики: поднимаются над боковыми трибунами, поля у текста свободны
    var LAMP = [];
    for (var i = 0; i < 30; i++) LAMP.push({ id: i * 3 + 1, side: i % 2 ? 1 : -1, d: 1130 + ((i >> 1) * .618 % 1) * 730, u: ((i >> 1) + (i % 2) * .5) / 15, sp: 1, s: rnd(.62, 1.15), ph: rnd(0, TAU), th: THEMES[i % 5], kind: 1 + i % 2, sd: 0 });
    function lamp(q, t, since, a) {
      var go = reduce ? 1 : ease((since - 2200) / 1800), u = reduce ? q.u : (q.u + t * .000075 * q.sp) % 1, al = a * go * clamp01(u / .16) * clamp01((1 - u) / .3);
      if (al < .01) return;
      var sway = reduce ? 0 : Math.sin(t * .0006 + q.ph), x = CX + q.side * q.d + sway * 26, y = 660 - u * 640 - Math.abs(q.d - 1100) * .18, s = q.s * (1 - u * .28);
      var C = cam(-q.side * .42 + sway * .35, -.12 + Math.cos(t * .0005 + q.ph) * .1, 0, 0);
      function M(U, V) { var r = C(-52 + 104 * U, -36 + 72 * V, 0); return [x + r[0] * s, y + r[1] * s]; }
      ctx.globalCompositeOperation = 'lighter'; blob(x, y, 130 * s, 110 * s, q.th[0], .55 * al); ctx.globalCompositeOperation = 'source-over';
      path([M(0, 0), M(1, 0), M(1, 1), M(0, 1)]);
      var m0 = M(0, 0), m1 = M(1, 1), g = ctx.createLinearGradient(m0[0], m0[1], m1[0], m1[1]);
      g.addColorStop(0, 'rgba(' + q.th[0] + ',' + .92 * al + ')'); g.addColorStop(1, 'rgba(20,42,96,' + .92 * al + ')'); ctx.fillStyle = g; ctx.fill();
      content(M, q, t, al);
      path([M(0, 0), M(1, 0), M(1, 1), M(0, 1)]); ctx.strokeStyle = 'rgba(215,236,255,' + .85 * al + ')'; ctx.lineWidth = 1.8; ctx.stroke();
    }

    K.laptop = laptop; K.blob = blob; K.content = content; K.THEMES = THEMES;

    S.register('crowd', function (t, a, since, A) {
      var r = A.num && A.num[0], e = expo(since, DELAY, DUR);
      ctx.save();
      // зарево над залом и свет за числом
      ctx.globalCompositeOperation = 'lighter';
      blob(CX, 900, 2300, 420, '47,110,255', .34 * e * a);
      if (r) blob(r.x + r.w / 2, r.y + r.h / 2, r.w * .95, r.h * 1.05, '47,125,255', .34 * e * a);
      ctx.globalCompositeOperation = 'source-over';
      LAMP.forEach(function (q) { lamp(q, t, since, a); });
      SEATS.forEach(function (q) { laptop(q, t, since, a); });
      ctx.restore();
    });
  })();

  // ---------- swarm: «Уязвимостей с каждым годом всё больше» ----------
  // Волна ровно из 48 185 точек: одна точка — одна уязвимость за 2025 год. 3 984 из них — критические, красные.
  // Точки появляются вместе с первым счётчиком, краснеют вместе со вторым; справа волна встаёт стеной.
  // Рисует WebGL; если его нет — те же точки выводятся обычным canvas.
  (function () {
    var N = 48185, RED = 3984, pts = null, gl = null, cv = null, prog = null, U = {}, ready = false, dead = false;
    var D1 = 350, T1 = 2600, D2 = 1900, T2 = 1900; // совпадают с data-delay и data-dur счётчиков

    function make() { // x −1..1, глубина 0..1, случайность, очередь появления, очередь покраснения (−1 — обычная)
      var i, idx = [], key = new Float32Array(N);
      pts = new Float32Array(N * 5);
      for (i = 0; i < N; i++) {
        var x = Math.random() * 2 - 1;
        // справа волна выше — там и точек больше
        if (Math.random() < .16) x = 1 - Math.pow(Math.random(), 1.4) * .34;
        pts[i * 5] = x; pts[i * 5 + 1] = Math.random(); pts[i * 5 + 2] = Math.random(); pts[i * 5 + 4] = -1;
        key[i] = (x * .5 + .5) * .7 + Math.random() * .3; idx.push(i);
      }
      idx.sort(function (a, b) { return key[a] - key[b]; }).forEach(function (j, n) { pts[j * 5 + 3] = n / N; });
      for (i = 0; i < RED; i++) { var r = i + Math.floor(Math.random() * (N - i)), q = idx[r]; idx[r] = idx[i]; idx[i] = q; pts[q * 5 + 4] = i / RED; }
    }
    var VS = 'attribute vec4 a;attribute float r;uniform float t,e,c,px;varying vec4 v;varying float red;' +
      'void main(){float x=a.x,d=a.y,k=mix(1.15,.42,d),wx=x*1920./k,wz=d*2200.;' +
      'float w=sin(wx*.0022+t*.7+wz*.0012)*44.+sin(wx*.0051-t*1.05+wz*.0031)*22.+sin(wz*.006+wx*.0013+t*.9)*20.;' +
      'w*=mix(1.45,1.,d);float s=smoothstep(.66,1.,x),l=smoothstep(.7,1.,-x);' +
      'float y=1085.-385.*pow(d,.75)-w*k-pow(s,1.5)*mix(330.,600.,d)-pow(l,1.5)*mix(60.,190.,d)-(x+1.)*14.;' +
      'float p=smoothstep(0.,.05,e*1.05-a.w),h=r<0.?0.:smoothstep(0.,.06,c*1.06-r);y+=(1.-p)*170.;' +
      'float fl=step(.9,a.z)*step(.12,s),ph=fract(t*.16+a.z*97.);y-=fl*ph*210.*s;float sp=mix(1.,1.-ph,fl);' +
      'float cr=clamp(w/105.*.5+.5+s*.35,0.,1.),pop=h*(1.-h)*4.;' +
      'vec3 b=mix(vec3(.08,.24,.85),vec3(.35,.72,1.),cr);b=mix(b,vec3(.86,.96,1.),smoothstep(.78,1.,cr));' +
      'float pu=.72+.28*sin(t*3.+a.z*40.);vec3 q=mix(b,vec3(1.,.16,.2)*pu*1.35,h);' +
      'v=vec4(q,p*sp*mix(.35+.55*cr,1.,h)*mix(1.,.72,d));red=h;y-=h*12.*k;' +
      'gl_PointSize=max(1.5,mix((3.2+a.z*2.6)*k,(14.+a.z*7.)*k,h)+pop*26.*k)*px;' +
      'gl_Position=vec4(x*1.005,1.-y/540.,0.,1.);}';
    var FS = 'precision mediump float;varying vec4 v;varying float red;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;' +
      'float soft=1.-smoothstep(.35,1.,d),halo=pow(1.-d,1.8)*.8+(1.-smoothstep(.12,.34,d));float a=mix(soft,halo,red)*v.a;' +
      'vec3 c=v.rgb+red*vec3(.5,.34,.3)*(1.-smoothstep(0.,.26,d));gl_FragColor=vec4(c*a,a);}';
    function init() {
      make();
      try {
        cv = document.createElement('canvas');
        gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
        if (!gl) throw 0;
        prog = gl.createProgram();
        [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function (q) {
          var s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s);
          if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
          gl.attachShader(prog, s);
        });
        gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
        gl.useProgram(prog);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, pts, gl.STATIC_DRAW);
        var a = gl.getAttribLocation(prog, 'a'), r = gl.getAttribLocation(prog, 'r');
        gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 4, gl.FLOAT, false, 20, 0);
        gl.enableVertexAttribArray(r); gl.vertexAttribPointer(r, 1, gl.FLOAT, false, 20, 16);
        ['t', 'e', 'c', 'px'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.clearColor(0, 0, 0, 0);
        cv.addEventListener('webglcontextlost', function () { dead = true; });
      } catch (err) { dead = true; if (err && err.message) console.warn('Волна без WebGL:', err.message); }
      ready = true;
    }
    function step(a, b, x) { x = clamp01((x - a) / (b - a)); return x * x * (3 - 2 * x); }
    function plain(t, e, c, al) { // запасной вывод без WebGL, та же форма волны
      for (var pass = 0; pass < 2; pass++) {
        for (var i = 0; i < N * 5; i += 5) {
          var r = pts[i + 4], hot = r >= 0 && r < c; if (hot !== !!pass || pts[i + 3] > e) continue;
          var x = pts[i], d = pts[i + 1], k = 1.15 - .73 * d, wx = x * 1920 / k, wz = d * 2200;
          var w = Math.sin(wx * .0022 + t * .7 + wz * .0012) * 44 + Math.sin(wx * .0051 - t * 1.05 + wz * .0031) * 22 + Math.sin(wz * .006 + wx * .0013 + t * .9) * 20; w *= 1.45 - .45 * d;
          var y = 1085 - 385 * Math.pow(d, .75) - w * k - Math.pow(step(.66, 1, x), 1.5) * (330 + 270 * d) - Math.pow(step(.7, 1, -x), 1.5) * (60 + 130 * d) - (x + 1) * 14;
          var cr = clamp01(w / 172 + .5), z = (hot ? 7 : 3.4) * k;
          ctx.fillStyle = hot ? 'rgba(255,90,90,' + .95 * al + ')' : cr > .66 ? 'rgba(150,215,255,' + .8 * al + ')' : cr > .33 ? 'rgba(80,150,255,' + .6 * al + ')' : 'rgba(40,90,220,' + .5 * al + ')';
          ctx.fillRect(1920 + x * 1920 - z / 2, y - z / 2, z, z);
        }
      }
    }

    S.register('swarm', function (t, a, since, A) {
      if (!ready) init();
      var e = expo(since, D1, T1), c = expo(since, D2, T2), T = reduce ? 4 : t * .001, n = A.num || [];
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.save(); ctx.translate(1920, 900); ctx.scale(1, .16); glow(0, 0, 2300, '40,100,255', .42 * e * a); ctx.restore();
      ctx.save(); ctx.translate(3780, 620); ctx.scale(.7, 1); glow(0, 0, 760, '60,130,255', .3 * e * a); ctx.restore();
      n.forEach(function (r, i) {
        ctx.save(); ctx.translate(r.x + r.w / 2, r.y + r.h / 2); ctx.scale(1, .5);
        glow(0, 0, r.w * .95, i ? '255,60,70' : '60,130,255', (i ? .34 * c : .3 * e) * a); ctx.restore();
      });
      if (!dead) {
        var px = K.px(), w = Math.max(1, Math.round(3840 * px)), h = Math.max(1, Math.round(1080 * px));
        if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
        gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1f(U.t, T % 10000); gl.uniform1f(U.e, e); gl.uniform1f(U.c, c); gl.uniform1f(U.px, px);
        gl.drawArrays(gl.POINTS, 0, N);
        ctx.globalAlpha = a; ctx.drawImage(cv, 0, 0, 3840, 1080);
      } else plain(T, e, c, a);
      ctx.restore();
    });
  })();
})();
