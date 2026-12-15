// 3D-сцены слайдов 14–26. Детали (точки, щит, купол, море, карточка) — из scenes4.js, kit.parts.
//   towers   — 14: город из 15 башен-направлений, высота — число проверок (логарифм);
//   scan     — 15: данные терминала летят в кольцо оценки, рядом луч проходит по сайту;
//   verdict  — 16: слева защищённый сайт под куполом, справа взломанный;
//   guilloche— 17: щит и защитный узор, как на банкноте;
//   clients  — 18: магазин, рабочие места студии, ракета стартапа;
//   coins    — 19: одна монета = $5; слева 1600 монет (ISO/SOC 2), справа 800 (пентест), у нас — одна;
//   pipe     — 20: поток клиентов по стеклянной трубе каждый месяц добавляет монету;
//   proof    — 21: ровно 23 сайта со значком проверки;
//   ascent   — 22: дорога вверх: продукт, продвижение, цель;
//   crew7    — 23: семь человек из точек, связанных одной сетью;
//   horizon  — 24: планета сайтов, на которых загораются значки;
//   invest   — 25: поток золота от суммы к трём направлениям и к цели;
//   finale   — 26: защищённый сайт под куполом, щит и море точек.
(function () {
  'use strict';
  var S = window.Scene3D;
  if (!S || !S.kit || !S.kit.parts) return;
  var K = S.kit, X = K.parts, ctx = K.ctx, cam = K.cam, poly = K.poly, foil = K.foil, ease = K.ease, easeBack = K.easeBack, clamp01 = K.clamp01, rnd = K.rnd, blob = K.blob;
  var reduce = K.reduce, TAU = Math.PI * 2, i;
  var BLUE = X.BLUE, SKY = X.SKY, CYAN = X.CYAN, VIO = X.VIO, GOLD = X.GOLD, RED = X.RED, GREEN = X.GREEN, WHITE = X.WHITE;
  var mix = X.mix, str = X.str, css = X.css, path = X.path, light = X.light, halo = X.halo, reg = X.reg, D = X.D, cloud = X.cloud, shield = X.shield, dome = X.dome, sea = X.sea, deep = X.deep, card = X.card, tick = X.tick, smooth = X.smooth;

  function bez(p, u) { var v = 1 - u, a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, d = u * u * u; return [a * p[0][0] + b * p[1][0] + c * p[2][0] + d * p[3][0], a * p[0][1] + b * p[1][1] + c * p[2][1] + d * p[3][1]]; }
  // поток точек по кривой: pts — {u, j, sp, rn}; wide(u) — ширина, col(u, rn) → цвет
  function stream(pts, t, curve, wide, col, al, size, speed) {
    pts.forEach(function (q) {
      var u = (q.u + t * speed * q.sp) % 1, p = bez(curve, u), n = bez(curve, Math.min(1, u + .01)), dx = n[0] - p[0], dy = n[1] - p[1], L = Math.hypot(dx, dy) || 1, w = wide(u) * q.j;
      D.add(p[0] - dy / L * w, p[1] + dx / L * w, size * (.7 + q.rn * .7), col(u, q.rn), clamp01(u / .06) * clamp01((1 - u) / .06) * al * (.5 + .5 * q.rn), q.rn > .93 ? 1 : 0);
    });
  }
  function grains(n) { var p = []; for (var k = 0; k < n; k++) p.push({ u: Math.random(), j: rnd(-1, 1) * Math.sqrt(Math.random()), sp: rnd(.75, 1.25), rn: Math.random() }); return p; }
  function rings(x, y, rx, ry, t, n, col, al, sp) { light(function () { for (var w = 0; w < n; w++) { var p = (t * (sp || .0004) + w / n) % 1; ctx.strokeStyle = 'rgba(' + col + ',' + (1 - p) * al + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y, rx * (1 + p), ry * (1 + p), 0, 0, TAU); ctx.stroke(); } }); }

  // Монета: ребро и лицевая сторона. Стопка: n монет в столбике высотой h
  function stack(x, y, w, n, h, al, dead) {
    if (n < 1 || al < .01) return;
    var ry = w * .3, c0 = mix(GOLD, [.36, .38, .46], dead), c1 = mix([1, .93, .7], [.62, .66, .74], dead), dark = mix([.45, .26, .06], [.12, .14, .2], dead), g = ctx.createLinearGradient(x - w, 0, x + w, 0), k;
    g.addColorStop(0, css(dark, al)); g.addColorStop(.28, css(c0, al)); g.addColorStop(.42, css(c1, al)); g.addColorStop(.62, css(c0, al)); g.addColorStop(1, css(dark, al));
    ctx.beginPath(); ctx.ellipse(x, y, w, ry, 0, 0, Math.PI); ctx.lineTo(x - w, y - h); ctx.ellipse(x, y - h, w, ry, 0, Math.PI, 0, true); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
    ctx.beginPath(); for (k = 1; k < n; k++) { ctx.moveTo(x + w, y - h * k / n); ctx.ellipse(x, y - h * k / n, w, ry, 0, 0, Math.PI); }
    ctx.strokeStyle = css(mix(dark, [0, 0, 0], .35), .7 * al); ctx.lineWidth = Math.min(2, h / n * .3); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x, y - h, w, ry, 0, 0, TAU); ctx.fillStyle = css(mix(c0, c1, .45), al); ctx.fill(); ctx.strokeStyle = css(c1, al); ctx.lineWidth = 1.8; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x, y - h, w * .68, ry * .68, 0, 0, TAU); ctx.strokeStyle = css(dark, .6 * al); ctx.lineWidth = 1.6; ctx.stroke();
  }
  // Одна крупная монета, вращается; на ней щит
  function coin(x, y, r, t, al, c) {
    if (al < .01) return;
    var an = reduce ? .5 : t * .0016, cs = Math.cos(an), w = Math.max(.06, Math.abs(cs)), th = r * .13 * Math.sin(an) * (cs < 0 ? -1 : 1), g;
    halo(x, y, r * 2.4, r * 2.4, GOLD, .75 * al);
    ctx.fillStyle = css([.5, .3, .08], al); ctx.beginPath(); ctx.ellipse(x + th, y, r * w, r, 0, 0, TAU); ctx.fill(); ctx.fillRect(Math.min(x, x + th), y - r, Math.abs(th), r * 2);
    g = ctx.createLinearGradient(x - r * w, y - r, x + r * w, y + r); g.addColorStop(0, css([1, .95, .75], al)); g.addColorStop(.5, css(GOLD, al)); g.addColorStop(1, css([.72, .46, .14], al));
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, r * w, r, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = css([1, .96, .8], al); ctx.lineWidth = 2.5; ctx.stroke();
    ctx.strokeStyle = css([.55, .33, .08], .8 * al); ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y, r * .8 * w, r * .8, 0, 0, TAU); ctx.stroke();
    ctx.lineJoin = 'round'; ctx.lineWidth = r * .09; ctx.beginPath();
    [[0, -.5], [.42, -.34], [.42, .02], [0, .52], [-.42, .02], [-.42, -.34], [0, -.5]].forEach(function (p, k) { if (k) ctx.lineTo(x + p[0] * r * w, y + p[1] * r); else ctx.moveTo(x + p[0] * r * w, y + p[1] * r); });
    ctx.moveTo(x - .2 * r * w, y - .12 * r); ctx.lineTo(x, y + .24 * r); ctx.lineTo(x + .2 * r * w, y - .12 * r); ctx.stroke();
  }

  // ---------- 14. Город проверок ----------
  var CATS = [['DNS', 30], ['Почта', 40], ['TLS', 177], ['Заголовки', 45], ['Cookies', 20], ['HTTPS', 20], ['Файлы', 5095], ['Раскрытие', 35],
    ['CVE', 104], ['Инъекции', 50], ['Вход', 30], ['API', 30], ['Сеть', 1023], ['Поддомены', 20], ['Контент', 20]];
  var RAIN = []; for (i = 0; i < 900; i++) RAIN.push({ a: rnd(0, TAU), r: Math.sqrt(Math.random()) * 560, u: Math.random(), sp: rnd(.6, 1.4), rn: Math.random() });
  reg('towers', function (t, a, s) {
    var cx = 2990, cy = 778, RING = 412, yaw = t * .00012, P = cam(0, .34, cx, cy), e0 = ease(s / 900), k;
    halo(cx, cy + 30, 1000, 300, BLUE, .6 * a * e0); halo(cx, cy - 200, 640, 560, VIO, .22 * a * e0);
    function disc(r, y) { var p = []; for (var i = 0; i <= 90; i++) { var an = i / 90 * TAU; p.push([Math.cos(an) * r * e0, y, Math.sin(an) * r * e0]); } return p; }
    // стеклянная площадка
    poly(P, disc(RING + 110, 26), true); ctx.fillStyle = css([.3, .55, 1], .75 * a); ctx.fill();
    poly(P, disc(RING + 110, 0), true); ctx.fillStyle = css([.035, .09, .22], .97 * a); ctx.fill(); ctx.strokeStyle = css(WHITE, .8 * a); ctx.lineWidth = 2.4; ctx.stroke();
    light(function () { [RING + 60, RING - 90, RING * .4].forEach(function (r, i) { poly(P, disc(r, 0), true); ctx.strokeStyle = 'rgba(110,165,255,' + [.35, .3, .45][i] * a + ')'; ctx.lineWidth = 2; ctx.stroke(); }); });
    for (k = 0; k < RAIN.length; k++) { // искры поднимаются над городом
      var q = RAIN[k], u = (t * .00009 * q.sp + q.u) % 1, p0 = P(Math.cos(q.a + yaw) * q.r, -u * 620, Math.sin(q.a + yaw) * q.r);
      D.add(p0[0], p0[1], (3 + q.rn * 3) * p0[3], q.rn < .7 ? SKY : CYAN, Math.sin(u * Math.PI) * .6 * a * e0, 0);
    }
    D.flush();
    var names = [];
    var items = CATS.map(function (c, i) {
      var an = i / CATS.length * TAU + yaw, x = Math.cos(an) * RING, z = Math.sin(an) * RING, e = ease((s - 300 - i * 80) / 1000);
      return { c: c, i: i, x: x, z: z, an: an, h: (34 + Math.log10(c[1]) * 135) * e, e: e, d: P(x, 0, z)[2] };
    }).sort(function (p, q) { return q.d - p.d; });
    var core = P(0, 0, 0), top = P(0, -560, 0), coreDone = false;
    function beam() { coreDone = true; light(function () { var g = ctx.createLinearGradient(0, core[1], 0, top[1]); g.addColorStop(0, 'rgba(120,190,255,' + .8 * a * e0 + ')'); g.addColorStop(1, 'rgba(120,190,255,0)'); ctx.fillStyle = g; ctx.fillRect(core[0] - 26, top[1], 52, core[1] - top[1]); ctx.fillRect(core[0] - 6, top[1], 12, core[1] - top[1]); blob(core[0], core[1], 240, 90, '120,190,255', .9 * a * e0); }); }
    items.forEach(function (it) {
      if (it.e <= .01) return;
      if (!coreDone && it.d < 0) beam();
      var w = 46, big = it.c[1] >= 100, dep = clamp01(1.05 - it.d / (RING * 3)), al = a * Math.min(1, it.e * 1.5), c = it.c[1] > 500 ? GOLD : [BLUE, SKY, CYAN, VIO][it.i % 4];
      var cs = Math.cos(-it.an), sn = Math.sin(-it.an), C = [[-w, -w], [w, -w], [w, w], [-w, w]].map(function (o) { return [it.x + o[0] * cs + o[1] * sn, it.z - o[0] * sn + o[1] * cs]; });
      var lo = C.map(function (o) { return P(o[0], 0, o[1]); }), hi = C.map(function (o) { return P(o[0], -it.h, o[1]); });
      light(function () { blob((lo[0][0] + lo[2][0]) / 2, (lo[0][1] + lo[2][1]) / 2, 130, 48, str(c), .6 * al); });
      [0, 1, 2, 3].map(function (f) { var g = (f + 1) % 4; return { f: f, g: g, d: lo[f][2] + lo[g][2] }; }).sort(function (p, q) { return q.d - p.d; }).slice(2).forEach(function (f, n) {
        var A = lo[f.f], B = lo[f.g], A1 = hi[f.f], B1 = hi[f.g], g = ctx.createLinearGradient(0, Math.min(A1[1], B1[1]), 0, Math.max(A[1], B[1])), sh = n ? 1 : .62;
        g.addColorStop(0, css(mix(mix(c, [0, .02, .1], .25), [0, 0, 0], 1 - sh), .96 * al)); g.addColorStop(1, css(mix([.03, .07, .2], [0, 0, 0], 1 - sh), .96 * al));
        path([A, B, B1, A1]); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = css(mix(c, WHITE, .5), .75 * al * dep); ctx.lineWidth = 1.8; ctx.stroke();
        // окна: светятся вразнобой
        var rows = Math.floor(it.h / 26);
        for (var r = 0; r < rows; r++) for (var m = 0; m < 3; m++) {
          var v0 = (r + .3) / rows, v1 = (r + .72) / rows, u0 = .14 + m * .27, u1 = u0 + .18, lit = Math.sin(it.i * 7 + r * 3.1 + m * 5.3 + Math.floor(t * .0011 + r * .37) * 1.7) > -.1;
          if (!lit) continue;
          function W(uu, vv) { return [(A[0] + (B[0] - A[0]) * uu) * (1 - vv) + (A1[0] + (B1[0] - A1[0]) * uu) * vv, (A[1] + (B[1] - A[1]) * uu) * (1 - vv) + (A1[1] + (B1[1] - A1[1]) * uu) * vv]; }
          path([W(u0, v0), W(u1, v0), W(u1, v1), W(u0, v1)]); ctx.fillStyle = css(mix(c, WHITE, .55), .85 * al * sh * dep); ctx.fill();
        }
      });
      path(hi); ctx.fillStyle = css(mix(c, WHITE, .3), .95 * al); ctx.fill(); ctx.strokeStyle = css(WHITE, .9 * al); ctx.lineWidth = 2; ctx.stroke();
      var m1 = P(it.x, -it.h, it.z);
      light(function () { blob(m1[0], m1[1], big ? 130 : 70, big ? 80 : 44, str(c), (big ? .85 : .5) * al); });
      if (it.c[1] > 500) names.push(function () {
        ctx.font = '600 40px Geologica, "Segoe UI", sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(238,243,250,' + al + ')';
        ctx.fillText(it.c[0] + '  ' + it.c[1].toLocaleString('ru-RU'), m1[0], m1[1] - 40);
      });
    });
    if (!coreDone) beam();
    names.forEach(function (f) { f(); });
  });

  // ---------- 15. Демо ----------
  var BITS = grains(1500), BURST = []; for (i = 0; i < 700; i++) BURST.push({ a: rnd(-Math.PI - .25, .25), v: rnd(.3, 1), rn: Math.random() });
  reg('scan', function (t, a, s, A) {
    var g = (A.grade || [])[0], tm = (A.term || [])[0]; if (!g || !tm) return;
    var x = g.x + g.w / 2, y = g.y + g.h / 2, R = 264, p = clamp01((s - 500) / 4800), done = s > 5300, dt = s - 5300, c = done ? GREEN : BLUE, c1 = done ? [.6, 1, .82] : SKY, e = ease(s / 800), k;
    halo(x, y, 560, 520, c, (done ? .6 : .42) * a * e); halo(1440, 540, 1300, 620, BLUE, .2 * a * e);
    // строки проверок летят из терминала в кольцо
    if (!done || reduce) stream(BITS, t, [[tm.x + tm.w + 6, y + 170], [2430, y + 240], [2440, y + 20], [x - R + 6, y + 10]], function (u) { return 250 * Math.pow(1 - u, 1.6) + 12; }, function (u, rn) { return rn < .12 ? GOLD : rn < .55 ? SKY : CYAN; }, .95 * a * e * (reduce ? .4 : 1), 5, .0005);
    // кольцо прогресса из точек, снаружи оценки
    for (k = 0; k < 2400; k++) {
      var u = k / 2400, an = -Math.PI / 2 + u * TAU, on = u <= p, rr = R + (k % 5 - 2) * 5 + Math.sin(an * 9 + t * .003) * (on ? 1.2 : 0), head = on && p < 1 && p - u < .02;
      D.add(x + Math.cos(an) * rr, y + Math.sin(an) * rr, head ? 9 : on ? 5 : 3.2, head ? WHITE : on ? mix(c, c1, (k % 7) / 7) : [.3, .42, .62], (head ? 1 : on ? .95 : .35) * a * e, head ? 1 : 0);
    }
    if (done && !reduce && dt < 2200) BURST.forEach(function (q) { var f = ease(dt / 2200), r = R + q.v * 620 * f; D.add(x + Math.cos(q.a) * r, y + Math.sin(q.a) * r * .85, 7 * (1 - f * .5), mix([.7, 1, .85], GREEN, q.rn), (1 - f) * a, 1); });
    D.flush();
    // тот же сайт под лучом проверки
    var sc = reduce ? .5 : (t * .0005) % 2, sx = 3560, sy = 610;
    if (done && !reduce) dome(t, sx, sy + 130, 250, a * ease(dt / 900), [.06, .5, .34], [.5, 1, .8]);
    D.flush();
    K.site.ok(t, a * e, 1600 + s, null, { x: sx, y: sy, s: .48, yaw: .4, scan: done ? null : sc > 1 ? 2 - sc : sc });
  });

  // ---------- 16. Два отчёта ----------
  reg('verdict', function (t, a, s) {
    var e = ease(s / 1300);
    halo(250, 620, 620, 520, GREEN, .42 * a * e); halo(3590, 620, 620, 520, RED, .42 * a * e);
    sea(t, a, { top: 880, lift: 40, amp: .5, e: e, n: 13000, col: function (x, cr, rn) { var f = smooth(x * 1.6 + .5), c = mix([.05, .62, .42], [.95, .16, .22], f); return mix(mix(c, [.04, .1, .3], .45 * (1 - cr)), WHITE, cr > .8 ? (cr - .8) * 2 : 0); } });
    dome(t, 278, 700, 268, a * ease((s - 500) / 1200), [.06, .52, .36], [.55, 1, .82]);
    D.flush();
    K.site.ok(t, a * e, 1600 + s, null, { x: 278, y: 612, s: .39, yaw: .42 });
    K.site.bad(t, a * e, 1e5 + s, null, { x: 3562, y: 585, s: .46, yaw: -.46 });
  });

  // ---------- 17. Сертификат ----------
  reg('guilloche', function (t, a, s) {
    var x = 1970, y = 500, e = ease(s / 1400), f = ease((s - 300) / 1800), k;
    halo(x, y, 480, 480, VIO, .55 * a * e); halo(1920, 1000, 2200, 260, VIO, .3 * a * e);
    light(function () {
      // защитный узор во всю ширину: переплетение тонких линий, как на банкноте
      for (var band = 0; band < 4; band++) { // по пять линий в одном контуре — вчетверо дешевле
        ctx.beginPath();
        for (k = band; k < 20; k += 4) for (var px = -10; px <= 3870; px += 30) {
          var n = px / 3840, py = 958 + Math.sin(n * 26 + k * .31 + t * .0005) * (52 - k * .7) * Math.cos(n * 7 + k * .15 - t * .0002) + Math.sin(n * 61 - k * .42) * 9;
          if (px < 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        var g = ctx.createLinearGradient(0, 0, 3840, 0); for (var q = 0; q <= 6; q++) g.addColorStop(q / 6, foil(q / 6 + band * .06 + t * .00004, .42 * a * e));
        ctx.strokeStyle = g; ctx.lineWidth = 1.7; ctx.stroke();
      }
      // розетка вокруг щита
      [[252, 22, 14, .0002], [226, 30, 10, -.0003], [276, 12, 20, .00012]].forEach(function (r, ri) {
        ctx.beginPath();
        for (k = 0; k < 4; k++) {
          for (var i = 0; i <= 300; i++) { var an = i / 300 * TAU, rr = r[0] * e + Math.sin(an * r[2] + k * Math.PI / 2 + t * r[3] * 6) * r[1]; var X0 = x + Math.cos(an + t * r[3]) * rr, Y0 = y + Math.sin(an + t * r[3]) * rr; if (i) ctx.lineTo(X0, Y0); else ctx.moveTo(X0, Y0); }
        }
        ctx.strokeStyle = foil(ri * .3 + t * .00005, .6 * a * e); ctx.lineWidth = 1.8; ctx.stroke();
      });
    });
    shield(t, x, y, 172, a, { form: f, far: 700, size: 5.6, c0: [.4, .5, 1] });
    D.flush();
  });

  // ---------- 18. Клиенты ----------
  function face(P, p, fill, rim, lw) { path(p.map(function (q) { return P(q[0], q[1], q[2]); })); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (rim) { ctx.strokeStyle = rim; ctx.lineWidth = lw || 1.8; ctx.stroke(); } }
  function shop(t, x, y, k, al) { // магазин: стекло, витрины, полосатый навес, вывеска
    var P0 = cam(.46 + Math.sin(t * .0005) * .12, .2, 0, 0);
    function P(a, b, c) { var q = P0(a, b, c); return [x + q[0] * k, y + q[1] * k]; }
    var rim = css(WHITE, .85 * al), w = 130, d = 90, h = 150;
    face(P, [[w, 0, -d], [w, 0, d], [w, -h, d], [w, -h, -d]], css([.05, .12, .3], .97 * al), rim);
    face(P, [[-w, 0, -d], [-w, 0, d], [-w, -h, d], [-w, -h, -d]], css([.06, .15, .36], .97 * al), rim);
    face(P, [[-w, 0, -d], [w, 0, -d], [w, -h, -d], [-w, -h, -d]], css([.08, .2, .46], .97 * al), rim, 2.2);
    face(P, [[-w - 8, -h, -d - 8], [w + 8, -h, -d - 8], [w + 8, -h, d + 8], [-w - 8, -h, d + 8]], css([.14, .34, .74], .97 * al), rim);
    var glowA = .85 + .15 * Math.sin(t * .002);
    face(P, [[-112, -14, -d - 1], [-18, -14, -d - 1], [-18, -92, -d - 1], [-112, -92, -d - 1]], css([1, .86, .56], glowA * al), css([1, .95, .8], al));
    face(P, [[6, 0, -d - 1], [56, 0, -d - 1], [56, -96, -d - 1], [6, -96, -d - 1]], css([1, .8, .46], .9 * glowA * al), css([1, .95, .8], al));
    face(P, [[72, -40, -d - 1], [116, -40, -d - 1], [116, -92, -d - 1], [72, -92, -d - 1]], css([1, .86, .56], glowA * al), css([1, .95, .8], al));
    for (var i = 0; i < 3; i++) face(P, [[-104 + i * 30, -18, -d - 2], [-84 + i * 30, -18, -d - 2], [-84 + i * 30, -44 - i * 7, -d - 2], [-104 + i * 30, -44 - i * 7, -d - 2]], css([CYAN, VIO, BLUE][i], .9 * al));
    for (i = 0; i < 10; i++) { var a0 = -w - 6 + i * 27.2; face(P, [[a0, -104, -d - 44], [a0 + 27.2, -104, -d - 44], [a0 + 27.2, -132, -d], [a0, -132, -d]], css(i % 2 ? WHITE : BLUE, .96 * al)); face(P, [[a0, -104, -d - 44], [a0 + 27.2, -104, -d - 44], [a0 + 27.2, -92, -d - 44], [a0, -92, -d - 44]], css(i % 2 ? [.75, .84, .96] : [.12, .36, .86], .96 * al)); }
    face(P, [[-72, -h - 12, -d + 6], [72, -h - 12, -d + 6], [72, -h - 54, -d + 6], [-72, -h - 54, -d + 6]], css([.05, .1, .26], .97 * al), css(CYAN, .95 * al), 3);
    for (i = 0; i < 3; i++) face(P, [[-54 + i * 40, -h - 24, -d + 5], [-28 + i * 40, -h - 24, -d + 5], [-28 + i * 40, -h - 42, -d + 5], [-54 + i * 40, -h - 42, -d + 5]], css(mix(CYAN, WHITE, .5 + .5 * Math.sin(t * .003 + i)), al));
    var c = P(-60, -52, -d); halo(c[0], c[1], 190 * k, 130 * k, GOLD, .5 * al);
  }
  function rocket(t, x, y, k, al) { // ракета: тело вращения, кабина, стабилизаторы, пламя из точек
    var tilt = .2 + Math.sin(t * .0009) * .03, bob = Math.sin(t * .0014) * 8, cr = Math.cos(tilt), sr = Math.sin(tilt);
    function P(a, b) { b += bob / k; return [x + (a * cr - b * sr) * k, y + (a * sr + b * cr) * k]; }
    for (var i = 0; i < 900; i++) { // пламя и дым
      var u = (i * .618 + t * .0011 * (.7 + (i % 7) * .1)) % 1, w = (6 + u * 30) * (((i * 37) % 100) / 50 - 1), p = P(w, 96 + u * 78);
      D.add(p[0], p[1], (9 - u * 4) * k, u < .25 ? mix(WHITE, GOLD, u * 4) : mix(GOLD, RED, (u - .25) * 1.4), (1 - u) * .9 * al, u < .3 ? 1 : 0);
    }
    D.flush();
    function body(list, fill, rim) { path(list.map(function (q) { return P(q[0], q[1]); })); ctx.fillStyle = fill; ctx.fill(); if (rim) { ctx.strokeStyle = rim; ctx.lineWidth = 2.2; ctx.stroke(); } }
    var rim = css(WHITE, .9 * al);
    [-1, 1].forEach(function (d) { body([[d * 34, 30], [d * 78, 92], [d * 74, 112], [d * 30, 84]], css(d < 0 ? [.2, .44, .95] : [.1, .24, .62], .97 * al), rim); });
    var L = [], Rr = []; for (i = 0; i <= 24; i++) { var v = i / 24, r = 46 * Math.pow(Math.sin(Math.PI * (.06 + v * .74)), .8) * (v > .86 ? 1 - (v - .86) * 1.2 : 1); L.push([-r, -132 + v * 224]); Rr.unshift([r, -132 + v * 224]); }
    var g0 = P(-46, 0), g1 = P(46, 0), g = ctx.createLinearGradient(g0[0], g0[1], g1[0], g1[1]); g.addColorStop(0, css([.62, .78, 1], al)); g.addColorStop(.35, css([.95, .98, 1], al)); g.addColorStop(1, css([.16, .34, .78], al));
    body(L.concat(Rr), g, rim);
    body(L.slice(0, 7).concat(Rr.slice(-7)), css(BLUE, .92 * al), rim);
    var c = P(0, -34), r0 = 21 * k; ctx.beginPath(); ctx.arc(c[0], c[1], r0, 0, TAU); ctx.fillStyle = css([.05, .12, .32], al); ctx.fill(); ctx.strokeStyle = css(CYAN, al); ctx.lineWidth = 5 * k; ctx.stroke();
    ctx.beginPath(); ctx.arc(c[0] - r0 * .3, c[1] - r0 * .3, r0 * .28, 0, TAU); ctx.fillStyle = css(WHITE, .8 * al); ctx.fill();
    body([[-7, 46], [7, 46], [7, 96], [-7, 96]], css([.2, .44, .95], .95 * al), rim);
    body([[-26, 88], [26, 88], [20, 104], [-20, 104]], css([.24, .3, .44], al), rim);
  }
  reg('clients', function (t, a, s, A) {
    var w = A.who || []; if (w.length < 3) return;
    var C = w.map(function (r) { return r.x + r.w / 2; }), Y = 655;
    C.forEach(function (x, i) { var e = ease((s - 200 - i * 250) / 900); light(function () { blob(x, Y + 4, 430, 60, '70,150,255', .8 * a * e); blob(x, Y - 120, 480, 280, ['60,130,255', '110,110,255', '60,130,255'][i], .42 * a * e); ctx.strokeStyle = 'rgba(150,205,255,' + .6 * a * e + ')'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.ellipse(x, Y + 4, 260 * e, 30 * e, 0, 0, TAU); ctx.stroke(); }); });
    var e0 = ease((s - 200) / 900), e1 = ease((s - 450) / 900), e2 = ease((s - 700) / 900);
    shop(t, C[0], Y - (1 - e0) * 60, 1.12, a * e0);
    [[-212, -44, 1.6, 1], [212, -44, 1.6, 2], [0, -42, 2.5, 0]].forEach(function (q, i) { // рабочие места студии
      K.laptop({ id: 11 + i * 4, row: 0, x: C[1] + q[0], n: q[0] / 560, y: Y + q[1], s: q[2], on: true, at: 1, th: K.THEMES[[0, 2, 1][i]], kind: [1, 0, 2][i], sd: .4 + i * .2, roll: 0, solo: true }, t, reduce ? 4000 : 1500 + s, a * e1);
    });
    rocket(t, C[2], Y - 134 + (1 - e2) * 60, .9, a * e2);
    D.flush();
  });

  // ---------- 19. Это дорого: монеты ----------
  function heap(cols, rows, n, seed) { // стопки по n монет, cols × rows
    var L = []; for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) L.push({ c: c - (cols - 1) / 2 + (r % 2 ? .25 : -.25), r: r, n: n, d: Math.abs(c - (cols - 1) / 2) * 60 + r * 40 + (c * 37 + r * 17 + seed) % 50 * 5 });
    return L;
  }
  var H1 = heap(8, 5, 40, 3), H2 = heap(5, 4, 40, 8), DUST = []; for (i = 0; i < 1600; i++) DUST.push({ k: i % 2, x: rnd(-1, 1), y: Math.random(), a: rnd(0, TAU), v: rnd(.3, 1), rn: Math.random() });
  reg('coins', function (t, a, s, A) {
    var pr = (A.price || [])[0], my = pr ? pr.y + pr.h / 2 + 12 : 690; // высота строки «$5 в месяц»
    // 8000 / 5 = 1600 монет слева, 4000 / 5 = 800 справа; после зачёркивания цен горы тускнеют
    var dead = [ease((s - 1500) / 700), ease((s - 1800) / 700)], us = ease((s - 2200) / 700);
    [[H1, 470, 0], [H2, 3400, 1]].forEach(function (q) {
      var f = dead[q[2]], e = ease(s / 700);
      halo(q[1], 820, 760, 420, mix(GOLD, [.5, .25, .3], f), (.5 - .3 * f) * a * e);
      q[0].slice().sort(function (p, m) { return m.r - p.r; }).forEach(function (c) {
        var k = 1 - c.r * .07, x = q[1] + c.c * 104 * k, y = 1010 - c.r * 46, g = ease((s - 80 - c.d * 1.6) / 600), h = 400 * k * g;
        stack(x, y, 46 * k, Math.max(1, Math.round(c.n * g)), h, a * Math.min(1, g * 3), f * .92);
      });
      if (!reduce && f > 0 && f < 1) DUST.forEach(function (p) { if (p.k !== q[2]) return; D.add(q[1] + p.x * 420 + Math.cos(p.a) * p.v * 160 * f, 1010 - p.y * 560 - f * 120 * p.v, 5, mix(GOLD, [1, .4, .35], p.rn), Math.sin(f * Math.PI) * .8 * a, 1); });
    });
    D.flush();
    light(function () { blob(1920, my, 820, 300, '40,120,255', .55 * us * a); });
    coin(1400, my - 4, 92 * easeBack(clamp01((s - 2300) / 600)), t, a * us);
    rings(1400, my - 4, 100, 100, t, 2, '255,205,120', .4 * a * us, .0004);
  });

  // ---------- 20. Подписка: труба и монеты ----------
  var FLOW = grains(5200), MON = 12, BEAT = 1300;
  reg('pipe', function (t, a, s, A) {
    var tr = A.tier || []; if (tr.length < 2) return;
    var y = 945, R = 62, x1 = 3330, g0 = tr[0].x - 60, g1 = tr[1].x + 20, e = ease(s / 1200), k;
    halo(1700, y, 2100, 230, BLUE, .4 * a * e); halo(3560, 760, 520, 480, GOLD, .5 * a * e);
    var gr = ctx.createLinearGradient(0, y - R, 0, y + R); gr.addColorStop(0, 'rgba(90,150,255,' + .34 * a * e + ')'); gr.addColorStop(.3, 'rgba(14,34,80,' + .55 * a * e + ')'); gr.addColorStop(1, 'rgba(40,90,200,' + .32 * a * e + ')');
    ctx.fillStyle = gr; ctx.fillRect(-10, y - R, (x1 + 10) * e, R * 2);
    FLOW.forEach(function (q) { // люди слева — синие, после первой ступени бирюзовые, после второй золотые
      var u = (q.u + t * .00006 * q.sp) % 1, x = -20 + u * (x1 + 10), z = q.j, st = x < g0 ? 0 : x < g1 ? 1 : 2, thin = st === 0 ? 1 : st === 1 ? .8 : .55;
      if (q.rn > thin || x > x1 * e) return;
      D.add(x, y + z * (R - 9) + Math.sin(x * .01 + q.rn * 30 + t * .002) * 4, 5 + q.rn * 3, [mix(BLUE, SKY, q.rn), mix(CYAN, WHITE, q.rn * .3), mix(GOLD, WHITE, q.rn * .3)][st], (.4 + .6 * q.rn / thin) * a * e, q.rn > thin * .9 ? 1 : 0);
    });
    D.flush();
    light(function () { // стенки, блик, кольца-ступени
      ctx.strokeStyle = 'rgba(170,210,255,' + .8 * a * e + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-10, y - R); ctx.lineTo(x1 * e, y - R); ctx.moveTo(-10, y + R); ctx.lineTo(x1 * e, y + R); ctx.stroke();
      ctx.fillStyle = 'rgba(220,240,255,' + .16 * a * e + ')'; ctx.fillRect(-10, y - R + 12, x1 * e, 9);
      [[g0, '124,242,230'], [g1, '255,205,120'], [x1, '255,225,160']].forEach(function (g, i) {
        var on = ease((s - 500 - i * 300) / 600); blob(g[0], y, 120, 150, g[1], .7 * a * on);
        [[14, .35], [4, 1]].forEach(function (w) { ctx.strokeStyle = 'rgba(' + g[1] + ',' + w[1] * a * on + ')'; ctx.lineWidth = w[0]; ctx.beginPath(); ctx.ellipse(g[0], y, 22, R + 16, 0, 0, TAU); ctx.stroke(); });
      });
    });
    // каждый «месяц» из трубы падает монета; двенадцать монет — год, потом заново
    var m = reduce ? MON : Math.max(0, (s - 1200) / BEAT) % (MON + 2), n = Math.min(MON, Math.floor(m)), fr = m - Math.floor(m), bx = 3585, by = 1012, hh = 34;
    stack(bx, by, 128, n, n * hh, a * e * (m > MON + 1 ? 1 - fr : 1), 0);
    if (!reduce && m < MON) { var f = clamp01(fr / .55), yy = 300 + (by - n * hh - 300) * f * f; if (fr < .56) { stack(bx, yy, 128, 1, hh, a * e * clamp01(fr * 8), 0); halo(bx, yy - 20, 260, 160, GOLD, .7 * a); } else halo(bx, by - n * hh, 340, 150, GOLD, (1 - (fr - .56) / .44) * a); }
  });

  // ---------- 21. Двадцать три проекта ----------
  var SITES = [];
  (function () { // 8 слева, 8 справа, 7 снизу
    [[250, 250], [560, 330], [150, 470], [430, 540], [250, 720], [560, 760], [110, 920], [400, 960]].forEach(function (p) { SITES.push(p); SITES.push([3840 - p[0], p[1]]); });
    for (var k = 0; k < 7; k++) SITES.push([1920 + (k - 3) * 330, 950 + Math.abs(k - 3) * 8]);
  })();
  reg('proof', function (t, a, s) {
    var e = ease(s / 1200), P = SITES.map(function (p, k) { return [p[0] + Math.sin(t * .0006 + k * 1.9) * 12, p[1] + Math.cos(t * .0008 + k * 2.3) * 11]; });
    halo(300, 620, 700, 560, BLUE, .4 * a * e); halo(3540, 620, 700, 560, BLUE, .4 * a * e); halo(1920, 1000, 1500, 220, BLUE, .4 * a * e);
    light(function () { // все сайты связаны одной сетью проверки
      [[0, 4], [4, 8], [8, 12], [2, 6], [6, 10], [10, 14], [0, 2], [4, 6], [8, 10], [12, 14], [2, 8], [6, 12], [1, 5], [5, 9], [9, 13], [3, 7], [7, 11], [11, 15], [1, 3], [5, 7], [9, 11], [13, 15], [3, 9], [7, 13], [14, 16], [16, 17], [17, 18], [18, 19], [19, 20], [20, 21], [21, 22], [22, 15]].forEach(function (l, i) {
        var A0 = P[l[0]], B0 = P[l[1]], on = ease((s - 400 - Math.max(l[0], l[1]) * 95) / 500), u = (t * .0005 + i * .37) % 1;
        ctx.strokeStyle = 'rgba(90,165,255,' + .38 * a * on + ')'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(A0[0], A0[1]); ctx.lineTo(A0[0] + (B0[0] - A0[0]) * on, A0[1] + (B0[1] - A0[1]) * on); ctx.stroke();
        if (on >= 1) blob(A0[0] + (B0[0] - A0[0]) * u, A0[1] + (B0[1] - A0[1]) * u, 20, 20, '190,230,255', .9 * a);
      });
    });
    P.forEach(function (p, k) {
      var on = clamp01((s - 350 - k * 95) / 420); if (on <= 0) return;
      var z = easeBack(on), w = 206 * z, sd = p[0] < 1400 ? .34 : p[0] > 2440 ? -.34 : 0;
      card(p[0], p[1], w, w * .66, sd + Math.sin(t * .0007 + k) * .16, a * on, { th: K.THEMES[k % 5], kind: 1 + ((k * 7) >> 1) % 2, id: k * 3 + 1, sd: 0 }, { age: t, glow: .75 });
      tick(p[0] + w * .44, p[1] - w * .3, 25 * easeBack(clamp01((s - 650 - k * 95) / 400)), a);
    });
  });

  // ---------- 22. План: дорога вверх ----------
  var TRAFFIC = grains(2600), FANS = []; for (i = 0; i < 260; i++) FANS.push({ a: rnd(-.62, .62), u: Math.random(), sp: rnd(.6, 1.3), rn: Math.random() });
  var ROAD = [[[-60, 780], [300, 694], [560, 644], [860, 630]], [[860, 630], [1200, 616], [1560, 590], [1880, 560]], [[1880, 560], [2240, 526], [2560, 484], [2880, 432]], [[2880, 432], [3200, 380], [3560, 290], [3920, 140]]];
  reg('ascent', function (t, a, s, A) {
    var ms = A.ms || []; if (ms.length < 3) return;
    var e = ease(s / 1600), L = e * 4, st = [860, 1880, 2880].map(function (x, i) { return [x, ROAD[i][3][1]]; }), col = [GREEN, BLUE, GOLD], k;
    halo(st[0][0], st[0][1], 620, 330, GREEN, .34 * a * e); halo(st[1][0], st[1][1], 620, 330, BLUE, .4 * a * e); halo(st[2][0], st[2][1] - 40, 620, 360, GOLD, .42 * a * e);
    ROAD.forEach(function (c, i) { // стеклянное полотно: пройденное зелёное, дальше синее, к цели золотое
      var f = clamp01(L - i); if (f <= 0) return;
      var up = [], dn = []; for (k = 0; k <= 24; k++) { var p = X.bezAt(c, k / 24 * f); up.push([p[0], p[1] - 13]); dn.unshift([p[0], p[1] + 15]); }
      var ca = [GREEN, BLUE, VIO, GOLD][i], cb = [mix(GREEN, BLUE, .4), VIO, GOLD, [1, .9, .6]][i], g = ctx.createLinearGradient(c[0][0], 0, c[3][0], 0); g.addColorStop(0, css(mix(ca, [0, 0, .1], .45), .8 * a)); g.addColorStop(1, css(mix(cb, [0, 0, .1], .45), .8 * a));
      path(up.concat(dn)); ctx.fillStyle = g; ctx.fill();
      light(function () { path(up, true); ctx.strokeStyle = css(mix(ca, WHITE, .55), .95 * a); ctx.lineWidth = 3; ctx.stroke(); path(dn, true); ctx.strokeStyle = css(ca, .6 * a); ctx.lineWidth = 2; ctx.stroke(); });
    });
    TRAFFIC.forEach(function (q) { // поток точек вдоль дороги
      var v = ((q.u + t * .00005 * q.sp) % 1) * 4, i = Math.min(3, Math.floor(v)); if (v > L) return;
      var p = X.bezAt(ROAD[i], v - i), c = mix([GREEN, BLUE, VIO, GOLD][i], [mix(GREEN, BLUE, .5), VIO, GOLD, WHITE][i], v - i);
      D.add(p[0], p[1] + q.j * (q.rn > .8 ? 46 : 14), 4 + q.rn * 3, mix(c, WHITE, q.rn * .4), (q.rn > .8 ? .4 : .85) * a * clamp01(v / .2) * clamp01((4 - v) / .2), q.rn > .95 ? 1 : 0);
    });
    D.flush();
    st.forEach(function (p, i) { var on = ease((s - 400 - i * 500) / 700); light(function () { blob(p[0], p[1], 240, 40, str(col[i]), .9 * a * on); ctx.strokeStyle = css(mix(col[i], WHITE, .4), .9 * a * on); ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(p[0], p[1], 150 * on, 22 * on, 0, 0, TAU); ctx.stroke(); }); });
    var o0 = ease((s - 400) / 700), o1 = ease((s - 900) / 700), o2 = ease((s - 1400) / 700);
    K.site.ok(t, a * o0, 1600 + s, null, { x: st[0][0], y: st[0][1] - 108, s: .29 }); // продукт работает
    tick(st[0][0] + 128, st[0][1] - 190, 30 * easeBack(clamp01((s - 1100) / 400)), a);
    horn(t, st[1][0] - 60, st[1][1] - 112, a * o1);
    // цель года: флаг на вершине
    var fx = st[2][0], fy = st[2][1];
    ctx.strokeStyle = css(WHITE, .95 * a * o2); ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 200 * o2); ctx.stroke();
    var up = [], dn = []; for (k = 0; k <= 20; k++) { var u = k / 20, wv = Math.sin(u * 5 - t * .005) * 11 * u; up.push([fx + 4 + u * 170 * o2, fy - 198 * o2 + wv]); dn.unshift([fx + 4 + u * 170 * o2 - (u > .99 ? 0 : 0), fy - 98 * o2 - (1 - o2) * 60 + wv]); }
    path(up.concat(dn)); var g = ctx.createLinearGradient(fx, 0, fx + 170, 0); g.addColorStop(0, css([.86, .56, .16], .97 * a * o2)); g.addColorStop(.45, css([1, .9, .6], .97 * a * o2)); g.addColorStop(1, css(GOLD, .97 * a * o2)); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = css([1, .96, .82], a * o2); ctx.lineWidth = 2.4; ctx.stroke();
    halo(fx + 90, fy - 150, 300, 220, GOLD, .6 * a * o2);
  });
  X.bezAt = bez;
  function horn(t, x, y, al) { // рупор: стеклянный конус, от него расходятся люди-точки и волны
    var g = ctx.createLinearGradient(x - 60, 0, x + 80, 0); g.addColorStop(0, css([.2, .44, .95], .97 * al)); g.addColorStop(.6, css([.75, .88, 1], .97 * al)); g.addColorStop(1, css(BLUE, .97 * al));
    ctx.lineJoin = 'round';
    path([[x - 64, y - 22], [x + 62, y - 74], [x + 62, y + 74], [x - 64, y + 22]]); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = css(WHITE, .95 * al); ctx.lineWidth = 2.6; ctx.stroke();
    path([[x - 44, y + 26], [x - 12, y + 36], [x - 4, y + 82], [x - 34, y + 82]]); ctx.fillStyle = css([.12, .3, .78], .97 * al); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x - 64, y, 9, 23, 0, 0, TAU); ctx.fillStyle = css([.1, .26, .7], al); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x + 62, y, 22, 74, 0, 0, TAU); ctx.fillStyle = css([.05, .13, .36], al); ctx.fill(); ctx.stroke();
    light(function () { for (var w = 0; w < 4; w++) { var p = (t * .0005 + w / 4) % 1; ctx.strokeStyle = 'rgba(130,195,255,' + (1 - p) * .85 * al + ')'; ctx.lineWidth = 5 * (1 - p) + 1; ctx.beginPath(); ctx.arc(x + 20, y, 80 + p * 170, -.5, .5); ctx.stroke(); } });
    FANS.forEach(function (q) { var u = (t * .0003 * q.sp + q.u) % 1, r = 80 + u * 300; D.add(x + 20 + Math.cos(q.a * .6) * r, y + Math.sin(q.a * .6) * r, 6 * (1 - u * .4), mix(CYAN, VIO, q.rn), Math.sin(u * Math.PI) * .9 * al, 0); });
    D.flush();
  }

  // ---------- 23. Команда ----------
  var MEN = [X.person('stand', 4200), X.person('work', 4200)];
  // x, y центра, половина роста, поза, поворот: полукруг, крайние ближе к залу
  var TEAM = [[250, 660, 345, 0, .5], [610, 640, 292, 1, .42], [930, 628, 246, 0, .32], [1920, 1090, 372, 1, 0], [2910, 628, 246, 1, -.32], [3230, 640, 292, 0, -.42], [3590, 660, 345, 1, -.5]];
  reg('crew7', function (t, a, s) {
    var e = ease(s / 1200), chest = TEAM.map(function (m) { return [m[0], m[1] - m[2] * .42]; }), order = [3, 2, 4, 1, 5, 0, 6];
    halo(1920, 1010, 2200, 300, BLUE, .5 * a * e); halo(560, 640, 760, 560, BLUE, .4 * a * e); halo(3280, 640, 760, 560, BLUE, .4 * a * e);
    function arc(p, q, h, i, on) {
      var c = [p, [p[0] + (q[0] - p[0]) * .3, p[1] + h], [p[0] + (q[0] - p[0]) * .7, q[1] + h], q];
      for (var k = 0; k < 170 * on; k++) { var b = bez(c, k / 170); D.add(b[0], b[1], 3.4, mix(BLUE, CYAN, k / 170), .55 * a, 0); }
      for (k = 0; k < 4; k++) { var u = (t * .0003 + k / 4 + i * .13) % 1; if (u < on) { b = bez(c, u); D.add(b[0], b[1], 22, WHITE, .95 * a, 1); } }
    }
    [[0, 1, 70], [1, 2, 60], [2, 3, 150], [3, 4, 150], [4, 5, 60], [5, 6, 70]].forEach(function (l, i) { arc(chest[l[0]], chest[l[1]], l[2], i, ease((s - 1300 - Math.abs(2.5 - i) * 160) / 900)); });
    order.forEach(function (j, n) {
      var m = TEAM[j], f = ease((s - 200 - n * 190) / 1000);
      light(function () { blob(m[0], m[1] + m[2] * .98, m[2] * .9, m[2] * .16, '90,170,255', .85 * a * f); });
      cloud(MEN[m[3]], { x: m[0], y: m[1], s: m[2], yaw: m[4] + Math.sin(t * .0005 + j * 1.7) * .22, size: 3.6 + m[2] * .006, c0: [.14, .4, 1], c1: [.72, .93, 1], body: .46, back: .12, form: f, far: 360, fall: 200,
        pick: function (px, py) { var g = Math.max(0, 1 - Math.abs(py - ((t * .0005 + j * .21) % 1.8 * 1.5 - 1.3)) * 7); return [g > .1 ? mix(SKY, WHITE, g) : null, 1 + g * .9, 1 + g * .5]; } }, a);
      var c = chest[j]; D.add(c[0], c[1], m[2] * .14, WHITE, .9 * a * f, 1);
    });
    D.flush();
  });

  // ---------- 24. Горизонт планеты ----------
  var LAND = [], BADGE = [], PLR = 6600, PLY = 800 + 6600;
  for (i = 0; i < 22000; i++) LAND.push(rnd(-.34, .34), Math.pow(Math.random(), 1.5), Math.random());
  for (i = 0; i < 64; i++) BADGE.push({ th: rnd(-.32, .32), d: Math.pow(Math.random(), 1.3) * .86, at: 900 + i * 150, ph: Math.random(), rn: Math.random() });
  function ground(th, d, rot) { // точка поверхности: th — вдоль горизонта, d — от горизонта к зрителю
    var a = ((th + rot + .34) % .68 + .68) % .68 - .34, k = 1 + d * .9;
    return [1920 + Math.sin(a) * PLR * k, PLY - Math.cos(a) * PLR + d * 300 + d * d * 60, k];
  }
  reg('horizon', function (t, a, s) {
    var e = ease(s / 1500), rot = t * .0000042, y0 = 800;
    halo(1920, 830, 2300, 330, [.25, .5, 1], .75 * a * e); halo(1920, 815, 1500, 120, [.6, .85, 1], .6 * a * e);
    ctx.beginPath(); ctx.arc(1920, PLY, PLR, 0, TAU); var g = ctx.createLinearGradient(0, y0, 0, 1080); g.addColorStop(0, 'rgba(12,38,100,' + .96 * a * e + ')'); g.addColorStop(.5, 'rgba(5,16,44,' + .97 * a * e + ')'); g.addColorStop(1, 'rgba(3,9,26,' + .98 * a * e + ')'); ctx.fillStyle = g; ctx.fill();
    light(function () { [[26, '50,120,255', .3], [10, '110,180,255', .5], [3, '225,242,255', 1]].forEach(function (w) { ctx.strokeStyle = 'rgba(' + w[1] + ',' + w[2] * a * e + ')'; ctx.lineWidth = w[0]; ctx.beginPath(); ctx.arc(1920, PLY, PLR, -Math.PI / 2 - .34, -Math.PI / 2 + .34); ctx.stroke(); }); });
    for (var k = 0; k < LAND.length; k += 3) {
      var th = LAND[k], d = LAND[k + 1], rn = LAND[k + 2], n = Math.sin(th * 44 + d * 3) * Math.cos(d * 6 - th * 17) + Math.sin(th * 97 + 2 + d * 7) * .5 + Math.sin(d * 13 + th * 23) * .4, p = ground(th, d, rot);
      if (n < -.1 && rn < .75) continue;
      var tw = rn > .9 ? .6 + .4 * Math.sin(t * .003 + rn * 900) : 1;
      D.add(p[0], p[1], (2.6 + rn * 2.8) * p[2] * 1.35, n > .5 ? mix(GOLD, WHITE, rn * .5) : n > .1 ? mix(SKY, WHITE, rn * .4) : BLUE, (n > .1 ? .85 : .4) * tw * a * e, rn > .965 ? 1 : 0);
    }
    D.flush();
    BADGE.slice().sort(function (p, q) { return p.d - q.d; }).forEach(function (b) { // значки загораются и поднимают луч
      var on = clamp01((s - b.at) / 500); if (on <= 0) return;
      var p = ground(b.th, b.d, rot), z = (13 + 17 * b.d) * easeBack(on), h = (34 + 40 * b.d) * on, x = p[0], y = p[1] - h, al = a * on * clamp01((1960 - Math.abs(x - 1920)) / 120);
      if (al < .02 || y > 1100) return;
      light(function () { var q = ctx.createLinearGradient(0, p[1], 0, y - h * 1.1); q.addColorStop(0, 'rgba(90,170,255,' + .8 * al + ')'); q.addColorStop(1, 'rgba(90,170,255,0)'); ctx.fillStyle = q; ctx.fillRect(x - z * .16, y - h * 1.1, z * .32, h * 2.1); blob(p[0], p[1], z * 2.6, z * .8, '110,190,255', .9 * al); blob(x, y, z * 2.6, z * 2.6, '47,125,255', .75 * al); });
      path([[x, y - z], [x + z * .86, y - z * .68], [x + z * .86, y + z * .05], [x + z * .5, y + z * .72], [x, y + z * 1.08], [x - z * .5, y + z * .72], [x - z * .86, y + z * .05], [x - z * .86, y - z * .68]]);
      ctx.fillStyle = css(b.rn < .5 ? BLUE : [.1, .62, .95], .97 * al); ctx.fill(); ctx.strokeStyle = css(WHITE, .95 * al); ctx.lineWidth = Math.max(1.6, z * .1); ctx.stroke();
      ctx.strokeStyle = css([1, 1, 1], al); ctx.lineWidth = z * .2; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x - z * .38, y + z * .02); ctx.lineTo(x - z * .08, y + z * .34); ctx.lineTo(x + z * .42, y - z * .3); ctx.stroke();
    });
  });

  // ---------- 25. Инвестиции ----------
  var G1 = [grains(900), grains(900), grains(900)], G2 = [grains(520), grains(520), grains(520)], G0 = grains(1500), VAULT = heap(4, 3, 20, 5);
  reg('invest', function (t, a, s, A) {
    var us = A.use || [], sm = (A.sum || [])[0], gl = (A.goal || [])[0]; if (us.length < 3 || !sm || !gl) return;
    var e = ease(s / 900), f1 = ease((s - 700) / 1200), f2 = ease((s - 1900) / 1200), hub = [1372, 800], end = [3000, gl.y + gl.h + 120], gold = function (u, rn) { return mix(GOLD, WHITE, rn * .5); };
    halo(270, 800, 560, 420, GOLD, .5 * a * e); halo(sm.x + 340, sm.y + 70, 720, 260, GOLD, .26 * a * e); halo(end[0], end[1] + 20, 560, 220, GOLD, .6 * a * f2); halo(3590, 620, 480, 420, GOLD, .4 * a * f2);
    // хранилище: стопки монет у края
    VAULT.slice().sort(function (p, q) { return q.r - p.r; }).forEach(function (c) { var g = ease((s - 100 - c.d * 2) / 600), h = [150, 250, 330, 220][Math.round(c.c + 1.75) % 4] * (1 - c.r * .08) * g; stack(270 + c.c * 112, 940 - c.r * 44, 50, Math.max(1, Math.round(h / 11)), h, a * Math.min(1, g * 3), 0); });
    stream(G0, t, [[430, 880], [760, 930], [1120, 900], hub], function (u) { return 34 - 16 * u; }, gold, .95 * a * f1, 6, .0004);
    us.forEach(function (r, i) {
      var y = r.y + r.h / 2 - 4, p = [1448, y], q = [r.x + 1130, y];
      stream(G1[i], t, [hub, [1400, 720 + i * 14], [1330, y + 30], p], function (u) { return 15 * (1 - u * .5); }, function (u, rn) { return mix(mix(GOLD, [CYAN, SKY, VIO][i], u * .7), WHITE, rn * .4); }, .95 * a * f1, 6, .0005);
      stream(G2[i], t, [q, [q[0] + 60, y], [2650, end[1]], end], function () { return 12; }, function (u, rn) { return mix(mix([CYAN, SKY, VIO][i], GOLD, u), WHITE, rn * .4); }, .9 * a * f2, 6, .0005);
      halo(p[0], p[1], 90, 90, [CYAN, SKY, VIO][i], .7 * a * f1);
    });
    D.add(hub[0], hub[1], 90, GOLD, .9 * a * f1, 1);
    // рост к цели: столбики монет поднимаются вправо
    D.flush();
    for (var k = 0; k < 4; k++) { var g = ease((s - 2300 - k * 220) / 700); stack(3395 + k * 108, 940, 46, Math.max(1, Math.round((6 + k * 9) * g)), (66 + k * 106) * g, a * Math.min(1, g * 3), 0); }
    light(function () { // стрелка роста над столбиками
      var g = clamp01((s - 3000) / 900); if (g <= 0) return; var x0 = 3360, y0 = 770, x1 = x0 + 390 * g, y1 = y0 - 360 * g;
      ctx.lineCap = ctx.lineJoin = 'round'; [[16, .3], [5, 1]].forEach(function (w) { ctx.strokeStyle = 'rgba(255,220,150,' + w[1] * a + ')'; ctx.lineWidth = w[0]; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.moveTo(x1 - 58, y1 + 8); ctx.lineTo(x1, y1); ctx.lineTo(x1 - 6, y1 + 58); ctx.stroke(); });
      blob(x1, y1, 90, 90, '255,225,160', .9 * a);
    });
  });

  // ---------- 26. Финал ----------
  reg('finale', function (t, a, s) {
    var e = ease(s / 1500), f = ease((s - 300) / 2200);
    halo(1920, 1000, 2200, 300, BLUE, .45 * a * e); halo(340, 560, 620, 520, BLUE, .35 * a * e);
    sea(t, a, { top: 865, lift: 50, amp: .55, e: e, col: function (x, cr, rn) { return rn < .14 ? mix(CYAN, VIO, x * .5 + .5) : deep(cr); } });
    dome(t, 340, 710, 330, a * ease((s - 900) / 1500), [.12, .4, 1], [.62, .95, 1]);
    shield(t, 3480, 545, 262, a, { form: f, far: 900, fall: 480, size: 5.4, ph: 1.2 });
    D.flush();
    K.site.ok(t, a * e, 900 + s, null, { x: 340, y: 600, s: .49, yaw: .36 });
    rings(340, 800, 230, 34, t, 3, '120,190,255', .5 * a * f, .00025); rings(3480, 880, 190, 34, t, 3, '120,190,255', .5 * a * f, .00025);
  });
})();
