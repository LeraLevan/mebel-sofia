/* ==========================================================================
   Мебель София. Интерактив сайта и квиз-калькулятор
   Без зависимостей. Заявка уходит в WhatsApp, ключей и токенов в коде нет
   ========================================================================== */

(function () {
  'use strict';

  var WA_PHONE = '79182328969';
  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------ Метрика */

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

  /* ---------------------------------------------------------- UTM-метки */

  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];

  (function saveUtm() {
    var q = new URLSearchParams(location.search);
    var found = {}, has = false;
    UTM_KEYS.forEach(function (k) {
      var v = q.get(k);
      if (v) { found[k] = v; has = true; }
    });
    if (has) { try { sessionStorage.setItem('sofia_utm', JSON.stringify(found)); } catch (e) {} }
  })();

  function readUtm() {
    try { return JSON.parse(sessionStorage.getItem('sofia_utm') || '{}'); }
    catch (e) { return {}; }
  }

  /* первый экран собирается при открытии страницы */
  document.documentElement.classList.add('is-loaded');

  /* ------------------------------------------- шапка, появление блоков */

  var header = document.getElementById('siteHeader');
  var hero = document.querySelector('.hero');
  var sticky = document.getElementById('stickyCta');

  if ('IntersectionObserver' in window) {
    if (hero) {
      new IntersectionObserver(function (entries) {
        var passed = !entries[0].isIntersecting;
        header.classList.toggle('is-stuck', passed);
        if (sticky) {
          sticky.hidden = false;
          sticky.classList.toggle('is-on', passed);
        }
      }, { rootMargin: '-80% 0px 0px 0px' }).observe(hero);
    }

  }

  /* показываем блоки по мере прокрутки, включая те, что проскочили вверх */
  (function reveals() {
    var left = Array.prototype.slice.call(document.querySelectorAll('.reveal'));

    if (REDUCED || !('requestAnimationFrame' in window)) {
      left.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }

    left.forEach(function (el, i) {
      el.style.transitionDelay = (Math.min(i % 4, 3) * 60) + 'ms';
    });

    var ticking = false;
    function check() {
      ticking = false;
      var limit = window.innerHeight * .92;
      left = left.filter(function (el) {
        if (el.getBoundingClientRect().top > limit) return true;
        el.classList.add('is-in');
        return false;
      });
      if (!left.length) window.removeEventListener('scroll', onScroll);
    }
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(check);
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    check();
  })();

  /* ------------------------------------- ползунок прокрутки со стикером */

  (function scrollMark() {
    var box = document.getElementById('scrollMark');
    if (!box) return;

    var dot = document.getElementById('scrollMarkDot');

    function paint() {
      if (getComputedStyle(box).display === 'none') return;   /* на телефоне скрыт */
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var pos = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      dot.style.transform = 'translateY(' + (pos * (box.clientHeight - dot.offsetHeight)) + 'px)';
    }

    window.addEventListener('scroll', paint, { passive: true });
    window.addEventListener('resize', paint, { passive: true });

    dot.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' });
    });

    paint();
  })();

  /* -------------------------------------------------- кружок связи (FAB) */

  (function contactFab() {
    var fab = document.getElementById('fab');
    if (!fab) return;

    var btn = document.getElementById('fabBtn');
    var menu = document.getElementById('fabMenu');

    function setOpen(open) {
      fab.classList.toggle('is-open', open);
      menu.hidden = !open;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      setOpen(menu.hidden);
    });

    document.addEventListener('click', function (e) {
      if (!menu.hidden && !fab.contains(e.target)) setOpen(false);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !menu.hidden) setOpen(false);
    });

    menu.addEventListener('click', function () { setOpen(false); });
  })();

  /* ------------------------------------------------------ лента отзывов */

  (function reviews() {
    var track = document.getElementById('revTrack');
    if (!track) return;

    var bar = document.getElementById('revProgress');
    var prev = document.getElementById('revPrev');
    var next = document.getElementById('revNext');
    var cards = track.children;

    function step() {
      if (cards.length < 2) return track.clientWidth;
      return cards[1].getBoundingClientRect().left - cards[0].getBoundingClientRect().left;
    }

    function paint() {
      var max = track.scrollWidth - track.clientWidth;
      var share = track.clientWidth / track.scrollWidth;
      var pos = max > 0 ? track.scrollLeft / max : 0;

      bar.style.width = (share * 100) + '%';
      bar.style.transform = 'translateX(' + (pos * (100 / share - 100)) + '%)';

      if (prev) prev.disabled = track.scrollLeft < 8;
      if (next) next.disabled = track.scrollLeft > max - 8;
    }

    function slide(dir) {
      track.scrollBy({ left: dir * step(), behavior: REDUCED ? 'auto' : 'smooth' });
    }

    if (prev) prev.addEventListener('click', function () { slide(-1); });
    if (next) next.addEventListener('click', function () { slide(1); });

    var ticking = false;
    track.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { ticking = false; paint(); });
    }, { passive: true });

    window.addEventListener('resize', paint, { passive: true });

    /* плавный сдвиг ленты своими руками: работает во всех браузерах */
    function tween(from, to, ms, done) {
      var start = Date.now();
      var id = setInterval(function () {
        var k = Math.min(1, (Date.now() - start) / ms);
        track.scrollLeft = from + (to - from) * (k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
        if (k === 1) { clearInterval(id); if (done) done(); }
      }, 16);
    }

    /* при первом появлении лента чуть подаётся вбок: видно, что её листают */
    if (!REDUCED && 'IntersectionObserver' in window) {
      var nudged = false;
      var watcher = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting || nudged) return;
        nudged = true;
        watcher.disconnect();
        setTimeout(function () {
          track.style.scrollSnapType = 'none';     /* иначе прилипание вернёт ленту сразу */
          tween(0, 46, 420, function () {
            setTimeout(function () {
              tween(46, 0, 520, function () { track.style.scrollSnapType = ''; });
            }, 260);
          });
        }, 420);
      }, { threshold: .35 });
      watcher.observe(track);
    }

    /* перетаскивание мышью, чтобы лента листалась и на десктопе */
    var down = false, startX = 0, startLeft = 0, moved = 0;

    track.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch') return;
      down = true; moved = 0;
      startX = e.clientX;
      startLeft = track.scrollLeft;
      track.style.cursor = 'grabbing';
    });

    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - startX;
      moved = Math.abs(dx);
      if (moved > 4) {
        track.style.scrollSnapType = 'none';
        track.scrollLeft = startLeft - dx;
      }
    });

    window.addEventListener('pointerup', function () {
      if (!down) return;
      down = false;
      track.style.cursor = '';
      track.style.scrollSnapType = '';
    });

    paint();
  })();

  /* ================================================= чертежи для квиза */

  /* Прямоугольники и круги в системе координат 140 x 100 */
  var SHAPES = {
    'Кухня': {
      'Прямая':        [[8,8,124,11]],
      'Угловая':       [[8,8,124,11], [8,8,11,58]],
      'П-образная':    [[8,8,124,11], [8,8,11,58], [121,8,11,58]],
      'С островом':    [[8,8,124,11], [48,44,44,16]],
      'Пока не знаю':  [[8,8,124,11,'dash']]
    },
    'Диван': {
      'Прямой':        [[18,32,104,8], [18,40,104,22]],
      'Угловой':       [[18,20,104,8], [18,28,104,22], [18,28,26,52]],
      'Раскладной':    [[18,24,104,8], [18,32,104,22], [18,54,104,20,'dash']],
      'Пока не знаю':  [[18,32,104,30,'dash']]
    },
    'Кровать': {
      'Кровать':             [[36,12,68,76], [41,17,27,12], [72,17,27,12]],
      'Матрас':              [[30,20,80,60], [30,34,80,0], [30,48,80,0], [30,62,80,0]],
      'Кровать с матрасом':  [[36,12,68,76], [41,17,27,12], [72,17,27,12]],
      'Спальный гарнитур':   [[46,20,48,56], [50,24,18,9], [72,24,18,9], [20,20,20,16], [100,20,20,16], [20,82,100,12]]
    },
    'Матрас': {
      'Односпальный 80 на 200':  [[46,14,48,72]],
      'Полуторный 140 на 200':   [[38,14,64,72]],
      'Двуспальный 160 на 200':  [[32,14,76,72]],
      'Нужен свой размер':       [[32,14,76,72,'dash']]
    },
    'Шкафы и комоды': {
      'Шкаф':             [[20,8,100,22]],
      'Комод':            [[44,8,52,18]],
      'Прихожая':         [[8,8,124,18], [8,8,18,52]],
      'Туалетный столик': [[46,8,48,16], {cx:70, cy:40, r:13}]
    },
    'Прихожая': {
      'Шкаф с зеркалом':      [[20,8,100,20]],
      'Вешалка со скамьёй':   [[20,8,100,12], [26,20,54,10]],
      'Шкаф, комод и зеркало':[[14,8,72,20], [92,8,42,16]],
      'Пока не знаю':         [[20,8,100,20,'dash']]
    },
    'Столы и стулья': {
      'Круглый стол':            [{cx:70, cy:50, r:26}, [40,14,16,10], [84,14,16,10], [40,76,16,10], [84,76,16,10]],
      'Прямоугольный стол':      [[38,30,64,40], [44,14,16,10], [78,14,16,10], [44,76,16,10], [78,76,16,10]],
      'Стол и стулья комплектом':[[38,30,64,40], [44,14,16,10], [78,14,16,10], [44,76,16,10], [78,76,16,10], [14,40,16,20], [110,40,16,20]],
      'Пока не знаю':            [[38,30,64,40,'dash']]
    },
    'Детская': {
      'Кровать':          [[40,30,60,46], [45,34,22,10], [71,34,22,10]],
      'Шкаф':             [[20,8,100,22]],
      'Стол':             [[36,8,68,18]],
      'Комната целиком':  [[8,8,44,20], [62,8,70,18], [8,44,38,46], [96,52,36,38]]
    }
  };

  /* Узнаваемые рисунки предметов для первого шага */
  var ICONS = {
    'Кухня':
      '<path class="plan-line" d="M14 58h112v30H14zM52 58v30M90 58v30M10 56h120"/>' +
      '<path class="plan-line" d="M14 14h36v26H14zM90 14h36v26H90zM58 40l5-22h18l5 22z"/>' +
      '<path class="plan-line" d="M44 70h4M58 70h4M96 70h4"/>',
    'Диван':
      '<path class="plan-line" d="M24 36h92v16H24zM16 44h108v22H16zM16 44h10v26H16zM114 44h10v26h-10z"/>' +
      '<path class="plan-line" d="M22 70v6M118 70v6"/>',
    'Кровать':
      '<path class="plan-line" d="M18 24h11v46H18zM29 46h94v16H29zM29 62h94v8H29z"/>' +
      '<path class="plan-line" d="M34 38h24v8H34zM33 70v6M119 70v6"/>',
    'Матрас':
      '<rect class="plan-line" x="18" y="36" width="104" height="30" rx="6"/>' +
      '<path class="plan-line" d="M18 51h104"/>' +
      '<path class="plan-line" d="M40 41v6M62 41v6M84 41v6M104 41v6M40 56v6M62 56v6M84 56v6M104 56v6"/>',
    'Шкафы и комоды':
      '<path class="plan-line" d="M34 12h72v72H34zM70 12v72"/>' +
      '<path class="plan-line" d="M64 46v8M76 46v8M40 84v6M100 84v6"/>',
    'Прихожая':
      '<path class="plan-line" d="M14 12h52v72H14zM40 12v72"/>' +
      '<path class="plan-line" d="M78 12h48v30H78zM78 58h48v26H78z"/>' +
      '<path class="plan-line" d="M34 46v8M46 46v8M90 50v8M102 50v8M114 50v8"/>',
    'Столы и стулья':
      '<path class="plan-line" d="M16 42h108M28 42v34M112 42v34"/>' +
      '<path class="plan-line" d="M36 56h22v20H36zM36 56V30"/>' +
      '<path class="plan-line" d="M82 56h22v20H82zM104 56V30"/>',
    'Детская':
      '<path class="plan-line" d="M24 14v72M116 14v72M24 36h92v10H24zM24 66h92v10H24z"/>' +
      '<path class="plan-line" d="M24 26h92M56 46v20M68 46v20M56 54h12"/>'
  };

  function planSvg(opts) {
    opts = opts || {};

    if (opts.icon && ICONS[opts.icon]) {
      return '<svg viewBox="0 0 140 100" aria-hidden="true">' + ICONS[opts.icon] + '</svg>';
    }

    var items = opts.items || null;
    var g = ['<rect class="plan-wall" x="6" y="6" width="128" height="88" rx="1"/>'];

    if (items) {
      items.forEach(function (it) {
        if (it.r) {
          g.push('<circle class="plan-line" cx="' + it.cx + '" cy="' + it.cy + '" r="' + it.r + '"/>');
          return;
        }
        var dash = it[4] === 'dash' ? ' stroke-dasharray="3 3"' : '';
        if (it[3] === 0) {
          g.push('<path class="plan-line" d="M' + it[0] + ' ' + it[1] + ' h' + it[2] + '"' + dash + '/>');
        } else {
          g.push('<rect class="plan-fill" x="' + it[0] + '" y="' + it[1] + '" width="' + it[2] + '" height="' + it[3] + '" rx="1"' + dash + '/>');
        }
      });
    } else if (!opts.card) {
      g.push('<text class="plan-hint" x="70" y="52" text-anchor="middle">чертёж соберётся по ответам</text>');
    }

    var h = 100;
    if (opts.label) {
      h = 112;
      g.push('<path class="plan-dim" d="M6 104 H134 M6 100.5 V107.5 M134 100.5 V107.5"/>');
      g.push('<rect x="26" y="99" width="88" height="10" style="fill:var(--paper)"/>');
      g.push('<text class="plan-label" x="70" y="106.4" text-anchor="middle">' + opts.label + '</text>');
    }

    return '<svg viewBox="0 0 140 ' + h + '" aria-hidden="true">' + g.join('') + '</svg>';
  }

  /* ======================================================= шаги квиза */

  var CATS = ['Кухня', 'Диван', 'Кровать', 'Матрас', 'Шкафы и комоды', 'Прихожая', 'Столы и стулья', 'Детская'];

  var STEP2 = {
    'Кухня':           { title: 'Какая форма кухни?',        kind: 'plan' },
    'Диван':           { title: 'Какой диван нужен?',        kind: 'plan' },
    'Кровать':         { title: 'Что именно подобрать?',     kind: 'plan' },
    'Матрас':          { title: 'Какой размер матраса?',     kind: 'rows' },
    'Шкафы и комоды':  { title: 'Что нужно сделать?',        kind: 'plan' },
    'Прихожая':        { title: 'Что нужно в прихожую?',     kind: 'plan' },
    'Столы и стулья':  { title: 'Какой стол?',               kind: 'plan' },
    'Детская':         { title: 'Что нужно в детскую?',      kind: 'plan' }
  };

  var STEPS = [
    {
      key: 'cat',
      title: 'Что подбираем?',
      kind: 'plan',
      options: CATS.map(function (c) { return { v: c, icon: c }; })
    },
    { key: 'kind', title: '', kind: 'plan', options: [] },
    {
      key: 'made',
      title: 'Готовая модель или по вашим размерам?',
      kind: 'rows',
      options: [
        { v: 'Готовая модель со склада', note: 'Выйдет дешевле и быстрее' },
        { v: 'По моим размерам',         note: 'Подгоним под нишу и планировку' },
        { v: 'Нужен совет',              note: 'Подскажем, что выгоднее в вашем случае' }
      ]
    },
    {
      key: 'when',
      title: 'Когда нужна мебель?',
      kind: 'rows',
      options: [
        { v: 'Как можно скорее' },
        { v: 'В течение месяца' },
        { v: 'Через 2–3 месяца' },
        { v: 'Пока присматриваюсь' }
      ]
    },
    { key: 'contact', title: 'Куда отправить расчёт?', kind: 'form' }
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

  function stepConfig(i) {
    var cfg = STEPS[i];
    if (cfg.key !== 'kind') return cfg;

    var cat = state.cat || 'Кухня';
    var meta = STEP2[cat];
    return {
      key: 'kind',
      title: meta.title,
      kind: meta.kind,
      options: Object.keys(SHAPES[cat]).map(function (k) {
        return { v: k, items: SHAPES[cat][k] };
      })
    };
  }

  function drawPlan() {
    var cat = state.cat;
    var items = null;

    /* пока не выбрана разновидность, показываем сам предмет, дальше чертёж */
    if (cat && !state.kind) {
      planBox.innerHTML = planSvg({ icon: cat });
      return;
    }
    if (cat && SHAPES[cat][state.kind]) items = SHAPES[cat][state.kind];

    var label = '';
    if (state.made === 'По моим размерам') label = 'по вашим размерам';
    else if (state.made === 'Готовая модель со склада') label = 'готовая модель';
    else if (state.made === 'Нужен совет') label = 'подберём вместе';

    planBox.innerHTML = planSvg({ items: items, label: label });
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
                planSvg({ items: o.items, icon: o.icon, card: true }) +
                '<span>' + o.v + '</span></button>';
      });
      return html + '</div>';
    }

    html += '<div class="q-rows">';
    cfg.options.forEach(function (o) {
      html += '<button class="q-row' + (state[cfg.key] === o.v ? ' is-picked' : '') +
              '" type="button" data-v="' + o.v + '"><span>' + o.v +
              (o.note ? '<span class="q-row-note">' + o.note + '</span>' : '') +
              '</span></button>';
    });
    return html + '</div>';
  }

  function render() {
    var cfg = stepConfig(step);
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
            /* УТОЧНИТЬ: ссылка на политику конфиденциальности */
            '<span>Согласен на обработку персональных данных и с <a href="#" target="_blank" rel="noopener">политикой конфиденциальности</a></span>' +
          '</label>' +
          '<p class="q-err" id="quizErr" hidden></p>' +
          '<button class="btn btn-gold btn-block q-submit" type="submit">Получить расчёт</button>' +
        '</form>';
    } else {
      inner += optionsMarkup(cfg);
    }

    body.innerHTML = inner + '</div>';
    body.scrollTop = 0;

    if (!REDUCED) body.querySelector('.q-step').classList.add('is-in');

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
    if (key === 'cat' && state.cat !== value) state.kind = null;
    state[key] = value;

    body.querySelectorAll('[data-v]').forEach(function (b) { b.classList.remove('is-picked'); });
    btn.classList.add('is-picked');
    drawPlan();

    setTimeout(function () {
      if (step < STEPS.length - 1) { step++; render(); }
    }, REDUCED ? 0 : 230);
  }

  /* -------------------------------------------------- телефон и форма */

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
      var atEnd = tel.selectionStart === tel.value.length;
      tel.value = maskTel(tel.value);
      if (atEnd) tel.setSelectionRange(tel.value.length, tel.value.length);
    });
    tel.addEventListener('focus', function () { if (!tel.value) tel.value = '+7 ('; });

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

  /* ----------------------------------------------------------- заявка */

  function leadText() {
    var parts = ['Заявка с сайта.'];
    var what = [];

    if (state.cat) what.push(state.cat.toLowerCase());
    if (state.kind) what.push(state.kind.toLowerCase());
    if (what.length) parts.push('Нужно: ' + what.join(', ') + '.');
    if (state.made) parts.push(state.made + '.');
    if (state.when) parts.push('Срок: ' + state.when.toLowerCase() + '.');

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

    var a = document.createElement('a');
    a.href = url; a.target = '_blank'; a.rel = 'noopener';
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

  /* ------------------------------------------------ открыть и закрыть */

  function openQuiz(cat) {
    lastFocus = document.activeElement;
    state = {};
    step = 0;

    if (cat && SHAPES[cat]) { state.cat = cat; step = 1; }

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
    setTimeout(function () { quiz.hidden = true; }, REDUCED ? 0 : 240);
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }

  document.addEventListener('click', function (e) {
    var opener = e.target.closest('[data-quiz-open]');
    if (opener) {
      e.preventDefault();
      openQuiz(opener.getAttribute('data-cat'));
      return;
    }
    if (e.target.closest('[data-quiz-close]')) closeQuiz();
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
      var first = live[0], last = live[live.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

})();
