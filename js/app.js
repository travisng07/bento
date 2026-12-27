window.Bento = window.Bento || {};

(function () {
  var VIEW_TITLES = {
    dashboard: 'Tổng quan',
    editor: 'Ghi chú',
    courses: 'Môn học',
    schedule: 'Lịch học',
    tasks: 'Nhiệm vụ',
    casestudies: 'Thư viện'
  };

  function applyThemeAndAccent() {
    var store = window.Bento.store;
    var state = store.getState();
    var major = store.getActiveMajor();
    var isDark = state.theme === 'dark';
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');

    var palette = store.getAccentPalette(major && major.color, isDark);
    document.documentElement.style.setProperty('--accent', palette.text);
    document.documentElement.style.setProperty('--accent-btn', palette.btn);
    document.documentElement.style.setProperty('--accent-soft', palette.soft);
    document.documentElement.style.setProperty('--accent-border', palette.border);

    var iconWrap = document.getElementById('theme-icon-wrap');
    var themeLabel = document.getElementById('theme-label');
    if (isDark) {
      if (iconWrap) iconWrap.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>';
      if (themeLabel) themeLabel.textContent = 'Chế độ sáng';
    } else {
      if (iconWrap) iconWrap.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
      if (themeLabel) themeLabel.textContent = 'Chế độ tối';
    }
  }

  function applyPanelLayout() {
    var state = window.Bento.store.getState();
    var shell = document.getElementById('app');
    shell.classList.toggle('left-collapsed', !!state.leftCollapsed);

    var backdrop = document.getElementById('mobile-backdrop');
    if (backdrop) {
      var isMobile = window.innerWidth <= 860;
      backdrop.classList.toggle('active', isMobile && !state.leftCollapsed);
    }
  }

  function closeMajorDropdown() {
    var menu = document.getElementById('major-dropdown-menu');
    var trigger = document.getElementById('major-dropdown-trigger');
    if (menu) menu.hidden = true;
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
  }

  function renderSidebar() {
    var store = window.Bento.store;
    var state = store.getState();
    var major = store.getActiveMajor();

    // Major Dropdown Trigger (only emoji + full name, no dot+emoji clutter)
    var trigIcon = document.getElementById('major-trigger-icon');
    var trigName = document.getElementById('major-trigger-name');
    if (trigIcon) trigIcon.textContent = major.icon || '📚';
    if (trigName) trigName.textContent = major.name;

    // Major Switcher list inside dropdown
    var majorEl = document.getElementById('major-switcher');
    majorEl.innerHTML = state.majors.map(function (m) {
      var active = m.id === major.id;
      return '<button class="major-item' + (active ? ' active' : '') + '" data-select-major="' + m.id + '" type="button">' +
        '<span class="major-icon">' + store.escapeHtml(m.icon) + '</span>' +
        '<span class="major-name">' + store.escapeHtml(m.name) + '</span>' +
        (active ? '<span style="font-size:11px;">✓</span>' : '') +
      '</button>';
    }).join('');

    majorEl.querySelectorAll('[data-select-major]').forEach(function (btn) {
      btn.onclick = function () {
        closeMajorDropdown();
        store.setMajor(btn.getAttribute('data-select-major'));
      };
    });

    // Nav active state
    document.querySelectorAll('.nav-item[data-view]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-view') === state.activeView);
    });

    // Pending tasks badge
    var pendingCount = store.getTasksForMajor(major.id).filter(function (t) { return !t.done; }).length;
    var badge = document.getElementById('sidebar-task-badge');
    if (badge) {
      badge.hidden = pendingCount === 0;
      badge.textContent = String(pendingCount);
    }

    // Courses in active major
    var courses = store.getCoursesForMajor(major.id);
    var cList = document.getElementById('sidebar-course-list');
    cList.innerHTML = courses.length
      ? courses.map(function (c) {
          return '<button class="sidebar-course-item" data-sidebar-course="' + c.id + '" type="button">' +
            '<span class="sidebar-course-name">' + store.escapeHtml(c.name) + '</span>' +
            (c.code ? '<span class="sidebar-course-code">' + store.escapeHtml(c.code) + '</span>' : '') +
          '</button>';
        }).join('')
      : '<div style="font-size:12px; color:var(--text-muted); padding:4px 8px;">Chưa có môn học</div>';

    cList.querySelectorAll('[data-sidebar-course]').forEach(function (btn) {
      btn.onclick = function () {
        var cid = btn.getAttribute('data-sidebar-course');
        var note = store.getNotesForMajor(major.id).find(function (n) { return n.courseId === cid; });
        if (note) {
          store.setActiveNote(note.id);
        } else {
          var c = courses.find(function (item) { return item.id === cid; });
          store.createNote({ courseId: cid, title: c ? c.code + ' — Ghi chú bài giảng' : 'Ghi chú mới' });
        }
      };
    });

    // Topbar breadcrumbs
    var majorPill = document.getElementById('topbar-major-pill');
    var viewTitle = document.getElementById('topbar-view-title');
    if (majorPill) majorPill.textContent = major.icon + ' ' + major.name;
    if (viewTitle) viewTitle.textContent = VIEW_TITLES[state.activeView] || 'Bento';
  }

  function renderMainView(animate) {
    var state = window.Bento.store.getState();
    var container = document.getElementById('view-container');
    if (!container) return;

    if (animate) {
      container.classList.remove('view-enter');
      void container.offsetWidth;
      container.classList.add('view-enter');
    }

    var renderer = window.Bento.views[state.activeView] || window.Bento.views.dashboard;
    renderer(container);
  }

  function renderAll(reason) {
    applyThemeAndAccent();
    applyPanelLayout();
    renderSidebar();
    renderMainView(reason === 'view' || reason === 'major');
  }

  /* ========================================================================
     MODALS
     ======================================================================== */
  function openModal(html) {
    var overlay = document.getElementById('modal-overlay');
    var card = document.getElementById('modal-card');
    overlay.classList.remove('closing');
    card.innerHTML = html;
    overlay.hidden = false;
  }

  function closeModal() {
    var overlay = document.getElementById('modal-overlay');
    if (!overlay || overlay.hidden) return;
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      overlay.hidden = true;
      return;
    }
    overlay.classList.add('closing');
    setTimeout(function () {
      overlay.hidden = true;
      overlay.classList.remove('closing');
    }, 120);
  }

  function openAddMajorModal() {
    var store = window.Bento.store;
    var selectedColor = window.Bento.MAJOR_COLORS[1];
    var selectedIcon = window.Bento.MAJOR_ICONS[1];

    var colorSwatches = window.Bento.MAJOR_COLORS.map(function (c, i) {
      return '<button type="button" class="color-swatch' + (i === 1 ? ' active' : '') + '" data-color="' + c + '" style="background:' + c + ';"></button>';
    }).join('');

    var iconBtns = window.Bento.MAJOR_ICONS.map(function (ic, i) {
      return '<button type="button" class="btn btn-secondary btn-sm' + (i === 1 ? ' active' : '') + '" data-icon="' + ic + '" style="font-size:16px; padding:4px 8px;">' + ic + '</button>';
    }).join('');

    openModal(
      '<div class="modal-header"><h3 class="modal-title">Thêm ngành học mới</h3><button type="button" class="icon-btn" id="modal-close-x">✕</button></div>' +
      '<div class="form-group"><label class="form-label">Tên ngành học</label><input id="new-major-name" class="form-input" type="text" placeholder="VD: Thiết kế đồ họa, Luật kinh tế, Khoa học máy tính..." /></div>' +
      '<div class="form-group"><label class="form-label">Biểu tượng (Icon)</label><div id="major-icon-picker" style="display:flex; gap:6px; flex-wrap:wrap;">' + iconBtns + '</div></div>' +
      '<div class="form-group"><label class="form-label">Màu nhấn (Accent)</label><div id="major-color-picker" class="color-swatches">' + colorSwatches + '</div></div>' +
      '<div class="modal-footer"><button type="button" class="btn btn-secondary" id="modal-cancel">Hủy</button><button type="button" class="btn btn-primary" id="modal-save-major">Tạo ngành</button></div>'
    );

    document.getElementById('modal-close-x').onclick = closeModal;
    document.getElementById('modal-cancel').onclick = closeModal;
    document.querySelectorAll('#major-color-picker .color-swatch').forEach(function (sw) {
      sw.onclick = function () {
        document.querySelectorAll('#major-color-picker .color-swatch').forEach(function (s) { s.classList.remove('active'); });
        sw.classList.add('active');
        selectedColor = sw.getAttribute('data-color');
      };
    });
    document.querySelectorAll('#major-icon-picker [data-icon]').forEach(function (ib) {
      ib.onclick = function () {
        document.querySelectorAll('#major-icon-picker [data-icon]').forEach(function (s) { s.style.borderColor = ''; });
        ib.style.borderColor = 'var(--accent)';
        selectedIcon = ib.getAttribute('data-icon');
      };
    });
    document.getElementById('modal-save-major').onclick = function () {
      var name = document.getElementById('new-major-name').value.trim();
      if (!name) return;
      store.addMajor(name, selectedIcon, selectedColor);
      closeModal();
      store.showToast('Đã thêm ngành học "' + name + '".');
    };
    document.getElementById('new-major-name').focus();
  }

  function openCourseModal(courseId) {
    var store = window.Bento.store;
    var existing = courseId ? store.getState().courses.find(function (c) { return c.id === courseId; }) : null;
    var statuses = ['Đang học', 'Chưa học', 'Đã hoàn thành', 'Cần cải thiện'];
    var statusOpts = statuses.map(function (s) {
      var sel = existing ? (existing.status === s) : (s === 'Đang học');
      return '<option value="' + s + '"' + (sel ? ' selected' : '') + '>' + s + '</option>';
    }).join('');

    openModal(
      '<div class="modal-header"><h3 class="modal-title">' + (existing ? 'Chỉnh sửa môn học' : 'Thêm môn học mới') + '</h3><button type="button" class="icon-btn" id="modal-close-x">✕</button></div>' +
      '<div class="form-group"><label class="form-label">Mã môn (tùy chọn)</label><input id="c-code" class="form-input" type="text" placeholder="Để trống nếu không cần" value="' + store.escapeHtml(existing ? (existing.code || '') : '') + '" /></div>' +
      '<div class="form-group"><label class="form-label">Tên môn học</label><input id="c-name" class="form-input" type="text" placeholder="VD: Quan hệ Báo chí & Media Training" value="' + store.escapeHtml(existing ? existing.name : '') + '" /></div>' +
      '<div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">' +
        '<div class="form-group"><label class="form-label">Học kỳ</label><input id="c-sem" class="form-input" type="text" value="' + store.escapeHtml(existing ? existing.semester : 'HK1 2026-2027') + '" /></div>' +
        '<div class="form-group"><label class="form-label">Số tín chỉ</label><input id="c-cred" class="form-input" type="number" min="1" max="10" value="' + store.escapeHtml(existing ? existing.credits : 3) + '" /></div>' +
      '</div>' +
      '<div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">' +
        '<div class="form-group"><label class="form-label">Trạng thái</label><select id="c-status" class="form-select">' + statusOpts + '</select></div>' +
        '<div class="form-group"><label class="form-label">Điểm / Ghi chú</label><input id="c-grade" class="form-input" type="text" placeholder="VD: A / 8.8" value="' + store.escapeHtml(existing ? existing.grade : '') + '" /></div>' +
      '</div>' +
      '<div class="modal-footer"><button type="button" class="btn btn-secondary" id="modal-cancel">Hủy</button><button type="button" class="btn btn-primary" id="modal-save-course">' + (existing ? 'Lưu thay đổi' : 'Lưu môn học') + '</button></div>'
    );
    document.getElementById('modal-close-x').onclick = closeModal;
    document.getElementById('modal-cancel').onclick = closeModal;
    document.getElementById('modal-save-course').onclick = function () {
      var code = document.getElementById('c-code').value.trim();
      var name = document.getElementById('c-name').value.trim();
      if (!name) return;
      var payload = {
        code: code,
        name: name,
        semester: document.getElementById('c-sem').value.trim() || 'HK1 2026-2027',
        credits: Number(document.getElementById('c-cred').value) || 3,
        status: document.getElementById('c-status').value,
        grade: document.getElementById('c-grade').value.trim() || '—'
      };
      if (existing) {
        store.updateCourse(existing.id, payload, 'Đã lưu thay đổi môn ' + (code || name) + '.');
      } else {
        store.addCourse(payload);
        store.showToast('Đã thêm môn ' + (code ? code + ' — ' : '') + name + '.');
      }
      closeModal();
    };
  }

  function openScheduleModal(scheduleId) {
    var store = window.Bento.store;
    var major = store.getActiveMajor();
    var courses = store.getCoursesForMajor(major.id);
    var existing = scheduleId ? (store.getState().schedules || []).find(function (s) { return s.id === scheduleId; }) : null;

    var courseOpts = courses.map(function (c) {
      var sel = existing ? (existing.courseId === c.id) : false;
      return '<option value="' + c.id + '"' + (sel ? ' selected' : '') + '>' + store.escapeHtml(c.code + ' — ' + c.name) + '</option>';
    }).join('') + '<option value="__custom__"' + (existing && !existing.courseId ? ' selected' : (!courses.length ? ' selected' : '')) + '>-- Tự nhập môn / lịch khác --</option>';

    var dayOpts = [
      { n: 1, l: 'Thứ 2' }, { n: 2, l: 'Thứ 3' }, { n: 3, l: 'Thứ 4' },
      { n: 4, l: 'Thứ 5' }, { n: 5, l: 'Thứ 6' }, { n: 6, l: 'Thứ 7' }, { n: 7, l: 'Chủ nhật' }
    ].map(function (d) {
      var sel = existing ? (Number(existing.day) === d.n) : (d.n === 1);
      return '<option value="' + d.n + '"' + (sel ? ' selected' : '') + '>' + d.l + '</option>';
    }).join('');

    openModal(
      '<div class="modal-header"><h3 class="modal-title">' + (existing ? 'Chỉnh sửa lịch học' : 'Thêm lịch học mới') + '</h3><button type="button" class="icon-btn" id="modal-close-x">✕</button></div>' +
      '<div class="form-group"><label class="form-label">Chọn môn học</label><select id="sch-course" class="form-select">' + courseOpts + '</select></div>' +
      '<div id="sch-custom-wrap" style="display:none; grid-template-columns:1fr 2fr; gap:10px;">' +
        '<div class="form-group"><label class="form-label">Mã môn</label><input id="sch-custom-code" class="form-input" type="text" placeholder="VD: SK101" value="' + store.escapeHtml(existing ? (existing.customCode || '') : '') + '" /></div>' +
        '<div class="form-group"><label class="form-label">Tên buổi học</label><input id="sch-custom-name" class="form-input" type="text" placeholder="VD: Workshop kỹ năng..." value="' + store.escapeHtml(existing ? (existing.customName || '') : '') + '" /></div>' +
      '</div>' +
      '<div class="form-group"><label class="form-label">Thứ trong tuần</label><select id="sch-day" class="form-select">' + dayOpts + '</select></div>' +
      '<div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">' +
        '<div class="form-group"><label class="form-label">Giờ bắt đầu</label><input id="sch-start" class="form-input" type="time" value="' + store.escapeHtml(existing ? existing.startTime : '07:30') + '" /></div>' +
        '<div class="form-group"><label class="form-label">Giờ kết thúc</label><input id="sch-end" class="form-input" type="time" value="' + store.escapeHtml(existing ? existing.endTime : '10:00') + '" /></div>' +
      '</div>' +
      '<div class="form-group"><label class="form-label">Phòng học / Link online</label><input id="sch-room" class="form-input" type="text" placeholder="VD: P.302 hoặc Online • Google Meet" value="' + store.escapeHtml(existing ? (existing.room || '') : '') + '" /></div>' +
      '<div class="form-group"><label class="form-label">Ghi chú ngắn</label><input id="sch-note" class="form-input" type="text" placeholder="VD: Mang giáo trình / thuyết trình nhóm..." value="' + store.escapeHtml(existing ? (existing.note || '') : '') + '" /></div>' +
      '<div class="modal-footer"><button type="button" class="btn btn-secondary" id="modal-cancel">Hủy</button><button type="button" class="btn btn-primary" id="modal-save-sch">' + (existing ? 'Lưu thay đổi' : 'Thêm vào TKB') + '</button></div>'
    );

    var courseSel = document.getElementById('sch-course');
    var customWrap = document.getElementById('sch-custom-wrap');
    function syncCustomVisibility() {
      customWrap.style.display = courseSel.value === '__custom__' ? 'grid' : 'none';
    }
    syncCustomVisibility();
    courseSel.onchange = syncCustomVisibility;

    document.getElementById('modal-close-x').onclick = closeModal;
    document.getElementById('modal-cancel').onclick = closeModal;
    document.getElementById('modal-save-sch').onclick = function () {
      var isCustom = courseSel.value === '__custom__';
      var payload = {
        courseId: isCustom ? '' : courseSel.value,
        customCode: isCustom ? (document.getElementById('sch-custom-code').value.trim() || 'LỊCH') : '',
        customName: isCustom ? (document.getElementById('sch-custom-name').value.trim() || 'Buổi học') : '',
        day: Number(document.getElementById('sch-day').value) || 1,
        startTime: document.getElementById('sch-start').value || '07:30',
        endTime: document.getElementById('sch-end').value || '10:00',
        room: document.getElementById('sch-room').value.trim(),
        note: document.getElementById('sch-note').value.trim()
      };
      if (existing) {
        store.updateSchedule(existing.id, payload);
        store.showToast('Đã cập nhật lịch học.');
      } else {
        store.addSchedule(payload);
        store.showToast('Đã thêm lịch học vào Thời khóa biểu.');
      }
      closeModal();
    };
  }

  function openAddTaskModal() {
    var store = window.Bento.store;
    var courses = store.getCoursesForMajor(store.getActiveMajor().id);
    var cOpts = '<option value="">Chung (Không gắn môn)</option>' + courses.map(function (c) {
      return '<option value="' + c.id + '">' + store.escapeHtml(c.code + ' — ' + c.name) + '</option>';
    }).join('');

    openModal(
      '<div class="modal-header"><h3 class="modal-title">Thêm nhiệm vụ / Lịch thi</h3><button type="button" class="icon-btn" id="modal-close-x">✕</button></div>' +
      '<div class="form-group"><label class="form-label">Tên đầu việc</label><input id="t-title" class="form-input" type="text" placeholder="VD: Thuyết trình nhóm kế hoạch PESO..." /></div>' +
      '<div class="form-group"><label class="form-label">Môn học</label><select id="t-course" class="form-select">' + cOpts + '</select></div>' +
      '<div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">' +
        '<div class="form-group"><label class="form-label">Phân loại</label><select id="t-cat" class="form-select"><option>Kiểm tra</option><option>Thi cử</option><option>Bài tập nhóm</option><option>Tiểu luận</option></select></div>' +
        '<div class="form-group"><label class="form-label">Mức độ ưu tiên</label><select id="t-prio" class="form-select"><option>Gấp</option><option selected>Vừa</option><option>Thấp</option></select></div>' +
      '</div>' +
      '<div class="form-group"><label class="form-label">Ngày đến hạn</label><input id="t-due" class="form-input" type="date" value="' + store.todayIso() + '" /></div>' +
      '<div class="modal-footer"><button type="button" class="btn btn-secondary" id="modal-cancel">Hủy</button><button type="button" class="btn btn-primary" id="modal-save-task">Thêm nhiệm vụ</button></div>'
    );
    document.getElementById('modal-close-x').onclick = closeModal;
    document.getElementById('modal-cancel').onclick = closeModal;
    document.getElementById('modal-save-task').onclick = function () {
      var title = document.getElementById('t-title').value.trim();
      if (!title) return;
      store.addTask({
        title: title,
        courseId: document.getElementById('t-course').value,
        category: document.getElementById('t-cat').value,
        priority: document.getElementById('t-prio').value,
        dueDate: document.getElementById('t-due').value
      });
      closeModal();
      store.showToast('Đã thêm nhiệm vụ mới.');
    };
  }

  function openAddCaseStudyModal() {
    var store = window.Bento.store;
    openModal(
      '<div class="modal-header"><h3 class="modal-title">Thêm Case Study</h3><button type="button" class="icon-btn" id="modal-close-x">✕</button></div>' +
      '<div class="form-group"><label class="form-label">Tên vụ việc / Chiến dịch</label><input id="cs-title" class="form-input" type="text" placeholder="VD: Chiến dịch Spotify Wrapped..." /></div>' +
      '<div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">' +
        '<div class="form-group"><label class="form-label">Thương hiệu</label><input id="cs-brand" class="form-input" type="text" placeholder="VD: Spotify" /></div>' +
        '<div class="form-group"><label class="form-label">Ngành hàng</label><input id="cs-ind" class="form-input" type="text" placeholder="VD: Công nghệ / Giải trí" /></div>' +
      '</div>' +
      '<div class="form-group"><label class="form-label">Trạng thái</label><select id="cs-status" class="form-select"><option>Đang phân tích</option><option>Đã hoàn thành</option><option>Tham khảo</option></select></div>' +
      '<div class="form-group"><label class="form-label">Tóm tắt bối cảnh</label><textarea id="cs-sum" class="form-textarea" placeholder="Bối cảnh, hành động PR và kết quả..."></textarea></div>' +
      '<div class="form-group"><label class="form-label">Bài học rút ra (Key Takeaways)</label><textarea id="cs-take" class="form-textarea" placeholder="Điểm mấu chốt cần ghi nhớ..."></textarea></div>' +
      '<div class="modal-footer"><button type="button" class="btn btn-secondary" id="modal-cancel">Hủy</button><button type="button" class="btn btn-primary" id="modal-save-cs">Lưu Case Study</button></div>'
    );
    document.getElementById('modal-close-x').onclick = closeModal;
    document.getElementById('modal-cancel').onclick = closeModal;
    document.getElementById('modal-save-cs').onclick = function () {
      var title = document.getElementById('cs-title').value.trim();
      if (!title) return;
      store.addCaseStudy({
        title: title,
        brand: document.getElementById('cs-brand').value.trim() || 'Brand',
        industry: document.getElementById('cs-ind').value.trim() || 'Khác',
        status: document.getElementById('cs-status').value,
        summary: document.getElementById('cs-sum').value.trim(),
        takeaways: document.getElementById('cs-take').value.trim()
      });
      closeModal();
      store.showToast('Đã lưu Case Study mới.');
    };
  }

  function openCaseStudyDetail(csId) {
    var store = window.Bento.store;
    var cs = store.getState().caseStudies.find(function (c) { return c.id === csId; });
    if (!cs) return;
    openModal(
      '<div class="case-cover" style="background:' + cs.gradient + '; border-radius:12px; margin-bottom:16px;">' +
        '<span class="case-cover-brand">' + store.escapeHtml(cs.brand + ' • ' + cs.industry) + '</span>' +
        '<div class="case-cover-headline">' + store.escapeHtml(cs.title) + '</div>' +
      '</div>' +
      '<div style="margin-bottom:12px;"><span class="pill pill-accent">' + store.escapeHtml(cs.status) + '</span></div>' +
      '<div class="form-group"><div class="form-label">Tóm tắt vụ việc</div><p style="margin:4px 0 0; font-size:13.5px;">' + store.escapeHtml(cs.summary) + '</p></div>' +
      '<div class="form-group"><div class="form-label">Bài học rút ra</div><p style="margin:4px 0 0; font-size:13.5px;">' + store.escapeHtml(cs.takeaways || 'Chưa có ghi chú.') + '</p></div>' +
      '<div class="modal-footer">' +
        '<button type="button" class="btn btn-secondary" id="cs-close-btn">Đóng</button>' +
        '<button type="button" class="btn btn-primary" id="cs-to-note-btn">Phân tích trong Editor</button>' +
      '</div>'
    );
    document.getElementById('cs-close-btn').onclick = closeModal;
    document.getElementById('cs-to-note-btn').onclick = function () {
      closeModal();
      store.createNote({
        title: 'Phân tích Case Study: ' + cs.brand,
        blocks: [
          { id: store.uid('b'), type: 'h2', text: cs.title },
          { id: store.uid('b'), type: 'callout', text: cs.summary },
          { id: store.uid('b'), type: 'p', text: cs.takeaways || '' }
        ]
      });
    };
  }

  /* ========================================================================
     COMMAND PALETTE
     ======================================================================== */
  function openCmdPalette() {
    var overlay = document.getElementById('cmd-overlay');
    var input = document.getElementById('cmd-input');
    overlay.classList.remove('closing');
    overlay.hidden = false;
    input.value = '';
    window.Bento.views.renderCmdResults('');
    setTimeout(function () { input.focus(); }, 20);
  }

  function closeCmdPalette() {
    var overlay = document.getElementById('cmd-overlay');
    if (!overlay || overlay.hidden) return;
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      overlay.hidden = true;
      return;
    }
    overlay.classList.add('closing');
    setTimeout(function () {
      overlay.hidden = true;
      overlay.classList.remove('closing');
    }, 120);
  }

  /* ========================================================================
     BOOTSTRAP
     ======================================================================== */
  document.addEventListener('DOMContentLoaded', function () {
    var store = window.Bento.store;
    var state = store.getState();

    // Auto-detect OS for Command Palette shortcut hint
    var plat = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || navigator.userAgent || '';
    var isMac = /mac|iphone|ipad|ipod/i.test(plat);
    var lbl = document.getElementById('cmd-shortcut-label');
    if (lbl) lbl.textContent = isMac ? '⌘K' : 'Ctrl K';

    store.subscribe(renderAll);

    // Major Dropdown toggle
    var majorTrigger = document.getElementById('major-dropdown-trigger');
    var majorMenu = document.getElementById('major-dropdown-menu');
    if (majorTrigger && majorMenu) {
      majorTrigger.onclick = function (e) {
        e.stopPropagation();
        var nextOpen = majorMenu.hidden;
        majorMenu.hidden = !nextOpen;
        majorTrigger.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
      };
    }
    document.addEventListener('click', function (e) {
      if (!e.target.closest('#major-dropdown-wrap')) {
        closeMajorDropdown();
      }
    });

    // Navigation
    document.querySelectorAll('.nav-item[data-view]').forEach(function (btn) {
      btn.onclick = function () {
        store.setView(btn.getAttribute('data-view'));
      };
    });

    document.getElementById('logo-btn').onclick = function () { store.setView('dashboard'); };
    document.getElementById('add-major-btn').onclick = function () {
      closeMajorDropdown();
      openAddMajorModal();
    };
    document.getElementById('sidebar-new-note-btn').onclick = function () { window.Bento.app.openNewNoteModal(); };
    document.getElementById('quick-new-note-btn').onclick = function () { window.Bento.app.openNewNoteModal(); };

    // Export / Import JSON
    document.getElementById('export-json-btn').onclick = function () {
      var json = store.exportJson();
      var blob = new Blob([json], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'bento-backup-' + store.todayIso() + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      store.showToast('Đã xuất file sao lưu JSON.');
    };
    var importInput = document.getElementById('import-json-input');
    document.getElementById('import-json-btn').onclick = function () {
      importInput.value = '';
      importInput.click();
    };
    importInput.onchange = function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          store.importJson(reader.result);
          store.showToast('Đã khôi phục dữ liệu từ JSON.');
        } catch (err) {
          store.showToast('Lỗi: File JSON không hợp lệ.');
        }
      };
      reader.readAsText(file);
    };

    document.getElementById('theme-toggle-btn').onclick = function () {
      store.setTheme(store.getState().theme === 'dark' ? 'light' : 'dark');
    };

    document.getElementById('toggle-left-btn').onclick = function () {
      var s = store.getState();
      s.leftCollapsed = !s.leftCollapsed;
      store.notify('layout');
    };
    document.getElementById('close-left-mobile').onclick = function () {
      store.getState().leftCollapsed = true;
      store.notify('layout');
    };
    document.getElementById('mobile-backdrop').onclick = function () {
      store.getState().leftCollapsed = true;
      store.notify('layout');
    };

    // Command Palette
    document.getElementById('open-cmd-btn').onclick = openCmdPalette;
    document.getElementById('cmd-input').oninput = function (e) {
      window.Bento.views.renderCmdResults(e.target.value);
    };
    document.getElementById('cmd-overlay').onclick = function (e) {
      if (e.target.id === 'cmd-overlay') closeCmdPalette();
    };
    document.getElementById('modal-overlay').onclick = function (e) {
      if (e.target.id === 'modal-overlay') closeModal();
    };

    document.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        var overlay = document.getElementById('cmd-overlay');
        if (overlay.hidden) openCmdPalette();
        else closeCmdPalette();
      } else if (e.key === 'Escape') {
        closeCmdPalette();
        closeModal();
        closeMajorDropdown();
      }
    });

    window.Bento.editor.initFloatingToolbar();
    renderAll('init');

    // Auto-collapse sidebar on small screens initially
    if (window.innerWidth <= 860 && !state.leftCollapsed) {
      state.leftCollapsed = true;
      applyPanelLayout();
    }
  });

  function openNewNoteModal(defaultCourseId) {
    var store = window.Bento.store;
    var major = store.getActiveMajor();
    var courses = store.getCoursesForMajor(major.id);
    var hasCourses = courses.length > 0;

    openModal(
      '<div class="modal-header"><h3 class="modal-title">Tạo ghi chú mới</h3><button type="button" class="icon-btn" id="modal-close-x">✕</button></div>' +
      '<div class="form-group">' +
        '<label class="form-label" for="nn-title">Tiêu đề ghi chú</label>' +
        '<input id="nn-title" class="form-input" type="text" placeholder="VD: Ghi chú buổi 1..." />' +
      '</div>' +
      (hasCourses
        ? '<div class="form-group">' +
            '<label class="form-label">Gắn với môn học</label>' +
            '<div id="nn-course-dropdown"></div>' +
          '</div>'
        : '') +
      '<div id="nn-new-course-fields" style="display:' + (hasCourses ? 'none' : 'block') + '; padding:12px; border-radius:10px; background:var(--bg-main); border:1px solid var(--border); margin-bottom:12px;">' +
        '<div style="font-size:12px; font-weight:600; color:var(--accent); margin-bottom:8px;">' +
          (hasCourses ? '+ Tạo môn học mới ngay' : 'Ngành "' + store.escapeHtml(major.name) + '" chưa có môn học — tạo nhanh môn đầu tiên:') +
        '</div>' +
        '<div class="form-group">' +
          '<label class="form-label" for="nn-course-name">Tên môn học mới *</label>' +
          '<input id="nn-course-name" class="form-input" type="text" placeholder="VD: Nhập môn Quan hệ công chúng..." />' +
        '</div>' +
        '<div class="form-group" style="margin-bottom:0;">' +
          '<label class="form-label" for="nn-course-code">Mã môn (tùy chọn)</label>' +
          '<input id="nn-course-code" class="form-input" type="text" placeholder="Để trống nếu không cần" />' +
        '</div>' +
      '</div>' +
      '<div class="modal-footer">' +
        '<button type="button" class="btn btn-secondary" id="modal-cancel">Hủy</button>' +
        '<button type="button" class="btn btn-primary" id="modal-create-note">Tạo ghi chú</button>' +
      '</div>'
    );

    var selectedCourseId = defaultCourseId || (hasCourses ? courses[0].id : '__new__');
    var newCourseBox = document.getElementById('nn-new-course-fields');

    if (hasCourses && window.Bento.ui && window.Bento.ui.mountCustomDropdown) {
      var opts = [
        { value: '__new__', label: '+ Tạo môn học mới ngay', accent: true },
        { type: 'divider' },
        { value: '', label: 'Không gắn môn học' }
      ].concat(courses.map(function (c) {
        return { value: c.id, label: (c.code ? c.code + ' — ' : '') + c.name };
      }));

      window.Bento.ui.mountCustomDropdown(document.getElementById('nn-course-dropdown'), {
        options: opts,
        value: selectedCourseId,
        pill: false,
        ariaLabel: 'Gắn với môn học',
        onChange: function (val) {
          selectedCourseId = val;
          newCourseBox.style.display = val === '__new__' ? 'block' : 'none';
          if (val === '__new__') {
            setTimeout(function () {
              var cn = document.getElementById('nn-course-name');
              if (cn) cn.focus();
            }, 20);
          }
        }
      });
    }

    document.getElementById('modal-close-x').onclick = closeModal;
    document.getElementById('modal-cancel').onclick = closeModal;
    document.getElementById('modal-create-note').onclick = function () {
      var noteTitle = document.getElementById('nn-title').value.trim() || 'Ghi chú mới';
      var finalCourseId = selectedCourseId;

      if (selectedCourseId === '__new__') {
        var cNameEl = document.getElementById('nn-course-name');
        var cCodeEl = document.getElementById('nn-course-code');
        var cName = cNameEl ? cNameEl.value.trim() : '';
        if (!cName) {
          if (cNameEl) {
            cNameEl.focus();
            cNameEl.style.borderColor = 'var(--status-urgent-fg)';
          }
          store.showToast('Vui lòng nhập Tên môn học mới.');
          return;
        }
        var createdCourse = store.addCourse({
          code: cCodeEl ? cCodeEl.value.trim() : '',
          name: cName,
          semester: 'HK1 2026-2027',
          credits: 3,
          status: 'Đang học',
          grade: 'Đang cập nhật'
        });
        finalCourseId = createdCourse.id;
      }

      closeModal();
      store.createNote({
        title: noteTitle,
        courseId: finalCourseId
      });
      store.showToast('Đã tạo ghi chú "' + noteTitle + '".');
    };

    setTimeout(function () {
      var t = document.getElementById('nn-title');
      if (t) t.focus();
    }, 20);
  }

  window.Bento.app = {
    openAddMajorModal: openAddMajorModal,
    openNewNoteModal: openNewNoteModal,
    openCourseModal: openCourseModal,
    openScheduleModal: openScheduleModal,
    openAddTaskModal: openAddTaskModal,
    openAddCaseStudyModal: openAddCaseStudyModal,
    openCaseStudyDetail: openCaseStudyDetail,
    closeCmdPalette: closeCmdPalette
  };
})();
