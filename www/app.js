(function () {
  'use strict';

  var KEY = 'ediary_v1';
  var DEFAULT_BELLS = [
    '08:00-08:40', '08:50-09:30', '09:40-10:20', '10:35-11:15', '11:30-12:10',
    '12:25-13:05', '13:15-13:55', '14:05-14:45', '14:55-15:35', '15:45-16:25'
  ];
  var TITLES = {
    schedule: 'Расписание', grades: 'Оценки', homework: 'Домашние задания',
    settings: 'Ещё'
  };
  var NOTIF_GRADES = 7301;
  var NOTIF_HW = 7302;
  var NOTIF_SCHED = 7303;
  var NOTIF_LESSON = 7400;
  var NOTIF_LESSON_MAX = 99;
  function defaultSettings() {
    return {
      hideCircles: false, notifications: false,
      themeMode: 'system', lightTheme: 'light', darkTheme: 'dark', glass: false,
      layout: 'classic',
      widgetTheme: 'app',
      lessonReminders: false, lessonMinutes: 10,
      hiddenSubjects: []
    };
  }
  // ---------- темы оформления ----------
  // светлая и тёмная темы выбираются по отдельности; режим — система / светлая / тёмная;
  // «жидкое стекло» — отдельный эффект-переключатель поверх любой темы
  var LIGHT_THEMES = [
    { id: 'light', name: 'Светлая', sw: { bg: '#f2f5fa', card: '#ffffff', accent: '#2b59d9' } },
    { id: 'warm', name: 'Тёплая', hint: 'для глаз', sw: { bg: '#f5ead2', card: '#fff9ec', accent: '#b06f11' } },
    { id: 'forest', name: 'Лесная', sw: { bg: '#e9f3ea', card: '#ffffff', accent: '#1f7a4d' } },
    { id: 'ocean', name: 'Океан', sw: { bg: '#e6f3f8', card: '#ffffff', accent: '#0077b6' } },
    { id: 'sunset', name: 'Закат', sw: { bg: '#fdeee3', card: '#fffaf5', accent: '#c2410c' } },
    { id: 'lavender', name: 'Лаванда', sw: { bg: '#f1ecfa', card: '#ffffff', accent: '#6d4cbb' } },
    { id: 'mint', name: 'Мята', sw: { bg: '#e8f7f1', card: '#ffffff', accent: '#0f8a66' } }
  ];
  var DARK_THEMES = [
    { id: 'dark', name: 'Тёмная', sw: { bg: '#0b0f16', card: '#141a24', accent: '#6f96ff' } },
    { id: 'nightblue', name: 'Ночная синяя', sw: { bg: '#06142a', card: '#0d2444', accent: '#4fa8ff' } },
    { id: 'graphite', name: 'Графит', sw: { bg: '#0f1114', card: '#1b1f25', accent: '#b9c6d8' } },
    { id: 'vice', name: 'Вайс-Сити', hint: 'GTA 6', sw: { bg: '#170c30', card: '#241548', accent: '#ff4fa3' } },
    { id: 'emerald', name: 'Изумруд', sw: { bg: '#06130e', card: '#0c231a', accent: '#34d399' } },
    { id: 'obsidian', name: 'Обсидиан', hint: 'AMOLED', sw: { bg: '#000000', card: '#101014', accent: '#8b5cf6' } },
    { id: 'cocoa', name: 'Какао', sw: { bg: '#17110d', card: '#261c15', accent: '#e0a458' } }
  ];
  function normHex(v, fb) {
    return /^#[0-9a-fA-F]{6}$/.test(String(v || '')) ? String(v) : fb;
  }
  function mixHex(a, b, p) {
    var pa = [parseInt(a.slice(1, 3), 16), parseInt(a.slice(3, 5), 16), parseInt(a.slice(5, 7), 16)];
    var pb = [parseInt(b.slice(1, 3), 16), parseInt(b.slice(3, 5), 16), parseInt(b.slice(5, 7), 16)];
    var out = '#';
    for (var i = 0; i < 3; i++) {
      var n = Math.round(pa[i] + (pb[i] - pa[i]) * p);
      out += (n < 16 ? '0' : '') + n.toString(16);
    }
    return out;
  }
  function rgbaHex(hex, a) {
    return 'rgba(' + parseInt(hex.slice(1, 3), 16) + ', ' + parseInt(hex.slice(3, 5), 16) + ', ' + parseInt(hex.slice(5, 7), 16) + ', ' + a + ')';
  }
  function lumHex(hex) {
    var r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function buildCustomTheme(name, dark, bg, card, text, accent) {
    bg = normHex(bg, dark ? '#0b0f16' : '#f2f5fa');
    card = normHex(card, dark ? '#141a24' : '#ffffff');
    text = normHex(text, dark ? '#e8eef8' : '#0f1729');
    accent = normHex(accent, '#2b59d9');
    var isDark = !!dark;
    var vars = {
      bg: bg,
      bg2: mixHex(bg, isDark ? '#ffffff' : '#000000', isDark ? 0.05 : 0.04),
      card: card,
      text: text,
      muted: mixHex(text, bg, 0.35),
      line: mixHex(card, text, isDark ? 0.18 : 0.12),
      accent: accent,
      accent2: mixHex(accent, '#ffffff', 0.22),
      accentSoft: rgbaHex(accent, isDark ? 0.18 : 0.12),
      accentText: lumHex(accent) > 0.6 ? '#111111' : '#ffffff',
      shadow: isDark ? '0 1px 2px rgba(0, 0, 0, .45), 0 12px 28px -16px rgba(0, 0, 0, .7)' : '0 1px 2px rgba(15, 23, 41, .05), 0 10px 24px -14px rgba(15, 23, 41, .22)'
    };
    return { id: 'custom_' + uid(), name: name, dark: isDark, sw: { bg: bg, card: card, accent: accent }, vars: vars };
  }
  function customList() {
    return (typeof state !== 'undefined' && state && Array.isArray(state.customThemes)) ? state.customThemes : [];
  }
  function allLightThemes(list) {
    return LIGHT_THEMES.concat((list || customList()).filter(function (t) { return !t.dark; }));
  }
  function allDarkThemes(list) {
    return DARK_THEMES.concat((list || customList()).filter(function (t) { return !!t.dark; }));
  }
  function themeById(id) {
    var all = LIGHT_THEMES.concat(DARK_THEMES, customList());
    for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return LIGHT_THEMES[0];
  }
  function isLightThemeId(id, list) {
    if (LIGHT_THEMES.some(function (t) { return t.id === id; })) return true;
    return (list || customList()).some(function (t) { return !t.dark && t.id === id; });
  }
  function isDarkThemeId(id, list) {
    if (DARK_THEMES.some(function (t) { return t.id === id; })) return true;
    return (list || customList()).some(function (t) { return !!t.dark && t.id === id; });
  }

  // ---------- данные ----------
  function blank() {
    return {
      myCls: '', lessons: [], bells: DEFAULT_BELLS.slice(),
      grades: [], homework: [], library: [], rooms: {}, seeded: false, sgo: null,
      sgoCreds: null, onboarded: false, diary: 'sgo',
      customThemes: [],
      seen: { grades: [], hw: [] },
      settings: defaultSettings()
    };
  }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (s && typeof s === 'object') {
        var out = Object.assign(blank(), s);
        out.settings = Object.assign(defaultSettings(), s.settings || {});
        // миграция старой настройки theme (одна тема из списка) на режим + светлую/тёмную + стекло
        var stg = out.settings;
        delete stg.skin; delete stg.accent; delete stg.radius; delete stg.compact; delete stg.animations;
        if (!Array.isArray(out.customThemes)) out.customThemes = [];
        out.customThemes = out.customThemes.filter(function (t) {
          return t && typeof t.id === 'string' && typeof t.name === 'string' && t.vars && typeof t.vars === 'object' && t.sw;
        });
        if (stg.theme) {
          var oldT = String(stg.theme);
          if (oldT === 'glass') { stg.glass = true; stg.themeMode = 'light'; }
          else if (oldT === 'glassdark') { stg.glass = true; stg.themeMode = 'dark'; }
          else if (oldT === 'system') stg.themeMode = 'system';
          else if (isLightThemeId(oldT)) { stg.themeMode = 'light'; stg.lightTheme = oldT; }
          else if (isDarkThemeId(oldT)) { stg.themeMode = 'dark'; stg.darkTheme = oldT; }
          delete stg.theme;
        }
        delete stg.appIcon;
        if (['system', 'light', 'dark'].indexOf(stg.themeMode) < 0) stg.themeMode = 'system';
        if (!isLightThemeId(stg.lightTheme, out.customThemes)) stg.lightTheme = 'light';
        if (!isDarkThemeId(stg.darkTheme, out.customThemes)) stg.darkTheme = 'dark';
        if (['classic', 'top', 'sidebar', 'list'].indexOf(stg.layout) < 0) stg.layout = 'classic';
        delete out.settings.hiddenLessons;
        if (!Array.isArray(out.settings.hiddenSubjects)) out.settings.hiddenSubjects = [];
        if (!out.rooms || typeof out.rooms !== 'object' || Array.isArray(out.rooms)) out.rooms = {};
        out.seen = Object.assign({ grades: [], hw: [] }, s.seen || {});
        // в старых установках флага «первый запуск» нет — считаем, что экран входа уже пройден
        if (s.onboarded == null) out.onboarded = !!(out.sgo || out.sgoCreds || out.seeded);
        if (typeof out.diary !== 'string' || !out.diary) out.diary = 'sgo';
        // другие дневники удалены — остаётся только Сетевой Город
        if (out.diary !== 'sgo') {
          out.diary = 'sgo';
          out.sgo = null;
          out.sgoCreds = null;
        }
        delete out.credsByDiary;
        return out;
      }
    } catch (e) { /* пусто */ }
    return blank();
  }
  var state = load();
  // кэш вычислений на основе расписания (сбрасывается при любом изменении данных)
  var _memo = {};
  var _saveTimer = 0;
  function saveNow() {
    clearTimeout(_saveTimer);
    _saveTimer = 0;
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* пусто */ }
  }
  // отложенная запись: серия изменений подряд — одна запись в localStorage
  function save() {
    _memo = {};
    if (_saveTimer) return;
    _saveTimer = setTimeout(saveNow, 250);
  }
  window.addEventListener('pagehide', saveNow);
  window.addEventListener('beforeunload', saveNow);
  // при первом запуске подставляем звонки и расписание школы из seed.js
  if (!state.seeded && !state.lessons.length && window.SEED) {
    state.lessons = window.SEED.lessons.slice();
    state.bells = window.SEED.bells.slice();
    state.myCls = window.SEED.myCls || '';
    state.seeded = true;
    save();
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  var ui = { tab: 'schedule', date: isoDate(0), q: '', viewCls: '', flash: null, showPastHw: false, gradeFilter: { mode: 'all', date: '' }, settingsSub: null, customThemeForm: false };
  var lastTab = '';
  (function () {
    var t = isoDate(0), ds = loadedDates();
    if (!lessonsOn(t).length && ds.length) ui.date = ds[ds.length - 1];
  })();

  function isoDate(offset) {
    var d = new Date(Date.now() + (offset || 0) * 86400000);
    var z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return z.toISOString().slice(0, 10);
  }
  function fmtDate(iso) {
    return iso ? iso.slice(8, 10) + '.' + iso.slice(5, 7) : '';
  }
  var WD_LONG = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
  function addDays(iso, n) {
    var d = new Date(iso + 'T12:00:00');
    d.setDate(d.getDate() + n);
    var z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return z.toISOString().slice(0, 10);
  }
  function weekdayOf(iso) { return new Date(iso + 'T12:00:00').getDay(); }
  function fmtLong(iso) { return WD_LONG[weekdayOf(iso)] + ' ' + fmtDate(iso); }
  // уроки на дату: сначала точные на эту дату, иначе «постоянные» на этот день недели
  function lessonsOn(iso) {
    var key = 'l:' + iso;
    if (_memo[key]) return _memo[key];
    var dated = state.lessons.filter(function (l) { return l.date === iso; });
    var res = dated;
    if (!dated.length) {
      var wd = weekdayOf(iso);
      res = state.lessons.filter(function (l) { return !l.date && l.day === wd; });
    }
    _memo[key] = res;
    return res;
  }
  function loadedDates() {
    if (_memo.loadedDates) return _memo.loadedDates;
    var seen = {};
    state.lessons.forEach(function (l) { if (l.date) seen[l.date] = 1; });
    _memo.loadedDates = Object.keys(seen).sort();
    return _memo.loadedDates;
  }

  // ---------- маленький помощник для DOM ----------
  function add(el, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { add(el, x); }); return; }
    el.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
  }
  function h(tag, attrs) {
    var el = document.createElement(tag);
    attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (k === 'class') el.className = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) el.setAttribute(k, v);
    });
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function btn(text, cls, fn) {
    return h('button', { type: 'button', class: 'btn ' + (cls || ''), onclick: fn }, text);
  }
  function empty(title, text, label, fn) {
    return h('div', { class: 'empty' },
      h('div', { class: 'big' }, '🗓️'),
      h('p', null, h('b', null, title)),
      h('p', { class: 'muted' }, text),
      label ? btn(label, '', fn) : null);
  }

  // ---------- общее ----------
  function clsCmp(a, b) {
    return (parseInt(a, 10) || 0) - (parseInt(b, 10) || 0) || a.localeCompare(b, 'ru');
  }
  function classes() {
    if (_memo.classes) return _memo.classes;
    var seen = {};
    state.lessons.forEach(function (l) { seen[l.cls] = 1; });
    _memo.classes = Object.keys(seen).sort(clsCmp);
    return _memo.classes;
  }
  function bellFor(n) { return state.bells[n - 1] || ''; }
  function bellRange(n) {
    var key = 'b:' + n;
    if (_memo[key] !== undefined) return _memo[key];
    var b = bellFor(n).match(/(\d{1,2}):(\d{2})\s*[-–—]\s*(\d{1,2}):(\d{2})/);
    if (!b) { _memo[key] = null; return null; }
    function pad(x) { return x.length < 2 ? '0' + x : x; }
    _memo[key] = {
      start: pad(b[1]) + ':' + b[2], end: pad(b[3]) + ':' + b[4],
      startMin: (+b[1]) * 60 + (+b[2]), endMin: (+b[3]) * 60 + (+b[4])
    };
    return _memo[key];
  }

  // ---------- скрытые предметы (скрывают урок во всех днях) ----------
  function lessonSubjectKey(l) { return String(l.subject || '').trim(); }
  function isSubjectHidden(subject) {
    return (state.settings.hiddenSubjects || []).indexOf(String(subject || '').trim()) >= 0;
  }
  function isLessonHidden(l) { return isSubjectHidden(l.subject); }
  // ---------- кабинеты по предметам (переопределяют кабинет из расписания) ----------
  function roomFor(l) {
    var k = lessonSubjectKey(l);
    if (k && Object.prototype.hasOwnProperty.call(state.rooms, k) && state.rooms[k]) return state.rooms[k];
    return l.room || '';
  }

  // ---------- тема ----------
  function systemDark() {
    return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  }
  // какая тема активна сейчас: режим + выбранные светлая/тёмная
  function activeThemeId() {
    var st = state.settings;
    var mode = st.themeMode || 'system';
    var dark = mode === 'dark' || (mode === 'system' && systemDark());
    if (dark) return isDarkThemeId(st.darkTheme) ? st.darkTheme : 'dark';
    return isLightThemeId(st.lightTheme) ? st.lightTheme : 'light';
  }
  function isNightTheme(id) { return isDarkThemeId(id || activeThemeId()); }
  function resolveAppTheme() { return isNightTheme() ? 'dark' : 'light'; }
  // что передать виджету: light | dark | system (system — виджет сам смотрит тему телефона)
  function widgetThemeMode() {
    var w = state.settings.widgetTheme || 'app';
    if (w === 'app') {
      var mode = state.settings.themeMode || 'system';
      return mode === 'system' ? 'system' : mode;
    }
    return w;
  }
  function applyTheme() {
    var id = activeThemeId();
    var root = document.documentElement;
    root.setAttribute('data-theme', id);
    root.setAttribute('data-layout', state.settings.layout || 'classic');
    var props = ['--bg', '--bg2', '--card', '--text', '--muted', '--line', '--accent', '--accent-2', '--accent-soft', '--accent-text', '--shadow'];
    props.forEach(function (p) { root.style.removeProperty(p); });
    root.style.removeProperty('color-scheme');
    var custom = null;
    var list = customList();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) custom = list[i];
    if (custom && custom.vars) {
      var v = custom.vars;
      root.style.setProperty('--bg', v.bg);
      root.style.setProperty('--bg2', v.bg2);
      root.style.setProperty('--card', v.card);
      root.style.setProperty('--text', v.text);
      root.style.setProperty('--muted', v.muted);
      root.style.setProperty('--line', v.line);
      root.style.setProperty('--accent', v.accent);
      root.style.setProperty('--accent-2', v.accent2);
      root.style.setProperty('--accent-soft', v.accentSoft);
      root.style.setProperty('--accent-text', v.accentText);
      root.style.setProperty('--shadow', v.shadow);
      root.style.setProperty('color-scheme', custom.dark ? 'dark' : 'light');
    }
    root.classList.toggle('glass', !!state.settings.glass);
    var dark = isDarkThemeId(id);
    var meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute('content', dark ? 'dark' : 'light');
  }
  // плавная смена темы через View Transitions API (если браузер поддерживает)
  var vtBusy = false;
  function withTransition(fn) {
    if (document.startViewTransition && !vtBusy) {
      try {
        vtBusy = true;
        var tr = document.startViewTransition(function () {
          try { fn(); } finally { vtBusy = false; }
        });
        if (tr && tr.ready && tr.ready.catch) tr.ready.catch(function () { vtBusy = false; });
        if (tr && tr.finished && tr.finished.catch) tr.finished.catch(function () { vtBusy = false; });
        return;
      } catch (e) { vtBusy = false; }
    }
    fn();
  }
  function isNow(l) {
    var d = new Date();
    if (ui.date !== isoDate(0)) return false;
    var b = bellFor(l.num).match(/(\d{1,2}):(\d{2})\s*[-–—]\s*(\d{1,2}):(\d{2})/);
    if (!b) return false;
    var m = d.getHours() * 60 + d.getMinutes();
    return m >= (+b[1]) * 60 + (+b[2]) && m < (+b[3]) * 60 + (+b[4]);
  }
  // обычный средний балл: среднее арифметическое оценок; «Н» (0) — отсутствие, в расчёт не входит
  function gradedCount(list) {
    return list.filter(function (g) { return +g.value > 0; }).length;
  }
  function avg(list) {
    var s = 0, n = 0;
    list.forEach(function (g) {
      var v = +g.value;
      if (!(v > 0)) return;
      s += v; n += 1;
    });
    return n ? s / n : null;
  }
  function fmtAvg(x) { return x == null ? '—' : x.toFixed(2).replace('.', ','); }
  function subjectsFor(cls) {
    var key = 'subs:' + cls;
    if (_memo[key]) return _memo[key];
    var seen = {};
    state.lessons.forEach(function (l) { if (l.cls === cls) seen[l.subject] = 1; });
    state.grades.forEach(function (g) { if (g.subject) seen[g.subject] = 1; });
    state.homework.forEach(function (t) { if (t.subject) seen[t.subject] = 1; });
    _memo[key] = Object.keys(seen).sort(function (a, b) { return a.localeCompare(b, 'ru'); });
    return _memo[key];
  }
  function datalist(id, items) {
    return h('datalist', { id: id }, items.map(function (s) { return h('option', { value: s }); }));
  }

  // ---------- расписание ----------
  function lessonCard(l, showCls) {
    var room = roomFor(l);
    var parts = [showCls ? l.cls : '', l.teacher, room ? 'каб. ' + room : ''].filter(Boolean).join(' · ');
    return h('div', { class: 'card lesson' + (isNow(l) ? ' now' : '') },
      h('div', { class: 'num' }, String(l.num)),
      h('div', { class: 'main' },
        h('div', { class: 'subj' }, l.subject),
        parts ? h('div', { class: 'sub' }, parts) : null),
      h('div', { class: 'time' }, bellFor(l.num)));
  }

  function viewSchedule(root) {
    if (!state.lessons.length) {
      root.appendChild(empty('Расписания пока нет',
        'Загрузите расписание школы: вкладка «Ещё».', 'Открыть «Ещё»', function () { go('settings'); }));
      return;
    }
    var cls = classes();
    if (state.myCls && cls.indexOf(state.myCls) < 0) { state.myCls = ''; save(); }
    var cur = ui.viewCls && cls.indexOf(ui.viewCls) >= 0 ? ui.viewCls : state.myCls;

    var opts = [];
    if (!cur) opts.push(h('option', { value: '', selected: true }, '— выберите свой класс —'));
    cls.forEach(function (c) { opts.push(h('option', { value: c, selected: c === cur }, c)); });
    var sel = h('select', {
      onchange: function (e) {
        var v = e.target.value;
        if (!state.myCls) { state.myCls = v; save(); }
        ui.viewCls = v;
        render();
      }
    }, opts);
    root.appendChild(sel);
    if (cur && cur !== state.myCls) {
      root.appendChild(btn('Сделать ' + cur + ' моим классом', 'ghost', function () {
        state.myCls = cur; ui.viewCls = ''; save(); scheduleNotifications(); render();
      }));
    }
    if (!cur) {
      root.appendChild(h('p', { class: 'muted' }, 'Выберите свой класс. Он запомнится, а другие классы можно смотреть временно.'));
      return;
    }

    // переключатель дней
    function setDate(d) { ui.date = d; render(); }
    root.appendChild(h('div', { class: 'datebar' },
      h('button', { type: 'button', class: 'arrow', 'aria-label': 'Предыдущий день', onclick: function () { setDate(addDays(ui.date, -1)); } }, '‹'),
      h('div', { class: 'datelabel' }, fmtLong(ui.date) + (ui.date === isoDate(0) ? ' · сегодня' : '')),
      h('button', { type: 'button', class: 'arrow', 'aria-label': 'Следующий день', onclick: function () { setDate(addDays(ui.date, 1)); } }, '›')));
    var ds = loadedDates().slice(-6);
    if (ui.date !== isoDate(0) || ds.length) {
      root.appendChild(h('div', { class: 'chips2' },
        ui.date !== isoDate(0) ? h('button', { type: 'button', class: 'pill', onclick: function () { setDate(isoDate(0)); } }, 'Сегодня') : null,
        ds.map(function (d) {
          return h('button', {
            type: 'button', class: 'pill' + (d === ui.date ? ' on' : ''),
            onclick: function () { setDate(d); }
          }, fmtDate(d));
        })));
    }

    var dayList = lessonsOn(ui.date);
    var box = h('div');
    var search = h('input', {
      type: 'search', placeholder: 'Поиск по школе: учитель, кабинет, предмет, класс',
      value: ui.q,
      oninput: function (e) { ui.q = e.target.value; fill(); }
    });

    function fill() {
      box.textContent = '';
      var q = ui.q.trim().toLowerCase();
      var list;
      if (q) {
        list = dayList.filter(function (l) {
          return [l.cls, l.subject, l.teacher, roomFor(l)].join(' ').toLowerCase().indexOf(q) >= 0;
        }).sort(function (a, b) { return a.num - b.num || clsCmp(a.cls, b.cls); });
        if (!list.length) box.appendChild(h('p', { class: 'muted' }, 'Ничего не найдено в этот день.'));
        list.forEach(function (l) { box.appendChild(lessonCard(l, true)); });
      } else {
        var mine = dayList.filter(function (l) { return l.cls === cur; })
          .sort(function (a, b) { return a.num - b.num; });
        list = mine.filter(function (l) { return !isLessonHidden(l); });
        if (!list.length) {
          box.appendChild(h('p', { class: 'muted' }, dayList.length
            ? 'У класса ' + cur + ' в этот день уроков нет.'
            : 'Расписание на этот день не загружено (вкладка «Ещё»).'));
        }
        list.forEach(function (l) { box.appendChild(lessonCard(l, false)); });
      }
    }

    root.appendChild(search);
    root.appendChild(box);
    fill();
  }

  // ---------- оценки ----------
  function gradesBySubject() {
    var by = {};
    state.grades.forEach(function (g) { (by[g.subject] = by[g.subject] || []).push(g); });
    return by;
  }
  function gradeMatchesFilter(g, filter, today) {
    if (!g.date) return filter.mode === 'all';
    if (filter.mode === 'day') return g.date >= addDays(today, -1);
    if (filter.mode === '3d') return g.date >= addDays(today, -3);
    if (filter.mode === 'week') return g.date >= addDays(today, -7);
    if (filter.mode === 'date') return !!filter.date && g.date === filter.date;
    return true;
  }
  function viewGrades(root) {
    var today = isoDate(0);
    if (!ui.gradeFilter) ui.gradeFilter = { mode: 'all', date: '' };
    var filter = ui.gradeFilter;
    var subs = subjectsFor(state.myCls);
    var form = h('form', {
      class: 'card',
      onsubmit: function (e) {
        e.preventDefault();
        var f = e.target.elements;
        var subject = f.subject.value.trim();
        if (!subject) return;
        state.grades.push({
          id: uid(), subject: subject, value: +f.value.value,
          weight: +f.weight.value, date: f.date.value || isoDate(0), src: 'manual'
        });
        save(); render(); scheduleNotifications();
      }
    },
      h('input', { name: 'subject', list: 'subs', placeholder: 'Предмет', required: 'required' }),
      datalist('subs', subs),
      h('div', { class: 'row' },
        h('select', { name: 'value' }, [5, 4, 3, 2].map(function (v) { return h('option', { value: v }, String(v)); })),
        h('select', { name: 'weight' }, [1, 2, 3].map(function (v) { return h('option', { value: v }, 'вес ' + v); })),
        h('input', { name: 'date', type: 'date', value: isoDate(0) })),
      h('button', { class: 'btn', type: 'submit' }, 'Добавить оценку'));

    root.appendChild(h('div', { class: 'card' },
      h('div', { class: 'muted' }, 'Средний балл по всем предметам'),
      h('div', { class: 'big' }, fmtAvg(avg(state.grades))),
      h('div', { class: 'muted' }, 'Оценок: ' + gradedCount(state.grades) + ' · «Н» (отсутствия) в расчёт не входят')));

    if (state.sgo && state.sgo.token) {
      root.appendChild(h('div', { class: 'card' },
        h('p', { class: 'muted' }, 'Оценки из Сетевого Города загружаются автоматически при синхронизации. Можно также добавить вручную.'),
        btn('Синхронизировать оценки', 'ghost', function () {
          ui.gradeFlash = { cls: '', text: 'Загружаю оценки…' }; render();
          syncGrades(function (err, n) {
            ui.gradeFlash = err
              ? { cls: 'err', text: 'Не удалось загрузить оценки: ' + (err.message || err) }
              : { cls: 'ok', text: 'Оценки обновлены: ' + n + '.' };
            render();
          });
        }),
        ui.gradeFlash ? h('div', { class: 'msg ' + ui.gradeFlash.cls }, ui.gradeFlash.text) : null));
      ui.gradeFlash = null;
    }

    // новые оценки: фильтр по периоду или конкретной дате
    root.appendChild(h('h2', null, 'Новые оценки'));
    var periods = [
      { k: 'all', t: 'Все' }, { k: 'day', t: 'За сутки' },
      { k: '3d', t: 'За 3 дня' }, { k: 'week', t: 'За неделю' }
    ];
    var dateIn = h('input', {
      type: 'date', value: filter.date || '', 'aria-label': 'Выбрать дату',
      onchange: function (e) {
        if (e.target.value) { filter.mode = 'date'; filter.date = e.target.value; render(); }
      }
    });
    root.appendChild(h('div', { class: 'card' },
      h('div', { class: 'chips2' }, periods.map(function (c) {
        return h('button', {
          type: 'button', class: 'pill' + (filter.mode === c.k ? ' on' : ''),
          onclick: function () { filter.mode = c.k; filter.date = ''; render(); }
        }, c.t);
      })),
      h('div', { class: 'muted period-label' }, 'Или выберите дату:'),
      dateIn,
      h('p', { class: 'muted' }, '«За сутки» — оценки за сегодня и вчера.')));

    var filtered = state.grades.filter(function (g) { return gradeMatchesFilter(g, filter, today); });
    if (filter.mode !== 'all') {
      var fbox = h('div', { class: 'card' },
        h('div', { class: 'subjhead' },
          h('b', null, 'Найдено оценок: ' + filtered.length),
          h('span', { class: 'avg' }, 'средний ' + fmtAvg(avg(filtered)))));
      if (!filtered.length) {
        fbox.appendChild(h('p', { class: 'muted' }, 'За выбранный период оценок нет.'));
      } else {
        filtered.slice().sort(function (a, b) {
          return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
        }).forEach(function (g) {
          fbox.appendChild(h('div', { class: 'grow' },
            h('span', { class: 'gdate' }, fmtDate(g.date)),
            h('span', { class: 'gsubj' }, g.subject),
            h('span', { class: 'chip small g' + g.value }, g.value === 0 ? 'Н' : String(g.value))));
        });
      }
      root.appendChild(fbox);
    }

    // средний балл по каждому предмету (включая предметы класса без оценок)
    var by = gradesBySubject();
    var gradeNames = Object.keys(by).sort(function (a, b) { return a.localeCompare(b, 'ru'); });
    var names = gradeNames.slice();
    subjectsFor(state.myCls).forEach(function (s) { if (names.indexOf(s) < 0) names.push(s); });
    names.sort(function (a, b) { return a.localeCompare(b, 'ru'); });
    root.appendChild(h('h2', null, 'Средний балл по предметам'));
    var avbox = h('div', { class: 'card' });
    if (!names.length) {
      avbox.appendChild(h('p', { class: 'muted' }, 'Пока нет оценок.'));
    } else {
      names.forEach(function (s) {
        var list = by[s] || [];
        avbox.appendChild(h('div', { class: 'avgrow' },
          h('span', { class: 'avgname' }, s),
          h('span', { class: 'muted' }, 'оценок: ' + gradedCount(list)),
          h('b', { class: 'avg' }, fmtAvg(avg(list)))));
      });
      avbox.appendChild(h('div', { class: 'avgrow' },
        h('span', { class: 'avgname' }, h('b', null, 'По всем предметам')),
        h('span', { class: 'muted' }, 'оценок: ' + gradedCount(state.grades)),
        h('b', { class: 'avg' }, fmtAvg(avg(state.grades)))));
    }
    root.appendChild(avbox);

    root.appendChild(h('h2', null, 'Добавить оценку'));
    root.appendChild(form);

    root.appendChild(h('h2', null, 'Все оценки'));
    if (!state.grades.length) {
      root.appendChild(h('p', { class: 'muted' }, 'Оценок пока нет. Добавьте вручную или синхронизируйте со Сетевым Городом.'));
    }
    gradeNames.forEach(function (s) {
      var list = by[s].slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
      root.appendChild(h('div', { class: 'card' },
        h('div', { class: 'subjhead' }, h('b', null, s), h('span', { class: 'avg' }, fmtAvg(avg(list)))),
        h('div', { class: 'chips' }, list.map(function (g) {
          var label = g.value === 0 ? 'Н' : String(g.value);
          return h('button', {
            type: 'button', class: 'chip g' + g.value,
            title: fmtDate(g.date) + (g.src === 'sgo' ? ' · из Сетевого Города' : '') + (g.comment ? ' · ' + g.comment : ''),
            onclick: function () {
              if (confirm('Удалить оценку ' + label + ' (' + s + ', ' + fmtDate(g.date) + ')?')) {
                state.grades = state.grades.filter(function (x) { return x.id !== g.id; });
                save(); render();
              }
            }
          }, label, g.weight > 1 ? h('small', null, '×' + g.weight) : null);
        }))));
    });
    root.appendChild(h('p', { class: 'muted' }, 'Нажмите на оценку, чтобы удалить её. «Н» — отсутствие ученика на уроке.'));
  }

  // ---------- домашние задания ----------
  function hwDueDate(t) {
    if (t.src === 'sgo') return t.due || t.date || '';
    return t.due || t.date || '';
  }
  // задание актуально, пока урок, к которому оно задано, ещё не прошёл
  function hwIsUpcoming(t, nowMin) {
    var today = isoDate(0);
    var day = hwDueDate(t);
    if (!day) return true;
    if (day > today) return true;
    if (day < today) return false;
    if (nowMin == null) { var d = new Date(); nowMin = d.getHours() * 60 + d.getMinutes(); }
    var list = lessonsOn(today).filter(function (l) {
      return l.subject === t.subject && (!state.myCls || l.cls === state.myCls);
    });
    if (!list.length) return true;
    return list.some(function (l) {
      var b = bellRange(l.num);
      return !b || b.endMin >= nowMin;
    });
  }
  function hwDayLabel(iso) {
    var today = isoDate(0);
    if (iso === today) return 'Сегодня · ' + fmtDate(iso);
    if (iso === addDays(today, 1)) return 'Завтра · ' + fmtDate(iso);
    return fmtLong(iso);
  }
  function hwCard(t, nowMin) {
    var day = hwDueDate(t);
    var over = !t.done && !hwIsUpcoming(t, nowMin);
    return h('div', { class: 'card hw' + (t.done ? ' done' : '') },
      h('input', {
        type: 'checkbox', checked: t.done ? 'checked' : false,
        onchange: function (e) { t.done = e.target.checked; save(); render(); scheduleNotifications(); }
      }),
      h('div', { class: 'main' },
        h('div', { class: 'hwsubj' }, h('b', null, t.subject || 'Без предмета'), t.src === 'sgo' ? h('span', { class: 'tag' }, 'СГО') : null),
        h('div', { class: 'hwtext' }, t.text),
        h('div', { class: 'due' + (over ? ' over' : '') },
          (over ? 'урок прошёл · ' : 'на ') + fmtDate(day)
          + (t.src === 'sgo' && t.date && t.date !== day ? ' (задано ' + fmtDate(t.date) + ')' : ''))),
      h('button', {
        type: 'button', class: 'x', 'aria-label': 'Удалить',
        onclick: function () {
          state.homework = state.homework.filter(function (x) { return x.id !== t.id; });
          save(); render(); scheduleNotifications();
        }
      }, '×'));
  }
  function viewHomework(root) {
    var subs = subjectsFor(state.myCls);
    root.appendChild(h('form', {
      class: 'card',
      onsubmit: function (e) {
        e.preventDefault();
        var f = e.target.elements;
        if (!f.text.value.trim()) return;
        state.homework.push({
          id: uid(), subject: f.subject.value.trim(), text: f.text.value.trim(),
          due: f.due.value || isoDate(1), date: isoDate(0), done: false, src: 'manual'
        });
        save(); render(); scheduleNotifications();
      }
    },
      h('input', { name: 'subject', list: 'hsubs', placeholder: 'Предмет' }),
      datalist('hsubs', subs),
      h('textarea', { name: 'text', rows: '2', placeholder: 'Что задали', required: 'required' }),
      h('input', { name: 'due', type: 'date', value: isoDate(1) }),
      h('button', { class: 'btn', type: 'submit' }, 'Добавить задание')));

    if (state.sgo && state.sgo.token) {
      root.appendChild(h('div', { class: 'card' },
        btn('Синхронизировать ДЗ из Сетевого Города', 'ghost', function () {
          ui.hwFlash = { cls: '', text: 'Загружаю домашние задания…' }; render();
          syncHomework(function (err, n) {
            ui.hwFlash = err
              ? { cls: 'err', text: 'Не удалось загрузить ДЗ: ' + (err.message || err) }
              : { cls: 'ok', text: 'Домашние задания обновлены: ' + n + '.' };
            render();
          });
        }),
        ui.hwFlash ? h('div', { class: 'msg ' + ui.hwFlash.cls }, ui.hwFlash.text) : null));
      ui.hwFlash = null;
    }

    var now = new Date();
    var nowMin = now.getHours() * 60 + now.getMinutes();
    var up = [], past = [];
    state.homework.forEach(function (t) {
      if (hwIsUpcoming(t, nowMin)) up.push(t); else past.push(t);
    });
    up.sort(function (a, b) {
      var da = hwDueDate(a), db = hwDueDate(b);
      return (a.done - b.done) || (da < db ? -1 : da > db ? 1 : 0)
        || String(a.subject || '').localeCompare(String(b.subject || ''), 'ru');
    });
    past.sort(function (a, b) {
      var da = hwDueDate(a), db = hwDueDate(b);
      return (db < da ? -1 : db > da ? 1 : 0) || String(a.subject || '').localeCompare(String(b.subject || ''), 'ru');
    });

    root.appendChild(h('h2', null, 'Задания на предстоящие уроки'));
    if (!up.length) {
      root.appendChild(h('p', { class: 'muted' },
        past.length ? 'На предстоящие уроки заданий нет.' : 'Заданий нет. Добавьте вручную или синхронизируйте со Сетевым Городом.'));
    } else {
      var lastDay = '';
      up.forEach(function (t) {
        var day = hwDueDate(t);
        if (day !== lastDay) {
          lastDay = day;
          root.appendChild(h('div', { class: 'hwday' }, hwDayLabel(day)));
        }
        root.appendChild(hwCard(t, nowMin));
      });
    }
    if (past.length) {
      root.appendChild(h('div', { class: 'chips2 past-toggle' },
        h('button', {
          type: 'button', class: 'pill' + (ui.showPastHw ? ' on' : ''),
          onclick: function () { ui.showPastHw = !ui.showPastHw; render(); }
        }, (ui.showPastHw ? 'Скрыть прошедшие' : 'Прошедшие задания') + ': ' + past.length)));
      if (ui.showPastHw) past.forEach(function (t) { root.appendChild(hwCard(t, nowMin)); });
    }
  }

  // ---------- уведомления (локальные пуш-уведомления Android) ----------
  function notifyPlugin() {
    var C = window.Capacitor;
    if (!C) return null;
    if (C.Plugins && C.Plugins.LocalNotifications) return C.Plugins.LocalNotifications;
    var native = (C.getPlatform && C.getPlatform() !== 'web') || window.androidBridge || window.webkit;
    if (native && typeof C.registerPlugin === 'function') {
      try { return C.registerPlugin('LocalNotifications'); } catch (e) { /* нет плагина */ }
    }
    return null;
  }
  var LN = notifyPlugin();
  function notifReady() {
    return !!(state.settings.notifications && LN);
  }
  function requestNotifPermission(cb) {
    if (!LN) { cb(false, 'Уведомления доступны только в приложении на телефоне'); return; }
    Promise.resolve().then(function () {
      return LN.checkPermissions();
    }).then(function (p) {
      if (p && p.display === 'granted') return p;
      return LN.requestPermissions();
    }).then(function (p) {
      cb(!!(p && p.display === 'granted'),
        p && p.display === 'granted' ? '' : 'Разрешите уведомления в настройках телефона');
    }).catch(function (e) { cb(false, e.message || String(e)); });
  }
  function cancelNotifications() {
    if (!LN) return;
    var ids = [{ id: NOTIF_GRADES }, { id: NOTIF_HW }, { id: NOTIF_HW + 100 }, { id: NOTIF_SCHED }];
    for (var i = 0; i <= NOTIF_LESSON_MAX; i++) ids.push({ id: NOTIF_LESSON + i });
    Promise.resolve().then(function () {
      return LN.cancel({ notifications: ids });
    }).catch(function () { /* пусто */ });
  }
  function nextAt(dayIso, hh, mm) {
    var at = new Date(dayIso + 'T' + (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm + ':00');
    var now = new Date();
    while (at <= now) at = new Date(at.getTime() + 86400000);
    return at;
  }
  function myClassLessons(dayIso) {
    var key = 'mcl:' + dayIso;
    if (_memo[key]) return _memo[key];
    if (!state.myCls) { _memo[key] = []; return _memo[key]; }
    _memo[key] = lessonsOn(dayIso).filter(function (l) {
      return l.cls === state.myCls && !isLessonHidden(l);
    }).sort(function (a, b) { return a.num - b.num; });
    return _memo[key];
  }
  function minWord(m) {
    var n = Math.abs(m) % 100, d = m % 10;
    if (n > 10 && n < 20) return 'минут';
    if (d === 1) return 'минуту';
    if (d >= 2 && d <= 4) return 'минуты';
    return 'минут';
  }
  // напоминания о скором начале урока: на 7 дней вперёд, для своего класса
  function lessonReminderItems() {
    var items = [], mins = Math.round(+state.settings.lessonMinutes) || 10;
    if (mins < 1) mins = 1;
    if (!state.myCls) return items;
    var now = new Date();
    for (var d = 0; d <= 6 && items.length <= NOTIF_LESSON_MAX; d++) {
      var day = isoDate(d);
      var list = myClassLessons(day);
      for (var i = 0; i < list.length && items.length <= NOTIF_LESSON_MAX; i++) {
        var l = list[i];
        var b = bellRange(l.num);
        if (!b) continue;
        var at = new Date(day + 'T00:00:00');
        at.setMinutes(b.startMin - mins);
        if (at <= now) continue;
        var rm = roomFor(l);
        var room = rm ? ' · каб. ' + rm : '';
        var when = 'через ' + mins + ' ' + minWord(mins);
        items.push({
          id: NOTIF_LESSON + items.length,
          title: 'Скоро урок: ' + l.subject,
          body: l.num + ' урок · ' + b.start + '–' + b.end + room + ' · ' + when,
          largeBody: l.subject + '\n' + l.num + ' урок, ' + b.start + '–' + b.end + room + '\nНачало ' + when,
          schedule: { at: at, allowWhileIdle: true },
          autoCancel: true,
          extra: { tab: 'schedule' }
        });
      }
    }
    return items;
  }
  var _notifTimer = 0;
  function scheduleNotifications() {
    if (!LN) return;
    clearTimeout(_notifTimer);
    _notifTimer = setTimeout(scheduleNotificationsNow, 300);
  }
  function scheduleNotificationsNow() {
    cancelNotifications();
    var needGeneral = state.settings.notifications;
    var needLesson = state.settings.lessonReminders;
    if (!needGeneral && !needLesson) return;
    var items = [];
    var today = isoDate(0);
    if (needGeneral) {
      var pending = state.homework.filter(function (t) { return !t.done && hwIsUpcoming(t); });
      var dueSoon = pending.filter(function (t) { return (t.due || t.date) <= addDays(today, 1); });
      if (dueSoon.length) {
        var lines = dueSoon.slice(0, 5).map(function (t) {
          return (t.subject || 'Предмет') + ': ' + String(t.text || '').slice(0, 60);
        });
        items.push({
          id: NOTIF_HW,
          title: 'Домашнее задание: ' + dueSoon.length,
          body: lines.join('\n'),
          largeBody: lines.join('\n'),
          schedule: { at: nextAt(today, 16, 0), allowWhileIdle: true },
          autoCancel: true,
          extra: { tab: 'homework' }
        });
      }
      var tomorrow = addDays(today, 1);
      var tl = myClassLessons(tomorrow);
      if (tl.length) {
        var text = tl.slice(0, 8).map(function (l) { var rm = roomFor(l); return l.num + '. ' + l.subject + (rm ? ' (' + rm + ')' : ''); }).join('\n');
        items.push({
          id: NOTIF_SCHED,
          title: 'Расписание на завтра — ' + fmtLong(tomorrow),
          body: text,
          largeBody: text,
          schedule: { at: nextAt(today, 19, 0), allowWhileIdle: true },
          autoCancel: true,
          extra: { tab: 'schedule' }
        });
      }
    }
    if (needLesson) items = items.concat(lessonReminderItems());
    if (items.length) {
      Promise.resolve().then(function () { return LN.schedule({ notifications: items }); }).catch(function () { /* пусто */ });
    }
    syncWidget();
  }
  // уведомление о новых оценках и новых ДЗ из СГО (сравнение с seen)
  function notifyFresh(grades, hw) {
    if (!LN || !state.settings.notifications) return;
    var items = [];
    var seenG = state.seen.grades, seenH = state.seen.hw;
    var newG = grades.filter(function (g) { return seenG.indexOf(g.id) < 0 && g.value > 0; });
    var newH = hw.filter(function (t) { return seenH.indexOf(t.id) < 0; });
    if (newG.length) {
      var gl = newG.slice(0, 6).map(function (g) { return g.subject + ': ' + g.value; }).join('\n');
      items.push({
        id: NOTIF_GRADES,
        title: 'Новые оценки: ' + newG.length,
        body: gl,
        largeBody: gl,
        schedule: { at: new Date(Date.now() + 3000), allowWhileIdle: true },
        autoCancel: true,
        extra: { tab: 'grades' }
      });
      newG.forEach(function (g) { seenG.push(g.id); });
    }
    if (newH.length) {
      var hl = newH.slice(0, 6).map(function (t) { return (t.subject || 'Предмет') + ': ' + String(t.text || '').slice(0, 60); }).join('\n');
      items.push({
        id: NOTIF_HW + 100,
        title: 'Новое домашнее задание: ' + newH.length,
        body: hl,
        largeBody: hl,
        schedule: { at: new Date(Date.now() + 3000), allowWhileIdle: true },
        autoCancel: true,
        extra: { tab: 'homework' }
      });
      newH.forEach(function (t) { seenH.push(t.id); });
    }
    state.seen.grades = seenG.slice(-200);
    state.seen.hw = seenH.slice(-200);
    if (items.length) {
      Promise.resolve().then(function () { return LN.schedule({ notifications: items }); }).catch(function () { /* пусто */ });
    }
  }

  // ---------- виджет на рабочем столе ----------
  function widgetPlugin() {
    var C = window.Capacitor;
    if (!C) return null;
    if (C.Plugins && C.Plugins.DiaryWidget) return C.Plugins.DiaryWidget;
    var native = (C.getPlatform && C.getPlatform() !== 'web') || window.androidBridge;
    if (native && typeof C.registerPlugin === 'function') {
      try { return C.registerPlugin('DiaryWidget'); } catch (e) { /* нет плагина */ }
    }
    return null;
  }
  var WB = widgetPlugin();
  function widgetPayload() {
    var days = {};
    for (var d = 0; d <= 6; d++) {
      var day = isoDate(d);
      days[day] = myClassLessons(day).map(function (l) {
        var b = bellRange(l.num) || { start: '', end: '' };
        return { num: l.num, subject: l.subject, room: roomFor(l), start: b.start, end: b.end };
      });
    }
    return {
      v: 1, updatedAt: Date.now(),
      theme: widgetThemeMode(),
      cls: state.myCls || '',
      days: days
    };
  }
  var widgetTimer = null;
  function syncWidget() {
    if (!WB) return;
    clearTimeout(widgetTimer);
    widgetTimer = setTimeout(function () {
      try {
        Promise.resolve(WB.update({ payload: JSON.stringify(widgetPayload()) })).catch(function () { /* пусто */ });
      } catch (e) { /* пусто */ }
    }, 250);
  }

  // ---------- предпросмотр виджетов в приложении (повторяет нативный рендер) ----------
  function widgetHm(m) {
    if (m < 1) return '';
    if (m < 60) return m + ' мин';
    var h = Math.floor(m / 60), r = m % 60;
    return r ? h + ' ч ' + r + ' мин' : h + ' ч';
  }
  function widgetMinOf(hhmm) {
    var p = String(hhmm || '').trim().split(':');
    if (p.length < 2) return -1;
    var hh = parseInt(p[0], 10), mm = parseInt(p[1], 10);
    return isNaN(hh) || isNaN(mm) ? -1 : hh * 60 + mm;
  }
  function widgetShortDate(iso, special) {
    var wd = WD_LONG[weekdayOf(iso)].toLowerCase();
    return (special ? special + ', ' : wd + ', ') + fmtDate(iso);
  }
  function widgetDaySlots(iso) {
    return myClassLessons(iso).filter(function (l) { return l.subject; }).map(function (l) {
      var b = bellRange(l.num) || { start: '', end: '' };
      return { num: l.num, subject: l.subject, room: roomFor(l), start: b.start, end: b.end };
    });
  }
  // повторяет выбор дня из DiaryWidgetProvider.pickDay
  function widgetPickDay() {
    var pick = { hasData: false, dateLabel: '', tag: '', label: 'МАФЛА', all: [], focus: null };
    var now = new Date();
    var nowMin = now.getHours() * 60 + now.getMinutes();
    var today = isoDate(0);
    var tl = widgetDaySlots(today);
    if (tl.length) {
      pick.all = tl; pick.hasData = true;
      pick.dateLabel = widgetShortDate(today, 'Сегодня');
      var running = null, upcoming = null;
      tl.forEach(function (s) {
        var sm = widgetMinOf(s.start), em = widgetMinOf(s.end);
        if (sm >= 0 && sm <= nowMin && (em < 0 || nowMin < em)) running = s;
        if (!upcoming && sm > nowMin) upcoming = s;
      });
      if (running) { pick.focus = running; pick.label = 'СЕЙЧАС ИДЁТ'; pick.tag = 'идёт'; return pick; }
      if (upcoming) {
        pick.focus = upcoming;
        pick.label = 'СЛЕДУЮЩИЙ УРОК';
        var sm2 = widgetMinOf(upcoming.start);
        pick.tag = sm2 >= 0 ? widgetHm(sm2 - nowMin) : '';
        return pick;
      }
      return pick;
    }
    for (var d = 1; d <= 6; d++) {
      var date = isoDate(d);
      var dl = widgetDaySlots(date);
      if (!dl.length) continue;
      pick.all = dl; pick.focus = dl[0]; pick.hasData = true;
      pick.dateLabel = widgetShortDate(date, d === 1 ? 'Завтра' : '');
      pick.label = d === 1 ? 'ЗАВТРА · ПЕРВЫЙ УРОК' : 'СЛЕДУЮЩИЙ УЧЕБНЫЙ ДЕНЬ';
      pick.tag = d === 1 ? 'завтра' : '';
      return pick;
    }
    return pick;
  }
  function widgetPalette() {
    var mode = widgetThemeMode();
    var dark = mode === 'dark' || (mode === 'system' && systemDark());
    return dark
      ? { bg: '#141A24', border: '#222C3C', slot: '#0B0F16', text: '#E8ECF4', muted: '#94A0B5', accent: '#5B8CFF' }
      : { bg: '#FFFFFF', border: '#E2E8F2', slot: '#F2F5FA', text: '#1B2230', muted: '#6B7587', accent: '#2F6FED' };
  }
  function widgetPreviewShort(pick, pal) {
    var box = h('div', { class: 'wprev wprev-short', style: 'background:' + pal.bg + ';border-color:' + pal.border + ';color:' + pal.text + ';' });
    var left = h('div', { class: 'wprev-main' });
    var right = h('div', { class: 'wprev-side' });
    left.appendChild(h('div', { class: 'wprev-lab', style: 'color:' + pal.muted + ';' }, 'СЛЕДУЮЩИЙ УРОК'));
    if (!pick.hasData) {
      left.appendChild(h('div', { class: 'wprev-title' }, 'Уроков нет'));
      left.appendChild(h('div', { class: 'wprev-sub', style: 'color:' + pal.muted + ';' }, 'Расписание не загружено — откройте Мой дневник'));
    } else if (!pick.focus) {
      left.appendChild(h('div', { class: 'wprev-title' }, 'Уроки закончились'));
      left.appendChild(h('div', { class: 'wprev-sub', style: 'color:' + pal.muted + ';' }, pick.dateLabel + ' · уроков: ' + pick.all.length));
    } else {
      var f = pick.focus;
      var sub = pick.dateLabel;
      if (f.num > 0) sub += ' · ' + f.num + ' урок';
      if (f.room) sub += ' · каб. ' + f.room;
      if (f.start) sub += ' · ' + f.start + (f.end ? '–' + f.end : '');
      left.appendChild(h('div', { class: 'wprev-title' }, f.subject || 'Урок'));
      left.appendChild(h('div', { class: 'wprev-sub', style: 'color:' + pal.muted + ';' }, sub));
      right.appendChild(h('div', { class: 'wprev-when', style: 'color:' + pal.accent + ';' }, f.start || ''));
      if (pick.tag) right.appendChild(h('div', { class: 'wprev-tag', style: 'color:' + pal.muted + ';' }, pick.tag));
    }
    box.appendChild(left);
    box.appendChild(right);
    return box;
  }
  function widgetPreviewTall(pick, pal) {
    var box = h('div', { class: 'wprev wprev-tall', style: 'background:' + pal.bg + ';border-color:' + pal.border + ';color:' + pal.text + ';' });
    box.appendChild(h('div', { class: 'wprev-head' },
      h('b', null, pick.hasData ? pick.dateLabel : 'Расписание не загружено'),
      state.myCls ? h('span', { style: 'color:' + pal.muted + ';' }, state.myCls) : null));
    if (!pick.hasData || !pick.all.length) {
      box.appendChild(h('div', { class: 'wprev-empty', style: 'color:' + pal.muted + ';' }, 'Уроков нет — откройте Мой дневник'));
      return box;
    }
    var slots = h('div', { class: 'wprev-slots' });
    pick.all.slice(0, 5).forEach(function (s) {
      slots.appendChild(h('div', { class: 'wprev-slot', style: 'background:' + pal.slot + ';' },
        h('span', { class: 'wprev-num', style: 'color:' + pal.accent + ';' }, s.num > 0 ? String(s.num) : ''),
        h('span', { class: 'wprev-subj' }, s.subject || ''),
        h('span', { class: 'wprev-time', style: 'color:' + pal.muted + ';' }, s.start || '')));
    });
    box.appendChild(slots);
    return box;
  }
  function widgetPreviewFocus(pick, pal) {
    var box = h('div', { class: 'wprev wprev-focus', style: 'background:' + pal.bg + ';border-color:' + pal.border + ';color:' + pal.text + ';' });
    var lbl = !pick.hasData ? 'МАФЛА' : (!pick.focus ? 'ДЕНЬ' : (pick.label || 'СЛЕДУЮЩИЙ УРОК'));
    box.appendChild(h('div', { class: 'wprev-focus-top' },
      h('span', { style: 'color:' + pal.accent + ';' }, lbl),
      pick.tag ? h('span', { style: 'color:' + pal.muted + ';' }, pick.tag) : null));
    if (!pick.hasData) {
      box.appendChild(h('div', { class: 'wprev-focus-time', style: 'color:' + pal.accent + ';' }, '—'));
      box.appendChild(h('div', { class: 'wprev-focus-title' }, 'Уроков нет'));
      box.appendChild(h('div', { class: 'wprev-focus-sub', style: 'color:' + pal.muted + ';' }, 'Откройте Мой дневник, чтобы загрузить расписание'));
      return box;
    }
    if (!pick.focus) {
      box.appendChild(h('div', { class: 'wprev-focus-time', style: 'color:' + pal.accent + ';' }, '—'));
      box.appendChild(h('div', { class: 'wprev-focus-title' }, 'Уроки закончились'));
      box.appendChild(h('div', { class: 'wprev-focus-sub', style: 'color:' + pal.muted + ';' }, pick.dateLabel + ' · уроков: ' + pick.all.length));
      return box;
    }
    var f = pick.focus;
    var when = f.start ? f.start + (f.end ? '–' + f.end : '') : '—';
    var sub = [];
    if (f.num > 0) sub.push(f.num + ' урок');
    if (f.room) sub.push('каб. ' + f.room);
    if (state.myCls) sub.push(state.myCls);
    box.appendChild(h('div', { class: 'wprev-focus-time', style: 'color:' + pal.accent + ';' }, when));
    box.appendChild(h('div', { class: 'wprev-focus-title' }, f.subject || 'Урок'));
    box.appendChild(h('div', { class: 'wprev-focus-sub', style: 'color:' + pal.muted + ';' }, sub.join(' · ')));
    return box;
  }
  function widgetPreviewStrip(pick, pal) {
    var box = h('div', { class: 'wprev wprev-strip', style: 'background:' + pal.bg + ';border-color:' + pal.border + ';color:' + pal.text + ';' });
    var head = pick.hasData ? pick.dateLabel : 'Расписание не загружено';
    if (pick.hasData && state.myCls) head += ' · ' + state.myCls;
    box.appendChild(h('div', { class: 'wprev-strip-head' }, h('b', null, head)));
    if (!pick.hasData || !pick.all.length) {
      box.appendChild(h('div', { class: 'wprev-empty', style: 'color:' + pal.muted + ';' }, 'Уроков нет — откройте Мой дневник'));
      return box;
    }
    var row = h('div', { class: 'wprev-strip-slots' });
    pick.all.slice(0, 4).forEach(function (s) {
      var on = s === pick.focus;
      row.appendChild(h('div', { class: 'wprev-strip-slot', style: 'background:' + pal.slot + ';' },
        h('span', { class: 'wprev-strip-subj', style: 'color:' + (on ? pal.accent : pal.text) + ';' }, s.subject || 'Урок'),
        h('span', { class: 'wprev-strip-time', style: 'color:' + (on ? pal.accent : pal.muted) + ';' },
          (s.num > 0 ? s.num + (s.start ? ' · ' + s.start : '') : (s.start || '')))));
    });
    box.appendChild(row);
    return box;
  }

  // ---------- Сетевой Город ----------
  function mondayOf(iso) {
    var wd = weekdayOf(iso);
    var shift = wd === 0 ? -6 : 1 - wd;
    return addDays(iso, shift);
  }
  function hhmm(t) {
    var m = String(t || '').match(/(\d{1,2}):(\d{2})/);
    return m ? (m[1].length < 2 ? '0' : '') + m[1] + ':' + m[2] : '';
  }
  function sgoWeeks() {
    var monday = mondayOf(isoDate(0));
    return [monday, addDays(monday, 7)];
  }
  // сохранённые логин и пароль для автоматического входа
  var sgoAutoFailAt = 0;
  // ---------- выбранный электронный дневник ----------
  function diaryId() { return state.diary || 'sgo'; }
  function diarySystem() {
    var id = diaryId();
    for (var i = 0; i < DIARY_SYSTEMS.length; i++) if (DIARY_SYSTEMS[i].id === id) return DIARY_SYSTEMS[i];
    return DIARY_SYSTEMS[0];
  }
  function diaryName() { return diarySystem().name; }
  function sgoRemembered() {
    var c = state.sgoCreds;
    if (!c || !c.login || !c.password) return null;
    if (c.diary && c.diary !== diaryId()) return null;
    if (!c.schoolId) return null;
    return c;
  }
  function sgoAutoLogin(cb) {
    var c = sgoRemembered();
    var sys = diarySystem();
    if (!c) { cb(new Error('Сначала войдите в дневник «' + sys.name + '»')); return; }
    if (sgoAutoFailAt && Date.now() - sgoAutoFailAt < 60000) {
      cb(new Error('Не удалось войти в «' + sys.name + '» автоматически — войдите заново.'));
      return;
    }
    var p = SGO.login({ baseUrl: c.baseUrl, schoolId: c.schoolId, login: c.login, password: c.password }).then(function (info) {
      info.schoolId = c.schoolId;
      info.schoolName = c.schoolName || '';
      return info;
    });
    p.then(function (info) {
      var prev = state.sgo || {};
      if (!info.schoolName && prev.schoolName) info.schoolName = prev.schoolName;
      info.synced = prev.synced || '';
      state.sgo = info;
      sgoAutoFailAt = 0;
      save();
      cb(null, info);
    }).catch(function (e) {
      sgoAutoFailAt = Date.now();
      cb(e);
    });
  }
  function sgoSessionExpired(e) {
    return !!(e && /истекла|Сессия/i.test(String(e.message || e)));
  }
  function sgoDiaryWeeks(cb) { sgoDiaryWeeksTry(cb, true); }
  function sgoDiaryWeeksTry(cb, canRelogin) {
    var s = state.sgo;
    var sys = diarySystem();
    if (!s || !s.token) {
      if (canRelogin && sgoRemembered()) {
        sgoAutoLogin(function (err) {
          if (err) { cb(err); return; }
          sgoDiaryWeeksTry(cb, false);
        });
        return;
      }
      cb(new Error('Сначала войдите в дневник «' + sys.name + '»')); return;
    }
    var weeks = sgoWeeks();
    var p = Promise.all(weeks.map(function (ws) {
      return SGO.diary({
        token: s.token, baseUrl: s.baseUrl, studentId: s.studentId, yearId: s.yearId,
        weekStart: ws, weekEnd: addDays(ws, 6)
      });
    }));
    p.then(function (list) { cb(null, list); }).catch(function (e) {
      if (canRelogin && sgoSessionExpired(e) && sgoRemembered()) {
        sgoAutoLogin(function (err) {
          if (err) { cb(e); return; }
          sgoDiaryWeeksTry(cb, false);
        });
        return;
      }
      cb(e);
    });
  }
  function syncLessonsFrom(list) {
    var dates = {}, lessons = [], bells = {};
    var cls = state.sgo.className || state.myCls || 'Класс';
    list.forEach(function (res) {
      (res.weekDays || []).forEach(function (day) {
        var date = String(day.date || '').slice(0, 10);
        if (!date) return;
        dates[date] = 1;
        (day.lessons || []).forEach(function (l) {
          if (!l.number || !l.subjectName) return;
          lessons.push({
            cls: cls, day: weekdayOf(date), date: date, num: l.number,
            subject: l.subjectName, room: l.room ? String(l.room) : '', teacher: ''
          });
          var a = hhmm(l.startTime), b = hhmm(l.endTime);
          if (a && b) bells[l.number] = a + '-' + b;
        });
      });
    });
    if (!lessons.length) return 0;
    state.lessons = state.lessons.filter(function (x) { return !dates[x.date]; }).concat(lessons);
    Object.keys(bells).forEach(function (n) { state.bells[+n - 1] = bells[n]; });
    if (classes().indexOf(cls) >= 0) state.myCls = cls;
    else if (!state.myCls) state.myCls = cls;
    state.sgo.synced = isoDate(0);
    return lessons.length;
  }
  function stripHtml(s) {
    return String(s == null ? '' : s)
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|tr)>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ').replace(/&laquo;/g, '«').replace(/&raquo;/g, '»')
      .replace(/&mdash;/g, '—').replace(/&ndash;/g, '–')
      .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x27;/g, "'")
      .replace(/&#(\d+);/g, function (_, n) { try { return String.fromCharCode(+n); } catch (e) { return ''; } })
      .replace(/[ \t]+\n/g, '\n').replace(/\n{2,}/g, '\n').trim();
  }
  function isHomeworkType(a) {
    var types = (state.sgo && state.sgo.assignmentTypes) || {};
    var tname = a && a.typeName != null ? String(a.typeName) : '';
    if (!tname && a && a.typeId != null && types[String(a.typeId)]) tname = types[String(a.typeId)];
    if (tname) return /домаш|дз|homework|д\/з/i.test(tname);
    // если типов нет — считаем домашним всё, кроме явно классной работы
    return true;
  }
  function syncGradesFrom(list, firstSync) {
    var fresh = [], seen = {};
    var srcId = diaryId();
    if (firstSync == null) firstSync = !state.sgo.synced;
    list.forEach(function (res) {
      (res.weekDays || []).forEach(function (day) {
        var date = String(day.date || '').slice(0, 10);
        (day.lessons || []).forEach(function (l) {
          var subj = l.subjectName || l.subject || '';
          (l.assignments || []).forEach(function (a) {
            if (!a) return;
            var m = (a.mark && typeof a.mark === 'object') ? a.mark : null;
            var raw = m ? m.mark : (typeof a.mark === 'number' || typeof a.mark === 'string' ? a.mark : null);
            var val = raw == null || raw === '' ? null : (+raw);
            if (val == null || isNaN(val)) return;
            var key = srcId + ':' + date + ':' + subj + ':' + (a.id != null ? a.id : (l.number + ':' + a.assignmentName));
            if (seen[key]) return;
            seen[key] = 1;
            var w = m && m.weight != null ? +m.weight : (a.weight != null ? +a.weight : 1);
            if (!(w > 0)) w = 1;
            fresh.push({
              id: key, sgoId: a.id != null ? a.id : null, subject: subj || 'Предмет',
              value: val, weight: w, date: date,
              comment: stripHtml(a.assignmentName || ''), src: srcId
            });
          });
        });
      });
    });
    state.grades = state.grades.filter(function (g) { return g.src !== srcId; }).concat(fresh);
    if (firstSync) {
      // при первом входе просто запоминаем всё как уже известное, без шквала уведомлений
      fresh.forEach(function (g) { if (state.seen.grades.indexOf(g.id) < 0) state.seen.grades.push(g.id); });
    } else {
      notifyFresh(fresh, []);
    }
    return fresh.length;
  }
  // ближайший (после указанной даты) урок этого предмета в загруженном расписании
  function nextLessonDate(afterIso, subject) {
    var best = '';
    state.lessons.forEach(function (l) {
      if (!l.date || l.date <= afterIso) return;
      if (state.myCls && l.cls !== state.myCls) return;
      if (String(l.subject) !== String(subject)) return;
      if (!best || l.date < best) best = l.date;
    });
    return best;
  }
  function syncHomeworkFrom(list, firstSync) {
    var fresh = [], seen = {};
    var srcId = diaryId();
    if (firstSync == null) firstSync = !state.sgo.synced;
    list.forEach(function (res) {
      (res.weekDays || []).forEach(function (day) {
        var date = String(day.date || '').slice(0, 10);
        (day.lessons || []).forEach(function (l) {
          var subj = l.subjectName || l.subject || '';
          (l.assignments || []).forEach(function (a) {
            if (!a) return;
            var name = stripHtml(a.assignmentName || a.content || a.name || '');
            if (!name) return;
            if (!isHomeworkType(a)) return;
            var m = (a.mark && typeof a.mark === 'object') ? a.mark : null;
            var due = String(a.dueDate || (m && m.dueDate) || '').slice(0, 10);
            if (!/^\d{4}-\d{2}-\d{2}$/.test(due)) due = nextLessonDate(date, subj) || date;
            var key = srcId + ':' + date + ':' + subj + ':' + (a.id != null ? a.id : name);
            if (seen[key]) return;
            seen[key] = 1;
            fresh.push({
              id: key, sgoId: a.id != null ? a.id : null, subject: subj || 'Предмет',
              text: name, due: due, date: date, done: false, src: srcId
            });
          });
        });
      });
    });
    var wasDone = {};
    state.homework.forEach(function (t) { if (t.src === srcId && t.done) wasDone[t.id] = 1; });
    fresh.forEach(function (t) { if (wasDone[t.id]) t.done = true; });
    state.homework = state.homework.filter(function (t) { return t.src !== srcId; }).concat(fresh);
    if (firstSync) {
      fresh.forEach(function (t) { if (state.seen.hw.indexOf(t.id) < 0) state.seen.hw.push(t.id); });
    } else {
      notifyFresh([], fresh);
    }
    return fresh.length;
  }
  function sgoSync(cb) {
    sgoSyncAll(function (err, r) { cb(err, r && r.lessons); });
  }
  // кнопка «Синхронизировать» в настройках: расписание + оценки + ДЗ
  function sgoSyncAll(cb) {
    sgoDiaryWeeks(function (err, list) {
      if (err) { cb(err); return; }
      var first = !state.sgo.synced;
      var nL = syncLessonsFrom(list);
      var nG = syncGradesFrom(list, first);
      var nH = syncHomeworkFrom(list, first);
      state.sgo.synced = isoDate(0);
      save();
      scheduleNotifications();
      cb(null, { lessons: nL, grades: nG, homework: nH });
    });
  }
  function syncGrades(cb) {
    sgoDiaryWeeks(function (err, list) {
      if (err) { cb(err); return; }
      var n = syncGradesFrom(list, !state.sgo.synced);
      save(); scheduleNotifications();
      cb(null, n);
    });
  }
  function syncHomework(cb) {
    sgoDiaryWeeks(function (err, list) {
      if (err) { cb(err); return; }
      var n = syncHomeworkFrom(list, !state.sgo.synced);
      save(); scheduleNotifications();
      cb(null, n);
    });
  }

  function sgoSection(root) {
    var box = h('div', { class: 'card' });
    if (ui.sgoFlash) {
      box.appendChild(h('div', { class: 'msg ' + ui.sgoFlash.cls }, ui.sgoFlash.text));
      ui.sgoFlash = null;
    }
    var s = state.sgo;
    var sys = diarySystem();
    if (s && s.token) {
      box.appendChild(h('p', null,
        h('b', null, (s.studentName || 'Ученик') + (s.className ? ', ' + s.className : ''))));
      if (s.schoolName) box.appendChild(h('p', { class: 'muted' }, s.schoolName));
      if (s.baseUrl) box.appendChild(h('p', { class: 'muted' }, 'Сервер: ' + sgoBaseHost(s.baseUrl)));
      box.appendChild(h('p', { class: 'muted' }, s.synced
        ? 'Последняя синхронизация: ' + fmtDate(s.synced)
        : 'Синхронизация ещё не выполнялась'));
      box.appendChild(btn('Синхронизировать всё', '', function () {
        ui.sgoFlash = { cls: '', text: 'Загружаю расписание, оценки и ДЗ…' }; render();
        sgoSyncAll(function (err, r) {
          ui.sgoFlash = err
            ? { cls: 'err', text: 'Не удалось синхронизировать: ' + (err.message || err) }
            : { cls: 'ok', text: 'Обновлено: уроков — ' + r.lessons + ', оценок — ' + r.grades + ', заданий — ' + r.homework + '.' };
          render(); scheduleNotifications();
        });
      }));
      if (sgoRemembered()) box.appendChild(h('p', { class: 'muted' }, 'Логин и пароль сохранены на устройстве — вход выполняется автоматически.'));
      box.appendChild(h('div', { class: 'row' },
        btn('Войти заново', 'ghost', function () { openDiaryWindow(); }),
        btn('Выйти', 'ghost', function () {
          if (!confirm('Выйти из «' + sys.name + '»? Сохранённый логин и пароль будут удалены, загруженные данные останутся.')) return;
          state.sgo = null; state.sgoCreds = null; sgoAutoFailAt = 0; save(); render();
        })));
    } else {
      box.appendChild(h('p', { class: 'muted' },
        'Войдите в «' + sys.name + '», чтобы расписание, оценки и ДЗ загружались автоматически. Логин и пароль сохраняются на устройстве, чтобы не вводить их каждый раз.'));
      box.appendChild(btn('Войти: ' + sys.name, '', function () { openDiaryWindow(); }));
    }
    root.appendChild(box);
  }
  // регионы «Сетевой Город. Образование» — у всех одинаковый API /webapi
  var SGO_REGIONS = [
    { base: 'sgo.cit73.ru', name: 'Ульяновская область — sgo.cit73.ru' },
    { base: 'sgo.edu-74.ru', name: 'Челябинская область — sgo.edu-74.ru' },
    { base: 'sgo1.edu71.ru', name: 'Тульская область — sgo1.edu71.ru' },
    { base: 'sgo.tomedu.ru', name: 'Томская область — sgo.tomedu.ru' },
    { base: 'sgo.e-mordovia.ru', name: 'Республика Мордовия — sgo.e-mordovia.ru' },
    { base: 'region.zabedu.ru', name: 'Забайкальский край — region.zabedu.ru' },
    { base: 'netschool-adm.edu22.info', name: 'Алтайский край — netschool-adm.edu22.info' },
    { base: '__custom__', name: 'Другой адрес сайта…' }
  ];
  function sgoBaseHost(base) {
    return String(base || '').trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '').toLowerCase();
  }
  function sgoOriginFromBase(base) {
    var s = String(base || 'sgo.cit73.ru').trim();
    if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
    s = s.replace(/\/+$/, '').replace(/\/webapi$/i, '');
    return s + '/';
  }
  function sgoIsKnownBase(host) {
    return SGO_REGIONS.some(function (r) { return r.base === host; });
  }
  // форма входа в Сетевой Город (общая для экрана входа и окна «Войти заново»)
  function sgoLoginForm(onLogged) {
    var saved = state.sgoCreds || {};
    var savedHost = sgoBaseHost(saved.baseUrl || '');
    var savedCustom = savedHost && !sgoIsKnownBase(savedHost);
    var regionSel = h('select', { class: 'sgo-region', 'aria-label': 'Регион Сетевого Города' }, SGO_REGIONS.map(function (r) {
      var sel = r.base === '__custom__' ? savedCustom : (savedHost === r.base || (!savedHost && r.base === 'sgo.cit73.ru'));
      return h('option', { value: r.base, selected: sel ? 'selected' : false }, r.name);
    }));
    var customBase = h('input', {
      type: 'url', value: savedCustom ? (saved.baseUrl || '') : '',
      placeholder: 'Адрес сайта, например https://sgo.edu-74.ru',
      autocapitalize: 'none'
    });
    function isCustom() { return regionSel.value === '__custom__'; }
    function curBase() { return isCustom() ? customBase.value.trim() : regionSel.value; }
    var school = saved.schoolId ? { id: saved.schoolId, shortName: saved.schoolName || '', name: saved.schoolName || '' } : null;
    var search = h('input', { type: 'search', placeholder: 'Название школы, например «СШ № 35»' });
    var results = h('div', { class: 'sgo-results' });
    var schoolLabel = h('div', { class: 'muted' }, school ? 'Школа: ' + (saved.schoolName || 'сохранена') : 'Школа не выбрана');
    function resetSchool() {
      school = null;
      results.textContent = '';
      schoolLabel.textContent = 'Школа не выбрана';
    }
    function syncCustom() { customBase.style.display = isCustom() ? '' : 'none'; }
    regionSel.addEventListener('change', function () { syncCustom(); resetSchool(); });
    customBase.addEventListener('change', resetSchool);
    syncCustom();
    var loginIn = h('input', { value: saved.login || '', placeholder: 'Логин Сетевого Города', autocapitalize: 'none', autocomplete: 'username' });
    var passIn = h('input', { type: 'password', value: saved.password || '', placeholder: 'Пароль', autocomplete: 'current-password' });
    var rememberCb = h('input', { id: 'sgoRemember', type: 'checkbox', checked: 'checked' });
    var rememberRow = h('label', { class: 'remember-row', for: 'sgoRemember' }, rememberCb, h('span', null, 'Запомнить логин и пароль'));
    var status = h('div', { class: 'msg' });
    var enter = h('button', { type: 'button', class: 'btn' }, 'Войти');
    function doSearch() {
      var q = search.value.trim();
      if (q.length < 2) {
        status.className = 'msg err'; status.textContent = 'Введите хотя бы 2 буквы названия школы.';
        return;
      }
      if (isCustom() && !customBase.value.trim()) {
        status.className = 'msg err'; status.textContent = 'Укажите адрес сайта Сетевого Города.';
        return;
      }
      status.className = 'msg'; status.textContent = 'Ищу школу…';
      results.textContent = '';
      school = null;
      schoolLabel.textContent = 'Школа не выбрана';
      SGO.searchSchools(q, curBase()).then(function (list) {
        status.textContent = list.length ? 'Найдено школ: ' + list.length + '. Выберите свою.' : 'Ничего не найдено.';
        list.slice(0, 20).forEach(function (sch) {
          results.appendChild(btn(sch.shortName || sch.name, 'ghost', function () {
            school = sch;
            schoolLabel.textContent = 'Школа: ' + (sch.shortName || sch.name);
          }));
        });
      }).catch(function (e) {
        status.className = 'msg err'; status.textContent = 'Ошибка поиска: ' + (e.message || e);
      });
    }
    enter.addEventListener('click', function () {
      if (!school) {
        status.className = 'msg err'; status.textContent = 'Сначала найдите и выберите школу.';
        return;
      }
      var u = loginIn.value.trim(), p = passIn.value;
      if (!u || !p) {
        status.className = 'msg err'; status.textContent = 'Введите логин и пароль.';
        return;
      }
      var selectedBase = curBase();
      if (isCustom() && !selectedBase) {
        status.className = 'msg err'; status.textContent = 'Укажите адрес сайта Сетевого Города.';
        return;
      }
      enter.disabled = true;
      status.className = 'msg'; status.textContent = 'Вход…';
      SGO.login({ baseUrl: selectedBase, schoolId: school.id, login: u, password: p }).then(function (info) {
        info.schoolId = school.id;
        info.schoolName = school.shortName || school.name;
        info.synced = '';
        state.sgo = info;
        if (rememberCb.checked) {
          state.sgoCreds = {
            diary: 'sgo', baseUrl: info.baseUrl || selectedBase,
            login: u, password: p, schoolId: school.id, schoolName: info.schoolName
          };
        } else {
          state.sgoCreds = null;
        }
        sgoAutoFailAt = 0;
        save();
        if (onLogged) onLogged(info);
      }).catch(function (e) {
        enter.disabled = false;
        status.className = 'msg err';
        status.textContent = (e && e.message) || 'Не удалось войти';
      });
    });
    return h('div', { class: 'sgo-form' },
      h('label', { class: 'setlabel' }, 'Регион / сервер Сетевого Города'),
      regionSel,
      customBase,
      h('p', { class: 'muted' }, 'Если вашего региона нет в списке — выберите «Другой адрес сайта…» и укажите адрес из браузера, например https://sgo.edu-74.ru. Поиск школ и вход пойдут через выбранный сервер.'),
      h('div', { class: 'row' }, search, btn('Найти', 'ghost', doSearch)),
      results,
      schoolLabel,
      loginIn,
      passIn,
      rememberRow,
      enter,
      status,
      btn('Открыть сайт для входа', 'ghost', function () { openSite(sgoOriginFromBase(curBase())); }));
  }
  // ---------- открытие сайта дневника (фолбэк, если вход через приложение не сработал) ----------
  function openSite(url) {
    try {
      var w = window.open(url, '_system');
      if (!w) window.open(url, '_blank');
    } catch (e) {
      try { window.open(url, '_blank'); } catch (e2) { /* пусто */ }
    }
  }
  function openDiaryWindow() {
    var bg = h('div', { class: 'modal-bg' });
    function close() { if (bg.parentNode) bg.parentNode.removeChild(bg); }
    function afterLogin(info) {
      close();
      ui.sgoFlash = { cls: 'ok', text: 'Вход выполнен' + (info.studentName ? ': ' + info.studentName : '') + '. Загружаю данные…' };
      render();
      sgoSyncAll(function (err, r) {
        ui.sgoFlash = err
          ? { cls: 'err', text: 'Вошли, но данные не загрузились: ' + (err.message || err) }
          : { cls: 'ok', text: 'Загружено: уроков — ' + r.lessons + ', оценок — ' + r.grades + ', заданий — ' + r.homework + '.' };
        render(); scheduleNotifications();
      });
    }
    var intro = 'Найдите свою школу и введите логин и пароль от Сетевого Города. Логин и пароль сохраняются на устройстве, чтобы не вводить их каждый раз.';
    bg.appendChild(h('div', { class: 'modal' },
      h('h3', null, 'Вход: Сетевой Город'),
      h('p', { class: 'muted' }, intro),
      sgoLoginForm(afterLogin),
      h('button', { type: 'button', class: 'btn ghost', onclick: close }, 'Закрыть')));
    bg.addEventListener('click', function (e) { if (e.target === bg) close(); });
    document.body.appendChild(bg);
  }

  // ---------- выбор электронного дневника ----------
  var DIARY_SYSTEMS = [
    { id: 'sgo', name: 'Сетевой Город', desc: 'Сетевой Город. Образование (sgo.cit73.ru и другие регионы) — вход по логину и паролю', available: true }
  ];
  function switchDiary(id) {
    var old = state.diary || 'sgo';
    if (old === id) return;
    state.credsByDiary = state.credsByDiary || {};
    state.credsByDiary[old] = state.sgoCreds || null;
    state.diary = id;
    state.sgo = null;
    state.sgoCreds = state.credsByDiary[id] || null;
    sgoAutoFailAt = 0;
    save();
  }
  function diaryChooser() {
    var cur = state.diary || 'sgo';
    var box = h('div', { class: 'card diary-list' });
    DIARY_SYSTEMS.forEach(function (d) {
      var on = cur === d.id;
      box.appendChild(h('button', {
        type: 'button', class: 'diary-opt' + (on ? ' on' : ''),
        onclick: function () { switchDiary(d.id); render(); }
      },
        h('span', { class: 'diary-opt-main' }, h('b', null, d.name), h('span', { class: 'muted diary-desc' }, d.desc)),
        on ? h('span', { class: 'tag' }, 'выбран') : (d.beta ? h('span', { class: 'tag' }, 'бета') : null)));
    });
    box.appendChild(h('p', { class: 'muted' }, 'Сейчас в приложении поддерживается «Сетевой Город». Если вашего электронного дневника нет в списке — напишите разработчику в Telegram.'));
    return box;
  }

  // Telegram разработчика (поддержка, пожелания и добавление новых дневников)
  var TG_USER = 'spombl';
  function tgLink(text) {
    return 'https://t.me/' + TG_USER + '?text=' + encodeURIComponent(text);
  }

  // ---------- страница входа при первом запуске ----------
  function viewLogin(root) {
    root.appendChild(h('div', { class: 'card' },
      h('b', { class: 'login-hero-title' }, 'Добро пожаловать в «Мой дневник»'),
      h('p', { class: 'muted' }, 'Подключите электронный дневник вашей школы — расписание, оценки и домашние задания будут загружаться автоматически.')));

    root.appendChild(h('h2', null, 'Электронный дневник'));
    root.appendChild(diaryChooser());

    var tgMissingText = 'Привет! Хочу пользоваться приложением «Мой дневник», но моего электронного дневника нет в списке. Мой дневник (город/регион и сайт): ';
    root.appendChild(h('div', { class: 'card' },
      h('b', null, 'Нет нужного дневника?'),
      h('p', { class: 'muted' }, 'Если вашего электронного дневника или региона нет в списке — напишите разработчику в Telegram @' + TG_USER + ', он добавит его в приложение. Заготовка сообщения подставится сама — допишите название дневника и город.'),
      h('a', { class: 'btn ghost', href: tgLink(tgMissingText), target: '_blank', rel: 'noopener', 'aria-label': 'Написать разработчику в Telegram о своём дневнике' }, 'Написать в Telegram @' + TG_USER)));

    root.appendChild(h('h2', null, 'Вход: Сетевой Город'));
    var box = h('div', { class: 'card' });
    box.appendChild(h('p', { class: 'muted' }, 'Найдите свою школу и введите логин и пароль от Сетевого Города. Логин и пароль сохраняются на устройстве, чтобы не вводить их каждый раз.'));
    box.appendChild(sgoLoginForm(function (info) {
      state.onboarded = true;
      save();
      ui.tab = 'schedule';
      render();
      sgoSyncAll(function () { render(); scheduleNotifications(); });
    }));
    root.appendChild(box);

    root.appendChild(btn('Продолжить без входа', 'ghost', function () {
      state.onboarded = true; save(); render();
    }));
    root.appendChild(h('p', { class: 'muted' }, 'Войти в дневник можно позже в разделе «Ещё».'));
  }

  // ---------- настройки ----------
  function toggleRow(label, desc, checked, onchange) {
    var id = 'tg_' + uid();
    return h('div', { class: 'row tg-row' },
      h('div', { class: 'main' },
        h('label', { for: id, class: 'tg-label' }, h('b', null, label)),
        desc ? h('div', { class: 'muted' }, desc) : null),
      h('input', { id: id, type: 'checkbox', class: 'tg', checked: checked ? 'checked' : false, onchange: onchange }));
  }
  // отдельный подраздел «Уроки» внутри «Ещё»
  function viewLessonSettings(root) {
    root.appendChild(h('button', {
      type: 'button', class: 'backbtn',
      onclick: function () { ui.settingsSub = null; render(); }
    }, '‹ Назад'));
    if (ui.settingsMsg) {
      root.appendChild(h('div', { class: 'msg ' + ui.settingsMsg.cls }, ui.settingsMsg.text));
      ui.settingsMsg = null;
    }

    var lsnCard = h('div', { class: 'card' });
    lsnCard.appendChild(toggleRow('Напоминать о начале урока', 'Пуш придёт перед каждым уроком вашего класса',
      state.settings.lessonReminders, function (e) {
        var on = e.target.checked;
        if (on) {
          requestNotifPermission(function (ok, err) {
            if (!ok) {
              state.settings.lessonReminders = false; save();
              ui.settingsMsg = { cls: 'err', text: err || 'Нет разрешения на уведомления' };
              render(); return;
            }
            state.settings.lessonReminders = true; save();
            scheduleNotifications();
            ui.settingsMsg = { cls: 'ok', text: 'Напоминания о начале уроков включены' };
            render();
          });
        } else {
          state.settings.lessonReminders = false; save(); scheduleNotifications();
          render();
        }
      }));
    var curMin = Math.round(+state.settings.lessonMinutes) || 10;
    if (curMin < 1) curMin = 10;
    if (curMin > 1440) curMin = 1440;
    var presetMins = [5, 10, 15, 20, 30, 45, 60];
    var customInp;
    var minSel = h('select', {
      onchange: function (e) {
        if (e.target.value === 'custom') {
          if (customInp) { customInp.focus(); if (customInp.select) customInp.select(); }
          return;
        }
        var v = Math.max(1, Math.min(1440, +e.target.value || 10));
        state.settings.lessonMinutes = v;
        if (customInp) customInp.value = String(v);
        save(); scheduleNotifications();
      }
    }, presetMins.map(function (m) {
      return h('option', { value: String(m), selected: curMin === m }, 'За ' + m + ' ' + minWord(m) + ' до урока');
    }).concat([
      h('option', { value: 'custom', selected: presetMins.indexOf(curMin) < 0 }, 'Своё время…')
    ]));
    lsnCard.appendChild(h('label', { class: 'setlabel' }, 'За сколько минут предупреждать о начале урока'));
    lsnCard.appendChild(minSel);
    customInp = h('input', {
      type: 'number', min: '1', max: '1440', step: '1', inputmode: 'numeric',
      value: String(curMin), placeholder: 'например, 25',
      'aria-label': 'Своё время напоминания в минутах',
      onchange: function (e) {
        var v = Math.round(+e.target.value);
        if (!isFinite(v) || v < 1) v = 10;
        if (v > 1440) v = 1440;
        e.target.value = String(v);
        state.settings.lessonMinutes = v;
        if (minSel) minSel.value = presetMins.indexOf(v) >= 0 ? String(v) : 'custom';
        save(); scheduleNotifications();
      }
    });
    lsnCard.appendChild(h('label', { class: 'setlabel' }, 'Своё время, минут (1–1440)'));
    lsnCard.appendChild(customInp);
    lsnCard.appendChild(h('p', { class: 'muted' }, state.myCls
      ? 'Напоминания считаются по урокам класса ' + state.myCls + ' на неделю вперёд. Скрытые уроки не учитываются.'
      : 'Сначала выберите свой класс в расписании (кнопка «Сделать … моим классом»).'));
    root.appendChild(lsnCard);

    // Скрытие уроков (по предмету, во всех днях)
    root.appendChild(h('h3', null, 'Скрыть уроки'));
    var mySubs = state.myCls ? subjectsFor(state.myCls).filter(function (s) { return state.lessons.some(function (l) { return l.subject === s && l.cls === state.myCls; }); }) : [];
    var skCard = h('div', { class: 'card' });
    skCard.appendChild(h('p', { class: 'muted' }, mySubs.length
      ? 'Отметьте уроки, которые нужно скрыть. Выбранный урок скроется из расписания, напоминаний и виджета во всех днях.'
      : 'Сначала выберите свой класс в расписании (кнопка «Сделать … моим классом»). Тогда здесь появится список уроков.'));
    mySubs.forEach(function (s) {
      var id = 'sk_' + uid();
      skCard.appendChild(h('div', { class: 'row tg-row' },
        h('div', { class: 'main' }, h('label', { for: id, class: 'tg-label' }, h('b', null, s))),
        h('input', {
          id: id, type: 'checkbox', class: 'tg', checked: isSubjectHidden(s) ? 'checked' : false,
          onchange: function (e) {
            var hs = state.settings.hiddenSubjects.filter(function (x) { return x !== s; });
            if (e.target.checked) hs.push(s);
            state.settings.hiddenSubjects = hs;
            save(); scheduleNotifications(); render();
          }
        })));
    });
    root.appendChild(skCard);

    // Кабинеты по предметам
    root.appendChild(h('h3', null, 'Кабинеты'));
    var roomCard = h('div', { class: 'card' });
    var allSubs = {};
    state.lessons.forEach(function (l) { if (state.myCls && l.cls !== state.myCls) return; if (l.subject) allSubs[l.subject] = 1; });
    Object.keys(state.rooms).forEach(function (s) { if (state.rooms[s]) allSubs[s] = 1; });
    var roomSubs = Object.keys(allSubs).sort(function (a, b) { return a.localeCompare(b, 'ru'); });
    roomCard.appendChild(h('p', { class: 'muted' }, roomSubs.length
      ? 'Укажите кабинет для каждого урока. Он заменит кабинет из расписания в дневнике, напоминаниях и виджете.'
      : 'Список уроков появится после загрузки расписания.'));
    roomSubs.forEach(function (s) {
      var inp = h('input', {
        type: 'text', value: state.rooms[s] || '', placeholder: 'кабинет', class: 'roominp',
        'aria-label': 'Кабинет для урока ' + s,
        onchange: function (e) {
          var v = e.target.value.trim();
          if (v) state.rooms[s] = v; else delete state.rooms[s];
          save(); scheduleNotifications();
        }
      });
      roomCard.appendChild(h('div', { class: 'row roomrow' },
        h('div', { class: 'roomname' }, s), inp));
    });
    root.appendChild(roomCard);

    // Время уроков
    root.appendChild(h('h3', null, 'Время уроков'));
    var bellsTa = h('textarea', { rows: '8' });
    bellsTa.value = state.bells.join('\n');
    root.appendChild(h('div', { class: 'card' },
      h('p', { class: 'muted' }, 'По одной строке на урок, например 08:30-09:15.'),
      bellsTa,
      btn('Сохранить время', '', function () {
        var lines = bellsTa.value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
        if (lines.length) { state.bells = lines; save(); alert('Сохранено'); }
      })));
  }
  function viewSettings(root) {
    if (ui.settingsSub === 'lessons') { viewLessonSettings(root); return; }
    if (ui.settingsMsg) {
      root.appendChild(h('div', { class: 'msg ' + ui.settingsMsg.cls }, ui.settingsMsg.text));
      ui.settingsMsg = null;
    }

    // Электронный дневник
    root.appendChild(h('h2', null, 'Электронный дневник'));
    root.appendChild(diaryChooser());

    // Подключение выбранного дневника
    root.appendChild(h('h2', null, diaryName()));
    sgoSection(root);

    // Уроки — отдельный подраздел
    root.appendChild(h('div', { class: 'card navcard' },
      h('button', {
        type: 'button', class: 'navrow',
        onclick: function () { ui.settingsSub = 'lessons'; render(); }
      },
        h('span', { class: 'navrow-main' },
          h('b', null, 'Уроки'),
          h('span', { class: 'muted' }, 'Напоминания, скрытие уроков, кабинеты, время уроков')),
        h('span', { class: 'navrow-arrow', 'aria-hidden': 'true' }, '›'))));

    // Уведомления
    root.appendChild(h('h2', null, 'Уведомления'));
    var ntf = h('div', { class: 'card' });
    ntf.appendChild(toggleRow('Пуш-уведомления', 'Напоминания о домашнем задании и расписании на завтра',
      state.settings.notifications, function (e) {
        var on = e.target.checked;
        if (on) {
          requestNotifPermission(function (ok, err) {
            if (!ok) {
              state.settings.notifications = false; save();
              ui.settingsMsg = { cls: 'err', text: err || 'Нет разрешения на уведомления' };
              render(); return;
            }
            state.settings.notifications = true; save();
            scheduleNotifications();
            ui.settingsMsg = { cls: 'ok', text: 'Уведомления включены' };
            render();
          });
        } else {
          state.settings.notifications = false; save(); scheduleNotifications();
          render();
        }
      }));
    ntf.appendChild(h('p', { class: 'muted' }, 'Включите, чтобы получать напоминания на телефон. При первом включении разрешите уведомления.'));
    root.appendChild(ntf);

    // Внешний вид
    root.appendChild(h('h2', null, 'Внешний вид'));
    var stg = state.settings;
    var modeCur = stg.themeMode || 'system';
    var wTheme = stg.widgetTheme || 'app';
    var wThemeOpts = [['app', 'Как в приложении'], ['light', 'Светлая'], ['dark', 'Тёмная'], ['system', 'Как в системе']];
    var modeOpts = [['system', 'Как в системе'], ['light', 'Светлая'], ['dark', 'Тёмная']];
    var custom = state.customThemes || [];
    function removeCustomTheme(id) {
      state.customThemes = custom.filter(function (t) { return t.id !== id; });
      if (stg.lightTheme === id) stg.lightTheme = 'light';
      if (stg.darkTheme === id) stg.darkTheme = 'dark';
      save(); applyTheme(); render();
    }
    function themeSwitch(key, id) {
      if (stg[key] === id) return;
      withTransition(function () {
        stg[key] = id; save(); applyTheme(); render();
      });
    }
    function themeCard(t, key) {
      var cur = stg[key];
      return h('button', {
        type: 'button', class: 'theme-card' + (cur === t.id ? ' on' : ''),
        'aria-label': 'Тема ' + t.name,
        onclick: function () { themeSwitch(key, t.id); }
      },
        h('span', { class: 'theme-preview', style: 'background:' + t.sw.bg + ';' },
          h('span', { class: 'tp-card', style: 'background:' + t.sw.card + ';' }),
          h('span', { class: 'tp-accent', style: 'background:' + t.sw.accent + ';' })),
        h('span', { class: 'theme-name' }, t.name),
        t.hint ? h('span', { class: 'theme-kind' }, t.hint) : null);
    }
    function createCustomThemeForm() {
      var f = h('form', { class: 'card', onsubmit: function (e) {
        e.preventDefault();
        var el = e.target.elements;
        var name = String(el.tname.value || '').trim() || 'Моя тема';
        var isDark = el.tmode.value === 'dark';
        var t = buildCustomTheme(name, isDark, el.tbg.value, el.tcard.value, el.ttext.value, el.taccent.value);
        if (!Array.isArray(state.customThemes)) state.customThemes = [];
        state.customThemes.push(t);
        if (isDark) stg.darkTheme = t.id; else stg.lightTheme = t.id;
        stg.themeMode = isDark ? 'dark' : 'light';
        ui.customThemeForm = false;
        save(); applyTheme(); render();
      } },
        h('b', null, 'Новая тема'),
        h('label', { class: 'setlabel' }, 'Название'),
        h('input', { name: 'tname', type: 'text', placeholder: 'Например, Неоновая ночь', maxlength: '40', required: 'required' }),
        h('label', { class: 'setlabel' }, 'Режим'),
        h('select', { name: 'tmode', onchange: function (e) {
          var d = e.target.value === 'dark';
          if (f.elements.tbg) f.elements.tbg.value = d ? '#0b0f16' : '#f2f5fa';
          if (f.elements.tcard) f.elements.tcard.value = d ? '#141a24' : '#ffffff';
          if (f.elements.ttext) f.elements.ttext.value = d ? '#e8eef8' : '#0f1729';
          if (f.elements.taccent) f.elements.taccent.value = d ? '#6f96ff' : '#2b59d9';
        } }, [h('option', { value: 'light' }, 'Светлая'), h('option', { value: 'dark' }, 'Тёмная')]),
        h('div', { class: 'ctheme-colors' },
          h('div', null, h('label', null, 'Фон'), h('input', { name: 'tbg', type: 'color', value: '#f2f5fa' })),
          h('div', null, h('label', null, 'Карточки'), h('input', { name: 'tcard', type: 'color', value: '#ffffff' })),
          h('div', null, h('label', null, 'Текст'), h('input', { name: 'ttext', type: 'color', value: '#0f1729' })),
          h('div', null, h('label', null, 'Акцент'), h('input', { name: 'taccent', type: 'color', value: '#2b59d9' }))),
        h('div', { class: 'chips2' },
          h('button', { type: 'submit', class: 'btn' }, 'Сохранить тему'),
          h('button', { type: 'button', class: 'btn ghost', onclick: function () { ui.customThemeForm = false; render(); } }, 'Отмена')));
      return f;
    }
    root.appendChild(h('div', { class: 'card' },
      h('b', null, 'Режим'),
      h('div', { class: 'chips2 mode-pills' }, modeOpts.map(function (o) {
        return h('button', {
          type: 'button', class: 'pill' + (modeCur === o[0] ? ' on' : ''),
          onclick: function () {
            if ((stg.themeMode || 'system') === o[0]) return;
            withTransition(function () {
              stg.themeMode = o[0]; save(); applyTheme(); render();
            });
          }
        }, o[1]);
      })),
      h('p', { class: 'muted' }, '«Как в системе» — днём включается выбранная светлая тема, вечером тёмная.'),
      h('div', { class: 'setsep' }),
      h('b', null, 'Светлая тема'),
      h('div', { class: 'theme-grid cols3' }, allLightThemes().map(function (t) { return themeCard(t, 'lightTheme'); })),
      h('div', { class: 'setsep' }),
      h('b', null, 'Тёмная тема'),
      h('div', { class: 'theme-grid' }, allDarkThemes().map(function (t) { return themeCard(t, 'darkTheme'); })),
      h('div', { class: 'setsep' }),
      h('b', null, 'Раскладка интерфейса'),
      h('p', { class: 'muted' }, 'Перестановка элементов: навигация снизу, сверху, сбоку или компактной лентой.'),
      h('div', { class: 'chips2' }, [['classic', 'Снизу'], ['top', 'Сверху'], ['sidebar', 'Сбоку'], ['list', 'Лентой']].map(function (o) {
        return h('button', {
          type: 'button', class: 'pill' + ((stg.layout || 'classic') === o[0] ? ' on' : ''),
          onclick: function () {
            if ((stg.layout || 'classic') === o[0]) return;
            withTransition(function () { stg.layout = o[0]; save(); applyTheme(); render(); });
          }
        }, o[1]);
      })),
      h('div', { class: 'setsep' }),
      toggleRow('Жидкое стекло', 'Лёгкий эффект: полупрозрачные карточки, блики и градиентный фон',
        !!stg.glass, function (e) {
          stg.glass = e.target.checked; save();
          withTransition(function () { applyTheme(); render(); });
        }),
      h('p', { class: 'muted' }, 'Эффект накладывается поверх любой темы и не нагружает видеочип: без SVG-фильтров и размытия каждой карточки.'),
      h('div', { class: 'setsep' }),
      h('label', { class: 'setlabel' }, 'Тема виджета на рабочем столе'),
      h('select', {
        onchange: function (e) { state.settings.widgetTheme = e.target.value; save(); syncWidget(); render(); }
      }, wThemeOpts.map(function (o) {
        return h('option', { value: o[0], selected: wTheme === o[0] }, o[1]);
      })),
      h('p', { class: 'muted' }, 'Виджет в цветах дневника. «Как в приложении» — повторяет выбранный режим и тему дневника.'),
      h('div', { class: 'setsep' }),
      h('b', null, 'Свои темы'),
      h('p', { class: 'muted' }, 'Создайте тему с собственными цветами — она появится в списке светлых или тёмных тем выше.'),
      h('div', { class: 'chips2' },
        h('button', { type: 'button', class: 'pill', onclick: function () { ui.customThemeForm = !ui.customThemeForm; render(); } }, ui.customThemeForm ? 'Скрыть конструктор темы' : 'Создать свою тему')),
      custom.length ? h('div', { class: 'chips2', style: 'margin-top:8px' }, custom.map(function (t) {
        return h('button', { type: 'button', class: 'pill', onclick: function () { removeCustomTheme(t.id); } }, 'Удалить «' + t.name + '»');
      })) : null,
      h('div', { class: 'setsep' }),
      toggleRow('Скрывать кружки с номерами уроков', 'Убрать значок номера урока в расписании',
        state.settings.hideCircles, function (e) {
          state.settings.hideCircles = e.target.checked; save(); render();
        }),
      h('p', { class: 'muted' }, 'Номера уроков будут видны только текстом в строке времени.')));
    if (ui.customThemeForm) root.appendChild(createCustomThemeForm());
    root.appendChild(h('div', { class: 'card' },
      h('b', null, 'Виджеты на рабочем столе'),
      h('p', { class: 'muted' }, 'Удерживайте палец на свободном месте рабочего стола → «Виджеты» → «Мой дневник» и выберите нужный размер. Ниже — предпросмотр с вашими данными и выбранной темой виджета.'),
      (function () {
        var pick = widgetPickDay();
        var pal = widgetPalette();
        return h('div', { class: 'wprev-wrap' },
          h('div', { class: 'wprev-cap' }, '4×1 — ближайший урок'),
          widgetPreviewShort(pick, pal),
          h('div', { class: 'wprev-cap' }, '4×2 — уроки дня'),
          widgetPreviewTall(pick, pal),
          h('div', { class: 'wprev-cap' }, '2×2 — фокус (ближайший урок)'),
          widgetPreviewFocus(pick, pal),
          h('div', { class: 'wprev-cap' }, '4×1 — лента дня'),
          widgetPreviewStrip(pick, pal));
      })(),
      h('p', { class: 'muted' }, 'Виджет обновляется из приложения при синхронизации и открывает дневник по нажатию.')));

    // Поддержать разработчика и пожелания
    root.appendChild(h('h2', null, 'Поддержать разработчика'));
    var tgSupportText = 'Привет! Хочу поддержать разработчика приложения «Мой дневник» — пришлите, пожалуйста, ссылку на оплату.';
    var tgWishText = 'Привет! Есть пожелание для приложения «Мой дневник». Хочу, чтобы вы добавили или изменили: ';
    root.appendChild(h('div', { class: 'card' },
      h('p', { class: 'muted' }, 'Приложение бесплатное и делается одним человеком. Если хотите отблагодарить — напишите в Telegram @' + TG_USER + ', разработчик пришлёт ссылку на оплату.'),
      h('a', { class: 'btn', href: tgLink(tgSupportText), target: '_blank', rel: 'noopener', 'aria-label': 'Написать разработчику в Telegram' }, 'Поддержать разработчика в Telegram'),
      h('div', { class: 'setsep' }),
      h('b', null, 'Пожелания и идеи'),
      h('p', { class: 'muted' }, 'Нашли ошибку или хотите, чтобы я что-то добавил или изменил? Напишите в Telegram @' + TG_USER + ' — заготовка сообщения подставится сама.'),
      h('a', { class: 'btn ghost', href: tgLink(tgWishText), target: '_blank', rel: 'noopener', 'aria-label': 'Написать пожелание разработчику в Telegram' }, 'Написать пожелание в Telegram')));

    // Опасная зона
    root.appendChild(h('h2', null, 'Опасная зона'));
    root.appendChild(btn('Удалить все данные', 'danger', function () {
      if (confirm('Удалить расписание, оценки, ДЗ и настройки?')) {
        cancelNotifications();
        state = blank(); state.seeded = true; save(); render();
      }
    }));
  }

  // ---------- каркас ----------
  var VIEWS = {
    schedule: viewSchedule, grades: viewGrades, homework: viewHomework,
    settings: viewSettings
  };
  function go(tab) {
    if (!VIEWS[tab]) tab = 'schedule';
    if (tab !== 'settings') ui.settingsSub = null;
    ui.tab = tab; render();
  }
  var tabBtns = document.querySelectorAll('#tabs button');
  function render() {
    var root = document.getElementById('view');
    var tabs = document.getElementById('tabs');
    var keepTop = ui.tab === lastTab ? root.scrollTop : 0;
    lastTab = ui.tab;
    root.textContent = '';
    document.body.classList.toggle('hide-circles', !!state.settings.hideCircles);
    applyTheme();
    if (!state.onboarded) {
      tabs.style.display = 'none';
      document.getElementById('title').textContent = 'Вход';
      var lgFrag = document.createDocumentFragment();
      viewLogin(lgFrag);
      root.appendChild(lgFrag);
      root.scrollTop = 0;
      return;
    }
    tabs.style.display = '';
    document.getElementById('title').textContent = (ui.tab === 'settings' && ui.settingsSub === 'lessons') ? 'Уроки' : TITLES[ui.tab];
    for (var i = 0; i < tabBtns.length; i++) {
      tabBtns[i].classList.toggle('active', tabBtns[i].getAttribute('data-tab') === ui.tab);
    }
    var frag = document.createDocumentFragment();
    VIEWS[ui.tab](frag);
    root.appendChild(frag);
    root.scrollTop = keepTop;
    syncWidget();
  }
  Array.prototype.forEach.call(tabBtns, function (b) {
    b.addEventListener('click', function () {
      var t = b.getAttribute('data-tab');
      if (t === 'settings') ui.settingsSub = null;
      go(t);
    });
  });
  if (LN && LN.addListener) {
    try {
      LN.addListener('localNotificationActionPerformed', function (ev) {
        var tab = ev && ev.notification && ev.notification.extra && ev.notification.extra.tab;
        if (tab) go(tab);
      });
    } catch (e) { /* пусто */ }
  }
  render();
  scheduleNotifications();
  // следим за сменой системной темы (для темы «как в системе» и виджета)
  if (window.matchMedia) {
    try {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      var onThemeChange = function () { applyTheme(); syncWidget(); };
      if (mq.addEventListener) mq.addEventListener('change', onThemeChange);
      else if (mq.addListener) mq.addListener(onThemeChange);
    } catch (e) { /* пусто */ }
  }
  // автообновление всех данных при каждом запуске приложения и при возврате в него
  var lastRefresh = 0;
  function refreshAllData(force) {
    if (!state.sgo && !sgoRemembered()) return;
    var now = Date.now();
    if (!force && now - lastRefresh < 15000) return;
    lastRefresh = now;
    sgoSyncAll(function (err) {
      if (err) return;
      scheduleNotifications();
      var ae = document.activeElement;
      if (!ae || !/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) render();
      else syncWidget();
    });
  }
  setTimeout(function () { refreshAllData(true); }, 400);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') refreshAllData(false);
    else saveNow();
  });
  if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App) {
    try {
      window.Capacitor.Plugins.App.addListener('appStateChange', function (st) {
        if (st && st.isActive) refreshAllData(false);
      });
    } catch (e) { /* пусто */ }
  }
})();
(function () {
  'use strict';

  var KEY = 'ediary_v1';
  var DEFAULT_BELLS = [
    '08:00-08:40', '08:50-09:30', '09:40-10:20', '10:35-11:15', '11:30-12:10',
    '12:25-13:05', '13:15-13:55', '14:05-14:45', '14:55-15:35', '15:45-16:25'
  ];
  var TITLES = {
    schedule: 'Расписание', grades: 'Оценки', homework: 'Домашние задания',
    settings: 'Ещё'
  };
  var NOTIF_GRADES = 7301;
  var NOTIF_HW = 7302;
  var NOTIF_SCHED = 7303;
  var NOTIF_LESSON = 7400;
  var NOTIF_LESSON_MAX = 99;
  function defaultSettings() {
    return {
      hideCircles: false, notifications: false,
      themeMode: 'system', lightTheme: 'light', darkTheme: 'dark', glass: false,
      skin: 'classic', accent: 'default', radius: 'normal', compact: false, animations: true,
      widgetTheme: 'app',
      lessonReminders: false, lessonMinutes: 10,
      hiddenSubjects: []
    };
  }
  // ---------- темы оформления ----------
  // светлая и тёмная темы выбираются по отдельности; режим — система / светлая / тёмная;
  // «жидкое стекло» — отдельный эффект-переключатель поверх любой темы
  var LIGHT_THEMES = [
    { id: 'light', name: 'Светлая', sw: { bg: '#f2f5fa', card: '#ffffff', accent: '#2b59d9' } },
    { id: 'warm', name: 'Тёплая', hint: 'для глаз', sw: { bg: '#f5ead2', card: '#fff9ec', accent: '#b06f11' } },
    { id: 'forest', name: 'Лесная', sw: { bg: '#e9f3ea', card: '#ffffff', accent: '#1f7a4d' } }
  ];
  var DARK_THEMES = [
    { id: 'dark', name: 'Тёмная', sw: { bg: '#0b0f16', card: '#141a24', accent: '#6f96ff' } },
    { id: 'nightblue', name: 'Ночная синяя', sw: { bg: '#06142a', card: '#0d2444', accent: '#4fa8ff' } },
    { id: 'graphite', name: 'Графит', sw: { bg: '#0f1114', card: '#1b1f25', accent: '#b9c6d8' } },
    { id: 'vice', name: 'Вайс-Сити', hint: 'GTA 6', sw: { bg: '#170c30', card: '#241548', accent: '#ff4fa3' } }
  ];
  var ALL_THEMES = LIGHT_THEMES.concat(DARK_THEMES);
  // скины оформления: радикально разные стили из skins.css
  var SKINS = [
    { id: 'classic', name: 'Классика', hint: 'мягкие карточки', bg: '#f2f5fa', card: '#ffffff', accent: '#2b59d9' },
    { id: 'minimal', name: 'Минимал', hint: 'плоский, без теней', bg: '#ffffff', card: '#f4f4f5', accent: '#111113' },
    { id: 'brutal', name: 'Брутализм', hint: 'толстые рамки', bg: '#ffe14a', card: '#fffdf5', accent: '#ff4d8d' },
    { id: 'terminal', name: 'Терминал', hint: 'моно, зелёный', bg: '#050805', card: '#08130b', accent: '#39ff88' },
    { id: 'paper', name: 'Бумага', hint: 'журнальный', bg: '#f4ead8', card: '#fffaf0', accent: '#8b2635' }
  ];
  var ACCENTS = [
    { id: 'default', name: 'По теме', color: '' },
    { id: 'indigo', name: 'Индиго', color: '#2b59d9' },
    { id: 'violet', name: 'Фиолет', color: '#7c3aed' },
    { id: 'emerald', name: 'Изумруд', color: '#0f9d6e' },
    { id: 'orange', name: 'Оранж', color: '#e2680b' },
    { id: 'crimson', name: 'Вишня', color: '#d92b5a' },
    { id: 'cyan', name: 'Бирюза', color: '#0e8ea8' }
  ];
  function themeById(id) {
    for (var i = 0; i < ALL_THEMES.length; i++) if (ALL_THEMES[i].id === id) return ALL_THEMES[i];
    return LIGHT_THEMES[0];
  }
  function isLightThemeId(id) {
    for (var i = 0; i < LIGHT_THEMES.length; i++) if (LIGHT_THEMES[i].id === id) return true;
    return false;
  }
  function isDarkThemeId(id) {
    for (var i = 0; i < DARK_THEMES.length; i++) if (DARK_THEMES[i].id === id) return true;
    return false;
  }

  // ---------- данные ----------
  function blank() {
    return {
      myCls: '', lessons: [], bells: DEFAULT_BELLS.slice(),
      grades: [], homework: [], library: [], rooms: {}, seeded: false, sgo: null,
      sgoCreds: null, onboarded: false, diary: 'sgo',
      seen: { grades: [], hw: [] },
      settings: defaultSettings()
    };
  }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (s && typeof s === 'object') {
        var out = Object.assign(blank(), s);
        out.settings = Object.assign(defaultSettings(), s.settings || {});
        // миграция старой настройки theme (одна тема из списка) на режим + светлую/тёмную + стекло
        var stg = out.settings;
        if (stg.theme) {
          var oldT = String(stg.theme);
          if (oldT === 'glass') { stg.glass = true; stg.themeMode = 'light'; }
          else if (oldT === 'glassdark') { stg.glass = true; stg.themeMode = 'dark'; }
          else if (oldT === 'system') stg.themeMode = 'system';
          else if (isLightThemeId(oldT)) { stg.themeMode = 'light'; stg.lightTheme = oldT; }
          else if (isDarkThemeId(oldT)) { stg.themeMode = 'dark'; stg.darkTheme = oldT; }
          delete stg.theme;
        }
        delete stg.appIcon;
        if (['system', 'light', 'dark'].indexOf(stg.themeMode) < 0) stg.themeMode = 'system';
        if (!isLightThemeId(stg.lightTheme)) stg.lightTheme = 'light';
        if (!isDarkThemeId(stg.darkTheme)) stg.darkTheme = 'dark';
        if (!SKINS.some(function (x) { return x.id === stg.skin; })) stg.skin = 'classic';
        if (!ACCENTS.some(function (x) { return x.id === stg.accent; })) stg.accent = 'default';
        if (['sharp', 'normal', 'round'].indexOf(stg.radius) < 0) stg.radius = 'normal';
        if (typeof stg.compact !== 'boolean') stg.compact = false;
        if (typeof stg.animations !== 'boolean') stg.animations = true;
        delete out.settings.hiddenLessons;
        if (!Array.isArray(out.settings.hiddenSubjects)) out.settings.hiddenSubjects = [];
        if (!out.rooms || typeof out.rooms !== 'object' || Array.isArray(out.rooms)) out.rooms = {};
        out.seen = Object.assign({ grades: [], hw: [] }, s.seen || {});
        // в старых установках флага «первый запуск» нет — считаем, что экран входа уже пройден
        if (s.onboarded == null) out.onboarded = !!(out.sgo || out.sgoCreds || out.seeded);
        if (typeof out.diary !== 'string' || !out.diary) out.diary = 'sgo';
        // другие дневники удалены — остаётся только Сетевой Город
        if (out.diary !== 'sgo') {
          out.diary = 'sgo';
          out.sgo = null;
          out.sgoCreds = null;
        }
        delete out.credsByDiary;
        return out;
      }
    } catch (e) { /* пусто */ }
    return blank();
  }
  var state = load();
  // кэш вычислений на основе расписания (сбрасывается при любом изменении данных)
  var _memo = {};
  var _saveTimer = 0;
  function saveNow() {
    clearTimeout(_saveTimer);
    _saveTimer = 0;
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* пусто */ }
  }
  // отложенная запись: серия изменений подряд — одна запись в localStorage
  function save() {
    _memo = {};
    if (_saveTimer) return;
    _saveTimer = setTimeout(saveNow, 250);
  }
  window.addEventListener('pagehide', saveNow);
  window.addEventListener('beforeunload', saveNow);
  // при первом запуске подставляем звонки и расписание школы из seed.js
  if (!state.seeded && !state.lessons.length && window.SEED) {
    state.lessons = window.SEED.lessons.slice();
    state.bells = window.SEED.bells.slice();
    state.myCls = window.SEED.myCls || '';
    state.seeded = true;
    save();
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  var ui = { tab: 'schedule', date: isoDate(0), q: '', viewCls: '', flash: null, showPastHw: false, gradeFilter: { mode: 'all', date: '' }, settingsSub: null };
  var lastTab = '';
  (function () {
    var t = isoDate(0), ds = loadedDates();
    if (!lessonsOn(t).length && ds.length) ui.date = ds[ds.length - 1];
  })();

  function isoDate(offset) {
    var d = new Date(Date.now() + (offset || 0) * 86400000);
    var z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return z.toISOString().slice(0, 10);
  }
  function fmtDate(iso) {
    return iso ? iso.slice(8, 10) + '.' + iso.slice(5, 7) : '';
  }
  var WD_LONG = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
  function addDays(iso, n) {
    var d = new Date(iso + 'T12:00:00');
    d.setDate(d.getDate() + n);
    var z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return z.toISOString().slice(0, 10);
  }
  function weekdayOf(iso) { return new Date(iso + 'T12:00:00').getDay(); }
  function fmtLong(iso) { return WD_LONG[weekdayOf(iso)] + ' ' + fmtDate(iso); }
  // уроки на дату: сначала точные на эту дату, иначе «постоянные» на этот день недели
  function lessonsOn(iso) {
    var key = 'l:' + iso;
    if (_memo[key]) return _memo[key];
    var dated = state.lessons.filter(function (l) { return l.date === iso; });
    var res = dated;
    if (!dated.length) {
      var wd = weekdayOf(iso);
      res = state.lessons.filter(function (l) { return !l.date && l.day === wd; });
    }
    _memo[key] = res;
    return res;
  }
  function loadedDates() {
    if (_memo.loadedDates) return _memo.loadedDates;
    var seen = {};
    state.lessons.forEach(function (l) { if (l.date) seen[l.date] = 1; });
    _memo.loadedDates = Object.keys(seen).sort();
    return _memo.loadedDates;
  }

  // ---------- маленький помощник для DOM ----------
  function add(el, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { add(el, x); }); return; }
    el.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
  }
  function h(tag, attrs) {
    var el = document.createElement(tag);
    attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (k === 'class') el.className = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) el.setAttribute(k, v);
    });
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function btn(text, cls, fn) {
    return h('button', { type: 'button', class: 'btn ' + (cls || ''), onclick: fn }, text);
  }
  function empty(title, text, label, fn) {
    return h('div', { class: 'empty' },
      h('div', { class: 'big' }, '🗓️'),
      h('p', null, h('b', null, title)),
      h('p', { class: 'muted' }, text),
      label ? btn(label, '', fn) : null);
  }

  // ---------- общее ----------
  function clsCmp(a, b) {
    return (parseInt(a, 10) || 0) - (parseInt(b, 10) || 0) || a.localeCompare(b, 'ru');
  }
  function classes() {
    if (_memo.classes) return _memo.classes;
    var seen = {};
    state.lessons.forEach(function (l) { seen[l.cls] = 1; });
    _memo.classes = Object.keys(seen).sort(clsCmp);
    return _memo.classes;
  }
  function bellFor(n) { return state.bells[n - 1] || ''; }
  function bellRange(n) {
    var key = 'b:' + n;
    if (_memo[key] !== undefined) return _memo[key];
    var b = bellFor(n).match(/(\d{1,2}):(\d{2})\s*[-–—]\s*(\d{1,2}):(\d{2})/);
    if (!b) { _memo[key] = null; return null; }
    function pad(x) { return x.length < 2 ? '0' + x : x; }
    _memo[key] = {
      start: pad(b[1]) + ':' + b[2], end: pad(b[3]) + ':' + b[4],
      startMin: (+b[1]) * 60 + (+b[2]), endMin: (+b[3]) * 60 + (+b[4])
    };
    return _memo[key];
  }

  // ---------- скрытые предметы (скрывают урок во всех днях) ----------
  function lessonSubjectKey(l) { return String(l.subject || '').trim(); }
  function isSubjectHidden(subject) {
    return (state.settings.hiddenSubjects || []).indexOf(String(subject || '').trim()) >= 0;
  }
  function isLessonHidden(l) { return isSubjectHidden(l.subject); }
  // ---------- кабинеты по предметам (переопределяют кабинет из расписания) ----------
  function roomFor(l) {
    var k = lessonSubjectKey(l);
    if (k && Object.prototype.hasOwnProperty.call(state.rooms, k) && state.rooms[k]) return state.rooms[k];
    return l.room || '';
  }

  // ---------- тема ----------
  function systemDark() {
    return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  }
  // какая тема активна сейчас: режим + выбранные светлая/тёмная
  function activeThemeId() {
    var st = state.settings;
    var mode = st.themeMode || 'system';
    var dark = mode === 'dark' || (mode === 'system' && systemDark());
    if (dark) return isDarkThemeId(st.darkTheme) ? st.darkTheme : 'dark';
    return isLightThemeId(st.lightTheme) ? st.lightTheme : 'light';
  }
  function isNightTheme(id) { return isDarkThemeId(id || activeThemeId()); }
  function resolveAppTheme() { return isNightTheme() ? 'dark' : 'light'; }
  // что передать виджету: light | dark | system (system — виджет сам смотрит тему телефона)
  function widgetThemeMode() {
    var w = state.settings.widgetTheme || 'app';
    if (w === 'app') {
      var mode = state.settings.themeMode || 'system';
      return mode === 'system' ? 'system' : mode;
    }
    return w;
  }
  function applyTheme() {
    var id = activeThemeId();
    var root = document.documentElement;
    root.setAttribute('data-theme', id);
    root.setAttribute('data-skin', state.settings.skin || 'classic');
    root.setAttribute('data-accent', state.settings.accent || 'default');
    root.setAttribute('data-radius', state.settings.radius || 'normal');
    root.classList.toggle('glass', !!state.settings.glass);
    root.classList.toggle('compact', !!state.settings.compact);
    root.classList.toggle('no-motion', state.settings.animations === false);
    var dark = isDarkThemeId(id);
    var meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute('content', dark ? 'dark' : 'light');
  }
  // плавная смена темы через View Transitions API (если браузер поддерживает)
  var vtBusy = false;
  function withTransition(fn) {
    if (state.settings.animations !== false && document.startViewTransition && !vtBusy) {
      try {
        vtBusy = true;
        var tr = document.startViewTransition(function () {
          try { fn(); } finally { vtBusy = false; }
        });
        if (tr && tr.ready && tr.ready.catch) tr.ready.catch(function () { vtBusy = false; });
        if (tr && tr.finished && tr.finished.catch) tr.finished.catch(function () { vtBusy = false; });
        return;
      } catch (e) { vtBusy = false; }
    }
    fn();
  }
  function isNow(l) {
    var d = new Date();
    if (ui.date !== isoDate(0)) return false;
    var b = bellFor(l.num).match(/(\d{1,2}):(\d{2})\s*[-–—]\s*(\d{1,2}):(\d{2})/);
    if (!b) return false;
    var m = d.getHours() * 60 + d.getMinutes();
    return m >= (+b[1]) * 60 + (+b[2]) && m < (+b[3]) * 60 + (+b[4]);
  }
  // обычный средний балл: среднее арифметическое оценок; «Н» (0) — отсутствие, в расчёт не входит
  function gradedCount(list) {
    return list.filter(function (g) { return +g.value > 0; }).length;
  }
  function avg(list) {
    var s = 0, n = 0;
    list.forEach(function (g) {
      var v = +g.value;
      if (!(v > 0)) return;
      s += v; n += 1;
    });
    return n ? s / n : null;
  }
  function fmtAvg(x) { return x == null ? '—' : x.toFixed(2).replace('.', ','); }
  function subjectsFor(cls) {
    var key = 'subs:' + cls;
    if (_memo[key]) return _memo[key];
    var seen = {};
    state.lessons.forEach(function (l) { if (l.cls === cls) seen[l.subject] = 1; });
    state.grades.forEach(function (g) { if (g.subject) seen[g.subject] = 1; });
    state.homework.forEach(function (t) { if (t.subject) seen[t.subject] = 1; });
    _memo[key] = Object.keys(seen).sort(function (a, b) { return a.localeCompare(b, 'ru'); });
    return _memo[key];
  }
  function datalist(id, items) {
    return h('datalist', { id: id }, items.map(function (s) { return h('option', { value: s }); }));
  }

  // ---------- расписание ----------
  function lessonCard(l, showCls) {
    var room = roomFor(l);
    var parts = [showCls ? l.cls : '', l.teacher, room ? 'каб. ' + room : ''].filter(Boolean).join(' · ');
    return h('div', { class: 'card lesson' + (isNow(l) ? ' now' : '') },
      h('div', { class: 'num' }, String(l.num)),
      h('div', { class: 'main' },
        h('div', { class: 'subj' }, l.subject),
        parts ? h('div', { class: 'sub' }, parts) : null),
      h('div', { class: 'time' }, bellFor(l.num)));
  }

  function viewSchedule(root) {
    if (!state.lessons.length) {
      root.appendChild(empty('Расписания пока нет',
        'Загрузите расписание школы: вкладка «Ещё».', 'Открыть «Ещё»', function () { go('settings'); }));
      return;
    }
    var cls = classes();
    if (state.myCls && cls.indexOf(state.myCls) < 0) { state.myCls = ''; save(); }
    var cur = ui.viewCls && cls.indexOf(ui.viewCls) >= 0 ? ui.viewCls : state.myCls;

    var opts = [];
    if (!cur) opts.push(h('option', { value: '', selected: true }, '— выберите свой класс —'));
    cls.forEach(function (c) { opts.push(h('option', { value: c, selected: c === cur }, c)); });
    var sel = h('select', {
      onchange: function (e) {
        var v = e.target.value;
        if (!state.myCls) { state.myCls = v; save(); }
        ui.viewCls = v;
        render();
      }
    }, opts);
    root.appendChild(sel);
    if (cur && cur !== state.myCls) {
      root.appendChild(btn('Сделать ' + cur + ' моим классом', 'ghost', function () {
        state.myCls = cur; ui.viewCls = ''; save(); scheduleNotifications(); render();
      }));
    }
    if (!cur) {
      root.appendChild(h('p', { class: 'muted' }, 'Выберите свой класс. Он запомнится, а другие классы можно смотреть временно.'));
      return;
    }

    // переключатель дней
    function setDate(d) { ui.date = d; render(); }
    root.appendChild(h('div', { class: 'datebar' },
      h('button', { type: 'button', class: 'arrow', 'aria-label': 'Предыдущий день', onclick: function () { setDate(addDays(ui.date, -1)); } }, '‹'),
      h('div', { class: 'datelabel' }, fmtLong(ui.date) + (ui.date === isoDate(0) ? ' · сегодня' : '')),
      h('button', { type: 'button', class: 'arrow', 'aria-label': 'Следующий день', onclick: function () { setDate(addDays(ui.date, 1)); } }, '›')));
    var ds = loadedDates().slice(-6);
    if (ui.date !== isoDate(0) || ds.length) {
      root.appendChild(h('div', { class: 'chips2' },
        ui.date !== isoDate(0) ? h('button', { type: 'button', class: 'pill', onclick: function () { setDate(isoDate(0)); } }, 'Сегодня') : null,
        ds.map(function (d) {
          return h('button', {
            type: 'button', class: 'pill' + (d === ui.date ? ' on' : ''),
            onclick: function () { setDate(d); }
          }, fmtDate(d));
        })));
    }

    var dayList = lessonsOn(ui.date);
    var box = h('div');
    var search = h('input', {
      type: 'search', placeholder: 'Поиск по школе: учитель, кабинет, предмет, класс',
      value: ui.q,
      oninput: function (e) { ui.q = e.target.value; fill(); }
    });

    function fill() {
      box.textContent = '';
      var q = ui.q.trim().toLowerCase();
      var list;
      if (q) {
        list = dayList.filter(function (l) {
          return [l.cls, l.subject, l.teacher, roomFor(l)].join(' ').toLowerCase().indexOf(q) >= 0;
        }).sort(function (a, b) { return a.num - b.num || clsCmp(a.cls, b.cls); });
        if (!list.length) box.appendChild(h('p', { class: 'muted' }, 'Ничего не найдено в этот день.'));
        list.forEach(function (l) { box.appendChild(lessonCard(l, true)); });
      } else {
        var mine = dayList.filter(function (l) { return l.cls === cur; })
          .sort(function (a, b) { return a.num - b.num; });
        list = mine.filter(function (l) { return !isLessonHidden(l); });
        if (!list.length) {
          box.appendChild(h('p', { class: 'muted' }, dayList.length
            ? 'У класса ' + cur + ' в этот день уроков нет.'
            : 'Расписание на этот день не загружено (вкладка «Ещё»).'));
        }
        list.forEach(function (l) { box.appendChild(lessonCard(l, false)); });
      }
    }

    root.appendChild(search);
    root.appendChild(box);
    fill();
  }

  // ---------- оценки ----------
  function gradesBySubject() {
    var by = {};
    state.grades.forEach(function (g) { (by[g.subject] = by[g.subject] || []).push(g); });
    return by;
  }
  function gradeMatchesFilter(g, filter, today) {
    if (!g.date) return filter.mode === 'all';
    if (filter.mode === 'day') return g.date >= addDays(today, -1);
    if (filter.mode === '3d') return g.date >= addDays(today, -3);
    if (filter.mode === 'week') return g.date >= addDays(today, -7);
    if (filter.mode === 'date') return !!filter.date && g.date === filter.date;
    return true;
  }
  function viewGrades(root) {
    var today = isoDate(0);
    if (!ui.gradeFilter) ui.gradeFilter = { mode: 'all', date: '' };
    var filter = ui.gradeFilter;
    var subs = subjectsFor(state.myCls);
    var form = h('form', {
      class: 'card',
      onsubmit: function (e) {
        e.preventDefault();
        var f = e.target.elements;
        var subject = f.subject.value.trim();
        if (!subject) return;
        state.grades.push({
          id: uid(), subject: subject, value: +f.value.value,
          weight: +f.weight.value, date: f.date.value || isoDate(0), src: 'manual'
        });
        save(); render(); scheduleNotifications();
      }
    },
      h('input', { name: 'subject', list: 'subs', placeholder: 'Предмет', required: 'required' }),
      datalist('subs', subs),
      h('div', { class: 'row' },
        h('select', { name: 'value' }, [5, 4, 3, 2].map(function (v) { return h('option', { value: v }, String(v)); })),
        h('select', { name: 'weight' }, [1, 2, 3].map(function (v) { return h('option', { value: v }, 'вес ' + v); })),
        h('input', { name: 'date', type: 'date', value: isoDate(0) })),
      h('button', { class: 'btn', type: 'submit' }, 'Добавить оценку'));

    root.appendChild(h('div', { class: 'card' },
      h('div', { class: 'muted' }, 'Средний балл по всем предметам'),
      h('div', { class: 'big' }, fmtAvg(avg(state.grades))),
      h('div', { class: 'muted' }, 'Оценок: ' + gradedCount(state.grades) + ' · «Н» (отсутствия) в расчёт не входят')));

    if (state.sgo && state.sgo.token) {
      root.appendChild(h('div', { class: 'card' },
        h('p', { class: 'muted' }, 'Оценки из Сетевого Города загружаются автоматически при синхронизации. Можно также добавить вручную.'),
        btn('Синхронизировать оценки', 'ghost', function () {
          ui.gradeFlash = { cls: '', text: 'Загружаю оценки…' }; render();
          syncGrades(function (err, n) {
            ui.gradeFlash = err
              ? { cls: 'err', text: 'Не удалось загрузить оценки: ' + (err.message || err) }
              : { cls: 'ok', text: 'Оценки обновлены: ' + n + '.' };
            render();
          });
        }),
        ui.gradeFlash ? h('div', { class: 'msg ' + ui.gradeFlash.cls }, ui.gradeFlash.text) : null));
      ui.gradeFlash = null;
    }

    // новые оценки: фильтр по периоду или конкретной дате
    root.appendChild(h('h2', null, 'Новые оценки'));
    var periods = [
      { k: 'all', t: 'Все' }, { k: 'day', t: 'За сутки' },
      { k: '3d', t: 'За 3 дня' }, { k: 'week', t: 'За неделю' }
    ];
    var dateIn = h('input', {
      type: 'date', value: filter.date || '', 'aria-label': 'Выбрать дату',
      onchange: function (e) {
        if (e.target.value) { filter.mode = 'date'; filter.date = e.target.value; render(); }
      }
    });
    root.appendChild(h('div', { class: 'card' },
      h('div', { class: 'chips2' }, periods.map(function (c) {
        return h('button', {
          type: 'button', class: 'pill' + (filter.mode === c.k ? ' on' : ''),
          onclick: function () { filter.mode = c.k; filter.date = ''; render(); }
        }, c.t);
      })),
      h('div', { class: 'muted period-label' }, 'Или выберите дату:'),
      dateIn,
      h('p', { class: 'muted' }, '«За сутки» — оценки за сегодня и вчера.')));

    var filtered = state.grades.filter(function (g) { return gradeMatchesFilter(g, filter, today); });
    if (filter.mode !== 'all') {
      var fbox = h('div', { class: 'card' },
        h('div', { class: 'subjhead' },
          h('b', null, 'Найдено оценок: ' + filtered.length),
          h('span', { class: 'avg' }, 'средний ' + fmtAvg(avg(filtered)))));
      if (!filtered.length) {
        fbox.appendChild(h('p', { class: 'muted' }, 'За выбранный период оценок нет.'));
      } else {
        filtered.slice().sort(function (a, b) {
          return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
        }).forEach(function (g) {
          fbox.appendChild(h('div', { class: 'grow' },
            h('span', { class: 'gdate' }, fmtDate(g.date)),
            h('span', { class: 'gsubj' }, g.subject),
            h('span', { class: 'chip small g' + g.value }, g.value === 0 ? 'Н' : String(g.value))));
        });
      }
      root.appendChild(fbox);
    }

    // средний балл по каждому предмету (включая предметы класса без оценок)
    var by = gradesBySubject();
    var gradeNames = Object.keys(by).sort(function (a, b) { return a.localeCompare(b, 'ru'); });
    var names = gradeNames.slice();
    subjectsFor(state.myCls).forEach(function (s) { if (names.indexOf(s) < 0) names.push(s); });
    names.sort(function (a, b) { return a.localeCompare(b, 'ru'); });
    root.appendChild(h('h2', null, 'Средний балл по предметам'));
    var avbox = h('div', { class: 'card' });
    if (!names.length) {
      avbox.appendChild(h('p', { class: 'muted' }, 'Пока нет оценок.'));
    } else {
      names.forEach(function (s) {
        var list = by[s] || [];
        avbox.appendChild(h('div', { class: 'avgrow' },
          h('span', { class: 'avgname' }, s),
          h('span', { class: 'muted' }, 'оценок: ' + gradedCount(list)),
          h('b', { class: 'avg' }, fmtAvg(avg(list)))));
      });
      avbox.appendChild(h('div', { class: 'avgrow' },
        h('span', { class: 'avgname' }, h('b', null, 'По всем предметам')),
        h('span', { class: 'muted' }, 'оценок: ' + gradedCount(state.grades)),
        h('b', { class: 'avg' }, fmtAvg(avg(state.grades)))));
    }
    root.appendChild(avbox);

    root.appendChild(h('h2', null, 'Добавить оценку'));
    root.appendChild(form);

    root.appendChild(h('h2', null, 'Все оценки'));
    if (!state.grades.length) {
      root.appendChild(h('p', { class: 'muted' }, 'Оценок пока нет. Добавьте вручную или синхронизируйте со Сетевым Городом.'));
    }
    gradeNames.forEach(function (s) {
      var list = by[s].slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
      root.appendChild(h('div', { class: 'card' },
        h('div', { class: 'subjhead' }, h('b', null, s), h('span', { class: 'avg' }, fmtAvg(avg(list)))),
        h('div', { class: 'chips' }, list.map(function (g) {
          var label = g.value === 0 ? 'Н' : String(g.value);
          return h('button', {
            type: 'button', class: 'chip g' + g.value,
            title: fmtDate(g.date) + (g.src === 'sgo' ? ' · из Сетевого Города' : '') + (g.comment ? ' · ' + g.comment : ''),
            onclick: function () {
              if (confirm('Удалить оценку ' + label + ' (' + s + ', ' + fmtDate(g.date) + ')?')) {
                state.grades = state.grades.filter(function (x) { return x.id !== g.id; });
                save(); render();
              }
            }
          }, label, g.weight > 1 ? h('small', null, '×' + g.weight) : null);
        }))));
    });
    root.appendChild(h('p', { class: 'muted' }, 'Нажмите на оценку, чтобы удалить её. «Н» — отсутствие ученика на уроке.'));
  }

  // ---------- домашние задания ----------
  function hwDueDate(t) {
    if (t.src === 'sgo') return t.due || t.date || '';
    return t.due || t.date || '';
  }
  // задание актуально, пока урок, к которому оно задано, ещё не прошёл
  function hwIsUpcoming(t, nowMin) {
    var today = isoDate(0);
    var day = hwDueDate(t);
    if (!day) return true;
    if (day > today) return true;
    if (day < today) return false;
    if (nowMin == null) { var d = new Date(); nowMin = d.getHours() * 60 + d.getMinutes(); }
    var list = lessonsOn(today).filter(function (l) {
      return l.subject === t.subject && (!state.myCls || l.cls === state.myCls);
    });
    if (!list.length) return true;
    return list.some(function (l) {
      var b = bellRange(l.num);
      return !b || b.endMin >= nowMin;
    });
  }
  function hwDayLabel(iso) {
    var today = isoDate(0);
    if (iso === today) return 'Сегодня · ' + fmtDate(iso);
    if (iso === addDays(today, 1)) return 'Завтра · ' + fmtDate(iso);
    return fmtLong(iso);
  }
  function hwCard(t, nowMin) {
    var day = hwDueDate(t);
    var over = !t.done && !hwIsUpcoming(t, nowMin);
    return h('div', { class: 'card hw' + (t.done ? ' done' : '') },
      h('input', {
        type: 'checkbox', checked: t.done ? 'checked' : false,
        onchange: function (e) { t.done = e.target.checked; save(); render(); scheduleNotifications(); }
      }),
      h('div', { class: 'main' },
        h('div', { class: 'hwsubj' }, h('b', null, t.subject || 'Без предмета'), t.src === 'sgo' ? h('span', { class: 'tag' }, 'СГО') : null),
        h('div', { class: 'hwtext' }, t.text),
        h('div', { class: 'due' + (over ? ' over' : '') },
          (over ? 'урок прошёл · ' : 'на ') + fmtDate(day)
          + (t.src === 'sgo' && t.date && t.date !== day ? ' (задано ' + fmtDate(t.date) + ')' : ''))),
      h('button', {
        type: 'button', class: 'x', 'aria-label': 'Удалить',
        onclick: function () {
          state.homework = state.homework.filter(function (x) { return x.id !== t.id; });
          save(); render(); scheduleNotifications();
        }
      }, '×'));
  }
  function viewHomework(root) {
    var subs = subjectsFor(state.myCls);
    root.appendChild(h('form', {
      class: 'card',
      onsubmit: function (e) {
        e.preventDefault();
        var f = e.target.elements;
        if (!f.text.value.trim()) return;
        state.homework.push({
          id: uid(), subject: f.subject.value.trim(), text: f.text.value.trim(),
          due: f.due.value || isoDate(1), date: isoDate(0), done: false, src: 'manual'
        });
        save(); render(); scheduleNotifications();
      }
    },
      h('input', { name: 'subject', list: 'hsubs', placeholder: 'Предмет' }),
      datalist('hsubs', subs),
      h('textarea', { name: 'text', rows: '2', placeholder: 'Что задали', required: 'required' }),
      h('input', { name: 'due', type: 'date', value: isoDate(1) }),
      h('button', { class: 'btn', type: 'submit' }, 'Добавить задание')));

    if (state.sgo && state.sgo.token) {
      root.appendChild(h('div', { class: 'card' },
        btn('Синхронизировать ДЗ из Сетевого Города', 'ghost', function () {
          ui.hwFlash = { cls: '', text: 'Загружаю домашние задания…' }; render();
          syncHomework(function (err, n) {
            ui.hwFlash = err
              ? { cls: 'err', text: 'Не удалось загрузить ДЗ: ' + (err.message || err) }
              : { cls: 'ok', text: 'Домашние задания обновлены: ' + n + '.' };
            render();
          });
        }),
        ui.hwFlash ? h('div', { class: 'msg ' + ui.hwFlash.cls }, ui.hwFlash.text) : null));
      ui.hwFlash = null;
    }

    var now = new Date();
    var nowMin = now.getHours() * 60 + now.getMinutes();
    var up = [], past = [];
    state.homework.forEach(function (t) {
      if (hwIsUpcoming(t, nowMin)) up.push(t); else past.push(t);
    });
    up.sort(function (a, b) {
      var da = hwDueDate(a), db = hwDueDate(b);
      return (a.done - b.done) || (da < db ? -1 : da > db ? 1 : 0)
        || String(a.subject || '').localeCompare(String(b.subject || ''), 'ru');
    });
    past.sort(function (a, b) {
      var da = hwDueDate(a), db = hwDueDate(b);
      return (db < da ? -1 : db > da ? 1 : 0) || String(a.subject || '').localeCompare(String(b.subject || ''), 'ru');
    });

    root.appendChild(h('h2', null, 'Задания на предстоящие уроки'));
    if (!up.length) {
      root.appendChild(h('p', { class: 'muted' },
        past.length ? 'На предстоящие уроки заданий нет.' : 'Заданий нет. Добавьте вручную или синхронизируйте со Сетевым Городом.'));
    } else {
      var lastDay = '';
      up.forEach(function (t) {
        var day = hwDueDate(t);
        if (day !== lastDay) {
          lastDay = day;
          root.appendChild(h('div', { class: 'hwday' }, hwDayLabel(day)));
        }
        root.appendChild(hwCard(t, nowMin));
      });
    }
    if (past.length) {
      root.appendChild(h('div', { class: 'chips2 past-toggle' },
        h('button', {
          type: 'button', class: 'pill' + (ui.showPastHw ? ' on' : ''),
          onclick: function () { ui.showPastHw = !ui.showPastHw; render(); }
        }, (ui.showPastHw ? 'Скрыть прошедшие' : 'Прошедшие задания') + ': ' + past.length)));
      if (ui.showPastHw) past.forEach(function (t) { root.appendChild(hwCard(t, nowMin)); });
    }
  }

  // ---------- уведомления (локальные пуш-уведомления Android) ----------
  function notifyPlugin() {
    var C = window.Capacitor;
    if (!C) return null;
    if (C.Plugins && C.Plugins.LocalNotifications) return C.Plugins.LocalNotifications;
    var native = (C.getPlatform && C.getPlatform() !== 'web') || window.androidBridge || window.webkit;
    if (native && typeof C.registerPlugin === 'function') {
      try { return C.registerPlugin('LocalNotifications'); } catch (e) { /* нет плагина */ }
    }
    return null;
  }
  var LN = notifyPlugin();
  function notifReady() {
    return !!(state.settings.notifications && LN);
  }
  function requestNotifPermission(cb) {
    if (!LN) { cb(false, 'Уведомления доступны только в приложении на телефоне'); return; }
    Promise.resolve().then(function () {
      return LN.checkPermissions();
    }).then(function (p) {
      if (p && p.display === 'granted') return p;
      return LN.requestPermissions();
    }).then(function (p) {
      cb(!!(p && p.display === 'granted'),
        p && p.display === 'granted' ? '' : 'Разрешите уведомления в настройках телефона');
    }).catch(function (e) { cb(false, e.message || String(e)); });
  }
  function cancelNotifications() {
    if (!LN) return;
    var ids = [{ id: NOTIF_GRADES }, { id: NOTIF_HW }, { id: NOTIF_HW + 100 }, { id: NOTIF_SCHED }];
    for (var i = 0; i <= NOTIF_LESSON_MAX; i++) ids.push({ id: NOTIF_LESSON + i });
    Promise.resolve().then(function () {
      return LN.cancel({ notifications: ids });
    }).catch(function () { /* пусто */ });
  }
  function nextAt(dayIso, hh, mm) {
    var at = new Date(dayIso + 'T' + (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm + ':00');
    var now = new Date();
    while (at <= now) at = new Date(at.getTime() + 86400000);
    return at;
  }
  function myClassLessons(dayIso) {
    var key = 'mcl:' + dayIso;
    if (_memo[key]) return _memo[key];
    if (!state.myCls) { _memo[key] = []; return _memo[key]; }
    _memo[key] = lessonsOn(dayIso).filter(function (l) {
      return l.cls === state.myCls && !isLessonHidden(l);
    }).sort(function (a, b) { return a.num - b.num; });
    return _memo[key];
  }
  function minWord(m) {
    var n = Math.abs(m) % 100, d = m % 10;
    if (n > 10 && n < 20) return 'минут';
    if (d === 1) return 'минуту';
    if (d >= 2 && d <= 4) return 'минуты';
    return 'минут';
  }
  // напоминания о скором начале урока: на 7 дней вперёд, для своего класса
  function lessonReminderItems() {
    var items = [], mins = Math.round(+state.settings.lessonMinutes) || 10;
    if (mins < 1) mins = 1;
    if (!state.myCls) return items;
    var now = new Date();
    for (var d = 0; d <= 6 && items.length <= NOTIF_LESSON_MAX; d++) {
      var day = isoDate(d);
      var list = myClassLessons(day);
      for (var i = 0; i < list.length && items.length <= NOTIF_LESSON_MAX; i++) {
        var l = list[i];
        var b = bellRange(l.num);
        if (!b) continue;
        var at = new Date(day + 'T00:00:00');
        at.setMinutes(b.startMin - mins);
        if (at <= now) continue;
        var rm = roomFor(l);
        var room = rm ? ' · каб. ' + rm : '';
        var when = 'через ' + mins + ' ' + minWord(mins);
        items.push({
          id: NOTIF_LESSON + items.length,
          title: 'Скоро урок: ' + l.subject,
          body: l.num + ' урок · ' + b.start + '–' + b.end + room + ' · ' + when,
          largeBody: l.subject + '\n' + l.num + ' урок, ' + b.start + '–' + b.end + room + '\nНачало ' + when,
          schedule: { at: at, allowWhileIdle: true },
          autoCancel: true,
          extra: { tab: 'schedule' }
        });
      }
    }
    return items;
  }
  var _notifTimer = 0;
  function scheduleNotifications() {
    if (!LN) return;
    clearTimeout(_notifTimer);
    _notifTimer = setTimeout(scheduleNotificationsNow, 300);
  }
  function scheduleNotificationsNow() {
    cancelNotifications();
    var needGeneral = state.settings.notifications;
    var needLesson = state.settings.lessonReminders;
    if (!needGeneral && !needLesson) return;
    var items = [];
    var today = isoDate(0);
    if (needGeneral) {
      var pending = state.homework.filter(function (t) { return !t.done && hwIsUpcoming(t); });
      var dueSoon = pending.filter(function (t) { return (t.due || t.date) <= addDays(today, 1); });
      if (dueSoon.length) {
        var lines = dueSoon.slice(0, 5).map(function (t) {
          return (t.subject || 'Предмет') + ': ' + String(t.text || '').slice(0, 60);
        });
        items.push({
          id: NOTIF_HW,
          title: 'Домашнее задание: ' + dueSoon.length,
          body: lines.join('\n'),
          largeBody: lines.join('\n'),
          schedule: { at: nextAt(today, 16, 0), allowWhileIdle: true },
          autoCancel: true,
          extra: { tab: 'homework' }
        });
      }
      var tomorrow = addDays(today, 1);
      var tl = myClassLessons(tomorrow);
      if (tl.length) {
        var text = tl.slice(0, 8).map(function (l) { var rm = roomFor(l); return l.num + '. ' + l.subject + (rm ? ' (' + rm + ')' : ''); }).join('\n');
        items.push({
          id: NOTIF_SCHED,
          title: 'Расписание на завтра — ' + fmtLong(tomorrow),
          body: text,
          largeBody: text,
          schedule: { at: nextAt(today, 19, 0), allowWhileIdle: true },
          autoCancel: true,
          extra: { tab: 'schedule' }
        });
      }
    }
    if (needLesson) items = items.concat(lessonReminderItems());
    if (items.length) {
      Promise.resolve().then(function () { return LN.schedule({ notifications: items }); }).catch(function () { /* пусто */ });
    }
    syncWidget();
  }
  // уведомление о новых оценках и новых ДЗ из СГО (сравнение с seen)
  function notifyFresh(grades, hw) {
    if (!LN || !state.settings.notifications) return;
    var items = [];
    var seenG = state.seen.grades, seenH = state.seen.hw;
    var newG = grades.filter(function (g) { return seenG.indexOf(g.id) < 0 && g.value > 0; });
    var newH = hw.filter(function (t) { return seenH.indexOf(t.id) < 0; });
    if (newG.length) {
      var gl = newG.slice(0, 6).map(function (g) { return g.subject + ': ' + g.value; }).join('\n');
      items.push({
        id: NOTIF_GRADES,
        title: 'Новые оценки: ' + newG.length,
        body: gl,
        largeBody: gl,
        schedule: { at: new Date(Date.now() + 3000), allowWhileIdle: true },
        autoCancel: true,
        extra: { tab: 'grades' }
      });
      newG.forEach(function (g) { seenG.push(g.id); });
    }
    if (newH.length) {
      var hl = newH.slice(0, 6).map(function (t) { return (t.subject || 'Предмет') + ': ' + String(t.text || '').slice(0, 60); }).join('\n');
      items.push({
        id: NOTIF_HW + 100,
        title: 'Новое домашнее задание: ' + newH.length,
        body: hl,
        largeBody: hl,
        schedule: { at: new Date(Date.now() + 3000), allowWhileIdle: true },
        autoCancel: true,
        extra: { tab: 'homework' }
      });
      newH.forEach(function (t) { seenH.push(t.id); });
    }
    state.seen.grades = seenG.slice(-200);
    state.seen.hw = seenH.slice(-200);
    if (items.length) {
      Promise.resolve().then(function () { return LN.schedule({ notifications: items }); }).catch(function () { /* пусто */ });
    }
  }

  // ---------- виджет на рабочем столе ----------
  function widgetPlugin() {
    var C = window.Capacitor;
    if (!C) return null;
    if (C.Plugins && C.Plugins.DiaryWidget) return C.Plugins.DiaryWidget;
    var native = (C.getPlatform && C.getPlatform() !== 'web') || window.androidBridge;
    if (native && typeof C.registerPlugin === 'function') {
      try { return C.registerPlugin('DiaryWidget'); } catch (e) { /* нет плагина */ }
    }
    return null;
  }
  var WB = widgetPlugin();
  function widgetPayload() {
    var days = {};
    for (var d = 0; d <= 6; d++) {
      var day = isoDate(d);
      days[day] = myClassLessons(day).map(function (l) {
        var b = bellRange(l.num) || { start: '', end: '' };
        return { num: l.num, subject: l.subject, room: roomFor(l), start: b.start, end: b.end };
      });
    }
    return {
      v: 1, updatedAt: Date.now(),
      theme: widgetThemeMode(),
      cls: state.myCls || '',
      days: days
    };
  }
  var widgetTimer = null;
  function syncWidget() {
    if (!WB) return;
    clearTimeout(widgetTimer);
    widgetTimer = setTimeout(function () {
      try {
        Promise.resolve(WB.update({ payload: JSON.stringify(widgetPayload()) })).catch(function () { /* пусто */ });
      } catch (e) { /* пусто */ }
    }, 250);
  }

  // ---------- предпросмотр виджетов в приложении (повторяет нативный рендер) ----------
  function widgetHm(m) {
    if (m < 1) return '';
    if (m < 60) return m + ' мин';
    var h = Math.floor(m / 60), r = m % 60;
    return r ? h + ' ч ' + r + ' мин' : h + ' ч';
  }
  function widgetMinOf(hhmm) {
    var p = String(hhmm || '').trim().split(':');
    if (p.length < 2) return -1;
    var hh = parseInt(p[0], 10), mm = parseInt(p[1], 10);
    return isNaN(hh) || isNaN(mm) ? -1 : hh * 60 + mm;
  }
  function widgetShortDate(iso, special) {
    var wd = WD_LONG[weekdayOf(iso)].toLowerCase();
    return (special ? special + ', ' : wd + ', ') + fmtDate(iso);
  }
  function widgetDaySlots(iso) {
    return myClassLessons(iso).filter(function (l) { return l.subject; }).map(function (l) {
      var b = bellRange(l.num) || { start: '', end: '' };
      return { num: l.num, subject: l.subject, room: roomFor(l), start: b.start, end: b.end };
    });
  }
  // повторяет выбор дня из DiaryWidgetProvider.pickDay
  function widgetPickDay() {
    var pick = { hasData: false, dateLabel: '', tag: '', label: 'ДНЕВНИК', all: [], focus: null };
    var now = new Date();
    var nowMin = now.getHours() * 60 + now.getMinutes();
    var today = isoDate(0);
    var tl = widgetDaySlots(today);
    if (tl.length) {
      pick.all = tl; pick.hasData = true;
      pick.dateLabel = widgetShortDate(today, 'Сегодня');
      var running = null, upcoming = null;
      tl.forEach(function (s) {
        var sm = widgetMinOf(s.start), em = widgetMinOf(s.end);
        if (sm >= 0 && sm <= nowMin && (em < 0 || nowMin < em)) running = s;
        if (!upcoming && sm > nowMin) upcoming = s;
      });
      if (running) { pick.focus = running; pick.label = 'СЕЙЧАС ИДЁТ'; pick.tag = 'идёт'; return pick; }
      if (upcoming) {
        pick.focus = upcoming;
        pick.label = 'СЛЕДУЮЩИЙ УРОК';
        var sm2 = widgetMinOf(upcoming.start);
        pick.tag = sm2 >= 0 ? widgetHm(sm2 - nowMin) : '';
        return pick;
      }
      return pick;
    }
    for (var d = 1; d <= 6; d++) {
      var date = isoDate(d);
      var dl = widgetDaySlots(date);
      if (!dl.length) continue;
      pick.all = dl; pick.focus = dl[0]; pick.hasData = true;
      pick.dateLabel = widgetShortDate(date, d === 1 ? 'Завтра' : '');
      pick.label = d === 1 ? 'ЗАВТРА · ПЕРВЫЙ УРОК' : 'СЛЕДУЮЩИЙ УЧЕБНЫЙ ДЕНЬ';
      pick.tag = d === 1 ? 'завтра' : '';
      return pick;
    }
    return pick;
  }
  function widgetPalette() {
    var mode = widgetThemeMode();
    var dark = mode === 'dark' || (mode === 'system' && systemDark());
    return dark
      ? { bg: '#141A24', border: '#222C3C', slot: '#0B0F16', text: '#E8ECF4', muted: '#94A0B5', accent: '#5B8CFF' }
      : { bg: '#FFFFFF', border: '#E2E8F2', slot: '#F2F5FA', text: '#1B2230', muted: '#6B7587', accent: '#2F6FED' };
  }
  function widgetPreviewShort(pick, pal) {
    var box = h('div', { class: 'wprev wprev-short', style: 'background:' + pal.bg + ';border-color:' + pal.border + ';color:' + pal.text + ';' });
    var left = h('div', { class: 'wprev-main' });
    var right = h('div', { class: 'wprev-side' });
    left.appendChild(h('div', { class: 'wprev-lab', style: 'color:' + pal.muted + ';' }, 'СЛЕДУЮЩИЙ УРОК'));
    if (!pick.hasData) {
      left.appendChild(h('div', { class: 'wprev-title' }, 'Уроков нет'));
      left.appendChild(h('div', { class: 'wprev-sub', style: 'color:' + pal.muted + ';' }, 'Расписание не загружено — откройте Дневник'));
    } else if (!pick.focus) {
      left.appendChild(h('div', { class: 'wprev-title' }, 'Уроки закончились'));
      left.appendChild(h('div', { class: 'wprev-sub', style: 'color:' + pal.muted + ';' }, pick.dateLabel + ' · уроков: ' + pick.all.length));
    } else {
      var f = pick.focus;
      var sub = pick.dateLabel;
      if (f.num > 0) sub += ' · ' + f.num + ' урок';
      if (f.room) sub += ' · каб. ' + f.room;
      if (f.start) sub += ' · ' + f.start + (f.end ? '–' + f.end : '');
      left.appendChild(h('div', { class: 'wprev-title' }, f.subject || 'Урок'));
      left.appendChild(h('div', { class: 'wprev-sub', style: 'color:' + pal.muted + ';' }, sub));
      right.appendChild(h('div', { class: 'wprev-when', style: 'color:' + pal.accent + ';' }, f.start || ''));
      if (pick.tag) right.appendChild(h('div', { class: 'wprev-tag', style: 'color:' + pal.muted + ';' }, pick.tag));
    }
    box.appendChild(left);
    box.appendChild(right);
    return box;
  }
  function widgetPreviewTall(pick, pal) {
    var box = h('div', { class: 'wprev wprev-tall', style: 'background:' + pal.bg + ';border-color:' + pal.border + ';color:' + pal.text + ';' });
    box.appendChild(h('div', { class: 'wprev-head' },
      h('b', null, pick.hasData ? pick.dateLabel : 'Расписание не загружено'),
      state.myCls ? h('span', { style: 'color:' + pal.muted + ';' }, state.myCls) : null));
    if (!pick.hasData || !pick.all.length) {
      box.appendChild(h('div', { class: 'wprev-empty', style: 'color:' + pal.muted + ';' }, 'Уроков нет — откройте Дневник'));
      return box;
    }
    var slots = h('div', { class: 'wprev-slots' });
    pick.all.slice(0, 5).forEach(function (s) {
      slots.appendChild(h('div', { class: 'wprev-slot', style: 'background:' + pal.slot + ';' },
        h('span', { class: 'wprev-num', style: 'color:' + pal.accent + ';' }, s.num > 0 ? String(s.num) : ''),
        h('span', { class: 'wprev-subj' }, s.subject || ''),
        h('span', { class: 'wprev-time', style: 'color:' + pal.muted + ';' }, s.start || '')));
    });
    box.appendChild(slots);
    return box;
  }
  function widgetPreviewFocus(pick, pal) {
    var box = h('div', { class: 'wprev wprev-focus', style: 'background:' + pal.bg + ';border-color:' + pal.border + ';color:' + pal.text + ';' });
    var lbl = !pick.hasData ? 'ДНЕВНИК' : (!pick.focus ? 'ДЕНЬ' : (pick.label || 'СЛЕДУЮЩИЙ УРОК'));
    box.appendChild(h('div', { class: 'wprev-focus-top' },
      h('span', { style: 'color:' + pal.accent + ';' }, lbl),
      pick.tag ? h('span', { style: 'color:' + pal.muted + ';' }, pick.tag) : null));
    if (!pick.hasData) {
      box.appendChild(h('div', { class: 'wprev-focus-time', style: 'color:' + pal.accent + ';' }, '—'));
      box.appendChild(h('div', { class: 'wprev-focus-title' }, 'Уроков нет'));
      box.appendChild(h('div', { class: 'wprev-focus-sub', style: 'color:' + pal.muted + ';' }, 'Откройте Дневник, чтобы загрузить расписание'));
      return box;
    }
    if (!pick.focus) {
      box.appendChild(h('div', { class: 'wprev-focus-time', style: 'color:' + pal.accent + ';' }, '—'));
      box.appendChild(h('div', { class: 'wprev-focus-title' }, 'Уроки закончились'));
      box.appendChild(h('div', { class: 'wprev-focus-sub', style: 'color:' + pal.muted + ';' }, pick.dateLabel + ' · уроков: ' + pick.all.length));
      return box;
    }
    var f = pick.focus;
    var when = f.start ? f.start + (f.end ? '–' + f.end : '') : '—';
    var sub = [];
    if (f.num > 0) sub.push(f.num + ' урок');
    if (f.room) sub.push('каб. ' + f.room);
    if (state.myCls) sub.push(state.myCls);
    box.appendChild(h('div', { class: 'wprev-focus-time', style: 'color:' + pal.accent + ';' }, when));
    box.appendChild(h('div', { class: 'wprev-focus-title' }, f.subject || 'Урок'));
    box.appendChild(h('div', { class: 'wprev-focus-sub', style: 'color:' + pal.muted + ';' }, sub.join(' · ')));
    return box;
  }
  function widgetPreviewStrip(pick, pal) {
    var box = h('div', { class: 'wprev wprev-strip', style: 'background:' + pal.bg + ';border-color:' + pal.border + ';color:' + pal.text + ';' });
    var head = pick.hasData ? pick.dateLabel : 'Расписание не загружено';
    if (pick.hasData && state.myCls) head += ' · ' + state.myCls;
    box.appendChild(h('div', { class: 'wprev-strip-head' }, h('b', null, head)));
    if (!pick.hasData || !pick.all.length) {
      box.appendChild(h('div', { class: 'wprev-empty', style: 'color:' + pal.muted + ';' }, 'Уроков нет — откройте Дневник'));
      return box;
    }
    var row = h('div', { class: 'wprev-strip-slots' });
    pick.all.slice(0, 4).forEach(function (s) {
      var on = s === pick.focus;
      row.appendChild(h('div', { class: 'wprev-strip-slot', style: 'background:' + pal.slot + ';' },
        h('span', { class: 'wprev-strip-subj', style: 'color:' + (on ? pal.accent : pal.text) + ';' }, s.subject || 'Урок'),
        h('span', { class: 'wprev-strip-time', style: 'color:' + (on ? pal.accent : pal.muted) + ';' },
          (s.num > 0 ? s.num + (s.start ? ' · ' + s.start : '') : (s.start || '')))));
    });
    box.appendChild(row);
    return box;
  }

  // ---------- Сетевой Город ----------
  function mondayOf(iso) {
    var wd = weekdayOf(iso);
    var shift = wd === 0 ? -6 : 1 - wd;
    return addDays(iso, shift);
  }
  function hhmm(t) {
    var m = String(t || '').match(/(\d{1,2}):(\d{2})/);
    return m ? (m[1].length < 2 ? '0' : '') + m[1] + ':' + m[2] : '';
  }
  function sgoWeeks() {
    var monday = mondayOf(isoDate(0));
    return [monday, addDays(monday, 7)];
  }
  // сохранённые логин и пароль для автоматического входа
  var sgoAutoFailAt = 0;
  // ---------- выбранный электронный дневник ----------
  function diaryId() { return state.diary || 'sgo'; }
  function diarySystem() {
    var id = diaryId();
    for (var i = 0; i < DIARY_SYSTEMS.length; i++) if (DIARY_SYSTEMS[i].id === id) return DIARY_SYSTEMS[i];
    return DIARY_SYSTEMS[0];
  }
  function diaryName() { return diarySystem().name; }
  function sgoRemembered() {
    var c = state.sgoCreds;
    if (!c || !c.login || !c.password) return null;
    if (c.diary && c.diary !== diaryId()) return null;
    if (!c.schoolId) return null;
    return c;
  }
  function sgoAutoLogin(cb) {
    var c = sgoRemembered();
    var sys = diarySystem();
    if (!c) { cb(new Error('Сначала войдите в дневник «' + sys.name + '»')); return; }
    if (sgoAutoFailAt && Date.now() - sgoAutoFailAt < 60000) {
      cb(new Error('Не удалось войти в «' + sys.name + '» автоматически — войдите заново.'));
      return;
    }
    var p = SGO.login({ baseUrl: c.baseUrl, schoolId: c.schoolId, login: c.login, password: c.password }).then(function (info) {
      info.schoolId = c.schoolId;
      info.schoolName = c.schoolName || '';
      return info;
    });
    p.then(function (info) {
      var prev = state.sgo || {};
      if (!info.schoolName && prev.schoolName) info.schoolName = prev.schoolName;
      info.synced = prev.synced || '';
      state.sgo = info;
      sgoAutoFailAt = 0;
      save();
      cb(null, info);
    }).catch(function (e) {
      sgoAutoFailAt = Date.now();
      cb(e);
    });
  }
  function sgoSessionExpired(e) {
    return !!(e && /истекла|Сессия/i.test(String(e.message || e)));
  }
  function sgoDiaryWeeks(cb) { sgoDiaryWeeksTry(cb, true); }
  function sgoDiaryWeeksTry(cb, canRelogin) {
    var s = state.sgo;
    var sys = diarySystem();
    if (!s || !s.token) {
      if (canRelogin && sgoRemembered()) {
        sgoAutoLogin(function (err) {
          if (err) { cb(err); return; }
          sgoDiaryWeeksTry(cb, false);
        });
        return;
      }
      cb(new Error('Сначала войдите в дневник «' + sys.name + '»')); return;
    }
    var weeks = sgoWeeks();
    var p = Promise.all(weeks.map(function (ws) {
      return SGO.diary({
        token: s.token, baseUrl: s.baseUrl, studentId: s.studentId, yearId: s.yearId,
        weekStart: ws, weekEnd: addDays(ws, 6)
      });
    }));
    p.then(function (list) { cb(null, list); }).catch(function (e) {
      if (canRelogin && sgoSessionExpired(e) && sgoRemembered()) {
        sgoAutoLogin(function (err) {
          if (err) { cb(e); return; }
          sgoDiaryWeeksTry(cb, false);
        });
        return;
      }
      cb(e);
    });
  }
  function syncLessonsFrom(list) {
    var dates = {}, lessons = [], bells = {};
    var cls = state.sgo.className || state.myCls || 'Класс';
    list.forEach(function (res) {
      (res.weekDays || []).forEach(function (day) {
        var date = String(day.date || '').slice(0, 10);
        if (!date) return;
        dates[date] = 1;
        (day.lessons || []).forEach(function (l) {
          if (!l.number || !l.subjectName) return;
          lessons.push({
            cls: cls, day: weekdayOf(date), date: date, num: l.number,
            subject: l.subjectName, room: l.room ? String(l.room) : '', teacher: ''
          });
          var a = hhmm(l.startTime), b = hhmm(l.endTime);
          if (a && b) bells[l.number] = a + '-' + b;
        });
      });
    });
    if (!lessons.length) return 0;
    state.lessons = state.lessons.filter(function (x) { return !dates[x.date]; }).concat(lessons);
    Object.keys(bells).forEach(function (n) { state.bells[+n - 1] = bells[n]; });
    if (classes().indexOf(cls) >= 0) state.myCls = cls;
    else if (!state.myCls) state.myCls = cls;
    state.sgo.synced = isoDate(0);
    return lessons.length;
  }
  function stripHtml(s) {
    return String(s == null ? '' : s)
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|tr)>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ').replace(/&laquo;/g, '«').replace(/&raquo;/g, '»')
      .replace(/&mdash;/g, '—').replace(/&ndash;/g, '–')
      .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x27;/g, "'")
      .replace(/&#(\d+);/g, function (_, n) { try { return String.fromCharCode(+n); } catch (e) { return ''; } })
      .replace(/[ \t]+\n/g, '\n').replace(/\n{2,}/g, '\n').trim();
  }
  function isHomeworkType(a) {
    var types = (state.sgo && state.sgo.assignmentTypes) || {};
    var tname = a && a.typeName != null ? String(a.typeName) : '';
    if (!tname && a && a.typeId != null && types[String(a.typeId)]) tname = types[String(a.typeId)];
    if (tname) return /домаш|дз|homework|д\/з/i.test(tname);
    // если типов нет — считаем домашним всё, кроме явно классной работы
    return true;
  }
  function syncGradesFrom(list, firstSync) {
    var fresh = [], seen = {};
    var srcId = diaryId();
    if (firstSync == null) firstSync = !state.sgo.synced;
    list.forEach(function (res) {
      (res.weekDays || []).forEach(function (day) {
        var date = String(day.date || '').slice(0, 10);
        (day.lessons || []).forEach(function (l) {
          var subj = l.subjectName || l.subject || '';
          (l.assignments || []).forEach(function (a) {
            if (!a) return;
            var m = (a.mark && typeof a.mark === 'object') ? a.mark : null;
            var raw = m ? m.mark : (typeof a.mark === 'number' || typeof a.mark === 'string' ? a.mark : null);
            var val = raw == null || raw === '' ? null : (+raw);
            if (val == null || isNaN(val)) return;
            var key = srcId + ':' + date + ':' + subj + ':' + (a.id != null ? a.id : (l.number + ':' + a.assignmentName));
            if (seen[key]) return;
            seen[key] = 1;
            var w = m && m.weight != null ? +m.weight : (a.weight != null ? +a.weight : 1);
            if (!(w > 0)) w = 1;
            fresh.push({
              id: key, sgoId: a.id != null ? a.id : null, subject: subj || 'Предмет',
              value: val, weight: w, date: date,
              comment: stripHtml(a.assignmentName || ''), src: srcId
            });
          });
        });
      });
    });
    state.grades = state.grades.filter(function (g) { return g.src !== srcId; }).concat(fresh);
    if (firstSync) {
      // при первом входе просто запоминаем всё как уже известное, без шквала уведомлений
      fresh.forEach(function (g) { if (state.seen.grades.indexOf(g.id) < 0) state.seen.grades.push(g.id); });
    } else {
      notifyFresh(fresh, []);
    }
    return fresh.length;
  }
  // ближайший (после указанной даты) урок этого предмета в загруженном расписании
  function nextLessonDate(afterIso, subject) {
    var best = '';
    state.lessons.forEach(function (l) {
      if (!l.date || l.date <= afterIso) return;
      if (state.myCls && l.cls !== state.myCls) return;
      if (String(l.subject) !== String(subject)) return;
      if (!best || l.date < best) best = l.date;
    });
    return best;
  }
  function syncHomeworkFrom(list, firstSync) {
    var fresh = [], seen = {};
    var srcId = diaryId();
    if (firstSync == null) firstSync = !state.sgo.synced;
    list.forEach(function (res) {
      (res.weekDays || []).forEach(function (day) {
        var date = String(day.date || '').slice(0, 10);
        (day.lessons || []).forEach(function (l) {
          var subj = l.subjectName || l.subject || '';
          (l.assignments || []).forEach(function (a) {
            if (!a) return;
            var name = stripHtml(a.assignmentName || a.content || a.name || '');
            if (!name) return;
            if (!isHomeworkType(a)) return;
            var m = (a.mark && typeof a.mark === 'object') ? a.mark : null;
            var due = String(a.dueDate || (m && m.dueDate) || '').slice(0, 10);
            if (!/^\d{4}-\d{2}-\d{2}$/.test(due)) due = nextLessonDate(date, subj) || date;
            var key = srcId + ':' + date + ':' + subj + ':' + (a.id != null ? a.id : name);
            if (seen[key]) return;
            seen[key] = 1;
            fresh.push({
              id: key, sgoId: a.id != null ? a.id : null, subject: subj || 'Предмет',
              text: name, due: due, date: date, done: false, src: srcId
            });
          });
        });
      });
    });
    var wasDone = {};
    state.homework.forEach(function (t) { if (t.src === srcId && t.done) wasDone[t.id] = 1; });
    fresh.forEach(function (t) { if (wasDone[t.id]) t.done = true; });
    state.homework = state.homework.filter(function (t) { return t.src !== srcId; }).concat(fresh);
    if (firstSync) {
      fresh.forEach(function (t) { if (state.seen.hw.indexOf(t.id) < 0) state.seen.hw.push(t.id); });
    } else {
      notifyFresh([], fresh);
    }
    return fresh.length;
  }
  function sgoSync(cb) {
    sgoSyncAll(function (err, r) { cb(err, r && r.lessons); });
  }
  // кнопка «Синхронизировать» в настройках: расписание + оценки + ДЗ
  function sgoSyncAll(cb) {
    sgoDiaryWeeks(function (err, list) {
      if (err) { cb(err); return; }
      var first = !state.sgo.synced;
      var nL = syncLessonsFrom(list);
      var nG = syncGradesFrom(list, first);
      var nH = syncHomeworkFrom(list, first);
      state.sgo.synced = isoDate(0);
      save();
      scheduleNotifications();
      cb(null, { lessons: nL, grades: nG, homework: nH });
    });
  }
  function syncGrades(cb) {
    sgoDiaryWeeks(function (err, list) {
      if (err) { cb(err); return; }
      var n = syncGradesFrom(list, !state.sgo.synced);
      save(); scheduleNotifications();
      cb(null, n);
    });
  }
  function syncHomework(cb) {
    sgoDiaryWeeks(function (err, list) {
      if (err) { cb(err); return; }
      var n = syncHomeworkFrom(list, !state.sgo.synced);
      save(); scheduleNotifications();
      cb(null, n);
    });
  }

  function sgoSection(root) {
    var box = h('div', { class: 'card' });
    if (ui.sgoFlash) {
      box.appendChild(h('div', { class: 'msg ' + ui.sgoFlash.cls }, ui.sgoFlash.text));
      ui.sgoFlash = null;
    }
    var s = state.sgo;
    var sys = diarySystem();
    if (s && s.token) {
      box.appendChild(h('p', null,
        h('b', null, (s.studentName || 'Ученик') + (s.className ? ', ' + s.className : ''))));
      if (s.schoolName) box.appendChild(h('p', { class: 'muted' }, s.schoolName));
      if (s.baseUrl) box.appendChild(h('p', { class: 'muted' }, 'Сервер: ' + sgoBaseHost(s.baseUrl)));
      box.appendChild(h('p', { class: 'muted' }, s.synced
        ? 'Последняя синхронизация: ' + fmtDate(s.synced)
        : 'Синхронизация ещё не выполнялась'));
      box.appendChild(btn('Синхронизировать всё', '', function () {
        ui.sgoFlash = { cls: '', text: 'Загружаю расписание, оценки и ДЗ…' }; render();
        sgoSyncAll(function (err, r) {
          ui.sgoFlash = err
            ? { cls: 'err', text: 'Не удалось синхронизировать: ' + (err.message || err) }
            : { cls: 'ok', text: 'Обновлено: уроков — ' + r.lessons + ', оценок — ' + r.grades + ', заданий — ' + r.homework + '.' };
          render(); scheduleNotifications();
        });
      }));
      if (sgoRemembered()) box.appendChild(h('p', { class: 'muted' }, 'Логин и пароль сохранены на устройстве — вход выполняется автоматически.'));
      box.appendChild(h('div', { class: 'row' },
        btn('Войти заново', 'ghost', function () { openDiaryWindow(); }),
        btn('Выйти', 'ghost', function () {
          if (!confirm('Выйти из «' + sys.name + '»? Сохранённый логин и пароль будут удалены, загруженные данные останутся.')) return;
          state.sgo = null; state.sgoCreds = null; sgoAutoFailAt = 0; save(); render();
        })));
    } else {
      box.appendChild(h('p', { class: 'muted' },
        'Войдите в «' + sys.name + '», чтобы расписание, оценки и ДЗ загружались автоматически. Логин и пароль сохраняются на устройстве, чтобы не вводить их каждый раз.'));
      box.appendChild(btn('Войти: ' + sys.name, '', function () { openDiaryWindow(); }));
    }
    root.appendChild(box);
  }
  // регионы «Сетевой Город. Образование» — у всех одинаковый API /webapi
  var SGO_REGIONS = [
    { base: 'sgo.cit73.ru', name: 'Ульяновская область — sgo.cit73.ru' },
    { base: 'sgo.edu-74.ru', name: 'Челябинская область — sgo.edu-74.ru' },
    { base: 'sgo1.edu71.ru', name: 'Тульская область — sgo1.edu71.ru' },
    { base: 'sgo.tomedu.ru', name: 'Томская область — sgo.tomedu.ru' },
    { base: 'sgo.e-mordovia.ru', name: 'Республика Мордовия — sgo.e-mordovia.ru' },
    { base: 'region.zabedu.ru', name: 'Забайкальский край — region.zabedu.ru' },
    { base: 'netschool-adm.edu22.info', name: 'Алтайский край — netschool-adm.edu22.info' },
    { base: '__custom__', name: 'Другой адрес сайта…' }
  ];
  function sgoBaseHost(base) {
    return String(base || '').trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '').toLowerCase();
  }
  function sgoOriginFromBase(base) {
    var s = String(base || 'sgo.cit73.ru').trim();
    if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
    s = s.replace(/\/+$/, '').replace(/\/webapi$/i, '');
    return s + '/';
  }
  function sgoIsKnownBase(host) {
    return SGO_REGIONS.some(function (r) { return r.base === host; });
  }
  // форма входа в Сетевой Город (общая для экрана входа и окна «Войти заново»)
  function sgoLoginForm(onLogged) {
    var saved = state.sgoCreds || {};
    var savedHost = sgoBaseHost(saved.baseUrl || '');
    var savedCustom = savedHost && !sgoIsKnownBase(savedHost);
    var regionSel = h('select', { class: 'sgo-region', 'aria-label': 'Регион Сетевого Города' }, SGO_REGIONS.map(function (r) {
      var sel = r.base === '__custom__' ? savedCustom : (savedHost === r.base || (!savedHost && r.base === 'sgo.cit73.ru'));
      return h('option', { value: r.base, selected: sel ? 'selected' : false }, r.name);
    }));
    var customBase = h('input', {
      type: 'url', value: savedCustom ? (saved.baseUrl || '') : '',
      placeholder: 'Адрес сайта, например https://sgo.edu-74.ru',
      autocapitalize: 'none'
    });
    function isCustom() { return regionSel.value === '__custom__'; }
    function curBase() { return isCustom() ? customBase.value.trim() : regionSel.value; }
    var school = saved.schoolId ? { id: saved.schoolId, shortName: saved.schoolName || '', name: saved.schoolName || '' } : null;
    var search = h('input', { type: 'search', placeholder: 'Название школы, например «СШ № 35»' });
    var results = h('div', { class: 'sgo-results' });
    var schoolLabel = h('div', { class: 'muted' }, school ? 'Школа: ' + (saved.schoolName || 'сохранена') : 'Школа не выбрана');
    function resetSchool() {
      school = null;
      results.textContent = '';
      schoolLabel.textContent = 'Школа не выбрана';
    }
    function syncCustom() { customBase.style.display = isCustom() ? '' : 'none'; }
    regionSel.addEventListener('change', function () { syncCustom(); resetSchool(); });
    customBase.addEventListener('change', resetSchool);
    syncCustom();
    var loginIn = h('input', { value: saved.login || '', placeholder: 'Логин Сетевого Города', autocapitalize: 'none', autocomplete: 'username' });
    var passIn = h('input', { type: 'password', value: saved.password || '', placeholder: 'Пароль', autocomplete: 'current-password' });
    var rememberCb = h('input', { id: 'sgoRemember', type: 'checkbox', checked: 'checked' });
    var rememberRow = h('label', { class: 'remember-row', for: 'sgoRemember' }, rememberCb, h('span', null, 'Запомнить логин и пароль'));
    var status = h('div', { class: 'msg' });
    var enter = h('button', { type: 'button', class: 'btn' }, 'Войти');
    function doSearch() {
      var q = search.value.trim();
      if (q.length < 2) {
        status.className = 'msg err'; status.textContent = 'Введите хотя бы 2 буквы названия школы.';
        return;
      }
      if (isCustom() && !customBase.value.trim()) {
        status.className = 'msg err'; status.textContent = 'Укажите адрес сайта Сетевого Города.';
        return;
      }
      status.className = 'msg'; status.textContent = 'Ищу школу…';
      results.textContent = '';
      school = null;
      schoolLabel.textContent = 'Школа не выбрана';
      SGO.searchSchools(q, curBase()).then(function (list) {
        status.textContent = list.length ? 'Найдено школ: ' + list.length + '. Выберите свою.' : 'Ничего не найдено.';
        list.slice(0, 20).forEach(function (sch) {
          results.appendChild(btn(sch.shortName || sch.name, 'ghost', function () {
            school = sch;
            schoolLabel.textContent = 'Школа: ' + (sch.shortName || sch.name);
          }));
        });
      }).catch(function (e) {
        status.className = 'msg err'; status.textContent = 'Ошибка поиска: ' + (e.message || e);
      });
    }
    enter.addEventListener('click', function () {
      if (!school) {
        status.className = 'msg err'; status.textContent = 'Сначала найдите и выберите школу.';
        return;
      }
      var u = loginIn.value.trim(), p = passIn.value;
      if (!u || !p) {
        status.className = 'msg err'; status.textContent = 'Введите логин и пароль.';
        return;
      }
      var selectedBase = curBase();
      if (isCustom() && !selectedBase) {
        status.className = 'msg err'; status.textContent = 'Укажите адрес сайта Сетевого Города.';
        return;
      }
      enter.disabled = true;
      status.className = 'msg'; status.textContent = 'Вход…';
      SGO.login({ baseUrl: selectedBase, schoolId: school.id, login: u, password: p }).then(function (info) {
        info.schoolId = school.id;
        info.schoolName = school.shortName || school.name;
        info.synced = '';
        state.sgo = info;
        if (rememberCb.checked) {
          state.sgoCreds = {
            diary: 'sgo', baseUrl: info.baseUrl || selectedBase,
            login: u, password: p, schoolId: school.id, schoolName: info.schoolName
          };
        } else {
          state.sgoCreds = null;
        }
        sgoAutoFailAt = 0;
        save();
        if (onLogged) onLogged(info);
      }).catch(function (e) {
        enter.disabled = false;
        status.className = 'msg err';
        status.textContent = (e && e.message) || 'Не удалось войти';
      });
    });
    return h('div', { class: 'sgo-form' },
      h('label', { class: 'setlabel' }, 'Регион / сервер Сетевого Города'),
      regionSel,
      customBase,
      h('p', { class: 'muted' }, 'Если вашего региона нет в списке — выберите «Другой адрес сайта…» и укажите адрес из браузера, например https://sgo.edu-74.ru. Поиск школ и вход пойдут через выбранный сервер.'),
      h('div', { class: 'row' }, search, btn('Найти', 'ghost', doSearch)),
      results,
      schoolLabel,
      loginIn,
      passIn,
      rememberRow,
      enter,
      status,
      btn('Открыть сайт для входа', 'ghost', function () { openSite(sgoOriginFromBase(curBase())); }));
  }
  // ---------- открытие сайта дневника (фолбэк, если вход через приложение не сработал) ----------
  function openSite(url) {
    try {
      var w = window.open(url, '_system');
      if (!w) window.open(url, '_blank');
    } catch (e) {
      try { window.open(url, '_blank'); } catch (e2) { /* пусто */ }
    }
  }
  function openDiaryWindow() {
    var bg = h('div', { class: 'modal-bg' });
    function close() { if (bg.parentNode) bg.parentNode.removeChild(bg); }
    function afterLogin(info) {
      close();
      ui.sgoFlash = { cls: 'ok', text: 'Вход выполнен' + (info.studentName ? ': ' + info.studentName : '') + '. Загружаю данные…' };
      render();
      sgoSyncAll(function (err, r) {
        ui.sgoFlash = err
          ? { cls: 'err', text: 'Вошли, но данные не загрузились: ' + (err.message || err) }
          : { cls: 'ok', text: 'Загружено: уроков — ' + r.lessons + ', оценок — ' + r.grades + ', заданий — ' + r.homework + '.' };
        render(); scheduleNotifications();
      });
    }
    var intro = 'Найдите свою школу и введите логин и пароль от Сетевого Города. Логин и пароль сохраняются на устройстве, чтобы не вводить их каждый раз.';
    bg.appendChild(h('div', { class: 'modal' },
      h('h3', null, 'Вход: Сетевой Город'),
      h('p', { class: 'muted' }, intro),
      sgoLoginForm(afterLogin),
      h('button', { type: 'button', class: 'btn ghost', onclick: close }, 'Закрыть')));
    bg.addEventListener('click', function (e) { if (e.target === bg) close(); });
    document.body.appendChild(bg);
  }

  // ---------- выбор электронного дневника ----------
  var DIARY_SYSTEMS = [
    { id: 'sgo', name: 'Сетевой Город', desc: 'Сетевой Город. Образование (sgo.cit73.ru и другие регионы) — вход по логину и паролю', available: true }
  ];
  function switchDiary(id) {
    var old = state.diary || 'sgo';
    if (old === id) return;
    state.credsByDiary = state.credsByDiary || {};
    state.credsByDiary[old] = state.sgoCreds || null;
    state.diary = id;
    state.sgo = null;
    state.sgoCreds = state.credsByDiary[id] || null;
    sgoAutoFailAt = 0;
    save();
  }
  function diaryChooser() {
    var cur = state.diary || 'sgo';
    var box = h('div', { class: 'card diary-list' });
    DIARY_SYSTEMS.forEach(function (d) {
      var on = cur === d.id;
      box.appendChild(h('button', {
        type: 'button', class: 'diary-opt' + (on ? ' on' : ''),
        onclick: function () { switchDiary(d.id); render(); }
      },
        h('span', { class: 'diary-opt-main' }, h('b', null, d.name), h('span', { class: 'muted diary-desc' }, d.desc)),
        on ? h('span', { class: 'tag' }, 'выбран') : (d.beta ? h('span', { class: 'tag' }, 'бета') : null)));
    });
    box.appendChild(h('p', { class: 'muted' }, 'Сейчас в приложении поддерживается «Сетевой Город». Если вашего электронного дневника нет в списке — напишите разработчику в Telegram.'));
    return box;
  }

  // Telegram разработчика (поддержка, пожелания и добавление новых дневников)
  var TG_USER = 'spombl';
  function tgLink(text) {
    return 'https://t.me/' + TG_USER + '?text=' + encodeURIComponent(text);
  }

  // ---------- страница входа при первом запуске ----------
  function viewLogin(root) {
    root.appendChild(h('div', { class: 'card' },
      h('b', { class: 'login-hero-title' }, 'Добро пожаловать в «Дневник»'),
      h('p', { class: 'muted' }, 'Подключите электронный дневник вашей школы — расписание, оценки и домашние задания будут загружаться автоматически.')));

    root.appendChild(h('h2', null, 'Электронный дневник'));
    root.appendChild(diaryChooser());

    var tgMissingText = 'Привет! Хочу пользоваться приложением «Дневник», но моего электронного дневника нет в списке. Мой дневник (город/регион и сайт): ';
    root.appendChild(h('div', { class: 'card' },
      h('b', null, 'Нет нужного дневника?'),
      h('p', { class: 'muted' }, 'Если вашего электронного дневника или региона нет в списке — напишите разработчику в Telegram @' + TG_USER + ', он добавит его в приложение. Заготовка сообщения подставится сама — допишите название дневника и город.'),
      h('a', { class: 'btn ghost', href: tgLink(tgMissingText), target: '_blank', rel: 'noopener', 'aria-label': 'Написать разработчику в Telegram о своём дневнике' }, 'Написать в Telegram @' + TG_USER)));

    root.appendChild(h('h2', null, 'Вход: Сетевой Город'));
    var box = h('div', { class: 'card' });
    box.appendChild(h('p', { class: 'muted' }, 'Найдите свою школу и введите логин и пароль от Сетевого Города. Логин и пароль сохраняются на устройстве, чтобы не вводить их каждый раз.'));
    box.appendChild(sgoLoginForm(function (info) {
      state.onboarded = true;
      save();
      ui.tab = 'schedule';
      render();
      sgoSyncAll(function () { render(); scheduleNotifications(); });
    }));
    root.appendChild(box);

    root.appendChild(btn('Продолжить без входа', 'ghost', function () {
      state.onboarded = true; save(); render();
    }));
    root.appendChild(h('p', { class: 'muted' }, 'Войти в дневник можно позже в разделе «Ещё».'));
  }

  // ---------- настройки ----------
  function toggleRow(label, desc, checked, onchange) {
    var id = 'tg_' + uid();
    return h('div', { class: 'row tg-row' },
      h('div', { class: 'main' },
        h('label', { for: id, class: 'tg-label' }, h('b', null, label)),
        desc ? h('div', { class: 'muted' }, desc) : null),
      h('input', { id: id, type: 'checkbox', class: 'tg', checked: checked ? 'checked' : false, onchange: onchange }));
  }
  // отдельный подраздел «Уроки» внутри «Ещё»
  function viewLessonSettings(root) {
    root.appendChild(h('button', {
      type: 'button', class: 'backbtn',
      onclick: function () { ui.settingsSub = null; render(); }
    }, '‹ Назад'));
    if (ui.settingsMsg) {
      root.appendChild(h('div', { class: 'msg ' + ui.settingsMsg.cls }, ui.settingsMsg.text));
      ui.settingsMsg = null;
    }

    var lsnCard = h('div', { class: 'card' });
    lsnCard.appendChild(toggleRow('Напоминать о начале урока', 'Пуш придёт перед каждым уроком вашего класса',
      state.settings.lessonReminders, function (e) {
        var on = e.target.checked;
        if (on) {
          requestNotifPermission(function (ok, err) {
            if (!ok) {
              state.settings.lessonReminders = false; save();
              ui.settingsMsg = { cls: 'err', text: err || 'Нет разрешения на уведомления' };
              render(); return;
            }
            state.settings.lessonReminders = true; save();
            scheduleNotifications();
            ui.settingsMsg = { cls: 'ok', text: 'Напоминания о начале уроков включены' };
            render();
          });
        } else {
          state.settings.lessonReminders = false; save(); scheduleNotifications();
          render();
        }
      }));
    var curMin = Math.round(+state.settings.lessonMinutes) || 10;
    if (curMin < 1) curMin = 10;
    if (curMin > 1440) curMin = 1440;
    var presetMins = [5, 10, 15, 20, 30, 45, 60];
    var customInp;
    var minSel = h('select', {
      onchange: function (e) {
        if (e.target.value === 'custom') {
          if (customInp) { customInp.focus(); if (customInp.select) customInp.select(); }
          return;
        }
        var v = Math.max(1, Math.min(1440, +e.target.value || 10));
        state.settings.lessonMinutes = v;
        if (customInp) customInp.value = String(v);
        save(); scheduleNotifications();
      }
    }, presetMins.map(function (m) {
      return h('option', { value: String(m), selected: curMin === m }, 'За ' + m + ' ' + minWord(m) + ' до урока');
    }).concat([
      h('option', { value: 'custom', selected: presetMins.indexOf(curMin) < 0 }, 'Своё время…')
    ]));
    lsnCard.appendChild(h('label', { class: 'setlabel' }, 'За сколько минут предупреждать о начале урока'));
    lsnCard.appendChild(minSel);
    customInp = h('input', {
      type: 'number', min: '1', max: '1440', step: '1', inputmode: 'numeric',
      value: String(curMin), placeholder: 'например, 25',
      'aria-label': 'Своё время напоминания в минутах',
      onchange: function (e) {
        var v = Math.round(+e.target.value);
        if (!isFinite(v) || v < 1) v = 10;
        if (v > 1440) v = 1440;
        e.target.value = String(v);
        state.settings.lessonMinutes = v;
        if (minSel) minSel.value = presetMins.indexOf(v) >= 0 ? String(v) : 'custom';
        save(); scheduleNotifications();
      }
    });
    lsnCard.appendChild(h('label', { class: 'setlabel' }, 'Своё время, минут (1–1440)'));
    lsnCard.appendChild(customInp);
    lsnCard.appendChild(h('p', { class: 'muted' }, state.myCls
      ? 'Напоминания считаются по урокам класса ' + state.myCls + ' на неделю вперёд. Скрытые уроки не учитываются.'
      : 'Сначала выберите свой класс в расписании (кнопка «Сделать … моим классом»).'));
    root.appendChild(lsnCard);

    // Скрытие уроков (по предмету, во всех днях)
    root.appendChild(h('h3', null, 'Скрыть уроки'));
    var mySubs = state.myCls ? subjectsFor(state.myCls).filter(function (s) { return state.lessons.some(function (l) { return l.subject === s && l.cls === state.myCls; }); }) : [];
    var skCard = h('div', { class: 'card' });
    skCard.appendChild(h('p', { class: 'muted' }, mySubs.length
      ? 'Отметьте уроки, которые нужно скрыть. Выбранный урок скроется из расписания, напоминаний и виджета во всех днях.'
      : 'Сначала выберите свой класс в расписании (кнопка «Сделать … моим классом»). Тогда здесь появится список уроков.'));
    mySubs.forEach(function (s) {
      var id = 'sk_' + uid();
      skCard.appendChild(h('div', { class: 'row tg-row' },
        h('div', { class: 'main' }, h('label', { for: id, class: 'tg-label' }, h('b', null, s))),
        h('input', {
          id: id, type: 'checkbox', class: 'tg', checked: isSubjectHidden(s) ? 'checked' : false,
          onchange: function (e) {
            var hs = state.settings.hiddenSubjects.filter(function (x) { return x !== s; });
            if (e.target.checked) hs.push(s);
            state.settings.hiddenSubjects = hs;
            save(); scheduleNotifications(); render();
          }
        })));
    });
    root.appendChild(skCard);

    // Кабинеты по предметам
    root.appendChild(h('h3', null, 'Кабинеты'));
    var roomCard = h('div', { class: 'card' });
    var allSubs = {};
    state.lessons.forEach(function (l) { if (state.myCls && l.cls !== state.myCls) return; if (l.subject) allSubs[l.subject] = 1; });
    Object.keys(state.rooms).forEach(function (s) { if (state.rooms[s]) allSubs[s] = 1; });
    var roomSubs = Object.keys(allSubs).sort(function (a, b) { return a.localeCompare(b, 'ru'); });
    roomCard.appendChild(h('p', { class: 'muted' }, roomSubs.length
      ? 'Укажите кабинет для каждого урока. Он заменит кабинет из расписания в дневнике, напоминаниях и виджете.'
      : 'Список уроков появится после загрузки расписания.'));
    roomSubs.forEach(function (s) {
      var inp = h('input', {
        type: 'text', value: state.rooms[s] || '', placeholder: 'кабинет', class: 'roominp',
        'aria-label': 'Кабинет для урока ' + s,
        onchange: function (e) {
          var v = e.target.value.trim();
          if (v) state.rooms[s] = v; else delete state.rooms[s];
          save(); scheduleNotifications();
        }
      });
      roomCard.appendChild(h('div', { class: 'row roomrow' },
        h('div', { class: 'roomname' }, s), inp));
    });
    root.appendChild(roomCard);

    // Время уроков
    root.appendChild(h('h3', null, 'Время уроков'));
    var bellsTa = h('textarea', { rows: '8' });
    bellsTa.value = state.bells.join('\n');
    root.appendChild(h('div', { class: 'card' },
      h('p', { class: 'muted' }, 'По одной строке на урок, например 08:30-09:15.'),
      bellsTa,
      btn('Сохранить время', '', function () {
        var lines = bellsTa.value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
        if (lines.length) { state.bells = lines; save(); alert('Сохранено'); }
      })));
  }
  function viewSettings(root) {
    if (ui.settingsSub === 'lessons') { viewLessonSettings(root); return; }
    if (ui.settingsMsg) {
      root.appendChild(h('div', { class: 'msg ' + ui.settingsMsg.cls }, ui.settingsMsg.text));
      ui.settingsMsg = null;
    }

    // Дневник
    root.appendChild(h('h2', null, 'Дневник'));
    root.appendChild(diaryChooser());

    // Подключение выбранного дневника
    root.appendChild(h('h2', null, diaryName()));
    sgoSection(root);

    // Уроки — отдельный подраздел
    root.appendChild(h('div', { class: 'card navcard' },
      h('button', {
        type: 'button', class: 'navrow',
        onclick: function () { ui.settingsSub = 'lessons'; render(); }
      },
        h('span', { class: 'navrow-main' },
          h('b', null, 'Уроки'),
          h('span', { class: 'muted' }, 'Напоминания, скрытие уроков, кабинеты, время уроков')),
        h('span', { class: 'navrow-arrow', 'aria-hidden': 'true' }, '›'))));

    // Уведомления
    root.appendChild(h('h2', null, 'Уведомления'));
    var ntf = h('div', { class: 'card' });
    ntf.appendChild(toggleRow('Пуш-уведомления', 'Напоминания о домашнем задании и расписании на завтра',
      state.settings.notifications, function (e) {
        var on = e.target.checked;
        if (on) {
          requestNotifPermission(function (ok, err) {
            if (!ok) {
              state.settings.notifications = false; save();
              ui.settingsMsg = { cls: 'err', text: err || 'Нет разрешения на уведомления' };
              render(); return;
            }
            state.settings.notifications = true; save();
            scheduleNotifications();
            ui.settingsMsg = { cls: 'ok', text: 'Уведомления включены' };
            render();
          });
        } else {
          state.settings.notifications = false; save(); scheduleNotifications();
          render();
        }
      }));
    ntf.appendChild(h('p', { class: 'muted' }, 'Включите, чтобы получать напоминания на телефон. При первом включении разрешите уведомления.'));
    root.appendChild(ntf);

    // Внешний вид
    root.appendChild(h('h2', null, 'Внешний вид'));
    var stg = state.settings;
    var modeCur = stg.themeMode || 'system';
    var wTheme = stg.widgetTheme || 'app';
    var wThemeOpts = [['app', 'Как в приложении'], ['light', 'Светлая'], ['dark', 'Тёмная'], ['system', 'Как в системе']];
    var modeOpts = [['system', 'Как в системе'], ['light', 'Светлая'], ['dark', 'Тёмная']];
    function themeSwitch(key, id) {
      if (stg[key] === id) return;
      withTransition(function () {
        stg[key] = id; save(); applyTheme(); render();
      });
    }
    function themeCard(t, key) {
      var cur = stg[key];
      return h('button', {
        type: 'button', class: 'theme-card' + (cur === t.id ? ' on' : ''),
        'aria-label': 'Тема ' + t.name,
        onclick: function () { themeSwitch(key, t.id); }
      },
        h('span', { class: 'theme-preview', style: 'background:' + t.sw.bg + ';' },
          h('span', { class: 'tp-card', style: 'background:' + t.sw.card + ';' }),
          h('span', { class: 'tp-accent', style: 'background:' + t.sw.accent + ';' })),
        h('span', { class: 'theme-name' }, t.name),
        t.hint ? h('span', { class: 'theme-kind' }, t.hint) : null);
    }
    root.appendChild(h('div', { class: 'card' },
      h('b', null, 'Режим'),
      h('div', { class: 'chips2 mode-pills' }, modeOpts.map(function (o) {
        return h('button', {
          type: 'button', class: 'pill' + (modeCur === o[0] ? ' on' : ''),
          onclick: function () {
            if ((stg.themeMode || 'system') === o[0]) return;
            withTransition(function () {
              stg.themeMode = o[0]; save(); applyTheme(); render();
            });
          }
        }, o[1]);
      })),
      h('p', { class: 'muted' }, '«Как в системе» — днём включается выбранная светлая тема, вечером тёмная.'),
      h('div', { class: 'setsep' }),
      h('b', null, 'Светлая тема'),
      h('div', { class: 'theme-grid cols3' }, LIGHT_THEMES.map(function (t) { return themeCard(t, 'lightTheme'); })),
      h('div', { class: 'setsep' }),
      h('b', null, 'Тёмная тема'),
      h('div', { class: 'theme-grid' }, DARK_THEMES.map(function (t) { return themeCard(t, 'darkTheme'); })),
      h('div', { class: 'setsep' }),
      toggleRow('Жидкое стекло', 'Лёгкий эффект: полупрозрачные карточки, блики и градиентный фон',
        !!stg.glass, function (e) {
          stg.glass = e.target.checked; save();
          withTransition(function () { applyTheme(); render(); });
        }),
      h('p', { class: 'muted' }, 'Эффект накладывается поверх любой темы и не нагружает видеочип: без SVG-фильтров и размытия каждой карточки.'),
      h('div', { class: 'setsep' }),
      h('label', { class: 'setlabel' }, 'Тема виджета на рабочем столе'),
      h('select', {
        onchange: function (e) { state.settings.widgetTheme = e.target.value; save(); syncWidget(); render(); }
      }, wThemeOpts.map(function (o) {
        return h('option', { value: o[0], selected: wTheme === o[0] }, o[1]);
      })),
      h('p', { class: 'muted' }, 'Виджет в цветах дневника. «Как в приложении» — повторяет выбранный режим и тему дневника.'),
      h('div', { class: 'setsep' }),
      toggleRow('Скрывать кружки с номерами уроков', 'Убрать значок номера урока в расписании',
        state.settings.hideCircles, function (e) {
          state.settings.hideCircles = e.target.checked; save(); render();
        }),
      h('p', { class: 'muted' }, 'Номера уроков будут видны только текстом в строке времени.')));
    root.appendChild(h('div', { class: 'card' },
      h('b', null, 'Кастомизация'),
      h('p', { class: 'muted' }, 'Скин меняет всё оформление целиком: шрифты, рамки, тени и цвета. Акцент работает поверх скина и темы.'),
      h('label', { class: 'setlabel' }, 'Стиль оформления'),
      h('div', { class: 'skin-grid' }, SKINS.map(function (s) {
        var curSkin = stg.skin || 'classic';
        return h('button', {
          type: 'button', class: 'theme-card skin-card' + (curSkin === s.id ? ' on' : ''),
          'aria-label': 'Стиль ' + s.name,
          onclick: function () {
            if ((stg.skin || 'classic') === s.id) return;
            withTransition(function () { stg.skin = s.id; save(); applyTheme(); render(); });
          }
        },
          h('span', { class: 'skin-prev', style: 'background:' + s.bg + ';' },
            h('span', { class: 'skin-prev-card', style: 'color:' + s.accent + '; border-color:' + s.accent + ';' }, 'Aa'),
            h('span', { class: 'skin-prev-dot', style: 'background:' + s.card + '; border:2px solid ' + s.accent + ';' })),
          h('span', { class: 'theme-name' }, s.name),
          h('span', { class: 'theme-kind' }, s.hint));
      })),
      h('div', { class: 'setsep' }),
      h('label', { class: 'setlabel' }, 'Акцентный цвет'),
      h('div', { class: 'accent-row' }, ACCENTS.map(function (a) {
        var curAcc = stg.accent || 'default';
        return h('button', {
          type: 'button', class: 'accent-sw' + (curAcc === a.id ? ' on' : ''),
          title: a.name, 'aria-label': 'Акцент: ' + a.name,
          style: a.color ? 'background:' + a.color + ';' : '',
          onclick: function () {
            if ((stg.accent || 'default') === a.id) return;
            withTransition(function () { stg.accent = a.id; save(); applyTheme(); render(); });
          }
        });
      })),
      h('div', { class: 'setsep' }),
      h('label', { class: 'setlabel' }, 'Скругление углов'),
      h('div', { class: 'chips2' }, [['sharp', 'Острые'], ['normal', 'Обычные'], ['round', 'Круглые']].map(function (o) {
        return h('button', {
          type: 'button', class: 'pill' + ((stg.radius || 'normal') === o[0] ? ' on' : ''),
          onclick: function () {
            if ((stg.radius || 'normal') === o[0]) return;
            withTransition(function () { stg.radius = o[0]; save(); applyTheme(); render(); });
          }
        }, o[1]);
      })),
      h('div', { class: 'setsep' }),
      toggleRow('Компактные карточки', 'Меньше отступов — больше информации на экране',
        !!stg.compact, function (e) {
          stg.compact = e.target.checked; save(); applyTheme(); render();
        }),
      toggleRow('Плавные переходы', 'Анимации смены экранов и тем',
        stg.animations !== false, function (e) {
          stg.animations = e.target.checked; save(); applyTheme(); render();
        })));
    root.appendChild(h('div', { class: 'card' },
      h('b', null, 'Виджеты на рабочем столе'),
      h('p', { class: 'muted' }, 'Удерживайте палец на свободном месте рабочего стола → «Виджеты» → «Дневник» и выберите нужный размер. Ниже — предпросмотр с вашими данными и выбранной темой виджета.'),
      (function () {
        var pick = widgetPickDay();
        var pal = widgetPalette();
        return h('div', { class: 'wprev-wrap' },
          h('div', { class: 'wprev-cap' }, '4×1 — ближайший урок'),
          widgetPreviewShort(pick, pal),
          h('div', { class: 'wprev-cap' }, '4×2 — уроки дня'),
          widgetPreviewTall(pick, pal),
          h('div', { class: 'wprev-cap' }, '2×2 — фокус (ближайший урок)'),
          widgetPreviewFocus(pick, pal),
          h('div', { class: 'wprev-cap' }, '4×1 — лента дня'),
          widgetPreviewStrip(pick, pal));
      })(),
      h('p', { class: 'muted' }, 'Виджет обновляется из приложения при синхронизации и открывает дневник по нажатию.')));

    // Поддержать разработчика и пожелания
    root.appendChild(h('h2', null, 'Поддержать разработчика'));
    var tgSupportText = 'Привет! Хочу поддержать разработчика приложения «Дневник» — пришлите, пожалуйста, ссылку на оплату.';
    var tgWishText = 'Привет! Есть пожелание для приложения «Дневник». Хочу, чтобы вы добавили или изменили: ';
    root.appendChild(h('div', { class: 'card' },
      h('p', { class: 'muted' }, 'Приложение бесплатное и делается одним человеком. Если хотите отблагодарить — напишите в Telegram @' + TG_USER + ', разработчик пришлёт ссылку на оплату.'),
      h('a', { class: 'btn', href: tgLink(tgSupportText), target: '_blank', rel: 'noopener', 'aria-label': 'Написать разработчику в Telegram' }, 'Поддержать разработчика в Telegram'),
      h('div', { class: 'setsep' }),
      h('b', null, 'Пожелания и идеи'),
      h('p', { class: 'muted' }, 'Нашли ошибку или хотите, чтобы я что-то добавил или изменил? Напишите в Telegram @' + TG_USER + ' — заготовка сообщения подставится сама.'),
      h('a', { class: 'btn ghost', href: tgLink(tgWishText), target: '_blank', rel: 'noopener', 'aria-label': 'Написать пожелание разработчику в Telegram' }, 'Написать пожелание в Telegram')));

    // Опасная зона
    root.appendChild(h('h2', null, 'Опасная зона'));
    root.appendChild(btn('Удалить все данные', 'danger', function () {
      if (confirm('Удалить расписание, оценки, ДЗ и настройки?')) {
        cancelNotifications();
        state = blank(); state.seeded = true; save(); render();
      }
    }));
  }

  // ---------- каркас ----------
  var VIEWS = {
    schedule: viewSchedule, grades: viewGrades, homework: viewHomework,
    settings: viewSettings
  };
  function go(tab) {
    if (!VIEWS[tab]) tab = 'schedule';
    if (tab !== 'settings') ui.settingsSub = null;
    ui.tab = tab; render();
  }
  var tabBtns = document.querySelectorAll('#tabs button');
  function render() {
    var root = document.getElementById('view');
    var tabs = document.getElementById('tabs');
    var keepTop = ui.tab === lastTab ? root.scrollTop : 0;
    lastTab = ui.tab;
    root.textContent = '';
    document.body.classList.toggle('hide-circles', !!state.settings.hideCircles);
    applyTheme();
    if (!state.onboarded) {
      tabs.style.display = 'none';
      document.getElementById('title').textContent = 'Вход';
      var lgFrag = document.createDocumentFragment();
      viewLogin(lgFrag);
      root.appendChild(lgFrag);
      root.scrollTop = 0;
      return;
    }
    tabs.style.display = '';
    document.getElementById('title').textContent = (ui.tab === 'settings' && ui.settingsSub === 'lessons') ? 'Уроки' : TITLES[ui.tab];
    for (var i = 0; i < tabBtns.length; i++) {
      tabBtns[i].classList.toggle('active', tabBtns[i].getAttribute('data-tab') === ui.tab);
    }
    var frag = document.createDocumentFragment();
    VIEWS[ui.tab](frag);
    root.appendChild(frag);
    root.scrollTop = keepTop;
    syncWidget();
  }
  Array.prototype.forEach.call(tabBtns, function (b) {
    b.addEventListener('click', function () {
      var t = b.getAttribute('data-tab');
      if (t === 'settings') ui.settingsSub = null;
      go(t);
    });
  });
  if (LN && LN.addListener) {
    try {
      LN.addListener('localNotificationActionPerformed', function (ev) {
        var tab = ev && ev.notification && ev.notification.extra && ev.notification.extra.tab;
        if (tab) go(tab);
      });
    } catch (e) { /* пусто */ }
  }
  render();
  scheduleNotifications();
  // следим за сменой системной темы (для темы «как в системе» и виджета)
  if (window.matchMedia) {
    try {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      var onThemeChange = function () { applyTheme(); syncWidget(); };
      if (mq.addEventListener) mq.addEventListener('change', onThemeChange);
      else if (mq.addListener) mq.addListener(onThemeChange);
    } catch (e) { /* пусто */ }
  }
  // автообновление всех данных при каждом запуске приложения и при возврате в него
  var lastRefresh = 0;
  function refreshAllData(force) {
    if (!state.sgo && !sgoRemembered()) return;
    var now = Date.now();
    if (!force && now - lastRefresh < 15000) return;
    lastRefresh = now;
    sgoSyncAll(function (err) {
      if (err) return;
      scheduleNotifications();
      var ae = document.activeElement;
      if (!ae || !/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) render();
      else syncWidget();
    });
  }
  setTimeout(function () { refreshAllData(true); }, 400);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') refreshAllData(false);
    else saveNow();
  });
  if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App) {
    try {
      window.Capacitor.Plugins.App.addListener('appStateChange', function (st) {
        if (st && st.isActive) refreshAllData(false);
      });
    } catch (e) { /* пусто */ }
  }
})();
