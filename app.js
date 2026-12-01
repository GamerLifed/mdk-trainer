'use strict';
/* Тренажёр МДК 02.02 — одностраничное приложение без зависимостей */

var TICKET = 50, TOTAL = 356, MIN_SPAN = 50;
var LETTERS = ['а', 'б', 'в', 'г', 'д'];
var THEMES = [
  { id: 'white', name: 'Белая', note: 'светлый фон', bg: '#FFFFFF', fg: '#12161B', bar: '#FFFFFF' },
  { id: 'book', name: 'Книжная', note: 'бумага, засечки', bg: '#F2E8D3', fg: '#3A2918', bar: '#F2E8D3' },
  { id: 'dark', name: 'Тёмная', note: 'тёмно-серый фон', bg: '#1F2226', fg: '#E7E9EC', bar: '#1F2226' },
  { id: 'night', name: 'Ночная', note: 'перед сном', bg: '#000000', fg: '#C8B697', bar: '#000000' }
];

var Q = [];          // вопросы из questions.json
var app = document.getElementById('app');
var ui = { select: false, chosen: {}, query: '', openId: null };

/* ---------- хранилище ---------- */
function load(key, def) {
  try { var v = localStorage.getItem(key); return v == null ? def : JSON.parse(v); } catch (e) { return def; }
}
function save(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
}
function drop(key) { try { localStorage.removeItem(key); } catch (e) {} }

var settings = {
  get mode() { return load('mdk.mode', 'exam'); },
  set mode(v) { save('mdk.mode', v); },
  get range() {
    var r = load('mdk.range', [1, 100]);
    if (!Array.isArray(r) || r[1] - r[0] + 1 < MIN_SPAN) r = [1, 100];
    return r;
  },
  set range(v) { save('mdk.range', v); }
};
function attempts() { var a = load('mdk.attempts', []); return Array.isArray(a) ? a : []; }
function saveAttempts(a) {
  a.sort(function (x, y) { return y.date < x.date ? -1 : y.date > x.date ? 1 : 0; });
  return save('mdk.attempts', a);
}

/* ---------- утилиты ---------- */
function esc(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function shuffle(arr) {
  var a = arr.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}
function range(a, b) { var r = []; for (var i = a; i <= b; i++) r.push(i); return r; }
function grade(score) { return score >= 47 ? 5 : score >= 42 ? 4 : score >= 36 ? 3 : 2; }
function gradeWord(g) { return { 5: 'отлично', 4: 'хорошо', 3: 'удовлетворительно', 2: 'не сдано' }[g]; }
function fmtDate(iso) {
  var d = new Date(iso);
  return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }) + ', ' +
    d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}
function plural(n, one, few, many) {
  var m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}
function norm(s) { return s.toLowerCase().replace(/ё/g, 'е'); }
function q(n) { return Q[n - 1]; }
function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }

var ICON = {
  theme: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  chev: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>'
};

/* ---------- тема ---------- */
function currentTheme() { return document.documentElement.getAttribute('data-theme') || 'white'; }
function applyTheme(id) {
  document.documentElement.setAttribute('data-theme', id);
  var t = THEMES.filter(function (x) { return x.id === id; })[0] || THEMES[0];
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', t.bar);
}
function openThemes() {
  var cur = currentTheme();
  var back = document.createElement('div');
  back.className = 'sheet-back';
  back.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-label="Тема оформления">' +
    '<h3>Тема оформления</h3><div class="themes">' +
    THEMES.map(function (t) {
      return '<button class="theme-opt" data-theme-id="' + t.id + '" aria-pressed="' + (t.id === cur) + '" style="background:' + t.bg + ';color:' + t.fg + ';border-color:' + (t.id === cur ? '' : 'rgba(127,127,127,.35)') + '">' +
        '<b>' + t.name + '</b><small>' + t.note + '</small></button>';
    }).join('') +
    '</div><button class="btn" data-close>Готово</button></div>';
  document.body.appendChild(back);
  back.addEventListener('click', function (e) {
    var b = e.target.closest('[data-theme-id]');
    if (b) {
      applyTheme(b.dataset.themeId);
      save('mdk.theme', b.dataset.themeId);
      back.remove(); openThemes(); return;
    }
    if (e.target === back || e.target.closest('[data-close]')) back.remove();
  });
  var first = back.querySelector('[aria-pressed="true"]'); if (first) first.focus();
}

/* ---------- билет ---------- */
function getTicket() { return load('mdk.current', null); }
function setTicket(t) { save('mdk.current', t); }

