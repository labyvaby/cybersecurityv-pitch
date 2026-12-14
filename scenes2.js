// 3D-сцены для текстовых слайдов. Каждая привязана к элементам слайда через data-anchor,
// поэтому объекты стоят точно рядом с текстом, а не «где-то на фоне».
//   stats   — кольца-шкалы из 100 сегментов вокруг 84% и 45%, заполняются синхронно со счётчиком;
//   gap     — мост между «один вечер» и «недели и тысячи долларов»: края крошатся и падают, в разрыве — дуга;
//   steps   — 3D-иконки шагов: радар, глобус домена с галочкой, печать; по линии бежит импульс;
//   who     — голограммы клиентов: магазин, ноутбук студии, ракета стартапа;
//   compare — столб света над колонкой CyberSecurityV, частицы поднимаются, строку пробегает луч;
//   money   — поток пользователей сужается воронкой через ворота и превращается в золото;
//   team    — узлы команды связаны импульсом, на месте найма — поиск;
//   ask     — энергетическое ядро за суммой, лучи к трём задачам и к цели.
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
  function lines(P, segs) {
    ctx.beginPath();
    for (var i = 0; i < segs.length; i++) {
      var a = P(segs[i][0][0], segs[i][0][1], segs[i][0][2]), b = P(segs[i][1][0], segs[i][1][1], segs[i][1][2]);
      ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
    }
    ctx.stroke();
  }
  function circleXZ(r, y, n) { var p = []; for (var i = 0; i <= n; i++) { var a = i / n * TAU; p.push([Math.cos(a) * r, y, Math.sin(a) * r]); } return p; }
  function boxSegs(x0, x1, y0, y1, z0, z1) {
    var v = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
    return [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].map(function (e) { return [v[e[0]], v[e[1]]]; });
  }
  function rectSegs(x0, y0, x1, y1, z) { return [[[x0, y0, z], [x1, y0, z]], [[x1, y0, z], [x1, y1, z]], [[x1, y1, z], [x0, y1, z]], [[x0, y1, z], [x0, y0, z]]]; }
  function bez(p0, p1, p2, u) { var v = 1 - u; return [v * v * p0[0] + 2 * v * u * p1[0] + u * u * p2[0], v * v * p0[1] + 2 * v * u * p1[1] + u * u * p2[1]]; }
  function expo(since, delay, dur) { var p = reduce ? 1 : clamp01((since - delay) / dur); return p === 1 ? 1 : 1 - Math.pow(2, -10 * p); }

  var lastT = performance.now();
  function dtOf(t) { var d = Math.min(50, Math.max(0, t - lastT)); lastT = t; return d; }

  // ---------- 84% и 45%: кольца-шкалы ----------
  S.register('stats', function (t, a, since, A) {
    var nums = A.num || [];
    var e = expo(since, 350, 1500);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    nums.forEach(function (r, i) {
      var warn = i === 1, rgb = warn ? '255,80,80' : '140,185,255';
      var cx = r.x + r.w / 2, cy = r.y + r.h / 2 + 8;
      var R = Math.max(400, r.w * .78), RW = 38;
      var rot = reduce ? 0 : t * .00011 * (warn ? -1 : 1);
      var P = cam(rot, .5 + (reduce ? 0 : Math.sin(t * .0006 + i) * .06), cx, cy);
      glow(cx, cy, R * 1.25, rgb, (warn ? .13 : .08) * a);
      var lit = (r.v || 0) * e;
      for (var k = 0; k < 100; k++) {
        var a0 = k / 100 * TAU - Math.PI / 2, a1 = a0 + TAU / 100 * .74, am = (a0 + a1) / 2;
        var on = k < lit, head = on && k >= Math.floor(lit) - 1 && e < 1;
        var q = P(Math.cos(am) * R, 0, Math.sin(am) * R);
        var depth = clamp01(.8 - q[2] / (R * 2.2));
        poly(P, [[Math.cos(a0) * R, 0, Math.sin(a0) * R], [Math.cos(a1) * R, 0, Math.sin(a1) * R],
          [Math.cos(a1) * (R + RW), 0, Math.sin(a1) * (R + RW)], [Math.cos(a0) * (R + RW), 0, Math.sin(a0) * (R + RW)]], true);
        ctx.fillStyle = on ? 'rgba(' + (head ? '255,255,255' : rgb) + ',' + (head ? .95 : .55) * depth * a + ')' : 'rgba(141,152,169,' + .07 * a + ')';
        ctx.fill();
        if (k % 10 === 0) {
          var t0 = P(Math.cos(a0) * (R + RW + 12), 0, Math.sin(a0) * (R + RW + 12)), t1 = P(Math.cos(a0) * (R + RW + 34), 0, Math.sin(a0) * (R + RW + 34));
          ctx.strokeStyle = 'rgba(' + rgb + ',' + .35 * a + ')'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(t0[0], t0[1]); ctx.lineTo(t1[0], t1[1]); ctx.stroke();
        }
      }
      // внутренняя тонкая окружность
      poly(P, circleXZ(R - 16, 0, 120)); ctx.strokeStyle = 'rgba(' + rgb + ',' + .25 * a + ')'; ctx.lineWidth = 1.5; ctx.stroke();
      // искра на конце шкалы
      var ah = Math.floor(lit) / 100 * TAU - Math.PI / 2;
      var hq = P(Math.cos(ah) * (R + RW / 2), 0, Math.sin(ah) * (R + RW / 2));
      glow(hq[0], hq[1], e < 1 ? 90 : 50 + 15 * Math.sin(t * .006), warn ? '255,120,120' : '200,220,255', .7 * a);
    });
    ctx.restore();
  });

  // ---------- Разрыв: рушащийся мост ----------
  var DEBRIS = [];
  for (var di = 0; di < 46; di++) DEBRIS.push({ x: rnd(-110, 110), z: rnd(-100, 100), ph: Math.random(), s: rnd(4, 11), sp: rnd(.5, 1.2) });
  function slab(P, x0, x1, fill, stroke, a) {
    var y0 = -18, y1 = 18, z0 = -110, z1 = 110;
    poly(P, [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], true);
    ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke();
    poly(P, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], true);
    ctx.fill(); ctx.stroke();
  }
  S.register('gap', function (t, a, since, A) {
    var m = (A.mid || [])[0];
    if (!m) return;
    var cx = m.x + m.w / 2, cy = m.y + m.h / 2 + 30;
    var yaw = reduce ? -.3 : -.3 + Math.sin(t * .0004) * .1;
    var P = cam(yaw, -.42, cx, cy);
    var ap = reduce ? 1 : ease(since / 900);
    // красное зарево из пропасти
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    var vq = P(0, 260, 0);
    glow(vq[0], vq[1], 520, '255,60,60', .28 * a * ap);
    glow(cx, cy, 260, '255,90,90', (.12 + .06 * Math.sin(t * .005)) * a * ap);
    ctx.restore();

    var SL = 62, G = 8, IN = 70;
    [-1, 1].forEach(function (side) {
      var bad = side > 0;
      for (var j = 0; j < 9; j++) {
        var xin = IN + j * (SL + G), xout = xin + SL;
        var x0 = side < 0 ? -xout : xin, x1 = side < 0 ? -xin : xout;
        // появление: плиты выезжают от краёв к центру
        var aj = a * (reduce ? 1 : ease((since - (8 - j) * 70) / 500));
        if (aj <= .01) continue;
        var fill = bad ? 'rgba(40,12,22,' + .92 * aj + ')' : 'rgba(11,26,46,' + .92 * aj + ')';
        var stroke = bad ? 'rgba(255,110,110,' + .85 * aj + ')' : 'rgba(160,195,240,' + .85 * aj + ')';
        if (j < 2 && !reduce) {
          // крайние плиты дрожат, отрываются и падают в разрыв
          var f = ((t * .00030 + j * .5 + (bad ? .23 : 0)) % 1);
          if (f > .55) {
            var ff = (f - .55) / .45, dy = ff * ff * 900, rotA = ff * 1.8 * side;
            var cxs = (x0 + x1) / 2, ca = Math.cos(rotA), sa = Math.sin(rotA);
            var PF = function (x, y, z) { var lx = x - cxs, ly = y; return P(cxs + lx * ca - ly * sa, lx * sa + ly * ca + dy, z); };
            var fa = aj * (1 - ff);
            slab(PF, x0, x1, bad ? 'rgba(40,12,22,' + .92 * fa + ')' : 'rgba(11,26,46,' + .92 * fa + ')',
              bad ? 'rgba(255,110,110,' + .85 * fa + ')' : 'rgba(160,195,240,' + .85 * fa + ')', fa);
            continue;
          }
          var shake = f > .38 ? Math.sin(t * .09 + j) * 3 : 0;
          var PS = function (x, y, z) { return P(x + shake, y, z); };
          slab(PS, x0, x1, fill, stroke, aj);
          continue;
        }
        slab(P, x0, x1, fill, stroke, aj);
      }
    });

    // энергетическая дуга через разрыв
    if (!reduce) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (var arc = 0; arc < 2; arc++) {
        ctx.beginPath();
        for (var k = 0; k <= 12; k++) {
          var x = -IN + k / 12 * IN * 2, jit = (k === 0 || k === 12) ? 0 : rnd(-30, 30);
          var q = P(x, -10 + jit, rnd(-14, 14));
          if (k) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]);
        }
        ctx.strokeStyle = arc ? 'rgba(255,255,255,' + rnd(.3, .8) * a * ap + ')' : 'rgba(255,80,80,' + rnd(.5, 1) * a * ap + ')';
        ctx.lineWidth = arc ? 1.5 : 4; ctx.stroke();
      }
      // обломки падают в пропасть
      DEBRIS.forEach(function (d) {
        var u = ((t * .00035 * d.sp + d.ph) % 1);
        var q = P(d.x, u * u * 700 + 10, d.z);
        ctx.fillStyle = 'rgba(255,' + (90 + (d.s * 8 | 0)) + ',90,' + (1 - u) * .8 * a * ap + ')';
        ctx.fillRect(q[0] - d.s / 2, q[1] - d.s / 2, d.s * q[3], d.s * q[3]);
      });
      ctx.restore();
    }
  });

  // ---------- Шаги: иконки ----------
  var BLIPS = [[.9, .55], [2.6, .8], [4.4, .35], [5.5, .7]];
  function radar(t, cx, cy, R, a) {
    var P = cam(0, -.95, cx, cy);
    ctx.lineWidth = 2;
    [.35, .7, 1].forEach(function (k) { poly(P, circleXZ(R * k, 0, 72)); ctx.strokeStyle = 'rgba(47,125,255,' + .6 * a + ')'; ctx.stroke(); });
    lines(P, [[[-R, 0, 0], [R, 0, 0]], [[0, 0, -R], [0, 0, R]]]);
    var sw = reduce ? 1 : t * .0028;
    for (var k = 0; k < 22; k++) {
      var an = sw - k * .045, q = P(Math.cos(an) * R, 0, Math.sin(an) * R), o = P(0, 0, 0);
      ctx.strokeStyle = 'rgba(80,170,255,' + .55 * (1 - k / 22) * a + ')'; ctx.lineWidth = k ? 3 : 4;
      ctx.beginPath(); ctx.moveTo(o[0], o[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
    }
    BLIPS.forEach(function (b) {
      var d = (((sw - b[0]) % TAU) + TAU) % TAU, br = Math.exp(-d * 1.6);
      var q = P(Math.cos(b[0]) * R * b[1], 0, Math.sin(b[0]) * R * b[1]);
      glow(q[0], q[1], 26, '24,199,132', (.25 + .75 * br) * a);
    });
  }
  function globe(t, since, cx, cy, R, a) {
    var P = cam(reduce ? .4 : t * .0007, -.35, cx, cy);
    ctx.lineWidth = 1.8;
    for (var lat = -60; lat <= 60; lat += 30) {
      var la = lat * Math.PI / 180;
      poly(P, circleXZ(Math.cos(la) * R, -Math.sin(la) * R, 60));
      ctx.strokeStyle = foil(.3 + lat / 300, .5 * a); ctx.stroke();
    }
    for (var lo = 0; lo < 8; lo++) {
      var ln = lo / 8 * Math.PI, pts = [];
      for (var k = 0; k <= 40; k++) { var th = k / 40 * TAU; pts.push([Math.cos(th) * Math.cos(ln) * R, Math.sin(th) * R, Math.cos(th) * Math.sin(ln) * R]); }
      poly(P, pts); ctx.strokeStyle = foil(.55, .4 * a); ctx.stroke();
    }
    // спутник на орбите
    var sa = reduce ? 1 : t * .002, P2 = cam(0, -.5, cx, cy), sq = P2(Math.cos(sa) * R * 1.35, 0, Math.sin(sa) * R * 1.35);
    poly(P2, circleXZ(R * 1.35, 0, 80)); ctx.strokeStyle = 'rgba(157,168,255,' + .25 * a + ')'; ctx.stroke();
    glow(sq[0], sq[1], 22, '124,242,230', .9 * a);
    // галочка «домен подтверждён»
    var ck = reduce ? 1 : ease((since - 1700) / 500);
    if (ck > 0) {
      glow(cx, cy, R * .9, '24,199,132', .25 * ck * a);
      ctx.strokeStyle = 'rgba(24,199,132,' + ck * a + ')'; ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx - R * .38, cy + 2); ctx.lineTo(cx - R * .08, cy + R * .32); ctx.lineTo(cx + R * .45, cy - R * .34); ctx.stroke();
      ctx.lineCap = 'butt';
    }
  }
  S.register('steps', function (t, a, since, A) {
    var ns = A.stepn || [], st = A.step || [];
    ns.forEach(function (r, i) {
      var ap = reduce ? 1 : ease((since - 500 - i * 500) / 700);
      if (ap <= .01) return;
      var cx = r.x + r.w + 160, cy = r.y + r.h / 2 - 8, R = 72 * (.6 + .4 * ap);
      if (i === 2) { K.drawSeal(t, 1e6, cx, cy, 86 * (.6 + .4 * ap), a * ap, {}); return; }
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      glow(cx, cy, R * 2, '47,125,255', .12 * a * ap);
      if (i === 0) radar(t, cx, cy, R, a * ap); else globe(t, since, cx, cy, R, a * ap);
      ctx.restore();
    });
    // импульс по линии шагов
    if (st.length && !reduce && since > 1800) {
      var x0 = st[0].x, x1 = st[st.length - 1].x + st[st.length - 1].w, y = st[0].y + 1;
      var u = ((since - 1800) * .00032) % 1.25;
      if (u <= 1) {
        var x = x0 + (x1 - x0) * u;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        var g = ctx.createLinearGradient(x - 600, 0, x, 0);
        g.addColorStop(0, 'rgba(124,242,230,0)'); g.addColorStop(1, 'rgba(180,240,255,' + .9 * a + ')');
        ctx.fillStyle = g; ctx.fillRect(Math.max(x0, x - 600), y - 3, Math.min(600, x - x0), 6);
        glow(x, y, 70, '180,240,255', .9 * a);
        ctx.restore();
      }
    }
  });

  // ---------- Клиенты: голограммы ----------
  function holoPad(P, R, a, rgb) {
    ctx.lineWidth = 2;
    poly(P, circleXZ(R, 40, 80)); ctx.strokeStyle = 'rgba(' + rgb + ',' + .6 * a + ')'; ctx.stroke();
    poly(P, circleXZ(R * .7, 40, 80)); ctx.strokeStyle = 'rgba(' + rgb + ',' + .3 * a + ')'; ctx.stroke();
    // конус проекции
    for (var k = 0; k < 16; k++) {
      var an = k / 16 * TAU, b = P(Math.cos(an) * R, 40, Math.sin(an) * R), tp = P(Math.cos(an) * R * .55, -260, Math.sin(an) * R * .55);
      var g = ctx.createLinearGradient(b[0], b[1], tp[0], tp[1]);
      g.addColorStop(0, 'rgba(' + rgb + ',' + .18 * a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
      ctx.strokeStyle = g; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(tp[0], tp[1]); ctx.stroke();
    }
  }
  function shop(P, col) {
    ctx.strokeStyle = col; ctx.lineWidth = 2.4;
    lines(P, boxSegs(-120, 120, -150, 30, -90, 90));
    lines(P, [[[-130, -150, -100], [0, -215, -100]], [[0, -215, -100], [130, -150, -100]], [[-130, -150, 100], [0, -215, 100]], [[0, -215, 100], [130, -150, 100]], [[0, -215, -100], [0, -215, 100]]]);
    lines(P, rectSegs(-28, -50, 28, 30, -91));
    lines(P, rectSegs(-100, -110, -50, -60, -91)); lines(P, rectSegs(50, -110, 100, -60, -91));
    var aw = [];
    for (var k = 0; k < 8; k++) { var x = -120 + k * 30; aw.push([[x, -128, -110], [x + 15, -140, -116]], [[x + 15, -140, -116], [x + 30, -128, -110]]); }
    lines(P, aw);
  }
  function laptop(P, col, t) {
    ctx.strokeStyle = col; ctx.lineWidth = 2.4;
    lines(P, boxSegs(-150, 150, 18, 30, -95, 95));
    var kb = [];
    for (var r = 0; r < 4; r++) kb.push([[-120, 18, -70 + r * 28], [120, 18, -70 + r * 28]]);
    lines(P, kb);
    var tilt = .26, h = 200, zb = 95;
    var sp = function (x, y) { return [x, 18 - y * Math.cos(tilt), zb + y * Math.sin(tilt)]; };
    var c = [sp(-150, 0), sp(150, 0), sp(150, h), sp(-150, h)];
    lines(P, [[c[0], c[1]], [c[1], c[2]], [c[2], c[3]], [c[3], c[0]]]);
    for (var i = 0; i < 6; i++) {
      var len = [180, 120, 210, 90, 160, 140][i], ind = [0, 30, 30, 60, 30, 0][i], y = h - 30 - i * 27;
      var reveal = reduce ? 1 : clamp01(((t * .0006) % 1.6) * 6 - i);
      if (reveal <= 0) continue;
      ctx.strokeStyle = foil(i * .15, .85); ctx.lineWidth = 4;
      lines(P, [[sp(-125 + ind, y), sp(-125 + ind + len * reveal, y)]]);
    }
  }
  function rocket(P, col, t, a) {
    ctx.strokeStyle = col; ctx.lineWidth = 2.4;
    [-30, -120, -210].forEach(function (y) { poly(P, circleXZ(42, y, 36)); ctx.stroke(); });
    var v = [];
    for (var k = 0; k < 8; k++) {
      var an = k / 8 * TAU, x = Math.cos(an) * 42, z = Math.sin(an) * 42;
      v.push([[x, -30, z], [x, -210, z]], [[x, -210, z], [0, -300, 0]]);
    }
    lines(P, v);
    var f = [];
    for (k = 0; k < 3; k++) {
      var b = k / 3 * TAU + .5, cx = Math.cos(b), cz = Math.sin(b);
      f.push([[cx * 42, -100, cz * 42], [cx * 90, 10, cz * 90]], [[cx * 90, 10, cz * 90], [cx * 42, -30, cz * 42]]);
    }
    lines(P, f);
    poly(P, circleXZ(14, -165, 24)); ctx.stroke();
    // пламя
    if (!reduce) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      var o = P(0, -24, 0), fl = P(0, 70 + Math.random() * 60, 0);
      var g = ctx.createLinearGradient(o[0], o[1], fl[0], fl[1]);
      g.addColorStop(0, 'rgba(255,230,160,' + .9 * a + ')'); g.addColorStop(.5, 'rgba(255,140,60,' + .6 * a + ')'); g.addColorStop(1, 'rgba(255,80,40,0)');
      ctx.strokeStyle = g; ctx.lineWidth = 34; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(o[0], o[1]); ctx.lineTo(fl[0] + rnd(-6, 6), fl[1]); ctx.stroke();
      ctx.lineCap = 'butt';
      glow(o[0], o[1] + 30, 90, '255,150,70', .35 * a);
      ctx.restore();
    }
  }
  S.register('who', function (t, a, since, A) {
    (A.who || []).forEach(function (r, i) {
      var ap = reduce ? 1 : ease((since - 350 - i * 170) / 900);
      if (ap <= .01) return;
      var cx = r.x + 200, cy = r.y - 150 + (1 - ap) * 80 + (i === 2 && !reduce ? Math.sin(t * .002) * 10 : 0);
      var yaw = reduce ? .6 : t * .00045 + i * 1.4;
      var P = cam(yaw, -.28, cx, cy);
      var al = a * ap, rgb = i === 0 ? '140,185,255' : i === 1 ? '157,168,255' : '124,242,230';
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      glow(cx, cy - 40, 260, rgb, .10 * al);
      holoPad(cam(yaw, -.28, cx, cy + (i === 2 && !reduce ? -Math.sin(t * .002) * 10 : 0)), 170, al, rgb);
      var col = 'rgba(' + rgb + ',' + .9 * al + ')';
      if (i === 0) shop(P, col); else if (i === 1) laptop(P, col, t); else rocket(P, col, t, al);
      // голографическая развёртка: горизонтальная полоса бежит снизу вверх
      if (!reduce) {
        var u = (t * .0005 + i * .3) % 1, yy = cy + 40 - u * 340;
        var g = ctx.createLinearGradient(cx - 220, 0, cx + 220, 0);
        g.addColorStop(0, 'rgba(' + rgb + ',0)'); g.addColorStop(.5, 'rgba(' + rgb + ',' + .35 * al * (1 - u) + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
        ctx.fillStyle = g; ctx.fillRect(cx - 220, yy - 2, 440, 4);
      }
      ctx.restore();
    });
  });

  // ---------- Сравнение: столб света над нашей колонкой ----------
  var RISE = [];
  for (var ri = 0; ri < 90; ri++) RISE.push({ u: Math.random(), v: Math.random(), sp: rnd(.6, 1.6), s: rnd(2, 5) });
  S.register('compare', function (t, a, since, A) {
    var cells = A.us || [];
    if (!cells.length) return;
    var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    cells.forEach(function (r) { x0 = Math.min(x0, r.x); x1 = Math.max(x1, r.x + r.w); y0 = Math.min(y0, r.y); y1 = Math.max(y1, r.y + r.h); });
    var ap = reduce ? 1 : ease((since - 250) / 900), al = a * ap;
    var top = y0 - 170, bot = y1 + 120;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    var g = ctx.createLinearGradient(0, top, 0, bot);
    g.addColorStop(0, 'rgba(47,125,255,0)'); g.addColorStop(.25, 'rgba(47,125,255,' + .16 * al + ')');
    g.addColorStop(.85, 'rgba(47,125,255,' + .10 * al + ')'); g.addColorStop(1, 'rgba(47,125,255,0)');
    ctx.fillStyle = g; ctx.fillRect(x0, top, x1 - x0, bot - top);
    // края столба
    var eg = ctx.createLinearGradient(0, top, 0, bot);
    eg.addColorStop(0, 'rgba(120,180,255,0)'); eg.addColorStop(.3, 'rgba(120,180,255,' + .8 * al + ')'); eg.addColorStop(1, 'rgba(120,180,255,0)');
    ctx.fillStyle = eg; ctx.fillRect(x0 - 2, top, 3, bot - top); ctx.fillRect(x1 - 1, top, 3, bot - top);
    // частицы поднимаются
    RISE.forEach(function (p) {
      var v = reduce ? p.v : ((p.v + t * .00009 * p.sp) % 1);
      var y = bot - v * (bot - top), x = x0 + 10 + p.u * (x1 - x0 - 20);
      var fade = Math.sin(v * Math.PI);
      ctx.fillStyle = foil(p.u, .8 * fade * al);
      ctx.fillRect(x, y, p.s * .6, p.s * 2.4);
    });
    // луч пробегает строки сверху вниз
    if (!reduce) {
      var u = (since * .00035) % 1.4;
      if (u < 1) {
        var yy = y0 + u * (y1 - y0);
        var lg = ctx.createLinearGradient(0, yy - 60, 0, yy + 6);
        lg.addColorStop(0, 'rgba(124,242,230,0)'); lg.addColorStop(1, 'rgba(180,240,255,' + .35 * al + ')');
        ctx.fillStyle = lg; ctx.fillRect(x0, yy - 60, x1 - x0, 66);
        ctx.fillStyle = 'rgba(220,250,255,' + .9 * al + ')'; ctx.fillRect(x0, yy, x1 - x0, 2);
      }
    }
    // свет над колонкой
    glow((x0 + x1) / 2, top + 60, (x1 - x0) * .7, '120,170,255', .25 * al);
    ctx.restore();
  });

  // ---------- Деньги: воронка из частиц ----------
  var FLOW = [], coin = 0;
  for (var fi = 0; fi < 360; fi++) FLOW.push({ x: Math.random(), u: Math.random(), j: rnd(-1, 1), ph: rnd(0, TAU), sp: rnd(.7, 1.3), dead: 0, dy: 0, vy: 0 });
  S.register('money', function (t, a, since, A) {
    var dt = dtOf(t);
    var tiers = A.tier || [];
    if (tiers.length < 3) return;
    var y = 0; tiers.forEach(function (r) { y = Math.max(y, r.y + r.h); });
    y = Math.min(890, y + 85);
    var xs = tiers[0].x - 40, g1 = tiers[1].x, g2 = tiers[2].x, xe = tiers[2].x + tiers[2].w * .72;
    var ap = reduce ? 1 : ease((since - 300) / 900), al = a * ap;
    function band(x) { return x < g1 ? 46 : x < g2 ? 46 - 26 * ease((x - g1) / 160) : 20 - 10 * ease((x - g2) / 160); }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    // контуры воронки
    ctx.lineWidth = 1.5;
    [-1, 1].forEach(function (sg) {
      ctx.beginPath();
      for (var x = xs; x <= xe; x += 20) { var yy = y + sg * (band(x) + 14); if (x === xs) ctx.moveTo(x, yy); else ctx.lineTo(x, yy); }
      ctx.strokeStyle = 'rgba(157,168,255,' + .25 * al + ')'; ctx.stroke();
    });
    var span = xe - xs;
    FLOW.forEach(function (p) {
      if (!reduce) {
        var px = xs + p.x * span;
        p.x += p.sp * dt * .00009;
        var nx = xs + p.x * span;
        if (!p.dead && ((px < g1 && nx >= g1 && p.u > .32) || (px < g2 && nx >= g2 && p.u > .11))) { p.dead = 1; p.vy = rnd(-.05, .05); }
        if (p.dead) { p.vy += .0016 * dt; p.dy += p.vy * dt; p.dead += dt; p.x -= p.sp * dt * .00006; }
        if (p.x >= .999 && !p.dead) coin = 1;
        if (p.x >= 1 || p.dead > 900) { p.x = 0; p.u = Math.random(); p.dead = 0; p.dy = 0; p.vy = 0; }
      }
      var x = xs + p.x * span, yy = y + p.j * band(x) + Math.sin(x * .012 + p.ph) * 6 + p.dy;
      var col = x < g1 ? 'rgba(140,185,255,' : x < g2 ? null : 'rgba(247,200,115,';
      var alpha = (p.dead ? Math.max(0, 1 - p.dead / 900) * .6 : .85) * al;
      ctx.strokeStyle = col ? col + alpha + ')' : foil(p.ph / TAU, alpha);
      ctx.lineWidth = x < g2 ? 2.5 : 3.5;
      ctx.beginPath(); ctx.moveTo(x - 16, yy); ctx.lineTo(x, yy); ctx.stroke();
    });
    // ворота
    [g1, g2].forEach(function (gx, k) {
      var hh = band(gx + 200) + 38, wv = reduce ? 16 : 10 + 8 * Math.abs(Math.sin(t * .0015 + k));
      ctx.strokeStyle = foil(.3 + k * .4, .8 * al); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(gx, y, wv, hh, 0, 0, TAU); ctx.stroke();
      glow(gx, y, hh * 1.6, k ? '247,200,115' : '157,168,255', .14 * al);
    });
    // золотая монета в конце
    coin = Math.max(0, coin - dt * .002);
    var cw = reduce ? 40 : 46 * Math.abs(Math.cos(t * .0025));
    glow(xe + 40, y, 140 + coin * 60, '247,200,115', (.25 + .3 * coin) * al);
    ctx.fillStyle = 'rgba(247,200,115,' + .25 * al + ')'; ctx.strokeStyle = 'rgba(255,225,150,' + .95 * al + ')'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(xe + 40, y, Math.max(3, cw), 46, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
  });

  // ---------- Команда: узлы сети ----------
  var OCT = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  var OCT_E = [[0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [1, 3], [1, 4], [1, 5], [2, 4], [4, 3], [3, 5], [5, 2]];
  S.register('team', function (t, a, since, A) {
    var ps = A.person || [];
    if (!ps.length) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ps.forEach(function (r, i) {
      var ap = reduce ? 1 : ease((since - 400 - i * 170) / 800), al = a * ap;
      if (al <= .01) return;
      var hire = i === ps.length - 1, x = r.x, y = r.y, rgb = hire ? '245,185,66' : '160,180,255';
      var P = cam(reduce ? .5 : t * .0016 + i, -.45 + (reduce ? 0 : Math.sin(t * .001 + i) * .2), x, y);
      glow(x, y, 120, rgb, .28 * al);
      var sz = 34 * (.5 + .5 * ap);
      if (hire) ctx.setLineDash([8, 8]);
      ctx.strokeStyle = 'rgba(' + rgb + ',' + .95 * al + ')'; ctx.lineWidth = 2.5;
      lines(P, OCT_E.map(function (e) { return [OCT[e[0]].map(function (v) { return v * sz; }), OCT[e[1]].map(function (v) { return v * sz; })]; }));
      ctx.setLineDash([]);
      if (hire && !reduce) {
        for (var k = 0; k < 3; k++) {
          var u = ((t * .0006) + k / 3) % 1;
          ctx.strokeStyle = 'rgba(245,185,66,' + (1 - u) * .6 * al + ')'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(x, y, 40 + u * 200, 0, TAU); ctx.stroke();
        }
      }
    });
    // импульс бежит по команде слева направо
    if (!reduce && ps.length > 1 && since > 1200) {
      var xa = ps[0].x, xb = ps[ps.length - 1].x, yl = ps[0].y + 1;
      var u = ((since - 1200) * .00035) % 1.3;
      if (u <= 1) {
        var x = xa + (xb - xa) * u;
        var g = ctx.createLinearGradient(x - 500, 0, x, 0);
        g.addColorStop(0, 'rgba(160,180,255,0)'); g.addColorStop(1, 'rgba(200,215,255,' + .8 * a + ')');
        ctx.fillStyle = g; ctx.fillRect(Math.max(xa, x - 500), yl - 3, Math.min(500, x - xa), 6);
        glow(x, yl, 60, '200,215,255', .8 * a);
      }
    }
    ctx.restore();
  });

  // ---------- Запрос: энергетическое ядро ----------
  var PHI = (1 + Math.sqrt(5)) / 2;
  var ICO = [[0, 1, PHI], [0, -1, PHI], [0, 1, -PHI], [0, -1, -PHI], [1, PHI, 0], [-1, PHI, 0], [1, -PHI, 0], [-1, -PHI, 0], [PHI, 0, 1], [-PHI, 0, 1], [PHI, 0, -1], [-PHI, 0, -1]]
    .map(function (v) { var l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; });
  var ICO_E = [];
  for (var ia = 0; ia < 12; ia++) for (var ib = ia + 1; ib < 12; ib++) {
    var d = Math.hypot(ICO[ia][0] - ICO[ib][0], ICO[ia][1] - ICO[ib][1], ICO[ia][2] - ICO[ib][2]);
    if (d < 1.1) ICO_E.push([ia, ib]);
  }
  function ico(P, R, a, hue) {
    ctx.lineWidth = 2;
    ICO_E.forEach(function (e, k) {
      var p = P(ICO[e[0]][0] * R, ICO[e[0]][1] * R, ICO[e[0]][2] * R), q = P(ICO[e[1]][0] * R, ICO[e[1]][1] * R, ICO[e[1]][2] * R);
      var depth = clamp01(.75 - (p[2] + q[2]) / (4 * R));
      ctx.strokeStyle = foil(hue + k / 60, (.25 + .6 * depth) * a);
      ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
    });
    ICO.forEach(function (v) { var p = P(v[0] * R, v[1] * R, v[2] * R); glow(p[0], p[1], 16, '220,225,255', .6 * a); });
  }
  S.register('ask', function (t, a, since, A) {
    var sum = (A.sum || [])[0], uses = A.use || [], goal = (A.goal || [])[0];
    if (!sum) return;
    var cx = sum.x + Math.min(sum.w, 760) / 2, cy = sum.y + sum.h / 2;
    var ap = reduce ? 1 : ease((since - 200) / 1100), al = a * ap, R = 300 * (.5 + .5 * ap);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    glow(cx, cy, R * 1.6, '157,168,255', .16 * al);
    var r1 = reduce ? .5 : t * .00025;
    ico(cam(r1, r1 * .7, cx, cy), R, .8 * al, .1);
    ico(cam(-r1 * 1.6, .4, cx, cy), R * .52, .9 * al, .6);
    // экваториальное кольцо частиц
    var PR = cam(0, .35, cx, cy);
    for (var k = 0; k < 90; k++) {
      var an = k / 90 * TAU + (reduce ? 0 : t * .0004), q = PR(Math.cos(an) * R * 1.25, 0, Math.sin(an) * R * 1.25);
      ctx.fillStyle = foil(k / 90, (q[2] < 0 ? .9 : .35) * al);
      ctx.fillRect(q[0] - 2, q[1] - 2, 4 * q[3], 4 * q[3]);
    }
    // лучи к задачам и к цели
    var bp = reduce ? 1 : ease((since - 900) / 900);
    var start = [cx + R * .95, cy];
    var gc = goal ? [goal.x + goal.w / 2, goal.y + goal.h / 2] : null;
    uses.forEach(function (u, i) {
      var end = [u.x - 30, u.y + 32], ctrl = [(start[0] + end[0]) / 2, end[1]];
      ctx.strokeStyle = 'rgba(157,168,255,' + .25 * al * bp + ')'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(start[0], start[1]); ctx.quadraticCurveTo(ctrl[0], ctrl[1], end[0], end[1]); ctx.stroke();
      for (var k = 0; k < 7; k++) {
        var v = reduce ? k / 7 : ((t * .00045 + k / 7 + i * .13) % 1), q = bez(start, ctrl, end, v * bp);
        glow(q[0], q[1], 18, '180,200,255', .9 * al * bp);
      }
      glow(end[0], end[1], 40, '124,242,230', .5 * al * bp);
      if (gc) {
        var s2 = [u.x + Math.min(u.w, 1250) + 10, u.y + 32], e2 = [gc[0] - 300, gc[1]], c2 = [(s2[0] + e2[0]) / 2, s2[1]];
        ctx.strokeStyle = 'rgba(247,200,115,' + .18 * al * bp + ')';
        ctx.beginPath(); ctx.moveTo(s2[0], s2[1]); ctx.quadraticCurveTo(c2[0], c2[1], e2[0], e2[1]); ctx.stroke();
        for (k = 0; k < 4; k++) {
          var v2 = reduce ? k / 4 : ((t * .0004 + k / 4 + i * .2) % 1), q2 = bez(s2, c2, e2, v2 * bp);
          glow(q2[0], q2[1], 16, '247,200,115', .8 * al * bp);
        }
      }
    });
    // прицел вокруг цели
    if (gc) {
      var gp = reduce ? 1 : ease((since - 1500) / 800), ga = al * gp;
      glow(gc[0], gc[1], 300, '247,200,115', .12 * ga);
      ctx.strokeStyle = 'rgba(247,200,115,' + .7 * ga + ')'; ctx.lineWidth = 3;
      var rr = reduce ? 0 : t * .0006;
      ctx.setLineDash([46, 22]);
      ctx.beginPath(); ctx.arc(gc[0], gc[1], 250, rr, rr + TAU); ctx.stroke();
      ctx.setLineDash([12, 18]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(gc[0], gc[1], 290, -rr * 1.4, -rr * 1.4 + TAU); ctx.stroke();
      ctx.setLineDash([]);
      for (k = 0; k < 4; k++) {
        var an2 = k * Math.PI / 2 + Math.PI / 4;
        ctx.beginPath(); ctx.moveTo(gc[0] + Math.cos(an2) * 230, gc[1] + Math.sin(an2) * 230); ctx.lineTo(gc[0] + Math.cos(an2) * 310, gc[1] + Math.sin(an2) * 310); ctx.stroke();
      }
    }
    ctx.restore();
  });
})();
