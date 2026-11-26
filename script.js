/* ==========================================================================
   Мебель София. Первый экран + квиз-калькулятор
   Без зависимостей. Заявка уходит в WhatsApp, ключей и токенов в коде нет
   ========================================================================== */

(function () {
  'use strict';

  var WA_PHONE = '79182328969';
  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------- Метрика ------ */
  /* window.METRIKA_ID задаётся вместе со счётчиком на этапе 2 */
  function goal(name) {
    try {
      if (typeof window.ym === 'function' && window.METRIKA_ID) {
        window.ym(window.METRIKA_ID, 'reachGoal', name);
      }
    } catch (e) {}
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-goal]');
    if (el) goal(el.getAttribute('data-goal'));
  });

  /* ------------------------------------------------------- UTM-метки ---- */

  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];

  function saveUtm() {
    var q = new URLSearchParams(location.search);
    var found = {};
    var has = false;
    UTM_KEYS.forEach(function (k) {
      var v = q.get(k);
      if (v) { found[k] = v; has = true; }
    });
    if (has) {
      try { sessionStorage.setItem('sofia_utm', JSON.stringify(found)); } catch (e) {}
    }
  }

  function readUtm() {
    try { return JSON.parse(sessionStorage.getItem('sofia_utm') || '{}'); }
    catch (e) { return {}; }
  }

  saveUtm();

  /* ------------------------------------------------------- логотип ------ */
  /* как только в img/ появится logo.png, он сам заменит текстовый логотип */

  var slot = document.getElementById('logoSlot');
  if (slot) {
    var probe = new Image();
    probe.onload = function () {
      slot.innerHTML = '<img src="img/logo.png" alt="Мебель София" width="160" height="48">';
    };
    probe.src = 'img/logo.png';
  }

  /* ------------------------------------------------- липкая кнопка ------ */

  var sticky = document.getElementById('stickyCta');
  var hero = document.querySelector('.hero');

  if (sticky && hero && 'IntersectionObserver' in window) {
    sticky.hidden = false;
    new IntersectionObserver(function (entries) {
      sticky.classList.toggle('is-on', !entries[0].isIntersecting);
    }, { rootMargin: '-85% 0px 0px 0px' }).observe(hero);
  }

  /* ============================================== план кухни (чертёж) === */

  var SHAPES = {
    straight: 'M8 8 H132 V19 H8 Z',
    corner:   'M8 8 H132 V19 H19 V66 H8 Z',
    p:        'M8 8 H132 V66 H121 V19 H19 V66 H8 Z',
    island:   'M8 8 H132 V19 H8 Z'
  };

  /* opts: shape, dim (подпись длины), mat (цвет фасада), card (рисунок для карточки) */
  function planSvg(opts) {
    opts = opts || {};
    var s = opts.shape;
    var fill = opts.mat || 'var(--mat-none)';
    var g = ['<rect class="plan-wall" x="8" y="8" width="124" height="72"/>'];

    if (s && SHAPES[s]) {
      g.push('<path class="plan-run" d="' + SHAPES[s] + '" style="fill:' + fill + '"/>');
      if (s === 'island') {
        g.push('<rect class="plan-run" x="48" y="44" width="44" height="16" style="fill:' + fill + '"/>');
      }
    } else if (s === 'unknown') {
      g.push('<path class="plan-run" d="M8 8 H132 V19 H8 Z" style="fill:' + fill + '" stroke-dasharray="3 3"/>');
      g.push('<text class="plan-hint" x="70" y="50" text-anchor="middle">?</text>');
    }

    if (opts.dim) {
      g.push('<path class="plan-dim" d="M8 90 H132 M8 86.5 V93.5 M132 86.5 V93.5"/>');
      g.push('<rect x="48" y="85" width="44" height="10" style="fill:var(--paper)"/>');
      g.push('<text class="plan-label" x="70" y="92.4" text-anchor="middle">' + opts.dim + '</text>');
    }

    if (!s && !opts.card) {
      g.push('<text class="plan-hint" x="70" y="48" text-anchor="middle">план соберётся по ответам</text>');
    }

    return '<svg viewBox="0 0 140 ' + (opts.card ? 88 : 100) + '" role="img" aria-hidden="true">' + g.join('') + '</svg>';
  }

  /* ====================================================== шаги квиза === */

  var STEPS = [
    {
      key: 'shape',
      title: 'Какая форма кухни?',
      kind: 'plan',
      options: [
        { v: 'Прямая',       shape: 'straight' },
        { v: 'Угловая',      shape: 'corner' },
        { v: 'П-образная',   shape: 'p' },
        { v: 'С островом',   shape: 'island' },
        { v: 'Пока не знаю', shape: 'unknown' }
      ]
    },
    {
      key: 'len',
      title: 'Примерная длина?',
      kind: 'rows',
      options: [
        { v: 'До 2 м',                dim: 'до 2 м' },
        { v: '2–3 м',                 dim: '2–3 м' },
        { v: '3–4 м',                 dim: '3–4 м' },
        { v: 'Больше 4 м',            dim: 'больше 4 м' },
        { v: 'Не знаю, нужен замер',  dim: 'нужен замер' }
      ]
    },
    {
      key: 'facade',
      title: 'Фасады?',
      kind: 'swatch',
      options: [
        { v: 'ЛДСП',          mat: 'var(--mat-ldsp)' },
        { v: 'МДФ в плёнке',  mat: 'var(--mat-mdf)' },
        { v: 'Эмаль',         mat: 'var(--mat-enamel)' },
        { v: 'Пока не знаю, нужна консультация', mat: 'var(--mat-none)' }
      ]
    },
    {
      key: 'when',
      title: 'Когда нужна кухня?',
      kind: 'rows',
      options: [
        { v: 'Как можно скорее' },
        { v: 'В течение месяца' },
        { v: 'Через 2–3 месяца' },
        { v: 'Пока присматриваюсь' }
      ]
    },
    {
      key: 'contact',
      title: 'Куда отправить расчёт?',
      kind: 'form'
    }
  ];

  var state = {};
  var step = 0;

  var quiz = document.getElementById('quiz');
  var body = document.getElementById('quizBody');
  var planBox = document.getElementById('quizPlan');
  var countEl = document.getElementById('quizCount');
  var progress = document.getElementById('quizProgress');
  var backBtn = document.getElementById('quizBack');
  var lastFocus = null;

  /* ------------------------------------------------------- отрисовка ---- */

  function pickedOption(key) {
    var cfg = STEPS.filter(function (s) { return s.key === key; })[0];
    if (!cfg || !cfg.options) return null;
    var chosen = state[key];
    return cfg.options.filter(function (o) { return o.v === chosen; })[0] || null;
  }

  function drawPlan() {
    var shapeOpt = pickedOption('shape');
    var lenOpt = pickedOption('len');
    var facOpt = pickedOption('facade');

    planBox.innerHTML = planSvg({
      shape: shapeOpt ? shapeOpt.shape : null,
      dim: lenOpt ? lenOpt.dim : null,
      mat: facOpt ? facOpt.mat : null
    });
  }

  function drawTop() {
    countEl.textContent = 'Шаг ' + (step + 1) + ' из ' + STEPS.length;
    progress.style.width = ((step + 1) / STEPS.length * 100) + '%';
    backBtn.hidden = step === 0;
  }

  function optionsMarkup(cfg) {
    var html = '';

    if (cfg.kind === 'plan') {
      html += '<div class="q-grid">';
      cfg.options.forEach(function (o) {
        html += '<button class="q-card' + (state[cfg.key] === o.v ? ' is-picked' : '') +
                '" type="button" data-v="' + o.v + '">' +
                planSvg({ shape: o.shape, card: true }) +
                '<span>' + o.v + '</span></button>';
      });
      html += '</div>';
      return html;
    }

    html += '<div class="q-rows">';
    cfg.options.forEach(function (o) {
      var sw = cfg.kind === 'swatch'
        ? '<span class="q-swatch" style="background:' + o.mat + '"></span>'
        : '';
      html += '<button class="q-row' + (state[cfg.key] === o.v ? ' is-picked' : '') +
              '" type="button" data-v="' + o.v + '">' + sw +
              '<span>' + o.v + '</span></button>';
    });
    html += '</div>';
    return html;
  }

  function render() {
    var cfg = STEPS[step];
    drawTop();
    drawPlan();

    var inner = '<div class="q-step"><h2 class="q-title" id="quizStepTitle">' + cfg.title + '</h2>';

    if (cfg.kind === 'form') {
      inner += '' +
        '<form class="q-form" id="quizForm" novalidate>' +
          '<div class="q-field">' +
            '<label class="q-label" for="fName">Как вас зовут</label>' +
            '<input class="q-input" id="fName" name="name" type="text" autocomplete="name" placeholder="Имя" required>' +
          '</div>' +
          '<div class="q-field">' +
            '<label class="q-label" for="fTel">Телефон</label>' +
            '<input class="q-input" id="fTel" name="tel" type="tel" inputmode="tel" autocomplete="tel" placeholder="+7 (___) ___-__-__" required>' +
          '</div>' +
          '<div class="q-field">' +
            '<span class="q-label">Как удобнее связаться</span>' +
            '<div class="q-seg">' +
              '<label><input type="radio" name="way" value="WhatsApp" checked><span>WhatsApp</span></label>' +
              '<label><input type="radio" name="way" value="Звонок"><span>Звонок</span></label>' +
              '<label><input type="radio" name="way" value="Telegram"><span>Telegram</span></label>' +
            '</div>' +
          '</div>' +
          '<label class="q-consent" id="consentWrap">' +
            '<input type="checkbox" id="fConsent" required>' +
            /* УТОЧНИТЬ: ссылка на политику конфиденциальности (этап 2) */
            '<span>Согласен на обработку персональных данных и с <a href="#" target="_blank" rel="noopener">политикой конфиденциальности</a></span>' +
          '</label>' +
          '<p class="q-err" id="quizErr" hidden></p>' +
          '<button class="btn btn-gold btn-block q-submit" type="submit">Получить расчёт</button>' +
        '</form>';
    } else {
      inner += optionsMarkup(cfg);
    }

    inner += '</div>';
    body.innerHTML = inner;
    body.scrollTop = 0;

    var stepEl = body.querySelector('.q-step');
    if (!REDUCED) stepEl.classList.add('is-in');

    if (cfg.kind === 'form') {
      bindForm();
    } else {
      body.querySelectorAll('[data-v]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          choose(cfg.key, btn.getAttribute('data-v'), btn);
        });
      });
    }

    if (step > 0) goal('quiz_step_' + (step + 1));
  }

  function choose(key, value, btn) {
    state[key] = value;
    body.querySelectorAll('[data-v]').forEach(function (b) { b.classList.remove('is-picked'); });
    btn.classList.add('is-picked');
    drawPlan();

    var wait = REDUCED ? 0 : 230;
    setTimeout(function () {
      if (step < STEPS.length - 1) { step++; render(); }
    }, wait);
  }

  /* ------------------------------------------------- телефон и форма ---- */

  function maskTel(raw) {
    var d = raw.replace(/\D/g, '');
    if (d[0] === '8') d = '7' + d.slice(1);
    if (d[0] !== '7') d = '7' + d;
    d = d.slice(0, 11);

    var out = '+7';
    if (d.length > 1) out += ' (' + d.slice(1, 4);
    if (d.length >= 4) out += ')';
    if (d.length > 4) out += ' ' + d.slice(4, 7);
    if (d.length > 7) out += '-' + d.slice(7, 9);
    if (d.length > 9) out += '-' + d.slice(9, 11);
    return out;
  }

  function bindForm() {
    var form = document.getElementById('quizForm');
    var tel = document.getElementById('fTel');
    var name = document.getElementById('fName');
    var consent = document.getElementById('fConsent');
    var consentWrap = document.getElementById('consentWrap');
    var err = document.getElementById('quizErr');

    tel.addEventListener('input', function () {
      var pos = tel.selectionStart === tel.value.length;
      tel.value = maskTel(tel.value);
      if (pos) tel.setSelectionRange(tel.value.length, tel.value.length);
    });
    tel.addEventListener('focus', function () {
      if (!tel.value) tel.value = '+7 (';
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var digits = tel.value.replace(/\D/g, '');
      var bad = [];

      name.classList.toggle('is-bad', name.value.trim().length < 2);
      tel.classList.toggle('is-bad', digits.length !== 11);
      consentWrap.classList.toggle('is-bad', !consent.checked);

      if (name.value.trim().length < 2) bad.push('укажите имя');
      if (digits.length !== 11) bad.push('проверьте телефон');
      if (!consent.checked) bad.push('нужно согласие на обработку данных');

      if (bad.length) {
        err.hidden = false;
        err.textContent = bad.join(', ');
        (name.classList.contains('is-bad') ? name : tel).focus();
        return;
      }

      err.hidden = true;
      state.name = name.value.trim();
      state.tel = tel.value;
      state.way = (form.querySelector('input[name="way"]:checked') || {}).value || 'WhatsApp';

      submit();
    });
  }

  /* ------------------------------------------------------- отправка ---- */

  function leadText() {
    var parts = ['Заявка с сайта.'];
    var kitchen = [];

    if (state.shape)  kitchen.push(state.shape.toLowerCase());
    if (state.len)    kitchen.push(state.len.toLowerCase());
    if (state.facade) kitchen.push('фасады ' + state.facade);
    if (kitchen.length) parts.push('Кухня: ' + kitchen.join(', ') + '.');
    if (state.when)   parts.push('Срок: ' + state.when.toLowerCase() + '.');

    parts.push('Имя: ' + state.name + ', телефон: ' + state.tel + ', связь: ' + state.way + '.');

    var utm = readUtm();
    var src = [];
    if (utm.utm_source) src.push(utm.utm_source);
    if (utm.utm_campaign) src.push(utm.utm_campaign);
    if (src.length) parts.push('Источник: ' + src.join(' / ') + '.');

    return parts.join(' ');
  }

  function submit() {
    var url = 'https://wa.me/' + WA_PHONE + '?text=' + encodeURIComponent(leadText());

    /* открываем WhatsApp в новой вкладке, страница с благодарностью остаётся */
    var a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();

    goal('lead_submit');

    countEl.textContent = 'Заявка отправлена';
    progress.style.width = '100%';
    backBtn.hidden = true;
    planBox.innerHTML = '';

    /* УТОЧНИТЬ: время ответа и рабочие часы */
    body.innerHTML = '' +
      '<div class="q-done">' +
        '<div class="q-done-mark"><svg viewBox="0 0 24 24"><path d="M5 13l4.5 4.5L19 7"/></svg></div>' +
        '<h2>Спасибо!</h2>' +
        '<p>Мы свяжемся с вами в течение 15 минут в рабочее время.</p>' +
        '<a class="btn btn-green btn-block" href="' + url + '" target="_blank" rel="noopener">Открыть переписку в WhatsApp</a>' +
        '<p class="q-small" style="margin-top:12px">Если WhatsApp не открылся сам, нажмите кнопку выше.</p>' +
      '</div>';
  }

  /* ------------------------------------------------ открыть и закрыть --- */

  function openQuiz() {
    lastFocus = document.activeElement;
    state = {};
    step = 0;
    quiz.hidden = false;
    document.body.classList.add('is-locked');
    render();
    requestAnimationFrame(function () { quiz.classList.add('is-on'); });
    goal('quiz_open');

    var sheet = quiz.querySelector('.quiz-sheet');
    sheet.setAttribute('tabindex', '-1');
    sheet.focus({ preventScroll: true });
  }

  function closeQuiz() {
    quiz.classList.remove('is-on');
    document.body.classList.remove('is-locked');
    var wait = REDUCED ? 0 : 240;
    setTimeout(function () { quiz.hidden = true; }, wait);
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }

  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-quiz-open]')) { e.preventDefault(); openQuiz(); }
    else if (e.target.closest('[data-quiz-close]')) { closeQuiz(); }
  });

  backBtn.addEventListener('click', function () {
    if (step > 0) { step--; render(); }
  });

  document.addEventListener('keydown', function (e) {
    if (quiz.hidden) return;

    if (e.key === 'Escape') { closeQuiz(); return; }

    if (e.key === 'Tab') {
      var items = quiz.querySelectorAll('button, a[href], input, [tabindex]:not([tabindex="-1"])');
      var live = Array.prototype.filter.call(items, function (el) {
        return !el.hidden && el.offsetParent !== null;
      });
      if (!live.length) return;
      var first = live[0];
      var last = live[live.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

})();