function newTicket(from, to) {
  var cur = getTicket();
  if (cur && cur.items.some(function (i) { return i.pick != null; }) &&
      !confirm('Начать новый билет? Незаконченный билет будет сброшен.')) return;
  var pool = shuffle(range(from, to)).slice(0, TICKET);
  var t = {
    id: Date.now().toString(36),
    mode: settings.mode,
    src: from === 1 && to === TOTAL ? 'all' : 'range',
    range: [from, to],
    idx: 0,
    items: pool.map(function (n) {
      return { n: n, order: shuffle(range(0, q(n).a.length - 1)), pick: null };
    })
  };
  setTicket(t);
  go('#/ticket');
}

function renderTicket() {
  var t = getTicket();
  if (!t) return go('#/');
  var it = t.items[t.idx], item = q(it.n), train = t.mode === 'train';
  var answered = t.items.filter(function (i) { return i.pick != null; }).length;
  var locked = train && it.pick != null;

  var cells = t.items.map(function (i, k) {
    var cls = 'cell';
    if (i.pick != null) cls += train ? (i.pick === q(i.n).c ? ' ok' : ' bad') : ' done';
    if (k === t.idx) cls += ' cur';
    return '<button class="' + cls + '" data-jump="' + k + '" aria-label="Вопрос ' + (k + 1) + (i.pick != null ? ', есть ответ' : '') + '">' + (k + 1) + '</button>';
  }).join('');

  var opts = it.order.map(function (oi, k) {
    var cls = 'opt';
    if (locked) {
      if (oi === item.c) cls += ' ok';
      else if (oi === it.pick) cls += ' bad';
    } else if (oi === it.pick) cls += ' picked';
    return '<button class="' + cls + '" data-pick="' + oi + '"' + (locked ? ' disabled' : '') + '>' +
      '<span class="l">' + LETTERS[k] + '</span><span class="t">' + esc(item.a[oi]) + '</span></button>';
  }).join('');

  var verdict = '';
  if (locked) verdict = it.pick === item.c ? '<p class="verdict ok">Верно</p>' : '<p class="verdict bad">Неверно</p>';

  var last = t.idx === t.items.length - 1;
  app.innerHTML =
    '<div class="t-bar">' +
      '<button class="icon-btn" data-act="exit" aria-label="В меню">' + ICON.back + '</button>' +
      '<div class="t-count">Вопрос ' + (t.idx + 1) + ' из ' + t.items.length +
        '<small>' + (train ? 'Тренировка' : 'Экзамен') + ' · отвечено ' + answered + '</small></div>' +
      '<button class="btn btn-ghost" data-act="finish">Завершить</button>' +
    '</div>' +
    '<nav class="sheet-grid" aria-label="Вопросы билета">' + cells + '</nav>' +
    '<p class="q-num">Вопрос № ' + item.n + ' из оценочных материалов</p>' +
    '<h2 class="q-text">' + esc(item.q) + '</h2>' +
    '<div class="opts">' + opts + '</div>' + verdict +
    '<div class="t-nav">' +
      '<button class="btn" data-act="prev"' + (t.idx === 0 ? ' disabled' : '') + '>Назад</button>' +
      (last ? '<button class="btn btn-primary" data-act="finish">Завершить билет</button>'
            : '<button class="btn btn-primary" data-act="next">Далее</button>') +
    '</div>';

  app.onclick = function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return;
    var tt = getTicket(); if (!tt) return;
    if (b.dataset.pick != null) {
      tt.items[tt.idx].pick = +b.dataset.pick;
      setTicket(tt); renderTicket(); return;
    }
    if (b.dataset.jump != null) { tt.idx = +b.dataset.jump; setTicket(tt); renderTicket(); scrollTo(0, 0); return; }
    var act = b.dataset.act;
    if (act === 'prev' && tt.idx > 0) { tt.idx--; setTicket(tt); renderTicket(); scrollTo(0, 0); }
    if (act === 'next' && tt.idx < tt.items.length - 1) { tt.idx++; setTicket(tt); renderTicket(); scrollTo(0, 0); }
    if (act === 'exit') go('#/');
    if (act === 'finish') finishTicket();
  };
}

