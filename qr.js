// Генератор QR-кода (ISO/IEC 18004, байтовый режим, уровень коррекции M, версии 1–6), без зависимостей.
// QR.svg(text) → строка <svg>. QR.matrix(text) → двумерный массив true/false.
(function () {
  'use strict';

  // Версия: [всего блоков данных по длинам], EC-кодовых слов на блок, позиции выравнивающих узоров
  var VERSIONS = {
    1: { blocks: [16], ec: 10, align: [] },
    2: { blocks: [28], ec: 16, align: [6, 18] },
    3: { blocks: [44], ec: 26, align: [6, 22] },
    4: { blocks: [32, 32], ec: 18, align: [6, 26] },
    5: { blocks: [43, 43], ec: 24, align: [6, 30] },
    6: { blocks: [27, 27, 27, 27], ec: 16, align: [6, 34] },
  };

  // GF(256), примитивный многочлен 0x11D
  var EXP = new Array(512), LOG = new Array(256);
  (function () { var x = 1; for (var i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; } for (i = 255; i < 512; i++) EXP[i] = EXP[i - 255]; })();
  function mul(a, b) { return a && b ? EXP[LOG[a] + LOG[b]] : 0; }

  function generator(deg) {
    var g = [1];
    for (var i = 0; i < deg; i++) {
      var next = new Array(g.length + 1).fill(0);
      for (var j = 0; j < g.length; j++) { next[j] ^= g[j]; next[j + 1] ^= mul(g[j], EXP[i]); }
      g = next;
    }
    return g; // старший коэффициент первым, g[0] = 1
  }
  function rsRemainder(data, deg) {
    var g = generator(deg), rem = new Array(deg).fill(0);
    data.forEach(function (b) {
      var f = b ^ rem.shift(); rem.push(0);
      for (var i = 0; i < deg; i++) rem[i] ^= mul(g[i + 1], f);
    });
    return rem;
  }

  function utf8(str) { return Array.from(new TextEncoder().encode(str)); }

  function encode(text) {
    var bytes = utf8(text), ver, cfg;
    for (ver = 1; ver <= 6; ver++) {
      cfg = VERSIONS[ver];
      var cap = cfg.blocks.reduce(function (a, b) { return a + b; }, 0);
      if (4 + 8 + bytes.length * 8 <= cap * 8) break;
    }
    if (ver > 6) throw new Error('QR: text too long');
    var capBytes = cfg.blocks.reduce(function (a, b) { return a + b; }, 0);

    var bits = [];
    function put(v, n) { for (var i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); }
    put(4, 4); put(bytes.length, 8); bytes.forEach(function (b) { put(b, 8); });
    put(0, Math.min(4, capBytes * 8 - bits.length));
    while (bits.length % 8) bits.push(0);
    var data = [];
    for (var i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    for (var p = 0; data.length < capBytes; p++) data.push(p % 2 ? 0x11 : 0xec);

    // блоки, коррекция, перемежение
    var blocks = [], ecs = [], off = 0;
    cfg.blocks.forEach(function (len) { var b = data.slice(off, off + len); off += len; blocks.push(b); ecs.push(rsRemainder(b, cfg.ec)); });
    var out = [], maxLen = Math.max.apply(null, cfg.blocks);
    for (i = 0; i < maxLen; i++) blocks.forEach(function (b) { if (i < b.length) out.push(b[i]); });
    for (i = 0; i < cfg.ec; i++) ecs.forEach(function (e) { out.push(e[i]); });
    return { ver: ver, codewords: out };
  }

  function build(text) {
    var enc = encode(text), ver = enc.ver, size = 17 + ver * 4;
    var M = [], F = [];
    for (var y = 0; y < size; y++) { M.push(new Array(size).fill(false)); F.push(new Array(size).fill(false)); }
    function fn(x, y, dark) { M[y][x] = dark; F[y][x] = true; }

    // поисковые узоры с разделителями
    function finder(cx, cy) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var x = cx + dx, y = cy + dy;
        if (x < 0 || y < 0 || x >= size || y >= size) continue;
        var d = Math.max(Math.abs(dx), Math.abs(dy));
        fn(x, y, d !== 2 && d !== 4);
      }
    }
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    // синхронизирующие линии
    for (var i = 0; i < size; i++) { if (!F[6][i]) fn(i, 6, i % 2 === 0); if (!F[i][6]) fn(6, i, i % 2 === 0); }
    // выравнивающие узоры
    var al = VERSIONS[ver].align, last = al.length - 1;
    for (var a = 0; a < al.length; a++) for (var b = 0; b < al.length; b++) {
      if ((a === 0 && b === 0) || (a === 0 && b === last) || (a === last && b === 0)) continue;
      for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) fn(al[a] + dx, al[b] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
    // резерв под формат (заполним позже) и тёмный модуль
    for (i = 0; i < 9; i++) { F[8][i] = true; F[i][8] = true; }
    for (i = 0; i < 8; i++) { F[8][size - 1 - i] = true; F[size - 1 - i][8] = true; }
    fn(8, size - 8, true);

    // данные зигзагом
    var bits = [];
    enc.codewords.forEach(function (c) { for (var k = 7; k >= 0; k--) bits.push((c >>> k) & 1); });
    var bi = 0;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var v = 0; v < size; v++) for (var j = 0; j < 2; j++) {
        var x = right - j, upward = ((right + 1) & 2) === 0, yy = upward ? size - 1 - v : v;
        if (!F[yy][x]) { M[yy][x] = bi < bits.length ? bits[bi] === 1 : false; bi++; }
      }
    }

    var MASKS = [
      function (x, y) { return (x + y) % 2 === 0; },
      function (x, y) { return y % 2 === 0; },
      function (x) { return x % 3 === 0; },
      function (x, y) { return (x + y) % 3 === 0; },
      function (x, y) { return (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0; },
      function (x, y) { return (x * y) % 2 + (x * y) % 3 === 0; },
      function (x, y) { return ((x * y) % 2 + (x * y) % 3) % 2 === 0; },
      function (x, y) { return ((x + y) % 2 + (x * y) % 3) % 2 === 0; },
    ];

    function withMask(m) {
      var R = M.map(function (row) { return row.slice(); });
      for (var y = 0; y < size; y++) for (var x = 0; x < size; x++) if (!F[y][x] && MASKS[m](x, y)) R[y][x] = !R[y][x];
      // формат: уровень M = 00, маска m
      var d = m, rem = d;
      for (var k = 0; k < 10; k++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      var fbits = ((d << 10) | rem) ^ 0x5412;
      function bit(i) { return ((fbits >>> i) & 1) === 1; }
      for (k = 0; k <= 5; k++) R[k][8] = bit(k);
      R[7][8] = bit(6); R[8][8] = bit(7); R[8][7] = bit(8);
      for (k = 9; k < 15; k++) R[8][14 - k] = bit(k);
      for (k = 0; k < 8; k++) R[8][size - 1 - k] = bit(k);
      for (k = 8; k < 15; k++) R[size - 15 + k][8] = bit(k);
      R[size - 8][8] = true;
      return R;
    }

    function penalty(R) {
      var s = 0, y, x, run, dark = 0;
      function lineScore(get) {
        var total = 0;
        for (var a = 0; a < size; a++) {
          run = 1;
          for (var b = 1; b < size; b++) {
            if (get(a, b) === get(a, b - 1)) run++;
            else { if (run >= 5) total += run - 2; run = 1; }
          }
          if (run >= 5) total += run - 2;
          for (b = 0; b + 10 < size; b++) {
            var p1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0], p2 = p1.slice().reverse(), m1 = true, m2 = true;
            for (var c = 0; c < 11; c++) { var v = get(a, b + c) ? 1 : 0; if (v !== p1[c]) m1 = false; if (v !== p2[c]) m2 = false; }
            if (m1) total += 40; if (m2) total += 40;
          }
        }
        return total;
      }
      s += lineScore(function (a, b) { return R[a][b]; });
      s += lineScore(function (a, b) { return R[b][a]; });
      for (y = 0; y < size - 1; y++) for (x = 0; x < size - 1; x++) {
        var c0 = R[y][x]; if (c0 === R[y][x + 1] && c0 === R[y + 1][x] && c0 === R[y + 1][x + 1]) s += 3;
      }
      for (y = 0; y < size; y++) for (x = 0; x < size; x++) if (R[y][x]) dark++;
      s += Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10;
      return s;
    }

    var best = null, bestScore = Infinity;
    for (var m = 0; m < 8; m++) { var R = withMask(m), sc = penalty(R); if (sc < bestScore) { bestScore = sc; best = R; } }
    return best;
  }

  function svg(text, quiet) {
    var m = build(text), n = m.length, q = quiet == null ? 2 : quiet, d = '';
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (m[y][x]) d += 'M' + (x + q) + ' ' + (y + q) + 'h1v1h-1z';
    var s = n + q * 2;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + s + ' ' + s + '" shape-rendering="crispEdges"><rect width="' + s + '" height="' + s + '" fill="#fff"/><path d="' + d + '" fill="#06101f"/></svg>';
  }

  window.QR = { svg: svg, matrix: build };
})();
