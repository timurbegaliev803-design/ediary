(function (root) {
  'use strict';

  var DAY_MAP = {
    'пн': 1, 'пон': 1, 'понедельник': 1, '1': 1,
    'вт': 2, 'вто': 2, 'вторник': 2, '2': 2,
    'ср': 3, 'сре': 3, 'среда': 3, '3': 3,
    'чт': 4, 'чет': 4, 'четверг': 4, '4': 4,
    'пт': 5, 'пят': 5, 'пятница': 5, '5': 5,
    'сб': 6, 'суб': 6, 'суббота': 6, '6': 6
  };

  function normDay(v) {
    var s = String(v == null ? '' : v).trim().toLowerCase().replace(/\.$/, '');
    if (DAY_MAP[s]) return DAY_MAP[s];
    if (DAY_MAP[s.slice(0, 3)]) return DAY_MAP[s.slice(0, 3)];
    return 0;
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  // «09.02», «9.2.2026», «09/02/26» -> «2026-02-09» (год по умолчанию — текущий)
  function parseDate(v) {
    var m = String(v == null ? '' : v).trim().match(/^(\d{1,2})[.\/](\d{1,2})(?:[.\/](\d{2,4}))?$/);
    if (!m) return '';
    var d = +m[1], mo = +m[2], y = m[3] ? +m[3] : new Date().getFullYear();
    if (y < 100) y += 2000;
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return '';
    return y + '-' + pad(mo) + '-' + pad(d);
  }

  function detectDelim(line) {
    var counts = [
      [';', (line.match(/;/g) || []).length],
      ['\t', (line.match(/\t/g) || []).length],
      [',', (line.match(/,/g) || []).length]
    ];
    var best = counts[0];
    counts.forEach(function (c) { if (c[1] > best[1]) best = c; });
    return best[1] > 0 ? best[0] : ';';
  }

  function splitLine(line, d) {
    var out = [], cur = '', q = false;
    for (var i = 0; i < line.length; i++) {
      var c = line[i];
      if (q) {
        if (c === '"') {
          if (line[i + 1] === '"') { cur += '"'; i++; } else q = false;
        } else cur += c;
      } else if (c === '"') q = true;
      else if (c === d) { out.push(cur.trim()); cur = ''; }
      else cur += c;
    }
    out.push(cur.trim());
    return out;
  }

  function mapHeader(cells) {
    var idx = { cls: -1, day: -1, num: -1, subject: -1, room: -1, teacher: -1 };
    cells.forEach(function (c, i) {
      var s = String(c).toLowerCase();
      if (/класс/.test(s)) idx.cls = i;
      else if (/день|дн\./.test(s)) idx.day = i;
      else if (/^№|урок|номер/.test(s)) idx.num = i;
      else if (/предмет|дисциплин/.test(s)) idx.subject = i;
      else if (/каб|аудитор/.test(s)) idx.room = i;
      else if (/учител|препод/.test(s)) idx.teacher = i;
    });
    return idx;
  }

  function get(r, i) {
    return i >= 0 && i < r.length ? String(r[i]).trim() : '';
  }

  // Форматы (заголовок необязателен):
  //   Класс;Урок;Предмет;Кабинет;Учитель            — расписание на один день
  //   Класс;День;Урок;Предмет;Кабинет;Учитель       — День: Пн / понедельник / 09.02
  function parseSchedule(text) {
    var lines = String(text || '').replace(/\r/g, '').split('\n').filter(function (l) { return l.trim(); });
    var res = { lessons: [], skipped: 0, errors: [] };
    if (!lines.length) return res;
    var d = detectDelim(lines[0]);
    var rows = lines.map(function (l) { return splitLine(l, d); });
    var idx = { cls: 0, day: 1, num: 2, subject: 3, room: 4, teacher: 5 };
    var start = 0;
    var hdr = mapHeader(rows[0]);
    if (hdr.cls >= 0 && hdr.subject >= 0) {
      if (hdr.num < 0) {
        res.errors.push('В заголовке нет столбца «Урок»');
        return res;
      }
      idx = hdr;
      start = 1;
    } else if (rows[0].length <= 5 && /^\d+$/.test(rows[0][1] || '')) {
      idx = { cls: 0, day: -1, num: 1, subject: 2, room: 3, teacher: 4 };
    }
    for (var i = start; i < rows.length; i++) {
      var r = rows[i];
      var cls = get(r, idx.cls).replace(/\s+/g, '').toUpperCase();
      var dayRaw = get(r, idx.day);
      var date = idx.day >= 0 ? parseDate(dayRaw) : '';
      var day = idx.day >= 0 && !date ? normDay(dayRaw) : 0;
      var num = parseInt(get(r, idx.num), 10);
      var subject = get(r, idx.subject);
      if (!cls || !(num > 0) || !subject || (idx.day >= 0 && !day && !date)) {
        res.skipped++;
        if (res.errors.length < 5) res.errors.push('Строка ' + (i + 1) + ' не разобрана');
        continue;
      }
      res.lessons.push({
        cls: cls, day: day, date: date, num: num, subject: subject,
        room: get(r, idx.room), teacher: get(r, idx.teacher)
      });
    }
    return res;
  }

  var api = { parseSchedule: parseSchedule, normDay: normDay, parseDate: parseDate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Parser = api;
})(typeof window !== 'undefined' ? window : globalThis);