function finishTicket() {
  var t = getTicket(); if (!t) return;
  var skipped = t.items.filter(function (i) { return i.pick == null; }).length;
  var msg = skipped
    ? 'Без ответа ' + skipped + ' ' + plural(skipped, 'вопрос', 'вопроса', 'вопросов') + ' — они засчитаются как ошибки. Завершить билет?'
    : 'Завершить билет и посмотреть результат?';
  if (!confirm(msg)) return;
  var wrong = [], score = 0;
  t.items.forEach(function (i) {
    if (i.pick === q(i.n).c) score++;
    else wrong.push({ n: i.n, pick: i.pick });
  });
  var at = {
    id: t.id, date: new Date().toISOString(), mode: t.mode, src: t.src, range: t.range,
    score: score, total: t.items.length, grade: grade(score), wrong: wrong
  };
  var list = attempts().filter(function (a) { return a.id !== at.id; });
  list.push(at);
  var ok = saveAttempts(list);
  drop('mdk.current');
  if (!ok) alert('Не удалось сохранить попытку в памяти телефона. Результат показан, но в «Ошибки» не попадёт.');
  window.__lastAttempt = at;
  go('#/result/' + at.id);
}

/* ---------- блок ошибок ---------- */
function mistakesHtml(at) {
  if (!at.wrong.length) return '<p class="clean">Без ошибок — все ' + at.total + ' верно.</p>';
  return at.wrong.map(function (w) {
    var item = q(w.n);
    var picked = w.pick == null
      ? '<div class="ans skip"><b>Ваш ответ:</b><span>не отвечен</span></div>'
      : '<div class="ans bad"><b>Ваш ответ:</b><span>' + esc(item.a[w.pick]) + '</span></div>';
    return '<div class="mistake"><p class="q-num">№ ' + item.n + '</p><p class="mq">' + esc(item.q) + '</p>' +
      picked + '<div class="ans ok"><b>Верно:</b><span>' + esc(item.a[item.c]) + '</span></div></div>';
  }).join('');
}
function attemptLabel(at) {
  return (at.mode === 'train' ? 'Тренировка' : 'Экзамен') + ', ' +
    (at.src === 'all' ? 'все вопросы' : 'вопросы ' + at.range[0] + '–' + at.range[1]);
}

/* ---------- итог ---------- */
function renderResult(id) {
  var at = attempts().filter(function (a) { return a.id === id; })[0] ||
    (window.__lastAttempt && window.__lastAttempt.id === id ? window.__lastAttempt : null);
  if (!at) return go('#/');
  var n = at.wrong.length;
  app.innerHTML =
    '<div class="bar"><button class="icon-btn" data-go="#/" aria-label="В меню">' + ICON.back + '</button><h2>Результат</h2></div>' +
    '<section class="result-head">' +
      '<div class="grade g' + at.grade + '">' + at.grade + '</div>' +
      '<div class="score">' + at.score + ' из ' + at.total + ' — ' + gradeWord(at.grade) + '</div>' +
      '<p>' + attemptLabel(at) + '</p>' +
    '</section>' +
    '<h3 style="margin-bottom:6px">' + (n ? 'Ошибки: ' + n : 'Ошибок нет') + '</h3>' +
    mistakesHtml(at) +
    '<div class="result-actions">' +
      '<button class="btn btn-primary" data-again>Ещё билет</button>' +
      '<button class="btn" data-go="#/">В меню</button>' +
    '</div>';
  app.onclick = function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.go) go(b.dataset.go);
    if (b.hasAttribute('data-again')) {
      settings.mode = at.mode;
      newTicket(at.src === 'all' ? 1 : at.range[0], at.src === 'all' ? TOTAL : at.range[1]);
    }
  };
}

