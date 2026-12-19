(function () {
  'use strict';

  var KEY = 'ediary_v1';
  var DEFAULT_BELLS = [
    '08:00-08:40', '08:50-09:30', '09:40-10:20', '10:35-11:15', '11:30-12:10',
    '12:25-13:05', '13:15-13:55', '14:05-14:45', '14:55-15:35', '15:45-16:25'
  ];
  var DAY_NAMES = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
  var TITLES = {
    schedule: 'Расписание', grades: 'Оценки', homework: 'Домашние задания',
    notes: 'Объявления', settings: 'Ещё'
  };
  var EXAMPLE =
    'Класс;Урок;Предмет;Кабинет;Учитель\n' +
    '7Б;1;Разговоры о важном;306;\n' +
    '7Б;2;Физика;305;\n' +
    '7Б;3;ИЗО;213;\n' +
    '7А;1;Разговоры о важном;301;\n' +
    '7А;2;ИЗО;213;\n';

  // ---------- данные ----------
  function blank() {
    return {
      myCls: '', lessons: [], bells: DEFAULT_BELLS.slice(),
      grades: [], homework: [], notes: [], library: [], seeded: false, sgo: null
    };
  }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (s && typeof s === 'object') return Object.assign(blank(), s);
    } catch (e) { /* пусто */ }
    return blank();
  }
  var state = load();
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* пусто */ }
  }
  // при первом запуске подставляем звонки и расписание школы из seed.js
  if (!state.seeded && !state.lessons.length && window.SEED) {
    state.lessons = window.SEED.lessons.slice();
    state.bells = window.SEED.bells.slice();
    state.myCls = window.SEED.myCls || '';
    state.seeded = true;
    save();
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  var ui = { tab: 'schedule', date: isoDate(0), q: '', viewCls: '', flash: null };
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
    var dated = state.lessons.filter(function (l) { return l.date === iso; });
    if (dated.length) return dated;
    var wd = weekdayOf(iso);
    return state.lessons.filter(function (l) { return !l.date && l.day === wd; });
  }
  function loadedDates() {
    var seen = {};
    state.lessons.forEach(function (l) { if (l.date) seen[l.date] = 1; });
    return Object.keys(seen).sort();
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
    var seen = {};
    state.lessons.forEach(function (l) { seen[l.cls] = 1; });
    return Object.keys(seen).sort(clsCmp);
  }
  var PE_RE = /физ[\s.\-]*ра(?![а-яё])|физкульт|физическ|физ\.?\s*культ/i;
  function isPE(l) { return PE_RE.test(l.subject); }
  // другие классы, у которых физра в то же время (тот же день, тот же номер урока)
  function peBuddies(l, list) {
    var seen = {};
    list.forEach(function (x) {
      if (isPE(x) && x.num === l.num && x.cls !== l.cls) seen[x.cls] = 1;
    });
    return Object.keys(seen).sort(clsCmp);
  }
  function bellFor(n) { return state.bells[n - 1] || ''; }
  function isNow(l) {
    var d = new Date();
    if (ui.date !== isoDate(0)) return false;
    var b = bellFor(l.num).match(/(\d{1,2}):(\d{2})\s*[-–—]\s*(\d{1,2}):(\d{2})/);
    if (!b) return false;
    var m = d.getHours() * 60 + d.getMinutes();
    return m >= (+b[1]) * 60 + (+b[2]) && m < (+b[3]) * 60 + (+b[4]);
  }
  function avg(list) {
    var s = 0, w = 0;
    list.forEach(function (g) { s += g.value * g.weight; w += g.weight; });
    return w ? s / w : null;
  }
  function fmtAvg(x) { return x == null ? '—' : x.toFixed(2).replace('.', ','); }
  function subjectsFor(cls) {
    var seen = {};
    state.lessons.forEach(function (l) { if (l.cls === cls) seen[l.subject] = 1; });
    state.grades.forEach(function (g) { seen[g.subject] = 1; });
    return Object.keys(seen).sort(function (a, b) { return a.localeCompare(b, 'ru'); });
  }
  function datalist(id, items) {
    return h('datalist', { id: id }, items.map(function (s) { return h('option', { value: s }); }));
  }

  // ---------- расписание ----------
  function lessonCard(l, showCls, dayList) {
    var parts = [showCls ? l.cls : '', l.teacher, l.room ? 'каб. ' + l.room : ''].filter(Boolean).join(' · ');
    var pe = null;
    if (!showCls && isPE(l)) {
      var b = peBuddies(l, dayList);
      pe = h('div', { class: 'sub pe' }, b.length ? 'Физра вместе с ' + b.join(', ') : 'Физра без других классов');
    }
    return h('div', { class: 'card lesson' + (isNow(l) ? ' now' : '') },
      h('div', { class: 'num' }, String(l.num)),
      h('div', { class: 'main' },
        h('div', { class: 'subj' }, l.subject),
        h('div', { class: 'sub' }, parts),
        pe),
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
        state.myCls = cur; ui.viewCls = ''; save(); render();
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
      type: 'search', placeholder: 'Поиск по школе в этот день: учитель, кабинет, предмет, класс',
      value: ui.q,
      oninput: function (e) { ui.q = e.target.value; fill(); }
    });

    function fill() {
      box.textContent = '';
      var q = ui.q.trim().toLowerCase();
      var list;
      if (q) {
        list = dayList.filter(function (l) {
          return [l.cls, l.subject, l.teacher, l.room].join(' ').toLowerCase().indexOf(q) >= 0;
        }).sort(function (a, b) { return a.num - b.num || clsCmp(a.cls, b.cls); });
        if (!list.length) box.appendChild(h('p', { class: 'muted' }, 'Ничего не найдено в этот день.'));
        list.forEach(function (l) { box.appendChild(lessonCard(l, true, dayList)); });
      } else {
        list = dayList.filter(function (l) { return l.cls === cur; })
          .sort(function (a, b) { return a.num - b.num; });
        if (!list.length) {
          box.appendChild(h('p', { class: 'muted' }, dayList.length
            ? 'У класса ' + cur + ' в этот день уроков нет.'
            : 'Расписание на этот день не загружено (вкладка «Ещё»).'));
        }
        list.forEach(function (l) { box.appendChild(lessonCard(l, false, dayList)); });
      }
    }

    root.appendChild(search);
    root.appendChild(box);
    fill();
  }

  // ---------- оценки ----------
  function viewGrades(root) {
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
          weight: +f.weight.value, date: f.date.value || isoDate(0)
        });
        save(); render();
      }
    },
      h('input', { name: 'subject', list: 'subs', placeholder: 'Предмет', required: 'required' }),
      datalist('subs', subs),
      h('div', { class: 'row' },
        h('select', { name: 'value' }, [5, 4, 3, 2].map(function (v) { return h('option', { value: v }, String(v)); })),
        h('select', { name: 'weight' }, [1, 2, 3].map(function (v) { return h('option', { value: v }, 'вес ' + v); })),
        h('input', { name: 'date', type: 'date', value: isoDate(0) })),
      h('button', { class: 'btn', type: 'submit' }, 'Добавить оценку'));

    var overall = avg(state.grades);
    root.appendChild(h('div', { class: 'card' },
      h('div', { class: 'muted' }, 'Общий средний балл'),
      h('div', { class: 'big' }, fmtAvg(overall))));
    root.appendChild(form);

    var by = {};
    state.grades.forEach(function (g) { (by[g.subject] = by[g.subject] || []).push(g); });
    Object.keys(by).sort(function (a, b) { return a.localeCompare(b, 'ru'); }).forEach(function (s) {
      var list = by[s].slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; });
      root.appendChild(h('div', { class: 'card' },
        h('div', { class: 'subjhead' }, h('b', null, s), h('span', { class: 'avg' }, fmtAvg(avg(list)))),
        h('div', { class: 'chips' }, list.map(function (g) {
          return h('button', {
            type: 'button', class: 'chip g' + g.value,
            title: fmtDate(g.date),
            onclick: function () {
              if (confirm('Удалить оценку ' + g.value + ' (' + s + ', ' + fmtDate(g.date) + ')?')) {
                state.grades = state.grades.filter(function (x) { return x.id !== g.id; });
                save(); render();
              }
            }
          }, String(g.value), g.weight > 1 ? h('small', null, '×' + g.weight) : null);
        }))));
    });
    if (!state.grades.length) root.appendChild(h('p', { class: 'muted' }, 'Оценок пока нет. Нажмите на оценку, чтобы удалить её.'));
  }

  // ---------- домашние задания ----------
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
          due: f.due.value || isoDate(1), done: false
        });
        save(); render();
      }
    },
      h('input', { name: 'subject', list: 'hsubs', placeholder: 'Предмет' }),
      datalist('hsubs', subs),
      h('textarea', { name: 'text', rows: '2', placeholder: 'Что задали', required: 'required' }),
      h('input', { name: 'due', type: 'date', value: isoDate(1) }),
      h('button', { class: 'btn', type: 'submit' }, 'Добавить задание')));

    var list = state.homework.slice().sort(function (a, b) {
      return (a.done - b.done) || (a.due < b.due ? -1 : a.due > b.due ? 1 : 0);
    });
    var today = isoDate(0);
    list.forEach(function (t) {
      var over = !t.done && t.due < today;
      root.appendChild(h('div', { class: 'card hw' + (t.done ? ' done' : '') },
        h('input', {
          type: 'checkbox', checked: t.done ? 'checked' : false,
          onchange: function (e) { t.done = e.target.checked; save(); render(); }
        }),
        h('div', { class: 'main' },
          h('div', null, h('b', null, t.subject || 'Без предмета')),
          h('div', null, t.text),
          h('div', { class: 'due' + (over ? ' over' : '') }, 'до ' + fmtDate(t.due) + (over ? ' · просрочено' : ''))),
        h('button', {
          type: 'button', class: 'x', 'aria-label': 'Удалить',
          onclick: function () {
            state.homework = state.homework.filter(function (x) { return x.id !== t.id; });
            save(); render();
          }
        }, '×')));
    });
    if (!list.length) root.appendChild(h('p', { class: 'muted' }, 'Заданий нет.'));
  }

  // ---------- объявления ----------
  function viewNotes(root) {
    root.appendChild(h('form', {
      class: 'card',
      onsubmit: function (e) {
        e.preventDefault();
        var f = e.target.elements;
        if (!f.title.value.trim()) return;
        state.notes.unshift({ id: uid(), title: f.title.value.trim(), text: f.text.value.trim(), date: isoDate(0) });
        save(); render();
      }
    },
      h('input', { name: 'title', placeholder: 'Заголовок', required: 'required' }),
      h('textarea', { name: 'text', rows: '3', placeholder: 'Текст объявления' }),
      h('button', { class: 'btn', type: 'submit' }, 'Добавить объявление')));

    state.notes.forEach(function (n) {
      root.appendChild(h('div', { class: 'card hw' },
        h('div', { class: 'main' },
          h('div', null, h('b', null, n.title)),
          n.text ? h('div', null, n.text) : null,
          h('div', { class: 'due' }, fmtDate(n.date))),
        h('button', {
          type: 'button', class: 'x', 'aria-label': 'Удалить',
          onclick: function () {
            state.notes = state.notes.filter(function (x) { return x.id !== n.id; });
            save(); render();
          }
        }, '×')));
    });
    if (!state.notes.length) root.appendChild(h('p', { class: 'muted' }, 'Объявлений нет.'));
  }

  // ---------- настройки ----------
  function readFile(f, cb) {
    var fr = new FileReader();
    fr.onload = function () {
      var t = String(fr.result);
      if (t.indexOf('\uFFFD') >= 0) {
        var fr2 = new FileReader();
        fr2.onload = function () { cb(String(fr2.result)); };
        fr2.readAsText(f, 'windows-1251');
      } else cb(t);
    };
    fr.readAsText(f, 'utf-8');
  }
  function copyText(text, ta) {
    function fallback() {
      ta.focus(); ta.select();
      try { document.execCommand('copy'); } catch (e) { /* пусто */ }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(fallback);
    } else fallback();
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
  function sgoSync(cb) {
    var s = state.sgo;
    if (!s || !s.token) { cb(new Error('Сначала войдите в Сетевой Город')); return; }
    var monday = mondayOf(isoDate(0));
    var weeks = [monday, addDays(monday, 7)];
    Promise.all(weeks.map(function (ws) {
      return SGO.diary({
        token: s.token, studentId: s.studentId, yearId: s.yearId,
        weekStart: ws, weekEnd: addDays(ws, 6)
      });
    })).then(function (list) {
      var dates = {}, lessons = [], bells = {};
      var cls = s.className || state.myCls || 'Класс';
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
      if (!lessons.length) { cb(new Error('В Сетевом Городе на эти недели уроков нет')); return; }
      state.lessons = state.lessons.filter(function (x) { return !dates[x.date]; }).concat(lessons);
      Object.keys(bells).forEach(function (n) { state.bells[+n - 1] = bells[n]; });
      if (classes().indexOf(cls) >= 0) state.myCls = cls;
      else if (!state.myCls) state.myCls = cls;
      s.synced = isoDate(0);
      ui.date = isoDate(0);
      ui.viewCls = '';
      save();
      cb(null, lessons.length);
    }).catch(function (e) { cb(e); });
  }
  function sgoSection(root) {
    root.appendChild(h('h2', null, 'Сетевой Город'));
    var box = h('div', { class: 'card' });
    if (ui.sgoFlash) {
      box.appendChild(h('div', { class: 'msg ' + ui.sgoFlash.cls }, ui.sgoFlash.text));
      ui.sgoFlash = null;
    }
    var s = state.sgo;
    if (s && s.token) {
      box.appendChild(h('p', null,
        h('b', null, (s.studentName || 'Ученик') + (s.className ? ', ' + s.className : ''))));
      if (s.schoolName) box.appendChild(h('p', { class: 'muted' }, s.schoolName));
      box.appendChild(h('p', { class: 'muted' }, s.synced
        ? 'Последняя синхронизация: ' + fmtDate(s.synced)
        : 'Синхронизация ещё не выполнялась'));
      box.appendChild(btn('Синхронизировать расписание', '', function () {
        ui.sgoFlash = { cls: '', text: 'Загружаю расписание…' };
        render();
        sgoSync(function (err, n) {
          ui.sgoFlash = err
            ? { cls: 'err', text: 'Не удалось синхронизировать: ' + (err.message || err) }
            : { cls: 'ok', text: 'Расписание обновлено: уроков — ' + n + '. Время уроков тоже обновлено.' };
          render();
        });
      }));
      box.appendChild(h('div', { class: 'row' },
        btn('Войти заново', 'ghost', function () { openSgoWindow(); }),
        btn('Выйти', 'ghost', function () {
          if (!confirm('Отключить Сетевой Город? Сохранённое расписание останется.')) return;
          state.sgo = null; save(); render();
        })));
    } else {
      box.appendChild(h('p', { class: 'muted' },
        'Войдите в Сетевой Город (sgo.cit73.ru), чтобы расписание и время уроков загружались автоматически. Пароль в приложении не сохраняется.'));
      box.appendChild(btn('Войти в Сетевой Город', '', function () { openSgoWindow(); }));
    }
    root.appendChild(box);
  }
  function openSgoWindow() {
    var bg = h('div', { class: 'modal-bg' });
    var school = null;
    var search = h('input', { type: 'search', placeholder: 'Название школы, например «СШ № 35»' });
    var results = h('div', { class: 'sgo-results' });
    var schoolLabel = h('div', { class: 'muted' }, 'Школа не выбрана');
    var loginIn = h('input', { placeholder: 'Логин Сетевого Города', autocapitalize: 'none', autocomplete: 'username' });
    var passIn = h('input', { type: 'password', placeholder: 'Пароль', autocomplete: 'current-password' });
    var status = h('div', { class: 'msg' });
    var enter = h('button', { type: 'button', class: 'btn' }, 'Войти');
    function close() { if (bg.parentNode) bg.parentNode.removeChild(bg); }
    function doSearch() {
      var q = search.value.trim();
      if (q.length < 2) {
        status.className = 'msg err'; status.textContent = 'Введите хотя бы 2 буквы названия школы.';
        return;
      }
      status.className = 'msg'; status.textContent = 'Ищу школу…';
      results.textContent = '';
      SGO.searchSchools(q).then(function (list) {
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
      enter.disabled = true;
      status.className = 'msg'; status.textContent = 'Вход…';
      SGO.login({ schoolId: school.id, login: u, password: p }).then(function (info) {
        info.schoolId = school.id;
        info.schoolName = school.shortName || school.name;
        info.synced = '';
        state.sgo = info;
        save();
        close();
        ui.sgoFlash = { cls: 'ok', text: 'Вход выполнен' + (info.studentName ? ': ' + info.studentName : '') + '. Загружаю расписание…' };
        render();
        sgoSync(function (err, n) {
          ui.sgoFlash = err
            ? { cls: 'err', text: 'Вошли, но расписание не загрузилось: ' + (err.message || err) }
            : { cls: 'ok', text: 'Расписание из Сетевого Города загружено: уроков — ' + n + '.' };
          render();
        });
      }).catch(function (e) {
        enter.disabled = false;
        status.className = 'msg err';
        status.textContent = (e && e.message) || 'Не удалось войти';
      });
    });
    bg.appendChild(h('div', { class: 'modal' },
      h('h3', null, 'Вход в Сетевой Город'),
      h('p', { class: 'muted' }, 'Найдите свою школу и введите логин и пароль от Сетевого Города. Пароль не сохраняется.'),
      h('div', { class: 'row' }, search, btn('Найти', 'ghost', doSearch)),
      results,
      schoolLabel,
      loginIn,
      passIn,
      enter,
      status,
      h('button', { type: 'button', class: 'btn ghost', onclick: close }, 'Закрыть')));
    bg.addEventListener('click', function (e) { if (e.target === bg) close(); });
    document.body.appendChild(bg);
  }

  function viewSettings(root) {
    sgoSection(root);
    // импорт расписания
    var msg = h('div', { class: 'msg' });
    var ta = h('textarea', { rows: '6', placeholder: 'Вставьте сюда таблицу расписания или выберите файл…' });
    var dateIn = h('input', { type: 'date', value: ui.date || isoDate(0), 'aria-label': 'Дата расписания' });
    var mode = h('select', { 'aria-label': 'Тип расписания' },
      h('option', { value: 'date' }, 'На эту дату'),
      h('option', { value: 'weekly' }, 'Постоянное (каждую неделю)'));

    function doImport(text) {
      var r = Parser.parseSchedule(text);
      var weekly = mode.value === 'weekly';
      var date = dateIn.value;
      var skipped = r.skipped;
      var lessons = [];
      r.lessons.forEach(function (l) {
        if (weekly) {
          if (l.date) l = Object.assign({}, l, { day: weekdayOf(l.date) });
          if (!l.day) { skipped++; return; }
          lessons.push(Object.assign({}, l, { date: '' }));
        } else {
          var d = l.date || date;
          if (!d) { skipped++; return; }
          lessons.push(Object.assign({}, l, { date: d, day: weekdayOf(d) }));
        }
      });
      if (!lessons.length) {
        msg.className = 'msg err';
        msg.textContent = r.lessons.length
          ? 'Выберите дату расписания.'
          : 'Не удалось разобрать расписание. ' + r.errors.join('; ');
        return;
      }
      // заменяем только то, что загружаем: те же даты или те же дни недели
      var dates = {}, days = {};
      lessons.forEach(function (l) { if (l.date) dates[l.date] = 1; else days[l.day] = 1; });
      state.lessons = state.lessons.filter(function (x) {
        return x.date ? !dates[x.date] : !days[x.day];
      }).concat(lessons);
      var first = Object.keys(dates).sort()[0];
      if (first) ui.date = first;
      if (classes().indexOf(state.myCls) < 0) state.myCls = '';
      save();
      ui.flash = {
        cls: 'ok',
        text: 'Загружено уроков: ' + lessons.length + ', классов: ' + classes().length +
          (first ? ', дата: ' + fmtDate(first) : ', постоянное расписание') +
          (skipped ? '. Пропущено строк: ' + skipped : '') +
          (state.myCls ? '' : '. Теперь выберите свой класс выше.')
      };
      render();
    }
    if (ui.flash) {
      msg.className = 'msg ' + ui.flash.cls;
      msg.textContent = ui.flash.text;
      ui.flash = null;
    }

    var file = h('input', {
      type: 'file', accept: '.csv,.txt,text/csv,text/plain',
      onchange: function (e) {
        var f = e.target.files && e.target.files[0];
        if (!f) return;
        readFile(f, function (t) { ta.value = t; doImport(t); });
      }
    });

    // мой класс
    var mySel = h('select', {
      onchange: function (e) { state.myCls = e.target.value; ui.viewCls = ''; save(); }
    }, [h('option', { value: '' }, '— не выбран —')].concat(classes().map(function (c) {
      return h('option', { value: c, selected: c === state.myCls }, c);
    })));
    root.appendChild(h('h2', null, 'Мой класс'));
    root.appendChild(h('div', { class: 'card' },
      classes().length
        ? [h('p', { class: 'muted' }, 'Это расписание открывается по умолчанию.'), mySel]
        : h('p', { class: 'muted' }, 'Появится после загрузки расписания.')));

    root.appendChild(h('h2', null, 'Расписание школы'));
    root.appendChild(h('div', { class: 'card' },
      h('p', { class: 'muted' }, 'Формат: Класс; Урок; Предмет; Кабинет; Учитель (учитель можно пропустить). Подходят файлы CSV и текст, скопированный из таблицы.'),
      file, ta,
      h('div', { class: 'row' }, dateIn, mode),
      h('div', { class: 'row' },
        btn('Загрузить', '', function () { doImport(ta.value); }),
        btn('Пример', 'ghost', function () { ta.value = EXAMPLE; })),
      msg));

    // звонки
    var bellsTa = h('textarea', { rows: '8' });
    bellsTa.value = state.bells.join('\n');
    root.appendChild(h('h2', null, 'Время уроков'));
    root.appendChild(h('div', { class: 'card' },
      h('p', { class: 'muted' }, 'По одной строке на урок, например 08:30-09:15. Поменяйте под вашу школу.'),
      bellsTa,
      btn('Сохранить время', '', function () {
        var lines = bellsTa.value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
        if (lines.length) { state.bells = lines; save(); alert('Сохранено'); }
      })));

    // сохранённые расписания
    var libName = h('input', { placeholder: 'Название, например «Зима 2026»' });
    var libCard = h('div', { class: 'card' },
      h('p', { class: 'muted' }, 'Текущее расписание хранится на телефоне само. Сохранённые копии нужны, чтобы вернуться к прежнему, если расписание поменяется.'),
      libName,
      btn('Сохранить текущее расписание', '', function () {
        if (!state.lessons.length) { alert('Сначала загрузите расписание.'); return; }
        var name = libName.value.trim() || ('Расписание от ' + fmtDate(isoDate(0)));
        state.library.unshift({
          id: uid(), name: name, date: isoDate(0),
          lessons: state.lessons.slice(), bells: state.bells.slice()
        });
        save(); render();
      }));
    state.library.forEach(function (it) {
      libCard.appendChild(h('div', { class: 'hw' },
        h('div', { class: 'main' },
          h('b', null, it.name),
          h('div', { class: 'due' }, fmtDate(it.date) + ' · уроков: ' + it.lessons.length)),
        btn('Открыть', 'ghost', function () {
          if (!confirm('Заменить текущее расписание на «' + it.name + '»?')) return;
          state.lessons = it.lessons.slice();
          state.bells = it.bells.slice();
          if (classes().indexOf(state.myCls) < 0) state.myCls = '';
          ui.viewCls = '';
          save(); render();
        }),
        h('button', {
          type: 'button', class: 'x', 'aria-label': 'Удалить',
          onclick: function () {
            if (!confirm('Удалить сохранённое расписание «' + it.name + '»?')) return;
            state.library = state.library.filter(function (x) { return x.id !== it.id; });
            save(); render();
          }
        }, '×')));
    });
    root.appendChild(h('h2', null, 'Сохранённые расписания'));
    root.appendChild(libCard);

    // резервная копия
    var out = h('textarea', { rows: '3', readonly: 'readonly' });
    out.value = JSON.stringify(state);
    var inp = h('textarea', { rows: '3', placeholder: 'Вставьте сюда копию, чтобы восстановить данные' });
    root.appendChild(h('h2', null, 'Резервная копия'));
    root.appendChild(h('div', { class: 'card' },
      h('p', { class: 'muted' }, 'Скопируйте текст ниже и сохраните в заметках или отправьте себе в мессенджер.'),
      out,
      btn('Скопировать копию', 'ghost', function () { copyText(out.value, out); }),
      inp,
      btn('Восстановить из копии', '', function () {
        try {
          var obj = JSON.parse(inp.value);
          if (!obj || typeof obj !== 'object' || !Array.isArray(obj.lessons)) throw new Error('bad');
          if (!confirm('Заменить текущие данные копией?')) return;
          state = Object.assign(blank(), obj);
          save(); render();
        } catch (e) { alert('Это не похоже на резервную копию.'); }
      })));

    root.appendChild(h('h2', null, 'Опасная зона'));
    root.appendChild(btn('Удалить все данные', 'danger', function () {
      if (confirm('Удалить расписание, оценки, ДЗ и объявления?')) {
        state = blank(); state.seeded = true; save(); render();
      }
    }));
  }

  // ---------- каркас ----------
  var VIEWS = {
    schedule: viewSchedule, grades: viewGrades, homework: viewHomework,
    notes: viewNotes, settings: viewSettings
  };
  function go(tab) { ui.tab = tab; render(); }
  function render() {
    var root = document.getElementById('view');
    var keepTop = ui.tab === lastTab ? root.scrollTop : 0;
    lastTab = ui.tab;
    root.textContent = '';
    document.getElementById('title').textContent = TITLES[ui.tab];
    Array.prototype.forEach.call(document.querySelectorAll('#tabs button'), function (b) {
      b.classList.toggle('active', b.getAttribute('data-tab') === ui.tab);
    });
    VIEWS[ui.tab](root);
    root.scrollTop = keepTop;
  }
  Array.prototype.forEach.call(document.querySelectorAll('#tabs button'), function (b) {
    b.addEventListener('click', function () { go(b.getAttribute('data-tab')); });
  });
  render();
})();
