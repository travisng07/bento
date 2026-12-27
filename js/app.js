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

    var trigIcon = document.getElementById('major-trigger-icon');
    var trigName = document.getElementById('major-trigger-name');
    if (trigIcon) trigIcon.textContent = major.icon || '📚';
    if (trigName) trigName.textContent = major.name;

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

    document.querySelectorAll('.nav-item[data-view]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-view') === state.activeView);
    });

    var pendingCount = store.getTasksForMajor(major.id).filter(function (t) { return !t.done; }).length;
    var badge = document.getElementById('sidebar-task-badge');
    if (badge) {
      badge.hidden = pendingCount === 0;
      badge.textContent = String(pendingCount);
    }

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
          store.createNote({ courseId: cid, title: c ? ((c.code ? c.code + ' — ' : '') + 'Ghi chú bài giảng') : 'Ghi chú mới' });
        }
      };
    });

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
        store.updateCourse(existing.id, payload, 'Đã lưu thay đổi & đồng bộ môn ' + (code || name) + '.');
      } else {
        store.addCourse(payload);
        store.showToast('Đã thêm môn ' + (code ? code + ' — ' : '') + name + '.');
      }
      closeModal();
    };
  }

  function openDeleteCourseModal(courseId) {
    var store = window.Bento.store;
    var course = store.getState().courses.find(function (c) { return c.id === courseId; });
    if (!course) return;
    var stats = store.getCourseStats(courseId);

    openModal(
      '<div class="modal-header"><h3 class="modal-title">Xóa môn học?</h3><button type="button" class="icon-btn" id="modal-close-x">✕</button></div>' +
      '<p style="font-size:13.5px; margin:0 0 12px;">Bạn sắp xóa môn <strong>' + store.escapeHtml((course.code ? course.code + ' — ' : '') + course.name) + '</strong>.</p>' +
      '<div style="font-size:12.5px; color:var(--text-secondary); padding:10px 12px; border-radius:8px; background:var(--bg-main); border:1px solid var(--border); margin-bottom:14px;">' +
        'Đang liên kết: <strong>' + stats.schedules.length + ' lịch học</strong> • <strong>' + stats.notesCount + ' ghi chú</strong> • <strong>' + stats.pendingTasksCount + ' nhiệm vụ chưa xong</strong>.<br/>' +
        '<span style="font-size:11.5px;">Ghi chú và nhiệm vụ sẽ được giữ lại (chuyển sang "Không gắn môn học").</span>' +
      '</div>' +
      '<div class="modal-footer" style="justify-content:space-between;">' +
        '<button type="button" class="btn btn-secondary" id="modal-cancel">Hủy</button>' +
        '<div style="display:flex; gap:8px;">' +
          (stats.schedules.length ? '<button type="button" class="btn btn-secondary" id="del-keep-sch">Chỉ xóa môn</button>' : '') +
          '<button type="button" class="btn btn-primary" id="del-with-sch">Xóa môn' + (stats.schedules.length ? ' & Lịch học' : '') + '</button>' +
        '</div>' +
      '</div>'
    );
    document.getElementById('modal-close-x').onclick = closeModal;
    document.getElementById('modal-cancel').onclick = closeModal;
    var keepBtn = document.getElementById('del-keep-sch');
    if (keepBtn) {
      keepBtn.onclick = function () {
        store.deleteCourse(courseId, false);
        closeModal();
        store.showToast('Đã xóa môn học (giữ lại lịch học).');
      };
    }
    document.getElementById('del-with-sch').onclick = function () {
      store.deleteCourse(courseId, true);
      closeModal();
      store.showToast('Đã xóa môn học & đồng bộ dữ liệu.');
    };
  }

  function openScheduleModal(scheduleId) {
    var store = window.Bento.store;
    var periodsMap = window.Bento.VLU_PERIODS;
    var shiftsList = window.Bento.VLU_SHIFTS;
    var major = store.getActiveMajor();
    var courses = store.getCoursesForMajor(major.id);
    var existing = scheduleId ? (store.getState().schedules || []).find(function (s) { return s.id === scheduleId; }) : null;

    var startPeriod = existing && existing.startPeriod ? Number(existing.startPeriod) : 1;
    var endPeriod = existing && existing.endPeriod ? Number(existing.endPeriod) : 3;
    var isManualTime = existing ? !!existing.manualTime : false;
    var selectedCourseId = existing ? (existing.courseId || '__custom__') : (courses.length ? courses[0].id : '__custom__');
    var selectedDay = existing ? String(existing.day) : '1';

    var shiftBtnsHtml = shiftsList.map(function (sh) {
      var isAct = !isManualTime && startPeriod === sh.start && endPeriod === sh.end;
      return '<button type="button" class="shift-pill' + (isAct ? ' active' : '') + '" data-shift-start="' + sh.start + '" data-shift-end="' + sh.end + '">' +
        sh.label + ' (' + sh.sub + ')' +
      '</button>';
    }).join('');

    openModal(
      '<div class="modal-header"><h3 class="modal-title">' + (existing ? 'Chỉnh sửa lịch học' : 'Thêm lịch học mới') + '</h3><button type="button" class="icon-btn" id="modal-close-x">✕</button></div>' +

      '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">' +
        '<span style="font-size:12px; color:var(--text-secondary);">Khung giờ chuẩn Đại học Văn Lang (Tiết 1–16)</span>' +
        '<button type="button" id="sch-portal-toggle" class="text-action-btn">+ Dán nhanh từ web trường</button>' +
      '</div>' +

      '<div id="sch-portal-box" class="portal-paste-box" hidden>' +
        '<label class="form-label" for="sch-portal-input" style="margin-bottom:4px; display:block;">Dán ô lịch học từ cổng thông tin</label>' +
        '<textarea id="sch-portal-input" class="form-textarea" style="min-height:58px; font-size:12px;" placeholder="VD: -Môn: Quản trị khủng hoảng, -Mã LHP: PR204, -Phòng: P.302, -Tiết: 7-9, -GV: Nguyễn Văn A"></textarea>' +
      '</div>' +

      '<div class="form-group"><label class="form-label">Chọn môn học</label><div id="sch-course-dd"></div></div>' +
      '<div id="sch-custom-wrap" style="display:' + (selectedCourseId === '__custom__' ? 'grid' : 'none') + '; grid-template-columns:1fr 2fr; gap:10px;">' +
        '<div class="form-group"><label class="form-label">Mã môn (tùy chọn)</label><input id="sch-custom-code" class="form-input" type="text" placeholder="VD: PR204" value="' + store.escapeHtml(existing ? (existing.customCode || '') : '') + '" /></div>' +
        '<div class="form-group"><label class="form-label">Tên môn học</label><input id="sch-custom-name" class="form-input" type="text" placeholder="VD: Quản trị khủng hoảng..." value="' + store.escapeHtml(existing ? (existing.customName || '') : '') + '" /></div>' +
      '</div>' +

      '<div class="form-group"><label class="form-label">Thứ trong tuần</label><div id="sch-day-dd"></div></div>' +

      '<div class="form-group">' +
        '<div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:6px;">' +
          '<label class="form-label" style="margin:0;">Chọn nhanh Ca học (VLU)</label>' +
          '<span id="sch-time-preview" class="pill pill-accent"></span>' +
        '</div>' +
        '<div id="sch-shifts-row" class="shift-pills-row">' + shiftBtnsHtml + '</div>' +
      '</div>' +

      '<div id="sch-periods-row" style="display:' + (isManualTime ? 'none' : 'grid') + '; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:10px;">' +
        '<div class="form-group" style="margin-bottom:0;"><label class="form-label">Tiết bắt đầu</label><div id="sch-pstart-dd"></div></div>' +
        '<div class="form-group" style="margin-bottom:0;"><label class="form-label">Tiết kết thúc</label><div id="sch-pend-dd"></div></div>' +
      '</div>' +

      '<div id="sch-manual-time-row" style="display:' + (isManualTime ? 'grid' : 'none') + '; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:10px;">' +
        '<div class="form-group" style="margin-bottom:0;"><label class="form-label">Giờ bắt đầu</label><input id="sch-start" class="form-input" type="time" value="' + store.escapeHtml(existing ? existing.startTime : '07:00') + '" /></div>' +
        '<div class="form-group" style="margin-bottom:0;"><label class="form-label">Giờ kết thúc</label><input id="sch-end" class="form-input" type="time" value="' + store.escapeHtml(existing ? existing.endTime : '09:25') + '" /></div>' +
      '</div>' +

      '<div style="margin-bottom:12px;">' +
        '<label class="tkb-toggle-label"><input id="sch-manual-toggle" type="checkbox"' + (isManualTime ? ' checked' : '') + ' /><span>Nhập giờ thủ công (trường khác)</span></label>' +
      '</div>' +

      '<div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">' +
        '<div class="form-group" style="margin-bottom:0;"><label class="form-label">Phòng học / Link online</label><input id="sch-room" class="form-input" type="text" placeholder="VD: P.302 hoặc Online" value="' + store.escapeHtml(existing ? (existing.room || '') : '') + '" /></div>' +
        '<div class="form-group" style="margin-bottom:0;"><label class="form-label">Giảng viên / Ghi chú</label><input id="sch-note" class="form-input" type="text" placeholder="VD: GV. Nguyễn Văn A" value="' + store.escapeHtml(existing ? (existing.note || '') : '') + '" /></div>' +
      '</div>' +

      '<div class="modal-footer"><button type="button" class="btn btn-secondary" id="modal-cancel">Hủy</button><button type="button" class="btn btn-primary" id="modal-save-sch">' + (existing ? 'Lưu thay đổi' : 'Thêm vào TKB') + '</button></div>'
    );

    var customWrap = document.getElementById('sch-custom-wrap');
    var periodsRow = document.getElementById('sch-periods-row');
    var manualRow = document.getElementById('sch-manual-time-row');
    var previewEl = document.getElementById('sch-time-preview');
    var startInput = document.getElementById('sch-start');
    var endInput = document.getElementById('sch-end');

    function buildPeriodOptions(minP) {
      var arr = [];
      for (var p = minP; p <= 16; p++) {
        var info = periodsMap[p];
        arr.push({ value: String(p), label: 'Tiết ' + p + ' (' + info.start + '–' + info.end + ')' });
      }
      return arr;
    }

    function syncShiftPillsAndPreview() {
      document.querySelectorAll('#sch-shifts-row .shift-pill').forEach(function (btn) {
        var s = Number(btn.getAttribute('data-shift-start'));
        var e = Number(btn.getAttribute('data-shift-end'));
        btn.classList.toggle('active', !isManualTime && startPeriod === s && endPeriod === e);
      });

      if (isManualTime) {
        previewEl.textContent = (startInput.value || '07:00') + ' – ' + (endInput.value || '09:25') + ' (Thủ công)';
      } else {
        var sInfo = periodsMap[startPeriod] || periodsMap[1];
        var eInfo = periodsMap[endPeriod] || periodsMap[3];
        var count = Math.max(1, endPeriod - startPeriod + 1);
        startInput.value = sInfo.start;
        endInput.value = eInfo.end;
        previewEl.textContent = sInfo.start + ' – ' + eInfo.end + ' • ' + count + ' tiết';
      }
    }

    var courseOpts = courses.map(function (c) {
      return { value: c.id, label: (c.code ? c.code + ' — ' : '') + c.name };
    }).concat([{ value: '__custom__', label: '+ Tự nhập môn / lịch khác', accent: true }]);

    var courseDd = window.Bento.ui.mountCustomDropdown(document.getElementById('sch-course-dd'), {
      options: courseOpts,
      value: selectedCourseId,
      ariaLabel: 'Chọn môn học',
      onChange: function (val) {
        selectedCourseId = val;
        customWrap.style.display = val === '__custom__' ? 'grid' : 'none';
      }
    });

    var dayOpts = [
      { value: '1', label: 'Thứ 2' }, { value: '2', label: 'Thứ 3' }, { value: '3', label: 'Thứ 4' },
      { value: '4', label: 'Thứ 5' }, { value: '5', label: 'Thứ 6' }, { value: '6', label: 'Thứ 7' },
      { value: '7', label: 'Chủ nhật' }
    ];
    window.Bento.ui.mountCustomDropdown(document.getElementById('sch-day-dd'), {
      options: dayOpts,
      value: selectedDay,
      ariaLabel: 'Thứ trong tuần',
      onChange: function (val) { selectedDay = val; }
    });

    var pEndDd = window.Bento.ui.mountCustomDropdown(document.getElementById('sch-pend-dd'), {
      options: buildPeriodOptions(startPeriod),
      value: String(endPeriod),
      ariaLabel: 'Tiết kết thúc',
      onChange: function (val) {
        endPeriod = Number(val);
        syncShiftPillsAndPreview();
      }
    });

    var pStartDd = window.Bento.ui.mountCustomDropdown(document.getElementById('sch-pstart-dd'), {
      options: buildPeriodOptions(1),
      value: String(startPeriod),
      ariaLabel: 'Tiết bắt đầu',
      onChange: function (val) {
        startPeriod = Number(val);
        if (endPeriod < startPeriod) endPeriod = startPeriod;
        pEndDd.setOptions(buildPeriodOptions(startPeriod), String(endPeriod));
        syncShiftPillsAndPreview();
      }
    });

    document.querySelectorAll('#sch-shifts-row .shift-pill').forEach(function (btn) {
      btn.onclick = function () {
        isManualTime = false;
        document.getElementById('sch-manual-toggle').checked = false;
        periodsRow.style.display = 'grid';
        manualRow.style.display = 'none';
        startPeriod = Number(btn.getAttribute('data-shift-start'));
        endPeriod = Number(btn.getAttribute('data-shift-end'));
        pStartDd.setValue(String(startPeriod));
        pEndDd.setOptions(buildPeriodOptions(startPeriod), String(endPeriod));
        syncShiftPillsAndPreview();
      };
    });

    document.getElementById('sch-manual-toggle').onchange = function (e) {
      isManualTime = e.target.checked;
      periodsRow.style.display = isManualTime ? 'none' : 'grid';
      manualRow.style.display = isManualTime ? 'grid' : 'none';
      syncShiftPillsAndPreview();
    };
    startInput.oninput = syncShiftPillsAndPreview;
    endInput.oninput = syncShiftPillsAndPreview;
    syncShiftPillsAndPreview();

    var portalBox = document.getElementById('sch-portal-box');
    document.getElementById('sch-portal-toggle').onclick = function () {
      portalBox.hidden = !portalBox.hidden;
      if (!portalBox.hidden) document.getElementById('sch-portal-input').focus();
    };
    document.getElementById('sch-portal-input').oninput = function (e) {
      var text = e.target.value || '';
      if (!text.trim()) return;

      var mMon = text.match(/(?:-|\b)Môn\s*:\s*([^,\n\-]+)/i);
      var mCode = text.match(/(?:-|\b)(?:Mã\s*LHP|Mã\s*MH|Mã\s*môn)\s*:\s*([^,\n\-]+)/i);
      var mRoom = text.match(/(?:-|\b)Phòng\s*:\s*([^,\n\-]+)/i);
      var mTiet = text.match(/(?:-|\b)Tiết\s*:\s*(\d{1,2})(?:\s*[-–>to]+\s*(\d{1,2}))?/i);
      var mGv = text.match(/(?:-|\b)(?:GV|Giảng\s*viên)\s*:\s*([^,\n\-]+)/i);

      if (mRoom) document.getElementById('sch-room').value = mRoom[1].trim();
      if (mGv) document.getElementById('sch-note').value = 'GV: ' + mGv[1].trim();

      if (mCode || mMon) {
        var parsedCode = mCode ? mCode[1].trim() : '';
        var parsedName = mMon ? mMon[1].trim() : '';
        var matchedCourse = courses.find(function (c) {
          return (parsedCode && c.code && c.code.toLowerCase() === parsedCode.toLowerCase()) ||
                 (parsedName && c.name.toLowerCase().indexOf(parsedName.toLowerCase()) !== -1);
        });
        if (matchedCourse) {
          selectedCourseId = matchedCourse.id;
          courseDd.setValue(matchedCourse.id);
          customWrap.style.display = 'none';
        } else {
          selectedCourseId = '__custom__';
          courseDd.setValue('__custom__');
          customWrap.style.display = 'grid';
          if (parsedCode) document.getElementById('sch-custom-code').value = parsedCode;
          if (parsedName) document.getElementById('sch-custom-name').value = parsedName;
        }
      }

      if (mTiet) {
        var p1 = Math.min(16, Math.max(1, parseInt(mTiet[1], 10)));
        var p2 = mTiet[2] ? Math.min(16, Math.max(p1, parseInt(mTiet[2], 10))) : p1;
        isManualTime = false;
        document.getElementById('sch-manual-toggle').checked = false;
        periodsRow.style.display = 'grid';
        manualRow.style.display = 'none';
        startPeriod = p1;
        endPeriod = p2;
        pStartDd.setValue(String(p1));
        pEndDd.setOptions(buildPeriodOptions(p1), String(p2));
        syncShiftPillsAndPreview();
      }
    };

    document.getElementById('modal-close-x').onclick = closeModal;
    document.getElementById('modal-cancel').onclick = closeModal;
    document.getElementById('modal-save-sch').onclick = function () {
      var isCustom = selectedCourseId === '__custom__';
      var payload = {
        courseId: isCustom ? '' : selectedCourseId,
        customCode: isCustom ? document.getElementById('sch-custom-code').value.trim() : '',
        customName: isCustom ? (document.getElementById('sch-custom-name').value.trim() || 'Buổi học') : '',
        day: Number(selectedDay) || 1,
        manualTime: isManualTime,
        startPeriod: isManualTime ? null : startPeriod,
        endPeriod: isManualTime ? null : endPeriod,
        startTime: startInput.value || '07:00',
        endTime: endInput.value || '09:25',
        room: document.getElementById('sch-room').value.trim(),
        note: document.getElementById('sch-note').value.trim()
      };
      if (existing) {
        store.updateSchedule(existing.id, payload);
        store.showToast('Đã cập nhật & đồng bộ lịch học.');
      } else {
        var res = store.addSchedule(payload);
        var msg = res && res.syncedCourse
          ? 'Đã thêm & đồng bộ môn "' + res.syncedCourse.name + '".'
          : 'Đã thêm lịch học vào TKB.';
        store.showToast(msg);
      }
      closeModal();
    };
  }

  function openAddTaskModal(defaultCourseId) {
    var store = window.Bento.store;
    var courses = store.getCoursesForMajor(store.getActiveMajor().id);
    var cOpts = '<option value="">Chung (Không gắn môn)</option>' + courses.map(function (c) {
      var sel = defaultCourseId && c.id === defaultCourseId ? ' selected' : '';
      return '<option value="' + c.id + '"' + sel + '>' + store.escapeHtml((c.code ? c.code + ' — ' : '') + c.name) + '</option>';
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

  document.addEventListener('DOMContentLoaded', function () {
    var store = window.Bento.store;
    var state = store.getState();

    var plat = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || navigator.userAgent || '';
    var isMac = /mac|iphone|ipad|ipod/i.test(plat);
    var lbl = document.getElementById('cmd-shortcut-label');
    if (lbl) lbl.textContent = isMac ? '⌘K' : 'Ctrl K';

    store.subscribe(renderAll);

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
    openDeleteCourseModal: openDeleteCourseModal,
    openScheduleModal: openScheduleModal,
    openAddTaskModal: openAddTaskModal,
    openAddCaseStudyModal: openAddCaseStudyModal,
    openCaseStudyDetail: openCaseStudyDetail,
    closeCmdPalette: closeCmdPalette
  };
})();
/* ==========================================================================
   Auto-Upgrade ALL Native <select> to Notion × Japanese Minimalist Popups
   ========================================================================== */
(function () {
  const CHEVRON_SVG = `<svg class="bento-select-chevron" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>`;

  function closeAllBentoSelects(except) {
    document.querySelectorAll('.bento-select-wrap.is-open').forEach(wrap => {
      if (wrap !== except) {
        wrap.classList.remove('is-open');
        const btn = wrap.querySelector('.bento-select-trigger');
        const menu = wrap.querySelector('.bento-select-menu');
        if (btn) btn.setAttribute('aria-expanded', 'false');
        if (menu) menu.hidden = true;
      }
    });
  }

  function enhanceSelect(selectEl) {
    if (!selectEl || selectEl.dataset.bentoEnhanced === '1') return;
    if (selectEl.multiple || selectEl.size > 1) return;

    selectEl.dataset.bentoEnhanced = '1';
    const isStatus = selectEl.classList.contains('course-status-select');
    const isPill = selectEl.classList.contains('editor-course-select');

    const wrap = document.createElement('div');
    wrap.className = 'bento-select-wrap' + (isStatus ? ' is-status-select' : '');

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'bento-select-trigger' + (isPill ? ' pill-trigger' : '') + (isStatus ? ' status-trigger' : '');
    trigger.setAttribute('aria-expanded', 'false');

    const labelSpan = document.createElement('span');
    labelSpan.className = 'bento-select-trigger-label';
    trigger.appendChild(labelSpan);
    trigger.insertAdjacentHTML('beforeend', CHEVRON_SVG);

    const menu = document.createElement('div');
    menu.className = 'bento-select-menu';
    menu.hidden = true;

    function syncUI() {
      const selectedOpt = selectEl.options[selectEl.selectedIndex];
      const text = selectedOpt ? selectedOpt.textContent : '';
      labelSpan.textContent = text;

      if (isStatus) {
        trigger.dataset.status = selectEl.value;
      }

      menu.innerHTML = '';
      Array.from(selectEl.options).forEach((opt, idx) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'bento-select-option' + (idx === selectEl.selectedIndex ? ' selected' : '');
        if (isStatus) item.dataset.status = opt.value;

        const optLabel = document.createElement('span');
        optLabel.className = 'bento-select-option-label';
        optLabel.textContent = opt.textContent;
        item.appendChild(optLabel);

        if (idx === selectEl.selectedIndex) {
          item.insertAdjacentHTML('beforeend', '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>');
        }

        item.addEventListener('click', (e) => {
          e.stopPropagation();
          selectEl.selectedIndex = idx;
          selectEl.dispatchEvent(new Event('change', { bubbles: true }));
          syncUI();
          closeAllBentoSelects();
        });
        menu.appendChild(item);
      });
    }

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = menu.hidden;
      closeAllBentoSelects(wrap);
      menu.hidden = !willOpen;
      wrap.classList.toggle('is-open', willOpen);
      trigger.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      if (willOpen) syncUI();
    });

    selectEl.addEventListener('change', syncUI);

    // Hide native select visually while keeping form logic working
    selectEl.style.display = 'none';
    selectEl.parentNode.insertBefore(wrap, selectEl);
    wrap.appendChild(trigger);
    wrap.appendChild(menu);
    wrap.appendChild(selectEl);

    syncUI();
  }

  function scanSelects() {
    document.querySelectorAll('select:not([data-bento-enhanced="1"])').forEach(enhanceSelect);
  }

  document.addEventListener('click', () => closeAllBentoSelects());
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllBentoSelects();
  });

  // Auto-enhance dynamically rendered selects (when switching views or opening modals)
  const observer = new MutationObserver(() => scanSelects());
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      scanSelects();
      observer.observe(document.body, { childList: true, subtree: true });
    });
  } else {
    scanSelects();
    observer.observe(document.body, { childList: true, subtree: true });
  }
})();