/* ---------- меню ---------- */
function renderMenu() {
  var r = settings.range, mode = settings.mode, cur = getTicket();
  var list = attempts(), last = list[0];

  var cont = '';
  if (cur) {
    var done = cur.items.filter(function (i) { return i.pick != null; }).length;
    cont = '<div class="menu-block"><button class="big-btn" data-act="continue"><strong>Продолжить билет</strong>' +
      '<span>' + (cur.mode === 'train' ? 'Тренировка' : 'Экзамен') + ', отвечено ' + done + ' из ' + cur.items.length + '</span></button></div>';
  }

  var lastHtml = '';
  if (last) {
    var preview = last.wrong.slice(0, 3).map(function (w) {
      var item = q(w.n);
      return '<li><b>№ ' + item.n + '.</b> ' + esc(item.q) + '</li>';
    }).join('');
    lastHtml = '<section class="last"><h3>Последняя попытка · ' + fmtDate(last.date) + '</h3>' +
      '<div class="last-score"><span class="grade g' + last.grade + '">' + last.grade + '</span>' +
      '<span><b>' + last.score + ' из ' + last.total + '</b><br><span class="muted">' +
      (last.wrong.length ? last.wrong.length + ' ' + plural(last.wrong.length, 'ошибка', 'ошибки', 'ошибок') : 'без ошибок') +
      '</span></span></div>' +
      (preview ? '<ul class="last-list">' + preview + '</ul>' : '') +
      (last.wrong.length ? '<button class="linkish" data-go="#/errors/' + last.id + '">Разобрать ошибки</button>' : '') +
      '</section>';
  }

  app.innerHTML =
    '<header class="masthead"><div><h1>МДК<br>02.02</h1>' +
      '<p>Тренажёр к экзамену: обследование и лечение пациентов хирургического профиля</p></div>' +
      '<button class="icon-btn" data-act="theme" aria-label="Тема оформления">' + ICON.theme + '</button></header>' +
    cont +
    '<div class="menu-block"><button class="big-btn primary" data-act="all"><strong>Экзаменационный билет</strong>' +
      '<span>50 случайных из всех 356 вопросов</span></button></div>' +
    '<div class="menu-block range-card">' +
      '<div class="range-head"><strong>Билет из выбранных вопросов</strong><span class="muted" id="span"></span></div>' +
      '<div class="dual"><div class="track"></div><div class="fill" id="fill"></div>' +
        '<input type="range" id="rA" min="1" max="' + TOTAL + '" value="' + r[0] + '" aria-label="С вопроса">' +
        '<input type="range" id="rB" min="1" max="' + TOTAL + '" value="' + r[1] + '" aria-label="По вопрос"></div>' +
      '<div class="range-fields"><label for="nA">с</label><input class="num" id="nA" type="number" inputmode="numeric" min="1" max="' + TOTAL + '" value="' + r[0] + '">' +
        '<label for="nB">по</label><input class="num" id="nB" type="number" inputmode="numeric" min="1" max="' + TOTAL + '" value="' + r[1] + '"></div>' +
      '<button class="big-btn" data-act="range"><strong>Начать билет</strong><span id="rangeNote"></span></button>' +
    '</div>' +
    '<div class="menu-block"><div class="seg" role="group" aria-label="Режим">' +
      '<button data-mode="exam" aria-pressed="' + (mode === 'exam') + '">Экзамен</button>' +
      '<button data-mode="train" aria-pressed="' + (mode === 'train') + '">Тренировка</button></div>' +
      '<p class="seg-note" id="modeNote"></p></div>' +
    '<div class="menu-block row2">' +
      '<button class="big-btn" data-go="#/materials"><strong>Оценочные материалы</strong><span>все ответы, поиск</span></button>' +
      '<button class="big-btn" data-go="#/errors"><strong>Ошибки</strong><span>' +
        (list.length ? list.length + ' ' + plural(list.length, 'попытка', 'попытки', 'попыток') : 'пока пусто') + '</span></button>' +
    '</div>' + lastHtml;

  var rA = document.getElementById('rA'), rB = document.getElementById('rB');
  var nA = document.getElementById('nA'), nB = document.getElementById('nB');
  function paint() {
    var a = +rA.value, b = +rB.value;
    var fill = document.getElementById('fill');
    // позиция с учётом того, что центр бегунка ходит в пределах [14px; 100%-14px]
    fill.style.left = 'calc(14px + (100% - 28px) * ' + ((a - 1) / (TOTAL - 1)) + ')';
    fill.style.right = 'calc(14px + (100% - 28px) * ' + (1 - (b - 1) / (TOTAL - 1)) + ')';
    document.getElementById('span').textContent = (b - a + 1) + ' ' + plural(b - a + 1, 'вопрос', 'вопроса', 'вопросов');
    document.getElementById('rangeNote').textContent = '50 случайных из вопросов ' + a + '–' + b;
    settings.range = [a, b];
  }
  function fromSlider(which) {
    var a = +rA.value, b = +rB.value;
    if (b - a + 1 < MIN_SPAN) {
      if (which === 'a') { a = Math.min(a, TOTAL - MIN_SPAN + 1); b = a + MIN_SPAN - 1; }
      else { b = Math.max(b, MIN_SPAN); a = b - MIN_SPAN + 1; }
    }
    rA.value = a; rB.value = b; nA.value = a; nB.value = b;
    // верхний бегунок поверх, чтобы у края можно было взять нужный
    rA.style.zIndex = a > TOTAL - MIN_SPAN ? 3 : 1;
    paint();
  }
  function fromNumber(which) {
    var a = Math.round(+nA.value) || 1, b = Math.round(+nB.value) || TOTAL;
    a = Math.max(1, Math.min(TOTAL, a)); b = Math.max(1, Math.min(TOTAL, b));
    rA.value = a; rB.value = b; fromSlider(which);
  }
  rA.oninput = function () { fromSlider('a'); };
  rB.oninput = function () { fromSlider('b'); };
  nA.onchange = function () { fromNumber('a'); };
  nB.onchange = function () { fromNumber('b'); };
  fromSlider('a');

  function modeNote() {
    document.getElementById('modeNote').textContent = settings.mode === 'train'
      ? 'После каждого ответа сразу видно, верно или нет.'
      : 'Без подсказок, результат — в конце билета.';
  }
  modeNote();

  app.onclick = function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.go) return go(b.dataset.go);
    if (b.dataset.mode) {
      settings.mode = b.dataset.mode;
      app.querySelectorAll('[data-mode]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      modeNote(); return;
    }
    var act = b.dataset.act;
    if (act === 'theme') openThemes();
    if (act === 'all') newTicket(1, TOTAL);
    if (act === 'range') newTicket(+rA.value, +rB.value);
    if (act === 'continue') go('#/ticket');
  };
}

