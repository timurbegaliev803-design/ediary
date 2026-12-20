// Клиент API «Сетевой Город. Образование» (sgo.cit73.ru) для приложения «Дневник».
// Вход и загрузка расписания идут напрямую на сервер СГО через нативный HTTP Capacitor
// (он не ограничен CORS). Логин и пароль могут сохраняться на устройстве для автовхода
// (см. app.js: state.sgoCreds).
(function (root) {
  'use strict';

  var DEFAULT_BASE = 'https://sgo.cit73.ru/webapi';
  var BASE = DEFAULT_BASE;
  var cookie = '';

  // любую запись адреса (домен, полный URL, с /webapi или без) приводим к виду https://host/webapi
  function parseBase(input) {
    var s = String(input == null ? '' : input).trim();
    if (!s) return DEFAULT_BASE;
    if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
    s = s.replace(/\/+$/, '');
    if (/\/webapi$/i.test(s)) return s;
    return s + '/webapi';
  }
  function originOf(base) {
    return String(base || DEFAULT_BASE).replace(/\/webapi\/?$/i, '') + '/';
  }

  // ---------- MD5 (hex) ----------
  function md5bin(str) {
    var k = [], i;
    for (i = 0; i < 64; i++) k[i] = (Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296)) >>> 0;
    var bytes = [], len = str.length;
    for (i = 0; i < len; i++) bytes.push(str.charCodeAt(i) & 0xff);
    var bitLen = len * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    var lo = bitLen >>> 0, hi = Math.floor(bitLen / 4294967296);
    bytes.push(lo & 0xff, (lo >>> 8) & 0xff, (lo >>> 16) & 0xff, (lo >>> 24) & 0xff,
      hi & 0xff, (hi >>> 8) & 0xff, (hi >>> 16) & 0xff, (hi >>> 24) & 0xff);

    var s = [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
      5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
      4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
      6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21];
    var h0 = 0x67452301, h1 = 0xefcdab89, h2 = 0x98badcfe, h3 = 0x10325476;
    for (var off = 0; off < bytes.length; off += 64) {
      var M = [];
      for (i = 0; i < 16; i++) {
        M[i] = (bytes[off + i * 4] | (bytes[off + i * 4 + 1] << 8) |
          (bytes[off + i * 4 + 2] << 16) | (bytes[off + i * 4 + 3] << 24)) >>> 0;
      }
      var A = h0, B = h1, C = h2, D = h3;
      for (i = 0; i < 64; i++) {
        var F, g;
        if (i < 16) { F = (B & C) | (~B & D); g = i; }
        else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
        else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
        else { F = C ^ (B | ~D); g = (7 * i) % 16; }
        var tmp = D;
        D = C;
        C = B;
        var sum = (A + F + k[i] + M[g]) >>> 0;
        var rot = ((sum << s[i]) | (sum >>> (32 - s[i]))) >>> 0;
        B = (B + rot) >>> 0;
        A = tmp;
      }
      h0 = (h0 + A) >>> 0; h1 = (h1 + B) >>> 0; h2 = (h2 + C) >>> 0; h3 = (h3 + D) >>> 0;
    }
    function w(x) {
      return (x & 0xff).toString(16).padStart(2, '0') +
        ((x >>> 8) & 0xff).toString(16).padStart(2, '0') +
        ((x >>> 16) & 0xff).toString(16).padStart(2, '0') +
        ((x >>> 24) & 0xff).toString(16).padStart(2, '0');
    }
    return w(h0) + w(h1) + w(h2) + w(h3);
  }

  // перевод строки в windows-1251 (байты как символы 0..255)
  function cp1251(str) {
    var out = '';
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 128) out += String.fromCharCode(c);
      else if (c >= 0x410 && c <= 0x42f) out += String.fromCharCode(c - 0x410 + 0xc0);
      else if (c >= 0x430 && c <= 0x44f) out += String.fromCharCode(c - 0x430 + 0xe0);
      else if (c === 0x401) out += String.fromCharCode(0xa8);
      else if (c === 0x451) out += String.fromCharCode(0xb8);
      else out += '?';
    }
    return out;
  }

  function saveCookie(headers) {
    if (!headers) return;
    var sc = null;
    Object.keys(headers).forEach(function (k) {
      if (String(k).toLowerCase() === 'set-cookie') sc = headers[k];
    });
    if (!sc) return;
    var m = String(sc).match(/NSSESSIONID=([^;]+)/);
    if (m) cookie = 'NSSESSIONID=' + m[1];
  }

  function request(method, path, opt) {
    opt = opt || {};
    var base = opt.base || BASE;
    var url = base + path;
    var headers = {
      'Accept': 'application/json, text/plain, */*',
      'Referer': originOf(base)
    };
    if (cookie) headers['Cookie'] = cookie;
    if (opt.headers) Object.keys(opt.headers).forEach(function (k) { headers[k] = opt.headers[k]; });
    if (opt.form) headers['Content-Type'] = 'application/x-www-form-urlencoded; charset=UTF-8';

    var P = root.Capacitor && root.Capacitor.Plugins && root.Capacitor.Plugins.CapacitorHttp;
    if (P && typeof P.request === 'function') {
      var callOpt = {
        method: method, url: url, headers: headers,
        connectTimeout: 15000, readTimeout: 20000
      };
      if (opt.form) callOpt.data = opt.form;
      return P.request(callOpt).then(function (res) {
        saveCookie(res.headers);
        var data = res.data;
        if (typeof data === 'string') { try { data = JSON.parse(data); } catch (e) { /* текст */ } }
        return { status: res.status, data: data };
      });
    }

    // запасной путь для браузера/отладки
    var fopt = { method: method, headers: headers, credentials: 'include' };
    if (opt.form) {
      fopt.body = Object.keys(opt.form).map(function (k) {
        return encodeURIComponent(k) + '=' + encodeURIComponent(opt.form[k]);
      }).join('&');
    }
    return fetch(url, fopt).then(function (res) {
      return res.text().then(function (t) {
        var d = t;
        try { d = JSON.parse(t); } catch (e) { /* текст */ }
        return { status: res.status, data: d };
      });
    }).catch(function () {
      throw new Error('Сетевой Город недоступен из браузера (CORS). Откройте приложение на телефоне.');
    });
  }

  function ensureLogindata(base) {
    return request('GET', '/logindata', { base: base || BASE });
  }

  function searchSchools(name, baseUrl) {
    var base = parseBase(baseUrl);
    BASE = base;
    cookie = '';
    return ensureLogindata(base).then(function () {
      return request('GET', '/schools/search?name=' + encodeURIComponent(name), { base: base });
    }).then(function (r) {
      if (r.status !== 200) throw new Error('Поиск школ недоступен (' + r.status + ')');
      return Array.isArray(r.data) ? r.data : [];
    });
  }

  function studentName(st) {
    if (st.fullName) return st.fullName;
    var parts = [st.lastName, st.firstName, st.middleName].filter(Boolean);
    if (parts.length) return parts.join(' ');
    return st.name || '';
  }

  function login(opts) {
    var base = parseBase(opts.baseUrl);
    BASE = base;
    cookie = '';
    var token = '';
    return ensureLogindata(base).then(function () {
      return request('POST', '/auth/getdata', { base: base });
    }).then(function (r) {
      if (r.status !== 200 || !r.data || !r.data.salt) {
        throw new Error('Сервер СГО не вернул данные для входа');
      }
      var meta = r.data;
      var pw = String(opts.password);
      var p1 = md5bin(cp1251(pw));
      var p2 = md5bin(String(meta.salt) + p1);
      var form = {
        loginType: 1,
        scid: opts.schoolId,
        un: opts.login,
        pw: p2.slice(0, pw.length),
        pw2: p2
      };
      Object.keys(meta).forEach(function (k) { if (k !== 'salt') form[k] = meta[k]; });
      return request('POST', '/login', { form: form, base: base });
    }).then(function (r) {
      if (r.status === 409 || r.status === 401) {
        throw new Error((r.data && r.data.message) || 'Неправильный логин или пароль');
      }
      if (r.status >= 400) throw new Error('Ошибка входа в Сетевой Город (' + r.status + ')');
      if (!r.data || !r.data.at) {
        throw new Error((r.data && r.data.message) || 'Не удалось войти в Сетевой Город');
      }
      token = r.data.at;
      return request('GET', '/student/diary/init', { headers: { 'at': token }, base: base });
    }).then(function (r) {
      if (r.status !== 200 || !r.data) throw new Error('Не удалось получить данные ученика');
      var d = r.data;
      var students = d.students || [];
      var st = students[d.currentStudentId] || students[0] || {};
      var studentId = st.studentId || st.id || d.studentId;
      if (!studentId) throw new Error('В профиле Сетевого Города не найден ученик');
      var info = {
        token: token,
        baseUrl: base,
        studentId: studentId,
        studentName: studentName(st),
        className: st.className || st.class || st.classNameShort || d.className || ''
      };
      return request('GET', '/years/current', { headers: { 'at': token }, base: base }).then(function (yr) {
        var yd = yr.data || {};
        info.yearId = yd.id || d.yearId || d.currentYearId;
        if (!info.yearId) throw new Error('Не найден текущий учебный год');
        info.assignmentTypes = {};
        return request('GET', '/grade/assignment/types?all=false', { headers: { 'at': token }, base: base })
          .then(function (tr) {
            if (tr.status === 200 && Array.isArray(tr.data)) {
              tr.data.forEach(function (t) {
                if (t && t.id != null) info.assignmentTypes[String(t.id)] = String(t.name || '');
              });
            }
            return info;
          }, function () { return info; });
      });
    });
  }

  function diary(opts) {
    var base = parseBase(opts.baseUrl);
    var q = '?studentId=' + encodeURIComponent(opts.studentId) +
      '&yearId=' + encodeURIComponent(opts.yearId) +
      '&weekStart=' + encodeURIComponent(opts.weekStart) +
      '&weekEnd=' + encodeURIComponent(opts.weekEnd);
    return request('GET', '/student/diary' + q, { headers: { 'at': opts.token }, base: base }).then(function (r) {
      if (r.status === 401) throw new Error('Сессия Сетевого Города истекла — войдите заново');
      if (r.status !== 200) throw new Error('Не удалось загрузить расписание (' + r.status + ')');
      return r.data;
    });
  }

  root.SGO = {
    searchSchools: searchSchools,
    login: login,
    diary: diary,
    parseBase: parseBase,
    defaultBase: DEFAULT_BASE,
    _md5: md5bin,
    _cp1251: cp1251
  };
})(typeof window !== 'undefined' ? window : globalThis);
