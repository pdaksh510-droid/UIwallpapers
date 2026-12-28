/* ==========================================================
   UIwallpapers — Login & Sign Up Interactive Engine
   Live Wallpaper Showcase + Accessible Client-Side Demo Auth
   ========================================================== */

(function () {
  'use strict';

  const STORAGE = {
    theme: 'prismwall_theme_v1',
    users: 'uiwallpapers_users_v1',
    session: 'uiwallpapers_session_v1',
    remember: 'uiwallpapers_remember_v1',
  };

  const DEMO_CRED = {
    name: 'Alex Rivera',
    username: 'alexwalls',
    email: 'alex@uiwallpapers.app',
    pass: 'Prism!2026',
    vibes: ['AMOLED Dark', 'Space', 'Minimal'],
  };

  const SHOWCASE_IDS = ['3408744', '3075993', '1252890', '2387793', '2662116', '1287145'];

  const FALLBACK_SLIDES = [
    {
      id: '3408744',
      title: 'Arctic Aurora Peaks',
      category: 'space',
      orientation: 'desktop',
      width: 3840,
      height: 2458,
      avgColor: '#1b4958',
      preview: 'https://images.pexels.com/photos/3408744/pexels-photo-3408744.jpeg?auto=compress&cs=tinysrgb&w=1600',
    },
    {
      id: '3075993',
      title: 'Cyberpunk Neon Bridge',
      category: 'cyberpunk',
      orientation: 'desktop',
      width: 3840,
      height: 2573,
      avgColor: '#301d4f',
      preview: 'https://images.pexels.com/photos/3075993/pexels-photo-3075993.jpeg?auto=compress&cs=tinysrgb&w=1600',
    },
    {
      id: '1252890',
      title: 'Cosmic Nebula Galaxy',
      category: 'space',
      orientation: 'desktop',
      width: 3840,
      height: 2150,
      avgColor: '#301b4e',
      preview: 'https://images.pexels.com/photos/1252890/pexels-photo-1252890.jpeg?auto=compress&cs=tinysrgb&w=1600',
    },
  ];

  const POLICY_CONTENT = {
    terms: {
      title: 'Terms of Use (Demo)',
      html: `
        <p><strong>UIwallpapers</strong> is running in client-side preview mode. Accounts created on this screen are stored locally inside your browser's storage so you can test the full sign-up, login, and profile experience.</p>
        <p>Wallpaper photography displayed in the gallery is curated for personal desktop and mobile use.</p>
      `,
    },
    privacy: {
      title: 'Privacy Policy (Demo)',
      html: `
        <p>Your account details, password hash, favorite styles, and session stay strictly on this device in <code>localStorage</code>. Nothing is sent to an external server.</p>
        <p>Signing out clears the active session; clearing your browser site data removes local demo accounts completely.</p>
      `,
    },
  };

  /* -------------------- DOM Refs -------------------- */
  const $ = (id) => document.getElementById(id);

  const el = {
    showcasePanel: document.querySelector('.showcase-panel'),
    showcaseImgA: $('showcaseImgA'),
    showcaseImgB: $('showcaseImgB'),
    lockOverlayToggle: $('lockOverlayToggle'),
    showcaseLockDate: $('showcaseLockDate'),
    showcaseLockClock: $('showcaseLockClock'),
    showcaseCategory: $('showcaseCategory'),
    creditSwatch: $('creditSwatch'),
    creditTitle: $('creditTitle'),
    creditMeta: $('creditMeta'),
    slideDots: $('slideDots'),
    prevSlideBtn: $('prevSlideBtn'),
    nextSlideBtn: $('nextSlideBtn'),
    themeToggle: $('themeToggle'),
    authCard: $('authCard'),
    modeSwitch: $('modeSwitch'),
    formBanner: $('formBanner'),
    loginView: $('loginView'),
    signupView: $('signupView'),
    forgotView: $('forgotView'),
    welcomeView: $('welcomeView'),
    // Login
    loginForm: $('loginForm'),
    loginEmail: $('loginEmail'),
    loginPassword: $('loginPassword'),
    loginEmailErr: $('loginEmailErr'),
    loginPasswordErr: $('loginPasswordErr'),
    rememberMe: $('rememberMe'),
    fillDemoBtn: $('fillDemoBtn'),
    loginSubmitBtn: $('loginSubmitBtn'),
    openForgotBtn: $('openForgotBtn'),
    // Signup
    signupForm: $('signupForm'),
    signupName: $('signupName'),
    signupUsername: $('signupUsername'),
    signupEmail: $('signupEmail'),
    signupPassword: $('signupPassword'),
    signupConfirm: $('signupConfirm'),
    signupNameErr: $('signupNameErr'),
    signupUsernameErr: $('signupUsernameErr'),
    signupEmailErr: $('signupEmailErr'),
    signupPasswordErr: $('signupPasswordErr'),
    signupConfirmErr: $('signupConfirmErr'),
    handleStatus: $('handleStatus'),
    strengthBox: $('strengthBox'),
    strengthLabel: $('strengthLabel'),
    strengthRules: $('strengthRules'),
    vibeChips: $('vibeChips'),
    vibeCount: $('vibeCount'),
    acceptTerms: $('acceptTerms'),
    termsErr: $('termsErr'),
    signupSubmitBtn: $('signupSubmitBtn'),
    // Forgot
    forgotForm: $('forgotForm'),
    forgotEmail: $('forgotEmail'),
    forgotEmailErr: $('forgotEmailErr'),
    forgotSubmitBtn: $('forgotSubmitBtn'),
    resetSentCard: $('resetSentCard'),
    resetSentText: $('resetSentText'),
    // Welcome
    welcomeAvatar: $('welcomeAvatar'),
    welcomeTitle: $('welcomeTitle'),
    welcomeSub: $('welcomeSub'),
    welcomeVibes: $('welcomeVibes'),
    signOutBtn: $('signOutBtn'),
    // Policy modal
    policyModal: $('policyModal'),
    policyTitle: $('policyTitle'),
    policyBody: $('policyBody'),
    closePolicyBtn: $('closePolicyBtn'),
    toastHost: $('toastHost'),
  };

  /* -------------------- State -------------------- */
  let slides = [];
  let slideIdx = 0;
  let activeLayer = 'A';
  let slideTimer = null;
  let selectedVibes = [];
  let currentView = 'login';

  const FB = window.UIW_FIREBASE || null;
  const USE_FB = Boolean(FB && FB.isReady());

  function isLiveBackend() {
    return Boolean(FB && FB.isReady());
  }

  /* -------------------- Storage Helpers -------------------- */
  function safeLoad(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function safeSave(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore quota errors
    }
  }

  function safeRemove(key) {
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore
    }
  }

  // SHA-256 via Web Crypto when available, safe deterministic fallback for file://
  async function hashPassword(plain) {
    if (window.crypto && window.crypto.subtle && window.TextEncoder) {
      try {
        const buf = new TextEncoder().encode(`uiw_v1:${plain}`);
        const digest = await window.crypto.subtle.digest('SHA-256', buf);
        return Array.from(new Uint8Array(digest))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
      } catch {
        // Fall through
      }
    }
    let h = 5381;
    const s = `uiw_v1:${plain}`;
    for (let i = 0; i < s.length; i++) {
      h = ((h << 5) + h) ^ s.charCodeAt(i);
    }
    return `fb_${(h >>> 0).toString(16)}`;
  }

  function getUsers() {
    return safeLoad(STORAGE.users, []);
  }

  function getSession() {
    return safeLoad(STORAGE.session, null) || (() => {
      try {
        const raw = sessionStorage.getItem(STORAGE.session);
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    })();
  }

  function saveSession(user, remember = true) {
    const payload = {
      id: user.id,
      name: user.name,
      username: user.username,
      email: user.email,
      provider: user.provider || 'email',
      vibes: user.vibes || [],
      signedInAt: Date.now(),
    };
    if (remember) {
      safeSave(STORAGE.session, payload);
      try { sessionStorage.removeItem(STORAGE.session); } catch {}
    } else {
      safeRemove(STORAGE.session);
      try { sessionStorage.setItem(STORAGE.session, JSON.stringify(payload)); } catch {}
    }
    safeSave(STORAGE.remember, remember);
    return payload;
  }

  function clearSession() {
    safeRemove(STORAGE.session);
    try { sessionStorage.removeItem(STORAGE.session); } catch {}
  }

  async function ensureDemoAccount() {
    const users = getUsers();
    const exists = users.some((u) => u.email === DEMO_CRED.email);
    if (!exists) {
      const passwordHash = await hashPassword(DEMO_CRED.pass);
      users.push({
        id: 'usr_demo_alex',
        name: DEMO_CRED.name,
        username: DEMO_CRED.username,
        email: DEMO_CRED.email,
        passwordHash,
        vibes: DEMO_CRED.vibes,
        createdAt: Date.now(),
      });
      safeSave(STORAGE.users, users);
    }
  }

  /* -------------------- Theme & Dynamic Accent -------------------- */
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    safeSave(STORAGE.theme, theme);
  }

  function hexToRgb(hex) {
    if (!hex) return null;
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return null;
    const n = parseInt(clean, 16);
    if (Number.isNaN(n)) return null;
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function applyAccent(hex) {
    const rgb = hexToRgb(hex);
    if (!rgb) return;
    const luma = 0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b;
    const boost = luma < 85 ? 1.55 : luma > 210 ? 0.8 : 1.1;
    const r = Math.min(255, Math.round(rgb.r * boost + (luma < 65 ? 52 : 0)));
    const g = Math.min(255, Math.round(rgb.g * boost + (luma < 65 ? 46 : 0)));
    const b = Math.min(255, Math.round(rgb.b * boost + (luma < 65 ? 70 : 0)));
    // Blend luminance with --accent-2 (#38bdf8, luma ~159) for button/tab contrast
    const effLuma = (0.299 * r + 0.587 * g + 0.114 * b + 159) / 2;
    const onAccent = effLuma < 142 ? '#f8fafc' : '#0b0c12';
    document.documentElement.style.setProperty('--accent', `rgb(${r}, ${g}, ${b})`);
    document.documentElement.style.setProperty('--accent-rgb', `${r}, ${g}, ${b}`);
    document.documentElement.style.setProperty('--on-accent', onAccent);
  }

  /* -------------------- Toast & Banner -------------------- */
  function toast(message, icon = '') {
    const node = document.createElement('div');
    node.className = 'toast';
    node.innerHTML = icon
      ? `<span>${escapeHtml(icon)}</span><span>${escapeHtml(message)}</span>`
      : `<span>${escapeHtml(message)}</span>`;
    el.toastHost.appendChild(node);
    setTimeout(() => {
      node.classList.add('out');
      setTimeout(() => node.remove(), 200);
    }, 2600);
  }

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, (m) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[m]));
  }

  function showBanner(msg, kind = 'error') {
    el.formBanner.textContent = msg;
    el.formBanner.className = `form-banner ${kind}`;
    el.formBanner.classList.remove('hidden');
  }

  function hideBanner() {
    el.formBanner.classList.add('hidden');
    el.formBanner.textContent = '';
  }

  function shakeCard() {
    el.authCard.classList.remove('shake');
    void el.authCard.offsetWidth;
    el.authCard.classList.add('shake');
  }

  /* -------------------- Showcase Carousel -------------------- */
  const EDITORIAL_HERO_SLIDE = {
    id: 'editorial_hero',
    title: 'Alpine Prism Study',
    category: 'featured',
    orientation: 'mobile',
    width: 1792,
    height: 2400,
    avgColor: '#f48fb1',
    preview: 'auth-hero.jpg',
    thumb: 'auth-hero.jpg',
  };

  function buildSlides() {
    const catalog = Array.isArray(window.CURATED_WALLPAPERS) ? window.CURATED_WALLPAPERS : [];
    const picked = SHOWCASE_IDS
      .map((id) => catalog.find((w) => w.id === id))
      .filter(Boolean);
    slides = [EDITORIAL_HERO_SLIDE, ...(picked.length >= 2 ? picked : FALLBACK_SLIDES)];
  }

  function renderDots() {
    el.slideDots.innerHTML = slides.map((s, i) => `
      <button type="button" class="slide-dot ${i === slideIdx ? 'active' : ''}" role="tab" aria-selected="${i === slideIdx}" aria-label="Show ${escapeHtml(s.title)}" data-idx="${i}"></button>
    `).join('');

    el.slideDots.querySelectorAll('.slide-dot').forEach((dot) => {
      dot.addEventListener('click', () => {
        showSlide(Number(dot.dataset.idx));
        restartSlideTimer();
      });
    });
  }

  function showSlide(index) {
    if (!slides.length) return;
    slideIdx = (index + slides.length) % slides.length;
    const item = slides[slideIdx];
    const nextUrl = item.preview || item.thumb;

    const incoming = activeLayer === 'A' ? el.showcaseImgB : el.showcaseImgA;
    const outgoing = activeLayer === 'A' ? el.showcaseImgA : el.showcaseImgB;
    activeLayer = activeLayer === 'A' ? 'B' : 'A';

    const activate = () => {
      if (incoming.dataset.slideIdx !== String(slideIdx)) return;
      requestAnimationFrame(() => {
        incoming.classList.add('is-active');
        outgoing.classList.remove('is-active');
      });
    };

    incoming.dataset.slideIdx = String(slideIdx);
    incoming.alt = item.title;
    if (incoming.src === nextUrl && incoming.complete && incoming.naturalWidth) {
      activate();
    } else {
      incoming.onload = activate;
      incoming.onerror = activate;
      incoming.src = nextUrl;
      if (incoming.complete && incoming.naturalWidth) activate();
    }

    const catLabel = item.category ? item.category.charAt(0).toUpperCase() + item.category.slice(1) : 'Curated';
    if (el.showcaseCategory) {
      el.showcaseCategory.textContent = `${catLabel} · ${item.orientation === 'mobile' ? 'Mobile' : '4K Desktop'}`;
    }
    if (el.creditTitle) el.creditTitle.textContent = item.title;
    if (el.creditMeta) el.creditMeta.textContent = item.id === 'editorial_hero' ? 'Featured Edition' : `${item.width} × ${item.height}`;
    if (el.creditSwatch) el.creditSwatch.style.background = item.avgColor || '#f48fb1';

    el.slideDots.querySelectorAll('.slide-dot').forEach((d, i) => {
      const act = i === slideIdx;
      d.classList.toggle('active', act);
      d.setAttribute('aria-selected', String(act));
    });
  }

  function restartSlideTimer() {
    clearInterval(slideTimer);
    // Keep the bespoke editorial collage composed on first paint;
    // users can cycle curated artworks cleanly with the arrows or dots.
  }

  function updateClock() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    el.showcaseLockClock.textContent = `${hh}:${mm}`;
    el.showcaseLockDate.textContent = now.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });
  }

  /* -------------------- View Switching -------------------- */
  function setView(view, updateHash = true) {
    currentView = view;
    hideBanner();

    const views = {
      login: el.loginView,
      signup: el.signupView,
      forgot: el.forgotView,
      welcome: el.welcomeView,
    };

    Object.entries(views).forEach(([k, node]) => {
      node.classList.toggle('active', k === view);
    });

    const showTabs = view === 'login' || view === 'signup';
    el.modeSwitch.classList.toggle('hidden', !showTabs);
    el.modeSwitch.classList.toggle('is-signup', view === 'signup');

    el.modeSwitch.querySelectorAll('.mode-tab').forEach((tab) => {
      const act = tab.dataset.view === view;
      tab.classList.toggle('active', act);
      tab.setAttribute('aria-selected', String(act));
    });

    if (view === 'forgot') {
      el.forgotForm.classList.remove('hidden');
      el.resetSentCard.classList.add('hidden');
      el.forgotEmail.value = el.loginEmail.value.includes('@') ? el.loginEmail.value.trim() : '';
      clearFieldState(el.forgotEmail, el.forgotEmailErr);
    }

    if (updateHash && view !== 'welcome') {
      try {
        history.replaceState(null, '', view === 'login' ? '#login' : `#${view}`);
      } catch {
        // Ignore on restricted origins
      }
    }
  }

  /* -------------------- Validation Helpers -------------------- */
  function setFieldError(input, errEl, msg) {
    const shell = input.closest('.input-shell');
    if (shell) {
      shell.classList.add('is-invalid');
      shell.classList.remove('is-valid');
    }
    input.setAttribute('aria-invalid', 'true');
    if (errEl) errEl.textContent = msg;
  }

  function setFieldValid(input, errEl) {
    const shell = input.closest('.input-shell');
    if (shell) {
      shell.classList.remove('is-invalid');
      shell.classList.add('is-valid');
    }
    input.removeAttribute('aria-invalid');
    if (errEl) errEl.textContent = '';
  }

  function clearFieldState(input, errEl) {
    const shell = input.closest('.input-shell');
    if (shell) {
      shell.classList.remove('is-invalid', 'is-valid');
    }
    input.removeAttribute('aria-invalid');
    if (errEl) errEl.textContent = '';
  }

  function isEmail(val) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val);
  }

  function evaluatePassword(pw) {
    const rules = {
      len: pw.length >= 8,
      upper: /[A-Z]/.test(pw),
      num: /\d/.test(pw),
      sym: /[^A-Za-z0-9]/.test(pw),
    };
    const score = Object.values(rules).filter(Boolean).length;
    return { rules, score };
  }

  function updateStrengthUI() {
    const pw = el.signupPassword.value;
    const { rules, score } = evaluatePassword(pw);

    el.strengthBox.setAttribute('data-score', pw ? String(Math.max(1, score)) : '0');
    const labels = ['Password strength', 'Weak', 'Fair', 'Good', 'Strong'];
    el.strengthLabel.textContent = pw ? labels[score] || 'Weak' : labels[0];

    el.strengthRules.querySelectorAll('.rule-chip').forEach((chip) => {
      chip.classList.toggle('met', Boolean(rules[chip.dataset.rule]));
    });
  }

  function checkUsernameLive() {
    const raw = el.signupUsername.value.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '');
    if (raw !== el.signupUsername.value.toLowerCase()) {
      el.signupUsername.value = raw;
    }
    if (!raw) {
      el.handleStatus.classList.add('hidden');
      clearFieldState(el.signupUsername, el.signupUsernameErr);
      return false;
    }
    if (raw.length < 3) {
      el.handleStatus.classList.add('hidden');
      setFieldError(el.signupUsername, el.signupUsernameErr, 'At least 3 characters');
      return false;
    }
    if (isLiveBackend()) {
      el.handleStatus.classList.remove('hidden', 'ok', 'bad');
      el.handleStatus.textContent = '…';
      clearTimeout(checkUsernameLive._t);
      const checkedHandle = raw;
      checkUsernameLive._t = setTimeout(async () => {
        try {
          const avail = await FB.isUsernameAvailable(checkedHandle);
          if (el.signupUsername.value.trim().toLowerCase() !== checkedHandle) return;
          el.handleStatus.classList.remove('hidden', 'ok', 'bad');
          if (!avail) {
            el.handleStatus.textContent = '×';
            el.handleStatus.classList.add('bad');
            setFieldError(el.signupUsername, el.signupUsernameErr, `@${checkedHandle} is already taken`);
          } else {
            el.handleStatus.textContent = '✓';
            el.handleStatus.classList.add('ok');
            setFieldValid(el.signupUsername, el.signupUsernameErr);
          }
        } catch {
          el.handleStatus.classList.add('hidden');
        }
      }, 320);
      return true;
    }
    const taken = getUsers().some((u) => u.username.toLowerCase() === raw);
    el.handleStatus.classList.remove('hidden', 'ok', 'bad');
    if (taken) {
      el.handleStatus.textContent = '×';
      el.handleStatus.classList.add('bad');
      setFieldError(el.signupUsername, el.signupUsernameErr, `@${raw} is already taken`);
      return false;
    }
    el.handleStatus.textContent = '✓';
    el.handleStatus.classList.add('ok');
    setFieldValid(el.signupUsername, el.signupUsernameErr);
    return true;
  }

  function setLoading(btn, isLoading, loadingText) {
    const spinner = btn.querySelector('.btn-spinner');
    const label = btn.querySelector('.btn-label');
    const arrow = btn.querySelector('.btn-arrow');
    if (isLoading) {
      btn.dataset.origLabel = label.textContent;
      label.textContent = loadingText;
      spinner?.classList.remove('hidden');
      arrow?.classList.add('hidden');
      btn.disabled = true;
    } else {
      label.textContent = btn.dataset.origLabel || label.textContent;
      spinner?.classList.add('hidden');
      arrow?.classList.remove('hidden');
      btn.disabled = false;
    }
  }

  function getSafeRedirectTarget() {
    try {
      const params = new URLSearchParams(window.location.search);
      const next = (params.get('next') || '').trim();
      const allowed = new Set(['index.html', 'admin.html']);
      return allowed.has(next) ? next : '';
    } catch {
      return '';
    }
  }

  /* -------------------- Welcome State -------------------- */
  function renderWelcome(session) {
    const redirectTarget = getSafeRedirectTarget();
    if (redirectTarget && currentView !== 'welcome') {
      window.location.replace(redirectTarget);
      return;
    }
    const initials = (session.name || session.username || 'U')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0].toUpperCase())
      .join('');
    if (session.photoURL) {
      el.welcomeAvatar.innerHTML = `<img src="${escapeHtml(session.photoURL)}" alt="${escapeHtml(session.name || 'Avatar')}" style="width:100%;height:100%;border-radius:50%;object-fit:cover;display:block;" />`;
    } else {
      el.welcomeAvatar.textContent = initials || 'UI';
    }
    const firstName = (session.name || session.username || 'Creator').split(/\s+/)[0];
    el.welcomeTitle.textContent = `Welcome, ${firstName}!`;
    el.welcomeSub.textContent = `@${session.username} · ${session.email}`;

    if (session.vibes && session.vibes.length) {
      el.welcomeVibes.innerHTML = session.vibes.map((v) => `<span>${escapeHtml(v)}</span>`).join('');
      el.welcomeVibes.classList.remove('hidden');
    } else {
      el.welcomeVibes.classList.add('hidden');
    }

    setView('welcome', false);
  }

  /* -------------------- Submit Handlers -------------------- */
  async function handleLoginSubmit(e) {
    e.preventDefault();
    hideBanner();

    const identifier = el.loginEmail.value.trim().replace(/^@/, '').toLowerCase();
    const password = el.loginPassword.value;
    let valid = true;

    if (!identifier) {
      setFieldError(el.loginEmail, el.loginEmailErr, isLiveBackend() ? 'Enter your email address' : 'Enter your email or username');
      valid = false;
    } else if (isLiveBackend() && !isEmail(identifier)) {
      setFieldError(el.loginEmail, el.loginEmailErr, 'Please enter your full email address to sign in');
      valid = false;
    } else {
      setFieldValid(el.loginEmail, el.loginEmailErr);
    }

    if (!password) {
      setFieldError(el.loginPassword, el.loginPasswordErr, 'Enter your password');
      valid = false;
    } else if (password.length < 6) {
      setFieldError(el.loginPassword, el.loginPasswordErr, 'Password must be at least 6 characters');
      valid = false;
    } else {
      setFieldValid(el.loginPassword, el.loginPasswordErr);
    }

    if (!valid) {
      shakeCard();
      return;
    }

    setLoading(el.loginSubmitBtn, true, 'Signing in…');

    if (isLiveBackend()) {
      try {
        const { profile } = await FB.signInWithEmail({
          identifier,
          password,
          remember: el.rememberMe.checked,
        });
        const session = FB.writeCachedSession(profile, el.rememberMe.checked);
        setLoading(el.loginSubmitBtn, false);
        toast(`Signed in as @${session.username}`, '✓');
        renderWelcome(session);
      } catch (err) {
        setLoading(el.loginSubmitBtn, false);
        showBanner(FB.formatAuthError(err), 'error');
        clearFieldState(el.loginEmail, el.loginEmailErr);
        setFieldError(el.loginPassword, el.loginPasswordErr, '');
        shakeCard();
      }
      return;
    }

    await ensureDemoAccount();
    await new Promise((r) => setTimeout(r, 520));

    const users = getUsers();
    const user = users.find(
      (u) => u.email.toLowerCase() === identifier || u.username.toLowerCase() === identifier
    );
    const pwHash = await hashPassword(password);

    if (!user || user.passwordHash !== pwHash) {
      setLoading(el.loginSubmitBtn, false);
      showBanner('No matching account or incorrect password. Try "Fill demo" or create a new account.', 'error');
      clearFieldState(el.loginEmail, el.loginEmailErr);
      setFieldError(el.loginPassword, el.loginPasswordErr, '');
      shakeCard();
      return;
    }

    const session = saveSession(user, el.rememberMe.checked);
    setLoading(el.loginSubmitBtn, false);
    toast(`Signed in as @${session.username}`, '✓');
    renderWelcome(session);
  }

  async function handleSignupSubmit(e) {
    e.preventDefault();
    hideBanner();

    const name = el.signupName.value.trim();
    const username = el.signupUsername.value.trim().toLowerCase();
    const email = el.signupEmail.value.trim().toLowerCase();
    const password = el.signupPassword.value;
    const confirm = el.signupConfirm.value;
    const users = getUsers();
    let valid = true;

    if (name.length < 2) {
      setFieldError(el.signupName, el.signupNameErr, 'Enter your full name');
      valid = false;
    } else {
      setFieldValid(el.signupName, el.signupNameErr);
    }

    if (!checkUsernameLive()) {
      if (!username) setFieldError(el.signupUsername, el.signupUsernameErr, 'Choose a username');
      valid = false;
    }

    if (!email || !isEmail(email)) {
      setFieldError(el.signupEmail, el.signupEmailErr, 'Enter a valid email address');
      valid = false;
    } else if (!isLiveBackend() && users.some((u) => u.email.toLowerCase() === email)) {
      setFieldError(el.signupEmail, el.signupEmailErr, 'An account with this email already exists');
      valid = false;
    } else {
      setFieldValid(el.signupEmail, el.signupEmailErr);
    }

    const { score } = evaluatePassword(password);
    if (password.length < 8) {
      setFieldError(el.signupPassword, el.signupPasswordErr, 'Use at least 8 characters');
      valid = false;
    } else if (score < 2) {
      setFieldError(el.signupPassword, el.signupPasswordErr, 'Add uppercase, a number, or a symbol');
      valid = false;
    } else {
      setFieldValid(el.signupPassword, el.signupPasswordErr);
    }

    if (!confirm || confirm !== password) {
      setFieldError(el.signupConfirm, el.signupConfirmErr, 'Passwords do not match');
      valid = false;
    } else {
      setFieldValid(el.signupConfirm, el.signupConfirmErr);
    }

    if (!el.acceptTerms.checked) {
      el.termsErr.textContent = 'Please accept the Terms and Privacy Policy';
      valid = false;
    } else {
      el.termsErr.textContent = '';
    }

    if (!valid) {
      shakeCard();
      return;
    }

    setLoading(el.signupSubmitBtn, true, 'Creating account…');

    if (isLiveBackend()) {
      try {
        const { profile } = await FB.signUpWithEmail({
          name,
          username,
          email,
          password,
          vibes: [...selectedVibes],
        });
        const session = FB.writeCachedSession(profile, true);
        setLoading(el.signupSubmitBtn, false);
        toast('Account created');
        renderWelcome(session);
      } catch (err) {
        setLoading(el.signupSubmitBtn, false);
        if (err && err.code === 'auth/username-taken') {
          setFieldError(el.signupUsername, el.signupUsernameErr, `@${username} is already taken`);
        } else if (err && err.code === 'auth/email-already-in-use') {
          setFieldError(el.signupEmail, el.signupEmailErr, 'An account with this email already exists');
        }
        showBanner(FB.formatAuthError(err), 'error');
        shakeCard();
      }
      return;
    }

    await new Promise((r) => setTimeout(r, 650));

    const passwordHash = await hashPassword(password);
    const newUser = {
      id: `usr_${Date.now()}`,
      name,
      username,
      email,
      passwordHash,
      vibes: [...selectedVibes],
      createdAt: Date.now(),
    };

    users.push(newUser);
    safeSave(STORAGE.users, users);

    const session = saveSession(newUser, true);
    setLoading(el.signupSubmitBtn, false);
    toast('Account created');
    renderWelcome(session);
  }

  async function handleForgotSubmit(e) {
    e.preventDefault();
    const email = el.forgotEmail.value.trim().toLowerCase();
    if (!email || !isEmail(email)) {
      setFieldError(el.forgotEmail, el.forgotEmailErr, 'Enter a valid account email');
      shakeCard();
      return;
    }
    setFieldValid(el.forgotEmail, el.forgotEmailErr);
    setLoading(el.forgotSubmitBtn, true, isLiveBackend() ? 'Sending reset link…' : 'Preparing link…');

    if (isLiveBackend()) {
      try {
        await FB.sendPasswordReset(email);
        setLoading(el.forgotSubmitBtn, false);
        el.forgotForm.classList.add('hidden');
        el.resetSentText.textContent = `A password reset email has been sent to ${email}. Check your inbox (and spam folder).`;
        el.resetSentCard.classList.remove('hidden');
        toast('Reset email sent', '✉');
      } catch (err) {
        setLoading(el.forgotSubmitBtn, false);
        showBanner(FB.formatAuthError(err), 'error');
        shakeCard();
      }
      return;
    }

    await new Promise((r) => setTimeout(r, 560));
    setLoading(el.forgotSubmitBtn, false);

    el.forgotForm.classList.add('hidden');
    el.resetSentText.textContent = `Demo mode: a simulated password reset link has been prepared for ${email}. No external email was sent.`;
    el.resetSentCard.classList.remove('hidden');
    toast('Reset link prepared (demo)', '✉');
  }

  async function handleSocialAuth(provider) {
    hideBanner();
    if (isLiveBackend()) {
      toast(`Opening ${provider} sign-in…`, '↗');
      try {
        const { profile } = await FB.signInWithProvider(provider);
        const session = FB.writeCachedSession(profile, true);
        toast(`Signed in via ${provider}`, '✓');
        renderWelcome(session);
      } catch (err) {
        showBanner(FB.formatAuthError(err), 'error');
        shakeCard();
      }
      return;
    }
    toast(`Connecting with ${provider} (demo)…`, '↗');
    await new Promise((r) => setTimeout(r, 550));
    const slug = provider.toLowerCase();
    const session = saveSession({
      id: `usr_${slug}_demo`,
      name: `${provider} Creator`,
      username: `uiwall_${slug}`,
      email: `creator@${slug}-demo.uiwallpapers`,
      provider: slug,
      vibes: ['AMOLED Dark', 'Minimal'],
    }, true);
    toast(`Signed in via ${provider}`, '✓');
    renderWelcome(session);
  }

  /* -------------------- Event Binding -------------------- */
  function bindEvents() {
    // Theme toggle
    el.themeToggle.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
    });

    // Showcase controls
    el.prevSlideBtn.addEventListener('click', () => {
      showSlide(slideIdx - 1);
      restartSlideTimer();
    });
    el.nextSlideBtn.addEventListener('click', () => {
      showSlide(slideIdx + 1);
      restartSlideTimer();
    });
    el.showcasePanel.addEventListener('mouseenter', () => clearInterval(slideTimer));
    el.showcasePanel.addEventListener('mouseleave', restartSlideTimer);

    el.lockOverlayToggle.addEventListener('click', () => {
      const on = el.showcasePanel.classList.toggle('lock-mode');
      el.lockOverlayToggle.classList.toggle('active', on);
      el.lockOverlayToggle.setAttribute('aria-pressed', String(on));
    });

    // Mode tabs & view switch buttons
    el.modeSwitch.querySelectorAll('.mode-tab').forEach((tab) => {
      tab.addEventListener('click', () => setView(tab.dataset.view));
    });
    document.querySelectorAll('[data-switch]').forEach((btn) => {
      btn.addEventListener('click', () => setView(btn.dataset.switch));
    });
    el.openForgotBtn.addEventListener('click', () => setView('forgot'));

    // Password eye toggles
    document.querySelectorAll('[data-toggle-pw]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const input = $(btn.dataset.togglePw);
        if (!input) return;
        const willShow = input.type === 'password';
        input.type = willShow ? 'text' : 'password';
        btn.setAttribute('aria-pressed', String(willShow));
        btn.setAttribute('aria-label', willShow ? 'Hide password' : 'Show password');
      });
    });

    // Demo account quick-fill
    el.fillDemoBtn.addEventListener('click', async () => {
      await ensureDemoAccount();
      el.loginEmail.value = DEMO_CRED.email;
      el.loginPassword.value = DEMO_CRED.pass;
      setFieldValid(el.loginEmail, el.loginEmailErr);
      setFieldValid(el.loginPassword, el.loginPasswordErr);
      hideBanner();
      toast('Demo credentials filled');
    });

    // Social auth buttons
    document.querySelectorAll('.social-btn[data-provider]').forEach((btn) => {
      btn.addEventListener('click', () => handleSocialAuth(btn.dataset.provider));
    });

    // Live signup validations
    el.signupUsername.addEventListener('input', checkUsernameLive);
    el.signupPassword.addEventListener('input', () => {
      updateStrengthUI();
      if (el.signupConfirm.value) {
        if (el.signupConfirm.value === el.signupPassword.value) {
          setFieldValid(el.signupConfirm, el.signupConfirmErr);
        } else {
          setFieldError(el.signupConfirm, el.signupConfirmErr, 'Passwords do not match');
        }
      }
    });
    el.signupConfirm.addEventListener('input', () => {
      if (!el.signupConfirm.value) {
        clearFieldState(el.signupConfirm, el.signupConfirmErr);
      } else if (el.signupConfirm.value === el.signupPassword.value) {
        setFieldValid(el.signupConfirm, el.signupConfirmErr);
      } else {
        setFieldError(el.signupConfirm, el.signupConfirmErr, 'Passwords do not match');
      }
    });
    el.signupEmail.addEventListener('blur', () => {
      const val = el.signupEmail.value.trim();
      if (!val) return clearFieldState(el.signupEmail, el.signupEmailErr);
      if (isEmail(val)) setFieldValid(el.signupEmail, el.signupEmailErr);
      else setFieldError(el.signupEmail, el.signupEmailErr, 'Enter a valid email address');
    });
    el.acceptTerms.addEventListener('change', () => {
      if (el.acceptTerms.checked) el.termsErr.textContent = '';
    });

    // Vibe chips (max 3)
    el.vibeChips.querySelectorAll('.vibe-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const vibe = chip.dataset.vibe;
        const idx = selectedVibes.indexOf(vibe);
        if (idx >= 0) {
          selectedVibes.splice(idx, 1);
          chip.classList.remove('selected');
        } else if (selectedVibes.length < 3) {
          selectedVibes.push(vibe);
          chip.classList.add('selected');
        } else {
          toast('You can select up to 3 interests');
        }
        el.vibeCount.textContent = `${selectedVibes.length} / 3`;
      });
    });

    // Form submissions
    el.loginForm.addEventListener('submit', handleLoginSubmit);
    el.signupForm.addEventListener('submit', handleSignupSubmit);
    el.forgotForm.addEventListener('submit', handleForgotSubmit);

    // Sign out
    el.signOutBtn.addEventListener('click', async () => {
      if (isLiveBackend()) {
        await FB.signOut();
      }
      clearSession();
      el.loginForm.reset();
      el.rememberMe.checked = true;
      clearFieldState(el.loginEmail, el.loginEmailErr);
      clearFieldState(el.loginPassword, el.loginPasswordErr);
      setView('login');
      toast('Signed out successfully', '↺');
    });

    // Policy modal
    document.querySelectorAll('.inline-policy').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const data = POLICY_CONTENT[link.dataset.policy];
        if (!data) return;
        el.policyTitle.textContent = data.title;
        el.policyBody.innerHTML = data.html;
        el.policyModal.classList.remove('hidden');
      });
    });
    el.closePolicyBtn.addEventListener('click', () => el.policyModal.classList.add('hidden'));
    el.policyModal.addEventListener('click', (e) => {
      if (e.target === el.policyModal) el.policyModal.classList.add('hidden');
    });

    // Keyboard support
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        el.policyModal.classList.add('hidden');
      } else if (currentView !== 'welcome' && !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
        if (e.key === 'ArrowRight' && window.innerWidth > 1024) {
          showSlide(slideIdx + 1);
          restartSlideTimer();
        } else if (e.key === 'ArrowLeft' && window.innerWidth > 1024) {
          showSlide(slideIdx - 1);
          restartSlideTimer();
        }
      }
    });
  }

  /* -------------------- Init -------------------- */
  function init() {
    applyTheme(safeLoad(STORAGE.theme, 'dark'));
    updateClock();
    setInterval(updateClock, 15000);
    buildSlides();
    renderDots();
    showSlide(0);
    restartSlideTimer();
    ensureDemoAccount();
    bindEvents();

    const hash = window.location.hash.replace('#', '').toLowerCase();
    const existingSession = getSession();

    if (isLiveBackend()) {
      const loginLbl = document.querySelector('label[for="loginEmail"]');
      if (loginLbl) loginLbl.textContent = 'Email';
      el.loginEmail.type = 'email';
      el.loginEmail.placeholder = 'name@example.com';

      const footnote = document.querySelector('.auth-footnote');
      if (footnote) {
        footnote.textContent = 'Secured by Firebase Authentication (Email/Password & Google) and Cloud Firestore.';
      }
      if (el.fillDemoBtn) el.fillDemoBtn.classList.add('hidden');

      FB.onAuthStateChanged(async (fbUser) => {
        if (fbUser && hash !== 'login' && hash !== 'signup' && hash !== 'forgot') {
          try {
            const profile = await FB.ensureUserProfile(fbUser);
            const session = FB.writeCachedSession(profile, true);
            const next = getSafeRedirectTarget();
            if (next) {
              window.location.replace(next);
              return;
            }
            renderWelcome(session);
          } catch {}
        }
      });
    }

    if (existingSession && hash !== 'login' && hash !== 'signup' && hash !== 'forgot') {
      renderWelcome(existingSession);
    } else if (hash === 'signup' || hash === 'forgot' || hash === 'login') {
      setView(hash, false);
    } else {
      setView('login', false);
    }
  }

  init();
})();