/* ---------- оценочные материалы ---------- */
function renderMaterials() {
  app.innerHTML =
    '<div class="bar"><button class="icon-btn" data-go="#/" aria-label="В меню">' + ICON.back + '</button><h2>Оценочные материалы</h2></div>' +
    '<div class="search"><input type="search" id="s" placeholder="Поиск: слово или номер вопроса" value="' + esc(ui.query) + '" autocomplete="off">' +
    '<small id="found"></small></div><div id="list"></div>';
  var input = document.getElementById('s'), listEl = document.getElementById('list');

  function hl(text, terms) {
    var s = esc(text);
    if (!terms.length) return s;
    // подсветка без учёта регистра и ё/е: ищем в нормализованной строке, режем исходную
    var src = text, n = norm(src), marks = [];
    terms.forEach(function (t) {
      var i = 0;
      while ((i = n.indexOf(t, i)) !== -1) { marks.push([i, i + t.length]); i += t.length; }
    });
    if (!marks.length) return s;
    marks.sort(function (a, b) { return a[0] - b[0]; });
    var out = '', pos = 0;
    marks.forEach(function (m) {
      if (m[0] < pos) return;
      out += esc(src.slice(pos, m[0])) + '<mark>' + esc(src.slice(m[0], m[1])) + '</mark>';
      pos = m[1];
    });
    return out + esc(src.slice(pos));
  }

  function draw() {
    var raw = input.value.trim(); ui.query = input.value;
    var res = Q, terms = [];
    if (/^\d+$/.test(raw)) {
      res = Q.filter(function (x) { return String(x.n) === raw; });
    } else if (raw) {
      terms = norm(raw).split(/\s+/).filter(Boolean);
      res = Q.filter(function (x) {
        var hay = norm(x.q + ' ' + x.a.join(' '));
        return terms.every(function (t) { return hay.indexOf(t) !== -1; });
      });
    }
    document.getElementById('found').textContent = raw
      ? (res.length ? 'Найдено: ' + res.length : 'Ничего не найдено. Попробуйте другое слово или номер от 1 до 356.')
      : 'Всего вопросов: ' + Q.length;
    listEl.innerHTML = res.map(function (x) {
      return '<article class="mat"><p class="q-num">№ ' + x.n + '</p><p class="mq">' + hl(x.q, terms) + '</p><ol>' +
        x.a.map(function (a, i) {
          return '<li' + (i === x.c ? ' class="right"' : '') + '><span>' + LETTERS[i] + ')</span>' + hl(a, terms) + '</li>';
        }).join('') + '</ol></article>';
    }).join('');
  }
  var timer;
  input.oninput = function () { clearTimeout(timer); timer = setTimeout(draw, 120); };
  draw();
  app.onclick = function (e) { var b = e.target.closest('button'); if (b && b.dataset.go) go(b.dataset.go); };
}

