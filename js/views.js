window.Bento = window.Bento || {};

(function () {
  var taskCourseFilter = 'all';
  var taskCatFilter = 'all';
  var caseStatusFilter = 'all';
  var caseIndustryFilter = 'all';

  function statusPillClass(status) {
    if (status === 'Đã hoàn thành') return 'pill-done';
    if (status === 'Đang học' || status === 'Đang phân tích') return 'pill-active';
    if (status === 'Cần cải thiện') return 'pill-warn';
    return 'pill-todo';
  }

  function priorityPillClass(p) {
    if (p === 'Gấp') return 'pill-urgent';
    if (p === 'Vừa') return 'pill-warn';
    return 'pill-todo';
  }

  function renderEmptyState(iconSvg, title, desc, btnId, btnText) {
    var esc = window.Bento.store.escapeHtml;
    return '<div class="empty-state">' +
      '<div class="empty-state-icon">' + iconSvg + '</div>' +
      '<h3 class="empty-state-title">' + esc(title) + '</h3>' +
      '<p class="empty-state-desc">' + esc(desc) + '</p>' +
      (btnId ? '<button id="' + btnId + '" class="btn btn-primary" type="button">' + esc(btnText) + '</button>' : '') +
    '</div>';
  }

  /* ========================================================================
     1. DASHBOARD (Tổng quan)
     ======================================================================== */
  function renderDashboard(container) {
    var store = window.Bento.store;
    var major = store.getActiveMajor();
    var courses = store.getCoursesForMajor(major.id);
    var activeCourses = courses.filter(function (c) { return c.status === 'Đang học'; });
    var progress = store.getCourseProgress(major.id);
    var tasks = store.getTasksForMajor(major.id).filter(function (t) { return !t.done; });
    tasks.sort(function (a, b) { return (a.dueDate || '').localeCompare(b.dueDate || ''); });
    var notes = store.getNotesForMajor(major.id).slice().sort(function (a, b) {
      return (b.updatedAt || '').localeCompare(a.updatedAt || '');
    });

    var todayNum = store.getTodayDayNumber();
    var dayNames = { 1: 'Thứ 2', 2: 'Thứ 3', 3: 'Thứ 4', 4: 'Thứ 5', 5: 'Thứ 6', 6: 'Thứ 7', 7: 'Chủ nhật' };
    var todayClasses = store.getSchedulesForMajor(major.id)
      .filter(function (s) { return Number(s.day) === todayNum; })
      .sort(function (a, b) { return (a.startTime || '').localeCompare(b.startTime || ''); });

    var todayClassesHtml = todayClasses.length
      ? todayClasses.map(function (s) {
          var c = courses.find(function (item) { return item.id === s.courseId; });
          var label = c ? ((c.code ? c.code + ' — ' : '') + c.name) : (s.customName || 'Lịch học');
          var periodText = (s.startPeriod && s.endPeriod)
            ? ('Tiết ' + s.startPeriod + (s.endPeriod !== s.startPeriod ? '–' + s.endPeriod : '') + ' • ')
            : '';
          return '<div class="dash-item clickable" data-open-course-note="' + store.escapeHtml(s.courseId || '') + '" data-fallback-title="' + store.escapeHtml(label) + '">' +
            '<div class="dash-item-main">' +
              '<div class="dash-item-title">' + store.escapeHtml(label) + '</div>' +
              '<div class="dash-item-meta">' + store.escapeHtml(periodText + s.startTime + ' – ' + s.endTime + (s.room ? ' • ' + s.room : '')) + '</div>' +
            '</div>' +
            '<span class="pill pill-accent">Hôm nay</span>' +
          '</div>';
        }).join('')
      : '<p style="color:var(--text-secondary); font-size:13px; margin:0; padding:6px 0;">Hôm nay không có lịch học — nghỉ ngơi hoặc chạy deadline!</p>';

    var activeCoursesHtml = activeCourses.length
      ? activeCourses.slice(0, 4).map(function (c) {
          var st = store.getCourseStats(c.id);
          return '<div class="dash-item clickable" data-go-courses="1">' +
            '<div class="dash-item-main">' +
              '<div class="dash-item-title">' + store.escapeHtml(c.name) + '</div>' +
              '<div class="dash-item-meta">' + store.escapeHtml((c.code ? c.code + ' • ' : '') + c.credits + ' TC • ' + st.notesCount + ' note • ' + st.pendingTasksCount + ' việc') + '</div>' +
            '</div>' +
            '<span class="pill pill-active">Đang học</span>' +
          '</div>';
        }).join('')
      : '<p style="color:var(--text-secondary); font-size:13px; margin:0;">Chưa có môn đang học. Thêm môn mới trong Môn học hoặc Lịch học.</p>';

    var upcomingHtml = tasks.length
      ? tasks.slice(0, 4).map(function (t) {
          var cd = store.formatCountdown(t.dueDate);
          var course = courses.find(function (c) { return c.id === t.courseId; });
          return '<div class="dash-item clickable" data-go-tasks="1">' +
            '<div class="dash-item-main">' +
              '<div class="dash-item-title">' + store.escapeHtml(t.title) + '</div>' +
              '<div class="dash-item-meta">' + store.escapeHtml((course && course.code ? course.code + ' • ' : '') + t.category) + '</div>' +
            '</div>' +
            '<span class="pill pill-' + cd.tone + '">' + store.escapeHtml(cd.text) + '</span>' +
          '</div>';
        }).join('')
      : '<p style="color:var(--text-secondary); font-size:13px; margin:0;">Không còn nhiệm vụ tồn đọng.</p>';

    var notesHtml = notes.length
      ? notes.slice(0, 4).map(function (n) {
          var course = courses.find(function (c) { return c.id === n.courseId; });
          return '<div class="dash-item clickable" data-open-note="' + n.id + '">' +
            '<div class="dash-item-main">' +
              '<div class="dash-item-title">' + store.escapeHtml(n.title || 'Không tiêu đề') + '</div>' +
              '<div class="dash-item-meta">' + store.escapeHtml((course && course.code ? course.code + ' • ' : '') + 'Cập nhật ' + n.updatedAt) + '</div>' +
            '</div>' +
            '<span class="pill pill-todo">Mở</span>' +
          '</div>';
        }).join('')
      : '<p style="color:var(--text-secondary); font-size:13px; margin:0;">Chưa có ghi chú nào. Nhấn "+ Note mới" để bắt đầu.</p>';

    var isBrandNewMajor = courses.length === 0 && tasks.length === 0 && notes.length === 0 && todayClasses.length === 0;
    if (isBrandNewMajor) {
      container.innerHTML =
        '<div class="page-header">' +
          '<div>' +
            '<h1 class="page-title">' + store.escapeHtml(major.icon + ' ' + major.name) + '</h1>' +
            '<p class="page-subtitle">Không gian học tập mới — sẵn sàng để bạn thiết lập môn học và ghi chú.</p>' +
          '</div>' +
          '<button id="dash-new-note-btn" class="btn btn-primary" type="button">+ Tạo note mới</button>' +
        '</div>' +
        renderEmptyState(
          '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="9" x="3" y="3" rx="1.5"/><rect width="7" height="5" x="14" y="3" rx="1.5"/><rect width="7" height="9" x="14" y="12" rx="1.5"/><rect width="7" height="5" x="3" y="16" rx="1.5"/></svg>',
          'Ngành học "' + major.name + '" chưa có dữ liệu',
          'Hãy thêm môn học đầu tiên hoặc thêm lịch học vào TKB để đồng bộ tự động.',
          'dash-empty-add-course',
          '+ Thêm môn học đầu tiên'
        );
      document.getElementById('dash-new-note-btn').onclick = function () {
        window.Bento.app.openNewNoteModal();
      };
      document.getElementById('dash-empty-add-course').onclick = function () {
        window.Bento.app.openCourseModal();
      };
      return;
    }

    container.innerHTML =
      '<div class="page-header">' +
        '<div>' +
          '<h1 class="page-title">' + store.escapeHtml(major.icon + ' ' + major.name) + '</h1>' +
          '<p class="page-subtitle">Tổng quan học tập theo bố cục Bento — gọn gàng, tập trung và đồng bộ.</p>' +
        '</div>' +
        '<button id="dash-new-note-btn" class="btn btn-primary" type="button">+ Tạo note mới</button>' +
      '</div>' +

      '<div class="bento-grid">' +
        '<section class="bento-card span-4" style="--stagger:0;">' +
          '<div class="bento-card-header">' +
            '<h2 class="bento-card-title">Tiến độ học kỳ</h2>' +
            '<span class="pill pill-accent">' + progress.pct + '%</span>' +
          '</div>' +
          '<div class="stat-row">' +
            '<span class="stat-big">' + progress.done + '/' + progress.total + '</span>' +
            '<span class="stat-desc">môn đã hoàn thành (' + progress.creditsDone + '/' + progress.creditsTotal + ' TC)</span>' +
          '</div>' +
          '<div class="progress-track"><div class="progress-fill" style="width:' + progress.pct + '%"></div></div>' +
          '<p style="font-size:12px; color:var(--text-secondary); margin:12px 0 0;">Còn ' + tasks.length + ' nhiệm vụ chưa hoàn thành trong ngành này.</p>' +
        '</section>' +

        '<section class="bento-card span-8" style="--stagger:1;">' +
          '<div class="bento-card-header">' +
            '<h2 class="bento-card-title">Môn đang học</h2>' +
            '<button class="text-action-btn" data-go-courses="1" type="button">Xem tất cả →</button>' +
          '</div>' +
          '<div class="dash-list">' + activeCoursesHtml + '</div>' +
        '</section>' +

        '<section class="bento-card span-4" style="--stagger:2;">' +
          '<div class="bento-card-header">' +
            '<h2 class="bento-card-title">Lịch học hôm nay (' + dayNames[todayNum] + ')</h2>' +
            '<button class="text-action-btn" data-go-schedule="1" type="button">Xem TKB →</button>' +
          '</div>' +
          '<div class="dash-list">' + todayClassesHtml + '</div>' +
        '</section>' +

        '<section class="bento-card span-4" style="--stagger:3;">' +
          '<div class="bento-card-header">' +
            '<h2 class="bento-card-title">Deadline sắp tới</h2>' +
            '<button class="text-action-btn" data-go-tasks="1" type="button">Quản lý lịch →</button>' +
          '</div>' +
          '<div class="dash-list">' + upcomingHtml + '</div>' +
        '</section>' +

        '<section class="bento-card span-4" style="--stagger:4;">' +
          '<div class="bento-card-header">' +
            '<h2 class="bento-card-title">Ghi chú mở gần đây</h2>' +
            '<button class="text-action-btn" id="dash-go-editor-btn" type="button">Vào Editor →</button>' +
          '</div>' +
          '<div class="dash-list">' + notesHtml + '</div>' +
        '</section>' +
      '</div>';

    document.getElementById('dash-new-note-btn').onclick = function () {
      window.Bento.app.openNewNoteModal();
    };
    document.getElementById('dash-go-editor-btn').onclick = function () {
      store.setView('editor');
    };
    container.querySelectorAll('[data-go-courses]').forEach(function (el) {
      el.onclick = function () { store.setView('courses'); };
    });
    container.querySelectorAll('[data-go-schedule]').forEach(function (el) {
      el.onclick = function () { store.setView('schedule'); };
    });
    container.querySelectorAll('[data-go-tasks]').forEach(function (el) {
      el.onclick = function () { store.setView('tasks'); };
    });
    container.querySelectorAll('[data-open-note]').forEach(function (el) {
      el.onclick = function () { store.setActiveNote(el.getAttribute('data-open-note')); };
    });
    container.querySelectorAll('[data-open-course-note]').forEach(function (el) {
      el.onclick = function () {
        var cid = el.getAttribute('data-open-course-note');
        var fallback = el.getAttribute('data-fallback-title');
        openCourseNoteOrCreate(cid, fallback);
      };
    });
  }

  function openCourseNoteOrCreate(courseId, fallbackTitle) {
    var store = window.Bento.store;
    var major = store.getActiveMajor();
    if (courseId) {
      var note = store.getNotesForMajor(major.id).find(function (n) { return n.courseId === courseId; });
      if (note) {
        store.setActiveNote(note.id);
        return;
      }
      var course = store.getCoursesForMajor(major.id).find(function (c) { return c.id === courseId; });
      store.createNote({
        courseId: courseId,
        title: course ? ((course.code ? course.code + ' — ' : '') + course.name) : (fallbackTitle || 'Ghi chú môn học')
      });
      return;
    }
    store.createNote({ title: fallbackTitle || 'Ghi chú buổi học' });
  }

  /* ========================================================================
     2. MÔN HỌC (Courses - Sync center)
     ======================================================================== */
  function renderCourses(container) {
    var store = window.Bento.store;
    var major = store.getActiveMajor();
    var courses = store.getCoursesForMajor(major.id);
    var progress = store.getCourseProgress(major.id);
    var statuses = ['Chưa học', 'Đang học', 'Đã hoàn thành', 'Cần cải thiện'];
    var dayShort = { 1: 'T2', 2: 'T3', 3: 'T4', 4: 'T5', 5: 'T6', 6: 'T7', 7: 'CN' };

    var rowsHtml = courses.length
      ? courses.map(function (c) {
          var opts = statuses.map(function (s) {
            return '<option value="' + s + '"' + (c.status === s ? ' selected' : '') + '>' + s + '</option>';
          }).join('');
          var stats = store.getCourseStats(c.id);
          var schSummary = stats.schedules.length
            ? stats.schedules.map(function (s) {
                var p = (s.startPeriod && s.endPeriod) ? ('T' + s.startPeriod + (s.endPeriod !== s.startPeriod ? '-' + s.endPeriod : '')) : s.startTime;
                return (dayShort[s.day] || '') + ' (' + p + ')';
              }).join(', ')
            : 'Chưa xếp lịch';

          return '<tr>' +
            '<td><strong>' + store.escapeHtml(c.code || '—') + '</strong></td>' +
            '<td>' +
              '<div style="font-weight:600;">' + store.escapeHtml(c.name) + '</div>' +
              '<div style="font-size:11.5px; color:var(--text-secondary); margin-top:2px;">' +
                store.escapeHtml(c.semester) + ' • ' + store.escapeHtml(schSummary) +
              '</div>' +
              '<div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:6px;">' +
                '<button type="button" class="pill pill-todo" style="cursor:pointer; border:none;" data-jump-course-note="' + c.id + '">' + stats.notesCount + ' ghi chú</button>' +
                '<button type="button" class="pill ' + (stats.pendingTasksCount ? 'pill-warn' : 'pill-todo') + '" style="cursor:pointer; border:none;" data-jump-course-tasks="' + c.id + '">' + stats.pendingTasksCount + ' nhiệm vụ</button>' +
              '</div>' +
            '</td>' +
            '<td>' + store.escapeHtml(c.credits) + ' TC</td>' +
            '<td><select class="course-status-select" data-course-status="' + c.id + '">' + opts + '</select></td>' +
            '<td><button type="button" class="grade-badge-btn" data-inline-grade="' + c.id + '" title="Nhấn để sửa nhanh điểm / ghi chú">' +
              '<span class="pill ' + statusPillClass(c.status) + '">' + store.escapeHtml(c.grade || '—') + '</span>' +
            '</button></td>' +
            '<td style="text-align:right;">' +
              '<div class="row-actions">' +
                '<button class="icon-btn" style="width:26px;height:26px;" data-edit-course="' + c.id + '" type="button" title="Chỉnh sửa môn học" aria-label="Sửa môn học">' +
                  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>' +
                '</button>' +
                '<button class="text-action-btn" style="color:var(--text-muted);" data-del-course="' + c.id + '" type="button">Xóa</button>' +
              '</div>' +
            '</td>' +
          '</tr>';
        }).join('')
      : '<tr><td colspan="6" style="text-align:center; padding:32px; color:var(--text-secondary);">Chưa có môn học nào trong ngành này.</td></tr>';

    var bodyHtml = courses.length
      ? '<div class="course-table-wrap">' +
          '<table class="course-table">' +
            '<thead><tr><th>Mã môn</th><th>Tên môn học & Liên kết live</th><th>Tín chỉ</th><th>Trạng thái</th><th>Điểm / Ghi chú</th><th></th></tr></thead>' +
            '<tbody>' + rowsHtml + '</tbody>' +
          '</table>' +
        '</div>'
      : renderEmptyState(
          '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>',
          'Chưa có môn học nào',
          'Thêm các môn học của ngành ' + major.name + ' hoặc thêm trực tiếp từ Lịch học để đồng bộ tự động.',
          'empty-add-course-btn',
          '+ Thêm môn học đầu tiên'
        );

    container.innerHTML =
      '<div class="page-header">' +
        '<div>' +
          '<h1 class="page-title">Môn học</h1>' +
          '<p class="page-subtitle">Trung tâm dữ liệu: đồng bộ live với Lịch học, Ghi chú và Nhiệm vụ.</p>' +
        '</div>' +
        '<button id="add-course-btn" class="btn btn-primary" type="button">+ Thêm môn học</button>' +
      '</div>' +

      '<div class="tracker-summary">' +
        '<div class="bento-card">' +
          '<div class="form-label">Tiến độ hoàn thành</div>' +
          '<div class="stat-row" style="margin-top:6px;"><span class="stat-big">' + progress.pct + '%</span><span class="stat-desc">' + progress.done + '/' + progress.total + ' môn</span></div>' +
          '<div class="progress-track"><div class="progress-fill" style="width:' + progress.pct + '%"></div></div>' +
        '</div>' +
        '<div class="bento-card">' +
          '<div class="form-label">Tín chỉ tích lũy</div>' +
          '<div class="stat-row" style="margin-top:6px;"><span class="stat-big">' + progress.creditsDone + '</span><span class="stat-desc">/ ' + progress.creditsTotal + ' tín chỉ</span></div>' +
        '</div>' +
        '<div class="bento-card">' +
          '<div class="form-label">Đang theo học</div>' +
          '<div class="stat-row" style="margin-top:6px;"><span class="stat-big">' + courses.filter(function (c) { return c.status === 'Đang học'; }).length + '</span><span class="stat-desc">môn trong kỳ này</span></div>' +
        '</div>' +
      '</div>' +

      bodyHtml;

    var emptyCourseBtn = document.getElementById('empty-add-course-btn');
    if (emptyCourseBtn) {
      emptyCourseBtn.onclick = function () { window.Bento.app.openCourseModal(); };
    }

    document.getElementById('add-course-btn').onclick = function () {
      window.Bento.app.openCourseModal();
    };
    container.querySelectorAll('[data-course-status]').forEach(function (sel) {
      sel.onchange = function () {
        store.updateCourseStatus(sel.getAttribute('data-course-status'), sel.value);
      };
    });
    container.querySelectorAll('[data-jump-course-note]').forEach(function (btn) {
      btn.onclick = function () {
        openCourseNoteOrCreate(btn.getAttribute('data-jump-course-note'));
      };
    });
    container.querySelectorAll('[data-jump-course-tasks]').forEach(function (btn) {
      btn.onclick = function () {
        taskCourseFilter = btn.getAttribute('data-jump-course-tasks');
        taskCatFilter = 'all';
        store.setView('tasks');
      };
    });
    container.querySelectorAll('[data-edit-course]').forEach(function (btn) {
      btn.onclick = function () {
        window.Bento.app.openCourseModal(btn.getAttribute('data-edit-course'));
      };
    });
    container.querySelectorAll('[data-inline-grade]').forEach(function (btn) {
      btn.onclick = function () {
        var cid = btn.getAttribute('data-inline-grade');
        var course = courses.find(function (item) { return item.id === cid; });
        if (!course) return;
        var td = btn.parentElement;
        var input = document.createElement('input');
        input.type = 'text';
        input.className = 'grade-inline-input';
        input.value = course.grade || '';
        input.placeholder = 'VD: A (8.9)';
        td.innerHTML = '';
        td.appendChild(input);
        input.focus();
        input.select();

        var committed = false;
        function commit() {
          if (committed) return;
          committed = true;
          var nextVal = input.value.trim() || '—';
          if (nextVal !== (course.grade || '—')) {
            store.updateCourse(cid, { grade: nextVal }, 'Đã cập nhật điểm / ghi chú.');
          } else {
            renderCourses(container);
          }
        }
        input.onkeydown = function (e) {
          if (e.key === 'Enter') {
            e.preventDefault();
            commit();
          } else if (e.key === 'Escape') {
            committed = true;
            renderCourses(container);
          }
        };
        input.onblur = commit;
      };
    });
    container.querySelectorAll('[data-del-course]').forEach(function (btn) {
      btn.onclick = function () {
        window.Bento.app.openDeleteCourseModal(btn.getAttribute('data-del-course'));
      };
    });
  }

  /* ========================================================================
     2B. LỊCH HỌC (TKB)
     ======================================================================== */
  function renderSchedule(container) {
    var store = window.Bento.store;
    var state = store.getState();
    var major = store.getActiveMajor();
    var courses = store.getCoursesForMajor(major.id);
    var schedules = store.getSchedulesForMajor(major.id);
    var todayNum = store.getTodayDayNumber();

    var days = [
      { num: 1, label: 'Thứ 2' },
      { num: 2, label: 'Thứ 3' },
      { num: 3, label: 'Thứ 4' },
      { num: 4, label: 'Thứ 5' },
      { num: 5, label: 'Thứ 6' },
      { num: 6, label: 'Thứ 7' }
    ];
    if (state.showSunday) {
      days.push({ num: 7, label: 'Chủ nhật' });
    }

    var sessions = [
      { key: 'Sáng', sub: '06:00 – 12:00', cls: 'tkb-session-morning' },
      { key: 'Chiều', sub: '12:00 – 18:00', cls: 'tkb-session-afternoon' },
      { key: 'Tối', sub: '18:00 – 22:00', cls: 'tkb-session-evening' }
    ];

    var gridCols = '88px repeat(' + days.length + ', minmax(115px, 1fr))';
    var headerHtml = '<div class="tkb-corner">Buổi</div>' + days.map(function (d) {
      var isToday = d.num === todayNum;
      return '<div class="tkb-day-header' + (isToday ? ' today' : '') + '">' + d.label + (isToday ? ' • Hôm nay' : '') + '</div>';
    }).join('');

    var tkbStagger = 0;
    var rowsHtml = sessions.map(function (sess, sIdx) {
      var isLastRow = sIdx === sessions.length - 1;
      var row = '<div class="tkb-session-label ' + sess.cls + (isLastRow ? ' last-row' : '') + '">' +
        '<span>' + sess.key + '</span>' +
        '<span class="tkb-session-sub">' + sess.sub + '</span>' +
      '</div>';

      days.forEach(function (d, dIdx) {
        var isToday = d.num === todayNum;
        var isAltDay = (d.num === 2 || d.num === 4 || d.num === 6);
        var isLastCol = dIdx === days.length - 1;
        var cellItems = schedules.filter(function (item) {
          return Number(item.day) === d.num && store.getSessionFromTime(item.startTime) === sess.key;
        }).sort(function (a, b) {
          return (a.startTime || '').localeCompare(b.startTime || '');
        });

        var cardsHtml = cellItems.map(function (item) {
          var c = courses.find(function (course) { return course.id === item.courseId; });
          var rawCode = c ? (c.code || '').trim() : (item.customCode || '').trim();
          var shiftFallback = (item.startPeriod && window.Bento.VLU_PERIODS && window.Bento.VLU_PERIODS[item.startPeriod])
            ? window.Bento.VLU_PERIODS[item.startPeriod].shift
            : ('Buổi ' + store.getSessionFromTime(item.startTime));
          var line1 = (rawCode && rawCode.toUpperCase() !== 'LỊCH') ? rawCode : shiftFallback;
          var title = c ? c.name : (item.customName || 'Buổi học');
          var cardIdx = tkbStagger++;
          var periodLabel = (item.startPeriod && item.endPeriod)
            ? ('Tiết ' + item.startPeriod + (item.endPeriod !== item.startPeriod ? '–' + item.endPeriod : '') + ' · ')
            : '';
          return '<div class="tkb-card" style="--stagger:' + cardIdx + ';" data-tkb-open="' + item.id + '" title="Nhấn để mở ghi chú môn học">' +
            '<div class="tkb-card-actions">' +
              '<button class="tkb-card-action-btn" data-tkb-edit="' + item.id + '" type="button" title="Sửa">✎</button>' +
              '<button class="tkb-card-action-btn" data-tkb-del="' + item.id + '" type="button" title="Xóa">✕</button>' +
            '</div>' +
            '<div class="tkb-card-code">' + store.escapeHtml(line1) + '</div>' +
            '<div class="tkb-card-title">' + store.escapeHtml(title) + '</div>' +
            '<div class="tkb-card-time">' + store.escapeHtml(periodLabel + (item.startTime || '') + '–' + (item.endTime || '')) + '</div>' +
            (item.room ? '<div class="tkb-card-room">' + store.escapeHtml(item.room) + '</div>' : '') +
            (item.note ? '<div class="tkb-card-note">' + store.escapeHtml(item.note) + '</div>' : '') +
            '<div style="display:flex; gap:6px; margin-top:6px;">' +
              '<button type="button" class="text-action-btn" style="font-size:10.5px; padding:0;" data-tkb-note="' + item.id + '">+ Note</button>' +
              '<button type="button" class="text-action-btn" style="font-size:10.5px; padding:0;" data-tkb-task="' + item.id + '">+ Task</button>' +
            '</div>' +
          '</div>';
        }).join('');

        row += '<div class="tkb-cell' + (isToday ? ' today' : '') + (!isToday && isAltDay ? ' alt-day' : '') + (isLastCol ? ' last-col' : '') + (isLastRow ? ' last-row' : '') + '">' + cardsHtml + '</div>';
      });

      return row;
    }).join('');

    var tkbContent = schedules.length
      ? '<div class="tkb-board-wrap">' +
          '<div class="tkb-grid" style="grid-template-columns:' + gridCols + ';">' +
            headerHtml +
            rowsHtml +
          '</div>' +
        '</div>'
      : renderEmptyState(
          '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/><path d="M8 2v4"/><path d="M16 2v4"/></svg>',
          'Chưa có lịch học nào',
          'Thêm lịch học hàng tuần — hệ thống sẽ tự động đồng bộ sang mục Môn học, Ghi chú và Nhiệm vụ.',
          'empty-add-tkb-btn',
          '+ Thêm lịch học đầu tiên'
        );

    container.innerHTML =
      '<div class="page-header">' +
        '<div>' +
          '<h1 class="page-title">Lịch học</h1>' +
          '<p class="page-subtitle">Lịch học theo tuần — tự đồng bộ sang Môn học, nhấn + Note / + Task ngay trên thẻ.</p>' +
        '</div>' +
        '<button id="add-schedule-btn" class="btn btn-primary" type="button">+ Thêm lịch học</button>' +
      '</div>' +

      '<div class="tkb-toolbar">' +
        '<span style="font-size:12.5px; color:var(--text-secondary);">Ngành đang chọn: <strong>' + store.escapeHtml(major.name) + '</strong></span>' +
        '<label class="tkb-toggle-label">' +
          '<input id="tkb-sunday-toggle" type="checkbox"' + (state.showSunday ? ' checked' : '') + ' />' +
          '<span>Hiển thị Chủ nhật</span>' +
        '</label>' +
      '</div>' +

      tkbContent;

    var emptyTkbBtn = document.getElementById('empty-add-tkb-btn');
    if (emptyTkbBtn) {
      emptyTkbBtn.onclick = function () { window.Bento.app.openScheduleModal(); };
    }

    document.getElementById('add-schedule-btn').onclick = function () {
      window.Bento.app.openScheduleModal();
    };
    document.getElementById('tkb-sunday-toggle').onchange = function (e) {
      state.showSunday = e.target.checked;
      store.notify('schedule');
    };

    container.querySelectorAll('[data-tkb-edit]').forEach(function (btn) {
      btn.onclick = function (e) {
        e.stopPropagation();
        window.Bento.app.openScheduleModal(btn.getAttribute('data-tkb-edit'));
      };
    });
    container.querySelectorAll('[data-tkb-del]').forEach(function (btn) {
      btn.onclick = function (e) {
        e.stopPropagation();
        store.deleteSchedule(btn.getAttribute('data-tkb-del'));
        store.showToast('Đã xóa lịch học.');
      };
    });
    container.querySelectorAll('[data-tkb-note]').forEach(function (btn) {
      btn.onclick = function (e) {
        e.stopPropagation();
        var sch = schedules.find(function (s) { return s.id === btn.getAttribute('data-tkb-note'); });
        if (!sch) return;
        var c = courses.find(function (item) { return item.id === sch.courseId; });
        window.Bento.app.openNewNoteModal(sch.courseId || '');
        setTimeout(function () {
          var t = document.getElementById('nn-title');
          if (t) t.value = (c ? c.name : (sch.customName || 'Buổi học')) + ' — ' + store.todayIso();
        }, 30);
      };
    });
    container.querySelectorAll('[data-tkb-task]').forEach(function (btn) {
      btn.onclick = function (e) {
        e.stopPropagation();
        var sch = schedules.find(function (s) { return s.id === btn.getAttribute('data-tkb-task'); });
        if (!sch) return;
        window.Bento.app.openAddTaskModal(sch.courseId || '');
      };
    });
    container.querySelectorAll('[data-tkb-open]').forEach(function (card) {
      card.onclick = function () {
        var sch = schedules.find(function (s) { return s.id === card.getAttribute('data-tkb-open'); });
        if (!sch) return;
        openCourseNoteOrCreate(sch.courseId, sch.customName || 'Ghi chú buổi học');
      };
    });
  }

  /* ========================================================================
     3. NHIỆM VỤ (Tasks)
     ======================================================================== */
  function renderTasks(container) {
    var store = window.Bento.store;
    var major = store.getActiveMajor();
    var courses = store.getCoursesForMajor(major.id);
    var allTasks = store.getTasksForMajor(major.id);

    var filtered = allTasks.filter(function (t) {
      if (taskCourseFilter !== 'all' && t.courseId !== taskCourseFilter) return false;
      if (taskCatFilter !== 'all' && t.category !== taskCatFilter) return false;
      return true;
    }).slice().sort(function (a, b) {
      if (a.done !== b.done) return a.done ? 1 : -1;
      return (a.dueDate || '').localeCompare(b.dueDate || '');
    });

    var cats = ['all', 'Kiểm tra', 'Thi cử', 'Bài tập nhóm', 'Tiểu luận'];
    var catChips = cats.map(function (cat) {
      var label = cat === 'all' ? 'Tất cả loại' : cat;
      return '<button class="filter-chip' + (taskCatFilter === cat ? ' active' : '') + '" data-task-cat="' + cat + '" type="button">' + label + '</button>';
    }).join('');

    var courseOpts = '<option value="all">Tất cả môn học</option>' + courses.map(function (c) {
      return '<option value="' + c.id + '"' + (taskCourseFilter === c.id ? ' selected' : '') + '>' + store.escapeHtml((c.code ? c.code + ' — ' : '') + c.name) + '</option>';
    }).join('');

    var listHtml = filtered.length
      ? filtered.map(function (t) {
          var course = courses.find(function (c) { return c.id === t.courseId; });
          var cd = store.formatCountdown(t.dueDate);
          return '<div class="task-card' + (t.done ? ' done' : '') + '">' +
            '<input class="task-checkbox" type="checkbox" data-toggle-task="' + t.id + '"' + (t.done ? ' checked' : '') + ' aria-label="Đánh dấu hoàn thành" />' +
            '<div class="task-main">' +
              '<div class="task-title">' + store.escapeHtml(t.title) + '</div>' +
              '<div class="task-meta">' +
                '<span class="pill pill-todo">' + store.escapeHtml(t.category) + '</span>' +
                (course ? '<span>' + store.escapeHtml((course.code ? course.code + ' • ' : '') + course.name) + '</span>' : '') +
                '<span>Hạn: ' + store.escapeHtml(t.dueDate || '—') + '</span>' +
              '</div>' +
            '</div>' +
            '<div class="task-right">' +
              '<span class="pill ' + priorityPillClass(t.priority) + '">' + store.escapeHtml(t.priority) + '</span>' +
              '<span class="pill pill-' + cd.tone + '">' + store.escapeHtml(cd.text) + '</span>' +
              '<button class="text-action-btn" style="color:var(--text-muted);" data-del-task="' + t.id + '" type="button">Xóa</button>' +
            '</div>' +
          '</div>';
        }).join('')
      : renderEmptyState(
          '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/><path d="m9 16 2 2 4-4"/></svg>',
          allTasks.length ? 'Không có nhiệm vụ khớp bộ lọc' : 'Chưa có nhiệm vụ hay lịch thi nào',
          allTasks.length ? 'Thử chọn bộ lọc khác hoặc thêm nhiệm vụ mới.' : 'Thêm deadline bài tập, kiểm tra hoặc lịch thi để nhận nhắc nhở đếm ngược.',
          'empty-add-task-btn',
          '+ Thêm nhiệm vụ'
        );

    container.innerHTML =
      '<div class="page-header">' +
        '<div>' +
          '<h1 class="page-title">Nhiệm vụ</h1>' +
          '<p class="page-subtitle">Quản lý bài kiểm tra, lịch thi, bài tập nhóm và tiểu luận kèm đếm ngược ngày đến hạn.</p>' +
        '</div>' +
        '<button id="add-task-btn" class="btn btn-primary" type="button">+ Thêm nhiệm vụ</button>' +
      '</div>' +

      '<div class="filter-bar">' +
        catChips +
        '<select id="task-course-filter" class="form-select" style="width:auto; min-width:190px; margin-left:auto;">' + courseOpts + '</select>' +
      '</div>' +

      '<div class="task-list">' + listHtml + '</div>';

    var emptyTaskBtn = document.getElementById('empty-add-task-btn');
    if (emptyTaskBtn) {
      emptyTaskBtn.onclick = function () { window.Bento.app.openAddTaskModal(taskCourseFilter === 'all' ? '' : taskCourseFilter); };
    }

    document.getElementById('add-task-btn').onclick = function () {
      window.Bento.app.openAddTaskModal(taskCourseFilter === 'all' ? '' : taskCourseFilter);
    };
    document.getElementById('task-course-filter').onchange = function (e) {
      taskCourseFilter = e.target.value;
      renderTasks(container);
    };
    container.querySelectorAll('[data-task-cat]').forEach(function (btn) {
      btn.onclick = function () {
        taskCatFilter = btn.getAttribute('data-task-cat');
        renderTasks(container);
      };
    });
    container.querySelectorAll('[data-toggle-task]').forEach(function (cb) {
      cb.onchange = function () {
        var card = cb.closest('.task-card');
        var id = cb.getAttribute('data-toggle-task');
        var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (card && !reduceMotion) {
          card.classList.toggle('done', cb.checked);
          setTimeout(function () {
            store.toggleTask(id);
          }, 240);
        } else {
          store.toggleTask(id);
        }
      };
    });
    container.querySelectorAll('[data-del-task]').forEach(function (btn) {
      btn.onclick = function () {
        store.deleteTask(btn.getAttribute('data-del-task'));
        store.showToast('Đã xóa nhiệm vụ.');
      };
    });
  }

  /* ========================================================================
     4. THƯ VIỆN (Case Studies)
     ======================================================================== */
  function renderCaseStudies(container) {
    var store = window.Bento.store;
    var major = store.getActiveMajor();
    var allCases = store.getCaseStudiesForMajor(major.id);

    var industries = ['all'];
    allCases.forEach(function (c) {
      if (c.industry && industries.indexOf(c.industry) === -1) industries.push(c.industry);
    });

    var filtered = allCases.filter(function (c) {
      if (caseStatusFilter !== 'all' && c.status !== caseStatusFilter) return false;
      if (caseIndustryFilter !== 'all' && c.industry !== caseIndustryFilter) return false;
      return true;
    });

    var statusChips = ['all', 'Đã hoàn thành', 'Đang phân tích', 'Tham khảo'].map(function (st) {
      return '<button class="filter-chip' + (caseStatusFilter === st ? ' active' : '') + '" data-cs-status="' + st + '" type="button">' + (st === 'all' ? 'Tất cả trạng thái' : st) + '</button>';
    }).join('');

    var indOpts = industries.map(function (ind) {
      return '<option value="' + store.escapeHtml(ind) + '"' + (caseIndustryFilter === ind ? ' selected' : '') + '>' + (ind === 'all' ? 'Tất cả ngành hàng' : store.escapeHtml(ind)) + '</option>';
    }).join('');

    var gridHtml = filtered.length
      ? filtered.map(function (cs) {
          return '<article class="case-card" data-open-cs="' + cs.id + '">' +
            '<div class="case-cover" style="background:' + cs.gradient + ';">' +
              '<span class="case-cover-brand">' + store.escapeHtml(cs.brand) + '</span>' +
              '<div class="case-cover-headline">' + store.escapeHtml(cs.title) + '</div>' +
            '</div>' +
            '<div class="case-body">' +
              '<div class="case-summary">' + store.escapeHtml(cs.summary) + '</div>' +
              '<div class="case-footer">' +
                '<span class="pill pill-todo">' + store.escapeHtml(cs.industry) + '</span>' +
                '<span class="pill ' + statusPillClass(cs.status) + '">' + store.escapeHtml(cs.status) + '</span>' +
              '</div>' +
            '</div>' +
          '</article>';
        }).join('')
      : '<div style="grid-column:1/-1;">' + renderEmptyState(
          '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
          allCases.length ? 'Không tìm thấy Case Study' : 'Chưa có Case Study nào',
          allCases.length ? 'Thử thay đổi bộ lọc trạng thái hoặc ngành hàng.' : 'Lưu trữ các chiến dịch hoặc bài học thực tế của ngành ' + major.name + '.',
          'empty-add-cs-btn',
          '+ Thêm Case Study'
        ) + '</div>';

    container.innerHTML =
      '<div class="page-header">' +
        '<div>' +
          '<h1 class="page-title">Thư viện</h1>' +
          '<p class="page-subtitle">Kho lưu trữ các chiến dịch thực tế & khủng hoảng truyền thông để phân tích và tham khảo.</p>' +
        '</div>' +
        '<button id="add-cs-btn" class="btn btn-primary" type="button">+ Thêm Case Study</button>' +
      '</div>' +

      '<div class="filter-bar">' +
        statusChips +
        '<select id="cs-industry-filter" class="form-select" style="width:auto; min-width:170px; margin-left:auto;">' + indOpts + '</select>' +
      '</div>' +

      '<div class="case-grid">' + gridHtml + '</div>';

    var emptyCsBtn = document.getElementById('empty-add-cs-btn');
    if (emptyCsBtn) {
      emptyCsBtn.onclick = function () { window.Bento.app.openAddCaseStudyModal(); };
    }

    document.getElementById('add-cs-btn').onclick = function () {
      window.Bento.app.openAddCaseStudyModal();
    };
    document.getElementById('cs-industry-filter').onchange = function (e) {
      caseIndustryFilter = e.target.value;
      renderCaseStudies(container);
    };
    container.querySelectorAll('[data-cs-status]').forEach(function (btn) {
      btn.onclick = function () {
        caseStatusFilter = btn.getAttribute('data-cs-status');
        renderCaseStudies(container);
      };
    });
    container.querySelectorAll('[data-open-cs]').forEach(function (card) {
      card.onclick = function () {
        window.Bento.app.openCaseStudyDetail(card.getAttribute('data-open-cs'));
      };
    });
  }

  /* ========================================================================
     5. COMMAND PALETTE (Cmd/Ctrl + K)
     ======================================================================== */
  function renderCmdResults(query) {
    var store = window.Bento.store;
    var state = store.getState();
    var q = (query || '').trim().toLowerCase();
    var resultsEl = document.getElementById('cmd-results');
    if (!resultsEl) return;

    var items = [];
    var actions = [
      { group: 'Lệnh nhanh', title: 'Tạo ghi chú mới', sub: 'Ghi chú', run: function () { window.Bento.app.openNewNoteModal(); } },
      { group: 'Lệnh nhanh', title: 'Chuyển Light / Dark Mode', sub: 'Giao diện', run: function () { store.setTheme(state.theme === 'dark' ? 'light' : 'dark'); } },
      { group: 'Lệnh nhanh', title: 'Mở Tổng quan', sub: 'Tổng quan', run: function () { store.setView('dashboard'); } },
      { group: 'Lệnh nhanh', title: 'Mở Môn học', sub: 'Tiến độ môn', run: function () { store.setView('courses'); } },
      { group: 'Lệnh nhanh', title: 'Mở Lịch học', sub: 'Lịch học tuần', run: function () { store.setView('schedule'); } },
      { group: 'Lệnh nhanh', title: 'Mở Nhiệm vụ', sub: 'Nhiệm vụ / Lịch thi', run: function () { store.setView('tasks'); } },
      { group: 'Lệnh nhanh', title: 'Mở Thư viện', sub: 'Kho lưu trữ', run: function () { store.setView('casestudies'); } }
    ];

    actions.forEach(function (a) {
      if (!q || a.title.toLowerCase().indexOf(q) !== -1) items.push(a);
    });

    store.getNotesForMajor(state.activeMajorId).forEach(function (n) {
      if (!q || (n.title || '').toLowerCase().indexOf(q) !== -1) {
        items.push({
          group: 'Ghi chú',
          title: n.title || 'Không tiêu đề',
          sub: 'Cập nhật ' + n.updatedAt,
          run: function () { store.setActiveNote(n.id); }
        });
      }
    });

    store.getCoursesForMajor(state.activeMajorId).forEach(function (c) {
      if (!q || (c.name + ' ' + c.code).toLowerCase().indexOf(q) !== -1) {
        items.push({
          group: 'Môn học',
          title: (c.code ? c.code + ' — ' : '') + c.name,
          sub: c.status,
          run: function () { store.setView('courses'); }
        });
      }
    });

    store.getCaseStudiesForMajor(state.activeMajorId).forEach(function (cs) {
      if (!q || (cs.title + ' ' + cs.brand).toLowerCase().indexOf(q) !== -1) {
        items.push({
          group: 'Case Study',
          title: cs.title,
          sub: cs.industry,
          run: function () { store.setView('casestudies'); window.Bento.app.openCaseStudyDetail(cs.id); }
        });
      }
    });

    if (!items.length) {
      resultsEl.innerHTML = '<div style="padding:24px; text-align:center; color:var(--text-secondary); font-size:13px;">Không tìm thấy kết quả phù hợp.</div>';
      return;
    }

    var html = '';
    var lastGroup = '';
    items.slice(0, 12).forEach(function (it, idx) {
      if (it.group !== lastGroup) {
        html += '<div class="cmd-group-label">' + store.escapeHtml(it.group) + '</div>';
        lastGroup = it.group;
      }
      html += '<button class="cmd-item" data-cmd-idx="' + idx + '" type="button">' +
        '<span>' + store.escapeHtml(it.title) + '</span>' +
        '<span class="cmd-item-sub">' + store.escapeHtml(it.sub) + '</span>' +
      '</button>';
    });
    resultsEl.innerHTML = html;

    resultsEl.querySelectorAll('[data-cmd-idx]').forEach(function (btn) {
      btn.onclick = function () {
        var idx = Number(btn.getAttribute('data-cmd-idx'));
        window.Bento.app.closeCmdPalette();
        items[idx].run();
      };
    });
  }

  window.Bento.views = {
    dashboard: renderDashboard,
    editor: function (c) { window.Bento.editor.render(c); },
    courses: renderCourses,
    schedule: renderSchedule,
    tasks: renderTasks,
    casestudies: renderCaseStudies,
    renderCmdResults: renderCmdResults
  };
})();