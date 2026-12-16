// 3D-сцены без библиотек: своя перспективная проекция на Canvas 2D, работает офлайн.
// Фон на всех слайдах: звёздное поле из «частиц данных» и сетка-пол, уходящая к горизонту.
// При смене слайда — прыжок: звёзды вытягиваются в линии, сетка проносится под камерой.
// Сцены:
//   intro       — заставка: большая печать в центре, лучи, орбита частиц;
//   build       — слои сайта падают и собираются за «один вечер»;
//   exposed     — тревога: красный свет, дыры пульсируют волнами, изображение сбоит;
//   scan        — луч проверки проходит слои, они вспыхивают результатом;
//   seal        — голографическая печать: кольца прилетают из глубины, вспышка, ударная волна;
//   seal-final  — печать на финальном слайде; seal-small — маленькая печать.
(function () {
  'use strict';
  var W = 3840, H = 1080, F = 1700;
  var canvas = document.getElementById('scene');
  var ctx = canvas.getContext('2d');
  var scale = 1, dpr = window.devicePixelRatio || 1;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TAU = Math.PI * 2;

  var scene = 'none', prevScene = 'none', switchAt = -1e9, sceneStart = 0;
  var FADE = 520;
  var last = performance.now();

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function ease(x) { x = clamp01(x); return 1 - Math.pow(1 - x, 3); }
  function easeBack(x) { x = clamp01(x); var c = 1.6; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }

  var FOIL = [[124, 242, 230], [157, 168, 255], [247, 200, 115]];
  function foilRGB(u) {
    u = ((u % 1) + 1) % 1;
    var v = u < .5 ? u * 2 : (1 - u) * 2; // 0 → 1 → 0, без скачка на стыке
    var a = v < .5 ? FOIL[0] : FOIL[1], b = v < .5 ? FOIL[1] : FOIL[2], f = v < .5 ? v * 2 : (v - .5) * 2;
    return [Math.round(a[0] + (b[0] - a[0]) * f), Math.round(a[1] + (b[1] - a[1]) * f), Math.round(a[2] + (b[2] - a[2]) * f)];
  }
  function foil(u, a) { var c = foilRGB(u); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }

  function resize(s) {
    scale = s; dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(W * s * dpr));
    canvas.height = Math.max(1, Math.round(H * s * dpr));
  }

  var anchorsBy = {};
  // anchors — положение элементов слайда (в координатах сцены), чтобы 3D стояло точно у текста
  function setScene(name, anchors, instant) { // instant — без перехода: следующий шаг той же картинки
    if (anchors) anchorsBy[name] = anchors;
    if (name === scene) return;
    prevScene = scene; scene = name; sceneStart = performance.now(); switchAt = instant ? -1e9 : sceneStart;
  }

  // ---------- Прыжок между слайдами ----------
  var warpAt = -1e9, warpDir = 1;
  function pulse(dir) { if (!reduce) { warpAt = performance.now(); warpDir = dir < 0 ? -1 : 1; } }
  function warpEnv(t) {
    var x = (t - warpAt) / 1150;
    if (x < 0 || x > 1) return 0;
    return x < .14 ? x / .14 : Math.pow(1 - (x - .14) / .86, 2);
  }

  // ---------- Настроение сцены: цвет света ----------
  var MOODS = {
    none: [140, 175, 235], refuse: [255, 80, 80], abyss: [235, 110, 130], chain: [235, 110, 130], watchers: [255, 85, 85], belt: [70, 130, 255], planet: [70, 130, 255], solution: [90, 140, 255], stations: [70, 140, 255],
    towers: [110, 140, 255], guilloche: [165, 160, 255], coins: [200, 180, 150], crew7: [60, 140, 255], horizon: [80, 140, 255], invest: [200, 180, 150], finale: [90, 140, 255], crowd: [70, 130, 255], swarm: [60, 120, 255], build: [140, 175, 235], exposed: [255, 80, 80], leak: [255, 80, 80], scan: [150, 100, 200], coins1: [235, 180, 110], coins2: [235, 180, 110], coins3: [60, 140, 255],
    gap: [235, 110, 130], probe: [255, 85, 85], demo: [70, 140, 255], tech: [150, 165, 255], cert: [165, 160, 255], vision: [140, 160, 255], money: [200, 180, 150], ask: [165, 160, 255], seal: [165, 160, 255], 'seal-final': [165, 160, 255], 'seal-small': [150, 175, 255], intro: [165, 160, 255], price: [50, 130, 255], constellation: [60, 140, 255],
  };
  var mood = MOODS.none.slice();
  function moodCss(a) { return 'rgba(' + (mood[0] | 0) + ',' + (mood[1] | 0) + ',' + (mood[2] | 0) + ',' + a + ')'; }

  // Камера: поворот вокруг Y (yaw), затем X (pitch), затем перспектива.
  function cam(yaw, pitch, cx, cy) {
    var cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    return function (x, y, z) {
      var x1 = x * cyw + z * syw, z1 = -x * syw + z * cyw;
      var y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
      var k = F / Math.max(60, F + z2);
      return [cx + x1 * k, cy + y2 * k, z2, k];
    };
  }

  function poly(P, pts, close) {
    ctx.beginPath();
    for (var i = 0; i < pts.length; i++) {
      var q = P(pts[i][0], pts[i][1], pts[i][2]);
      if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]);
    }
    if (close) ctx.closePath();
  }

  // ---------- Фон: свечение, сетка, звёзды ----------
  function drawAmbient(t) {
    var a = .11;
    if (scene === 'exposed' || scene === 'leak') a = .13 + .07 * Math.sin(t * .0045);
    var g = ctx.createRadialGradient(2700, 540, 0, 2700, 540, 1700);
    g.addColorStop(0, moodCss(a)); g.addColorStop(1, moodCss(0));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if ((scene === 'exposed' || scene === 'leak') && !reduce) {
      // тревожная красная кайма по краям
      var e = ctx.createRadialGradient(1920, 540, 900, 1920, 540, 2300);
      e.addColorStop(0, 'rgba(255,60,60,0)');
      e.addColorStop(1, 'rgba(255,60,60,' + (.10 + .08 * Math.sin(t * .0045)) + ')');
      ctx.fillStyle = e; ctx.fillRect(0, 0, W, H);
    }
  }

  var gridOff = 0, HY = 820, GF = 900, FLOOR = 380;
  function drawGrid(t, dt) {
    var w = warpEnv(t);
    var v = reduce ? 0 : .07 + w * 7 * warpDir;
    gridOff = ((gridOff + v * dt) % 500 + 500) % 500;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // продольные линии к горизонту
    var lg = ctx.createLinearGradient(0, H, 0, HY);
    lg.addColorStop(0, moodCss(.13)); lg.addColorStop(1, moodCss(0));
    ctx.strokeStyle = lg; ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (var x = -9000; x <= 9000; x += 600) {
      var z0 = 140, z1 = 9000;
      ctx.moveTo(1920 + x * GF / z0, HY + FLOOR * GF / z0);
      ctx.lineTo(1920 + x * GF / z1, HY + FLOOR * GF / z1);
    }
    ctx.stroke();
    // поперечные линии, бегут к зрителю
    for (var k = 0; k < 20; k++) {
      var z = 140 + k * 500 - gridOff + 500;
      if (z < 140 || z > 9000) continue;
      var sy = HY + FLOOR * GF / z;
      if (sy > H + 4) continue;
      ctx.strokeStyle = moodCss(.12 * (1 - z / 9000));
      ctx.beginPath(); ctx.moveTo(0, sy); ctx.lineTo(W, sy); ctx.stroke();
    }
    // линия горизонта
    var hg = ctx.createLinearGradient(0, 0, W, 0);
    hg.addColorStop(0, moodCss(0)); hg.addColorStop(.5, moodCss(.18 + w * .4)); hg.addColorStop(1, moodCss(0));
    ctx.fillStyle = hg; ctx.fillRect(0, HY - 1, W, 2);
    ctx.restore();
  }

  var STARS = [], ZMAX = 6200, SF = 950;
  function spawn(s, z) { s.x = rnd(-6500, 6500); s.y = rnd(-2000, 2000); s.z = z; return s; }
  for (var i = 0; i < 950; i++) {
    STARS.push(spawn({ s: rnd(.6, 1.9), f: Math.random() < .2 ? Math.random() : -1 }, rnd(80, ZMAX)));
  }
  function drawStars(t, dt) {
    var w = warpEnv(t);
    var v = reduce ? 0 : .11 + w * 8.5 * warpDir;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (var i = 0; i < STARS.length; i++) {
      var s = STARS[i];
      s.z -= v * dt;
      if (s.z < 70) spawn(s, s.z + ZMAX - 70);
      else if (s.z > ZMAX) spawn(s, s.z - ZMAX + 70);
      var k = SF / s.z, sx = 1920 + s.x * k, sy = 540 + s.y * k;
      if (sx < -50 || sx > W + 50 || sy < -50 || sy > H + 50) continue;
      var a = clamp01((ZMAX - s.z) / 2600) * clamp01((s.z - 70) / 260) * .9;
      if (a < .02) continue;
      var col = s.f >= 0 ? foil(s.f, a) : moodCss(a);
      if (w > .04) {
        var tz = s.z + v * 85, tk = SF / Math.max(70, tz);
        ctx.strokeStyle = col; ctx.lineWidth = Math.min(4, s.s * k * 1.3);
        ctx.beginPath(); ctx.moveTo(1920 + s.x * tk, 540 + s.y * tk); ctx.lineTo(sx, sy); ctx.stroke();
      } else {
        var r = s.s * Math.min(3.2, k * 1.8);
        ctx.fillStyle = col; ctx.fillRect(sx - r / 2, sy - r / 2, r, r);
      }
    }
    ctx.restore();
  }

  // ---------- Печать ----------
  var RINGS = [
    { R: 300, a: 26, n: 18, copies: 4, z: -18 },
    { R: 236, a: 34, n: 12, copies: 3, z: -6 },
    { R: 168, a: 22, n: 24, copies: 3, z: 6 },
    { R: 104, a: 18, n: 9, copies: 2, z: 16 },
  ];
  var ORBIT = [];
  for (i = 0; i < 170; i++) ORBIT.push({ a: rnd(0, TAU), r: rnd(1.22, 2.1), sp: rnd(.00007, .0002), y: rnd(-.07, .07), f: Math.random(), s: rnd(.8, 2.4) });

  function drawRays(t, cx, cy, size, a) {
    if (a <= .01) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    [[40, .00004, .022, .12], [14, -.000025, .06, .07]].forEach(function (L) {
      var n = L[0], rot = (reduce ? 0 : t * L[1]), wd = L[2], len = size * 6;
      var g = ctx.createRadialGradient(cx, cy, size * .4, cx, cy, len);
      g.addColorStop(0, 'rgba(200,190,255,' + L[3] * a + ')');
      g.addColorStop(.35, 'rgba(124,242,230,' + L[3] * .35 * a + ')');
      g.addColorStop(1, 'rgba(124,242,230,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      for (var i = 0; i < n; i++) {
        var ang = i / n * TAU + rot, ww = wd * (i % 3 === 0 ? 1.8 : 1);
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(ang - ww) * len, cy + Math.sin(ang - ww) * len);
        ctx.lineTo(cx + Math.cos(ang + ww) * len, cy + Math.sin(ang + ww) * len);
        ctx.closePath();
      }
      ctx.fill();
    });
    ctx.restore();
  }

  function drawOrbit(t, P, Rr, a, front) {
    for (var i = 0; i < ORBIT.length; i++) {
      var o = ORBIT[i], ang = o.a + (reduce ? 0 : t * o.sp);
      var x = Math.cos(ang) * o.r * Rr, z = Math.sin(ang) * o.r * Rr;
      var y = o.y * Rr + Math.sin(ang) * o.r * Rr * .22;
      var q = P(x, y, z);
      if ((q[2] < 0) !== front) continue;
      var r = o.s * q[3] * 2;
      ctx.fillStyle = foil(o.f, .75 * a * (front ? 1 : .55));
      ctx.beginPath(); ctx.arc(q[0], q[1], r, 0, TAU); ctx.fill();
    }
  }

  function drawSeal(t, since, cx, cy, size, alpha, o) {
    o = o || {};
    var s = size / 330;
    var asm = reduce ? 1 : ease(since / 1500);
    var yaw = (reduce ? .35 : Math.sin(t * .00035) * .62) + (1 - asm) * 2.2;
    var pitch = reduce ? -.12 : Math.sin(t * .00027) * .22 - .08;
    var P = cam(yaw, pitch, cx, cy);
    var spin = reduce ? 0 : t * .00006;
    var light = reduce ? 1 : t * .0011;
    var thick = 34 * s, Rr = 330 * s;
    ctx.lineJoin = 'round';

    if (o.rays) drawRays(t, cx, cy, size, alpha * ease((since - 900) / 1200));

    // ореол
    var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 1.7);
    g.addColorStop(0, 'rgba(130,140,255,' + .2 * alpha * asm + ')');
    g.addColorStop(1, 'rgba(130,140,255,0)');
    ctx.fillStyle = g; ctx.fillRect(cx - size * 2, cy - size * 2, size * 4, size * 4);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (o.orbit) drawOrbit(t, P, Rr, alpha * ease((since - 600) / 1200), false);

    // гурт: две окружности и насечки
    var rimA = alpha * (reduce ? 1 : ease((since - 450) / 800));
    if (rimA > .01) {
      [-thick, thick].forEach(function (z, zi) {
        var pts = [];
        for (var i = 0; i <= 160; i++) { var a = i / 160 * TAU; pts.push([Math.cos(a) * Rr, Math.sin(a) * Rr, z]); }
        poly(P, pts); ctx.strokeStyle = foil(.15 + zi * .3, .55 * rimA); ctx.lineWidth = 2.4; ctx.stroke();
      });
      ctx.lineWidth = 1.4;
      for (var i = 0; i < 120; i++) {
        var a = i / 120 * TAU + spin;
        var A = P(Math.cos(a) * Rr, Math.sin(a) * Rr, -thick), B = P(Math.cos(a) * Rr, Math.sin(a) * Rr, thick);
        var hl = Math.pow(Math.max(0, Math.cos(a - light)), 8);
        ctx.strokeStyle = foil(i / 120 + t * .00005, (.22 + .6 * hl) * rimA);
        ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke();
      }
    }

    // гильош: кольца прилетают из глубины навстречу и встают на место
    RINGS.forEach(function (r, ri) {
      var e = reduce ? 1 : ease((since - ri * 150) / 1150);
      if (e <= .005) return;
      var zoff = (1 - e) * -1350, twist = (1 - e) * (ri % 2 ? 2.4 : -2.4);
      for (var c = 0; c < r.copies; c++) {
        var ph = c / r.copies * TAU / r.n + spin * (ri % 2 ? -1 : 1) + twist;
        var N = 540, STEP = 18;
        for (var j = 0; j < N; j += STEP) {
          ctx.beginPath();
          for (var jj = j; jj <= j + STEP; jj++) {
            var th = jj / N * TAU;
            var rad = (r.R + r.a * Math.cos(r.n * (th + ph))) * s;
            var q = P(Math.cos(th) * rad, Math.sin(th) * rad, (r.z - thick / s) * s + zoff);
            if (jj === j) ctx.moveTo(q[0], q[1]); else ctx.lineTo(q[0], q[1]);
          }
          var thc = (j + STEP / 2) / N * TAU;
          var hl = Math.pow(Math.max(0, Math.cos(thc - light)), 10); // блик бежит по кругу
          ctx.strokeStyle = foil(j / N + ri * .17 + yaw * .5, (.5 + .5 * hl) * alpha * e);
          ctx.lineWidth = 1.6 + hl * 2.2;
          ctx.stroke();
        }
      }
    });
    ctx.restore();

    // щит и V
    var se = reduce ? 1 : easeBack((since - 850) / 700);
    if (se > .01) {
      var front = -thick - 4 * s, ss = s * Math.max(.01, se);
      var shield = [[0, -118], [96, -82], [96, -6], [0, 112], [-96, -6], [-96, -82]].map(function (p) { return [p[0] * ss, p[1] * ss, front]; });
      poly(P, shield, true);
      ctx.fillStyle = 'rgba(6,16,31,' + .85 * alpha + ')'; ctx.fill();
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      // щит и V — фирменный синий
      ctx.shadowColor = 'rgba(30,120,255,' + .95 * alpha + ')'; ctx.shadowBlur = 30 * scale * dpr;
      ctx.strokeStyle = 'rgba(110,185,255,' + alpha + ')'; ctx.lineWidth = 5; ctx.stroke();
      poly(P, [[-50 * ss, -46 * ss, front], [0, 58 * ss, front], [50 * ss, -46 * ss, front]]);
      ctx.shadowBlur = 40 * scale * dpr;
      ctx.strokeStyle = 'rgba(47,125,255,' + alpha + ')'; ctx.lineWidth = 10; ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(120,190,255,' + .7 * alpha + ')'; ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // вспышка и ударная волна в момент, когда печать «встала»
    if (!reduce) {
      var sh = (since - 1150) / 1100;
      if (sh > 0 && sh < 1) {
        var fl = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 2.2);
        fl.addColorStop(0, 'rgba(235,240,255,' + .55 * Math.pow(1 - sh, 3) * alpha + ')');
        fl.addColorStop(1, 'rgba(235,240,255,0)');
        ctx.fillStyle = fl; ctx.fillRect(cx - size * 2.5, cy - size * 2.5, size * 5, size * 5);
        for (var w = 0; w < 2; w++) {
          var p = clamp01(sh - w * .12), pts = [], R = Rr * (1 + ease(p) * (2.6 + w));
          for (var k = 0; k <= 120; k++) { var an = k / 120 * TAU; pts.push([Math.cos(an) * R, Math.sin(an) * R, -thick]); }
          poly(P, pts);
          ctx.strokeStyle = foil(.2 + w * .4, (1 - p) * .85 * alpha); ctx.lineWidth = 2 + 7 * (1 - p); ctx.stroke();
        }
      }
    }
    if (o.orbit) drawOrbit(t, P, Rr, alpha * ease((since - 600) / 1200), true);
    ctx.restore();
  }

  // ---------- Слои сайта ----------
  var LAYERS = [
    { name: 'Домен и TLS', kind: 'dns' },
    { name: 'Данные', kind: 'data' },
    { name: 'Сервер', kind: 'server' },
    { name: 'Интерфейс', kind: 'ui' },
  ];
  var HOLES = [[-210, 120, 0], [180, -60, 1], [-60, 40, 2], [250, 150, 3], [40, -150, 3], [-260, -120, 1]];
  var LW = 660, LD = 440, GAP = 118;

  function layerOutline(P, y, grow) {
    var hx = LW / 2 * grow, hz = LD / 2 * grow;
    poly(P, [[-hx, y, -hz], [hx, y, -hz], [hx, y, hz], [-hx, y, hz]], true);
  }

  function layerDetail(P, L, y) {
    var hx = LW / 2, hz = LD / 2;
    if (L.kind === 'ui') {
      poly(P, [[-hx + 30, y, -hz + 30], [hx - 30, y, -hz + 30], [hx - 30, y, -hz + 80], [-hx + 30, y, -hz + 80]], true); ctx.stroke();
      poly(P, [[-hx + 30, y, -hz + 120], [40, y, -hz + 120], [40, y, hz - 30], [-hx + 30, y, hz - 30]], true); ctx.stroke();
      for (var b = 0; b < 3; b++) { var z0 = -hz + 120 + b * 96; poly(P, [[90, y, z0], [hx - 30, y, z0], [hx - 30, y, z0 + 70], [90, y, z0 + 70]], true); ctx.stroke(); }
    } else if (L.kind === 'server') {
      for (var gx = 0; gx < 5; gx++) for (var gz = 0; gz < 3; gz++) {
        var x0 = -hx + 50 + gx * 116, zz = -hz + 50 + gz * 120;
        poly(P, [[x0, y, zz], [x0 + 84, y, zz], [x0 + 84, y, zz + 90], [x0, y, zz + 90]], true); ctx.stroke();
      }
    } else if (L.kind === 'data') {
      for (var c = 0; c < 3; c++) {
        var pts = [], ox = -200 + c * 200;
        for (var k = 0; k <= 40; k++) { var a = k / 40 * TAU; pts.push([ox + Math.cos(a) * 70, y, Math.sin(a) * 120]); }
        poly(P, pts); ctx.stroke();
      }
    } else {
      for (var r = 0; r < 4; r++) { var zr = -hz + 70 + r * 95; poly(P, [[-hx + 40, y, zr], [hx - 40, y, zr]]); ctx.stroke(); }
    }
  }

  function drawStack(t, since, mode, cx, cy, alpha) {
    var holesOut = [];
    var yaw = reduce ? -.55 : -.55 + Math.sin(t * .0003) * .18;
    var P = cam(yaw, -.62, cx, cy);
    var scanY = null, scanPos = 0;
    if (mode === 'scan') {
      var cyc = reduce ? .99 : ((since / 4200) % 1.35);
      scanPos = Math.min(1, cyc);
      scanY = -1.5 * GAP + scanPos * (3 * GAP + 120) - 60;
    }
    // сбой: раз в 1,7 с один слой «дёргается» с цветным расслоением
    var glitchLayer = -1;
    if (mode === 'exposed' && !reduce && (since % 1700) < 140) glitchLayer = Math.floor(since / 1700) % 4;

    for (var li = 0; li < LAYERS.length; li++) {
      var L = LAYERS[li];
      var baseY = (1.5 - li) * GAP;
      var local = since - li * 260;
      var drop = (mode === 'build' && !reduce) ? (1 - ease(local / 900)) * -800 : 0;
      var y = baseY + drop;
      var la = alpha * ((mode === 'build' && !reduce) ? ease(local / 450) : 1);
      if (la <= .01) continue;

      var status = null, flash = 0;
      if (mode === 'scan' && scanY !== null && scanY > y - 10) {
        status = L.kind === 'data' ? 'warn' : 'ok';
        flash = scanPos < 1 ? clamp01(1 - (scanY - y) / 110) : 0;
      }
      var rgb = status === 'ok' ? '24,199,132' : status === 'warn' ? '245,185,66' : (mode === 'exposed' ? '255,150,150' : '170,190,220');
      var edge = 'rgba(' + rgb + ',';

      layerOutline(P, y, 1);
      ctx.fillStyle = 'rgba(11,26,46,' + .86 * la + ')'; ctx.fill();
      if (flash > 0) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = edge + .35 * flash * la + ')'; ctx.fill(); ctx.restore();
      }
      ctx.strokeStyle = edge + .9 * la + ')'; ctx.lineWidth = 2.6 + flash * 3; ctx.stroke();

      ctx.lineWidth = 1.8; ctx.strokeStyle = edge + (.4 + flash * .5) * la + ')';
      layerDetail(P, L, y);

      if (li === glitchLayer) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        var j = rnd(14, 34);
        [[j, 'rgba(255,60,60,.8)'], [-j, 'rgba(60,220,255,.6)']].forEach(function (g) {
          var PG = cam(yaw, -.62, cx + g[0], cy + rnd(-6, 6));
          ctx.strokeStyle = g[1]; ctx.lineWidth = 2.4;
          layerOutline(PG, y, 1); ctx.stroke(); layerDetail(PG, L, y);
        });
        ctx.restore();
      }

      // посадка слоя: расходящийся контур
      if (mode === 'build' && !reduce) {
        var p = (local - 760) / 650;
        if (p > 0 && p < 1) {
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          layerOutline(P, y, 1 + ease(p) * .45);
          ctx.strokeStyle = 'rgba(124,242,230,' + (1 - p) * .9 * la + ')'; ctx.lineWidth = 2 + 4 * (1 - p); ctx.stroke();
          ctx.restore();
        }
      }

      // подпись слоя
      var lab = P(LW / 2 + 40, y, -LD / 2);
      ctx.font = '400 30px Geologica, "Segoe UI", sans-serif';
      ctx.fillStyle = (status === 'ok' ? 'rgba(24,199,132,' : status === 'warn' ? 'rgba(245,185,66,' : 'rgba(141,152,169,') + la + ')';
      ctx.fillText(L.name + (status === 'ok' ? '  ✓' : status === 'warn' ? '  !' : ''), lab[0] + 10, lab[1] + 10);

      // непроверенные дыры: пульс и волны по плоскости слоя
      if (mode === 'exposed') {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        HOLES.forEach(function (h, hi) {
          if (h[2] !== li) return;
          var q = P(h[0], y, h[1]);
          holesOut.push([q[0], q[1]]);
          var pulse = reduce ? .6 : .5 + .5 * Math.sin(t * .005 + hi);
          for (var wv = 0; wv < 2; wv++) {
            var ph = reduce ? .5 : ((t * .0007 + hi * .37 + wv * .5) % 1);
            var pts = [];
            for (var k = 0; k <= 36; k++) { var an = k / 36 * TAU; pts.push([h[0] + Math.cos(an) * ph * 150, y, h[1] + Math.sin(an) * ph * 150]); }
            poly(P, pts);
            ctx.strokeStyle = 'rgba(255,80,80,' + (1 - ph) * .7 * la + ')'; ctx.lineWidth = 2; ctx.stroke();
          }
          var rg = ctx.createRadialGradient(q[0], q[1], 0, q[0], q[1], 46);
          rg.addColorStop(0, 'rgba(255,90,90,' + (.5 + .4 * pulse) * la + ')'); rg.addColorStop(1, 'rgba(255,90,90,0)');
          ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(q[0], q[1], 46, 0, TAU); ctx.fill();
          ctx.fillStyle = 'rgba(255,200,200,' + la + ')'; ctx.beginPath(); ctx.arc(q[0], q[1], 5, 0, TAU); ctx.fill();
        });
        ctx.restore();
      }
    }

    // луч проверки: светящаяся плоскость
    if (mode === 'scan' && scanPos < 1) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      var m = 70;
      [[0, .18, 3.5], [8, .07, 1.5], [-8, .07, 1.5], [18, .03, 1], [-18, .03, 1]].forEach(function (b) {
        var yy = scanY + b[0];
        poly(P, [[-LW / 2 - m, yy, -LD / 2 - m], [LW / 2 + m, yy, -LD / 2 - m], [LW / 2 + m, yy, LD / 2 + m], [-LW / 2 - m, yy, LD / 2 + m]], true);
        ctx.fillStyle = 'rgba(47,125,255,' + b[1] * alpha + ')'; ctx.fill();
        ctx.strokeStyle = 'rgba(120,180,255,' + (b[0] === 0 ? .95 : .3) * alpha + ')'; ctx.lineWidth = b[2]; ctx.stroke();
      });
      ctx.restore();
    }
    return holesOut;
  }

  // Световые линии остаются на полях. Центральная часть отведена под текст.
  function opening(t, a) {
    var time = reduce ? 0 : t * .00042;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var side = 0; side < 2; side++) {
      ctx.save();
      if (side) { ctx.translate(3840, 0); ctx.scale(-1, 1); }
      var haze = ctx.createRadialGradient(210, 560, 0, 210, 560, 810);
      haze.addColorStop(0, 'rgba(0,98,255,.25)');
      haze.addColorStop(1, 'rgba(0,54,255,0)');
      ctx.globalAlpha = a;
      ctx.fillStyle = haze;
      ctx.fillRect(0, 0, 1080, 1080);
      var line = ctx.createLinearGradient(0, 0, 730, 0);
      line.addColorStop(0, '#007aff');
      line.addColorStop(.45, '#52caff');
      line.addColorStop(1, 'rgba(26,105,255,0)');
      ctx.strokeStyle = line;
      for (var j = 0; j < 52; j++) {
        var f = j / 51, offset = time + f * 2.5 + side;
        ctx.globalAlpha = a * (.08 + .19 * Math.pow(Math.sin(offset), 6));
        ctx.lineWidth = j % 9 ? 2 : 5;
        ctx.beginPath();
        ctx.moveTo(-20, 250 + f * 590 + 145 * Math.sin(offset));
        ctx.bezierCurveTo(260, 890 - f * 650, 385, 180 + f * 700, 740, 555 + 78 * Math.sin(offset));
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // Одна растровая копия для небольших повторяющихся печатей.
  var stamp, rays;
  function drawStamp(x, y, radius, opacity) {
    if (!stamp) {
      stamp = document.createElement('canvas');
      stamp.width = stamp.height = 768;
      var main = ctx;
      try {
        ctx = stamp.getContext('2d');
        drawSeal(0, 1e6, 384, 384, 255, 1, {});
      } finally {
        ctx = main;
      }
    }
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.drawImage(stamp, x - radius * 1.5, y - radius * 1.5, radius * 3, radius * 3);
    ctx.restore();
  }

  // Команда: семь щитов на наклонной орбите вокруг текста
  function constellation(t, a, since) {
    var cx = 1920, cy = 560, RX = 1480, RY = 360, N = 7;
    var base = reduce ? .35 : t * .00011 + .35;
    function at(th) { var d = (Math.sin(th) + 1) / 2; return { x: cx + Math.cos(th) * RX, y: cy + Math.sin(th) * RY, d: d }; }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // мягкое свечение за текстом
    var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 1100);
    g.addColorStop(0, 'rgba(30,110,255,' + .22 * a + ')'); g.addColorStop(1, 'rgba(30,110,255,0)');
    ctx.fillStyle = g; ctx.fillRect(cx - 1300, 0, 2600, 1080);
    var draw = reduce ? 1 : ease(since / 1400);
    // сама орбита: задняя половина тусклее
    for (var k = 0; k < 2; k++) {
      ctx.beginPath();
      for (var j = 0; j <= 160; j++) {
        var th = (k ? 0 : Math.PI) + j / 160 * Math.PI * draw, q = at(th);
        if (j) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y);
      }
      ctx.strokeStyle = 'rgba(80,160,255,' + (k ? .55 : .2) * a + ')'; ctx.lineWidth = k ? 3 : 2; ctx.stroke();
    }
    var pts = [];
    for (var i = 0; i < N; i++) pts.push(at(base + i / N * TAU));
    // связи: семиугольник через всю команду
    var lk = reduce ? 1 : ease((since - 700) / 900);
    for (i = 0; i < N; i++) {
      var A = pts[i], B = pts[(i + 1) % N];
      ctx.strokeStyle = 'rgba(90,170,255,' + .16 * a * lk * (A.d + B.d) + ')'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
    }
    // импульсы бегут по орбите
    if (!reduce) for (i = 0; i < 4; i++) {
      var ph = ((t * .00018 + i / 4) % 1) * TAU, q2 = at(ph), r = 10 + 16 * q2.d;
      var pg = ctx.createRadialGradient(q2.x, q2.y, 0, q2.x, q2.y, r * 4);
      pg.addColorStop(0, 'rgba(200,235,255,' + .9 * a * draw + ')'); pg.addColorStop(1, 'rgba(47,125,255,0)');
      ctx.fillStyle = pg; ctx.fillRect(q2.x - r * 4, q2.y - r * 4, r * 8, r * 8);
    }
    ctx.restore();
    // щиты: сначала дальние, потом ближние
    pts.map(function (q, n) { q.n = n; return q; }).sort(function (p1, p2) { return p1.d - p2.d; }).forEach(function (q) {
      var on = reduce ? 1 : ease((since - 250 - q.n * 150) / 500);
      if (on <= 0) return;
      var R = (62 + 70 * q.d) * (.6 + .4 * on);
      if (!reduce) {
        var fl = clamp01((since - 250 - q.n * 150) / 700);
        if (fl > 0 && fl < 1) {
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = 'rgba(120,200,255,' + (1 - fl) * .8 * a + ')'; ctx.lineWidth = 4 * (1 - fl) + 1;
          ctx.beginPath(); ctx.arc(q.x, q.y, R * (1 + fl * 1.8), 0, TAU); ctx.stroke(); ctx.restore();
        }
      }
      drawStamp(q.x, q.y, R, a * on * (.45 + .55 * q.d));
    });
  }

  // Цена: частицы сходятся к центру, на $5 — ударная волна, потом ореол
  var PRICE_P = [];
  for (var pi = 0; pi < 140; pi++) PRICE_P.push({ side: pi % 2, y: rnd(120, 960), sp: rnd(.7, 1.4), ph: Math.random(), w: rnd(1.5, 4) });
  var SLAM = 2150;
  function price(t, a, since, A) {
    opening(t, a * .8);
    var r0 = A && A.price && A.price[0];
    var cx = r0 ? r0.x + r0.w / 2 : 1920, cy = r0 ? r0.y + r0.h / 2 : 600;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    // поток к центру до удара
    if (!reduce && since < SLAM + 300) {
      var fade = since < SLAM ? ease(since / 500) : 1 - (since - SLAM) / 300;
      PRICE_P.forEach(function (p) {
        var u = ((since * .00085 * p.sp + p.ph) % 1), e = u * u;
        var sx = p.side ? 3840 : 0, x = sx + (cx - sx) * e, y = p.y + (cy - p.y) * e;
        var tail = 90 * p.sp * (.4 + u), dir = p.side ? 1 : -1;
        ctx.strokeStyle = 'rgba(' + (u > .8 ? '200,235,255,' : '60,150,255,') + .7 * a * fade * (.3 + u) + ')';
        ctx.lineWidth = p.w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dir * tail, y + (p.y - cy) * .05); ctx.stroke();
      });
      var core = ctx.createRadialGradient(cx, cy, 0, cx, cy, 260);
      core.addColorStop(0, 'rgba(120,200,255,' + .35 * a * clamp01(since / SLAM) + ')'); core.addColorStop(1, 'rgba(47,125,255,0)');
      ctx.fillStyle = core; ctx.fillRect(cx - 300, cy - 300, 600, 600);
    }
    var after = reduce ? 1e6 : since - SLAM;
    if (after > 0) {
      // вспышка и три волны
      if (after < 1400) {
        var fl = ctx.createRadialGradient(cx, cy, 0, cx, cy, 1500);
        fl.addColorStop(0, 'rgba(180,225,255,' + .6 * Math.pow(1 - after / 1400, 3) * a + ')'); fl.addColorStop(1, 'rgba(47,125,255,0)');
        ctx.fillStyle = fl; ctx.fillRect(0, 0, 3840, 1080);
        for (var w = 0; w < 3; w++) {
          var p = clamp01((after - w * 140) / 1100); if (p <= 0 || p >= 1) continue;
          var R = 200 + ease(p) * (1500 + w * 300);
          ctx.strokeStyle = 'rgba(110,190,255,' + (1 - p) * .9 * a + ')'; ctx.lineWidth = 2 + 10 * (1 - p);
          ctx.beginPath(); ctx.ellipse(cx, cy, R, R * .32, 0, 0, TAU); ctx.stroke();
        }
      }
      // ореол за ценой: два наклонных кольца с искрами; за самой надписью «$5 в месяц» не рисуется
      var hk = reduce ? 1 : ease(after / 900);
      ctx.save();
      if (A && A.tag && A.tag.length) {
        ctx.beginPath(); ctx.rect(0, 0, 3840, 1080);
        A.tag.forEach(function (g) { ctx.rect(g.x - 40, g.y - 10, g.w + 80, g.h + 20); });
        ctx.clip("evenodd");
      }
      for (var r2 = 0; r2 < 2; r2++) {
        var rx = (r2 ? 1080 : 860) * (.85 + .15 * hk), ry = (r2 ? 150 : 140) * (.85 + .15 * hk), rot = r2 ? -.015 : .012;
        ctx.strokeStyle = 'rgba(70,160,255,' + (r2 ? .22 : .35) * a * hk + ')'; ctx.lineWidth = r2 ? 2 : 3;
        ctx.beginPath(); ctx.ellipse(cx, cy + 10, rx, ry, rot, 0, TAU); ctx.stroke();
        for (var sp = 0; sp < 5; sp++) {
          var th = (reduce ? 0 : t * (r2 ? -.00025 : .00034)) + sp / 5 * TAU;
          var ex = Math.cos(th) * rx, ey = Math.sin(th) * ry, sx2 = cx + ex * Math.cos(rot) - ey * Math.sin(rot), sy2 = cy + 10 + ex * Math.sin(rot) + ey * Math.cos(rot);
          var front = Math.sin(th) > 0, sr = front ? 26 : 14;
          var sg = ctx.createRadialGradient(sx2, sy2, 0, sx2, sy2, sr);
          sg.addColorStop(0, 'rgba(210,240,255,' + (front ? .95 : .4) * a * hk + ')'); sg.addColorStop(1, 'rgba(47,125,255,0)');
          ctx.fillStyle = sg; ctx.fillRect(sx2 - sr, sy2 - sr, sr * 2, sr * 2);
        }
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // Стопка слоёв в «главной» подаче: по месту якоря data-anchor="stack", с постаментом,
  // орбитой, световым столбом и поднимающимися частицами. Без якоря — прежнее место справа.
  var HERO_PARTS = [];
  for (var hp = 0; hp < 90; hp++) HERO_PARTS.push({ a: Math.random() * TAU, r: 120 + Math.random() * 380, u: Math.random(), sp: .6 + Math.random() * .8, f: Math.random() });
  function stackAt(t, since, mode, alpha, A) {
    var r = A && A.stack && A.stack[0];
    if (!r) return drawStack(t, since, mode, 3330, 560, alpha);
    var cx = r.x + r.w / 2, cy = r.y + r.h / 2, sc = r.w / 1100;
    var bad = mode === 'exposed', rgb = bad ? '255,95,95' : '124,200,255';
    var ap = reduce ? 1 : ease(since / 900), al = alpha * ap;
    var P = cam(reduce ? .3 : t * .00022, -.5, 0, 0);
    ctx.save();
    ctx.translate(cx, cy); ctx.scale(sc, sc);

    // постамент: мягкое свечение и светящийся эллипс под стопкой
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    var g = ctx.createRadialGradient(0, 250, 0, 0, 250, 620);
    g.addColorStop(0, 'rgba(' + rgb + ',' + .32 * al + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = g; ctx.save(); ctx.translate(0, 250); ctx.scale(1, .26); ctx.beginPath(); ctx.arc(0, 0, 620, 0, TAU); ctx.restore(); ctx.fill();
    // световой столб сквозь стопку
    var col = ctx.createLinearGradient(0, 260, 0, -460);
    col.addColorStop(0, 'rgba(' + rgb + ',' + .28 * al + ')'); col.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = col; ctx.fillRect(-90, -460, 180, 720);
    ctx.restore();

    // орбита: дальняя половина до стопки, ближняя — после
    function ring(front) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      var R = 450, y = 175, prev = null;
      for (var k = 0; k <= 120; k++) {
        var an = k / 120 * TAU, q = P(Math.cos(an) * R, y, Math.sin(an) * R);
        if (prev && ((q[2] < 0) === front)) {
          ctx.strokeStyle = foil(k / 120, (front ? .75 : .3) * al); ctx.lineWidth = front ? 3 : 2;
          ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
        }
        prev = q;
      }
      for (var b = 0; b < 3; b++) {
        var ba = (reduce ? 0 : t * .0009) + b * TAU / 3, bq = P(Math.cos(ba) * R, y, Math.sin(ba) * R);
        if ((bq[2] < 0) !== front) continue;
        var bg = ctx.createRadialGradient(bq[0], bq[1], 0, bq[0], bq[1], 34);
        bg.addColorStop(0, 'rgba(230,245,255,' + .95 * al + ')'); bg.addColorStop(1, 'rgba(' + rgb + ',0)');
        ctx.fillStyle = bg; ctx.fillRect(bq[0] - 34, bq[1] - 34, 68, 68);
      }
      ctx.restore();
    }
    ring(false);
    var holes = drawStack(t, since, mode, 0, 0, alpha);
    ring(true);

    // частицы поднимаются сквозь стопку
    if (!reduce) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      HERO_PARTS.forEach(function (p) {
        var u = (t * .00012 * p.sp + p.u) % 1, y = 240 - u * 720;
        var q = P(Math.cos(p.a) * p.r, y, Math.sin(p.a) * p.r), s = 2 + 2 * (1 - u);
        ctx.fillStyle = bad ? 'rgba(255,140,140,' + Math.sin(u * Math.PI) * .8 * al + ')' : foil(p.f, Math.sin(u * Math.PI) * .85 * al);
        ctx.fillRect(q[0] - s / 2, q[1] - s / 2, s, s);
      });
      ctx.restore();
    }
    ctx.restore();
    return (holes || []).map(function (h) { return [cx + h[0] * sc, cy + h[1] * sc]; });
  }

  var LAYOUT = {
    intro: function (t, a, s) { drawSeal(t, s, 1920, 330, 250, a, { rays: true, orbit: true }); },
    build: function (t, a, s, A) { stackAt(t, s, 'build', a, A); },
    exposed: function (t, a, s, A) { stackAt(t, s, 'exposed', a, A); },
    scan: function (t, a, s) { drawStack(t, s, 'scan', 3000, 560, a); },
    // текст по центру — печати по краям, симметрично
    seal: function (t, a, s) { drawSeal(t, s, 420, 540, 230, a, { orbit: true }); drawSeal(t, s, 3420, 540, 230, a, { rays: true, orbit: true }); },
    'seal-final': function (t, a, s) { drawSeal(t, s, 380, 540, 190, a, { orbit: true }); drawSeal(t, s, 3460, 540, 190, a, { rays: true, orbit: true }); },
    'seal-small': function (t, a, s) { drawSeal(t, s, 3450, 560, 190, a, { orbit: true }); },
    opening: opening,
    constellation: constellation,
    price: price,
    none: function () {},
  };

  // сбой всего изображения на слайде с дырами: полосы кадра сдвигаются
  function glitchFrame(t, since) {
    if (reduce || (since % 1700) > 140 || since < 600) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    var cw = canvas.width, ch = canvas.height;
    for (var i = 0; i < 4; i++) {
      var y = Math.floor(Math.random() * ch * .9), h = Math.floor(rnd(.01, .06) * ch), dx = Math.floor(rnd(-40, 40) * scale * dpr);
      ctx.drawImage(canvas, 0, y, cw, h, dx, y, cw, h);
    }
    ctx.restore();
  }

  function frame(t) {
    var dt = Math.min(50, t - last); last = t;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);

    var target = MOODS[scene] || MOODS.none, mk = Math.min(1, dt * .004);
    for (var i = 0; i < 3; i++) mood[i] += (target[i] - mood[i]) * mk;

    drawAmbient(t);
    drawGrid(t, dt);
    drawStars(t, dt);

    var k = Math.min(1, (t - switchAt) / FADE);
    if (k < 1 && prevScene !== scene && LAYOUT[prevScene]) LAYOUT[prevScene](t, 1 - k, 1e6, anchorsBy[prevScene] || {});
    if (LAYOUT[scene]) LAYOUT[scene](t, k, t - sceneStart, anchorsBy[scene] || {});
    if (scene === 'exposed' || (scene === 'leak' && t - sceneStart > 1500)) glitchFrame(t, t - sceneStart);
    requestAnimationFrame(frame);
  }

  window.Scene3D = {
    resize: resize, setScene: setScene, pulse: pulse,
    register: function (name, fn) { LAYOUT[name] = fn; },
    kit: { ctx: ctx, cam: cam, poly: poly, foil: foil, foilRGB: foilRGB, ease: ease, easeBack: easeBack, clamp01: clamp01, rnd: rnd,
      drawSeal: drawSeal, drawStack: drawStack, reduce: reduce, px: function () { return scale * dpr; } },
  };
  requestAnimationFrame(frame);
})();