/* ---------- ошибки ---------- */
function renderErrors(openId) {
  var list = attempts();
  var sel = ui.select;
  var count = Object.keys(ui.chosen).filter(function (k) { return ui.chosen[k]; }).length;

  var head = '<div class="bar"><button class="icon-btn" data-go="#/" aria-label="В меню">' + ICON.back + '</button><h2>Ошибки</h2>' +
    (list.length && !sel ? '<button class="btn btn-ghost" data-act="select">Выбрать</button>' : '') + '</div>';

  if (!list.length) {
    app.innerHTML = head + '<div class="empty"><p>Здесь появятся результаты билетов и разбор ошибок.</p>' +
      '<button class="btn btn-primary" data-go="#/">Пройти билет</button></div>';
  } else {
    var blocks = list.map(function (at) {
      var meta = '<span class="grade g' + at.grade + '">' + at.grade + '</span>' +
        '<span class="meta"><b>' + fmtDate(at.date) + '</b><span>' + at.score + ' из ' + at.total + ' · ' +
        (at.wrong.length ? at.wrong.length + ' ' + plural(at.wrong.length, 'ошибка', 'ошибки', 'ошибок') : '<span class="tag-clean">без ошибок</span>') +
        ' · ' + (at.mode === 'train' ? 'тренировка' : 'экзамен') + '</span></span>';
      if (sel) {
        var on = !!ui.chosen[at.id];
        return '<div class="attempt' + (on ? ' sel' : '') + '"><label class="attempt-row">' +
          '<input type="checkbox" data-pick-at="' + at.id + '"' + (on ? ' checked' : '') + '>' + meta + '</label></div>';
      }
      return '<details class="attempt"' + (openId === at.id ? ' open' : '') + ' id="at-' + at.id + '"><summary>' + meta +
        '<span class="chev">' + ICON.chev + '</span></summary><div class="body"><p class="muted" style="margin:10px 0 0;font-size:.88rem">' +
        attemptLabel(at) + '</p>' + mistakesHtml(at) + '</div></details>';
    }).join('');

    var tools = sel
      ? '<div class="sel-tools"><button class="linkish" data-act="all">' + (count === list.length ? 'Снять все' : 'Выбрать все') + '</button>' +
        '<span class="muted">Выбрано: ' + count + '</span></div>'
      : '';
    var bar = sel
      ? '<div class="sel-bar"><button class="btn" data-act="cancel">Отмена</button>' +
        '<button class="btn btn-danger" data-act="delete"' + (count ? '' : ' disabled') + '>Удалить (' + count + ')</button></div>'
      : '';
    app.innerHTML = head + tools + blocks + bar;
    if (openId && !sel) {
      var el = document.getElementById('at-' + openId);
      if (el) el.scrollIntoView({ block: 'start' });
    }
  }

  app.onchange = function (e) {
    var c = e.target.closest('[data-pick-at]'); if (!c) return;
    ui.chosen[c.dataset.pickAt] = c.checked;
    renderErrors();
  };
  app.onclick = function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.go) { ui.select = false; ui.chosen = {}; return go(b.dataset.go); }
    var act = b.dataset.act;
    if (act === 'select') { ui.select = true; ui.chosen = {}; renderErrors(); }
    if (act === 'cancel') { ui.select = false; ui.chosen = {}; renderErrors(); }
    if (act === 'all') {
      var all = count !== list.length;
      ui.chosen = {};
      if (all) list.forEach(function (a) { ui.chosen[a.id] = true; });
      renderErrors();
    }
    if (act === 'delete' && count) {
      if (!confirm('Удалить ' + count + ' ' + plural(count, 'попытку', 'попытки', 'попыток') + '? Это нельзя отменить.')) return;
      saveAttempts(list.filter(function (a) { return !ui.chosen[a.id]; }));
      ui.select = false; ui.chosen = {};
      renderErrors();
    }
  };
}

/* ---------- роутер ---------- */
function render() {
  app.onclick = null; app.onchange = null;
  var h = location.hash.replace(/^#\/?/, '').split('/');
  if (h[0] !== 'errors') { ui.select = false; ui.chosen = {}; }
  switch (h[0]) {
    case 'ticket': renderTicket(); break;
    case 'result': renderResult(h[1]); break;
    case 'materials': renderMaterials(); break;
    case 'errors': renderErrors(h[1]); break;
    default: renderMenu();
  }
  if (h[0] !== 'errors' || !h[1]) window.scrollTo(0, 0);
}

applyTheme(currentTheme());
fetch('questions.json')
  .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then(function (data) { Q = data; window.addEventListener('hashchange', render); render(); })
  .catch(function () {
    app.innerHTML = '<div class="empty"><p>Не удалось загрузить вопросы. Откройте приложение один раз с интернетом — дальше оно будет работать без него.</p>' +
      '<button class="btn btn-primary" onclick="location.reload()">Обновить</button></div>';
  });

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
}
