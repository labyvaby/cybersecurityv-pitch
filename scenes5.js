// 3D-сцены слайдов 14–28. Детали (точки, щит, купол, море, карточка) — из scenes4.js, kit.parts.
//   towers   — 14: город из 15 башен-направлений, высота — число проверок (логарифм);
//   scan     — 15: клубок из 186 проверок вокруг сайта, красный по ходу проверки становится зелёным;
//   verdict  — 16: одна и та же атака: слева гаснет о купол, справа проходит насквозь;
//   guilloche— 17: щит подписывает данные сертификата и зажигает уровни V1–V4;
//   clients  — 18: магазин, рабочие места студии, ракета стартапа;
//   coins1–3 — 19–21: одна монета = $5; слева 1600 монет (ISO/SOC 2), справа 800 (пентест), у нас — одна;
//   pipe     — 22: поток клиентов по стеклянной трубе каждый месяц добавляет монету;
//   proof    — 23: ровно 23 сайта со значком проверки;
//   ascent   — 24: дорога вверх: продукт, продвижение, цель;
//   crew7    — 25: семь защитников, на которых по очереди надевается броня;
//   horizon  — 26: планета сайтов, на которых загораются значки;
//   invest   — 27: поток золота от суммы к трём направлениям и к цели;
//   finale   — 28: защищённый сайт под куполом, щит и море точек.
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
      var an = i / CATS.length * TAU + yaw, x = Math.cos(an) * RING, z = Math.sin(an) * RING, e = ease((s - 700 - i * 660) / 1900); // город строится, пока растёт счётчик (deck.js, ODO)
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

  // ---------- 15. Демо: клубок из 186 проверок ----------
  // Ровно 186 узлов — по одному на проверку. Красный — ещё не проверено, зелёный — пройдено, золотой — 15 к исправлению.
  var CHECKS = 186, TO_FIX = 15, NODES = [], WEB = [], ORDER = [];
  (function () {
    var inc = Math.PI * (3 - Math.sqrt(5)), k, m;
    for (k = 0; k < CHECKS; k++) { var y = 1 - (k + .5) / CHECKS * 2, r = Math.sqrt(1 - y * y), q = rnd(.72, 1.04); NODES.push({ x: Math.cos(k * inc) * r * q, y: y * q, z: Math.sin(k * inc) * r * q, n: 0, fix: false }); ORDER.push(k); }
    for (k = CHECKS - 1; k > 0; k--) { m = Math.random() * (k + 1) | 0; var o = ORDER[k]; ORDER[k] = ORDER[m]; ORDER[m] = o; }
    ORDER.forEach(function (id, n) { NODES[id].n = n; NODES[id].fix = n % 12 === 7 && n / 12 < TO_FIX; });
    for (k = 0; k < CHECKS; k++) { // каждый узел связан с тремя соседями и с одним случайным: получается плотный клубок
      NODES.map(function (p, j) { return { j: j, d: Math.hypot(p.x - NODES[k].x, p.y - NODES[k].y, p.z - NODES[k].z) }; }).sort(function (p, q) { return p.d - q.d; }).slice(1, 4).forEach(function (q) { if (q.j > k) WEB.push([k, q.j]); });
      if (k % 2) WEB.push([k, Math.random() * CHECKS | 0]);
    }
  })();
  var BITS = grains(1500), INTO = grains(900), BURST = []; for (i = 0; i < 700; i++) BURST.push({ a: rnd(0, TAU), v: rnd(.3, 1), rn: Math.random() });
  reg('scan', function (t, a, s, A) {
    var g = (A.grade || [])[0], tm = (A.term || [])[0]; if (!g || !tm) return;
    var x = g.x + g.w / 2, y = g.y + g.h / 2, R = 372, p = clamp01((s - 500) / 8000), done = s > 8500, dt = s - 8500, e = ease(s / 1100), fin = done ? ease(dt / 900) : 0, k;
    var shake = done || reduce ? 0 : Math.max(0, Math.sin(t * .0021)) * 3, P = cam(t * .00042, .3 + Math.sin(t * .0005) * .12, x + Math.sin(t * .09) * shake, y), at = p * CHECKS;
    halo(x, y, 720, 620, mix(RED, GREEN, fin), (.5 + (done ? .12 : .1 * Math.sin(t * .006))) * a * e); halo(1440, 540, 1300, 620, mix(RED, BLUE, fin), .2 * a * e);
    // угрозы летят в терминал слева, проверки — из терминала в клубок
    if (!done && !reduce) {
      stream(INTO, t, [[-30, 540], [180, 200], [330, 820], [tm.x - 4, 540]], function (u) { return 420 * Math.pow(1 - u, 1.3) + 30; }, function (u, rn) { return mix(RED, GOLD, rn * .5); }, .8 * a * e, 5, .0003);
      stream(BITS, t, [[tm.x + tm.w + 6, y + 60], [tm.x + tm.w + 60, y + 60], [x - R - 60, y], [x - R * .5, y]], function (u) { return 250 * Math.pow(1 - u, 1.4) + 14; }, function (u, rn) { return rn < .6 ? RED : rn < .85 ? GOLD : WHITE; }, .95 * a * e, 5, .0006);
    }
    // узлы
    var Q = NODES.map(function (n) { var q = P(n.x * R * e, n.y * R * e, n.z * R * e); q.ok = n.n < at; q.hot = !done && n.n <= at && n.n > at - 5; q.node = n; return q; });
    light(function () {
      // внешние орбиты с засечками
      [[1.12, .5, 1], [1.12, -.75, -1], [1.06, 1.35, 1]].forEach(function (o, n) {
        var Po = cam(t * .0003 * o[2], o[1], x, y), pts = []; for (k = 0; k <= 72; k++) pts.push([Math.cos(k / 72 * TAU) * R * o[0] * e, 0, Math.sin(k / 72 * TAU) * R * o[0] * e]);
        poly(Po, pts); ctx.strokeStyle = css(mix([1, .35, .35], [.35, 1, .7], fin), .3 * a); ctx.lineWidth = 2; ctx.setLineDash(n === 2 ? [4, 14] : [40, 12]); ctx.stroke(); ctx.setLineDash([]);
      });
      // нити клубка: четыре группы, чтобы не рисовать каждую отдельно
      [0, 1, 2, 3].forEach(function (grp) {
        ctx.beginPath();
        WEB.forEach(function (w) { var A0 = Q[w[0]], B0 = Q[w[1]], gr = (A0.ok && B0.ok ? 2 : 0) + (A0[2] + B0[2] < 0 ? 1 : 0); if (gr === grp) { ctx.moveTo(A0[0], A0[1]); ctx.lineTo(B0[0], B0[1]); } });
        ctx.strokeStyle = css(grp > 1 ? [.2, .95, .62] : [1, .26, .3], (grp % 2 ? .5 : .2) * a * e); ctx.lineWidth = grp % 2 ? 2 : 1.4; ctx.stroke();
      });
      // прямо сейчас проверяются: луч от сайта к узлу и кольцо вокруг
      if (!reduce) Q.forEach(function (q) {
        if (!q.hot) return; var f = clamp01((at - q.node.n) / 5);
        ctx.strokeStyle = 'rgba(255,235,220,' + (1 - f) * a + ')'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(q[0], q[1]); ctx.stroke();
        ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(q[0], q[1], 14 + f * 46, 0, TAU); ctx.stroke(); blob(q[0], q[1], 90, 90, '255,190,170', (1 - f) * a);
      });
    });
    Q.forEach(function (q) {
      var near = clamp01(.75 - q[2] / (R * 2.4)), c = !q.ok ? mix(RED, WHITE, .12) : q.node.fix ? GOLD : GREEN;
      D.add(q[0], q[1], (q.hot ? 34 : q.ok ? 20 : 17) * (.6 + .6 * near), c, (.35 + .65 * near) * a * e * (q.ok || reduce ? 1 : .75 + .25 * Math.sin(t * .012 + q.node.n)), 1);
    });
    if (done && !reduce && dt < 2200) BURST.forEach(function (q) { var f = ease(dt / 2200), r = 150 + q.v * 640 * f; D.add(x + Math.cos(q.a) * r, y + Math.sin(q.a) * r * .85, 7 * (1 - f * .5), mix([.7, 1, .85], GREEN, q.rn), (1 - f) * a, 1); });
    D.flush();
    // в середине клубка — сам сайт под лучом; после проверки на его месте появляется оценка
    if (fin < 1) { var sc = (t * .0009) % 2; halo(x, y, 250, 220, [.02, .06, .14], a); K.site.ok(t, a * e * (1 - fin), 1600 + s, null, { x: x, y: y + 20, s: .4, yaw: .4, scan: sc > 1 ? 2 - sc : sc }); }
  });

  // ---------- 16. Два отчёта: одна и та же атака, разный итог ----------
  var SHOTS = []; for (i = 0; i < 13; i++) SHOTS.push({ y: rnd(-1, 1), an: rnd(-.35, 1.15), ph: i / 13, sp: rnd(.85, 1.15), dx: rnd(-90, 90), dy: rnd(-70, 70), rn: Math.random() });
  var LEAK = grains(1500);
  reg('verdict', function (t, a, s) {
    var e = ease(s / 1300), lx = 620, rx = 3220, dy = 650, R = 284, war = reduce ? 0 : ease((s - 1500) / 900), hurt = ease((s - 2400) / 1200), k;
    halo(lx, 620, 640, 520, GREEN, .46 * a * e); halo(rx, 620, 640, 520, RED, (.4 + (reduce ? 0 : .1 * Math.sin(t * .005) * hurt)) * a * e);
    sea(t, a, { top: 930, lift: 30, amp: .4, e: e, n: 11000, gl: 'mix(mix(mix(vec3(.05,.62,.42),vec3(.95,.16,.22),smoothstep(0.,1.,x*1.6+.5)),vec3(.04,.1,.3),.45*(1.-cr)),WHITE,max(0.,cr-.8)*2.)', col: function (x, cr, rn) { var f = smooth(x * 1.6 + .5), c = mix([.05, .62, .42], [.95, .16, .22], f); return mix(mix(c, [.04, .1, .3], .45 * (1 - cr)), WHITE, cr > .8 ? (cr - .8) * 2 : 0); } });
    dome(t, lx, dy, R, a * ease((s - 500) / 1200), [.06, .52, .36], [.55, 1, .82]);
    D.flush();
    var jolt = hurt && !reduce ? Math.sin(t * .05) * 5 * Math.max(0, Math.sin(t * .0031)) : 0;
    K.site.ok(t, a * e, 1600 + s, null, { x: lx, y: 566, s: .42, yaw: .42 });
    K.site.bad(t, a * e, 1e5 + s, null, { x: rx + jolt, y: 590, s: .48, yaw: -.46 });
    if (war > 0) SHOTS.forEach(function (q) { // слева удары гаснут о купол, справа проходят насквозь
      var u = (t * .00042 * q.sp + q.ph) % 1, f = Math.min(1, u / .62), g = f * f, after = u > .62 ? (u - .62) / .38 : 0, n;
      var hx = lx - Math.cos(q.an) * R, hy = dy - Math.sin(q.an) * R * .98;
      [[-60, 560 + q.y * 420, hx, hy, 0], [3900, 560 + q.y * 420, rx + q.dx, 600 + q.dy, 1]].forEach(function (p) {
        if (!after) for (n = 0; n < 22; n++) { var v = Math.max(0, g - n * .011); D.add(p[0] + (p[2] - p[0]) * v, p[1] + (p[3] - p[1]) * v, n ? 13 * (1 - n / 22) + 3 : 26, n < 2 ? WHITE : mix([1, .5, .35], RED, n / 12), (1 - n / 22) * war * a, n < 3 ? 1 : 0); }
        else if (!p[4]) { for (n = 0; n < 14; n++) { var an = Math.PI + q.an + (n / 13 - .5) * 2.4, d = ease(after) * (40 + 90 * ((n * 7 + q.rn * 10) % 5) / 5); D.add(hx + Math.cos(an) * d, hy + Math.sin(an) * d, 9 * (1 - after * .6), mix([.7, 1, .9], GREEN, after), (1 - after) * war * a, 1); } }
        else D.add(p[2], p[3], 120 * (1 - after * .4), [1, .3, .25], (1 - after) * .9 * war * a, 1);
      });
      if (after) light(function () { ctx.strokeStyle = 'rgba(150,255,215,' + (1 - after) * war * a + ')'; ctx.lineWidth = 5 * (1 - after) + 1; ctx.beginPath(); ctx.arc(lx, dy, R + 3, Math.PI + q.an - .12 - after * .3, Math.PI + q.an + .12 + after * .3); ctx.stroke(); });
    });
    // из взломанного сайта вытекают данные
    if (hurt > 0) stream(LEAK, t, [[rx - 20, 640], [rx + 60, 800], [rx + 40, 900], [rx + 330, 1090]], function (u) { return 60 + 190 * u; }, function (u, rn) { return mix(GOLD, RED, u * .8 + rn * .2); }, .95 * hurt * a, 5.5, .00022);
    D.flush();
  });

  // ---------- 17. Сертификат ----------
  var INK = grains(900), POWER = grains(520);
  reg('guilloche', function (t, a, s, A) {
    var x = 1970, y = 480, e = ease(s / 1400), f = ease((s - 300) / 1500), k, lv = A.lvl || [];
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
      [[262, 20, 14, .0002], [284, 10, 20, -.00014]].forEach(function (r, ri) {
        ctx.beginPath();
        for (k = 0; k < 4; k++) {
          for (var i = 0; i <= 300; i++) { var an = i / 300 * TAU, rr = r[0] * e + Math.sin(an * r[2] + k * Math.PI / 2 + t * r[3] * 6) * r[1]; var X0 = x + Math.cos(an + t * r[3]) * rr, Y0 = y + Math.sin(an + t * r[3]) * rr; if (i) ctx.lineTo(X0, Y0); else ctx.moveTo(X0, Y0); }
        }
        ctx.strokeStyle = foil(ri * .3 + t * .00005, .6 * a * e); ctx.lineWidth = 1.8; ctx.stroke();
      });
    });
    // данные сайта идут в щит, щит подписывает их, и уровни справа загораются один за другим
    if (!reduce && s > 900) stream(INK, t, [[1640, y + 20], [1720, y - 90], [1780, y + 90], [x - 150, y]], function (u) { return 130 * (1 - u) + 14; }, function (u, rn) { return mix(CYAN, WHITE, rn * .6); }, .9 * ease((s - 900) / 700) * a, 5, .0005);
    lv.forEach(function (r, i) {
      var on = ease((s - 2000 - i * 450) / 600), py = r.y + r.h * .42; if (on <= 0) return;
      stream(POWER, t + i * 700, [[x + 150, y], [x + 215, y + (py - y) * .3], [r.x - 110, py], [r.x - 22, py]], function (u) { return 16 * (1 - u) + 3; }, function (u, rn) { return mix([.5, .6, 1], [CYAN, SKY, VIO, GOLD][i], u); }, .95 * on * a, 5, .0004);
      halo(r.x + 60, py, 190, 110, [CYAN, SKY, VIO, GOLD][i], (.34 * on + .7 * Math.max(0, 1 - Math.abs(on - .6) * 3)) * a);
    });
    shield(t, x, y, 196, a, { form: f, far: 700, size: 6, c0: [.3, .5, 1] });
    // подпись поставлена: одна волна от щита
    if (!reduce && s > 1700 && s < 3000) light(function () { var p = (s - 1700) / 1300, r = 190 + ease(p) * 900; ctx.strokeStyle = 'rgba(170,200,255,' + (1 - p) * .9 * a + ')'; ctx.lineWidth = 2 + 9 * (1 - p); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); blob(x, y, 620, 620, '170,200,255', (1 - p) * (1 - p) * .8 * a); });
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

  // ---------- 19–21. Это дорого: три шага одной картинки ----------
  function heap(cols, rows, n, seed) { // стопки по n монет, cols × rows
    var L = []; for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) L.push({ c: c - (cols - 1) / 2 + (r % 2 ? .25 : -.25), r: r, n: n, d: Math.abs(c - (cols - 1) / 2) * 60 + r * 40 + (c * 37 + r * 17 + seed) % 50 * 5 });
    return L.sort(function (p, m) { return m.r - p.r; });
  }
  // 8000 / 5 = 1600 монет слева, 4000 / 5 = 800 справа; x — в видимой зоне, под своей ценой
  var HL = { L: heap(8, 5, 40, 3), x: 930 }, HR = { L: heap(5, 4, 40, 8), x: 2910 }, DUST = []; for (i = 0; i < 1300; i++) DUST.push({ k: i % 13 < 8 ? 0 : 1, x: rnd(-1, 1), y: Math.random(), a: rnd(0, TAU), v: rnd(.3, 1), u: Math.random(), rn: Math.random() });
  // grow — как гора выросла, f — насколько погасла после зачёркивания
  function mountain(H, s0, f, a) {
    if (a < .01 || s0 <= 0) return;
    halo(H.x, 820, 700, 400, mix(GOLD, [.5, .25, .3], f), (.5 - .34 * f) * a * ease(s0 / 700));
    if (K.gx && a === 1 && (f === 0 || f === 1) && s0 > 2400) { ctx.keep('heap' + H.x + f, function () { pile(H, 1e5, f, a); }); return; } // гора стоит: рисуем из памяти
    pile(H, s0, f, a);
  }
  function pile(H, s0, f, a) {
    H.L.forEach(function (c) {
      var k = 1 - c.r * .07, g = ease((s0 - 80 - c.d * 1.6) / 600);
      stack(H.x + c.c * 104 * k, 1010 - c.r * 46, 46 * k, Math.max(1, Math.round(c.n * g)), 345 * k * g, a * Math.min(1, g * 3), f * .92);
    });
  }
  function puff(H, side, f, a) { // пыль, когда гора гаснет
    if (reduce || f <= 0 || f >= 1) return;
    DUST.forEach(function (p) { if (p.k === side) D.add(H.x + p.x * (side ? 270 : 420) + Math.cos(p.a) * p.v * 160 * f, 1010 - p.y * 560 - f * 120 * p.v, 5, mix(GOLD, [1, .4, .35], p.rn), Math.sin(f * Math.PI) * .8 * a, 1); });
    D.flush();
  }
  reg('coins1', function (t, a, s) { mountain(HL, s, 0, a); });
  reg('coins2', function (t, a, s) { var f = ease((s - 450) / 800); mountain(HL, 1e5, f, a); puff(HL, 0, f, a); mountain(HR, s - 1150, 0, a); });
  // $4 000 зачёркнуты → обе горы стягиваются в одну монету → вспышка → на её месте «$5» (CSS, .five)
  var FLASH = 2700;
  reg('coins3', function (t, a, s) {
    var f = ease((s - 450) / 800), cx = 1920, cy = 600, pull = clamp01((s - 1100) / (FLASH - 1100)), after = s - FLASH, us = ease(after / 700);
    mountain(HL, 1e5, 1, a); mountain(HR, 1e5, f, a); puff(HR, 1, f, a);
    if (!reduce && pull > 0 && after < 0) {
      DUST.forEach(function (p) {
        var H = p.k ? HR : HL, u = clamp01((pull - p.u * .4) / .6); if (u <= 0 || u >= 1) return;
        var x0 = H.x + p.x * (p.k ? 270 : 420), y0 = 1000 - p.y * 480, w = u * u * u, b = Math.sin(u * Math.PI) * (p.v - .65) * 620;
        D.add(x0 + (cx - x0) * w, y0 + (cy - y0) * w + b, 5 + 5 * u, mix(GOLD, WHITE, u * .7), Math.min(1, u * 6) * a, p.rn > .8 ? 1 : 0);
      });
      D.flush();
      halo(cx, cy, 120 + 420 * pull, 120 + 300 * pull, GOLD, .7 * pull * a);
      coin(cx, cy, 120 * easeBack(clamp01((s - 1500) / 600)) * (1 + .12 * Math.sin(pull * 40) * pull), t * (1 + pull), a * clamp01((s - 1500) / 200));
    }
    if (after >= 0) {
      light(function () {
        blob(cx, cy, 1000, 430, '40,120,255', .6 * us * a);
        if (after < 1100) { var q = 1 - after / 1100; blob(cx, cy, 2100, 900, '190,225,255', q * q * a); }
        for (var w = 0; w < 2; w++) { // две волны, один раз
          var p = clamp01((after - w * 170) / 1300); if (p <= 0 || p >= 1) continue;
          var r = 160 + ease(p) * (1500 - w * 350); ctx.strokeStyle = 'rgba(' + (w ? '255,215,140,' : '150,205,255,') + (1 - p) * a + ')'; ctx.lineWidth = 3 + 13 * (1 - p); ctx.beginPath(); ctx.ellipse(cx, cy, r, r * .42, 0, 0, TAU); ctx.stroke();
        }
      });
      if (!reduce && after < 2600) { // монеты-искры разлетаются и гаснут
        var fl = after / 2600; DUST.forEach(function (p) { if (p.u > .45) return; var r = 120 + p.v * 1250 * ease(fl * 1.3); D.add(cx + Math.cos(p.a) * r, cy + Math.sin(p.a) * r * .5 + fl * fl * 260, 7 * (1 - fl * .5), mix(GOLD, WHITE, p.rn * .6), (1 - fl) * (1 - fl) * a, 1); });
        D.flush();
      }
    }
  });

  // ---------- 22. Подписка: труба и монеты ----------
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
    var m = reduce ? MON : Math.max(0, (s - 600) / BEAT) % (MON + 2), n = Math.min(MON, Math.floor(m)), fr = m - Math.floor(m), bx = 3585, by = 1012, hh = 34, DROP = .55;
    var falling = !reduce && m < MON && fr < DROP && s > 600, landed = n + (!reduce && m < MON && fr >= DROP ? 1 : 0); // долетевшая монета сразу часть стопки
    stack(bx, by, 128, landed, landed * hh, a * e * (m > MON + 1 ? 1 - fr : 1), 0);
    if (falling) { var f = fr / DROP, yy = 300 + (by - n * hh - 300) * f * f; stack(bx, yy, 128, 1, hh, a * e * clamp01(fr * 12), 0); halo(bx, yy - 20, 260, 160, GOLD, .7 * a); }
    else if (!reduce && m < MON && landed) halo(bx, by - landed * hh, 340, 150, GOLD, (1 - (fr - DROP) / (1 - DROP)) * a);
  });

  // ---------- 23. Двадцать три проекта ----------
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

  // ---------- 24. План: дорога вверх ----------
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

  // ---------- 25. Команда: семь защитников в броне ----------
  // Фигура из точек, поверх неё по очереди надеваются стальные детали. Рост 2: голова у −1, ступни у +1, вперёд — это −z.
  var STEEL = { lo: [.02, .05, .17], hi: [.56, .74, 1] }, DARK = { lo: [.02, .04, .12], hi: [.2, .32, .58] }, TRIM = { lo: [.05, .22, .62], hi: [.4, .78, 1] };
  function cross(p, q) { return [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; }
  function unit(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  // деталь: гранёная труба через кольца [x, y, z, радиус]; sx, sz — сплющивание; ord — когда надевается; from — откуда прилетает
  function forge(rg, n, sx, sz, mat, ord, from) {
    var ax = unit([rg[rg.length - 1][0] - rg[0][0], rg[rg.length - 1][1] - rg[0][1], rg[rg.length - 1][2] - rg[0][2]]), u = unit(cross(Math.abs(ax[2]) > .8 ? [0, 1, 0] : [0, 0, 1], ax)), v = cross(ax, u), F = [], q, k;
    var P = rg.map(function (r) { var o = []; for (k = 0; k < n; k++) { var an = (k + .5) / n * TAU, c = Math.cos(an) * r[3] * sx, d = Math.sin(an) * r[3] * sz; o.push([r[0] + u[0] * c + v[0] * d, r[1] + u[1] * c + v[1] * d, r[2] + u[2] * c + v[2] * d]); } return o; });
    function face(p, mid) {
      var nn = unit(cross([p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]])), c = [0, 1, 2].map(function (i) { return p.reduce(function (z, w) { return z + w[i]; }, 0) / p.length; });
      if (nn[0] * (c[0] - mid[0]) + nn[1] * (c[1] - mid[1]) + nn[2] * (c[2] - mid[2]) < 0) nn = [-nn[0], -nn[1], -nn[2]];
      F.push({ p: p, n: nn, c: c });
    }
    for (q = 0; q < rg.length - 1; q++) for (k = 0; k < n; k++) { var m = (k + 1) % n; face([P[q][k], P[q][m], P[q + 1][m], P[q + 1][k]], [0, 1, 2].map(function (i) { return (rg[q][i] + rg[q + 1][i]) / 2; })); }
    face(P[0], [0, 1, 2].map(function (i) { return rg[0][i] + ax[i]; })); face(P[rg.length - 1], [0, 1, 2].map(function (i) { return rg[rg.length - 1][i] - ax[i]; }));
    return { F: F, mat: mat, ord: ord, from: from };
  }
  function suit(side) { // side — рука со щитом: 1 правая, −1 левая, 0 без щита
    var L = [];
    [-1, 1].forEach(function (d) {
      L.push(forge([[d * .15, .9, .03, .07], [d * .155, .965, -.02, .075], [d * .165, .975, -.17, .05]], 8, 1, .8, STEEL, 0, [d * .5, .5, 0])); // сапоги
      L.push(forge([[d * .118, .46, -.015, .098], [d * .13, .6, 0, .1], [d * .145, .9, .02, .07]], 8, 1, 1, STEEL, .1, [d * .7, .2, 0])); // поножи
      L.push(forge([[d * .118, .36, -.05, .05], [d * .118, .42, -.06, .092], [d * .12, .49, -.05, .055]], 8, 1, 1, TRIM, .2, [d * .4, 0, -.6])); // наколенники
      L.push(forge([[d * .095, .0, 0, .122], [d * .112, .39, -.015, .096]], 8, 1, 1, DARK, .16, [d * .7, 0, 0])); // бёдра
      L.push(forge([[d * .11, -.13, 0, .12], [d * .135, .02, 0, .145], [d * .14, .12, 0, .12]], 8, .9, .95, STEEL, .34, [d * .6, .3, 0])); // набедренники
      var hold = d === side, el = hold ? [d * .33, -.28, -.05] : [d * .325, -.25, .01], ha = hold ? [d * .25, -.14, -.24] : [d * .32, .05, -.07];
      L.push(forge([[d * .28, -.52, 0, .085], el.concat(.07)], 8, 1, 1, DARK, .42, [d * .8, 0, 0])); // плечо
      L.push(forge([el.concat(.095), [(el[0] + ha[0]) / 2, (el[1] + ha[1]) / 2, (el[2] + ha[2]) / 2, .088], ha.concat(.066)], 8, 1, 1, STEEL, .5, [d * .9, .1, 0])); // наручи
      L.push(forge([ha.concat(.05), [ha[0] - d * .005, ha[1] + (hold ? -.02 : .09), ha[2] - (hold ? .05 : .01), .052]], 6, 1, 1, DARK, .5, [d * .9, .1, 0])); // перчатки
      L.push(forge([[d * .25, -.7, 0, .03], [d * .275, -.675, 0, .105], [d * .305, -.6, 0, .145], [d * .325, -.53, 0, .15]], 9, 1, 1, STEEL, .66, [d * .8, -.5, 0])); // наплечник, верх
      L.push(forge([[d * .31, -.55, 0, .128], [d * .335, -.46, 0, .128], [d * .34, -.42, 0, .105]], 9, 1, 1, TRIM, .6, [d * .9, -.2, 0])); // наплечник, низ
    });
    L.push(forge([[0, -.3, 0, .17], [0, -.17, 0, .165]], 10, 1, .72, DARK, .3, [0, 0, -.7])); // живот
    L.push(forge([[0, -.18, 0, .185], [0, -.115, 0, .192]], 10, 1, .76, TRIM, .38, [0, 0, -.7])); // пояс
    L.push(forge([[0, -.66, 0, .15], [0, -.58, 0, .25], [0, -.46, -.01, .262], [0, -.34, 0, .205], [0, -.28, 0, .165]], 10, 1, .74, STEEL, .56, [0, 0, -1])); // нагрудник
    L.push(forge([[0, -.75, 0, .1], [0, -.65, 0, .15]], 10, 1, .9, DARK, .72, [0, -.5, 0])); // ворот
    L.push(forge([[0, -1.07, .01, .035], [0, -1.035, .005, .1], [0, -.96, 0, .142], [0, -.87, -.005, .15], [0, -.79, -.01, .13], [0, -.735, -.015, .085]], 10, .94, 1.06, STEEL, .86, [0, -1, 0])); // шлем
    L.push(forge([[0, -.985, -.165, .022], [0, -1.085, -.1, .05], [0, -1.13, .01, .062], [0, -1.08, .12, .05], [0, -.95, .185, .022]], 6, .42, 1, TRIM, .92, [0, -1, 0])); // гребень
    [-1, 1].forEach(function (d) { L.push(forge([[d * .12, -.885, .02, .062], [d * .165, -.885, .02, .048]], 8, 1, 1, TRIM, .92, [d, 0, 0])); }); // накладки
    return L;
  }
  var SUITS = { '1': suit(1), '-1': suit(-1), '0': suit(0) };
  var KITE = [[0, -.42], [.13, -.385], [.25, -.36], [.25, -.06], [.17, .16], [0, .36], [-.17, .16], [-.25, -.06], [-.25, -.36], [-.13, -.385]];
  // o: x, y, s, yaw, side; age — время с начала одевания; glint — высота бегущего блика
  function knight(o, age, glint, al) {
    var cy = Math.cos(o.yaw), sy = Math.sin(o.yaw), DUR = 1500, list = [];
    function rot(v) { return [v[0] * cy + v[2] * sy, v[1], -v[0] * sy + v[2] * cy]; }
    function pt(v) { var r = rot(v), k = 1700 / (1700 + r[2] * o.s); return [o.x + r[0] * o.s * k, o.y + r[1] * o.s * k]; }
    SUITS[o.side].forEach(function (d) {
      var f = clamp01((age - d.ord * DUR) / 460); if (f <= 0) return;
      var g = 1 - ease(f), mv = [d.from[0] * g, d.from[1] * g, d.from[2] * g], hit = f < 1 ? 1 - Math.abs(f - .8) * 4 : 0;
      d.F.forEach(function (q) { var n = rot(q.n), c = rot(q.c); if (n[2] + c[2] * o.s / 1700 * .6 > .02) return; list.push({ q: q, n: n, z: c[2], mv: mv, f: f, hit: Math.max(0, hit), mat: d.mat }); });
    });
    list.sort(function (p, q) { return q.z - p.z; });
    ctx.lineJoin = 'round';
    list.forEach(function (w) {
      var n = w.n, dif = Math.max(0, -n[0] * .42 - n[1] * .6 - n[2] * .68), rim = Math.pow(1 - Math.abs(n[2]), 2), g = Math.max(0, 1 - Math.abs(w.q.c[1] - glint) * 9);
      var c = mix(mix(w.mat.lo, w.mat.hi, .08 + .92 * dif * dif), [.25, .62, 1], rim * .45); c = mix(c, WHITE, Math.min(.9, Math.pow(dif, 12) * .6 + g * .45 + w.hit * .7));
      var pp = w.q.p.map(function (v) { return pt([v[0] + w.mv[0], v[1] + w.mv[1], v[2] + w.mv[2]]); });
      if (K.gx) { ctx.facet(pp, c, al * Math.min(1, w.f * 2), Math.max(1, o.s * .0045), mix(c, SKY, .45), .8 * al * w.f); return; }
      path(pp);
      ctx.fillStyle = css(c, al * Math.min(1, w.f * 2)); ctx.fill(); ctx.strokeStyle = css(mix(c, SKY, .45), .8 * al * w.f); ctx.lineWidth = Math.max(1, o.s * .0045); ctx.stroke();
    });
    function glow(p, w, col, k) { light(function () { [[w * 3.4, .28], [w * 1.7, .5], [w, 1]].forEach(function (z) { ctx.beginPath(); p.forEach(function (v, i) { var r = pt(v); if (i) ctx.lineTo(r[0], r[1]); else ctx.moveTo(r[0], r[1]); }); ctx.lineCap = 'round'; ctx.strokeStyle = css(col, z[1] * k * al); ctx.lineWidth = z[0] * o.s; ctx.stroke(); }); }); }
    var lit = ease((age - DUR * .86 - 420) / 500), pulse = reduce ? 1 : .86 + .14 * Math.sin(t0 * .003 + o.x);
    // забрало: тёмная прорезь, в ней загорается свет; V на груди — последней
    if (lit > 0) { path([[-.13, -.925, -.075], [-.075, -.935, -.14], [0, -.94, -.163], [.075, -.935, -.14], [.13, -.925, -.075], [.125, -.85, -.085], [.05, -.825, -.155], [.016, -.75, -.14], [-.016, -.75, -.14], [-.05, -.825, -.155], [-.125, -.85, -.085]].map(pt)); ctx.fillStyle = css([.008, .02, .06], al * lit); ctx.fill(); ctx.strokeStyle = css(SKY, .6 * al * lit); ctx.lineWidth = Math.max(1, o.s * .006); ctx.stroke(); }
    glow([[-.118, -.885, -.1], [-.07, -.878, -.145], [0, -.872, -.162], [.07, -.878, -.145], [.118, -.885, -.1]], .017, CYAN, lit * pulse);
    glow([[-.085, -.555, -.185], [0, -.395, -.2], [.085, -.555, -.185]], .02, [.35, .68, 1], lit * pulse);
    if (o.side === '0') return;
    // щит с V
    var sf = clamp01((age - DUR * .7) / 600); if (sf <= 0) return;
    var d = +o.side, gx = d * .31, gy = -.06 + (1 - ease(sf)) * .5, gz = -.36, sA = al * Math.min(1, sf * 2), mid = [gx, gy - .04, gz - .07];
    function K1(p, m, z) { return [gx + p[0] * m, gy + p[1] * m, gz + (z || 0)]; }
    path(KITE.map(function (p) { return pt(K1(p, 1.09, .02)); })); ctx.fillStyle = css([.36, .66, 1], sA); ctx.fill();
    KITE.forEach(function (p, i) {
      var q = KITE[(i + 1) % KITE.length], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, lum = clamp01(.42 - mx * 1.1 - my * 1.0), g = Math.max(0, 1 - Math.abs(my + gy - glint) * 6);
      path([pt(K1(p, 1)), pt(K1(q, 1)), pt(mid)]); ctx.fillStyle = css(mix(mix([.02, .08, .3], [.16, .42, .95], lum), WHITE, g * .35), sA); ctx.fill(); ctx.strokeStyle = css(SKY, .35 * sA); ctx.lineWidth = 1.2; ctx.stroke();
    });
    glow([[gx - .115, gy - .2, gz - .06], [gx, gy + .1, gz - .085], [gx + .115, gy - .2, gz - .06]], .032, [.62, .86, 1], lit * pulse);
  }
  var t0 = 0, MAN = X.person('stand', 2600);
  // x, y центра, половина роста, поворот к середине, рука со щитом
  var TEAM = [[310, 660, 345, -.34, '1'], [690, 640, 292, -.28, '1'], [1030, 628, 246, -.2, '1'], [1920, 1090, 372, 0, '0'], [2810, 628, 246, .2, '-1'], [3150, 640, 292, .28, '-1'], [3530, 660, 345, .34, '-1']];
  reg('crew7', function (t, a, s) {
    var e = ease(s / 1200), chest = TEAM.map(function (m) { return [m[0], m[1] - m[2] * .42]; }), order = [3, 2, 4, 1, 5, 0, 6]; t0 = t;
    halo(1920, 1010, 2200, 300, BLUE, .5 * a * e); halo(620, 640, 780, 560, BLUE, .45 * a * e); halo(3220, 640, 780, 560, BLUE, .45 * a * e);
    function arc(p, q, h, i, on) {
      var c = [p, [p[0] + (q[0] - p[0]) * .3, p[1] + h], [p[0] + (q[0] - p[0]) * .7, q[1] + h], q];
      for (var k = 0; k < 170 * on; k++) { var b = bez(c, k / 170); D.add(b[0], b[1], 3.4, mix(BLUE, CYAN, k / 170), .55 * a, 0); }
      for (k = 0; k < 4; k++) { var u = (t * .0003 + k / 4 + i * .13) % 1; if (u < on) { b = bez(c, u); D.add(b[0], b[1], 22, WHITE, .95 * a, 1); } }
    }
    [[0, 1, 70], [1, 2, 60], [2, 3, 150], [3, 4, 150], [4, 5, 60], [5, 6, 70]].forEach(function (l, i) { arc(chest[l[0]], chest[l[1]], l[2], i, ease((s - 3000 - Math.abs(2.5 - i) * 160) / 900)); });
    order.forEach(function (j, n) {
      var m = TEAM[j], at = s - 200 - n * 120, f = ease(at / 900), yaw = m[3] + Math.sin(t * .0005 + j * 1.7) * .1, gone = ease((at - 1500) / 900);
      light(function () { blob(m[0], m[1] + m[2] * .98, m[2] * .95, m[2] * .16, '90,170,255', .85 * a * f); });
      if (gone < 1) cloud(MAN, { x: m[0], y: m[1], s: m[2] * .97, yaw: yaw, size: 3.8 + m[2] * .007, c0: [.14, .4, 1], c1: [.72, .93, 1], body: .46, back: .12, form: f, far: 360, fall: 200 }, a * (1 - gone));
    });
    D.flush();
    order.slice().reverse().forEach(function (j) { var m = TEAM[j], n = order.indexOf(j); knight({ x: m[0], y: m[1], s: m[2], yaw: m[3] + Math.sin(t * .0005 + j * 1.7) * .1, side: m[4] }, s - 800 - n * 120, reduce ? 9 : (t * .0006 + j * .17) % 2.2 * 1.5 - 1.4, a); });
  });

  // ---------- 26. Горизонт планеты ----------
  var LAND = [], BADGE = [], PLR = 6600, PLY = 800 + 6600;
  for (i = 0; i < 22000; i++) LAND.push(rnd(-.34, .34), Math.pow(Math.random(), 1.5), Math.random());
  for (i = 0; i < 64; i++) BADGE.push({ th: rnd(-.32, .32), d: Math.pow(Math.random(), 1.3) * .86, at: 900 + i * 150, ph: Math.random(), rn: Math.random() });
  var LANDS = null, LANDGL = { head: X.GLPAL, main: // то же, что в цикле ниже, но для видеокарты
    'float h=a.x,d=a.y,r=a.z,n=sin(h*44.+d*3.)*cos(d*6.-h*17.)+sin(h*97.+2.+d*7.)*.5+sin(d*13.+h*23.)*.4;' +
    'if(!(n<-.1&&r<.75)){float b=mod(h+u.x+.34,.68)-.34,k=1.+d*.9;P=vec2(1920.+sin(b)*u.y*k,u.z-cos(b)*u.y+d*300.+d*d*60.);S=(2.6+r*2.8)*k*1.35;' +
    'C=n>.5?mix(GOLD,WHITE,r*.5):n>.1?mix(SKY,WHITE,r*.4):BLUE;A=(n>.1?.85:.4)*(r>.9?.6+.4*sin(mod(t*.003,6.28318)+r*900.):1.)*u.w;B=r>.965?1.:0.;}' };
  function ground(th, d, rot) { // точка поверхности: th — вдоль горизонта, d — от горизонта к зрителю
    var a = ((th + rot + .34) % .68 + .68) % .68 - .34, k = 1 + d * .9;
    return [1920 + Math.sin(a) * PLR * k, PLY - Math.cos(a) * PLR + d * 300 + d * d * 60, k];
  }
  reg('horizon', function (t, a, s) {
    var e = ease(s / 1500), rot = t * .0000042, y0 = 800;
    halo(1920, 830, 2300, 330, [.25, .5, 1], .75 * a * e); halo(1920, 815, 1500, 120, [.6, .85, 1], .6 * a * e);
    ctx.beginPath(); ctx.arc(1920, PLY, PLR, 0, TAU); var g = ctx.createLinearGradient(0, y0, 0, 1080); g.addColorStop(0, 'rgba(12,38,100,' + .96 * a * e + ')'); g.addColorStop(.5, 'rgba(5,16,44,' + .97 * a * e + ')'); g.addColorStop(1, 'rgba(3,9,26,' + .98 * a * e + ')'); ctx.fillStyle = g; ctx.fill();
    light(function () { [[26, '50,120,255', .3], [10, '110,180,255', .5], [3, '225,242,255', 1]].forEach(function (w) { ctx.strokeStyle = 'rgba(' + w[1] + ',' + w[2] * a * e + ')'; ctx.lineWidth = w[0]; ctx.beginPath(); ctx.arc(1920, PLY, PLR, -Math.PI / 2 - .34, -Math.PI / 2 + .34); ctx.stroke(); }); });
    if (K.gx) ctx.field('land', LANDS || (LANDS = new Float32Array(LAND)), LAND.length / 3, LANDGL, t, [rot, PLR, PLY, a * e]);
    else for (var k = 0; k < LAND.length; k += 3) {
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

  // ---------- 27. Инвестиции ----------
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

  // ---------- 28. Финал ----------
  reg('finale', function (t, a, s) {
    var e = ease(s / 1500), f = ease((s - 300) / 2200);
    halo(1920, 1000, 2200, 300, BLUE, .45 * a * e); halo(340, 560, 620, 520, BLUE, .35 * a * e);
    sea(t, a, { top: 865, lift: 50, amp: .55, e: e, gl: 'rn<.14?mix(CYAN,VIO,x*.5+.5):deep(cr)', col: function (x, cr, rn) { return rn < .14 ? mix(CYAN, VIO, x * .5 + .5) : deep(cr); } });
    dome(t, 340, 710, 330, a * ease((s - 900) / 1500), [.12, .4, 1], [.62, .95, 1]);
    shield(t, 3480, 545, 262, a, { form: f, far: 900, fall: 480, size: 5.4, ph: 1.2 });
    D.flush();
    K.site.ok(t, a * e, 900 + s, null, { x: 340, y: 600, s: .49, yaw: .36 });
    rings(340, 800, 230, 34, t, 3, '120,190,255', .5 * a * f, .00025); rings(3480, 880, 190, 34, t, 3, '120,190,255', .5 * a * f, .00025);
  });
})();
