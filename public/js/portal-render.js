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
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
    map: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    star: '<path d="M11.48 3.5a.56.56 0 0 1 1.04 0l2.13 5.11a.56.56 0 0 0 .47.34l5.52.44c.5.04.7.66.32.99l-4.2 3.6a.56.56 0 0 0-.18.56l1.28 5.38a.56.56 0 0 1-.84.61l-4.72-2.88a.56.56 0 0 0-.59 0l-4.72 2.88a.56.56 0 0 1-.84-.61l1.28-5.38a.56.56 0 0 0-.18-.56l-4.2-3.6a.56.56 0 0 1 .32-.99l5.52-.44a.56.56 0 0 0 .47-.34Z"/>',
    alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    scroll: '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
    video: '<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    volumeOff: '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><line x1="22" x2="16" y1="9" y2="15"/><line x1="16" x2="22" y1="9" y2="15"/>',
    volumeOn: '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.364 18.364a9 9 0 0 0 0-12.728"/>'
  };

  var activeCleanup = null;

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

  function normalizeGate(g) {
    g = g || {};
    var mode = ['none', 'countdown', 'scroll', 'video'].indexOf(g.mode) >= 0 ? g.mode : 'none';
    return {
      mode: mode,
      countdownSeconds: Math.max(3, Math.min(120, Math.round(num(g.countdownSeconds, 10)))),
      videoReq: g.videoReq === 'seconds' ? 'seconds' : 'full',
      videoSeconds: Math.max(3, Math.min(300, Math.round(num(g.videoSeconds, 15)))),
      targetUrl: g.targetUrl || ''
    };
  }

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
      maxWidth: num(p.maxWidth, 420),
      authGate: normalizeGate(p.authGate)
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

    video: function (c, opts) {
      var h = num(c.height, 210);
      var rad = num(c.radius, 16);
      if (!c.src) {
        var empty = el('div', 'pr-video-empty');
        empty.style.height = h + 'px';
        empty.style.borderRadius = rad + 'px';
        var ring = el('div', 'pr-video-empty-ring');
        ring.appendChild(icon('video'));
        empty.appendChild(ring);
        empty.appendChild(el('span', null, 'Chưa có file video — bấm để tải video lên'));
        return empty;
      }
      var wrap = el('div', 'pr-video-wrap');
      wrap.style.borderRadius = rad + 'px';
      var v = el('video', 'pr-video');
      v.src = c.src;
      v.poster = c.poster || '/assets/quiet-signal-poster.png';
      v.style.height = h + 'px';
      v.style.borderRadius = rad + 'px';
      v.style.objectFit = c.fit || 'cover';
      v.playsInline = true;
      v.setAttribute('playsinline', '');
      v.setAttribute('webkit-playsinline', '');
      v.controls = c.controls !== false;
      v.muted = c.muted !== false;
      if (c.autoplay !== false && !opts.editor) {
        v.autoplay = true;
      }
      wrap.appendChild(v);

      // Accessible 44x44 floating sound toggle button for guest portal
      if (!opts.editor) {
        var soundBtn = el('button', 'pr-video-sound');
        soundBtn.type = 'button';
        function syncSoundBtn() {
          soundBtn.innerHTML = '';
          soundBtn.appendChild(icon(v.muted ? 'volumeOff' : 'volumeOn'));
          soundBtn.appendChild(el('span', null, v.muted ? 'Bật tiếng' : 'Đang bật tiếng'));
          soundBtn.setAttribute('aria-label', v.muted ? 'Bật âm thanh video' : 'Tắt âm thanh video');
        }
        syncSoundBtn();
        soundBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          v.muted = !v.muted;
          if (!v.muted && v.paused) {
            var p = v.play();
            if (p && p.catch) p.catch(function () {});
          }
          syncSoundBtn();
        });
        v.addEventListener('volumechange', syncSoundBtn);
        wrap.appendChild(soundBtn);
      }
      return wrap;
    },

    login_button: function (c, opts) {
      var btn = buildButton(c, opts);
      btn.dataset.loginBtn = 'true';
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        if (btn.dataset.gateLocked === 'true') return;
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
      if (opts.editor) {
        btn.addEventListener('click', function (e) { e.preventDefault(); });
      } else {
        var targetHref = (c.href || '').trim();
        var shouldConnect = c.connectWifi !== false && /^https?:/i.test(targetHref);
        if (shouldConnect) {
          btn.dataset.loginBtn = 'true';
        }
        btn.addEventListener('click', function (e) {
          if (shouldConnect) {
            e.preventDefault();
            if (btn.dataset.gateLocked === 'true') return;
            if (opts.onLogin) {
              opts.onLogin({
                kind: 'trial',
                dst: targetHref,
                button: btn
              });
            } else {
              window.location.href = targetHref;
            }
          } else if (/^https?:/i.test(targetHref)) {
            btn.target = '_blank';
            btn.rel = 'noopener';
          }
        });
      }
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
   * Sets up the Auth Gate status bar and automatic login triggers.
   */
  function setupAuthGate(card, config, p, opts) {
    var gate = p.authGate;
    if (!gate || gate.mode === 'none') return null;

    var box = el('div', 'pr-gate');
    box.setAttribute('role', 'status');
    box.setAttribute('aria-live', 'polite');

    var labelTxt = el('span', null, '');
    var numTxt = el('span', 'pr-gate-num', '');
    box.appendChild(labelTxt);
    box.appendChild(numTxt);
    card.appendChild(box);

    // Lock any primary login buttons until gate completes
    var loginBtns = card.querySelectorAll('[data-login-btn="true"]');
    var loginElCfg = (config.elements || []).filter(function (e) { return e.type === 'login_button'; })[0] || {};
    loginBtns.forEach(function (b) {
      b.dataset.gateLocked = 'true';
      b.disabled = true;
    });

    function triggerAutoConnect() {
      box.classList.add('pr-gate--done');
      labelTxt.textContent = 'Đang kết nối Internet…';
      numTxt.textContent = '';
      loginBtns.forEach(function (b) {
        b.dataset.gateLocked = 'false';
        b.disabled = false;
      });
      if (!opts.editor && opts.onLogin) {
        opts.onLogin({
          kind: loginElCfg.mode === 'account' ? 'account' : 'trial',
          username: loginElCfg.username || '',
          password: loginElCfg.password || '',
          dst: gate.targetUrl || loginElCfg.targetUrl || '',
          button: loginBtns[0] || null
        });
      }
    }

    // Editor preview mode: show concise single-line preview
    if (opts.editor) {
      if (gate.mode === 'countdown') {
        labelTxt.textContent = 'Tự động kết nối sau';
        numTxt.textContent = gate.countdownSeconds + 's';
      } else if (gate.mode === 'scroll') {
        labelTxt.textContent = 'Cuộn xuống cuối trang';
        numTxt.textContent = '0%';
      } else if (gate.mode === 'video') {
        labelTxt.textContent = gate.videoReq === 'seconds' ? 'Xem video để kết nối' : 'Xem hết video';
        numTxt.textContent = gate.videoReq === 'seconds' ? gate.videoSeconds + 's' : '0%';
      }
      return null;
    }

    // Live Guest Mode execution
    if (gate.mode === 'countdown') {
      var rem = gate.countdownSeconds;
      labelTxt.textContent = 'Tự động kết nối sau';
      numTxt.textContent = rem + 's';

      var timer = setInterval(function () {
        rem -= 1;
        if (rem <= 0) {
          clearInterval(timer);
          triggerAutoConnect();
        } else {
          numTxt.textContent = rem + 's';
        }
      }, 1000);

      return function () { clearInterval(timer); };
    }

    if (gate.mode === 'scroll') {
      labelTxt.textContent = 'Cuộn xuống cuối trang';
      numTxt.textContent = '0%';
      var doneScroll = false;

      function checkScroll() {
        if (doneScroll) return;
        var doc = document.documentElement;
        var scrollTop = window.scrollY || doc.scrollTop || 0;
        var maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
        var pct = maxScroll <= 24 ? 100 : Math.min(100, Math.round((scrollTop / (maxScroll - 12)) * 100));
        numTxt.textContent = pct + '%';
        if (pct >= 100) {
          doneScroll = true;
          window.removeEventListener('scroll', checkScroll);
          triggerAutoConnect();
        }
      }

      window.addEventListener('scroll', checkScroll, { passive: true });
      setTimeout(checkScroll, 350);
      return function () { window.removeEventListener('scroll', checkScroll); };
    }

    if (gate.mode === 'video') {
      var videoEl = card.querySelector('video.pr-video');
      if (!videoEl) {
        labelTxt.textContent = 'Đang chuẩn bị kết nối…';
        setTimeout(triggerAutoConnect, 600);
        return null;
      }

      var reqMode = gate.videoReq;
      var reqSecs = gate.videoSeconds;
      labelTxt.textContent = reqMode === 'seconds' ? 'Xem video để kết nối' : 'Xem hết video';
      numTxt.textContent = reqMode === 'seconds' ? reqSecs + 's' : '0%';

      var maxPlayed = 0;
      var doneVideo = false;

      function onSeeking() {
        if (!doneVideo && videoEl.currentTime > maxPlayed + 1.2) {
          videoEl.currentTime = maxPlayed;
        }
      }

      function onTimeUpdate() {
        if (doneVideo) return;
        if (videoEl.currentTime > maxPlayed) maxPlayed = videoEl.currentTime;
        var target = reqMode === 'seconds'
          ? Math.min(reqSecs, videoEl.duration || reqSecs)
          : (videoEl.duration || reqSecs);
        if (!target || target <= 0) return;

        var pct = Math.min(100, Math.round((maxPlayed / target) * 100));
        if (reqMode === 'seconds') {
          var left = Math.max(0, Math.ceil(target - maxPlayed));
          numTxt.textContent = left > 0 ? left + 's' : '0s';
        } else {
          numTxt.textContent = pct + '%';
        }

        if (maxPlayed >= target - 0.25) {
          doneVideo = true;
          triggerAutoConnect();
        }
      }

      function onEnded() {
        if (doneVideo) return;
        doneVideo = true;
        triggerAutoConnect();
      }

      videoEl.addEventListener('seeking', onSeeking);
      videoEl.addEventListener('timeupdate', onTimeUpdate);
      videoEl.addEventListener('ended', onEnded);

      // Attempt autoplay (muted)
      var playPromise = videoEl.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(function () {
          labelTxt.textContent = 'Bấm Phát (▶) video để tự động kết nối Wi-Fi';
        });
      }

      return function () {
        videoEl.removeEventListener('seeking', onSeeking);
        videoEl.removeEventListener('timeupdate', onTimeUpdate);
        videoEl.removeEventListener('ended', onEnded);
      };
    }

    return null;
  }

  /**
   * render(root, config, opts)
   */
  function render(root, config, opts) {
    opts = opts || {};
    if (activeCleanup) {
      try { activeCleanup(); } catch (_) {}
      activeCleanup = null;
    }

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

    activeCleanup = setupAuthGate(card, config, p, opts);

    page.appendChild(card);
    root.appendChild(page);
    if (opts.setTitle) document.title = p.title;
    return { page: page, card: card };
  }

  function showStatus(card, title, message, iconName) {
    if (activeCleanup) {
      try { activeCleanup(); } catch (_) {}
      activeCleanup = null;
    }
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
    normalizeGate: normalizeGate,
    icon: icon,
    ICONS: ICONS
  };
})(window);
