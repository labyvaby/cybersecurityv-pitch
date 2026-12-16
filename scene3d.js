// Движок 3D-сцен без библиотек: своя перспективная проекция, работает офлайн. Рисует через gfx.js (WebGL).
// Фон на всех слайдах: звёздное поле из «частиц данных» и сетка-пол, уходящая к горизонту.
// При смене слайда — прыжок: звёзды вытягиваются в линии, сетка проносится под камерой.
// Здесь же сцена заставки intro: большая печать в центре, лучи, орбита частиц. Остальные — в scenes2/4/5.js.
// Для проверки в адресе: ?canvas2d — старая отрисовка без WebGL, ?full — не снижать качество.
(function () {
  'use strict';
  var W = 3840, H = 1080, F = 1700;
  var canvas = document.getElementById('scene');
  // Рисует WebGL (gfx.js) на своём холсте под #scene; #scene остаётся для подписей. Без WebGL всё рисует #scene.
  var glc = document.createElement('canvas'), gx = null;
  glc.setAttribute('aria-hidden', 'true'); glc.className = 'scene-gl';
  canvas.parentNode.insertBefore(glc, canvas);
  if (window.Gfx && !/[?&]canvas2d/.test(location.search)) gx = window.Gfx(glc, canvas);
  if (gx) canvas.style.display = 'none'; else glc.remove();
  var ctx = gx || canvas.getContext('2d');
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

  // Если кадры не успевают, картинка 3D рисуется мельче и растягивается; текст слайдов это не трогает
  var LEVELS = [1, .82, .68, .55], level = 0, fixed = /[?&]full/.test(location.search), acc = 0, cnt = 0, bad = 0, was = 0;
  function resize(s) {
    scale = s; dpr = window.devicePixelRatio || 1;
    var k = Math.min(1, s * dpr); // больше 3840 точек в ширину не нужно
    dpr = k / s;
    canvas.width = Math.max(1, Math.round(W * k)); canvas.height = Math.max(1, Math.round(H * k));
    if (gx) gx.size(k * LEVELS[level]);
  }
  function watch(ms, t) {
    if (!gx || fixed || ms > 200 || t - sceneStart < 1500 || document.hidden) { acc = cnt = 0; return; }
    acc += ms; if (++cnt < 30) return;
    var avg = acc / cnt; acc = cnt = 0;
    if (was) { if (avg > was * .93) { level--; fixed = true; resize(scale); was = 0; return; } was = 0; } // мельче не помогло: дело не в размере, возвращаем
    if (avg < 21) { bad = 0; return; }
    if (++bad < 2 || level === LEVELS.length - 1) return;
    bad = 0; was = avg; level++; resize(scale);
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
    none: [140, 175, 235], refuse: [255, 80, 80], abyss: [235, 110, 130], chain: [235, 110, 130], watchers: [255, 85, 85], belt: [70, 130, 255], planet: [70, 130, 255], solution: [90, 140, 255], stations: [70, 140, 255], towers: [110, 140, 255], guilloche: [165, 160, 255], crew7: [60, 140, 255], horizon: [80, 140, 255], invest: [200, 180, 150], finale: [90, 140, 255], crowd: [70, 130, 255], swarm: [60, 120, 255], build: [140, 175, 235], leak: [255, 80, 80], scan: [150, 100, 200], coins1: [235, 180, 110], coins2: [235, 180, 110], coins3: [60, 140, 255], intro: [165, 160, 255],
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
    if (scene === 'leak') a = .13 + .07 * Math.sin(t * .0045);
    var g = ctx.createRadialGradient(2700, 540, 0, 2700, 540, 1700);
    g.addColorStop(0, moodCss(a)); g.addColorStop(1, moodCss(0));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if ((scene === 'leak') && !reduce) {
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

  // остальные сцены регистрируют scenes2.js, scenes4.js и scenes5.js
  var LAYOUT = {
    intro: function (t, a, s) { drawSeal(t, s, 1920, 330, 250, a, { rays: true, orbit: true }); },
    none: function () {},
  };

  // сбой всего изображения на слайде с дырами: полосы кадра сдвигаются
  function glitchFrame(t, since) {
    if (reduce || (since % 1700) > 140 || since < 600) return;
    var target = gx ? glc : canvas, cw = target.width, ch = target.height, list = [];
    for (var i = 0; i < 4; i++) list.push([Math.floor(Math.random() * ch * .9), Math.max(1, Math.floor(rnd(.01, .06) * ch)), Math.floor(rnd(-40, 40) * cw / W)]);
    if (gx) { gx.glitch(list); return; }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    list.forEach(function (q) { ctx.drawImage(canvas, 0, q[0], cw, q[1], q[2], q[0], cw, q[1]); });
    ctx.restore();
  }

  // Разогрев: пока на экране заставка, каждая сцена один раз рисуется невидимой — браузер готовит её код и шейдеры,
  // и при первом показе слайда нет заминки. list — [[имя, якоря], …]
  var cold = [], nextWarm = 0;
  function warm(list) { if (gx) { cold = list; nextWarm = performance.now() + 2600; } }
  function warmOne(t) {
    if (!cold.length || t < nextWarm || scene !== 'intro') return;
    var q = cold.shift(); nextWarm = t + 90;
    if (!LAYOUT[q[0]]) return;
    ctx.save();
    try { LAYOUT[q[0]](t, 0, 6000, q[1] || {}); } catch (err) { console.warn('Разогрев', q[0], err.message); }
    ctx.restore();
  }

  function frame(t) {
    var ms = t - last, dt = Math.min(50, ms); last = t;
    if (gx) gx.begin();
    else { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0); }

    var target = MOODS[scene] || MOODS.none, mk = Math.min(1, dt * .004);
    for (var i = 0; i < 3; i++) mood[i] += (target[i] - mood[i]) * mk;

    drawAmbient(t);
    drawGrid(t, dt);
    drawStars(t, dt);

    var k = Math.min(1, (t - switchAt) / FADE);
    if (k < 1 && prevScene !== scene && LAYOUT[prevScene]) LAYOUT[prevScene](t, 1 - k, 1e6, anchorsBy[prevScene] || {});
    if (LAYOUT[scene]) LAYOUT[scene](t, k, t - sceneStart, anchorsBy[scene] || {});
    if (scene === 'leak' && t - sceneStart > 1500) glitchFrame(t, t - sceneStart);
    warmOne(t);
    if (gx) gx.end();
    watch(ms, t);
    requestAnimationFrame(frame);
  }

  window.Scene3D = {
    resize: resize, setScene: setScene, pulse: pulse, warm: warm,
    register: function (name, fn) { LAYOUT[name] = fn; },
    kit: { ctx: ctx, cam: cam, poly: poly, foil: foil, foilRGB: foilRGB, ease: ease, easeBack: easeBack, clamp01: clamp01, rnd: rnd,
      gx: gx, reduce: reduce, px: function () { return scale * dpr; } },
  };
  requestAnimationFrame(frame);
})();
