window.Bento = window.Bento || {};

(function () {
  var activeBlockMenu = null;

  function closeBlockMenu() {
    if (activeBlockMenu) {
      activeBlockMenu.remove();
      activeBlockMenu = null;
    }
  }

  document.addEventListener('click', function (e) {
    if (activeBlockMenu && !activeBlockMenu.contains(e.target) && !e.target.closest('.block-handle-btn')) {
      closeBlockMenu();
    }
  });

  function renderEditor(container) {
    var store = window.Bento.store;
    var state = store.getState();
    var major = store.getActiveMajor();
    var notes = store.getNotesForMajor(major.id);
    var courses = store.getCoursesForMajor(major.id);

    var note = notes.find(function (n) { return n.id === state.activeNoteId; }) || notes[0];
    if (note && state.activeNoteId !== note.id) {
      state.activeNoteId = note.id;
    }

    if (!note) {
      container.innerHTML =
        '<div class="editor-shell">' +
          '<div class="empty-state">' +
            '<div class="empty-state-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></div>' +
            '<h2 class="empty-state-title">Chưa có ghi chú nào trong ' + store.escapeHtml(major.name) + '</h2>' +
            '<p class="empty-state-desc">Bắt đầu trang ghi chú đầu tiên, sau đó bạn có thể chèn nhanh Cornell Note hoặc các Template từ thanh công cụ.</p>' +
            '<button id="empty-create-note-btn" class="btn btn-primary" type="button">+ Tạo note mới</button>' +
          '</div>' +
        '</div>';
      document.getElementById('empty-create-note-btn').onclick = function () {
        window.Bento.app.openNewNoteModal();
      };
      return;
    }

    var noteOptions = notes.map(function (n) {
      return { value: n.id, label: n.title || 'Không tiêu đề' };
    });

    var courseOptions = [{ value: '', label: 'Chưa gắn môn học' }].concat(courses.map(function (c) {
      return { value: c.id, label: (c.code ? c.code + ' — ' : '') + c.name };
    }));

    container.innerHTML =
      '<div class="editor-shell">' +
        '<div class="editor-note-bar">' +
          '<div style="display:flex; align-items:center; gap:8px; flex:1; min-width:200px;">' +
            '<div id="editor-note-dropdown"></div>' +
            '<button id="editor-new-note-btn" class="btn btn-secondary btn-sm" type="button">+ Note mới</button>' +
          '</div>' +
          '<span style="font-size:12px; color:var(--text-muted);" id="editor-save-status">Đã lưu tự động</span>' +
        '</div>' +

        '<article class="editor-paper">' +
          '<div class="editor-meta-tags">' +
            '<span class="pill pill-accent">' + store.escapeHtml(major.icon + ' ' + major.name) + '</span>' +
            '<div id="editor-course-dropdown"></div>' +
            '<span class="editor-date">Tạo ngày ' + store.escapeHtml(note.createdAt) + '</span>' +
          '</div>' +

          '<input id="editor-title-input" class="editor-title-input" type="text" placeholder="Tiêu đề ghi chú..." value="' + store.escapeHtml(note.title) + '" />' +

          '<div id="editor-blocks" class="editor-blocks"></div>' +

          '<div class="editor-add-block-bar">' +
            '<span style="font-size:12px; color:var(--text-muted); margin-right:4px;">Thêm block:</span>' +
            '<button class="btn btn-secondary btn-sm" data-add-block="p" type="button">Đoạn văn</button>' +
            '<button class="btn btn-secondary btn-sm" data-add-block="h2" type="button">Tiêu đề H2</button>' +
            '<button class="btn btn-secondary btn-sm" data-add-block="bullet" type="button">Danh sách</button>' +
            '<button class="btn btn-secondary btn-sm" data-add-block="todo" type="button">Checklist</button>' +
            '<button class="btn btn-secondary btn-sm" data-add-block="callout" type="button">Callout</button>' +
            '<button class="btn btn-secondary btn-sm" data-add-block="quote" type="button">Trích dẫn</button>' +
            '<div class="template-popover-wrap" style="margin-left:auto;">' +
              '<button id="editor-template-btn" class="btn btn-primary btn-sm" type="button">+ Template</button>' +
              '<div id="editor-template-popover" class="template-popover" hidden></div>' +
            '</div>' +
          '</div>' +
        '</article>' +
      '</div>';

    var noteDropdown = mountCustomDropdown(document.getElementById('editor-note-dropdown'), {
      options: noteOptions,
      value: note.id,
      pill: false,
      ariaLabel: 'Chọn ghi chú',
      onChange: function (val) {
        store.setActiveNote(val);
      }
    });

    document.getElementById('editor-new-note-btn').onclick = function () {
      window.Bento.app.openNewNoteModal();
    };

    mountCustomDropdown(document.getElementById('editor-course-dropdown'), {
      options: courseOptions,
      value: note.courseId || '',
      pill: true,
      ariaLabel: 'Gắn môn học',
      onChange: function (val) {
        store.updateNote(note.id, { courseId: val }, true);
        store.showToast('Đã cập nhật môn học cho ghi chú.');
      }
    });

    var titleInput = document.getElementById('editor-title-input');
    titleInput.oninput = function () {
      store.updateNote(note.id, { title: titleInput.value }, true);
      if (noteDropdown) {
        noteDropdown.updateOptionLabel(note.id, titleInput.value || 'Không tiêu đề');
      }
    };

    var blocksEl = document.getElementById('editor-blocks');
    renderBlocks(blocksEl, note);

    container.querySelectorAll('[data-add-block]').forEach(function (btn) {
      btn.onclick = function () {
        var type = btn.getAttribute('data-add-block');
        var newBlock = { id: store.uid('b'), type: type, text: '' };
        if (type === 'todo') newBlock.checked = false;
        note.blocks.push(newBlock);
        store.updateNote(note.id, { blocks: note.blocks }, true);
        renderBlocks(blocksEl, note, newBlock.id);
      };
    });

    // + Template Popover
    var tplBtn = document.getElementById('editor-template-btn');
    var tplPop = document.getElementById('editor-template-popover');
    if (tplBtn && tplPop) {
      var isPrMajor = major.id === 'major-pr' || /pr|quan hệ công chúng/i.test(major.name || '');
      var generalList = window.Bento.FRAMEWORKS.filter(function (f) { return f.scope === 'general'; });
      var prList = window.Bento.FRAMEWORKS.filter(function (f) { return f.scope === 'pr'; });

      function renderTplItem(fw, badgeText, highlight) {
        return '<button class="template-popover-item" data-insert-fw="' + fw.id + '" type="button">' +
          '<div class="template-popover-top">' +
            '<span>' + store.escapeHtml(fw.name) + '</span>' +
            '<span class="pill ' + (highlight ? 'pill-accent' : 'pill-todo') + '">' + store.escapeHtml(badgeText) + '</span>' +
          '</div>' +
          '<div class="template-popover-desc">' + store.escapeHtml(fw.description) + '</div>' +
        '</button>';
      }

      var popHtml = '<div class="template-popover-group">Mẫu chung</div>' +
        generalList.map(function (f) { return renderTplItem(f, 'Chung', false); }).join('') +
        '<div class="template-popover-group">' + (isPrMajor ? 'Mẫu chuyên ngành PR (Đang chọn)' : 'Mẫu chuyên ngành PR') + '</div>' +
        prList.map(function (f) { return renderTplItem(f, isPrMajor ? 'PR' : f.category, isPrMajor); }).join('');

      tplPop.innerHTML = popHtml;

      tplBtn.onclick = function (e) {
        e.stopPropagation();
        tplPop.hidden = !tplPop.hidden;
      };

      tplPop.querySelectorAll('[data-insert-fw]').forEach(function (item) {
        item.onclick = function () {
          tplPop.hidden = true;
          insertFramework(item.getAttribute('data-insert-fw'));
        };
      });

      document.addEventListener('click', function onDocClick(e) {
        if (!document.body.contains(tplPop)) {
          document.removeEventListener('click', onDocClick);
          return;
        }
        if (!e.target.closest('.template-popover-wrap')) {
          tplPop.hidden = true;
        }
      });
    }
  }

  function renderBlocks(blocksEl, note, focusBlockId) {
    var store = window.Bento.store;
    blocksEl.innerHTML = '';

    note.blocks.forEach(function (block, idx) {
      var row = document.createElement('div');
      row.className = 'editor-block-row';
      row.dataset.blockId = block.id;

      // Left gutter handle
      var gutter = document.createElement('div');
      gutter.className = 'block-gutter';
      gutter.innerHTML =
        '<button class="block-handle-btn" type="button" title="Thêm đoạn bên dưới">+</button>' +
        '<button class="block-handle-btn" type="button" title="Tùy chọn block">⋮⋮</button>';

      gutter.children[0].onclick = function () {
        var nb = { id: store.uid('b'), type: 'p', text: '' };
        note.blocks.splice(idx + 1, 0, nb);
        store.updateNote(note.id, { blocks: note.blocks }, true);
        renderBlocks(blocksEl, note, nb.id);
      };
      gutter.children[1].onclick = function (e) {
        e.stopPropagation();
        openBlockMenu(e.currentTarget, note, idx, blocksEl);
      };
      row.appendChild(gutter);

      if (block.type === 'divider') {
        var div = document.createElement('div');
        div.className = 'block-divider';
        row.appendChild(div);
      } else if (block.type === 'framework') {
        var fw = document.createElement('div');
        fw.className = 'block-framework';
        var head = document.createElement('div');
        head.className = 'block-framework-head';
        head.innerHTML = '<span>' + store.escapeHtml(block.title || 'Framework') + '</span>' +
          '<button class="text-action-btn" type="button" style="color:var(--text-muted);">Xóa</button>';
        head.querySelector('button').onclick = function () {
          note.blocks.splice(idx, 1);
          store.updateNote(note.id, { blocks: note.blocks }, true);
          renderBlocks(blocksEl, note);
        };
        var grid = document.createElement('div');
        grid.className = 'block-framework-grid';
        (block.cells || []).forEach(function (cell, cIdx) {
          var cellEl = document.createElement('div');
          cellEl.className = 'block-framework-cell';
          var lbl = document.createElement('div');
          lbl.className = 'block-framework-cell-label';
          lbl.textContent = cell.label;
          var body = document.createElement('div');
          body.className = 'block-framework-cell-body';
          body.contentEditable = 'true';
          body.innerHTML = cell.content || '';
          body.dataset.placeholder = cell.placeholder || '';
          body.oninput = function () {
            block.cells[cIdx].content = body.innerHTML;
            store.updateNote(note.id, { blocks: note.blocks }, true);
          };
          cellEl.appendChild(lbl);
          cellEl.appendChild(body);
          grid.appendChild(cellEl);
        });
        fw.appendChild(head);
        fw.appendChild(grid);
        row.appendChild(fw);
      } else {
        var content = createEditableContent(block, note, idx, blocksEl);
        if (block.type === 'bullet') {
          var bWrap = document.createElement('div');
          bWrap.className = 'block-bullet-wrap';
          bWrap.innerHTML = '<span class="block-bullet-dot"></span>';
          bWrap.appendChild(content);
          row.appendChild(bWrap);
        } else if (block.type === 'todo') {
          var tWrap = document.createElement('div');
          tWrap.className = 'block-todo-wrap' + (block.checked ? ' checked' : '');
          var cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.className = 'block-todo-cb';
          cb.checked = !!block.checked;
          cb.onchange = function () {
            block.checked = cb.checked;
            tWrap.classList.toggle('checked', cb.checked);
            store.updateNote(note.id, { blocks: note.blocks }, true);
          };
          tWrap.appendChild(cb);
          tWrap.appendChild(content);
          row.appendChild(tWrap);
        } else {
          row.appendChild(content);
        }
      }

      blocksEl.appendChild(row);
    });

    if (focusBlockId) {
      var targetRow = blocksEl.querySelector('[data-block-id="' + focusBlockId + '"] .block-content');
      if (targetRow) {
        targetRow.focus();
      }
    }
  }

  function createEditableContent(block, note, idx, blocksEl) {
    var store = window.Bento.store;
    var el = document.createElement('div');
    var cls = 'block-content ';
    var placeholder = 'Nhập nội dung...';
    if (block.type === 'h1') { cls += 'block-h1'; placeholder = 'Tiêu đề lớn...'; }
    else if (block.type === 'h2') { cls += 'block-h2'; placeholder = 'Tiêu đề mục...'; }
    else if (block.type === 'quote') { cls += 'block-quote'; placeholder = 'Trích dẫn...'; }
    else if (block.type === 'callout') { cls += 'block-callout'; placeholder = 'Ghi chú nổi bật...'; }
    else { cls += 'block-p'; }

    el.className = cls;
    el.contentEditable = 'true';
    el.dataset.placeholder = placeholder;
    el.innerHTML = block.text || '';

    el.oninput = function () {
      block.text = el.innerHTML;
      store.updateNote(note.id, { blocks: note.blocks }, true);
    };

    el.onkeydown = function (e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        var nextType = (block.type === 'bullet' || block.type === 'todo') ? block.type : 'p';
        var nb = { id: store.uid('b'), type: nextType, text: '' };
        if (nextType === 'todo') nb.checked = false;
        note.blocks.splice(idx + 1, 0, nb);
        store.updateNote(note.id, { blocks: note.blocks }, true);
        renderBlocks(blocksEl, note, nb.id);
      } else if (e.key === 'Backspace' && el.textContent === '' && note.blocks.length > 1) {
        e.preventDefault();
        var prev = note.blocks[idx - 1];
        note.blocks.splice(idx, 1);
        store.updateNote(note.id, { blocks: note.blocks }, true);
        renderBlocks(blocksEl, note, prev ? prev.id : null);
      }
    };

    return el;
  }

  function openBlockMenu(anchor, note, idx, blocksEl) {
    closeBlockMenu();
    var store = window.Bento.store;
    var rect = anchor.getBoundingClientRect();
    var menu = document.createElement('div');
    menu.className = 'block-menu';
    menu.style.top = Math.min(rect.bottom + 4, window.innerHeight - 280) + 'px';
    menu.style.left = Math.max(12, rect.left) + 'px';

    var options = [
      { label: 'Đoạn văn', type: 'p' },
      { label: 'Tiêu đề H1', type: 'h1' },
      { label: 'Tiêu đề H2', type: 'h2' },
      { label: 'Danh sách', type: 'bullet' },
      { label: 'Checklist', type: 'todo' },
      { label: 'Callout', type: 'callout' },
      { label: 'Trích dẫn', type: 'quote' }
    ];

    options.forEach(function (opt) {
      var btn = document.createElement('button');
      btn.className = 'block-menu-item';
      btn.type = 'button';
      btn.textContent = opt.label;
      btn.onclick = function () {
        note.blocks[idx].type = opt.type;
        if (opt.type === 'todo' && typeof note.blocks[idx].checked !== 'boolean') {
          note.blocks[idx].checked = false;
        }
        store.updateNote(note.id, { blocks: note.blocks }, true);
        closeBlockMenu();
        renderBlocks(blocksEl, note, note.blocks[idx].id);
      };
      menu.appendChild(btn);
    });

    if (idx > 0) {
      var upBtn = document.createElement('button');
      upBtn.className = 'block-menu-item';
      upBtn.type = 'button';
      upBtn.textContent = '↑ Di chuyển lên';
      upBtn.onclick = function () {
        var tmp = note.blocks[idx - 1];
        note.blocks[idx - 1] = note.blocks[idx];
        note.blocks[idx] = tmp;
        store.updateNote(note.id, { blocks: note.blocks }, true);
        closeBlockMenu();
        renderBlocks(blocksEl, note);
      };
      menu.appendChild(upBtn);
    }

    var delBtn = document.createElement('button');
    delBtn.className = 'block-menu-item danger';
    delBtn.type = 'button';
    delBtn.textContent = 'Xóa block';
    delBtn.onclick = function () {
      if (note.blocks.length <= 1) {
        note.blocks[0].text = '';
      } else {
        note.blocks.splice(idx, 1);
      }
      store.updateNote(note.id, { blocks: note.blocks }, true);
      closeBlockMenu();
      renderBlocks(blocksEl, note);
    };
    menu.appendChild(delBtn);

    document.body.appendChild(menu);
    activeBlockMenu = menu;
  }

  // Insert Framework / Template into active note (or create note & switch to Editor)
  function insertFramework(frameworkId) {
    var fw = window.Bento.FRAMEWORKS.find(function (f) { return f.id === frameworkId; });
    if (!fw) return;
    var store = window.Bento.store;
    var state = store.getState();
    var notes = store.getNotesForMajor(state.activeMajorId);
    var note = notes.find(function (n) { return n.id === state.activeNoteId; }) || notes[0];

    var insertedBlocks = [];
    if (fw.kind === 'blocks' && Array.isArray(fw.blocks)) {
      insertedBlocks = fw.blocks.map(function (b) {
        var copy = { id: store.uid('b'), type: b.type, text: b.text };
        if (typeof b.checked === 'boolean') copy.checked = b.checked;
        return copy;
      });
    } else {
      insertedBlocks = [{
        id: store.uid('fw'),
        type: 'framework',
        title: fw.name + ' — ' + fw.category,
        cells: (fw.cells || []).map(function (c) {
          return { label: c.label, placeholder: c.placeholder, content: '' };
        })
      }];
    }

    if (!note) {
      store.createNote({
        title: fw.name,
        blocks: insertedBlocks.concat([{ id: store.uid('b'), type: 'p', text: '' }])
      });
    } else {
      insertedBlocks.forEach(function (blk) { note.blocks.push(blk); });
      note.blocks.push({ id: store.uid('b'), type: 'p', text: '' });
      store.updateNote(note.id, { blocks: note.blocks }, true);
      state.activeNoteId = note.id;
      store.setView('editor');
    }
    store.showToast('Đã chèn mẫu ' + fw.name + ' vào ghi chú.');
  }

  // Floating Toolbar on text selection inside Editor
  function initFloatingToolbar() {
    var toolbar = document.getElementById('floating-toolbar');
    if (!toolbar) return;

    function updateToolbar() {
      var sel = window.getSelection();
      if (!sel || sel.isCollapsed || !sel.toString().trim()) {
        toolbar.hidden = true;
        return;
      }
      var anchorNode = sel.anchorNode;
      var el = anchorNode && anchorNode.nodeType === 3 ? anchorNode.parentElement : anchorNode;
      if (!el || !el.closest('.editor-paper')) {
        toolbar.hidden = true;
        return;
      }
      var range = sel.getRangeAt(0);
      var rect = range.getBoundingClientRect();
      if (!rect.width) {
        toolbar.hidden = true;
        return;
      }
      toolbar.style.left = (rect.left + rect.width / 2) + 'px';
      toolbar.style.top = Math.max(46, rect.top - 8) + 'px';
      toolbar.hidden = false;
    }

    document.addEventListener('mouseup', function () { setTimeout(updateToolbar, 10); });
    document.addEventListener('keyup', function () { setTimeout(updateToolbar, 10); });

    toolbar.addEventListener('mousedown', function (e) {
      e.preventDefault();
    });

    toolbar.querySelectorAll('button[data-cmd]').forEach(function (btn) {
      btn.onclick = function () {
        var cmd = btn.getAttribute('data-cmd');
        if (cmd === 'highlight') {
          document.execCommand('hiliteColor', false, '#FEF08A');
        } else if (cmd === 'code') {
          var sel = window.getSelection();
          if (sel && sel.toString()) {
            document.execCommand('insertHTML', false, '<code style="background:var(--bg-sidebar);padding:1px 5px;border-radius:4px;font-size:0.9em;">' + window.Bento.store.escapeHtml(sel.toString()) + '</code>');
          }
        } else {
          document.execCommand(cmd, false, null);
        }
        // Trigger input save on active block
        var active = document.activeElement;
        if (active && active.dispatchEvent) {
          active.dispatchEvent(new Event('input', { bubbles: true }));
        }
      };
    });
  }

  function mountCustomDropdown(hostEl, cfg) {
    if (!hostEl) return null;
    var store = window.Bento.store;
    var currentVal = cfg.value;

    var wrap = document.createElement('div');
    wrap.className = 'bento-select-wrap';

    var trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'bento-select-trigger' + (cfg.pill ? ' pill-trigger' : '');
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    if (cfg.ariaLabel) trigger.setAttribute('aria-label', cfg.ariaLabel);

    var labelSpan = document.createElement('span');
    labelSpan.className = 'bento-select-trigger-label';
    var activeOpt = cfg.options.find(function (o) { return o.value === currentVal; }) || cfg.options[0];
    labelSpan.textContent = activeOpt ? activeOpt.label : '';

    trigger.appendChild(labelSpan);
    trigger.insertAdjacentHTML('beforeend', '<svg class="bento-select-chevron" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>');

    var menu = document.createElement('div');
    menu.className = 'bento-select-menu';
    menu.hidden = true;
    menu.setAttribute('role', 'listbox');

    function renderMenu() {
      menu.innerHTML = '';
      cfg.options.forEach(function (opt) {
        if (opt.type === 'divider') {
          var div = document.createElement('div');
          div.className = 'bento-select-divider';
          menu.appendChild(div);
          return;
        }
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'bento-select-option' + (opt.value === currentVal ? ' selected' : '') + (opt.accent ? ' is-accent' : '');
        btn.dataset.optValue = opt.value;
        btn.innerHTML = '<span class="bento-select-option-label">' + store.escapeHtml(opt.label) + '</span>' +
          (opt.value === currentVal ? '<span style="font-size:11px;">✓</span>' : '');
        btn.onclick = function () {
          currentVal = opt.value;
          labelSpan.textContent = opt.label;
          menu.hidden = true;
          trigger.setAttribute('aria-expanded', 'false');
          renderMenu();
          if (cfg.onChange) cfg.onChange(opt.value);
        };
        menu.appendChild(btn);
      });
    }
    renderMenu();

    trigger.onclick = function (e) {
      e.stopPropagation();
      var opening = menu.hidden;
      document.querySelectorAll('.bento-select-menu').forEach(function (m) {
        if (m !== menu) m.hidden = true;
      });
      menu.hidden = !opening;
      trigger.setAttribute('aria-expanded', opening ? 'true' : 'false');
    };

    document.addEventListener('click', function onOutside(e) {
      if (!document.body.contains(wrap)) {
        document.removeEventListener('click', onOutside);
        return;
      }
      if (!wrap.contains(e.target)) {
        menu.hidden = true;
        trigger.setAttribute('aria-expanded', 'false');
      }
    });

    wrap.appendChild(trigger);
    wrap.appendChild(menu);
    hostEl.replaceWith(wrap);

    return {
      getValue: function () { return currentVal; },
      setValue: function (val) {
        currentVal = val;
        var opt = cfg.options.find(function (o) { return o.value === val; });
        if (opt) labelSpan.textContent = opt.label;
        renderMenu();
      },
      setOptions: function (newOptions, nextVal) {
        cfg.options = newOptions;
        if (nextVal !== undefined) currentVal = nextVal;
        var opt = cfg.options.find(function (o) { return o.value === currentVal; }) || cfg.options[0];
        if (opt) {
          currentVal = opt.value;
          labelSpan.textContent = opt.label;
        }
        renderMenu();
      },
      updateOptionLabel: function (val, newLabel) {
        var target = cfg.options.find(function (o) { return o.value === val; });
        if (target) target.label = newLabel;
        if (currentVal === val) labelSpan.textContent = newLabel;
        renderMenu();
      }
    };
  }

  window.Bento.ui = window.Bento.ui || {};
  window.Bento.ui.mountCustomDropdown = mountCustomDropdown;

  window.Bento.editor = {
    render: renderEditor,
    insertFramework: insertFramework,
    initFloatingToolbar: initFloatingToolbar
  };
})();
