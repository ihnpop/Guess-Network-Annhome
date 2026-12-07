/* Portal Studio — editor logic.
   Canva-style: drag from palette, drag to reorder, double-click to edit text inline,
   live inspector, undo/redo, keyboard shortcuts, drag-and-drop image upload. */
(function () {
  'use strict';

  // ---------------------------------------------------------------- icons
  var ADMIN_ICONS = {
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    up: '<path d="m18 15-6-6-6 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    grip: '<circle cx="9" cy="5" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="19" r="1"/>',
    heading: '<path d="M6 12h12"/><path d="M6 20V4"/><path d="M18 20V4"/>',
    type: '<path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/>',
    image: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
    minus: '<path d="M5 12h14"/>',
    spacer: '<path d="M12 2v20"/><path d="m8 18 4 4 4-4"/><path d="m8 6 4-4 4 4"/>',
    eye: '<path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/>',
    save: '<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"/><path d="M7 3v4a1 1 0 0 0 1 1h7"/>',
    monitor: '<rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/>',
    smartphone: '<rect width="14" height="20" x="5" y="2" rx="2"/><path d="M12 18h.01"/>',
    layers: '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
    grid: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
    palette: '<path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z"/><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    alignLeft: '<path d="M15 12H3"/><path d="M17 18H3"/><path d="M21 6H3"/>',
    alignCenter: '<path d="M17 12H7"/><path d="M19 18H5"/><path d="M21 6H3"/>',
    alignRight: '<path d="M21 12H9"/><path d="M21 18H7"/><path d="M21 6H3"/>',
    reset: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    pointer: '<path d="M12.586 12.586 19 19"/><path d="M3.688 3.037a.497.497 0 0 0-.651.651l6.5 15.999a.501.501 0 0 0 .947-.062l1.569-6.083a2 2 0 0 1 1.448-1.479l6.124-1.579a.5.5 0 0 0 .063-.947z"/>',
    terminal: '<polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/>',
    refresh: '<path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/>',
    plug: '<path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/>',
    video: '<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M12 8v4"/><path d="M12 16h.01"/>'
  };

  function ico(name) {
    var path = ADMIN_ICONS[name] || PortalRender.ICONS[name];
    var span = document.createElement('span');
    span.innerHTML = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (path || '') + '</svg>';
    return span.firstChild;
  }

  function hydrateIcons(root) {
    (root || document).querySelectorAll('[data-icon]').forEach(function (n) {
      if (!n.firstChild) n.appendChild(ico(n.dataset.icon));
    });
  }

  function $(s, r) { return (r || document).querySelector(s); }
  function h(tag, attrs, children) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    });
    (children || []).forEach(function (c) { if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }

  // ---------------------------------------------------------------- catalog
  var TYPE_META = {
    text: { name: 'Văn bản', icon: 'type' },
    image: { name: 'Hình ảnh', icon: 'image' },
    video: { name: 'Video', icon: 'video' },
    login_button: { name: 'Nút kết nối', icon: 'wifi', gold: true },
    voucher_form: { name: 'Ô đăng nhập', icon: 'ticket', gold: true },
    link_button: { name: 'Nút liên kết', icon: 'link' },
    divider: { name: 'Đường kẻ', icon: 'minus' },
    spacer: { name: 'Khoảng trống', icon: 'spacer' }
  };

  var PRESETS = [
    { key: 'heading', name: 'Tiêu đề', icon: 'heading', make: function () {
      return { type: 'text', content: 'Tiêu đề mới', font: 'display', fontSize: 28, fontWeight: '600', color: '#F8FAFC', align: 'center', letterSpacing: 0, uppercase: false, marginBottom: 12 };
    } },
    { key: 'paragraph', name: 'Đoạn văn', icon: 'type', make: function () {
      return { type: 'text', content: 'Nhấp đúp để sửa nội dung đoạn văn này.', font: 'body', fontSize: 15, fontWeight: '400', color: '#CBD5E1', align: 'center', letterSpacing: 0, uppercase: false, marginBottom: 16 };
    } },
    { key: 'image', name: 'Hình ảnh', icon: 'image', upload: true, make: function () {
      return { type: 'image', src: '/assets/quiet-signal-hero.png', alt: '', height: 168, radius: 16, fit: 'cover', marginBottom: 20 };
    } },
    { key: 'login', name: 'Nút kết nối', icon: 'wifi', gold: true, make: function () {
      return { type: 'login_button', label: 'Kết nối Wi-Fi', icon: 'wifi', mode: 'trial', username: '', password: '', targetUrl: '', variant: 'solid', bg: '#E2C27A', color: '#0B1530', radius: 14, marginBottom: 16 };
    } },
    { key: 'voucher', name: 'Ô mã / tài khoản', icon: 'ticket', gold: true, make: function () {
      return { type: 'voucher_form', mode: 'voucher', label: 'Mã truy cập', placeholder: 'Nhập mã voucher', voucherPassword: 'same', btnText: 'Đăng nhập', variant: 'outline', bg: '#E2C27A', color: '#E2C27A', radius: 14, targetUrl: '', marginBottom: 20 };
    } },
    { key: 'link', name: 'Nút liên kết', icon: 'link', make: function () {
      return { type: 'link_button', label: 'Xem thực đơn', href: 'https://', icon: 'external', variant: 'outline', bg: '#F8FAFC', color: '#F8FAFC', radius: 14, marginBottom: 12 };
    } },
    { key: 'divider', name: 'Đường kẻ', icon: 'minus', make: function () {
      return { type: 'divider', label: 'hoặc', color: '#94A3B8', marginBottom: 20 };
    } },
    { key: 'spacer', name: 'Khoảng trống', icon: 'spacer', make: function () {
      return { type: 'spacer', height: 24, marginBottom: 0 };
    } }
  ];
  function preset(key) { return PRESETS.filter(function (p) { return p.key === key; })[0]; }

  var SWATCHES = ['#E2C27A', '#F8FAFC', '#CBD5E1', '#94A3B8', '#0B1530', '#1E3A8A', '#3B82F6', '#10B981', '#F43F5E', '#F59E0B'];
  var ICON_OPTS = [['none', 'Không có'], ['wifi', 'Wi-Fi'], ['zap', 'Tia sét'], ['arrow', 'Mũi tên'], ['login', 'Đăng nhập'], ['ticket', 'Vé'], ['link', 'Liên kết'], ['external', 'Mở trang'], ['phone', 'Điện thoại'], ['map', 'Bản đồ'], ['star', 'Ngôi sao']];

  // ---------------------------------------------------------------- state
  var state = { config: null, selectedId: null, device: 'mobile' };
  var hist = { past: [], future: [], lastKey: null, lastTime: 0 };
  var savedJSON = '';
  var editingText = false;

  function snap() { return JSON.stringify(state.config); }
  function uid() { return 'el_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function els() { return state.config.elements; }
  function findIndex(id) { return els().findIndex(function (e) { return e.id === id; }); }
  function selected() { var i = findIndex(state.selectedId); return i < 0 ? null : els()[i]; }

  function layerName(e) {
    var s;
    switch (e.type) {
      case 'text': s = e.content; break;
      case 'image': s = e.alt || 'Hình ảnh'; break;
      case 'video': s = e.alt || 'Video'; break;
      case 'login_button': case 'link_button': s = e.label; break;
      case 'voucher_form': s = e.mode === 'userpass' ? 'Tài khoản + mật khẩu' : (e.label || 'Mã voucher'); break;
      case 'divider': s = e.label || 'Đường kẻ'; break;
      case 'spacer': s = (e.height || 24) + 'px'; break;
    }
    s = String(s || (TYPE_META[e.type] && TYPE_META[e.type].name) || e.type || 'Thành phần').replace(/\s+/g, ' ').trim();
    return s.length > 38 ? s.slice(0, 37) + '…' : s;
  }

  function typeName(e) {
    if (e.type === 'text') return e.font === 'display' ? 'Tiêu đề' : 'Đoạn văn';
    return (TYPE_META[e.type] || {}).name || e.type;
  }

  /** Apply a change with undo history. opts.key coalesces rapid edits (sliders, typing). */
  function commit(mutator, opts) {
    opts = opts || {};
    var now = Date.now();
    var coalesce = opts.key && opts.key === hist.lastKey && now - hist.lastTime < 900;
    if (!coalesce) {
      hist.past.push(snap());
      if (hist.past.length > 120) hist.past.shift();
      hist.future = [];
    }
    hist.lastKey = opts.key || null;
    hist.lastTime = now;
    mutator(state.config);
    refresh(opts);
  }

  function refresh(opts) {
    opts = opts || {};
    renderCanvas();
    renderLayers();
    updateDirty();
    updateHistoryButtons();
    if (opts.inspector) renderInspector();
    if (opts.page) renderPageControls();
  }

  function undo() {
    if (!hist.past.length) return;
    hist.future.push(snap());
    state.config = JSON.parse(hist.past.pop());
    hist.lastKey = null;
    if (!selected()) state.selectedId = null;
    refresh({ inspector: true, page: true });
  }
  function redo() {
    if (!hist.future.length) return;
    hist.past.push(snap());
    state.config = JSON.parse(hist.future.pop());
    hist.lastKey = null;
    if (!selected()) state.selectedId = null;
    refresh({ inspector: true, page: true });
  }

  function updateHistoryButtons() {
    $('#undoBtn').disabled = !hist.past.length;
    $('#redoBtn').disabled = !hist.future.length;
  }

  function isDirty() { return snap() !== savedJSON; }
  function updateDirty() {
    var s = $('#saveState');
    if (s.classList.contains('saving')) return;
    var d = isDirty();
    s.classList.toggle('dirty', d);
    s.querySelector('.txt').textContent = d ? 'Chưa lưu thay đổi' : 'Đã lưu';
  }

  // ---------------------------------------------------------------- operations
  function select(id, opts) {
    state.selectedId = id;
    renderCanvas();
    renderLayers();
    renderInspector();
    if (opts && opts.scroll) {
      var n = $('#screen .pr-el[data-id="' + id + '"]');
      if (n) n.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }

  function insertionIndex() {
    var i = findIndex(state.selectedId);
    return i < 0 ? els().length : i + 1;
  }

  function addElement(obj, index) {
    obj.id = uid();
    var at = index == null ? insertionIndex() : index;
    state.selectedId = obj.id;
    commit(function (c) { c.elements.splice(at, 0, obj); }, { inspector: true });
    var n = $('#screen .pr-el[data-id="' + obj.id + '"]');
    if (n) n.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function removeElement(id) {
    var i = findIndex(id);
    if (i < 0) return;
    var next = els()[i + 1] || els()[i - 1];
    state.selectedId = next ? next.id : null;
    commit(function (c) { c.elements.splice(i, 1); }, { inspector: true });
    toast('Đã xóa thành phần — nhấn Ctrl+Z để hoàn tác');
  }

  function duplicateElement(id) {
    var i = findIndex(id);
    if (i < 0) return;
    var copy = JSON.parse(JSON.stringify(els()[i]));
    copy.id = uid();
    state.selectedId = copy.id;
    commit(function (c) { c.elements.splice(i + 1, 0, copy); }, { inspector: true });
  }

  function moveElement(id, to) {
    var from = findIndex(id);
    if (from < 0) return;
    if (to > from) to -= 1;
    if (to === from || to < 0 || to > els().length - 1) return;
    commit(function (c) {
      var item = c.elements.splice(from, 1)[0];
      c.elements.splice(to, 0, item);
    }, { inspector: true });
  }

  function nudge(id, dir) {
    var i = findIndex(id);
    var t = i + dir;
    if (i < 0 || t < 0 || t >= els().length) return;
    moveElement(id, dir > 0 ? t + 1 : t);
  }

  function updateProp(id, key, value, rerender) {
    commit(function () {
      var e = els()[findIndex(id)];
      if (e) e[key] = value;
    }, { key: id + ':' + key, inspector: rerender });
  }

  function updatePage(key, value, rerender) {
    commit(function (c) { c.pageSettings[key] = value; }, { key: 'page:' + key, page: rerender });
  }

  // ---------------------------------------------------------------- canvas
  function renderCanvas() {
    if (editingText) return;
    var screen = $('#screen');
    var top = screen.scrollTop;
    var view = PortalRender.render(screen, state.config, { editor: true });
    view.page.classList.add('editing');

    if (!els().length) {
      view.card.appendChild(h('div', { class: 'empty-canvas', text: 'Trang đang trống. Kéo thành phần từ bảng bên trái vào đây.' }));
    }

    view.card.querySelectorAll(':scope > .pr-el').forEach(function (node) {
      var id = node.dataset.id;
      var e = els()[findIndex(id)];
      node.draggable = true;
      node.tabIndex = 0;
      node.setAttribute('role', 'button');
      node.setAttribute('aria-label', typeName(e) + ': ' + layerName(e));
      if (id === state.selectedId) {
        node.classList.add('selected');
        node.setAttribute('aria-pressed', 'true');
        node.appendChild(toolbar(e));
      }
    });
    screen.scrollTop = top;
  }

  function toolbar(e) {
    var i = findIndex(e.id);
    function btn(icon, label, action, disabled, danger) {
      return h('button', { type: 'button', class: 'icon-btn' + (danger ? ' danger' : ''), 'aria-label': label, title: label, 'data-action': action, disabled: disabled }, [ico(icon)]);
    }
    return h('div', { class: 'el-toolbar', 'data-toolbar': '' }, [
      h('span', { class: 'tag', text: typeName(e) }),
      btn('up', 'Đưa lên (Alt+↑)', 'up', i === 0),
      btn('down', 'Đưa xuống (Alt+↓)', 'down', i === els().length - 1),
      btn('copy', 'Nhân bản (Ctrl+D)', 'duplicate'),
      btn('trash', 'Xóa (Delete)', 'delete', false, true)
    ]);
  }

  function setupCanvasEvents() {
    var screen = $('#screen');

    screen.addEventListener('click', function (ev) {
      var actionBtn = ev.target.closest('[data-action]');
      if (actionBtn) {
        ev.stopPropagation();
        var id = state.selectedId;
        var a = actionBtn.dataset.action;
        if (a === 'up') nudge(id, -1);
        else if (a === 'down') nudge(id, 1);
        else if (a === 'duplicate') duplicateElement(id);
        else if (a === 'delete') removeElement(id);
        return;
      }
      if (editingText) return;
      var node = ev.target.closest('.pr-el');
      if (node) { if (node.dataset.id !== state.selectedId) select(node.dataset.id); }
      else if (state.selectedId) select(null);
    });

    screen.addEventListener('keydown', function (ev) {
      var node = ev.target.classList && ev.target.classList.contains('pr-el') ? ev.target : null;
      if (node && (ev.key === 'Enter' || ev.key === ' ')) {
        ev.preventDefault();
        select(node.dataset.id);
        var again = $('#screen .pr-el[data-id="' + node.dataset.id + '"]');
        if (again) again.focus();
      }
    });

    // Inline text editing
    screen.addEventListener('dblclick', function (ev) {
      var textEl = ev.target.closest('.pr-text');
      var node = ev.target.closest('.pr-el');
      if (!textEl || !node) return;
      if (node.dataset.id !== state.selectedId) select(node.dataset.id);
      startInlineEdit(node.dataset.id);
    });

    // Drag & drop: reorder, insert from palette, upload files
    var dragId = null;
    var dropIndex = -1;
    var dropLine = h('div', { class: 'drop-line' });
    var fileDrop = $('#fileDrop');

    function card() { return $('#screen .pr-card'); }
    function clearDrop() { if (dropLine.parentNode) dropLine.parentNode.removeChild(dropLine); dropIndex = -1; }

    function computeDrop(clientY) {
      var nodes = Array.prototype.slice.call(card().querySelectorAll(':scope > .pr-el'));
      var idx = els().length, before = null;
      for (var i = 0; i < nodes.length; i++) {
        var r = nodes[i].getBoundingClientRect();
        if (clientY < r.top + r.height / 2) { idx = findIndex(nodes[i].dataset.id); before = nodes[i]; break; }
      }
      dropIndex = idx;
      if (before) card().insertBefore(dropLine, before); else card().appendChild(dropLine);
    }

    screen.addEventListener('dragstart', function (ev) {
      var node = ev.target.closest && ev.target.closest('.pr-el');
      if (!node || editingText) return;
      dragId = node.dataset.id;
      ev.dataTransfer.effectAllowed = 'move';
      ev.dataTransfer.setData('text/x-portal-move', dragId);
      requestAnimationFrame(function () { node.classList.add('dragging'); });
    });
    screen.addEventListener('dragend', function () {
      dragId = null; clearDrop();
      var d = $('#screen .pr-el.dragging'); if (d) d.classList.remove('dragging');
    });

    var stage = $('#stage');
    var fileDepth = 0;
    function hasType(ev, t) { return Array.prototype.indexOf.call(ev.dataTransfer.types || [], t) >= 0; }

    stage.addEventListener('dragenter', function (ev) {
      if (hasType(ev, 'Files')) { fileDepth++; fileDrop.hidden = false; }
    });
    stage.addEventListener('dragleave', function (ev) {
      if (hasType(ev, 'Files')) { fileDepth = Math.max(0, fileDepth - 1); if (!fileDepth) fileDrop.hidden = true; }
      if (!stage.contains(ev.relatedTarget)) clearDrop();
    });
    stage.addEventListener('dragover', function (ev) {
      var ok = hasType(ev, 'Files') || hasType(ev, 'text/x-portal-new') || hasType(ev, 'text/x-portal-move');
      if (!ok) return;
      ev.preventDefault();
      ev.dataTransfer.dropEffect = hasType(ev, 'text/x-portal-move') ? 'move' : 'copy';
      computeDrop(ev.clientY);
    });
    stage.addEventListener('drop', function (ev) {
      ev.preventDefault();
      fileDepth = 0; fileDrop.hidden = true;
      var at = dropIndex < 0 ? els().length : dropIndex;
      clearDrop();
      var files = Array.prototype.filter.call(ev.dataTransfer.files || [], function (f) { return /^image\//.test(f.type); });
      if (files.length) { uploadAndInsert(files, at); return; }
      var newKey = ev.dataTransfer.getData('text/x-portal-new');
      if (newKey) { addElement(preset(newKey).make(), at); return; }
      var moveId = ev.dataTransfer.getData('text/x-portal-move');
      if (moveId) moveElement(moveId, at);
    });
  }

  function startInlineEdit(id) {
    var node = $('#screen .pr-el[data-id="' + id + '"] .pr-text');
    var e = els()[findIndex(id)];
    if (!node || !e) return;
    var original = e.content || '';
    var cancelled = false;
    editingText = true;
    node.parentNode.draggable = false;
    try { node.contentEditable = 'plaintext-only'; } catch (x) { node.contentEditable = 'true'; }
    if (node.contentEditable !== 'plaintext-only') node.contentEditable = 'true';
    node.focus();
    var range = document.createRange();
    range.selectNodeContents(node);
    var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);

    function onKey(ev) {
      if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); node.blur(); }
      if (ev.key === 'Escape') { cancelled = true; node.blur(); }
      ev.stopPropagation();
    }
    function finish() {
      node.removeEventListener('keydown', onKey);
      node.removeEventListener('blur', finish);
      editingText = false;
      var text = node.innerText.replace(/\n{3,}/g, '\n\n').trim();
      if (!cancelled && text !== original) {
        commit(function () { var el = els()[findIndex(id)]; if (el) el.content = text; }, { inspector: true });
      } else {
        renderCanvas();
      }
    }
    node.addEventListener('keydown', onKey);
    node.addEventListener('blur', finish);
  }

  // ---------------------------------------------------------------- device & zoom
  var SIZES = { mobile: [390, 800], desktop: [1180, 760] };
  function fit() {
    var holder = $('#deviceHolder');
    var dev = $('#device');
    var size = SIZES[state.device];
    var s = Math.min(1, (holder.clientWidth - 56) / size[0], (holder.clientHeight - 40) / size[1]);
    s = Math.max(s, 0.2);
    dev.style.position = 'absolute';
    dev.style.left = '50%';
    dev.style.top = '50%';
    dev.style.transform = 'translate(-50%, -50%) scale(' + s.toFixed(3) + ')';
    $('#zoomLabel').textContent = 'Thu phóng ' + Math.round(s * 100) + '%';
  }

  function setDevice(d) {
    state.device = d;
    $('#device').className = 'device device--' + d;
    document.querySelectorAll('[data-device]').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.device === d)); });
    fit();
  }

  // ---------------------------------------------------------------- palette & layers
  function renderPalette() {
    var root = $('#palette');
    PRESETS.forEach(function (p) {
      var b = h('button', { type: 'button', class: 'tool', draggable: 'true', 'aria-label': 'Thêm ' + p.name.toLowerCase() }, [
        h('span', { class: 'tool-ico' + (p.gold ? ' gold' : '') }, [ico(p.icon)]),
        h('span', { class: 'tool-name', text: p.name })
      ]);
      b.addEventListener('click', function () {
        if (p.upload) pickImage(function (url) { var o = p.make(); o.src = url; addElement(o); });
        else addElement(p.make());
      });
      b.addEventListener('dragstart', function (ev) {
        ev.dataTransfer.effectAllowed = 'copy';
        ev.dataTransfer.setData('text/x-portal-new', p.key);
      });
      root.appendChild(b);
    });
  }

  function renderLayers() {
    var list = $('#layers');
    list.innerHTML = '';
    if (!els().length) {
      list.appendChild(h('li', { class: 'pane-hint', text: 'Chưa có thành phần nào.' }));
      return;
    }
    els().forEach(function (e, i) {
      var meta = TYPE_META[e.type] || {};
      var li = h('li', { class: 'layer' + (e.id === state.selectedId ? ' selected' : ''), draggable: 'true', tabindex: '0', 'data-id': e.id, 'aria-label': typeName(e) + ': ' + layerName(e) }, [
        h('span', { class: 'layer-grip', 'aria-hidden': 'true' }, [ico('grip')]),
        h('span', { class: 'layer-ico' }, [ico(meta.icon)]),
        h('span', { class: 'layer-text' }, [
          h('div', { class: 'layer-name', text: layerName(e) }),
          h('div', { class: 'layer-type', text: typeName(e) })
        ]),
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Nhân bản', title: 'Nhân bản', onclick: function (ev) { ev.stopPropagation(); duplicateElement(e.id); } }, [ico('copy')]),
        h('button', { type: 'button', class: 'icon-btn danger', 'aria-label': 'Xóa', title: 'Xóa', onclick: function (ev) { ev.stopPropagation(); removeElement(e.id); } }, [ico('trash')])
      ]);
      li.addEventListener('click', function () { select(e.id, { scroll: true }); });
      li.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') { select(e.id, { scroll: true }); focusLayer(e.id); }
        if (ev.altKey && (ev.key === 'ArrowUp' || ev.key === 'ArrowDown')) {
          ev.preventDefault(); ev.stopPropagation();
          nudge(e.id, ev.key === 'ArrowUp' ? -1 : 1); focusLayer(e.id);
        }
      });
      li.addEventListener('dragstart', function (ev) {
        ev.dataTransfer.effectAllowed = 'move';
        ev.dataTransfer.setData('text/x-layer', e.id);
        li.classList.add('dragging');
      });
      li.addEventListener('dragend', function () { li.classList.remove('dragging'); });
      li.addEventListener('dragover', function (ev) {
        if (Array.prototype.indexOf.call(ev.dataTransfer.types, 'text/x-layer') < 0) return;
        ev.preventDefault();
        var r = li.getBoundingClientRect();
        var top = ev.clientY < r.top + r.height / 2;
        li.classList.toggle('drag-over-top', top);
        li.classList.toggle('drag-over-bottom', !top);
      });
      li.addEventListener('dragleave', function () { li.classList.remove('drag-over-top', 'drag-over-bottom'); });
      li.addEventListener('drop', function (ev) {
        ev.preventDefault();
        var top = li.classList.contains('drag-over-top');
        li.classList.remove('drag-over-top', 'drag-over-bottom');
        var id = ev.dataTransfer.getData('text/x-layer');
        if (id) moveElement(id, top ? i : i + 1);
      });
      list.appendChild(li);
    });
  }
  function focusLayer(id) { var n = $('#layers [data-id="' + id + '"]'); if (n) n.focus(); }

  function setupTabs() {
    var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
    function activate(tab) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      });
      if (tab.id === 'tab-page') renderPageControls();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { activate(t); });
      t.addEventListener('keydown', function (ev) {
        var d = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        var n = tabs[(i + d + tabs.length) % tabs.length];
        activate(n); n.focus();
      });
    });
  }

  // ---------------------------------------------------------------- controls
  var ctlSeq = 0;
  function control(spec, obj, onChange) {
    var id = 'ctl-' + (++ctlSeq);
    var value = obj[spec.key] != null ? obj[spec.key] : spec.default;
    var wrap = h('div', { class: 'ctl' });
    function label(extra) {
      return h('label', { class: 'ctl-label', for: id }, [h('span', { text: spec.label }), extra || null]);
    }

    switch (spec.type) {
      case 'text':
      case 'url': {
        wrap.appendChild(label());
        var inp = h('input', { id: id, class: 'input', type: spec.type === 'url' ? 'url' : (spec.password ? 'text' : 'text'), placeholder: spec.placeholder || '', autocomplete: 'off', spellcheck: 'false' });
        inp.value = value || '';
        inp.addEventListener('input', function () { onChange(inp.value); });
        wrap.appendChild(inp);
        break;
      }
      case 'textarea': {
        wrap.appendChild(label());
        var ta = h('textarea', { id: id, class: 'textarea', rows: '3' });
        ta.value = value || '';
        ta.addEventListener('input', function () { onChange(ta.value); });
        wrap.appendChild(ta);
        break;
      }
      case 'range': {
        var fmt = spec.format || function (v) { return v + (spec.unit || ''); };
        var out = h('output', { for: id, text: fmt(value) });
        wrap.appendChild(label(out));
        var row = h('div', { class: 'range-row' });
        var r = h('input', { id: id, type: 'range', min: spec.min, max: spec.max, step: spec.step || 1 });
        r.value = value;
        function paint() { r.style.setProperty('--fill', ((r.value - spec.min) / (spec.max - spec.min) * 100) + '%'); }
        paint();
        row.appendChild(r);
        var numBox = null;
        if ((spec.step || 1) >= 1) {
          numBox = h('input', { class: 'input', type: 'number', min: spec.min, max: spec.max, step: spec.step || 1, 'aria-label': spec.label + ' (' + (spec.unit || '') + ')' });
          numBox.value = value;
          numBox.addEventListener('input', function () {
            var v = parseFloat(numBox.value);
            if (isNaN(v)) return;
            v = Math.min(spec.max, Math.max(spec.min, v));
            r.value = v; paint(); out.textContent = fmt(v); onChange(v);
          });
          row.appendChild(numBox);
        }
        r.addEventListener('input', function () {
          var v = parseFloat(r.value);
          paint(); out.textContent = fmt(v);
          if (numBox) numBox.value = v;
          onChange(v);
        });
        wrap.appendChild(row);
        break;
      }
      case 'color': {
        wrap.appendChild(label());
        var row2 = h('div', { class: 'color-row' });
        var picker = h('input', { type: 'color', 'aria-label': spec.label + ' — bảng màu' });
        picker.value = /^#[0-9a-f]{6}$/i.test(value) ? value : '#000000';
        var hex = h('input', { id: id, class: 'input', type: 'text', maxlength: '7', spellcheck: 'false' });
        hex.value = (value || '').toUpperCase();
        var sw = h('div', { class: 'swatches', role: 'group', 'aria-label': 'Màu gợi ý' });
        function set(v, from) {
          v = v.toUpperCase();
          if (from !== 'picker') picker.value = v;
          if (from !== 'hex') hex.value = v;
          sw.querySelectorAll('.swatch').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.c === v)); });
          onChange(v);
        }
        picker.addEventListener('input', function () { set(picker.value, 'picker'); });
        hex.addEventListener('input', function () {
          var v = hex.value.trim();
          if (v[0] !== '#') v = '#' + v;
          if (/^#[0-9a-f]{6}$/i.test(v)) set(v, 'hex');
        });
        SWATCHES.forEach(function (c) {
          var b = h('button', { type: 'button', class: 'swatch', 'data-c': c, 'aria-label': 'Màu ' + c, title: c, 'aria-pressed': String(c === String(value).toUpperCase()) });
          b.style.background = c;
          b.addEventListener('click', function () { set(c); });
          sw.appendChild(b);
        });
        row2.appendChild(h('span', { class: 'swatch-input' }, [picker]));
        row2.appendChild(hex);
        wrap.appendChild(row2);
        wrap.appendChild(sw);
        break;
      }
      case 'select': {
        wrap.appendChild(label());
        var s = h('select', { id: id, class: 'select' });
        spec.options.forEach(function (o) {
          var opt = h('option', { value: o[0], text: o[1] });
          if (String(o[0]) === String(value)) opt.selected = true;
          s.appendChild(opt);
        });
        s.addEventListener('change', function () { onChange(s.value); });
        wrap.appendChild(s);
        break;
      }
      case 'seg': {
        var lab = h('div', { class: 'ctl-label', id: id }, [h('span', { text: spec.label })]);
        wrap.appendChild(lab);
        var g = h('div', { class: 'seg full', role: 'group', 'aria-labelledby': id });
        spec.options.forEach(function (o) {
          var b = h('button', { type: 'button', class: 'seg-btn', 'aria-pressed': String(o[0] === value), title: o[3] || o[1], 'aria-label': o[3] || o[1] }, [
            o[2] ? ico(o[2]) : null, o[1] ? h('span', { text: o[1] }) : null
          ]);
          b.addEventListener('click', function () {
            g.querySelectorAll('.seg-btn').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
            onChange(o[0]);
          });
          g.appendChild(b);
        });
        wrap.appendChild(g);
        break;
      }
      case 'toggle': {
        var cb = h('input', { id: id, type: 'checkbox' });
        cb.checked = !!value;
        cb.addEventListener('change', function () { onChange(cb.checked); });
        wrap.appendChild(h('label', { class: 'toggle', for: id }, [h('span', { text: spec.label }), cb, h('span', { class: 'track', 'aria-hidden': 'true' })]));
        break;
      }
      case 'image': {
        wrap.appendChild(h('div', { class: 'ctl-label' }, [h('span', { text: spec.label })]));
        var thumb = h('span', { class: 'upload-thumb' });
        if (value) thumb.style.backgroundImage = 'url("' + value + '")'; else thumb.appendChild(ico('image'));
        var tile = h('button', { type: 'button', class: 'upload-tile' }, [
          thumb,
          h('span', null, [h('b', { text: value ? 'Thay ảnh khác' : 'Tải ảnh lên' }), h('span', { text: 'PNG, JPG, WEBP · tối đa 5MB' })])
        ]);
        tile.addEventListener('click', function () { pickImage(function (url) { onChange(url, true); }); });
        wrap.appendChild(tile);
        if (spec.allowNone && value) {
          wrap.appendChild(h('button', { type: 'button', class: 'link-btn', text: 'Gỡ ảnh', onclick: function () { onChange('', true); } }));
        }
        break;
      }
    }
    if (spec.hint) {
      var hint = typeof spec.hint === 'function' ? spec.hint(obj) : spec.hint;
      if (hint) wrap.appendChild(h('p', { class: 'ctl-hint' + (spec.warn ? ' warn' : ''), text: hint }));
    }
    return wrap;
  }

  function buildGroups(groups, obj, onChange) {
    var frag = document.createDocumentFragment();
    groups.forEach(function (g) {
      var controls = g.controls.filter(function (c) { return !c.show || c.show(obj); });
      if (!controls.length) return;
      var sec = h('section', { class: 'group' }, [h('h3', { class: 'group-title', text: g.title })]);
      controls.forEach(function (c) {
        sec.appendChild(control(c, obj, function (v, force) { onChange(c.key, v, c.rerender || force); }));
      });
      frag.appendChild(sec);
    });
    return frag;
  }

  // ---------------------------------------------------------------- inspector specs
  function styleGroup() {
    return { title: 'Giao diện nút', controls: [
      { key: 'variant', type: 'seg', label: 'Kiểu nút', options: [['solid', 'Nền đặc'], ['outline', 'Viền']], rerender: true },
      { key: 'bg', type: 'color', label: 'Màu nền nút', default: '#E2C27A', show: function (e) { return e.variant !== 'outline'; } },
      { key: 'color', type: 'color', label: function () { return 'Màu chữ'; }, default: '#0B1530' },
      { key: 'radius', type: 'range', label: 'Bo góc', min: 0, max: 28, unit: 'px', default: 14 }
    ] };
  }

  var SPECS = {
    text: function () {
      return [
        { title: 'Nội dung', controls: [
          { key: 'content', type: 'textarea', label: 'Văn bản', hint: 'Mẹo: nhấp đúp vào chữ trên khung xem trước để sửa trực tiếp.' }
        ] },
        { title: 'Kiểu chữ', controls: [
          { key: 'font', type: 'seg', label: 'Phông chữ', options: [['display', 'Serif'], ['body', 'Sans']] },
          { key: 'fontSize', type: 'range', label: 'Cỡ chữ', min: 10, max: 64, unit: 'px', default: 16 },
          { key: 'fontWeight', type: 'select', label: 'Độ đậm', options: [['400', 'Thường'], ['500', 'Vừa'], ['600', 'Đậm vừa'], ['700', 'Đậm']], default: '400' },
          { key: 'align', type: 'seg', label: 'Căn lề', default: 'center', options: [['left', '', 'alignLeft', 'Căn trái'], ['center', '', 'alignCenter', 'Căn giữa'], ['right', '', 'alignRight', 'Căn phải']] },
          { key: 'letterSpacing', type: 'range', label: 'Giãn chữ', min: -0.05, max: 0.4, step: 0.01, default: 0, format: function (v) { return Number(v).toFixed(2) + 'em'; } },
          { key: 'uppercase', type: 'toggle', label: 'Viết hoa toàn bộ' },
          { key: 'color', type: 'color', label: 'Màu chữ', default: '#F8FAFC' }
        ] }
      ];
    },
    image: function () {
      return [
        { title: 'Ảnh', controls: [
          { key: 'src', type: 'image', label: 'File ảnh' },
          { key: 'alt', type: 'text', label: 'Mô tả ảnh (alt)', placeholder: 'VD: Logo quán cà phê', hint: 'Giúp trình đọc màn hình mô tả ảnh cho người khiếm thị.' }
        ] },
        { title: 'Hiển thị', controls: [
          { key: 'height', type: 'range', label: 'Chiều cao', min: 40, max: 420, step: 2, unit: 'px', default: 168 },
          { key: 'radius', type: 'range', label: 'Bo góc', min: 0, max: 48, unit: 'px', default: 16 },
          { key: 'fit', type: 'seg', label: 'Cách lấp đầy', default: 'cover', options: [['cover', 'Phủ kín'], ['contain', 'Vừa khung']] }
        ] }
      ];
    },
    login_button: function () {
      return [
        { title: 'Nút', controls: [
          { key: 'label', type: 'text', label: 'Chữ trên nút' },
          { key: 'icon', type: 'select', label: 'Biểu tượng', options: ICON_OPTS, default: 'wifi' }
        ] },
        { title: 'Kết nối MikroTik', controls: [
          { key: 'mode', type: 'select', label: 'Kiểu đăng nhập', rerender: true, default: 'trial',
            options: [['trial', 'Miễn phí 1 chạm (Trial)'], ['account', 'Tài khoản dùng chung']],
            hint: function (e) {
              return e.mode === 'account'
                ? 'Đăng nhập bằng một user Hotspot cố định đã tạo trong MikroTik.'
                : 'Cần bật "Trial" trong IP › Hotspot › Server Profiles › Login By.';
            } },
          { key: 'username', type: 'text', label: 'Tên user Hotspot', placeholder: 'guest', show: function (e) { return e.mode === 'account'; } },
          { key: 'password', type: 'text', label: 'Mật khẩu', show: function (e) { return e.mode === 'account'; },
            warn: true, hint: 'Lưu ý: tài khoản dùng chung sẽ nằm trong mã nguồn trang — chỉ dùng cho mạng khách miễn phí.' },
          { key: 'targetUrl', type: 'text', label: 'Mở trang sau khi kết nối', placeholder: 'Để trống = trang khách định vào' }
        ] },
        styleGroup()
      ];
    },
    voucher_form: function () {
      return [
        { title: 'Ô nhập', controls: [
          { key: 'mode', type: 'seg', label: 'Loại', rerender: true, default: 'voucher', options: [['voucher', 'Mã voucher'], ['userpass', 'User + mật khẩu']] },
          { key: 'label', type: 'text', label: 'Nhãn ô nhập' },
          { key: 'placeholder', type: 'text', label: 'Chữ gợi ý trong ô' },
          { key: 'voucherPassword', type: 'select', label: 'Mật khẩu của voucher', default: 'same', show: function (e) { return e.mode !== 'userpass'; },
            options: [['same', 'Giống mã voucher'], ['empty', 'Để trống']],
            hint: 'Chọn theo cách bạn tạo voucher trong MikroTik / User Manager / Mikhmon.' },
          { key: 'btnText', type: 'text', label: 'Chữ trên nút' },
          { key: 'targetUrl', type: 'text', label: 'Mở trang sau khi kết nối', placeholder: 'Để trống = trang khách định vào' }
        ] },
        styleGroup()
      ];
    },
    link_button: function () {
      return [
        { title: 'Nút liên kết', controls: [
          { key: 'label', type: 'text', label: 'Chữ trên nút' },
          { key: 'href', type: 'text', label: 'Đường dẫn', placeholder: 'https:// hoặc tel:0901234567', warn: true,
            hint: 'Khách chưa đăng nhập chỉ mở được link nếu domain nằm trong Walled Garden của MikroTik.' },
          { key: 'icon', type: 'select', label: 'Biểu tượng', options: ICON_OPTS, default: 'external' }
        ] },
        styleGroup()
      ];
    },
    divider: function () {
      return [{ title: 'Đường kẻ', controls: [
        { key: 'label', type: 'text', label: 'Chữ ở giữa (tùy chọn)' },
        { key: 'color', type: 'color', label: 'Màu', default: '#94A3B8' }
      ] }];
    },
    spacer: function () {
      return [{ title: 'Khoảng trống', controls: [
        { key: 'height', type: 'range', label: 'Chiều cao', min: 4, max: 160, step: 2, unit: 'px', default: 24 }
      ] }];
    }
  };

  var COMMON = { title: 'Bố cục', controls: [
    { key: 'marginBottom', type: 'range', label: 'Khoảng cách phía dưới', min: 0, max: 80, unit: 'px', default: 16 }
  ] };

  var PAGE_SPECS = [
    { title: 'Thông tin', controls: [
      { key: 'title', type: 'text', label: 'Tiêu đề tab trình duyệt' }
    ] },
    { title: 'Nền trang', controls: [
      { key: 'bgImage', type: 'image', label: 'Ảnh nền', allowNone: true },
      { key: 'bgColor', type: 'color', label: 'Màu nền', default: '#0B1530' },
      { key: 'overlay', type: 'range', label: 'Độ tối lớp phủ', min: 0, max: 0.9, step: 0.05, default: 0.25, format: function (v) { return Math.round(v * 100) + '%'; } }
    ] },
    { title: 'Thẻ nội dung', controls: [
      { key: 'cardStyle', type: 'seg', label: 'Kiểu thẻ', rerender: true, default: 'glass', options: [['glass', 'Kính mờ'], ['solid', 'Đặc'], ['none', 'Không']] },
      { key: 'cardColor', type: 'color', label: 'Màu thẻ', default: '#0F1C3F', show: function (p) { return p.cardStyle !== 'none'; } },
      { key: 'cardOpacity', type: 'range', label: 'Độ đục của thẻ', min: 0.2, max: 1, step: 0.02, default: 0.72, show: function (p) { return p.cardStyle !== 'none'; }, format: function (v) { return Math.round(v * 100) + '%'; } },
      { key: 'maxWidth', type: 'range', label: 'Chiều rộng tối đa', min: 320, max: 640, step: 4, unit: 'px', default: 420 }
    ] },
    { title: 'Màu nhấn', controls: [
      { key: 'accent', type: 'color', label: 'Màu viền khi chọn ô nhập / nút', default: '#E2C27A', hint: 'Giúp khách dùng bàn phím nhìn rõ đang chọn ô nào.' }
    ] }
  ];

  function renderInspector() {
    var body = $('#inspectorBody');
    body.innerHTML = '';
    var e = selected();
    if (!e) { body.appendChild(emptyInspector()); return; }
    var meta = TYPE_META[e.type] || {};
    var i = findIndex(e.id);

    body.appendChild(h('div', { class: 'insp-head' }, [
      h('span', { class: 'tool-ico' + (meta.gold ? ' gold' : '') }, [ico(meta.icon)]),
      h('div', { class: 'insp-title' }, [h('b', { text: typeName(e) }), h('span', { text: 'Lớp ' + (i + 1) + ' / ' + els().length })]),
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Nhân bản', title: 'Nhân bản (Ctrl+D)', onclick: function () { duplicateElement(e.id); } }, [ico('copy')]),
      h('button', { type: 'button', class: 'icon-btn danger', 'aria-label': 'Xóa', title: 'Xóa (Delete)', onclick: function () { removeElement(e.id); } }, [ico('trash')]),
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Bỏ chọn', title: 'Bỏ chọn (Esc)', onclick: function () { select(null); } }, [ico('x')])
    ]));

    var groups = (SPECS[e.type] ? SPECS[e.type]() : []).concat([COMMON]);
    var inner = h('div', { class: 'insp-body' });
    inner.appendChild(buildGroups(groups, e, function (key, v, rerender) { updateProp(e.id, key, v, rerender); }));
    body.appendChild(inner);
  }

  function emptyInspector() {
    return h('div', { class: 'empty-insp' }, [
      h('div', { class: 'tool-ico' }, [ico('pointer')]),
      h('h2', { text: 'Chọn một thành phần' }),
      h('p', { text: 'Nhấp vào chữ, ảnh hoặc nút trên khung xem trước để chỉnh màu sắc, kích thước và nội dung.' }),
      h('div', { class: 'kbd-list' }, [
        kbdRow('Lưu & xuất bản', ['Ctrl', 'S']),
        kbdRow('Hoàn tác / Làm lại', ['Ctrl', 'Z'], ['Ctrl', 'Y']),
        kbdRow('Nhân bản', ['Ctrl', 'D']),
        kbdRow('Di chuyển lớp', ['Alt', '↑↓']),
        kbdRow('Xóa', ['Delete']),
        kbdRow('Bỏ chọn', ['Esc'])
      ])
    ]);
  }
  function kbdRow(label) {
    var keys = Array.prototype.slice.call(arguments, 1);
    var right = h('span');
    keys.forEach(function (combo, idx) {
      if (idx) right.appendChild(document.createTextNode(' / '));
      combo.forEach(function (k, j) {
        if (j) right.appendChild(document.createTextNode(' '));
        right.appendChild(h('kbd', { text: k }));
      });
    });
    return h('div', null, [h('span', { text: label }), right]);
  }

  function renderPageControls() {
    var root = $('#pageControls');
    if ($('#pane-page').hidden) return;
    root.innerHTML = '';
    root.appendChild(buildGroups(PAGE_SPECS, state.config.pageSettings, function (key, v, rerender) { updatePage(key, v, rerender); }));
  }

  // ---------------------------------------------------------------- upload
  var picker = $('#filePicker');
  var pickCb = null;
  picker.addEventListener('change', function () {
    var f = picker.files[0];
    picker.value = '';
    if (!f || !pickCb) return;
    var cb = pickCb; pickCb = null;
    upload(f).then(cb).catch(function () {});
  });
  function pickImage(cb) { pickCb = cb; picker.click(); }

  function upload(file) {
    if (!/^image\//.test(file.type)) { toast('File không phải ảnh', 'error'); return Promise.reject(); }
    if (file.size > 5 * 1024 * 1024) { toast('Ảnh vượt quá 5MB, hãy nén nhỏ lại', 'error'); return Promise.reject(); }
    toast('Đang tải ảnh lên…', 'loading');
    var fd = new FormData();
    fd.append('image', file);
    return fetch('/api/upload', { method: 'POST', body: fd, credentials: 'same-origin' })
      .then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.error || 'Tải ảnh thất bại'); return d; }); })
      .then(function (d) { toast('Đã tải ảnh lên'); return d.url; })
      .catch(function (err) { toast(err.message || 'Tải ảnh thất bại', 'error'); throw err; });
  }

  function uploadAndInsert(files, at) {
    files.reduce(function (p, f, k) {
      return p.then(function () {
        return upload(f).then(function (url) {
          var o = preset('image').make();
          o.src = url;
          o.alt = f.name.replace(/\.[^.]+$/, '');
          addElement(o, at + k);
        });
      });
    }, Promise.resolve()).catch(function () {});
  }

  // ---------------------------------------------------------------- save / toast
  var toastTimer;
  function toast(msg, kind) {
    var t = $('#toast');
    clearTimeout(toastTimer);
    t.className = 'toast' + (kind === 'error' ? ' error' : '');
    t.innerHTML = '';
    var badge = h('span', { class: 'badge' });
    if (kind === 'loading') badge.appendChild(h('span', { class: 'spin' }));
    else badge.appendChild(ico(kind === 'error' ? 'x' : 'check'));
    t.appendChild(badge);
    t.appendChild(h('span', { text: msg }));
    t.hidden = false;
    t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
    if (kind !== 'loading') toastTimer = setTimeout(function () { t.hidden = true; }, kind === 'error' ? 5000 : 2800);
  }

  var saving = false;
  function save() {
    if (saving) return;
    saving = true;
    var btn = $('#saveBtn');
    var html = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '';
    btn.appendChild(h('span', { class: 'spin' }));
    btn.appendChild(h('span', { text: 'Đang lưu…' }));
    var st = $('#saveState');
    st.classList.add('saving');
    st.querySelector('.txt').textContent = 'Đang lưu…';
    var payload = snap();

    fetch('/api/config', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, credentials: 'same-origin' })
      .then(function (r) {
        if (r.status === 401) throw new Error('Phiên đăng nhập quản trị đã hết — hãy tải lại trang.');
        return r.json().then(function (d) { if (!r.ok) throw new Error(d.error || 'Lưu thất bại'); return d; });
      })
      .then(function () {
        savedJSON = payload;
        toast('Đã xuất bản — khách sẽ thấy giao diện mới ngay');
      })
      .catch(function (err) { toast(err.message || 'Không kết nối được máy chủ', 'error'); })
      .then(function () {
        saving = false;
        btn.disabled = false;
        btn.innerHTML = html;
        st.classList.remove('saving');
        updateDirty();
      });
  }

  function resetDefault() {
    if (!confirm('Thay toàn bộ thiết kế hiện tại bằng mẫu mặc định?\n(Bạn vẫn có thể hoàn tác bằng Ctrl+Z trước khi lưu.)')) return;
    fetch('/api/config/default', { credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(function (def) {
        state.selectedId = null;
        commit(function () { state.config = def; }, { inspector: true, page: true });
        toast('Đã khôi phục mẫu mặc định — nhớ bấm Lưu để xuất bản');
      })
      .catch(function () { toast('Không tải được mẫu mặc định', 'error'); });
  }

  // ---------------------------------------------------------------- keyboard
  function setupKeyboard() {
    document.addEventListener('keydown', function (ev) {
      var t = ev.target;
      var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable;
      var mod = ev.ctrlKey || ev.metaKey;
      var k = ev.key.toLowerCase();

      if (mod && k === 's') { ev.preventDefault(); save(); return; }
      if (typing) return;
      if (mod && k === 'z' && !ev.shiftKey) { ev.preventDefault(); undo(); return; }
      if (mod && (k === 'y' || (k === 'z' && ev.shiftKey))) { ev.preventDefault(); redo(); return; }
      if (!state.selectedId) return;
      if (k === 'delete' || k === 'backspace') { ev.preventDefault(); removeElement(state.selectedId); }
      else if (k === 'escape') { select(null); }
      else if (mod && k === 'd') { ev.preventDefault(); duplicateElement(state.selectedId); }
      else if (ev.altKey && (k === 'arrowup' || k === 'arrowdown')) { ev.preventDefault(); nudge(state.selectedId, k === 'arrowup' ? -1 : 1); }
    });

    window.addEventListener('beforeunload', function (ev) {
      if (isDirty()) { ev.preventDefault(); ev.returnValue = ''; }
    });
  }

  // ---------------------------------------------------------------- system logs modal (sessions + detail popup)
  var logsTimer = null;
  var liveDurationTimer = null;
  var logsSearchTimer = null;
  var serverClockOffsetMs = 0;
  var sessionsById = Object.create(null);
  var activeDetailSessionId = null;
  var activeDetailFwFilter = '';

  function formatLogTime(ts) {
    if (!ts) return '—';
    var d = new Date(ts);
    if (isNaN(d.getTime())) return String(ts);
    var pad = function (n) { return String(n).padStart(2, '0'); };
    return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()) +
      ' · ' + pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear();
  }

  function formatDuration(totalSec) {
    var sec = Math.max(0, Math.floor(Number(totalSec) || 0));
    var hPart = Math.floor(sec / 3600);
    var mPart = Math.floor((sec % 3600) / 60);
    var sPart = sec % 60;
    var pad = function (n) { return String(n).padStart(2, '0'); };
    return pad(hPart) + ':' + pad(mPart) + ':' + pad(sPart);
  }

  function computeLiveSeconds(connectedAtIso) {
    var startMs = Date.parse(connectedAtIso);
    if (isNaN(startMs)) return 0;
    var nowServerMs = Date.now() - serverClockOffsetMs;
    return Math.max(0, Math.floor((nowServerMs - startMs) / 1000));
  }

  function tickLiveDurations() {
    document.querySelectorAll('[data-live-connected-at]').forEach(function (el) {
      var ts = el.getAttribute('data-live-connected-at');
      if (ts) el.textContent = formatDuration(computeLiveSeconds(ts));
    });
  }

  function startLiveDurationTicker() {
    if (liveDurationTimer) return;
    liveDurationTimer = setInterval(tickLiveDurations, 1000);
  }

  function stopLiveDurationTicker() {
    if (liveDurationTimer) { clearInterval(liveDurationTimer); liveDurationTimer = null; }
  }

  function sessionBadge(status, cause) {
    var isConn = status === 'Connected';
    var cls = isConn ? 'ev-badge ev-badge--in ev-badge--connected' : 'ev-badge ev-badge--out';
    var title = !isConn && cause ? ('Lý do thoát: ' + cause) : '';
    return h('span', { class: cls, title: title }, [
      h('span', { class: 'ev-dot', 'aria-hidden': 'true' }),
      document.createTextNode(isConn ? 'Connected' : 'Out')
    ]);
  }

  function firewallBadgeClass(eventType) {
    if (eventType === 'GUEST-BAD-PORT') return 'ev-badge ev-badge--warn';
    return 'ev-badge ev-badge--alert';
  }

  function renderDetailModal(session) {
    if (!session) return;
    var counts = session.firewallCounts || {
      total: 0,
      'GUEST-BAD-PORT': 0,
      'GUEST-TO-ROUTER': 0,
      'GUEST-TO-STAFF': 0
    };

    var meta = $('#sessionDetailMeta');
    meta.innerHTML = '';
    var isConn = session.status === 'Connected';
    var durEl = h('span', {
      class: 'detail-meta-chip' + (isConn ? ' logs-timeconnect--live' : ''),
      text: 'TimeConnect: ' + (isConn ? formatDuration(computeLiveSeconds(session.connectedAt)) : formatDuration(session.durationSec))
    });
    if (isConn) {
      durEl.textContent = formatDuration(computeLiveSeconds(session.connectedAt));
      durEl.setAttribute('data-live-connected-at', session.connectedAt);
    }

    meta.appendChild(sessionBadge(session.status, session.cause));
    meta.appendChild(h('span', { class: 'detail-meta-chip', text: 'MAC: ' + (session.mac || '—') }));
    meta.appendChild(h('span', { class: 'detail-meta-chip', text: 'IP: ' + (session.ip || '—') }));
    meta.appendChild(isConn
      ? h('span', { class: 'detail-meta-chip' }, [document.createTextNode('TimeConnect: '), durEl])
      : durEl);
    if (!isConn && session.cause) {
      meta.appendChild(h('span', { class: 'detail-meta-chip', text: 'Thoát: ' + session.cause }));
    }

    $('#detailCntAll').textContent = counts.total || 0;
    $('#detailCntBadPort').textContent = counts['GUEST-BAD-PORT'] || 0;
    $('#detailCntRouter').textContent = counts['GUEST-TO-ROUTER'] || 0;
    $('#detailCntStaff').textContent = counts['GUEST-TO-STAFF'] || 0;

    document.querySelectorAll('#sessionDetailFilters .detail-pill').forEach(function (pill) {
      pill.classList.toggle('is-active', (pill.dataset.fwFilter || '') === activeDetailFwFilter);
    });

    var tbody = $('#sessionDetailBody');
    tbody.innerHTML = '';
    var events = (session.firewallEvents || []).filter(function (fw) {
      return !activeDetailFwFilter || fw.event_type === activeDetailFwFilter;
    });

    if (!events.length) {
      var emptyMsg = activeDetailFwFilter
        ? ('Không có cảnh báo ' + activeDetailFwFilter + ' trong phiên này.')
        : 'Thiết bị này không có cảnh báo tường lửa nào trong phiên.';
      tbody.appendChild(h('tr', null, [
        h('td', { colspan: 3, class: 'logs-empty', text: emptyMsg })
      ]));
      return;
    }

    events.forEach(function (fw) {
      tbody.appendChild(h('tr', null, [
        h('td', { class: 'logs-mono', text: formatLogTime(fw.timestamp), title: fw.timestamp || '' }),
        h('td', null, [h('span', { class: firewallBadgeClass(fw.event_type), text: fw.event_type || '—' })]),
        h('td', { class: fw.target ? 'logs-mono logs-target' : 'logs-muted', text: fw.target || '—' })
      ]));
    });
  }

  function openDetailModal(sessionId) {
    var session = sessionsById[sessionId];
    if (!session) return;
    activeDetailSessionId = sessionId;
    activeDetailFwFilter = '';
    renderDetailModal(session);
    $('#sessionDetailModal').hidden = false;
  }

  function closeDetailModal() {
    $('#sessionDetailModal').hidden = true;
    activeDetailSessionId = null;
  }

  function renderSessionsTable(data) {
    if (data.serverNow) {
      var srvMs = Date.parse(data.serverNow);
      if (!isNaN(srvMs)) serverClockOffsetMs = Date.now() - srvMs;
    }

    var stats = data.stats || { total: 0, connected: 0, out: 0, alerts: 0 };
    $('#logStatTotal').textContent = stats.total;
    $('#logStatIn').textContent = stats.connected;
    $('#logStatOut').textContent = stats.out;
    $('#logStatAlert').textContent = stats.alerts;

    var host = location.hostname || '<IP_SERVER>';
    var origin = location.origin;
    var syslogPort = data.syslogPort || 5514;
    $('#logsSyslogPort').textContent = syslogPort;
    $('#logsWebhookSnippet').textContent =
      'POST ' + origin + '/api/wifi/guest-events?key=<API_KEY>\n' +
      'Content-Type: application/json\n\n' +
      '{\n' +
      '  "timestamp": "2026-12-07T09:30:00+07:00",\n' +
      '  "event_type": "GUEST-IN",\n' +
      '  "ip": "10.2.20.194",\n' +
      '  "mac": "3E:7C:95:97:CC:E2"\n' +
      '}';
    $('#logsSyslogSnippet').textContent =
      '/system logging action add name=weblog target=remote remote=' + host + ' remote-port=' + syslogPort + '\n' +
      '/system logging add topics=script,info action=weblog\n' +
      '/system logging add topics=firewall,info action=weblog';

    var tbody = $('#logsTableBody');
    tbody.innerHTML = '';
    sessionsById = Object.create(null);

    var sessions = data.sessions || [];
    $('#logsMatchedLabel').textContent = (data.matched || sessions.length) + ' phiên';

    if (!sessions.length) {
      tbody.appendChild(h('tr', null, [
        h('td', { colspan: 6, class: 'logs-empty', text: 'Chưa có phiên kết nối Wi-Fi Guest nào khớp bộ lọc.' })
      ]));
      if (activeDetailSessionId) closeDetailModal();
      return;
    }

    sessions.forEach(function (sess) {
      sessionsById[sess.id] = sess;
      var isConn = sess.status === 'Connected';
      var alertCount = (sess.firewallCounts && sess.firewallCounts.total) || 0;

      var durationNode = h('span', {
        class: 'logs-timeconnect' + (isConn ? ' logs-timeconnect--live' : ''),
        text: isConn ? formatDuration(computeLiveSeconds(sess.connectedAt)) : formatDuration(sess.durationSec),
        title: isConn ? 'Đang đếm thời gian thực từ lúc kết nối' : ('Tổng thời gian kết nối' + (sess.cause ? ' (' + sess.cause + ')' : ''))
      });
      if (isConn) {
        durationNode.setAttribute('data-live-connected-at', sess.connectedAt);
      }

      var detailBtn = h('button', {
        type: 'button',
        class: 'logs-detail-btn',
        'aria-label': 'Xem chi tiết cảnh báo Firewall của ' + (sess.mac || 'thiết bị'),
        onclick: function () { openDetailModal(sess.id); }
      }, [
        ico('shield'),
        h('span', { text: 'Chi tiết' }),
        h('span', {
          class: 'logs-detail-badge ' + (alertCount > 0 ? 'logs-detail-badge--alert' : 'logs-detail-badge--clean'),
          text: String(alertCount)
        })
      ]);

      tbody.appendChild(h('tr', null, [
        h('td', { class: 'logs-mono', text: formatLogTime(sess.connectedAt), title: sess.connectedAt || '' }),
        h('td', null, [sessionBadge(sess.status, sess.cause)]),
        h('td', { class: 'logs-mono', text: sess.mac || '—' }),
        h('td', { class: 'logs-mono', text: sess.ip || '—' }),
        h('td', null, [durationNode]),
        h('td', { class: 'logs-action-cell' }, [detailBtn])
      ]));
    });

    // Keep open Detail Popup synced live on 5s auto-refresh
    if (activeDetailSessionId) {
      if (sessionsById[activeDetailSessionId]) {
        renderDetailModal(sessionsById[activeDetailSessionId]);
      } else {
        closeDetailModal();
      }
    }
  }

  function fetchLogs(silent) {
    var status = $('#logsFilterType').value;
    var q = $('#logsSearch').value.trim();
    var params = new URLSearchParams();
    if (status) params.set('status', status);
    if (q) params.set('q', q);
    params.set('limit', '300');

    return fetch('/api/wifi/guest-sessions?' + params.toString(), { cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(renderSessionsTable)
      .catch(function () {
        if (!silent) toast('Không tải được danh sách phiên kết nối', 'error');
      });
  }

  function stopLogsPolling() {
    if (logsTimer) { clearInterval(logsTimer); logsTimer = null; }
  }

  function syncLogsPolling() {
    stopLogsPolling();
    var modal = $('#logsModal');
    if (modal && !modal.hidden && $('#logsAutoRefresh').checked) {
      logsTimer = setInterval(function () { fetchLogs(true); }, 5000);
    }
  }

  function openLogsModal() {
    $('#logsModal').hidden = false;
    fetchLogs(false);
    syncLogsPolling();
    startLiveDurationTicker();
  }

  function closeLogsModal() {
    closeDetailModal();
    $('#logsModal').hidden = true;
    stopLogsPolling();
    stopLiveDurationTicker();
  }

  function setupLogsModal() {
    var btn = $('#logsBtn');
    if (!btn) return;
    btn.addEventListener('click', openLogsModal);
    $('#logsCloseBtn').addEventListener('click', closeLogsModal);
    $('#logsModal').addEventListener('click', function (ev) {
      if (ev.target === $('#logsModal')) closeLogsModal();
    });

    $('#sessionDetailCloseBtn').addEventListener('click', closeDetailModal);
    $('#sessionDetailModal').addEventListener('click', function (ev) {
      if (ev.target === $('#sessionDetailModal')) closeDetailModal();
    });
    document.querySelectorAll('#sessionDetailFilters .detail-pill').forEach(function (pill) {
      pill.addEventListener('click', function () {
        activeDetailFwFilter = pill.dataset.fwFilter || '';
        if (activeDetailSessionId && sessionsById[activeDetailSessionId]) {
          renderDetailModal(sessionsById[activeDetailSessionId]);
        }
      });
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      if (!$('#sessionDetailModal').hidden) {
        closeDetailModal();
        return;
      }
      if (!$('#logsModal').hidden) closeLogsModal();
    });

    $('#logsRefreshBtn').addEventListener('click', function () { fetchLogs(false); });
    $('#logsAutoRefresh').addEventListener('change', syncLogsPolling);
    $('#logsFilterType').addEventListener('change', function () { fetchLogs(false); });
    $('#logsSearch').addEventListener('input', function () {
      clearTimeout(logsSearchTimer);
      logsSearchTimer = setTimeout(function () { fetchLogs(true); }, 220);
    });
    $('#logsGuideBtn').addEventListener('click', function () {
      var g = $('#logsGuide');
      g.hidden = !g.hidden;
    });
    $('#logsClearBtn').addEventListener('click', function () {
      if (!confirm('Xóa toàn bộ log Wi-Fi Guest đã lưu trên máy chủ?')) return;
      fetch('/api/wifi/guest-events', { method: 'DELETE' })
        .then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
        .then(function () { closeDetailModal(); toast('Đã xóa toàn bộ log'); fetchLogs(true); })
        .catch(function () { toast('Không xóa được log', 'error'); });
    });
  }

  // ---------------------------------------------------------------- boot
  function normalize(cfg) {
    cfg.pageSettings = PortalRender.normalizePage(cfg.pageSettings);
    cfg.elements = (cfg.elements || []).map(function (e) { if (!e.id) e.id = uid(); return e; });
    cfg.version = 2;
    return cfg;
  }

  function boot() {
    hydrateIcons();
    renderPalette();
    setupTabs();
    setupCanvasEvents();
    setupKeyboard();
    setupLogsModal();

    document.querySelectorAll('[data-device]').forEach(function (b) {
      b.addEventListener('click', function () { setDevice(b.dataset.device); });
    });
    $('#undoBtn').addEventListener('click', undo);
    $('#redoBtn').addEventListener('click', redo);
    $('#saveBtn').addEventListener('click', save);
    $('#resetBtn').addEventListener('click', resetDefault);
    new ResizeObserver(fit).observe($('#deviceHolder'));

    fetch('/api/config', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (cfg) {
        state.config = normalize(cfg);
        savedJSON = snap();
        refresh({ inspector: true });
        fit();
      })
      .catch(function () { toast('Không tải được cấu hình từ máy chủ', 'error'); });
  }

  boot();
})();

