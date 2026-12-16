// Навигация, масштаб сцены 3840×1080, паспортная строка-прогресс, заметки докладчика.
(function () {
  'use strict';
  var W = 3840, H = 1080;
  var stage = document.getElementById('stage');
  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  var notes = document.getElementById('notes');
  var mrz1 = document.getElementById('mrz1');
  var mrz2 = document.getElementById('mrz2');
  var MRZ_LEN = 92;
  var cur = -1;
  var typed = '';

  function fit() {
    var s = Math.min(window.innerWidth / W, window.innerHeight / H);
    stage.style.transform = 'scale(' + s + ') translate(-50%, -50%)';
    stage.style.transformOrigin = '0 0';
    // translate после scale считается в единицах сцены — центрируем вручную
    stage.style.left = (window.innerWidth - W * s) / 2 + 'px';
    stage.style.top = (window.innerHeight - H * s) / 2 + 'px';
    stage.style.transform = 'scale(' + s + ')';
    if (window.Scene3D) window.Scene3D.resize(s);
  }

  function pad(str) {
    str = str.slice(0, MRZ_LEN);
    while (str.length < MRZ_LEN) str += '<';
    return str;
  }

  function renderMrz(i) {
    if (!mrz1 || !mrz2) return;
    var n = String(i + 1).padStart(2, '0'), total = String(slides.length).padStart(2, '0');
    mrz1.textContent = pad('P<CSV<CYBERSECURITYV<<STARTUP<LAND<<PITCH<<<');
    var line = pad('SLIDE<' + n + '<OF<' + total + '<<' + (slides[i].dataset.mrz || ''));
    var on = Math.round(MRZ_LEN * (i + 1) / slides.length);
    mrz2.innerHTML = '';
    var a = document.createElement('span'); a.className = 'on'; a.textContent = line.slice(0, on);
    var b = document.createElement('span'); b.textContent = line.slice(on);
    mrz2.appendChild(a); mrz2.appendChild(b);
  }

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Заголовки проявляются по словам: каждое слово — отдельный span со своей задержкой.
  function splitWords(el) {
    var n = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (ch) {
        if (ch.nodeType === 3) {
          var frag = document.createDocumentFragment();
          ch.nodeValue.split(/( )/).forEach(function (part) {
            if (part === '') return;
            if (part === ' ') { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'); w.className = 'w'; w.style.setProperty('--i', n++);
            w.textContent = part; frag.appendChild(w);
          });
          node.replaceChild(frag, ch);
        } else if (ch.nodeType === 1) {
          ch.classList.add('w'); ch.style.setProperty('--i', n++);
        }
      });
    })(el);
  }
  document.querySelectorAll('.slide .display:not(.display--brand), .slide .title').forEach(splitWords);

  // Счётчики: число растёт от нуля до значения
  function countUp(el) {
    var to = parseFloat(el.dataset.count), start = null, dur = parseFloat(el.dataset.dur) || 1500, delay = parseFloat(el.dataset.delay) || 350;
    if (reduce) { el.textContent = to.toLocaleString('ru-RU'); return; }
    el.textContent = '0';
    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min(1, Math.max(0, (ts - start - delay) / dur));
      var e = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
      el.textContent = Math.round(to * e).toLocaleString('ru-RU');
      if (p < 1 && el.closest('.slide').classList.contains('is-active')) requestAnimationFrame(step);
      else el.textContent = to.toLocaleString('ru-RU');
    }
    requestAnimationFrame(step);
  }

  // Счётчик-одометр: первые числа идут по одному, потом разгон, последние снова по одному. Цифры прокручиваются вверх.
  var ODO = { one: 22, step: 120, mid: 7200, last: 10 };
  function odoValue(ms, to) { // сколько насчитано к моменту ms (дробное: доля — это поворот цифры)
    var t1 = ODO.one * ODO.step, m = to - ODO.one - ODO.last, lin = ODO.mid / ODO.step, p, n, w;
    if (ms <= 0) return 0;
    if (ms < t1) return ms / ODO.step;
    if (ms < t1 + ODO.mid) { p = (ms - t1) / ODO.mid; return ODO.one + lin * p + (m - lin) * (p * p * p * (p * (p * 6 - 15) + 10)); }
    ms -= t1 + ODO.mid;
    for (n = 0; n < ODO.last; n++) { w = ODO.step + n * 22; if (ms < w) return to - ODO.last + n + ms / w; ms -= w; }
    return to;
  }
  function runOdo(el) {
    var to = parseInt(el.dataset.odo, 10), len = String(to).length, cells = [], start = null, i, d;
    el.textContent = '';
    for (i = 0; i < len; i++) {
      var c = document.createElement('i'), st = document.createElement('u');
      c.className = 'odo-d' + ((len - i) % 3 === 0 && i ? ' odo-d--gap' : ''); c.style.setProperty('--k', i);
      for (d = 0; d <= 10; d++) { var g = document.createElement('em'); g.textContent = d % 10; st.appendChild(g); }
      c.appendChild(st); el.appendChild(c); cells.push(c);
    }
    function draw(v) {
      var n = Math.floor(v), f = v - n; f = f < .45 ? 0 : (f - .45) / .55; f = f * f * (3 - 2 * f);
      for (var k = 0; k < len; k++) { // k-й разряд справа двигается, только когда все младшие — девятки
        var pw = Math.pow(10, k), dig = Math.floor(n / pw) % 10, roll = n % pw === pw - 1 ? f : 0, cell = cells[len - 1 - k];
        cell.firstChild.style.transform = 'translateY(' + -(dig + roll) * 100 / 11 + '%)';
        cell.classList.toggle('is-zero', n + roll < pw && k > 0);
      }
    }
    if (reduce) { draw(to); return; }
    draw(0);
    (function tick(ts) {
      if (ts !== undefined) {
        if (start === null) start = ts;
        var v = odoValue(ts - start - 700, to); draw(v);
        if (v >= to) return;
        if (!el.closest('.slide').classList.contains('is-active')) { draw(to); return; }
      }
      requestAnimationFrame(tick);
    })();
  }

  // Положение элемента в координатах сцены 3840×1080 (без учёта анимационных сдвигов)
  function layoutRect(el) {
    var x = 0, y = 0, e = el;
    while (e && e !== stage) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
    return { x: x, y: y, w: el.offsetWidth, h: el.offsetHeight, v: parseFloat(el.dataset.value) };
  }
  function anchorsOf(s) {
    var m = {}, nums = [].slice.call(s.querySelectorAll('[data-count]'));
    // мерим по итоговым числам: пока счётчик на нуле, «48 185» занимает место одной цифры, и 3D-кольцо встаёт не туда
    var shown = nums.map(function (el) { var v = el.textContent; el.style.minWidth = ''; el.textContent = parseFloat(el.dataset.count).toLocaleString('ru-RU'); return v; });
    s.querySelectorAll('[data-anchor]').forEach(function (el) { (m[el.dataset.anchor] = m[el.dataset.anchor] || []).push(layoutRect(el)); });
    var wide = nums.map(function (el) { return el.offsetWidth; });
    nums.forEach(function (el, i) { el.style.minWidth = wide[i] + 'px'; el.textContent = shown[i]; });
    return m;
  }
  function refreshAnchors() {
    if (cur >= 0 && window.Scene3D) window.Scene3D.setScene(slides[cur].dataset.scene || 'none', anchorsOf(slides[cur]));
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refreshAnchors);
  window.addEventListener('load', refreshAnchors);

  // Демо-терминал: реальные проверки из каталога сканера и угроза, от которой каждая защищает;
  // три «к исправлению» — настоящие находки скана cybersecurityv.com. Строка: [id, угроза, что проверяем, пройдено]
  var DEMO = [
    ['DNS-001', 'Подмена адреса сайта', 'dig A, AAAA', 1],
    ['DNS-003', 'Отравление кэша DNS', 'DNSKEY · RRSIG', 1],
    ['DNS-005', 'Выпуск поддельного сертификата', 'CAA · записи нет', 0],
    ['MAIL-001', 'Подделка отправителя', 'TXT v=spf1', 1],
    ['MAIL-002', 'Спуфинг почты', 'SPF ~all / -all', 1],
    ['MAIL-006', 'Фишинг от имени компании', '_dmarc · записи нет', 0],
    ['TLS-001', 'DROWN: взлом шифрования', 'SSLv2 · CVE-2016-0800', 1],
    ['TLS-002', 'POODLE: расшифровка cookie', 'SSLv3 · CVE-2014-3566', 1],
    ['TLS-003', 'BEAST: перехват сессии', 'TLS 1.0 · CVE-2011-3389', 1],
    ['TLS-004', 'Понижение шифрования', 'TLS 1.1 ClientHello 0x0302', 1],
    ['TLS-006', 'Прослушка трафика', 'TLS 1.3 ClientHello 0x0304', 1],
    ['HDR-001', 'XSS: чужой код на сайте', 'Content-Security-Policy', 1],
    ['HDR-003', 'Запуск кода через eval()', "script-src 'unsafe-eval'", 1],
    ['HDR-006', 'Кликджекинг', 'CSP frame-ancestors', 1],
    ['COOK-001', 'Перехват сессии', 'Set-Cookie: Secure', 1],
    ['COOK-002', 'Кража сессии через XSS', 'Set-Cookie: HttpOnly', 1],
    ['HTTPS-001', 'MITM: человек посередине', '443/tcp · HTTPS', 1],
    ['HTTPS-002', 'SSL-стриппинг', '80/tcp → 443/tcp', 1],
    ['HTTPS-004', 'Подмена скриптов', 'mixed content', 1],
    ['EXPO-001', 'Кража паролей от базы', 'GET /.env', 1],
    ['EXPO-002', 'Кража исходного кода', 'GET /.git/HEAD', 1],
    ['EXPO-006', 'Слив резервных копий', 'GET *.zip, *.sql, *.bak', 1],
    ['INFO-001', 'Разведка версии сервера', 'Server: версия раскрыта', 0],
    ['INFO-003', 'Утечка путей и кода', 'HTTP 500 · stack trace', 1],
    ['CVE-001', 'Захват сервера через CVE', 'Server × база CVE', 1],
    ['API-004', 'Удаление файлов извне', 'PUT, DELETE', 1],
    ['API-005', 'XST: кража заголовков', 'TRACE, TRACK', 1],
    ['NET-002', 'Захват базы данных', '3306, 5432, 27017/tcp', 1],
    ['NET-003', 'Захват Redis и Memcached', '6379, 11211/tcp', 1],
    ['SUB-005', 'Домен в чёрных списках', 'DNSBL', 1],
    ['CONT-001', 'Перехват форм и паролей', 'form action=https', 1],
    ['CONT-003', 'Претензии за персональные данные', 'privacy policy', 1],
  ];
  var demoTimer = null, demoRaf = null;
  function stopDemo() { clearTimeout(demoTimer); cancelAnimationFrame(demoRaf); demoTimer = demoRaf = null; }
  function runDemo() {
    stopDemo();
    function id(x) { return document.getElementById(x); }
    var body = id('term-body'), cnt = id('demo-count'), gr = id('demo-grade'), st = id('demo-status'), now = id('term-now'), side = document.querySelector('.demo-side');
    body.innerHTML = ''; side.classList.remove('is-done'); now.classList.remove('is-done');
    gr.textContent = ''; st.textContent = 'идёт проверка'; cnt.textContent = '0'; id('term-now-label').textContent = 'Проверяем угрозу'; id('term-now-text').textContent = '';
    // DUR и START те же, что в сцене scan (scenes5.js): узлы сферы зеленеют вместе со строками
    var TOTAL = 186, DUR = reduce ? 0 : 8000, START = 500, t0 = null, i = 0, live = null;
    function settle() { if (live) { live.el.className = 'tl ' + (live.ok ? 'tl--ok' : 'tl--fix'); live.el.children[3].textContent = live.ok ? 'пройдено' : 'исправить'; live = null; } }
    function line(row) {
      settle();
      var el = document.createElement('div'); el.className = 'tl tl--live';
      el.innerHTML = '<span class="tl-id"></span><span class="tl-name"></span><span class="tl-tech"></span><span class="tl-res"></span>';
      [row[0], row[1], row[2], 'проверяем'].forEach(function (x, k) { el.children[k].textContent = x; });
      body.appendChild(el); live = { el: el, ok: row[3] }; id('term-now-text').textContent = row[1];
      while (body.children.length > 12) body.removeChild(body.firstChild);
    }
    function tick(ts) {
      if (t0 === null) t0 = ts;
      var p = DUR ? Math.min(1, Math.max(0, (ts - t0 - START) / DUR)) : 1;
      var want = ts - t0 > START ? Math.min(DEMO.length, Math.floor(p * DEMO.length) + 1) : 0;
      while (i < want) line(DEMO[i++]);
      cnt.textContent = Math.round(TOTAL * p);
      if (p < 1) { demoRaf = requestAnimationFrame(tick); return; }
      while (i < DEMO.length) line(DEMO[i++]);
      settle();
      st.textContent = '92 из 100'; id('term-now-label').textContent = 'Итог проверки'; id('term-now-text').textContent = 'Критичных проблем нет'; now.classList.add('is-done');
      gr.textContent = 'A'; side.classList.add('is-done');
    }
    demoRaf = requestAnimationFrame(tick);
  }

  var sweep = document.getElementById('sweep');
  function go(i) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    if (i === cur) return;
    var dir = i > cur ? 1 : -1;
    // слайды одной группы (data-group) — шаги одной картинки: при шаге вперёд ничего не мигает и не улетает
    var step = cur >= 0 && i === cur + 1 && slides[i].dataset.group && slides[i].dataset.group === slides[cur].dataset.group;
    slides.forEach(function (x) { x.classList.remove('is-step'); });
    if (step) { slides[cur].classList.add('is-step'); slides[i].classList.add('is-step'); }
    if (cur >= 0) {
      slides[cur].classList.remove('is-active');
      if (window.Scene3D && !step) window.Scene3D.pulse(dir);
      if (sweep && !reduce && !step) {
        sweep.className = ''; void sweep.offsetWidth; sweep.className = dir > 0 ? 'go-right' : 'go-left';
      }
    }
    cur = i;
    var s = slides[cur];
    s.classList.add('is-active');
    stage.classList.toggle('is-cover', s.classList.contains('slide--cover'));
    s.querySelectorAll('[data-count]').forEach(countUp);
    s.querySelectorAll('[data-odo]').forEach(runOdo);
    if (s.querySelector('#term-body')) runDemo(); else stopDemo();
    renderMrz(cur);
    notes.textContent = s.dataset.notes || '';
    if (window.Scene3D) window.Scene3D.setScene(s.dataset.scene || 'none', anchorsOf(s), step);
    if (location.hash !== '#' + (cur + 1)) history.replaceState(null, '', '#' + (cur + 1));
  }

  function fullscreen() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(function () {});
    else document.exitFullscreen();
  }

  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key;
    if (/^[0-9]$/.test(k)) { typed += k; return; }
    if (k === 'Enter' && typed) { go(parseInt(typed, 10) - 1); typed = ''; return; }
    typed = '';
    if (k === 'ArrowRight' || k === 'PageDown' || k === ' ' || k === 'ArrowDown') { e.preventDefault(); go(cur + 1); }
    else if (k === 'ArrowLeft' || k === 'PageUp' || k === 'ArrowUp') { e.preventDefault(); go(cur - 1); }
    else if (k === 'Home') go(0);
    else if (k === 'End') go(slides.length - 1);
    else if (k === 'f' || k === 'F' || k === 'а' || k === 'А') fullscreen();
    else if (k === 'n' || k === 'N' || k === 'т' || k === 'Т') notes.hidden = !notes.hidden;
  });

  document.addEventListener('click', function (e) {
    if (e.target.closest('a, button')) return;
    go(e.clientX > window.innerWidth / 3 ? cur + 1 : cur - 1);
  });

  // QR на финальном слайде
  var qrBox = document.getElementById('qr');
  if (qrBox && window.QR) {
    try { qrBox.innerHTML = window.QR.svg('https://cybersecurityv.com'); }
    catch (err) { qrBox.textContent = 'cybersecurityv.com'; }
  }

  // Колесо мыши и тачпад: один жест — один слайд. Тачпад шлёт серию мелких событий,
  // поэтому копим прокрутку и после перехода ждём, пока жест затихнет.
  var wheelSum = 0, wheelLock = false, wheelQuiet = null;
  window.addEventListener('wheel', function (e) {
    e.preventDefault();
    clearTimeout(wheelQuiet);
    wheelQuiet = setTimeout(function () { wheelLock = false; wheelSum = 0; }, 180);
    if (wheelLock) return;
    var d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (e.deltaMode === 1) d *= 40;
    wheelSum += d;
    if (Math.abs(wheelSum) >= 40) {
      go(wheelSum > 0 ? cur + 1 : cur - 1);
      wheelSum = 0; wheelLock = true;
    }
  }, { passive: false });

  // Свайп на сенсорном экране
  var touchX = null, touchY = null;
  window.addEventListener('touchstart', function (e) { touchX = e.touches[0].clientX; touchY = e.touches[0].clientY; }, { passive: true });
  window.addEventListener('touchend', function (e) {
    if (touchX === null) return;
    var dx = e.changedTouches[0].clientX - touchX, dy = e.changedTouches[0].clientY - touchY;
    var d = Math.abs(dx) > Math.abs(dy) ? -dx : -dy;
    if (Math.abs(d) > 50) go(d > 0 ? cur + 1 : cur - 1);
    touchX = touchY = null;
  }, { passive: true });

  window.addEventListener('hashchange', function () {
    var n = parseInt((location.hash || '').slice(1), 10);
    if (!isNaN(n)) go(n - 1);
  });
  window.addEventListener('resize', fit);
  fit();
  var start = parseInt((location.hash || '').slice(1), 10);
  document.fonts.ready.then(function () {}).catch(function () {});
  go(isNaN(start) ? 0 : start - 1);
  if (window.Scene3D) window.addEventListener('load', function () { window.Scene3D.warm(slides.slice(1).map(function (s) { return [s.dataset.scene, anchorsOf(s)]; })); });
})();
