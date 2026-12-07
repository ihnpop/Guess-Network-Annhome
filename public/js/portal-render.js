/* PortalRender — shared, dependency-free renderer for the captive portal.
   Used by the guest page (/) and by the live canvas in /admin, so what the admin
   sees is exactly what guests get. All user content is inserted with textContent. */
(function (global) {
  'use strict';

  var ICONS = {
    wifi: '<path d="M12 20h.01"/><path d="M2 8.82a15 15 0 0 1 20 0"/><path d="M5 12.86a10 10 0 0 1 14 0"/><path d="M8.5 16.43a5 5 0 0 1 7 0"/>',
    zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
    arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    login: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="m10 17 5-5-5-5"/><path d="M15 12H3"/>',
    ticket: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
    map: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    star: '<path d="M11.48 3.5a.56.56 0 0 1 1.04 0l2.13 5.11a.56.56 0 0 0 .47.34l5.52.44c.5.04.7.66.32.99l-4.2 3.6a.56.56 0 0 0-.18.56l1.28 5.38a.56.56 0 0 1-.84.61l-4.72-2.88a.56.56 0 0 0-.59 0l-4.72 2.88a.56.56 0 0 1-.84-.61l1.28-5.38a.56.56 0 0 0-.18-.56l-4.2-3.6a.56.56 0 0 1 .32-.99l5.52-.44a.56.56 0 0 0 .47-.34Z"/>',
    alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>'
  };

  function icon(name, extraClass) {
    if (!name || name === 'none' || !ICONS[name]) return null;
    var span = document.createElement('span');
    span.innerHTML = '<svg class="pr-icon ' + (extraClass || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + ICONS[name] + '</svg>';
    return span.firstChild;
  }

  function num(v, fallback) {
    var n = parseFloat(v);
    return isNaN(n) ? fallback : n;
  }

  function hexToRgb(hex) {
    var h = String(hex || '').replace('#', '');
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    var n = parseInt(h, 16);
    if (isNaN(n) || h.length !== 6) return '15, 28, 63';
    return ((n >> 16) & 255) + ', ' + ((n >> 8) & 255) + ', ' + (n & 255);
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  var uid = 0;
  function nextId(prefix) { uid += 1; return prefix + '-' + uid; }

  function normalizePage(p) {
    p = p || {};
    return {
      title: p.title || 'Wi-Fi',
      bgColor: p.bgColor || p.backgroundColor || '#0B1530',
      bgImage: p.bgImage != null ? p.bgImage : (p.backgroundImage || ''),
      overlay: num(p.overlay != null ? p.overlay : p.overlayOpacity, 0.25),
      cardStyle: p.cardStyle || 'glass',
      cardColor: p.cardColor || '#0F1C3F',
      cardOpacity: num(p.cardOpacity, 0.72),
      accent: p.accent || '#E2C27A',
      maxWidth: num(p.maxWidth, 420)
    };
  }

  function isSafeHref(raw) {
    if (typeof raw !== 'string') return false;
    var trimmed = raw.trim().toLowerCase().replace(/\s+/g, '');
    if (!trimmed) return false;
    if (trimmed.indexOf('javascript:') === 0 || trimmed.indexOf('vbscript:') === 0 || trimmed.indexOf('data:text/html') === 0) {
      return false;
    }
    return true;
  }

  function buildButton(cfg, opts) {
    var safeHref = cfg.href && isSafeHref(cfg.href) ? cfg.href : (cfg.href ? '#' : null);
    var btn = el(safeHref ? 'a' : 'button', 'pr-btn' + (cfg.variant === 'outline' ? ' pr-btn--outline' : ''));
    if (safeHref) btn.href = safeHref;
    else btn.type = cfg.submit ? 'submit' : 'button';
    btn.style.setProperty('--btn-bg', cfg.bg || '#E2C27A');
    btn.style.setProperty('--btn-fg', cfg.color || '#0B1530');
    btn.style.borderRadius = num(cfg.radius, 14) + 'px';
    var ic = icon(cfg.icon);
    if (ic) btn.appendChild(ic);
    btn.appendChild(el('span', 'pr-btn-label', cfg.label || 'Kết nối'));
    return btn;
  }

  function setLoading(btn, loading, loadingText) {
    if (!btn) return;
    if (loading) {
      btn.dataset.html = btn.innerHTML;
      btn.disabled = true;
      btn.setAttribute('aria-busy', 'true');
      btn.innerHTML = '';
      btn.appendChild(el('span', 'pr-spinner'));
      btn.appendChild(el('span', null, loadingText || 'Đang kết nối…'));
    } else if (btn.dataset.html) {
      btn.innerHTML = btn.dataset.html;
      btn.disabled = false;
      btn.removeAttribute('aria-busy');
    }
  }

  var builders = {
    text: function (c) {
      var t = el(c.font === 'display' ? 'h1' : 'p', 'pr-text pr-text--' + (c.font === 'display' ? 'display' : 'body'), c.content || '');
      t.style.fontSize = num(c.fontSize, 16) + 'px';
      t.style.fontWeight = c.fontWeight || '400';
      t.style.color = c.color || c.textColor || '#F8FAFC';
      t.style.textAlign = c.align || c.textAlign || 'center';
      t.style.letterSpacing = num(c.letterSpacing, 0) + 'em';
      if (c.uppercase) t.style.textTransform = 'uppercase';
      return t;
    },

    image: function (c) {
      var img = el('img', 'pr-img');
      img.src = c.src || '';
      img.alt = c.alt || '';
      img.decoding = 'async';
      img.style.height = num(c.height, 168) + 'px';
      img.style.borderRadius = num(c.radius != null ? c.radius : c.borderRadius, 16) + 'px';
      img.style.objectFit = c.fit || c.objectFit || 'cover';
      return img;
    },

    video: function (c) {
      var vid = el('video', 'pr-img');
      vid.src = c.src || '';
      if (c.poster) vid.poster = c.poster;
      vid.playsInline = true;
      vid.muted = c.muted !== false;
      vid.controls = c.controls !== false;
      if (c.autoplay) vid.autoplay = true;
      vid.style.width = '100%';
      vid.style.height = num(c.height, 210) + 'px';
      vid.style.borderRadius = num(c.radius != null ? c.radius : c.borderRadius, 16) + 'px';
      vid.style.objectFit = c.fit || c.objectFit || 'cover';
      return vid;
    },

    login_button: function (c, opts) {
      var btn = buildButton(c, opts);
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        if (!opts.onLogin) return;
        opts.onLogin({
          kind: c.mode === 'account' ? 'account' : 'trial',
          username: c.username || '',
          password: c.password || '',
          dst: c.targetUrl || '',
          button: btn
        });
      });
      return btn;
    },

    link_button: function (c, opts) {
      var btn = buildButton({
        href: c.href || '#', label: c.label, icon: c.icon, variant: c.variant,
        bg: c.bg, color: c.color, radius: c.radius
      }, opts);
      if (opts.editor) btn.addEventListener('click', function (e) { e.preventDefault(); });
      else if (/^https?:/i.test(c.href || '')) { btn.target = '_blank'; btn.rel = 'noopener'; }
      return btn;
    },

    voucher_form: function (c, opts) {
      var form = el('form', 'pr-form');
      form.noValidate = true;
      var userpass = c.mode === 'userpass';

      function field(labelText, type, placeholder, autocomplete) {
        var wrap = el('div', 'pr-field');
        var id = nextId('pr-in');
        var label = el('label', 'pr-label', labelText);
        label.htmlFor = id;
        var input = el('input', 'pr-input');
        input.id = id;
        input.type = type;
        input.placeholder = placeholder || '';
        input.autocomplete = autocomplete;
        input.autocapitalize = 'off';
        input.spellcheck = false;
        input.required = true;
        input.style.borderRadius = num(c.radius, 14) + 'px';
        var err = el('p', 'pr-field-error');
        err.id = id + '-err';
        err.setAttribute('aria-live', 'polite');
        err.style.margin = '0';
        input.setAttribute('aria-describedby', err.id);
        wrap.appendChild(label); wrap.appendChild(input); wrap.appendChild(err);
        form.appendChild(wrap);
        return { input: input, err: err };
      }

      var u = field(userpass ? (c.label || 'Tên đăng nhập') : (c.label || 'Mã truy cập'), 'text', c.placeholder, 'username');
      var p = userpass ? field(c.passLabel || 'Mật khẩu', 'password', '', 'current-password') : null;

      var btn = buildButton({
        submit: true, label: c.btnText || 'Đăng nhập', icon: c.icon || 'login',
        variant: c.variant, bg: c.bg, color: c.color, radius: c.radius
      }, opts);
      form.appendChild(btn);

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!opts.onLogin) return;
        var ok = true;
        [u, p].forEach(function (f) {
          if (!f) return;
          var empty = !f.input.value.trim();
          f.input.setAttribute('aria-invalid', empty ? 'true' : 'false');
          f.err.textContent = empty ? 'Vui lòng nhập ' + (f === p ? 'mật khẩu' : (userpass ? 'tên đăng nhập' : 'mã truy cập')) + '.' : '';
          if (empty && ok) { f.input.focus(); ok = false; }
        });
        if (!ok) return;
        var code = u.input.value.trim();
        opts.onLogin({
          kind: userpass ? 'userpass' : 'voucher',
          username: code,
          password: userpass ? p.input.value : (c.voucherPassword === 'empty' ? '' : code),
          dst: c.targetUrl || '',
          button: btn
        });
      });
      return form;
    },

    divider: function (c) {
      var d = el('div', 'pr-divider' + (c.label ? '' : ' pr-divider--plain'), c.label || '');
      d.setAttribute('role', 'separator');
      d.style.color = c.color || '#94A3B8';
      return d;
    },

    spacer: function (c) {
      var s = el('div');
      s.style.height = num(c.height, 24) + 'px';
      s.setAttribute('aria-hidden', 'true');
      return s;
    }
  };

  function renderElement(c, opts) {
    var wrap = el('div', 'pr-el');
    wrap.dataset.id = c.id;
    wrap.dataset.type = c.type;
    wrap.style.marginBottom = num(c.marginBottom, 16) + 'px';
    var b = builders[c.type];
    if (b) wrap.appendChild(b(c, opts));
    return wrap;
  }

  /**
   * render(root, config, opts)
   *   opts.editor   : true in /admin (disables navigation)
   *   opts.onLogin  : function(payload) — guest page login handler
   *   opts.error    : error string from MikroTik ($(error))
   *   opts.setTitle : update document.title
   */
  function render(root, config, opts) {
    opts = opts || {};
    var p = normalizePage(config.pageSettings);
    root.innerHTML = '';

    var page = el('div', 'pr-page');
    page.style.setProperty('--pr-accent', p.accent);
    page.style.backgroundColor = p.bgColor;
    page.style.backgroundImage = p.bgImage ? 'url("' + String(p.bgImage).replace(/"/g, '%22') + '")' : 'none';

    var overlay = el('div', 'pr-overlay');
    overlay.style.opacity = Math.min(Math.max(p.overlay, 0), 1);
    page.appendChild(overlay);

    var card = el('main', 'pr-card pr-card--' + p.cardStyle);
    card.style.maxWidth = p.maxWidth + 'px';
    if (p.cardStyle !== 'none') card.style.background = 'rgba(' + hexToRgb(p.cardColor) + ', ' + p.cardOpacity + ')';
    if (opts.editor) card.style.animation = 'none';

    if (opts.error) {
      var alert = el('div', 'pr-alert');
      alert.setAttribute('role', 'alert');
      alert.appendChild(icon('alert'));
      alert.appendChild(el('span', null, opts.error));
      card.appendChild(alert);
    }

    (config.elements || []).forEach(function (c) { card.appendChild(renderElement(c, opts)); });

    page.appendChild(card);
    root.appendChild(page);
    if (opts.setTitle) document.title = p.title;
    return { page: page, card: card };
  }

  function showStatus(card, title, message, iconName) {
    card.innerHTML = '';
    var box = el('div', 'pr-status');
    box.setAttribute('role', 'status');
    box.setAttribute('aria-live', 'polite');
    var pulse = el('div', 'pr-pulse');
    pulse.appendChild(icon(iconName || 'wifi'));
    box.appendChild(pulse);
    box.appendChild(el('h2', null, title));
    box.appendChild(el('p', null, message));
    card.appendChild(box);
  }

  global.PortalRender = {
    render: render,
    showStatus: showStatus,
    setLoading: setLoading,
    normalizePage: normalizePage,
    icon: icon,
    ICONS: ICONS
  };
})(window);

