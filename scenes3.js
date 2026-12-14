// 3D-сцены для новых слайдов версии на 10 минут.
//   probe  — «что видно снаружи»: сайт с дырами, красный сканер-бот бьёт лучами по каждой;
//   market — вложенные сферы TAM / SAM / SOM, ядро SOM светится золотом;
//   demo   — гироскоп из колец вокруг оценки: крутится во время проверки, на финише вспыхивает зелёным;
//   tech   — 3D-город: 15 направлений проверок, высота башни — число проверок (логарифм);
//   cert   — печать между сертификатом и уровнями, с лучами;
//   gtm    — ядро продаж: лучи к четырём каналам, от каналов расходятся новые клиенты;
//   road   — светящаяся траектория плана с вращающимися воротами на каждом этапе;
//   vision — планета сайтов: точки на глобусе загораются значками проверки, между ними дуги.
//   money  — переопределяет воронку из scenes2: работает с любым числом ступеней.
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
  function circle3(P, r, axis, n) {
    var p = [];
    for (var i = 0; i <= n; i++) {
      var a = i / n * TAU, c = Math.cos(a) * r, s = Math.sin(a) * r;
      p.push(axis === 'y' ? [c, 0, s] : axis === 'x' ? [0, c, s] : [c, s, 0]);
    }
    poly(P, p);
  }
  function center(r) { return [r.x + r.w / 2, r.y + r.h / 2]; }
  var lastT = performance.now();
  function dtOf(t) { var d = Math.min(50, Math.max(0, t - lastT)); lastT = t; return d; }

  // ---------- Что видно снаружи ----------
  S.register('probe', function (t, a, since) {
    var holes = K.drawStack(t, since, 'exposed', 3330, 600, a) || [];
    if (!holes.length) return;
    var eye = [3620, 170], ap = reduce ? 1 : ease((since - 500) / 700);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    // бот-сканер: красный глаз с кольцами
    glow(eye[0], eye[1], 160, '255,70,70', .35 * a * ap);
    var P = cam(reduce ? .4 : t * .002, .5, eye[0], eye[1]);
    ctx.strokeStyle = 'rgba(255,110,110,' + .8 * a * ap + ')'; ctx.lineWidth = 2.5;
    circle3(P, 54, 'y', 40); ctx.stroke(); circle3(P, 74, 'x', 40); ctx.stroke();
    glow(eye[0], eye[1], 34, '255,220,220', .95 * a * ap);
    // лучи по дырам по очереди
    var per = 520, k = reduce ? 0 : Math.floor(since / per) % holes.length, ph = reduce ? .5 : (since % per) / per;
    holes.forEach(function (h, i) {
      var on = i === k;
      var g = ctx.createLinearGradient(eye[0], eye[1], h[0], h[1]);
      g.addColorStop(0, 'rgba(255,90,90,' + (on ? .9 : .12) * a * ap + ')');
      g.addColorStop(1, 'rgba(255,90,90,' + (on ? .6 : .05) * a * ap + ')');
      ctx.strokeStyle = g; ctx.lineWidth = on ? 3.5 : 1.2;
      ctx.beginPath(); ctx.moveTo(eye[0], eye[1]); ctx.lineTo(h[0], h[1]); ctx.stroke();
      if (on) {
        glow(h[0], h[1], 120 * (1 - ph) + 30, '255,120,120', .8 * (1 - ph) * a * ap);
        var mx = eye[0] + (h[0] - eye[0]) * ph, my = eye[1] + (h[1] - eye[1]) * ph;
        glow(mx, my, 26, '255,230,230', a * ap);
      }
    });
    ctx.restore();
  });

  // ---------- Рынок: вложенные сферы ----------
  function sphere(P, R, rgb, a, lat, lon) {
    ctx.lineWidth = 1.6;
    for (var la = -60; la <= 60; la += 180 / (lat + 1)) {
      var r = la * Math.PI / 180, pts = [];
      for (var k = 0; k <= 64; k++) { var th = k / 64 * TAU; pts.push([Math.cos(th) * Math.cos(r) * R, -Math.sin(r) * R, Math.sin(th) * Math.cos(r) * R]); }
      poly(P, pts); ctx.strokeStyle = 'rgba(' + rgb + ',' + a + ')'; ctx.stroke();
    }
    for (var m = 0; m < lon; m++) {
      var ln = m / lon * Math.PI, p2 = [];
      for (var j = 0; j <= 48; j++) { var t2 = j / 48 * TAU; p2.push([Math.cos(t2) * Math.cos(ln) * R, Math.sin(t2) * R, Math.cos(t2) * Math.sin(ln) * R]); }
      poly(P, p2); ctx.strokeStyle = 'rgba(' + rgb + ',' + a * .8 + ')'; ctx.stroke();
    }
  }
  var MDOTS = [];
  for (var mi = 0; mi < 220; mi++) MDOTS.push({ th: rnd(0, TAU), ph: Math.acos(rnd(-1, 1)), r: rnd(.98, 1.02) });
  S.register('market', function (t, a, since, A) {
    var v = (A.viz || [])[0];
    if (!v) return;
    var c = center(v), R = Math.min(v.w, v.h) * .46;
    var yaw = reduce ? .5 : t * .00018;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    var e1 = reduce ? 1 : ease((since - 200) / 900), e2 = reduce ? 1 : ease((since - 600) / 900), e3 = reduce ? 1 : ease((since - 1000) / 900);
    glow(c[0], c[1], R * 1.3, '140,185,255', .10 * a * e1);
    var P1 = cam(yaw, -.3, c[0], c[1]);
    sphere(P1, R * e1, '140,185,255', .22 * a * e1, 5, 10);
    // точки на поверхности — «все сайты»
    MDOTS.forEach(function (d) {
      var x = Math.sin(d.ph) * Math.cos(d.th) * R * d.r * e1, y = Math.cos(d.ph) * R * d.r * e1, z = Math.sin(d.ph) * Math.sin(d.th) * R * d.r * e1;
      var q = P1(x, y, z);
      ctx.fillStyle = 'rgba(170,200,255,' + (q[2] < 0 ? .75 : .2) * a * e1 + ')'; ctx.fillRect(q[0] - 2, q[1] - 2, 4, 4);
    });
    sphere(cam(-yaw * 1.4, .2, c[0], c[1]), R * .58 * e2, '157,168,255', .45 * a * e2, 3, 8);
    // ядро SOM
    var pul = reduce ? 1 : 1 + .06 * Math.sin(t * .004);
    glow(c[0], c[1], R * .45 * pul * e3, '247,200,115', .55 * a * e3);
    sphere(cam(yaw * 2.2, -.5, c[0], c[1]), R * .22 * e3 * pul, '255,215,140', .9 * a * e3, 2, 6);
    ctx.restore();
  });

  // ---------- Демо: гироскоп вокруг оценки ----------
  S.register('demo', function (t, a, since, A) {
    var g = (A.grade || [])[0];
    if (!g) return;
    var c = center(g), R = g.w * .82;
    var p = reduce ? 1 : clamp01((since - 500) / 4800), done = p >= 1;
    var doneT = since - 5300;
    var spin = reduce ? 0 : (done ? 5300 * .0016 + Math.max(0, doneT) * .0003 : since * .0016);
    var rgb = done ? '24,199,132' : '80,150,255';
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    glow(c[0], c[1], R * 1.6, rgb, (done ? .22 : .12) * a);
    [[spin, .3, 1], [-spin * 1.3, 1.25, .86], [spin * .8 + 1, -.9, 1.14]].forEach(function (r, i) {
      var P = cam(r[0], r[1], c[0], c[1]);
      ctx.strokeStyle = 'rgba(' + rgb + ',' + (.7 - i * .15) * a + ')'; ctx.lineWidth = 3;
      circle3(P, R * r[2], 'y', 90); ctx.stroke();
      // метка-бусина бежит по кольцу
      var an = (reduce ? 0 : t * .003 * (i + 1)), q = P(Math.cos(an) * R * r[2], 0, Math.sin(an) * R * r[2]);
      glow(q[0], q[1], 24, '220,240,255', .9 * a);
    });
    // прогресс: дуга вокруг
    ctx.strokeStyle = 'rgba(' + rgb + ',' + .9 * a + ')'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(c[0], c[1], R * 1.32, -Math.PI / 2, -Math.PI / 2 + TAU * p); ctx.stroke(); ctx.lineCap = 'butt';
    // вспышка в момент результата
    if (!reduce && doneT > 0 && doneT < 1200) {
      var k = doneT / 1200;
      ctx.strokeStyle = 'rgba(24,199,132,' + (1 - k) * .9 * a + ')'; ctx.lineWidth = 2 + 10 * (1 - k);
      ctx.beginPath(); ctx.arc(c[0], c[1], R * (1.3 + k * 2.2), 0, TAU); ctx.stroke();
      glow(c[0], c[1], R * 3, '120,255,200', .35 * (1 - k) * (1 - k) * a);
    }
    ctx.restore();
  });

  // ---------- Технология: 3D-город проверок ----------
  var CATS = [['DNS', 30], ['Почта', 40], ['TLS', 177], ['Заголовки', 45], ['Cookies', 20], ['HTTPS', 20], ['Файлы', 5095], ['Раскрытие', 35],
    ['CVE', 104], ['Инъекции', 50], ['Вход', 30], ['API', 30], ['Сеть', 1023], ['Поддомены', 20], ['Контент', 20]];
  function boxFaces(x0, x1, y0, y1, z0, z1) {
    // y0 — верх (отрицательный), y1 — низ
    return [
      [[x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [x0, y0, z0]],
      [[x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [x1, y0, z0]],
      [[x1, y1, z1], [x0, y1, z1], [x0, y0, z1], [x1, y0, z1]],
      [[x0, y1, z1], [x0, y1, z0], [x0, y0, z0], [x0, y0, z1]],
      [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]],
    ];
  }
  S.register('tech', function (t, a, since) {
    var cx = 2830, cy = 760, RING = 420;
    var yaw = reduce ? .3 : t * .00012;
    var P = cam(0, -.32, cx, cy);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    // площадка: светящиеся кольца на полу
    var e0 = reduce ? 1 : ease(since / 900);
    [RING + 90, RING, RING * .55].forEach(function (r, k) {
      var pts = [];
      for (var i = 0; i <= 120; i++) { var an = i / 120 * TAU; pts.push([Math.cos(an) * r * e0, 0, Math.sin(an) * r * e0]); }
      poly(P, pts); ctx.strokeStyle = 'rgba(140,170,255,' + [.25, .45, .3][k] * a + ')'; ctx.lineWidth = k === 1 ? 2.5 : 1.5; ctx.stroke();
    });
    // центральный луч
    var b0 = P(0, 0, 0), b1 = P(0, -520, 0);
    var cg = ctx.createLinearGradient(b0[0], b0[1], b1[0], b1[1]);
    cg.addColorStop(0, 'rgba(160,190,255,' + .5 * a * e0 + ')'); cg.addColorStop(1, 'rgba(160,190,255,0)');
    ctx.strokeStyle = cg; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(b0[0], b0[1]); ctx.lineTo(b1[0], b1[1]); ctx.stroke();
    glow(b0[0], b0[1], 160, '160,190,255', .3 * a * e0);
    // 15 световых столбов по кругу; высота — число проверок (логарифм)
    var items = CATS.map(function (c, i) {
      var an = i / CATS.length * TAU + yaw, x = Math.cos(an) * RING, z = Math.sin(an) * RING;
      var e = reduce ? 1 : ease((since - 300 - i * 80) / 900);
      return { c: c, i: i, x: x, z: z, h: (40 + Math.log10(c[1]) * 115) * e, e: e, d: P(x, 0, z)[2] };
    }).sort(function (p, q) { return q.d - p.d; });
    items.forEach(function (it) {
      if (it.e <= .01) return;
      var s = 30, u = it.i / CATS.length, big = it.c[1] >= 100;
      var depth = clamp01(.85 - it.d / (RING * 2.4)), al = a * it.e * (.45 + .55 * depth);
      var cs = [[-s, -s], [s, -s], [s, s], [-s, s]];
      // вертикальные рёбра с градиентом
      cs.forEach(function (o) {
        var p0 = P(it.x + o[0], 0, it.z + o[1]), p1 = P(it.x + o[0], -it.h, it.z + o[1]);
        var g = ctx.createLinearGradient(p0[0], p0[1], p1[0], p1[1]);
        g.addColorStop(0, foil(u, .15 * al)); g.addColorStop(1, foil(u, .95 * al));
        ctx.strokeStyle = g; ctx.lineWidth = big ? 2.6 : 1.8;
        ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
      });
      // светящаяся крышка
      poly(P, cs.map(function (o) { return [it.x + o[0], -it.h, it.z + o[1]]; }), true);
      ctx.fillStyle = foil(u, (big ? .55 : .3) * al); ctx.fill();
      ctx.strokeStyle = foil(u, al); ctx.lineWidth = 2; ctx.stroke();
      // столб света внутри
      var m0 = P(it.x, 0, it.z), m1 = P(it.x, -it.h, it.z);
      var mg = ctx.createLinearGradient(m0[0], m0[1], m1[0], m1[1]);
      mg.addColorStop(0, foil(u, 0)); mg.addColorStop(1, foil(u, .35 * al));
      ctx.strokeStyle = mg; ctx.lineWidth = big ? 34 : 22; ctx.beginPath(); ctx.moveTo(m0[0], m0[1]); ctx.lineTo(m1[0], m1[1]); ctx.stroke();
      if (big) glow(m1[0], m1[1], 90, '210,215,255', .3 * al);
      // подписи только у крупных направлений
      if (big && depth > .35) {
        ctx.font = (it.c[1] > 500 ? '600 34px' : '500 28px') + ' Geologica, "Segoe UI", sans-serif';
        ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(230,236,248,' + al + ')';
        ctx.fillText(it.c[0] + '  ' + it.c[1].toLocaleString('ru-RU'), m1[0], m1[1] - 28);
        ctx.textAlign = 'start';
      }
    });
    ctx.restore();
  });

  // ---------- Сертификат ----------
  S.register('cert', function (t, a, since) {
    K.drawSeal(t, since, 1970, 560, 230, a, { rays: true, orbit: true });
  });

  // ---------- Каналы продаж ----------
  var SPRAY = [];
  for (var si = 0; si < 140; si++) SPRAY.push({ ch: si % 4, ph: Math.random(), dx: rnd(-1, 1), sp: rnd(.6, 1.4), f: Math.random() });
  S.register('gtm', function (t, a, since, A) {
    var ch = A.chan || [];
    if (!ch.length) return;
    var hub = [1920, ch[0].y - 230];
    var bp = reduce ? 1 : ease((since - 700) / 900);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ch.forEach(function (r, i) {
      var end = [r.x + r.w / 2, r.y - 6], ctrl = [end[0], hub[1] + 40];
      ctx.strokeStyle = foil(i * .25, .35 * a * bp); ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(hub[0], hub[1]); ctx.quadraticCurveTo(ctrl[0], ctrl[1], end[0], end[1]); ctx.stroke();
      for (var k = 0; k < 6; k++) {
        var u = reduce ? k / 6 : ((t * .0005 + k / 6 + i * .11) % 1), v = 1 - u;
        var x = v * v * hub[0] + 2 * v * u * ctrl[0] + u * u * end[0], y = v * v * hub[1] + 2 * v * u * ctrl[1] + u * u * end[1];
        glow(x, y, 16, '190,205,255', .9 * a * bp);
      }
      glow(end[0], end[1], 60, '124,242,230', .45 * a * bp);
    });
    // новые клиенты разлетаются от каналов вверх и в стороны
    if (!reduce) SPRAY.forEach(function (p) {
      var r = ch[p.ch % ch.length]; if (!r) return;
      var u = (t * .00035 * p.sp + p.ph) % 1;
      var x = r.x + r.w / 2 + p.dx * u * 300, y = r.y - 10 - Math.sin(u * Math.PI) * 120 - u * 40;
      ctx.fillStyle = foil(p.f, (1 - u) * .8 * a * bp); ctx.fillRect(x - 3, y - 3, 6, 6);
    });
    ctx.restore();
    K.drawSeal(t, since, hub[0], hub[1], 105, a, { orbit: true });
  });

  // ---------- План ----------
  S.register('road', function (t, a, since, A) {
    var ms = A.ms || [];
    if (!ms.length) return;
    var y = ms[0].y + 20, x0 = ms[0].x + 20, x1 = ms[ms.length - 1].x + ms[ms.length - 1].w;
    var e = reduce ? 1 : ease((since - 200) / 1200);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    // рельс: пройденная часть зелёная, будущее — синий пунктир
    var xn = ms[1] ? ms[1].x + 20 : x1;
    ctx.strokeStyle = 'rgba(24,199,132,' + .9 * a + ')'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + (xn - x0) * .35 * e, y); ctx.stroke();
    ctx.setLineDash([22, 16]); ctx.lineDashOffset = reduce ? 0 : -t * .05;
    ctx.strokeStyle = 'rgba(120,170,255,' + .6 * a + ')'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x0 + (xn - x0) * .35 * e, y); ctx.lineTo(x0 + (x1 - x0) * e, y); ctx.stroke();
    ctx.setLineDash([]);
    // комета
    if (!reduce && since > 1200) {
      var u = ((since - 1200) * .0003) % 1.2;
      if (u <= 1) {
        var xc = x0 + (x1 - x0) * u;
        var g = ctx.createLinearGradient(xc - 500, 0, xc, 0);
        g.addColorStop(0, 'rgba(124,242,230,0)'); g.addColorStop(1, 'rgba(200,240,255,' + .8 * a + ')');
        ctx.fillStyle = g; ctx.fillRect(Math.max(x0, xc - 500), y - 3, Math.min(500, xc - x0), 6);
        glow(xc, y, 60, '200,240,255', .8 * a);
      }
    }
    // ворота этапов
    ms.forEach(function (r, i) {
      var ap = reduce ? 1 : ease((since - 400 - i * 250) / 700);
      if (ap <= .01) return;
      var x = r.x + 20, now = i === 0, rgb = now ? '24,199,132' : i === ms.length - 1 ? '247,200,115' : '140,185,255';
      glow(x, y, now ? 110 : 80, rgb, (now ? .45 + .15 * Math.sin(t * .005) : .25) * a * ap);
      var P = cam(reduce ? .6 : t * .0012 + i, .25, x, y);
      ctx.strokeStyle = 'rgba(' + rgb + ',' + .9 * a * ap + ')'; ctx.lineWidth = 3;
      circle3(P, 44 * ap, 'x', 48); ctx.stroke();
      circle3(P, 30 * ap, 'z', 48); ctx.stroke();
      glow(x, y, 16, '255,255,255', .9 * a * ap);
    });
    ctx.restore();
  });

  // ---------- Видение: планета сайтов ----------
  var GDOTS = [];
  (function () {
    var N = 340, inc = Math.PI * (3 - Math.sqrt(5));
    for (var i = 0; i < N; i++) {
      var y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * inc;
      GDOTS.push({ x: Math.cos(th) * r, y: y, z: Math.sin(th) * r, on: Math.random(), f: Math.random() });
    }
  })();
  var ARCS = [];
  for (var ai = 0; ai < 14; ai++) ARCS.push([Math.floor(rnd(0, 340)), Math.floor(rnd(0, 340)), Math.random()]);
  S.register('vision', function (t, a, since, A) {
    var v = (A.globe || [])[0];
    if (!v) return;
    var c = center(v), R = Math.min(v.w, v.h) * .44;
    var yaw = reduce ? .4 : t * .00015, P = cam(yaw, -.25, c[0], c[1]);
    var lit = reduce ? .7 : clamp01((since - 600) / 5000) * .75;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    // атмосфера
    glow(c[0], c[1], R * 1.35, '120,150,255', .16 * a);
    ctx.strokeStyle = 'rgba(157,168,255,' + .35 * a + ')'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(c[0], c[1], R, 0, TAU); ctx.stroke();
    // сетка
    ctx.lineWidth = 1.2;
    for (var la = -60; la <= 60; la += 30) {
      var rr = la * Math.PI / 180, pts = [];
      for (var k = 0; k <= 72; k++) { var th = k / 72 * TAU; pts.push([Math.cos(th) * Math.cos(rr) * R, -Math.sin(rr) * R, Math.sin(th) * Math.cos(rr) * R]); }
      poly(P, pts); ctx.strokeStyle = 'rgba(120,160,230,' + .16 * a + ')'; ctx.stroke();
    }
    for (var m = 0; m < 12; m++) {
      var ln = m / 12 * Math.PI, p2 = [];
      for (var j = 0; j <= 60; j++) { var t2 = j / 60 * TAU; p2.push([Math.cos(t2) * Math.cos(ln) * R, Math.sin(t2) * R, Math.cos(t2) * Math.sin(ln) * R]); }
      poly(P, p2); ctx.strokeStyle = 'rgba(120,160,230,' + .12 * a + ')'; ctx.stroke();
    }
    // сайты: гаснущие точки и загоревшиеся значки
    var proj = GDOTS.map(function (d) { return P(d.x * R, d.y * R, d.z * R); });
    GDOTS.forEach(function (d, i) {
      var q = proj[i], front = q[2] < 0;
      if (d.on < lit) {
        var s = front ? 9 : 5, al = (front ? 1 : .3) * a;
        // маленький щит
        ctx.fillStyle = 'rgba(' + (d.f < .5 ? '47,125,255,' : '110,185,255,') + .9 * al + ')';
        ctx.beginPath(); ctx.moveTo(q[0], q[1] - s); ctx.lineTo(q[0] + s * .8, q[1] - s * .6); ctx.lineTo(q[0] + s * .8, q[1] + s * .1);
        ctx.lineTo(q[0], q[1] + s); ctx.lineTo(q[0] - s * .8, q[1] + s * .1); ctx.lineTo(q[0] - s * .8, q[1] - s * .6); ctx.closePath(); ctx.fill();
        if (front) glow(q[0], q[1], 22, '47,125,255', .4 * al);
      } else {
        ctx.fillStyle = 'rgba(141,152,169,' + (front ? .35 : .1) * a + ')'; ctx.fillRect(q[0] - 2, q[1] - 2, 4, 4);
      }
    });
    // дуги между загоревшимися сайтами
    if (!reduce) ARCS.forEach(function (arc) {
      var A1 = GDOTS[arc[0]], B1 = GDOTS[arc[1]];
      if (A1.on > lit || B1.on > lit) return;
      var pts = [];
      for (var k = 0; k <= 30; k++) {
        var u = k / 30, x = A1.x + (B1.x - A1.x) * u, y = A1.y + (B1.y - A1.y) * u, z = A1.z + (B1.z - A1.z) * u;
        var l = Math.hypot(x, y, z) || 1, h = 1 + Math.sin(u * Math.PI) * .25;
        pts.push([x / l * R * h, y / l * R * h, z / l * R * h]);
      }
      poly(P, pts);
      var ph = (t * .0004 + arc[2]) % 1;
      ctx.strokeStyle = foil(arc[2], .35 * a * Math.sin(ph * Math.PI)); ctx.lineWidth = 2; ctx.stroke();
    });
    ctx.restore();
  });

  // ---------- Деньги: воронка на любое число ступеней ----------
  var FLOW = [], coin = 0;
  for (var fi = 0; fi < 420; fi++) FLOW.push({ x: Math.random(), u: Math.random(), j: rnd(-1, 1), ph: rnd(0, TAU), sp: rnd(.7, 1.3), dead: 0, dy: 0, vy: 0 });
  var KEEP = [.5, .28, .15, .08, .05];
  var STAGE_RGB = ['140,185,255', '124,242,230', '157,168,255', '210,190,200', '247,200,115'];
  S.register('money', function (t, a, since, A) {
    var dt = dtOf(t);
    var tiers = A.tier || [];
    if (tiers.length < 2) return;
    var y = 0; tiers.forEach(function (r) { y = Math.max(y, r.y + r.h); });
    y = Math.min(900, y + 110);
    var gates = tiers.slice(1).map(function (r) { return r.x; });
    var xs = tiers[0].x - 40, last = tiers[tiers.length - 1], xe = last.x + last.w * .7, span = xe - xs;
    var ap = reduce ? 1 : ease((since - 300) / 900), al = a * ap;
    function stage(x) { var s = 0; gates.forEach(function (g) { if (x >= g) s++; }); return s; }
    function band(x) {
      var b = 48;
      gates.forEach(function (g) { b *= 1 - .3 * ease((x - g) / 160); });
      return b;
    }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.lineWidth = 1.5;
    [-1, 1].forEach(function (sg) {
      ctx.beginPath();
      for (var x = xs; x <= xe; x += 20) { var yy = y + sg * (band(x) + 14); if (x === xs) ctx.moveTo(x, yy); else ctx.lineTo(x, yy); }
      ctx.strokeStyle = 'rgba(157,168,255,' + .25 * al + ')'; ctx.stroke();
    });
    FLOW.forEach(function (p) {
      if (!reduce) {
        var px = xs + p.x * span;
        p.x += p.sp * dt * .00008;
        var nx = xs + p.x * span;
        if (!p.dead) gates.forEach(function (g, gi) { if (px < g && nx >= g && p.u > KEEP[gi]) { p.dead = 1; p.vy = rnd(-.05, .05); } });
        if (p.dead) { p.vy += .0016 * dt; p.dy += p.vy * dt; p.dead += dt; p.x -= p.sp * dt * .00005; }
        if (p.x >= .999 && !p.dead) coin = 1;
        if (p.x >= 1 || p.dead > 900) { p.x = 0; p.u = Math.random(); p.dead = 0; p.dy = 0; p.vy = 0; }
      }
      var x = xs + p.x * span, yy = y + p.j * band(x) + Math.sin(x * .012 + p.ph) * 5 + p.dy;
      var st = Math.min(STAGE_RGB.length - 1, stage(x));
      var alpha = (p.dead ? Math.max(0, 1 - p.dead / 900) * .6 : .85) * al;
      ctx.strokeStyle = 'rgba(' + STAGE_RGB[st] + ',' + alpha + ')';
      ctx.lineWidth = 2.4 + st * .4;
      ctx.beginPath(); ctx.moveTo(x - 16, yy); ctx.lineTo(x, yy); ctx.stroke();
    });
    gates.forEach(function (gx, k) {
      var hh = band(gx + 200) + 36, wv = reduce ? 16 : 10 + 8 * Math.abs(Math.sin(t * .0015 + k));
      ctx.strokeStyle = 'rgba(' + STAGE_RGB[Math.min(k + 1, STAGE_RGB.length - 1)] + ',' + .85 * al + ')'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(gx, y, wv, hh, 0, 0, TAU); ctx.stroke();
      glow(gx, y, hh * 1.6, STAGE_RGB[Math.min(k + 1, STAGE_RGB.length - 1)], .14 * al);
    });
    coin = Math.max(0, coin - dt * .002);
    var cw = reduce ? 40 : 44 * Math.abs(Math.cos(t * .0025));
    glow(xe + 40, y, 140 + coin * 60, '247,200,115', (.25 + .3 * coin) * al);
    ctx.fillStyle = 'rgba(247,200,115,' + .25 * al + ')'; ctx.strokeStyle = 'rgba(255,225,150,' + .95 * al + ')'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(xe + 40, y, Math.max(3, cw), 44, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
  });
})();
