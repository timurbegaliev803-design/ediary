// Клиенты других электронных дневников (ЭлЖур, Дневник.ру).
// Каждый адаптер приводит данные к формату Сетевого Города:
//   [{ weekDays: [ { date: 'YYYY-MM-DD', lessons: [ { number, subjectName, room,
//       startTime, endTime, assignments: [ { id, assignmentName, mark: { mark, weight } | null,
//       typeName, dueDate } ] } ] } ] }]
// чтобы app.js обрабатывал их теми же функциями синхронизации.
// Вход и загрузка идут через нативный HTTP Capacitor (без CORS), как в sgo.js.
(function (root) {
  'use strict';

  // ---------- общий HTTP ----------
  function makeRequest(method, url, opt) {
    opt = opt || {};
    var headers = { 'Accept': 'application/json, text/plain, */*' };
    if (opt.referer) headers['Referer'] = opt.referer;
    if (opt.headers) Object.keys(opt.headers).forEach(function (k) { headers[k] = opt.headers[k]; });
    var body = null;
    if (opt.form) {
      headers['Content-Type'] = 'application/x-www-form-urlencoded; charset=UTF-8';
      body = Object.keys(opt.form).map(function (k) {
        return encodeURIComponent(k) + '=' + encodeURIComponent(opt.form[k] == null ? '' : opt.form[k]);
      }).join('&');
    } else if (opt.data) body = opt.data;

    var P = root.Capacitor && root.Capacitor.Plugins && root.Capacitor.Plugins.CapacitorHttp;
    if (P && typeof P.request === 'function') {
      var callOpt = { method: method, url: url, headers: headers, connectTimeout: 15000, readTimeout: 25000 };
      if (body != null) callOpt.data = body;
      return P.request(callOpt).then(function (res) {
        var data = res.data;
        if (typeof data === 'string') { try { data = JSON.parse(data); } catch (e) { /* текст */ } }
        return { status: res.status, data: data, headers: res.headers || {}, url: res.url || url };
      });
    }
    // запасной путь для браузера/отладки (без CORS-обходов)
    var fopt = { method: method, headers: headers, credentials: 'include' };
    if (body != null) fopt.body = body;
    return fetch(url, fopt).then(function (res) {
      return res.text().then(function (t) {
        var d = t; try { d = JSON.parse(t); } catch (e) { /* текст */ }
        return { status: res.status, data: d, headers: {}, url: res.url || url };
      });
    }).catch(function () {
      throw new Error('Сервер дневника недоступен из браузера (CORS). Откройте приложение на телефоне.');
    });
  }

  // ---------- мелкие помощники ----------
  function qs(params) {
    return Object.keys(params).filter(function (k) {
      return params[k] !== undefined && params[k] !== null && params[k] !== '';
    }).map(function (k) {
      return encodeURIComponent(k) + '=' + encodeURIComponent(String(params[k]));
    }).join('&');
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function isoFromDate(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function addDaysIso(iso, n) {
    var d = new Date(iso + 'T12:00:00');
    d.setDate(d.getDate() + n);
    return isoFromDate(d);
  }
  function ymdFromIso(iso) { return String(iso || '').replace(/-/g, ''); }
  // приводим дату к YYYY-MM-DD (понимает 2025-01-13, 20250113, 13.01.2025, ISO с временем)
  function toIso(v) {
    var s = String(v == null ? '' : v).trim();
    if (!s) return '';
    var m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return m[1] + '-' + m[2] + '-' + m[3];
    m = s.match(/^(\d{4})(\d{2})(\d{2})$/);
    if (m) return m[1] + '-' + m[2] + '-' + m[3];
    m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/);
    if (m) return m[3] + '-' + pad2(+m[2]) + '-' + pad2(+m[1]);
    return '';
  }
  // вытаскиваем HH:MM из '8:30', '08:30', '08:30:00', '08.30'
  function hm(v) {
    var m = String(v == null ? '' : v).match(/(\d{1,2})[:.](\d{2})/);
    return m ? pad2(+m[1]) + ':' + m[2] : '';
  }
  function stripTags(s) {
    return String(s == null ? '' : s)
      .replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li|tr)>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
      .replace(/[ \t]+\n/g, '\n').replace(/\n{2,}/g, '\n').trim();
  }
  function pickId(x) {
    if (x == null) return '';
    if (typeof x === 'string' || typeof x === 'number') return String(x);
    return String(x.id || x.schoolId || x.school_id || x.groupId || x.eduGroupId || x.edu_group_id || x.personId || x.person_id || '');
  }
  function nameOfSubject(v) {
    if (!v) return '';
    if (typeof v === 'string') return v;
    return v.name || v.subjectName || v.title || v.shortName || '';
  }

  // =====================================================================
  //  ЭлЖур — https://api.eljur.ru/api
  // =====================================================================
  var ELJUR_API = 'https://api.eljur.ru/api';
  // Публичные ключи разработчика из открытых клиентов ЭлЖура; если один перестанет работать — берётся второй
  var ELJUR_DEVKEYS = ['9235e26e80ac2c509c48fe62db23642c', '19c4bfc2705023fe080ce94ace26aec9'];

  function eljurVendor(v) {
    var s = String(v || '').trim().toLowerCase();
    s = s.replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/\.eljur\.ru$/, '');
    return s;
  }
  function eljurCall(method, params, devkey) {
    var url = ELJUR_API + '/' + method + '?' + qs(Object.assign({ devkey: devkey, out_format: 'json' }, params));
    return makeRequest('GET', url, { referer: 'https://eljur.ru/' }).then(function (r) {
      if (r.status >= 400) throw new Error('ЭлЖур: сервер ответил ' + r.status);
      var d = r.data;
      if (typeof d === 'string' || !d || !d.response) throw new Error('ЭлЖур: неожиданный ответ сервера');
      var resp = d.response;
      if (resp.state && +resp.state !== 200) {
        var msg = resp.error || resp.message || resp.description || '';
        var err = new Error(msg ? ('ЭлЖур: ' + msg) : ('ЭлЖур: ошибка ' + resp.state));
        err.eljurState = +resp.state;
        throw err;
      }
      return resp.result;
    });
  }
  function eljurPickStudent(res) {
    var out = { id: '', name: '', cls: '' };
    if (!res || typeof res !== 'object') return out;
    function fromObj(o, key) {
      if (!o || typeof o !== 'object') return null;
      var id = o.id || o.student || o.student_id || o.person_id || key || '';
      var name = o.name || o.fio || o.full_name || o.display_name || '';
      if (!name) {
        var parts = [o.last_name || o.surname || o.family, o.first_name, o.middle_name || o.patronymic].filter(Boolean);
        if (parts.length) name = parts.join(' ');
      }
      var cls = o.cls || o.clazz || o.klass || o.class || o.class_name || o.grade || '';
      if (cls && typeof cls === 'object') cls = cls.name || cls.title || '';
      return { id: String(id || ''), name: String(name || ''), cls: String(cls || '') };
    }
    var cands = [];
    function scan(o) {
      if (!o || typeof o !== 'object' || cands.length > 8) return;
      if (o.students && typeof o.students === 'object') {
        Object.keys(o.students).forEach(function (k) {
          var r = fromObj(o.students[k], k);
          if (r) cands.push(r);
        });
      }
      ['student', 'user', 'profile'].forEach(function (k) {
        if (o[k] && typeof o[k] === 'object') { var r = fromObj(o[k]); if (r) cands.push(r); }
      });
    }
    scan(res);
    if (res.data) scan(res.data);
    for (var i = 0; i < cands.length; i++) if (cands[i].name || cands[i].id) return cands[i];
    return out;
  }
  function eljurDaysFrom(res, sid) {
    var students = res && res.students;
    var st = null;
    if (students && typeof students === 'object') {
      var keys = Object.keys(students);
      if (keys.length) st = students[sid] || students[keys[0]];
    }
    if (!st) st = res;
    var days = st && st.days;
    var out = [];
    if (Array.isArray(days)) {
      days.forEach(function (d) {
        if (!d || typeof d !== 'object') return;
        var date = toIso(d.date || d.day || '');
        var list = Array.isArray(d.lessons) ? d.lessons : (Array.isArray(d) ? d : []);
        var lessons = list.map(normEljurLesson).filter(Boolean);
        if (date && lessons.length) out.push({ date: date, lessons: lessons });
      });
    } else if (days && typeof days === 'object') {
      Object.keys(days).forEach(function (k) {
        var date = toIso(k);
        if (!date) return;
        var val = days[k];
        var list = Array.isArray(val) ? val : ((val && (val.lessons || val.items)) || []);
        var lessons = list.map(normEljurLesson).filter(function (l) { return l && l.subjectName; });
        if (lessons.length) out.push({ date: date, lessons: lessons });
      });
    }
    out.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    return out;
  }
  function normEljurLesson(l, i) {
    if (!l || typeof l !== 'object') return null;
    var num = +(l.num || l.number || l.lesson_num || l.n) || (i + 1);
    var subj = l.name || l.subject || l.subject_name || l.discipline || l.title || '';
    if (subj && typeof subj === 'object') subj = subj.name || subj.title || '';
    if (!subj) return null;
    var room = l.room || l.cabinet || l.classroom || l.auditory || '';
    if (room && typeof room === 'object') room = room.name || room.title || '';
    var start = hm(l.begin_time || l.start_time || l.start || l.bell_begin);
    var end = hm(l.end_time || l.finish_time || l.end || l.bell_end);
    var assignments = [];
    var marks = l.marks || l.assessments || l.grades || [];
    if (Array.isArray(marks)) {
      marks.forEach(function (m, mi) {
        if (!m || typeof m !== 'object') return;
        var raw = m.mark != null ? m.mark : (m.value != null ? m.value : m.mark_value);
        var val = raw == null || raw === '' ? null : +raw;
        if (val == null || isNaN(val)) return;
        var comment = m.comment || m.title || m.work || m.work_name || m.mark_comment || '';
        if (comment && typeof comment === 'object') comment = comment.name || comment.title || '';
        assignments.push({
          id: m.id != null ? m.id : ('m:' + i + ':' + mi),
          assignmentName: stripTags(comment),
          mark: { mark: val, weight: +(m.weight || 1) || 1 },
          typeName: m.type_name || m.type || 'Оценка',
          dueDate: toIso(m.due_date || m.date || '')
        });
      });
    }
    var hw = l.homework;
    if (hw && typeof hw === 'object') hw = hw.text || hw.name || hw.description || hw.value || '';
    if (!hw) hw = l.homework_text || l.hometask || l.hometask_text || '';
    if (hw) {
      assignments.push({
        id: 'hw:' + i + ':' + (l.homework_id || ''),
        assignmentName: stripTags(hw),
        mark: null,
        typeName: 'Домашнее задание',
        dueDate: toIso(l.homework_date || l.date || '')
      });
    }
    return { number: num, subjectName: String(subj), room: String(room || ''), startTime: start, endTime: end, assignments: assignments };
  }

  var ELJUR = {
    id: 'eljur',
    name: 'ЭлЖур',
    fields: [
      { name: 'vendor', label: 'Код школы (поддомен ЭлЖур)', placeholder: 'school-msu или https://school-msu.eljur.ru', required: true },
      { name: 'login', label: 'Логин', placeholder: 'Логин ЭлЖур', required: true },
      { name: 'password', label: 'Пароль', placeholder: 'Пароль', type: 'password', required: true }
    ],
    login: function (creds) {
      var vendor = eljurVendor(creds.vendor);
      if (!vendor) return Promise.reject(new Error('Укажите код школы в ЭлЖур (поддомен, например sch1234)'));
      if (!creds.login || !creds.password) return Promise.reject(new Error('Введите логин и пароль ЭлЖур'));
      var keyIdx = 0;
      function tryAuth() {
        var devkey = ELJUR_DEVKEYS[keyIdx];
        return eljurCall('auth', { vendor: vendor, login: creds.login, password: creds.password }, devkey).then(function (res) {
          var token = res && (res.token || (res.result && res.result.token));
          if (!token) throw new Error('ЭлЖур не вернул токен');
          return { token: token, devkey: devkey, expires: res.expires || '' };
        }).catch(function (e) {
          if (keyIdx + 1 < ELJUR_DEVKEYS.length && /devkey|ключ|developer|разработ/i.test(String(e.message || e))) {
            keyIdx++;
            return tryAuth();
          }
          throw e;
        });
      }
      return tryAuth().then(function (auth) {
        return eljurCall('getrules', { vendor: vendor, auth_token: auth.token }, auth.devkey).then(function (rules) {
          var st = eljurPickStudent(rules);
          return {
            diary: 'eljur', token: auth.token, devkey: auth.devkey, vendor: vendor,
            studentId: st.id || '', studentName: st.name || creds.login, className: st.cls || '',
            schoolName: 'ЭлЖур · ' + vendor, synced: '', assignmentTypes: {}
          };
        }).catch(function () {
          return {
            diary: 'eljur', token: auth.token, devkey: auth.devkey, vendor: vendor,
            studentId: '', studentName: creds.login, className: '',
            schoolName: 'ЭлЖур · ' + vendor, synced: '', assignmentTypes: {}
          };
        });
      });
    },
    diaryWeeks: function (session, weekStarts) {
      return Promise.all(weekStarts.map(function (ws) {
        var we = addDaysIso(ws, 6);
        var params = {
          vendor: session.vendor, auth_token: session.token,
          days: ymdFromIso(ws) + '-' + ymdFromIso(we)
        };
        if (session.studentId) params.student = session.studentId;
        return eljurCall('getdiary', params, session.devkey || ELJUR_DEVKEYS[0]).then(function (res) {
          return { weekDays: eljurDaysFrom(res, session.studentId) };
        });
      }));
    }
  };

  // =====================================================================
  //  Дневник.ру — https://api.dnevnik.ru/v2
  // =====================================================================
  var DN_API = 'https://api.dnevnik.ru/v2/';
  var DN_LOGIN = 'https://login.dnevnik.ru/login/';
  var DN_RETURN = 'https://login.dnevnik.ru/oauth2?response_type=token&client_id=b8006d75-70a9-4291-885c-13d8511bb2ae&scope=CommonInfo,EducationalInfo';

  function dnReq(token, method) {
    return makeRequest('GET', DN_API + method, {
      referer: 'https://dnevnik.ru/',
      headers: { 'Access-Token': token }
    }).then(function (r) {
      if (r.status === 401 || r.status === 403) throw new Error('Дневник.ру: сессия истекла или нет доступа');
      if (r.status >= 400) throw new Error('Дневник.ру: ошибка ' + r.status);
      var d = r.data;
      if (typeof d === 'string') { try { d = JSON.parse(d); } catch (e) { throw new Error('Дневник.ру вернул не JSON'); } }
      if (d && d.type === 'apiServerError') throw new Error('Дневник.ру: ошибка сервера');
      if (d && d.type === 'apiUnknownError') throw new Error('Дневник.ру: неизвестная ошибка API');
      return d;
    });
  }
  function dnExtractToken(r) {
    if (!r) return '';
    var hay = [String(r.url || '')];
    if (r.headers) {
      Object.keys(r.headers).forEach(function (k) {
        if (k.toLowerCase() === 'location') hay.push(String(r.headers[k]));
      });
    }
    if (typeof r.data === 'string') hay.push(r.data);
    else if (r.data && typeof r.data === 'object') { try { hay.push(JSON.stringify(r.data)); } catch (e) { /* пусто */ } }
    for (var i = 0; i < hay.length; i++) {
      var m = hay[i].match(/access_token=([A-Za-z0-9\-_\.]+)/);
      if (m) return m[1];
    }
    return '';
  }
  function dnArr(d) {
    if (Array.isArray(d)) return d;
    if (d && typeof d === 'object') {
      var keys = ['items', 'data', 'payload', 'value', 'marks', 'homeworks', 'schedules', 'days'];
      for (var i = 0; i < keys.length; i++) if (Array.isArray(d[keys[i]])) return d[keys[i]];
    }
    return [];
  }
  function dnScheduleLesson(l, idx) {
    if (!l || typeof l !== 'object') return null;
    var subj = nameOfSubject(l.subject) || l.subjectName || l.subject_name || '';
    if (!subj) return null;
    var room = l.room || l.cabinet || l.roomName || l.auditorium || '';
    if (room && typeof room === 'object') room = room.name || room.title || '';
    var num = +(l.number || l.num || l.lessonNumber || l.lesson_number) || (idx + 1);
    return {
      number: num, subjectName: String(subj), room: String(room || ''),
      startTime: hm(l.beginTime || l.startTime || l.begin_time || l.start_time || l.timeStart),
      endTime: hm(l.endTime || l.finishTime || l.end_time || l.timeEnd),
      assignments: []
    };
  }
  function dnScheduleDays(data) {
    var days = {};
    var arr = dnArr(data);
    arr.forEach(function (it, i) {
      if (!it || typeof it !== 'object') return;
      if (Array.isArray(it.lessons)) {
        var d = toIso(it.date || it.day || it.dayDate || '');
        if (!d) return;
        it.lessons.forEach(function (l, li) {
          var n = dnScheduleLesson(l, li);
          if (n) (days[d] = days[d] || []).push(n);
        });
        return;
      }
      var d2 = toIso(it.date || it.day || it.dayDate || '');
      if (!d2) return;
      var n2 = dnScheduleLesson(it, i);
      if (n2) (days[d2] = days[d2] || []).push(n2);
    });
    return days;
  }
  function dnAddMarks(days, data) {
    dnArr(data).forEach(function (m, i) {
      if (!m || typeof m !== 'object') return;
      var raw = m.value != null ? m.value : (m.mark != null ? m.mark : m.grade);
      var val = raw == null || raw === '' ? null : +raw;
      if (val == null || isNaN(val)) return;
      var date = toIso(m.date || m.markDate || m.personDate || m.createdAt || '');
      if (!date) return;
      var subj = nameOfSubject(m.subject) || m.subjectName || m.subject_name || nameOfSubject(m.work) || '';
      var list = days[date] || (days[date] = []);
      var lesson = null;
      for (var j = 0; j < list.length; j++) if (!subj || list[j].subjectName === subj) { lesson = list[j]; break; }
      if (!lesson) {
        lesson = { number: 0, subjectName: String(subj || 'Предмет'), room: '', startTime: '', endTime: '', assignments: [] };
        list.push(lesson);
      }
      var comment = m.comment || m.title || (m.work && (m.work.name || m.work.title)) || '';
      if (comment && typeof comment === 'object') comment = comment.name || comment.title || '';
      lesson.assignments.push({
        id: m.id != null ? m.id : ('m' + i),
        assignmentName: stripTags(comment),
        mark: { mark: val, weight: +(m.weight || 1) || 1 },
        typeName: (m.work && (m.work.typeName || m.work.type)) || m.typeName || 'Оценка',
        dueDate: date
      });
    });
  }
  function dnAddHomeworks(days, data) {
    dnArr(data).forEach(function (h, i) {
      if (!h || typeof h !== 'object') return;
      var hw = h.homework || h.homeworkEntry || h;
      var text = hw.text || hw.description || hw.content || hw.name || '';
      if (text && typeof text === 'object') text = text.text || text.name || text.value || '';
      text = stripTags(text);
      if (!text) return;
      var due = toIso(h.dateDue || h.dueDate || h.targetDate || h.date_prepared_for || '');
      var assigned = toIso(h.dateAssigned || h.date_assigned || h.date || h.lessonDate || h.createdDate || '');
      var dayDate = due || assigned;
      if (!dayDate) return;
      var subj = nameOfSubject(h.subject) || h.subjectName || h.subject_name || nameOfSubject(hw.subject) || '';
      var list = days[dayDate] || (days[dayDate] = []);
      var lesson = null;
      for (var j = 0; j < list.length; j++) if (!subj || list[j].subjectName === subj) { lesson = list[j]; break; }
      if (!lesson) {
        lesson = { number: 0, subjectName: String(subj || 'Предмет'), room: '', startTime: '', endTime: '', assignments: [] };
        list.push(lesson);
      }
      lesson.assignments.push({
        id: h.id != null ? h.id : ('hw' + i),
        assignmentName: text,
        mark: null,
        typeName: 'Домашнее задание',
        dueDate: due || assigned
      });
    });
  }
  function dnBuildWeek(schedule, marks, homeworks) {
    var days = dnScheduleDays(schedule);
    dnAddMarks(days, marks);
    dnAddHomeworks(days, homeworks);
    return Object.keys(days).sort().map(function (d) {
      days[d].sort(function (a, b) { return (a.number || 0) - (b.number || 0); });
      return { date: d, lessons: days[d] };
    });
  }

  var DNEVNIKRU = {
    id: 'dnevnik',
    name: 'Дневник.ру',
    fields: [
      { name: 'login', label: 'Логин', placeholder: 'Логин Дневник.ру', required: true },
      { name: 'password', label: 'Пароль', placeholder: 'Пароль', type: 'password', required: true }
    ],
    login: function (creds) {
      if (!creds.login || !creds.password) return Promise.reject(new Error('Введите логин и пароль Дневник.ру'));
      var loginUrl = DN_LOGIN + '?' + qs({ ReturnUrl: DN_RETURN, login: creds.login, password: creds.password });
      return makeRequest('POST', loginUrl, { referer: 'https://dnevnik.ru/' }).then(function (r) {
        var token = dnExtractToken(r);
        if (token) return token;
        return makeRequest('POST', DN_RETURN, { referer: 'https://login.dnevnik.ru/' }).then(function (r2) {
          token = dnExtractToken(r2);
          if (!token) throw new Error('Не удалось войти в Дневник.ру. Проверьте логин и пароль.');
          return token;
        });
      }).then(function (token) {
        return dnReq(token, 'users/me').then(function (me) {
          var personId = '';
          if (me && typeof me === 'object') {
            personId = me.personId || me.person_id || (me.person && (me.person.id || me.person.personId)) || me.id || '';
          }
          var name = '';
          if (me && typeof me === 'object') {
            name = me.name || me.fullName || [me.lastName || me.last_name, me.firstName || me.first_name, me.middleName || me.middle_name].filter(Boolean).join(' ') || me.login || '';
          }
          var info = {
            diary: 'dnevnik', token: token, personId: String(personId || ''), schoolId: '', groupId: '',
            studentName: name || creds.login, className: '', schoolName: 'Дневник.ру', synced: '', assignmentTypes: {}
          };
          return dnReq(token, 'users/me/schools').catch(function () { return []; }).then(function (schools) {
            var sa = dnArr(schools);
            if (sa.length) {
              info.schoolId = pickId(sa[0]);
              if (sa[0] && typeof sa[0] === 'object') {
                info.schoolName = 'Дневник.ру · ' + (sa[0].name || sa[0].shortName || sa[0].title || info.schoolId);
              }
            }
            return dnReq(token, 'users/me/edu-groups').catch(function () { return []; });
          }).then(function (groups) {
            var ga = dnArr(groups);
            if (ga.length) {
              info.groupId = pickId(ga[0]);
              if (ga[0] && typeof ga[0] === 'object') info.className = ga[0].name || ga[0].title || '';
            }
            return info;
          });
        });
      });
    },
    diaryWeeks: function (session, weekStarts) {
      if (!session.personId) return Promise.reject(new Error('Дневник.ру: не найден ID ученика'));
      return Promise.all(weekStarts.map(function (ws) {
        var we = addDaysIso(ws, 6);
        var schedP = session.groupId
          ? dnReq(session.token, 'persons/' + encodeURIComponent(session.personId) +
              '/groups/' + encodeURIComponent(session.groupId) +
              '/schedules?' + qs({ startDate: ws, endDate: we })).catch(function () { return []; })
          : Promise.resolve([]);
        var marksP = session.schoolId
          ? dnReq(session.token, 'persons/' + encodeURIComponent(session.personId) +
              '/schools/' + encodeURIComponent(session.schoolId) +
              '/marks/' + encodeURIComponent(ws + 'T00:00:00') +
              '/' + encodeURIComponent(we + 'T23:59:59')).catch(function () { return []; })
          : Promise.resolve([]);
        var hwP = session.schoolId
          ? dnReq(session.token, 'users/me/school/' + encodeURIComponent(session.schoolId) +
              '/homeworks?' + qs({ startDate: ws + 'T00:00:00', endDate: we + 'T23:59:59' })).catch(function () { return []; })
          : Promise.resolve([]);
        return Promise.all([schedP, marksP, hwP]).then(function (res) {
          return { weekDays: dnBuildWeek(res[0], res[1], res[2]) };
        });
      }));
    }
  };

  root.DIARIES = {
    eljur: ELJUR,
    dnevnik: DNEVNIKRU
  };
})(typeof window !== 'undefined' ? window : globalThis);
