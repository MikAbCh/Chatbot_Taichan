/**
 * WIDGET CHAT TAICHAN T
 * ------------------------------------------------------------------
 * Cara pakai:
 *   <script src="/shared/catalog.js"></script>
 *   <script src="/shared/intent-engine.js"></script>
 *   <script src="/widget/taichan-chat.js"></script>
 *
 * Widget otomatis muncul di pojok kanan bawah. Konfigurasi opsional:
 *   <script>
 *     window.TAICHAN_CONFIG = {
 *       position: 'right',          // 'right' | 'left'
 *       aiEndpoint: '/api/chat',
 *       autoOpenDelay: 4000,        // ms, 0 = jangan auto-open
 *       theme: { brand: '#e4432a' }
 *     };
 *   </script>
 *
 * API publik: window.TaichanChat.open() / close() / toggle() / reset()
 *             window.TaichanChat.sendMessage('halo')
 * ------------------------------------------------------------------
 */
(function () {
  'use strict';

  if (window.__taichanChatMounted) return;
  window.__taichanChatMounted = true;

  var CURRENT_SCRIPT = document.currentScript;

  var CATALOG = window.TaichanCatalog;
  var INTENT = window.TaichanIntentEngine;
  var GUARDRAILS = window.TaichanGuardrails || null;

  if (!CATALOG || !INTENT) {
    console.error('[TaichanChat] Catalog / intent engine belum dimuat. Pastikan shared/catalog.js dan shared/intent-engine.js dimuat sebelum widget.');
    return;
  }

  var engine = INTENT.createEngine(CATALOG);
  var biz = CATALOG.business;

  var DEFAULTS = {
    position: 'right',
    title: biz.name,
    subtitle: 'Online • balas cepat',
    aiEndpoint: '/api/chat',
    storageKey: 'taichan_chat_v1',
    autoOpenDelay: 0,
    maxStoredMessages: 40,
    logoUrl: '',
    theme: {}
  };

  var cfg = Object.assign({}, DEFAULTS, window.TAICHAN_CONFIG || {});
  var theme = Object.assign({
    brand: '#e4432a',
    brandDark: '#b92a16',
    ink: '#1c1512',
    cream: '#fff3e8',
    green: '#1faa59'
  }, cfg.theme || {});

  var LOGO_URL = cfg.logoUrl || (function () {
    try {
      if (CURRENT_SCRIPT && CURRENT_SCRIPT.src) {
        return new URL('../shared/assets/taichan-logo.png', CURRENT_SCRIPT.src).href;
      }
    } catch (err) { /* fallback di bawah */ }
    return '/shared/assets/taichan-logo.png';
  })();

  /* ----------------------------- helpers ----------------------------- */

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function formatText(text) {
    var out = escapeHtml(text);
    out = out.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    out = out.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
    return out.replace(/\n/g, '<br>');
  }

  function money(value) {
    return 'Rp ' + Number(value || 0).toLocaleString('id-ID');
  }

  function waLink(message) {
    var number = String(biz.whatsapp || '').replace(/[^\d]/g, '');
    return 'https://wa.me/' + number + '?text=' + encodeURIComponent(
      message || ('Halo ' + biz.name + ', saya mau tanya menu.')
    );
  }

  function safeStorage() {
    try {
      var key = cfg.storageKey;
      return {
        get: function () { return window.sessionStorage.getItem(key); },
        set: function (value) { window.sessionStorage.setItem(key, value); },
        remove: function () { window.sessionStorage.removeItem(key); }
      };
    } catch (err) {
      return { get: function () { return null; }, set: function () {}, remove: function () {} };
    }
  }

  var storage = safeStorage();
  var sessionId = (function () {
    try {
      var key = cfg.storageKey + '_sid';
      var existing = window.sessionStorage.getItem(key);
      if (existing) return existing;
      var id = 'tc-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
      window.sessionStorage.setItem(key, id);
      return id;
    } catch (err) {
      return 'tc-' + Math.random().toString(36).slice(2);
    }
  })();

  /* ------------------------------- CSS ------------------------------- */

  var CSS = [
    ':host{',
    '--tc-brand:' + theme.brand + ';',
    '--tc-brand-dark:' + theme.brandDark + ';',
    '--tc-ink:' + theme.ink + ';',
    '--tc-cream:' + theme.cream + ';',
    '--tc-green:' + theme.green + ';',
    '--tc-line:#efe3d7;',
    '--tc-muted:#7c6e65;',
    '--tc-logbg:#fdf8f3;',
    'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;',
    'font-size:14px;line-height:1.5;color:var(--tc-ink);',
    'position:relative;z-index:2147483000;',
    '}',
    '*,*::before,*::after{box-sizing:border-box}',
    'button{font-family:inherit}',

    '.tc-launcher{position:fixed;right:22px;bottom:22px;width:60px;height:60px;border:none;border-radius:50%;',
    'background:linear-gradient(145deg,var(--tc-brand),var(--tc-brand-dark));color:#fff;cursor:pointer;',
    'display:flex;align-items:center;justify-content:center;box-shadow:0 12px 30px rgba(180,50,25,.35);',
    'transition:transform .2s ease,box-shadow .2s ease;z-index:2147483001}',
    '.tc-launcher:hover{transform:translateY(-2px) scale(1.04);box-shadow:0 16px 34px rgba(180,50,25,.42)}',
    '.tc-launcher:focus-visible{outline:3px solid rgba(228,67,42,.4);outline-offset:3px}',
    '.tc-launcher svg{width:27px;height:27px}',
    '.tc-launcher::after{content:"";position:absolute;inset:0;border-radius:50%;border:2px solid var(--tc-brand);',
    'animation:tc-ping 2.6s ease-out infinite;pointer-events:none}',
    '.tc-launcher.tc-open::after{animation:none;opacity:0}',

    '.tc-panel{position:fixed;right:22px;bottom:96px;width:382px;height:620px;max-height:calc(100vh - 122px);',
    'display:flex;flex-direction:column;background:#fff;border-radius:20px;overflow:hidden;',
    'box-shadow:0 24px 70px rgba(40,20,10,.24),0 2px 8px rgba(40,20,10,.08);',
    'opacity:0;transform:translateY(18px) scale(.98);transform-origin:bottom right;pointer-events:none;',
    'transition:opacity .22s ease,transform .22s ease;z-index:2147483002}',
    '.tc-panel.is-open{opacity:1;transform:none;pointer-events:auto}',

    '.tc-head{display:flex;align-items:center;gap:11px;padding:11px 14px;',
    'background:linear-gradient(120deg,#231a15 0%,#3a241b 70%,#4a2418 100%);color:#fff;flex-shrink:0}',
    '.tc-brand{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:3px}',
    '.tc-logo{display:block;height:38px;width:auto;max-width:190px;object-fit:contain}',
    '.tc-brand strong{display:block;font-size:16px;font-weight:700;letter-spacing:.2px;line-height:1.2}',
    '.tc-status{display:flex;align-items:center;gap:5px;font-size:11.5px;opacity:.78;line-height:1.2}',
    '@media (max-width:480px){.tc-logo{height:32px}}',
    '.tc-dotlive{width:6px;height:6px;border-radius:50%;background:#4ade80;box-shadow:0 0 0 2px rgba(74,222,128,.25)}',
    '.tc-headbtn{background:rgba(255,255,255,.1);border:none;color:#fff;width:32px;height:32px;border-radius:9px;',
    'display:flex;align-items:center;justify-content:center;cursor:pointer;transition:background .15s;flex-shrink:0}',
    '.tc-headbtn:hover{background:rgba(255,255,255,.22)}',
    '.tc-headbtn svg{width:16px;height:16px}',

    '.tc-log{flex:1;overflow-y:auto;overflow-x:hidden;padding:16px 14px 8px;background:var(--tc-logbg);',
    'display:flex;flex-direction:column;gap:12px;scroll-behavior:smooth;overscroll-behavior:contain}',
    '.tc-log::-webkit-scrollbar{width:6px}',
    '.tc-log::-webkit-scrollbar-thumb{background:#e2d2c4;border-radius:99px}',
    '.tc-log::-webkit-scrollbar-track{background:transparent}',

    '.tc-msg{display:flex;gap:8px;max-width:100%;animation:tc-rise .22s ease both}',
    '.tc-msg.tc-user{justify-content:flex-end}',
    '.tc-ava{width:28px;height:28px;border-radius:50%;background:var(--tc-cream);display:flex;align-items:center;',
    'justify-content:center;font-size:15px;flex-shrink:0;margin-top:2px;border:1px solid #f3e2d4}',
    '.tc-body{max-width:84%;min-width:0}',
    '.tc-user .tc-body{max-width:82%}',
    '.tc-bubble{padding:10px 13px;border-radius:4px 15px 15px 15px;background:#fff;border:1px solid var(--tc-line);',
    'font-size:13.6px;line-height:1.55;color:var(--tc-ink);word-wrap:break-word;overflow-wrap:anywhere;',
    'box-shadow:0 1px 2px rgba(60,30,10,.04)}',
    '.tc-bubble strong{font-weight:700}',
    '.tc-bubble a{color:var(--tc-brand-dark)}',
    '.tc-user .tc-bubble{background:linear-gradient(135deg,var(--tc-brand),var(--tc-brand-dark));color:#fff;',
    'border:none;border-radius:15px 4px 15px 15px;box-shadow:0 4px 14px rgba(190,55,25,.25)}',
    '.tc-user .tc-bubble a{color:#fff}',

    '.tc-cards{display:grid;gap:8px;margin-top:8px}',
    '.tc-card{background:#fff;border:1px solid var(--tc-line);border-radius:13px;padding:11px 12px;',
    'box-shadow:0 1px 3px rgba(60,30,10,.05)}',
    '.tc-card-top{display:flex;justify-content:space-between;align-items:baseline;gap:8px}',
    '.tc-card-name{font-size:13.5px;font-weight:700;line-height:1.3}',
    '.tc-card-price{font-size:13px;font-weight:800;color:var(--tc-brand-dark);white-space:nowrap}',
    '.tc-badge{display:inline-block;margin:4px 0 2px;padding:2px 8px;border-radius:99px;background:var(--tc-cream);',
    'color:var(--tc-brand-dark);font-size:10px;font-weight:800;letter-spacing:.5px;text-transform:uppercase}',
    '.tc-card-desc{margin:5px 0 0;font-size:12.3px;color:var(--tc-muted);line-height:1.5}',
    '.tc-card-meta{margin:6px 0 0;font-size:12px;color:#5d514a;line-height:1.45}',
    '.tc-card-meta b{font-weight:600;color:var(--tc-ink)}',

    '.tc-cta{display:inline-flex;align-items:center;gap:7px;margin-top:9px;padding:9px 14px;border-radius:11px;',
    'background:var(--tc-green);color:#fff;font-size:12.8px;font-weight:700;text-decoration:none;',
    'box-shadow:0 4px 14px rgba(31,170,89,.28);transition:transform .15s,box-shadow .15s}',
    '.tc-cta:hover{transform:translateY(-1px);box-shadow:0 6px 18px rgba(31,170,89,.36)}',
    '.tc-cta svg{width:14px;height:14px}',

    '.tc-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px}',
    '.tc-chip{border:1px solid rgba(228,67,42,.45);background:#fff;color:var(--tc-brand-dark);',
    'border-radius:99px;padding:6px 11px;font-size:12.2px;font-weight:600;cursor:pointer;transition:all .15s;line-height:1.2}',
    '.tc-chip:hover{background:var(--tc-brand);border-color:var(--tc-brand);color:#fff}',

    '.tc-typing .tc-bubble{display:flex;align-items:center;gap:4px;padding:12px 14px}',
    '.tc-typing span{width:6px;height:6px;border-radius:50%;background:#bfae9f;animation:tc-bounce 1.2s infinite ease-in-out}',
    '.tc-typing span:nth-child(2){animation-delay:.15s}',
    '.tc-typing span:nth-child(3){animation-delay:.3s}',

    '.tc-form{display:flex;gap:8px;align-items:center;padding:10px 12px;background:#fff;border-top:1px solid var(--tc-line);flex-shrink:0}',
    '.tc-input{flex:1;min-width:0;border:1px solid var(--tc-line);background:#fdfbf9;border-radius:99px;',
    'padding:10px 15px;font-size:13.6px;color:var(--tc-ink);outline:none;transition:border .15s,box-shadow .15s}',
    '.tc-input::placeholder{color:#a99a8e}',
    '.tc-input:focus{border-color:rgba(228,67,42,.55);box-shadow:0 0 0 3px rgba(228,67,42,.11);background:#fff}',
    '.tc-send{width:40px;height:40px;border-radius:50%;border:none;background:linear-gradient(145deg,var(--tc-brand),var(--tc-brand-dark));',
    'color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;',
    'transition:transform .15s,opacity .15s;box-shadow:0 4px 12px rgba(190,55,25,.25)}',
    '.tc-send:hover{transform:scale(1.05)}',
    '.tc-send:disabled{opacity:.45;cursor:not-allowed;transform:none}',
    '.tc-send svg{width:17px;height:17px}',

    '.tc-foot{padding:0 12px 9px;background:#fff;text-align:center;font-size:10.3px;color:#a3948a;letter-spacing:.1px;flex-shrink:0}',

    '@keyframes tc-rise{from{opacity:0;transform:translateY(7px)}to{opacity:1;transform:none}}',
    '@keyframes tc-ping{0%{transform:scale(1);opacity:.55}70%,100%{transform:scale(1.55);opacity:0}}',
    '@keyframes tc-bounce{0%,60%,100%{transform:translateY(0);opacity:.5}30%{transform:translateY(-4px);opacity:1}}',

    '@media (max-width:480px){',
    '.tc-panel{right:0;bottom:0;left:0;width:auto;height:100%;height:100dvh;max-height:none;border-radius:0}',
    '.tc-launcher{right:16px;bottom:16px;width:56px;height:56px}',
    '.tc-body{max-width:88%}',
    '}',
    '@media (prefers-reduced-motion:reduce){',
    '.tc-msg{animation:none}.tc-launcher::after{animation:none}.tc-typing span{animation:none}',
    '.tc-panel,.tc-launcher,.tc-cta,.tc-chip,.tc-send{transition:none}',
    '}',

    '.tc-panel.tc-left{right:auto;left:22px;transform-origin:bottom left}',
    '.tc-launcher.tc-left{right:auto;left:22px}',
    '@media (max-width:480px){.tc-panel.tc-left{left:0}.tc-launcher.tc-left{left:16px}}'
  ].join('\n');

  /* ------------------------------ markup ----------------------------- */

  var iconChat = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9.9 9.9 0 0 1-3.2-.6L3 21l1.7-5.2A8.4 8.4 0 0 1 3.6 11 8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5Z"/></svg>';
  var iconSend = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>';
  var iconClose = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
  var iconReset = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>';
  var iconWa = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.5 15.2L2 22l4.9-1.4A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.2 1.2-1.7 1.2-.5.1-1 .1-1.7-.1a11 11 0 0 1-4-2.5 9.6 9.6 0 0 1-2-3.1c-.2-.6-.2-1.1 0-1.6.1-.3.5-.7.8-.9.2-.1.5-.1.7-.1h.4c.2 0 .3.1.4.4l.7 1.6c.1.2 0 .4-.1.5l-.5.6c-.1.2-.2.3 0 .6a7 7 0 0 0 3.1 2.7c.3.1.4.1.6-.1l.7-.8c.2-.2.3-.2.5-.1l1.6.8c.3.1.4.2.4.3v.6Z"/></svg>';

  var host = document.createElement('div');
  host.id = 'taichan-chat-root';
  document.body.appendChild(host);

  var shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = [
    '<style>' + CSS + '</style>',
    '<button class="tc-launcher' + (cfg.position === 'left' ? ' tc-left' : '') + '" type="button" aria-label="' + escapeHtml('Buka chat ' + cfg.title) + '" aria-expanded="false">' + iconChat + '</button>',
    '<section class="tc-panel' + (cfg.position === 'left' ? ' tc-left' : '') + '" role="dialog" aria-modal="false" aria-label="' + escapeHtml('Chat ' + cfg.title) + '" aria-hidden="true">',
    '  <header class="tc-head">',
    '    <div class="tc-brand">',
    '      <img class="tc-logo" src="' + escapeHtml(LOGO_URL) + '" alt="' + escapeHtml(cfg.title) + '" />',
    '      <span class="tc-status"><i class="tc-dotlive"></i>' + escapeHtml(cfg.subtitle) + '</span>',
    '    </div>',
    '    <button class="tc-headbtn tc-reset" type="button" title="Mulai percakapan baru" aria-label="Mulai percakapan baru">' + iconReset + '</button>',
    '    <button class="tc-headbtn tc-close" type="button" title="Tutup chat" aria-label="Tutup chat">' + iconClose + '</button>',
    '  </header>',
    '  <div class="tc-log" role="log" aria-live="polite" aria-relevant="additions"></div>',
    '  <form class="tc-form" novalidate>',
    '    <input class="tc-input" type="text" maxlength="500" placeholder="Tulis pertanyaan…" aria-label="Tulis pertanyaan" autocomplete="off" />',
    '    <button class="tc-send" type="submit" aria-label="Kirim pesan">' + iconSend + '</button>',
    '  </form>',
    '  <div class="tc-foot">Asisten otomatis • Pesanan diproses via WhatsApp</div>',
    '</section>'
  ].join('\n');

  var launcher = shadow.querySelector('.tc-launcher');
  var panel = shadow.querySelector('.tc-panel');
  var log = shadow.querySelector('.tc-log');
  var form = shadow.querySelector('.tc-form');
  var input = shadow.querySelector('.tc-input');
  var sendBtn = shadow.querySelector('.tc-send');

  var logoImg = shadow.querySelector('.tc-logo');
  if (logoImg) {
    logoImg.addEventListener('error', function () {
      if (!logoImg.parentNode) return;
      var fallback = document.createElement('strong');
      fallback.textContent = cfg.title;
      fallback.setAttribute('aria-hidden', 'false');
      logoImg.parentNode.replaceChild(fallback, logoImg);
    });
  }

  /* ------------------------------ state ------------------------------ */

  var state = [];
  var busy = false;
  var typingEl = null;

  function productById(id) {
    return (CATALOG.products || []).filter(function (p) { return p.id === id; })[0] || null;
  }

  function persist() {
    try {
      storage.set(JSON.stringify(state.slice(-cfg.maxStoredMessages)));
    } catch (err) { /* storage penuh / private mode */ }
  }

  function scrollToBottom() {
    requestAnimationFrame(function () { log.scrollTop = log.scrollHeight; });
  }

  function clearChips() {
    Array.prototype.forEach.call(log.querySelectorAll('.tc-chips'), function (node) {
      node.parentNode.removeChild(node);
    });
  }

  /* ---------------------------- rendering ---------------------------- */

  function cardHtml(product) {
    return [
      '<div class="tc-card">',
      '  <div class="tc-card-top">',
      '    <span class="tc-card-name">' + escapeHtml(product.name) + '</span>',
      '    <span class="tc-card-price">' + money(product.price) + '</span>',
      '  </div>',
      product.badge ? '  <span class="tc-badge">' + escapeHtml(product.badge) + '</span>' : '',
      '  <p class="tc-card-desc">' + escapeHtml(product.description || '') + '</p>',
      '  <p class="tc-card-meta"><b>Isi:</b> ' + escapeHtml(product.contents || '') + '</p>',
      '</div>'
    ].join('');
  }

  function buildMessage(desc) {
    var wrap = document.createElement('div');
    wrap.className = 'tc-msg ' + (desc.role === 'user' ? 'tc-user' : 'tc-bot');

    if (desc.role === 'user') {
      wrap.innerHTML = '<div class="tc-body"><div class="tc-bubble">' + formatText(desc.text) + '</div></div>';
      return wrap;
    }

    var body = document.createElement('div');
    body.className = 'tc-body';
    body.innerHTML = '<div class="tc-bubble">' + formatText(desc.text) + '</div>';

    var products = (desc.productIds || []).map(productById).filter(Boolean);
    if (products.length) {
      var cards = document.createElement('div');
      cards.className = 'tc-cards';
      cards.innerHTML = products.map(cardHtml).join('');
      body.appendChild(cards);
    }

    if (desc.cta && desc.cta.url) {
      var cta = document.createElement('a');
      cta.className = 'tc-cta';
      cta.href = desc.cta.url;
      cta.target = '_blank';
      cta.rel = 'noopener noreferrer';
      cta.innerHTML = iconWa + '<span>' + escapeHtml(desc.cta.label || 'Buka') + '</span>';
      body.appendChild(cta);
    }

    if (desc.quickReplies && desc.quickReplies.length) {
      var chips = document.createElement('div');
      chips.className = 'tc-chips';
      desc.quickReplies.forEach(function (label) {
        var chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'tc-chip';
        chip.textContent = label;
        chip.addEventListener('click', function () { sendMessage(label); });
        chips.appendChild(chip);
      });
      body.appendChild(chips);
    }

    wrap.innerHTML = '<div class="tc-ava" aria-hidden="true">🍢</div>';
    wrap.appendChild(body);
    return wrap;
  }

  function pushMessage(desc) {
    state.push(desc);
    log.appendChild(buildMessage(desc));
    scrollToBottom();
  }

  function addUser(text) {
    clearChips();
    pushMessage({ role: 'user', text: text });
    persist();
  }

  function addBot(reply) {
    pushMessage({
      role: 'bot',
      text: reply.text || '',
      productIds: reply.productIds || (reply.products || []).map(function (p) { return p.id; }),
      quickReplies: reply.quickReplies || [],
      cta: reply.cta || null
    });
    persist();
  }

  function showTyping() {
    if (typingEl) return typingEl;
    typingEl = document.createElement('div');
    typingEl.className = 'tc-msg tc-bot tc-typing';
    typingEl.innerHTML = '<div class="tc-ava" aria-hidden="true">🍢</div><div class="tc-bubble" aria-label="Asisten sedang mengetik"><span></span><span></span><span></span></div>';
    log.appendChild(typingEl);
    scrollToBottom();
    return typingEl;
  }

  function hideTyping() {
    if (typingEl && typingEl.parentNode) typingEl.parentNode.removeChild(typingEl);
    typingEl = null;
  }

  /* ------------------------------- AI -------------------------------- */

  function fallbackReply() {
    return {
      text:
        'Maaf kak, asisten AI sedang tidak bisa dihubungi 🙏\n' +
        'Silakan coba lagi sebentar lagi, atau langsung chat admin untuk dibantu.\n\n' +
        'Saya tetap bisa bantu info menu, harga, level pedas, pengiriman, dan cara pesan.',
      quickReplies: ['Lihat menu', 'Cara pesan', 'Hubungi admin'],
      cta: { label: 'Chat admin di WhatsApp', url: waLink('Halo admin ' + biz.name + ', saya butuh bantuan.') }
    };
  }

  function buildAIMessages() {
    var history = state
      .filter(function (m) { return m && m.text; })
      .slice(-10)
      .map(function (m) {
        return { role: m.role === 'user' ? 'user' : 'assistant', content: String(m.text) };
      });

    // Riwayat Gemini harus dimulai dari pesan pelanggan.
    while (history.length && history[0].role === 'assistant') history.shift();
    return history;
  }

  function askAI() {
    busy = true;
    sendBtn.disabled = true;
    showTyping();

    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = setTimeout(function () { if (controller) controller.abort(); }, 15000);

    fetch(cfg.aiEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: buildAIMessages(), sessionId: sessionId }),
      signal: controller ? controller.signal : undefined
    })
      .then(function (response) {
        return response.json()
          .catch(function () { return null; })
          .then(function (data) { return { ok: response.ok, data: data }; });
      })
      .then(function (result) {
        clearTimeout(timer);
        hideTyping();

        var replyText = result.ok && result.data && typeof result.data.reply === 'string'
          ? result.data.reply.trim()
          : '';

        if (replyText) {
          addBot({
            text: replyText,
            quickReplies: ['Lihat menu', 'Cara pesan', 'Hubungi admin'],
            cta: null,
            source: 'ai'
          });
        } else {
          addBot(fallbackReply());
        }
      })
      .catch(function () {
        clearTimeout(timer);
        hideTyping();
        addBot(fallbackReply());
      })
      .then(function () {
        busy = false;
        sendBtn.disabled = false;
        scrollToBottom();
      });
  }

  /* ----------------------------- messaging --------------------------- */

  function sendMessage(raw) {
    var text = String(raw == null ? '' : raw).trim();
    if (!text || busy) return;

    addUser(text);

    var ruleReply = engine.respond(text);
    if (ruleReply) {
      busy = true;
      sendBtn.disabled = true;
      showTyping();
      var delay = 320 + Math.min(900, text.length * 16) + Math.random() * 260;
      setTimeout(function () {
        hideTyping();
        addBot(ruleReply);
        busy = false;
        sendBtn.disabled = false;
        scrollToBottom();
      }, delay);
      return;
    }

    // Guardrail lokal (opsional): tolak topik di luar bisnis tanpa memanggil AI.
    if (GUARDRAILS && GUARDRAILS.checkMessage) {
      var guard = GUARDRAILS.checkMessage(text);
      if (!guard.allowed) {
        busy = true;
        sendBtn.disabled = true;
        showTyping();
        setTimeout(function () {
          hideTyping();
          addBot({
            text: GUARDRAILS.refusalMessage(biz.name),
            quickReplies: ['Lihat menu', 'Cara pesan', 'Hubungi admin'],
            cta: null,
            source: 'guardrail'
          });
          busy = false;
          sendBtn.disabled = false;
          scrollToBottom();
        }, 420);
        return;
      }
    }

    askAI();
  }

  /* ------------------------------ history ---------------------------- */

  function restore() {
    var raw = storage.get();
    if (!raw) return false;
    try {
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed) || !parsed.length) return false;
      var restored = parsed.filter(function (m) {
        return m && (m.role === 'user' || m.role === 'bot') && typeof m.text === 'string';
      });
      if (!restored.length) return false;
      restored.forEach(function (m) {
        state.push(m);
        log.appendChild(buildMessage(m));
      });
      scrollToBottom();
      return true;
    } catch (err) {
      storage.remove();
      return false;
    }
  }

  function greet() {
    addBot(engine.welcome());
  }

  function reset() {
    state = [];
    busy = false;
    hideTyping();
    clearChips();
    log.innerHTML = '';
    storage.remove();
    greet();
    sendBtn.disabled = false;
    scrollToBottom();
  }

  /* --------------------------- open / close -------------------------- */

  function open() {
    panel.classList.add('is-open');
    panel.setAttribute('aria-hidden', 'false');
    launcher.setAttribute('aria-expanded', 'true');
    launcher.classList.add('tc-open');
    scrollToBottom();
    if (window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
      setTimeout(function () { input.focus(); }, 230);
    }
  }

  function close() {
    panel.classList.remove('is-open');
    panel.setAttribute('aria-hidden', 'true');
    launcher.setAttribute('aria-expanded', 'false');
    launcher.classList.remove('tc-open');
    if (launcher.focus) launcher.focus();
  }

  function toggle() {
    if (panel.classList.contains('is-open')) close();
    else open();
  }

  /* ------------------------------ events ----------------------------- */

  launcher.addEventListener('click', toggle);
  shadow.querySelector('.tc-close').addEventListener('click', close);
  shadow.querySelector('.tc-reset').addEventListener('click', reset);

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var value = input.value;
    input.value = '';
    sendMessage(value);
  });

  input.addEventListener('keydown', function (event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      form.requestSubmit ? form.requestSubmit() : sendMessage(input.value);
      input.value = '';
    }
  });

  panel.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') close();
  });

  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!target || !target.closest) return;
    var trigger = target.closest('[data-taichan-chat-open]');
    if (trigger) {
      event.preventDefault();
      open();
    }
  });

  /* ------------------------------- init ------------------------------ */

  if (!restore()) greet();

  window.TaichanChat = {
    open: open,
    close: close,
    toggle: toggle,
    reset: reset,
    sendMessage: sendMessage,
    catalog: CATALOG,
    version: '1.0.0'
  };

  if (cfg.autoOpenDelay > 0) {
    var autoKey = cfg.storageKey + '_autoopened';
    var alreadyOpened = false;
    try { alreadyOpened = window.sessionStorage.getItem(autoKey) === '1'; } catch (err) {}
    if (!alreadyOpened) {
      setTimeout(function () {
        open();
        try { window.sessionStorage.setItem(autoKey, '1'); } catch (err) {}
      }, cfg.autoOpenDelay);
    }
  }
})();
