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

  // Демо-терминал: реальные проверки из каталога сканера; три «к исправлению» — настоящие находки скана cybersecurityv.com
  var DEMO = [
    ['DNS-001', 'Домен резолвится в A/AAAA', 1], ['DNS-003', 'DNSSEC включён', 1], ['DNS-005', 'Настроена запись CAA', 0],
    ['MAIL-001', 'SPF-запись присутствует', 1], ['MAIL-002', 'SPF заканчивается на -all или ~all', 1], ['MAIL-006', 'DMARC-запись присутствует', 0],
    ['TLS-001', 'SSLv2 отключён', 1], ['TLS-002', 'SSLv3 отключён', 1], ['TLS-003', 'TLS 1.0 отключён', 1], ['TLS-004', 'TLS 1.1 отключён', 1],
    ['TLS-006', 'TLS 1.3 поддерживается', 1], ['HDR-001', 'Content-Security-Policy присутствует', 1], ['HDR-003', 'CSP без unsafe-eval', 1],
    ['HDR-006', 'CSP frame-ancestors задан', 1], ['COOK-001', 'Сессионные cookie имеют Secure', 1], ['COOK-002', 'Сессионные cookie имеют HttpOnly', 1],
    ['HTTPS-001', 'Сайт доступен по HTTPS', 1], ['HTTPS-002', 'HTTP редиректит на HTTPS', 1], ['HTTPS-004', 'Нет смешанного контента', 1],
    ['EXPO-001', 'Файл .env недоступен', 1], ['EXPO-002', 'Каталог .git недоступен', 1], ['EXPO-006', 'Резервные копии кода недоступны', 1],
    ['INFO-001', 'Версия веб-сервера не раскрыта', 0], ['INFO-003', 'Нет стек-трейсов на страницах ошибок', 1],
    ['CVE-001', 'Веб-сервер без известных критических CVE', 1], ['API-004', 'Опасные HTTP-методы отключены', 1], ['API-005', 'TRACE/TRACK отключён', 1],
    ['NET-002', 'База данных не доступна из интернета', 1], ['NET-003', 'Redis/Memcached не открыты публично', 1], ['SUB-005', 'Домен не в чёрных списках', 1],
    ['CONT-001', 'Все формы отправляются по HTTPS', 1], ['CONT-003', 'Есть политика конфиденциальности', 1],
  ];
  var demoTimer = null, demoRaf = null;
  function stopDemo() { clearTimeout(demoTimer); cancelAnimationFrame(demoRaf); demoTimer = demoRaf = null; }
  function runDemo() {
    stopDemo();
    var body = document.getElementById('term-body'), cnt = document.getElementById('demo-count');
    var gr = document.getElementById('demo-grade'), st = document.getElementById('demo-status'), side = document.querySelector('.demo-side');
    body.innerHTML = ''; side.classList.remove('is-done'); gr.textContent = '…'; st.textContent = 'идёт проверка'; cnt.textContent = '0';
    var TOTAL = 186, DUR = reduce ? 0 : 4800, START = 500, t0 = null, i = 0;
    function line(row) {
      var el = document.createElement('div'); el.className = 'tl ' + (row[2] ? 'tl--ok' : 'tl--fix');
      el.innerHTML = '<span class="tl-id"></span><span class="tl-name"></span><span class="tl-res"></span>';
      el.children[0].textContent = row[0]; el.children[1].textContent = row[1]; el.children[2].textContent = row[2] ? 'пройдено' : 'исправить';
      body.appendChild(el);
      while (body.children.length > 13) body.removeChild(body.firstChild);
    }
    function tick(ts) {
      if (t0 === null) t0 = ts;
      var p = DUR ? Math.min(1, Math.max(0, (ts - t0 - START) / DUR)) : 1;
      var want = Math.floor(p * DEMO.length);
      while (i < want) line(DEMO[i++]);
      cnt.textContent = Math.round(TOTAL * p);
      if (p < 1) { demoRaf = requestAnimationFrame(tick); return; }
      while (i < DEMO.length) line(DEMO[i++]);
      st.textContent = '92 из 100 · критичных проблем нет';
      gr.textContent = 'A'; side.classList.add('is-done');
    }
    demoRaf = requestAnimationFrame(tick);
  }

  var sweep = document.getElementById('sweep');
  function go(i) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    if (i === cur) return;
    var dir = i > cur ? 1 : -1;
    if (cur >= 0) {
      slides[cur].classList.remove('is-active');
      if (window.Scene3D) window.Scene3D.pulse(dir);
      if (sweep && !reduce) {
        sweep.className = ''; void sweep.offsetWidth; sweep.className = dir > 0 ? 'go-right' : 'go-left';
      }
    }
    cur = i;
    var s = slides[cur];
    s.classList.add('is-active');
    stage.classList.toggle('is-cover', s.classList.contains('slide--cover'));
    s.querySelectorAll('[data-count]').forEach(countUp);
    if (s.querySelector('#term-body')) runDemo(); else stopDemo();
    renderMrz(cur);
    notes.textContent = s.dataset.notes || '';
    if (window.Scene3D) window.Scene3D.setScene(s.dataset.scene || 'none', anchorsOf(s));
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
})();
