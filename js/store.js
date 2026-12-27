window.Bento = window.Bento || {};

(function () {
  var STORAGE_KEY = 'bento_app_state_v2';
  var listeners = [];
  var state = loadState();

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.majors) && parsed.majors.length > 0) {
          if (!Array.isArray(parsed.schedules)) parsed.schedules = [];
          if (typeof parsed.showSunday !== 'boolean') parsed.showSunday = false;
          return parsed;
        }
      }
    } catch (e) {
      // Fallback to default data if storage is unavailable or corrupted
    }
    var def = window.Bento.createDefaultData();
    saveRaw(def);
    return def;
  }

  function saveRaw(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      // Ignore quota errors
    }
  }

  function notify(reason) {
    saveRaw(state);
    for (var i = 0; i < listeners.length; i++) {
      listeners[i](state, reason);
    }
  }

  function uid(prefix) {
    return (prefix || 'id') + '-' + Math.random().toString(36).slice(2, 9);
  }

  function todayIso() {
    return new Date().toISOString().slice(0, 10);
  }

  function hexToRgba(hex, alpha) {
    var clean = (hex || '#790B13').replace('#', '');
    if (clean.length === 3) {
      clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    }
    var r = parseInt(clean.slice(0, 2), 16) || 121;
    var g = parseInt(clean.slice(2, 4), 16) || 11;
    var b = parseInt(clean.slice(4, 6), 16) || 19;
    return 'rgba(' + r + ', ' + g + ', ' + b + ', ' + alpha + ')';
  }

  function getAccentPalette(hex, isDark) {
    var base = hex || '#790B13';
    if (!isDark) {
      return {
        text: base,
        btn: base,
        soft: hexToRgba(base, 0.09),
        border: hexToRgba(base, 0.24)
      };
    }
    var darkTextMap = {
      '#790B13': '#FB7185',
      '#1D4ED8': '#60A5FA',
      '#0F766E': '#2DD4BF',
      '#B45309': '#FBBF24',
      '#6D28D9': '#A78BFA',
      '#374151': '#D1D5DB'
    };
    var darkBtnMap = {
      '#790B13': '#9F1239',
      '#1D4ED8': '#1D4ED8',
      '#0F766E': '#0F766E',
      '#B45309': '#B45309',
      '#6D28D9': '#6D28D9',
      '#374151': '#374151'
    };
    var upper = base.toUpperCase();
    var textCol = darkTextMap[upper] || '#FB7185';
    var btnCol = darkBtnMap[upper] || base;
    return {
      text: textCol,
      btn: btnCol,
      soft: hexToRgba(textCol, 0.14),
      border: hexToRgba(textCol, 0.32)
    };
  }

  function getActiveMajor() {
    return state.majors.find(function (m) { return m.id === state.activeMajorId; }) || state.majors[0];
  }

  function getCoursesForMajor(majorId) {
    var id = majorId || state.activeMajorId;
    return state.courses.filter(function (c) { return c.majorId === id; });
  }

  function getNotesForMajor(majorId) {
    var id = majorId || state.activeMajorId;
    return state.notes.filter(function (n) { return n.majorId === id; });
  }

  function getTasksForMajor(majorId) {
    var id = majorId || state.activeMajorId;
    return state.tasks.filter(function (t) { return t.majorId === id; });
  }

  function getCaseStudiesForMajor(majorId) {
    var id = majorId || state.activeMajorId;
    return state.caseStudies.filter(function (cs) { return cs.majorId === id; });
  }

  function getSchedulesForMajor(majorId) {
    var id = majorId || state.activeMajorId;
    return (state.schedules || []).filter(function (s) { return s.majorId === id; });
  }

  function getTodayDayNumber() {
    var d = new Date().getDay();
    return d === 0 ? 7 : d;
  }

  function getSessionFromTime(startTime) {
    var parts = (startTime || '07:00').split(':');
    var hour = parseInt(parts[0], 10);
    if (isNaN(hour)) hour = 7;
    if (hour < 12) return 'Sáng';
    if (hour < 18) return 'Chiều';
    return 'Tối';
  }

  function getCourseProgress(majorId) {
    var list = getCoursesForMajor(majorId);
    if (!list.length) return { total: 0, done: 0, pct: 0, creditsDone: 0, creditsTotal: 0 };
    var done = 0;
    var creditsDone = 0;
    var creditsTotal = 0;
    list.forEach(function (c) {
      var cr = Number(c.credits) || 0;
      creditsTotal += cr;
      if (c.status === 'Đã hoàn thành') {
        done += 1;
        creditsDone += cr;
      }
    });
    return {
      total: list.length,
      done: done,
      pct: Math.round((done / list.length) * 100),
      creditsDone: creditsDone,
      creditsTotal: creditsTotal
    };
  }

  function getCourseStats(courseId) {
    var schedules = (state.schedules || []).filter(function (s) { return s.courseId === courseId; });
    var notes = state.notes.filter(function (n) { return n.courseId === courseId; });
    var pendingTasks = state.tasks.filter(function (t) { return t.courseId === courseId && !t.done; });
    return {
      schedules: schedules,
      notesCount: notes.length,
      pendingTasksCount: pendingTasks.length
    };
  }

  /* Single Source of Truth: tự động tìm hoặc tạo môn học từ Lịch học */
  function syncCourseFromSchedule(schPayload, majorId) {
    if (schPayload.courseId) {
      var existingById = state.courses.find(function (c) { return c.id === schPayload.courseId; });
      if (existingById) return existingById;
    }

    var rawName = (schPayload.customName || '').trim();
    var rawCode = (schPayload.customCode || '').trim();
    if (rawCode.toUpperCase() === 'LỊCH') rawCode = '';

    if (!rawName && !rawCode) return null;

    var majorCourses = getCoursesForMajor(majorId);
    var matched = majorCourses.find(function (c) {
      var codeMatch = rawCode && c.code && c.code.trim().toLowerCase() === rawCode.toLowerCase();
      var nameMatch = rawName && c.name && c.name.trim().toLowerCase() === rawName.toLowerCase();
      return codeMatch || nameMatch;
    });

    if (matched) {
      return matched;
    }

    var created = {
      id: uid('c'),
      majorId: majorId,
      code: rawCode,
      name: rawName || rawCode || 'Môn học mới',
      semester: 'HK1 2026-2027',
      credits: 3,
      status: 'Đang học',
      grade: 'Đang cập nhật'
    };
    state.courses.push(created);
    return created;
  }

  function daysUntil(dateStr) {
    if (!dateStr) return null;
    var now = new Date();
    now.setHours(0, 0, 0, 0);
    var target = new Date(dateStr + 'T00:00:00');
    return Math.round((target - now) / (1000 * 60 * 60 * 24));
  }

  function formatCountdown(dateStr) {
    var diff = daysUntil(dateStr);
    if (diff === null) return { text: 'Chưa đặt hạn', tone: 'todo' };
    if (diff < 0) return { text: 'Quá hạn ' + Math.abs(diff) + ' ngày', tone: 'urgent' };
    if (diff === 0) return { text: 'Hôm nay', tone: 'urgent' };
    if (diff <= 3) return { text: 'Còn ' + diff + ' ngày', tone: 'urgent' };
    if (diff <= 7) return { text: 'Còn ' + diff + ' ngày', tone: 'warn' };
    return { text: 'Còn ' + diff + ' ngày', tone: 'todo' };
  }

  function showToast(message) {
    var container = document.getElementById('toast-container');
    if (!container) return;
    var el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = '<span class="toast-dot"></span><span></span>';
    el.querySelector('span:last-child').textContent = message;
    container.appendChild(el);
    setTimeout(function () {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'opacity 180ms ease, transform 180ms ease';
      setTimeout(function () { el.remove(); }, 200);
    }, 2600);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  window.Bento.store = {
    getState: function () { return state; },
    subscribe: function (fn) { listeners.push(fn); },
    notify: notify,
    uid: uid,
    todayIso: todayIso,
    hexToRgba: hexToRgba,
    getAccentPalette: getAccentPalette,
    getActiveMajor: getActiveMajor,
    getCoursesForMajor: getCoursesForMajor,
    getNotesForMajor: getNotesForMajor,
    getTasksForMajor: getTasksForMajor,
    getCaseStudiesForMajor: getCaseStudiesForMajor,
    getSchedulesForMajor: getSchedulesForMajor,
    getTodayDayNumber: getTodayDayNumber,
    getSessionFromTime: getSessionFromTime,
    getCourseProgress: getCourseProgress,
    getCourseStats: getCourseStats,
    daysUntil: daysUntil,
    formatCountdown: formatCountdown,
    showToast: showToast,
    escapeHtml: escapeHtml,

    setTheme: function (theme) {
      state.theme = theme;
      notify('theme');
    },
    setView: function (view) {
      state.activeView = view;
      notify('view');
    },
    setMajor: function (majorId) {
      state.activeMajorId = majorId;
      var notes = getNotesForMajor(majorId);
      state.activeNoteId = notes.length ? notes[0].id : null;
      notify('major');
    },
    addMajor: function (name, icon, color) {
      var id = uid('major');
      state.majors.push({ id: id, name: name.trim(), icon: icon || '📚', color: color || '#790B13' });
      state.activeMajorId = id;
      state.activeNoteId = null;
      notify('major');
      return id;
    },
    setActiveNote: function (noteId) {
      state.activeNoteId = noteId;
      state.activeView = 'editor';
      notify('view');
    },
    createNote: function (opts) {
      opts = opts || {};
      var majorId = opts.majorId || state.activeMajorId;
      var courses = getCoursesForMajor(majorId);
      var note = {
        id: uid('note'),
        majorId: majorId,
        courseId: typeof opts.courseId === 'string' ? opts.courseId : (courses[0] ? courses[0].id : ''),
        title: opts.title || 'Ghi chú mới',
        createdAt: todayIso(),
        updatedAt: todayIso(),
        blocks: opts.blocks || [
          { id: uid('b'), type: 'p', text: '' }
        ]
      };
      state.notes.unshift(note);
      state.activeNoteId = note.id;
      state.activeView = 'editor';
      notify('view');
      return note;
    },
    updateNote: function (noteId, patch, silent) {
      var note = state.notes.find(function (n) { return n.id === noteId; });
      if (!note) return;
      Object.assign(note, patch);
      note.updatedAt = todayIso();
      if (silent) {
        saveRaw(state);
      } else {
        notify('note');
      }
    },
    addCourse: function (course) {
      var item = Object.assign({
        id: uid('c'),
        majorId: state.activeMajorId,
        semester: 'HK1 2026-2027',
        credits: 3,
        status: 'Đang học',
        grade: 'Đang cập nhật'
      }, course);
      state.courses.push(item);
      notify('courses');
      return item;
    },
    updateCourseStatus: function (courseId, status) {
      var c = state.courses.find(function (item) { return item.id === courseId; });
      if (!c) return;
      c.status = status;
      notify('courses');
      if (status === 'Đã hoàn thành') {
        showToast('Đã hoàn thành môn "' + c.name + '"! Tiến độ học kỳ đã cập nhật.');
      } else {
        showToast('Đã cập nhật trạng thái môn ' + (c.code || c.name) + '.');
      }
    },
    updateCourse: function (courseId, patch, toastMsg) {
      var c = state.courses.find(function (item) { return item.id === courseId; });
      if (!c) return;
      Object.assign(c, patch);
      notify('courses');
      if (toastMsg) showToast(toastMsg);
    },
    deleteCourse: function (courseId, deleteSchedules) {
      state.courses = state.courses.filter(function (c) { return c.id !== courseId; });
      // Giữ lại ghi chú/nhiệm vụ nhưng gỡ liên kết courseId để không lỗi mồ côi
      state.notes.forEach(function (n) { if (n.courseId === courseId) n.courseId = ''; });
      state.tasks.forEach(function (t) { if (t.courseId === courseId) t.courseId = ''; });
      if (deleteSchedules) {
        state.schedules = (state.schedules || []).filter(function (s) { return s.courseId !== courseId; });
      } else {
        (state.schedules || []).forEach(function (s) { if (s.courseId === courseId) s.courseId = ''; });
      }
      notify('courses');
    },
    addTask: function (task) {
      var item = Object.assign({
        id: uid('t'),
        majorId: state.activeMajorId,
        done: false
      }, task);
      state.tasks.unshift(item);
      notify('tasks');
      return item;
    },
    toggleTask: function (taskId) {
      var t = state.tasks.find(function (item) { return item.id === taskId; });
      if (!t) return;
      t.done = !t.done;
      notify('tasks');
      if (t.done) {
        showToast('Hoàn thành nhiệm vụ: ' + t.title);
      }
    },
    deleteTask: function (taskId) {
      state.tasks = state.tasks.filter(function (t) { return t.id !== taskId; });
      notify('tasks');
    },
    addCaseStudy: function (cs) {
      var gradients = [
        'linear-gradient(135deg, #790B13 0%, #B91C1C 100%)',
        'linear-gradient(135deg, #0F3D8A 0%, #1D4ED8 100%)',
        'linear-gradient(135deg, #065F46 0%, #0D9488 100%)',
        'linear-gradient(135deg, #3730A3 0%, #6D28D9 100%)'
      ];
      var item = Object.assign({
        id: uid('cs'),
        majorId: state.activeMajorId,
        gradient: gradients[state.caseStudies.length % gradients.length]
      }, cs);
      state.caseStudies.unshift(item);
      notify('casestudies');
      return item;
    },
    addSchedule: function (sch) {
      var majorId = sch.majorId || state.activeMajorId;
      var syncedCourse = syncCourseFromSchedule(sch, majorId);
      var item = Object.assign({
        id: uid('sch'),
        majorId: majorId
      }, sch);
      if (syncedCourse) {
        item.courseId = syncedCourse.id;
        item.customCode = '';
        item.customName = '';
      }
      if (!Array.isArray(state.schedules)) state.schedules = [];
      state.schedules.push(item);
      notify('schedule');
      return { schedule: item, syncedCourse: syncedCourse };
    },
    updateSchedule: function (id, patch) {
      var s = (state.schedules || []).find(function (item) { return item.id === id; });
      if (!s) return null;
      var syncedCourse = syncCourseFromSchedule(patch, s.majorId || state.activeMajorId);
      Object.assign(s, patch);
      if (syncedCourse) {
        s.courseId = syncedCourse.id;
        s.customCode = '';
        s.customName = '';
      }
      notify('schedule');
      return { schedule: s, syncedCourse: syncedCourse };
    },
    deleteSchedule: function (id) {
      state.schedules = (state.schedules || []).filter(function (item) { return item.id !== id; });
      notify('schedule');
    },
    exportJson: function () {
      return JSON.stringify(state, null, 2);
    },
    importJson: function (jsonStr) {
      var parsed = JSON.parse(jsonStr);
      if (!parsed || !Array.isArray(parsed.majors) || !parsed.majors.length) {
        throw new Error('File JSON không hợp lệ.');
      }
      state = parsed;
      notify('import');
    }
  };
})();