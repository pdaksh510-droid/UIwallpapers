/* ==========================================================
   UIwallpapers — Admin Portal Engine
   Manages Pexels API key, multi-wallpaper fetch & custom packs
   ========================================================== */

(function () {
  'use strict';

  const STORAGE = {
    theme: 'prismwall_theme_v1',
    apiKey: 'prismwall_pexels_key_v1',
    pixabayKey: 'uiwallpapers_pixabay_key_v1',
    settings: 'uiwallpapers_settings_v1',
    customWallpapers: 'uiwallpapers_custom_wallpapers_v1',
    adminSession: 'uiwallpapers_admin_session_v1',
  };

  // SHA-256('uiw_admin_v1:daksh') and fallback hash for file://
  const ADMIN_USER = 'daksh';
  const ADMIN_PASS_PLAIN = 'daksh';

  const $ = (id) => document.getElementById(id);

  const el = {
    loginScreen: $('adminLoginScreen'),
    adminLoginBox: $('adminLoginBox'),
    adminLoginForm: $('adminLoginForm'),
    adminUser: $('adminUser'),
    adminPass: $('adminPass'),
    toggleAdminPw: $('toggleAdminPw'),
    adminRemember: $('adminRemember'),
    loginError: $('loginError'),
    loginThemeToggle: $('loginThemeToggle'),
    dashThemeToggle: $('dashThemeToggle'),
    adminShell: $('adminShell'),
    adminAvatar: $('adminAvatar'),
    adminDisplayName: $('adminDisplayName'),
    adminSignOutBtn: $('adminSignOutBtn'),
    pageTitle: $('pageTitle'),
    globalApiBadge: $('globalApiBadge'),
    globalApiBadgeText: $('globalApiBadgeText'),
    // Overview
    statSource: $('statSource'),
    statSourceSub: $('statSourceSub'),
    statBuiltin: $('statBuiltin'),
    statCustom: $('statCustom'),
    statPerPage: $('statPerPage'),
    statRateSub: $('statRateSub'),
    settingPerPage: $('settingPerPage'),
    saveSettingsBtn: $('saveSettingsBtn'),
    // Pexels API
    apiPanelBadge: $('apiPanelBadge'),
    apiPanelBadgeText: $('apiPanelBadgeText'),
    pexelsKeyInput: $('pexelsKeyInput'),
    togglePexelsKey: $('togglePexelsKey'),
    apiFeedback: $('apiFeedback'),
    savePexelsKeyBtn: $('savePexelsKeyBtn'),
    disconnectPexelsBtn: $('disconnectPexelsBtn'),
    // Pixabay API
    pixabayPanelBadge: $('pixabayPanelBadge'),
    pixabayPanelBadgeText: $('pixabayPanelBadgeText'),
    pixabayKeyInput: $('pixabayKeyInput'),
    togglePixabayKey: $('togglePixabayKey'),
    pixabayFeedback: $('pixabayFeedback'),
    savePixabayKeyBtn: $('savePixabayKeyBtn'),
    disconnectPixabayBtn: $('disconnectPixabayBtn'),
    // Fetch
    fetchProvider: $('fetchProvider'),
    fetchQuery: $('fetchQuery'),
    fetchOrient: $('fetchOrient'),
    fetchCount: $('fetchCount'),
    runFetchBtn: $('runFetchBtn'),
    fetchPresets: $('fetchPresets'),
    fetchFeedback: $('fetchFeedback'),
    fetchToolbar: $('fetchToolbar'),
    fetchSummary: $('fetchSummary'),
    selectAllFetchedBtn: $('selectAllFetchedBtn'),
    clearFetchedSelBtn: $('clearFetchedSelBtn'),
    publishSelectedBtn: $('publishSelectedBtn'),
    fetchGrid: $('fetchGrid'),
    // Custom Library
    bulkUrlsInput: $('bulkUrlsInput'),
    bulkOrient: $('bulkOrient'),
    bulkCategory: $('bulkCategory'),
    addBulkUrlsBtn: $('addBulkUrlsBtn'),
    customLibCount: $('customLibCount'),
    customLibGrid: $('customLibGrid'),
    customLibEmpty: $('customLibEmpty'),
    clearCustomLibBtn: $('clearCustomLibBtn'),
    toastHost: $('toastHost'),
  };

  const FB = window.UIW_FIREBASE || null;
  function isLiveBackend() {
    return Boolean(FB && FB.isReady());
  }

  let fetchedItems = [];
  let selectedIds = new Set();
  let lastRateLimit = null;
  let cloudCustomWallpapers = null;
  let cloudSettings = null;
  let cloudProviderKeys = null;
  let cloudStats = {};
  let cloudReports = [];
  let cloudUsers = [];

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

  function getApiKey() {
    if (isLiveBackend() && cloudProviderKeys && typeof cloudProviderKeys.pexelsKey === 'string') {
      return cloudProviderKeys.pexelsKey.trim();
    }
    const val = safeLoad(STORAGE.apiKey, '');
    return typeof val === 'string' ? val.trim() : '';
  }

  function getPixabayKey() {
    if (isLiveBackend() && cloudProviderKeys && typeof cloudProviderKeys.pixabayKey === 'string') {
      return cloudProviderKeys.pixabayKey.trim();
    }
    const val = safeLoad(STORAGE.pixabayKey, '');
    return typeof val === 'string' ? val.trim() : '';
  }

  function getSettings() {
    if (isLiveBackend() && cloudSettings) {
      return { perPage: Number(cloudSettings.perPage) || 40 };
    }
    const saved = safeLoad(STORAGE.settings, {});
    return {
      perPage: Number(saved.perPage) || 40,
    };
  }

  function getCustomWallpapers() {
    if (isLiveBackend() && Array.isArray(cloudCustomWallpapers)) {
      return cloudCustomWallpapers;
    }
    const arr = safeLoad(STORAGE.customWallpapers, []);
    return Array.isArray(arr) ? arr : [];
  }

  async function syncFromFirestore() {
    if (!isLiveBackend()) return;
    try {
      const [keys, settings, walls, stats, reports, users] = await Promise.all([
        FB.getProviderKeys(),
        FB.getGallerySettings(),
        FB.listWallpapers(),
        FB.loadAllDownloadStats(),
        FB.listReports().catch(() => []),
        FB.listUsersAdmin().catch(() => []),
      ]);
      cloudProviderKeys = keys || { pexelsKey: '', pixabayKey: '' };
      cloudSettings = settings || { perPage: 40 };
      cloudCustomWallpapers = Array.isArray(walls) ? walls : [];
      cloudStats = stats || {};
      cloudReports = Array.isArray(reports) ? reports : [];
      cloudUsers = Array.isArray(users) ? users : [];
      if (cloudProviderKeys.pexelsKey) safeSave(STORAGE.apiKey, cloudProviderKeys.pexelsKey);
      if (cloudProviderKeys.pixabayKey) safeSave(STORAGE.pixabayKey, cloudProviderKeys.pixabayKey);
      safeSave(STORAGE.settings, cloudSettings);
      safeSave(STORAGE.customWallpapers, cloudCustomWallpapers);
    } catch (err) {
      toast('Could not load latest cloud state');
      console.warn(err);
    }
  }

  function getAdminSession() {
    try {
      const loc = localStorage.getItem(STORAGE.adminSession);
      if (loc) return JSON.parse(loc);
      const ses = sessionStorage.getItem(STORAGE.adminSession);
      return ses ? JSON.parse(ses) : null;
    } catch {
      return null;
    }
  }

  function saveAdminSession(user, remember) {
    const payload = { username: user, role: 'admin', signedInAt: Date.now() };
    try {
      if (remember) {
        localStorage.setItem(STORAGE.adminSession, JSON.stringify(payload));
        sessionStorage.removeItem(STORAGE.adminSession);
      } else {
        sessionStorage.setItem(STORAGE.adminSession, JSON.stringify(payload));
        localStorage.removeItem(STORAGE.adminSession);
      }
    } catch {}
  }

  function clearAdminSession() {
    try {
      localStorage.removeItem(STORAGE.adminSession);
      sessionStorage.removeItem(STORAGE.adminSession);
    } catch {}
  }

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, (m) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[m]));
  }

  function toast(msg) {
    const node = document.createElement('div');
    node.className = 'toast';
    node.textContent = msg;
    el.toastHost.appendChild(node);
    setTimeout(() => node.remove(), 2600);
  }

  function showAlert(node, msg, kind = 'err') {
    node.textContent = msg;
    node.className = `alert alert-${kind}`;
    node.classList.remove('hidden');
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    safeSave(STORAGE.theme, theme);
  }

  function toggleTheme() {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
  }

  /* -------------------- Auth -------------------- */
  function showAdminDashboard(session) {
    el.loginScreen.classList.add('hidden');
    el.adminShell.classList.remove('hidden');
    el.adminDisplayName.textContent = session.username;
    el.adminAvatar.textContent = session.username.slice(0, 1).toUpperCase();
    refreshAllUI();
  }

  function showLoginScreen() {
    el.adminShell.classList.add('hidden');
    el.loginScreen.classList.remove('hidden');
    el.loginError.classList.add('hidden');
  }

  async function handleAdminLogin(e) {
    e.preventDefault();
    el.loginError.classList.add('hidden');
    const rawUser = el.adminUser.value.trim();
    const pass = el.adminPass.value;

    if (isLiveBackend()) {
      const btn = $('adminLoginBtn');
      btn.disabled = true;
      btn.textContent = 'Verifying…';
      try {
        const { user } = await FB.signInWithEmail({
          identifier: rawUser,
          password: pass,
          remember: el.adminRemember.checked,
        });
        const ok = await FB.checkIsAdmin(user);
        if (!ok) {
          await FB.signOut();
          showAlert(
            el.loginError,
            `Signed in, but this account is not granted Admin access yet. Add UID "${user.uid}" to Firestore -> admins collection to enable admin controls.`,
            'err'
          );
          return;
        }
        const label = user.displayName || user.email || 'Admin';
        saveAdminSession(label, el.adminRemember.checked);
        await syncFromFirestore();
        toast('Signed in as Firebase Admin');
        showAdminDashboard({ username: label });
      } catch (err) {
        showAlert(el.loginError, FB.formatAuthError(err), 'err');
        el.adminLoginBox.classList.remove('shake');
        void el.adminLoginBox.offsetWidth;
        el.adminLoginBox.classList.add('shake');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Sign in';
      }
      return;
    }

    const user = rawUser.toLowerCase();
    if (user !== ADMIN_USER || pass !== ADMIN_PASS_PLAIN) {
      showAlert(el.loginError, 'Invalid admin name or password.', 'err');
      el.adminLoginBox.classList.remove('shake');
      void el.adminLoginBox.offsetWidth;
      el.adminLoginBox.classList.add('shake');
      return;
    }

    saveAdminSession(ADMIN_USER, el.adminRemember.checked);
    toast('Signed in as admin');
    showAdminDashboard({ username: ADMIN_USER });
  }

  /* -------------------- Navigation Tabs -------------------- */
  const TAB_TITLES = {
    overview: 'Overview',
    api: 'API Keys',
    fetch: 'Multi Fetch',
    library: 'Custom Library',
    moderation: 'Users & Reports',
  };

  function setTab(tab) {
    document.querySelectorAll('.nav-item, .m-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      panel.classList.toggle('active', panel.id === `tab-${tab}`);
    });
    el.pageTitle.textContent = TAB_TITLES[tab] || 'Admin';
    if (tab === 'library') renderCustomLibrary();
    if (tab === 'moderation') renderModerationTab();
  }

  function renderAdminInsights() {
    const statList = Object.values(cloudStats || {});
    const totalDls = statList.reduce((s, r) => s + (Number(r.downloads) || 0), 0);
    const openReports = cloudReports.filter((r) => r.status === 'open').length;
    if ($('statTotalDownloads')) $('statTotalDownloads').textContent = String(totalDls);
    if ($('statTotalUsers')) $('statTotalUsers').textContent = String(cloudUsers.length);
    if ($('statOpenReports')) $('statOpenReports').textContent = String(openReports);

    const topWrap = $('topDownloadsList');
    if (topWrap) {
      const top = [...statList].sort((a, b) => (Number(b.downloads) || 0) - (Number(a.downloads) || 0)).slice(0, 8);
      topWrap.innerHTML = top.length
        ? top.map((row) => `
          <div class="admin-list-row">
            <div>
              <strong>${escapeHtml(row.title || row.wallpaperId)}</strong>
              <small>${escapeHtml(row.category || 'featured')} · ID ${escapeHtml(row.wallpaperId)}</small>
            </div>
            <span class="status-pill-mini">${Number(row.downloads) || 0} downloads</span>
          </div>
        `).join('')
        : '<p class="empty-msg">No download stats recorded yet.</p>';
    }
  }

  function renderModerationTab() {
    const rWrap = $('reportsList');
    if (rWrap) {
      rWrap.innerHTML = cloudReports.length
        ? cloudReports.map((r) => `
          <div class="admin-list-row">
            <div>
              <strong>${escapeHtml(r.title || r.wallpaperId)}</strong>
              <small>${escapeHtml(r.reason)} · ID ${escapeHtml(r.wallpaperId)}</small>
            </div>
            <div style="display:flex;align-items:center;gap:8px;">
              <span class="status-pill-mini ${escapeHtml(r.status || 'open')}">${escapeHtml(r.status || 'open')}</span>
              ${r.status !== 'resolved' ? `<button type="button" class="btn btn-tonal btn-sm" data-resolve-rep="${escapeHtml(r.id)}">Resolve</button>` : ''}
            </div>
          </div>
        `).join('')
        : '<p class="empty-msg">No reports submitted yet.</p>';

      rWrap.querySelectorAll('[data-resolve-rep]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const rid = btn.dataset.resolveRep;
          try {
            await FB.resolveReport(rid, 'resolved');
            cloudReports = cloudReports.map((r) => r.id === rid ? { ...r, status: 'resolved' } : r);
            renderAdminInsights();
            renderModerationTab();
            toast('Report marked resolved');
          } catch (err) {
            toast(`Failed: ${err.message || err}`);
          }
        });
      });
    }

    const uWrap = $('usersList');
    if (uWrap) {
      uWrap.innerHTML = cloudUsers.length
        ? cloudUsers.map((u) => `
          <div class="admin-list-row">
            <div>
              <strong>${escapeHtml(u.name || u.username || 'User')}</strong>
              <small>@${escapeHtml(u.username || 'user')} · ${escapeHtml(u.email || '')}</small>
            </div>
            <span class="status-pill-mini">${Number(u.downloadsCount) || 0} downloads</span>
          </div>
        `).join('')
        : '<p class="empty-msg">No user records found yet.</p>';
    }
  }

  /* -------------------- UI Sync -------------------- */
  function refreshAllUI() {
    const key = getApiKey();
    const pbKey = getPixabayKey();
    const pxConnected = key.length > 10;
    const pbConnected = pbKey.length > 10;
    const anyConnected = pxConnected || pbConnected;
    const settings = getSettings();
    const custom = getCustomWallpapers();
    const builtinCount = (window.CURATED_WALLPAPERS || []).length;

    el.globalApiBadge.classList.toggle('connected', anyConnected);
    if (pxConnected && pbConnected) el.globalApiBadgeText.textContent = 'Pexels + Pixabay';
    else if (pxConnected) el.globalApiBadgeText.textContent = 'Pexels Live';
    else if (pbConnected) el.globalApiBadgeText.textContent = 'Pixabay Live';
    else el.globalApiBadgeText.textContent = 'Curated local';

    el.apiPanelBadge.classList.toggle('connected', pxConnected);
    el.apiPanelBadgeText.textContent = pxConnected ? 'Connected' : 'Not connected';

    el.pixabayPanelBadge.classList.toggle('connected', pbConnected);
    el.pixabayPanelBadgeText.textContent = pbConnected ? 'Connected' : 'Not connected';

    el.statSource.textContent = anyConnected ? 'Live API' : 'Curated';
    el.statSourceSub.textContent = anyConnected
      ? [pxConnected ? 'Pexels' : '', pbConnected ? 'Pixabay' : ''].filter(Boolean).join(' + ')
      : 'Built-in catalog active';
    el.statBuiltin.textContent = String(builtinCount);
    el.statCustom.textContent = String(custom.length);
    el.statPerPage.textContent = String(settings.perPage);
    el.statRateSub.textContent = lastRateLimit !== null ? `${lastRateLimit} req left` : 'API batch size';

    el.settingPerPage.value = String(settings.perPage);
    el.pexelsKeyInput.value = key;
    el.pixabayKeyInput.value = pbKey;
    el.disconnectPexelsBtn.classList.toggle('hidden', !pxConnected);
    el.disconnectPixabayBtn.classList.toggle('hidden', !pbConnected);

    renderCustomLibrary();
    renderAdminInsights();
    renderModerationTab();
  }

  /* -------------------- Pexels API Key Test & Save -------------------- */
  async function testAndSavePexelsKey() {
    const key = el.pexelsKeyInput.value.trim();
    if (!key) {
      showAlert(el.apiFeedback, 'Please paste your Pexels API key first.', 'err');
      return;
    }

    el.savePexelsKeyBtn.textContent = 'Verifying…';
    el.savePexelsKeyBtn.disabled = true;
    try {
      const res = await fetch('https://api.pexels.com/v1/curated?per_page=1', {
        headers: { Authorization: key },
      });
      if (!res.ok) {
        throw new Error(
          res.status === 401
            ? 'Invalid Pexels API key (401). Check your key at pexels.com/api.'
            : `Pexels API error (${res.status}).`
        );
      }
      lastRateLimit = res.headers.get('X-Ratelimit-Remaining');
      safeSave(STORAGE.apiKey, key);
      if (isLiveBackend()) {
        cloudProviderKeys = { ...(cloudProviderKeys || {}), pexelsKey: key };
        try { await FB.saveProviderKeys({ pexelsKey: key }); } catch (e) { console.warn(e); }
      }
      showAlert(
        el.apiFeedback,
        `Connected and saved. Pexels API is now active in the gallery${lastRateLimit ? ` (${lastRateLimit} requests left this hour)` : ''}.`,
        'ok'
      );
      toast('Pexels API key saved');
      refreshAllUI();
    } catch (err) {
      showAlert(el.apiFeedback, err.message || 'Verification failed. Check your network or key.', 'err');
    } finally {
      el.savePexelsKeyBtn.textContent = 'Test & Save Key';
      el.savePexelsKeyBtn.disabled = false;
    }
  }

  async function testAndSavePixabayKey() {
    const key = el.pixabayKeyInput.value.trim();
    if (!key) {
      showAlert(el.pixabayFeedback, 'Please paste your Pixabay API key first.', 'err');
      return;
    }

    el.savePixabayKeyBtn.textContent = 'Verifying…';
    el.savePixabayKeyBtn.disabled = true;
    try {
      const res = await fetch(`https://pixabay.com/api/?key=${encodeURIComponent(key)}&q=nature&per_page=3&safesearch=true`);
      if (!res.ok) {
        throw new Error(
          res.status === 400 || res.status === 401
            ? 'Invalid Pixabay API key. Double-check your key at pixabay.com/api/docs.'
            : `Pixabay API error (${res.status}).`
        );
      }
      safeSave(STORAGE.pixabayKey, key);
      if (isLiveBackend()) {
        cloudProviderKeys = { ...(cloudProviderKeys || {}), pixabayKey: key };
        try { await FB.saveProviderKeys({ pixabayKey: key }); } catch (e) { console.warn(e); }
      }
      showAlert(el.pixabayFeedback, 'Connected and saved. Pixabay API is ready for live browsing and multi-fetch.', 'ok');
      toast('Pixabay API key saved');
      refreshAllUI();
    } catch (err) {
      showAlert(el.pixabayFeedback, err.message || 'Verification failed. Check your network or key.', 'err');
    } finally {
      el.savePixabayKeyBtn.textContent = 'Test & Save Key';
      el.savePixabayKeyBtn.disabled = false;
    }
  }

  /* -------------------- Multi Wallpaper Fetcher -------------------- */
  function normalizePixabayPhoto(p, category) {
    const w = p.imageWidth || 1920;
    const h = p.imageHeight || 1080;
    const orientation = h > w * 1.04 ? 'mobile' : 'desktop';
    const title = (p.tags || 'Wallpaper Study')
      .split(',')
      .slice(0, 3)
      .map((t) => t.trim())
      .filter(Boolean)
      .join(' · ');
    return {
      id: `pb_${p.id}`,
      title: title ? title.charAt(0).toUpperCase() + title.slice(1) : 'Wallpaper Study',
      photographer: p.user || 'UIwallpapers',
      photographerUrl: p.pageURL || '',
      url: p.pageURL || p.largeImageURL,
      width: w,
      height: h,
      orientation,
      category: category || 'featured',
      avgColor: '#27272a',
      popularity: 92,
      thumb: p.webformatURL || p.previewURL,
      preview: p.largeImageURL || p.webformatURL,
      original: p.largeImageURL || p.webformatURL,
    };
  }

  function normalizePexelsPhoto(p, category) {
    const w = p.width || 1600;
    const h = p.height || 1000;
    const orientation = h > w * 1.04 ? 'mobile' : 'desktop';
    const id = `px_${p.id}`;
    const base = `https://images.pexels.com/photos/${p.id}/pexels-photo-${p.id}.jpeg`;
    return {
      id,
      title: (p.alt && p.alt.trim()) ? p.alt.trim() : `${orientation === 'mobile' ? 'Portrait' : 'Widescreen'} Study`,
      photographer: p.photographer || 'UIwallpapers',
      photographerUrl: p.photographer_url || '',
      url: p.url || '',
      width: w,
      height: h,
      orientation,
      category: category || 'featured',
      avgColor: p.avg_color || '#27272a',
      popularity: 95,
      thumb: p.src?.large || `${base}?auto=compress&cs=tinysrgb&w=800`,
      preview: p.src?.large2x || `${base}?auto=compress&cs=tinysrgb&w=1600`,
      original: p.src?.original || `${base}?auto=compress&cs=tinysrgb&w=3840`,
    };
  }

  async function runMultiFetch() {
    el.fetchFeedback.classList.add('hidden');
    const provider = el.fetchProvider.value || 'pexels';
    const query = el.fetchQuery.value.trim() || 'anime scenery';
    const orient = el.fetchOrient.value;
    const count = el.fetchCount.value || '24';

    el.runFetchBtn.textContent = 'Fetching…';
    el.runFetchBtn.disabled = true;

    try {
      if (provider === 'pixabay') {
        const key = getPixabayKey();
        if (!key) throw new Error('Add and save your Pixabay API key in the "API Keys" tab first.');
        const params = new URLSearchParams({
          key,
          q: query,
          per_page: String(Math.max(3, Math.min(80, Number(count) || 24))),
          page: '1',
          safesearch: 'true',
          image_type: 'all',
        });
        if (orient === 'landscape') params.set('orientation', 'horizontal');
        if (orient === 'portrait') params.set('orientation', 'vertical');
        const res = await fetch(`https://pixabay.com/api/?${params.toString()}`);
        if (!res.ok) throw new Error(`Pixabay fetch failed (${res.status}).`);
        const data = await res.json();
        fetchedItems = (data.hits || []).map((p) => normalizePixabayPhoto(p, inferCategory(query)));
      } else {
        const key = getApiKey();
        if (!key) throw new Error('Add and save your Pexels API key in the "API Keys" tab first.');
        const params = new URLSearchParams({ query, per_page: count, page: '1' });
        if (orient) params.set('orientation', orient);
        const res = await fetch(`https://api.pexels.com/v1/search?${params.toString()}`, {
          headers: { Authorization: key },
        });
        if (!res.ok) {
          throw new Error(res.status === 401 ? 'Invalid Pexels API key (401).' : `Fetch failed (${res.status}).`);
        }
        lastRateLimit = res.headers.get('X-Ratelimit-Remaining');
        const data = await res.json();
        fetchedItems = (data.photos || []).map((p) => normalizePexelsPhoto(p, inferCategory(query)));
      }

      selectedIds = new Set(fetchedItems.map((i) => i.id));
      renderFetchGrid();
      refreshAllUI();
      if (!fetchedItems.length) {
        showAlert(el.fetchFeedback, 'No wallpapers returned for that query. Try a broader term.', 'err');
      }
    } catch (err) {
      showAlert(el.fetchFeedback, err.message || 'Could not fetch wallpapers.', 'err');
    } finally {
      el.runFetchBtn.textContent = 'Fetch wallpapers';
      el.runFetchBtn.disabled = false;
    }
  }

  function inferCategory(q) {
    const s = q.toLowerCase();
    if (s.includes('marvel') || s.includes('spider') || s.includes('avenger') || s.includes('iron')) return 'marvel';
    if (s.includes('anime') || s.includes('naruto') || s.includes('ghibli')) return 'anime';
    if (s.includes('cartoon') || s.includes('animated')) return 'cartoon';
    if (s.includes('comic') || s.includes('batman') || s.includes('dc')) return 'comics';
    if (s.includes('game') || s.includes('gaming')) return 'gaming';
    if (s.includes('god') || s.includes('shiva') || s.includes('krishna') || s.includes('ganesh') || s.includes('hanuman') || s.includes('buddha') || s.includes('hindu')) return 'god';
    if (s.includes('dark') || s.includes('amoled')) return 'amoled';
    if (s.includes('mountain')) return 'mountains';
    if (s.includes('cyber') || s.includes('neon')) return 'cyberpunk';
    if (s.includes('space') || s.includes('galaxy') || s.includes('star')) return 'space';
    if (s.includes('ocean') || s.includes('sea') || s.includes('wave')) return 'ocean';
    if (s.includes('arch')) return 'architecture';
    if (s.includes('car')) return 'cars';
    if (s.includes('nature') || s.includes('forest')) return 'nature';
    return 'minimal';
  }

  function renderFetchGrid() {
    el.fetchToolbar.classList.toggle('hidden', fetchedItems.length === 0);
    el.fetchSummary.textContent = `${fetchedItems.length} fetched · ${selectedIds.size} selected`;

    el.fetchGrid.innerHTML = fetchedItems.map((item) => {
      const sel = selectedIds.has(item.id);
      return `
        <article class="p-card ${sel ? 'selected' : ''}" data-fid="${escapeHtml(item.id)}">
          <div class="p-card-media ${item.orientation === 'mobile' ? 'mobile' : ''}">
            <img src="${escapeHtml(item.thumb)}" alt="${escapeHtml(item.title)}" loading="lazy" />
            <span class="p-check">✓</span>
          </div>
          <div class="p-meta">
            <strong>${escapeHtml(item.title)}</strong>
            <span>${item.width} × ${item.height} · ${item.orientation}</span>
          </div>
        </article>
      `;
    }).join('');

    el.fetchGrid.querySelectorAll('.p-card').forEach((card) => {
      card.addEventListener('click', () => {
        const id = card.dataset.fid;
        if (selectedIds.has(id)) selectedIds.delete(id);
        else selectedIds.add(id);
        card.classList.toggle('selected', selectedIds.has(id));
        el.fetchSummary.textContent = `${fetchedItems.length} fetched · ${selectedIds.size} selected`;
      });
    });
  }

  async function publishSelected() {
    if (!selectedIds.size) {
      toast('Select at least one wallpaper');
      return;
    }
    const existing = getCustomWallpapers();
    const seen = new Set(existing.map((w) => w.id));
    const toAdd = fetchedItems.filter((w) => selectedIds.has(w.id) && !seen.has(w.id));
    const next = [...toAdd, ...existing];
    if (isLiveBackend()) {
      el.publishSelectedBtn.disabled = true;
      el.publishSelectedBtn.textContent = 'Publishing…';
      try {
        await FB.publishWallpapers(toAdd);
        cloudCustomWallpapers = next;
      } catch (err) {
        showAlert(el.fetchFeedback, `Cloud publish failed: ${err.message || err}`, 'err');
        el.publishSelectedBtn.disabled = false;
        el.publishSelectedBtn.textContent = 'Publish selected';
        return;
      } finally {
        el.publishSelectedBtn.disabled = false;
        el.publishSelectedBtn.textContent = 'Publish selected';
      }
    }
    safeSave(STORAGE.customWallpapers, next);
    refreshAllUI();
    showAlert(el.fetchFeedback, `Added ${toAdd.length} wallpaper${toAdd.length === 1 ? '' : 's'} to the gallery${isLiveBackend() ? ' (synced to Firestore)' : ''}.`, 'ok');
    toast(`Published ${toAdd.length} wallpapers`);
  }

  /* -------------------- Custom Library -------------------- */
  async function addBulkUrls() {
    const raw = el.bulkUrlsInput.value.trim();
    if (!raw) {
      toast('Paste at least one image URL');
      return;
    }
    const urls = raw
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => /^https?:\/\//i.test(l));

    if (!urls.length) {
      toast('No valid http(s) URLs found');
      return;
    }

    const orientation = el.bulkOrient.value;
    const category = el.bulkCategory.value;
    const existing = getCustomWallpapers();
    const seenUrl = new Set(existing.map((x) => x.original));

    const added = [];
    urls.forEach((url, i) => {
      if (seenUrl.has(url)) return;
      added.push({
        id: `custom_${Date.now()}_${i}`,
        title: `Custom Wallpaper ${existing.length + added.length + 1}`,
        photographer: 'UIwallpapers',
        photographerUrl: '',
        url,
        width: orientation === 'mobile' ? 1440 : 3840,
        height: orientation === 'mobile' ? 3040 : 2160,
        orientation,
        category,
        avgColor: '#27272a',
        popularity: 90,
        thumb: url,
        preview: url,
        original: url,
      });
    });

    const next = [...added, ...existing];
    if (isLiveBackend() && added.length) {
      try {
        await FB.publishWallpapers(added);
        cloudCustomWallpapers = next;
      } catch (err) {
        toast(`Cloud save failed: ${err.message || err}`);
        return;
      }
    }
    safeSave(STORAGE.customWallpapers, next);
    el.bulkUrlsInput.value = '';
    refreshAllUI();
    toast(`Added ${added.length} custom wallpaper${added.length === 1 ? '' : 's'}`);
  }

  function renderCustomLibrary() {
    const items = getCustomWallpapers();
    el.customLibCount.textContent = String(items.length);
    el.clearCustomLibBtn.classList.toggle('hidden', !items.length);
    el.customLibEmpty.classList.toggle('hidden', items.length > 0);

    el.customLibGrid.innerHTML = items.map((item) => `
      <article class="p-card">
        <div class="p-card-media ${item.orientation === 'mobile' ? 'mobile' : ''}">
          <img src="${escapeHtml(item.thumb)}" alt="${escapeHtml(item.title)}" loading="lazy" />
          <button type="button" class="p-edit" data-edit-id="${escapeHtml(item.id)}" aria-label="Edit wallpaper">Edit</button>
          <button type="button" class="p-rm" data-rm-id="${escapeHtml(item.id)}" aria-label="Remove">×</button>
        </div>
        <div class="p-meta">
          <strong>${escapeHtml(item.title)}</strong>
          <span>${item.orientation} · ${escapeHtml(item.category || 'custom')}</span>
        </div>
      </article>
    `).join('');

    el.customLibGrid.querySelectorAll('[data-edit-id]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const id = btn.dataset.editId;
        const item = getCustomWallpapers().find((w) => w.id === id);
        if (!item) return;
        const newTitle = window.prompt('Wallpaper title:', item.title || '');
        if (newTitle === null) return;
        const newCat = window.prompt('Category (marvel, anime, cartoon, god, technology, minimal, nature, space, cars, gaming, architecture):', item.category || 'minimal');
        if (newCat === null) return;
        const patch = {
          title: newTitle.trim() || item.title,
          category: newCat.trim().toLowerCase() || item.category,
        };
        if (isLiveBackend()) {
          try {
            await FB.updateWallpaper(id, patch);
            cloudCustomWallpapers = (cloudCustomWallpapers || []).map((w) => w.id === id ? { ...w, ...patch } : w);
          } catch (err) {
            toast(`Update failed: ${err.message || err}`);
            return;
          }
        }
        const next = getCustomWallpapers().map((w) => w.id === id ? { ...w, ...patch } : w);
        safeSave(STORAGE.customWallpapers, next);
        refreshAllUI();
        toast('Wallpaper updated');
      });
    });

    el.customLibGrid.querySelectorAll('[data-rm-id]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const id = btn.dataset.rmId;
        if (isLiveBackend()) {
          try {
            await FB.deleteWallpaper(id);
            cloudCustomWallpapers = (cloudCustomWallpapers || []).filter((w) => w.id !== id);
          } catch (err) {
            toast(`Delete failed: ${err.message || err}`);
            return;
          }
        }
        const next = getCustomWallpapers().filter((w) => w.id !== id);
        safeSave(STORAGE.customWallpapers, next);
        refreshAllUI();
        toast('Removed from custom library');
      });
    });
  }

  /* -------------------- Events -------------------- */
  function bindEvents() {
    el.loginThemeToggle.addEventListener('click', toggleTheme);
    el.dashThemeToggle.addEventListener('click', toggleTheme);

    el.toggleAdminPw.addEventListener('click', () => {
      const hidden = el.adminPass.type === 'password';
      el.adminPass.type = hidden ? 'text' : 'password';
      el.toggleAdminPw.textContent = hidden ? 'Hide' : 'Show';
    });

    el.adminLoginForm.addEventListener('submit', handleAdminLogin);

    el.adminSignOutBtn.addEventListener('click', async () => {
      if (isLiveBackend()) await FB.signOut();
      clearAdminSession();
      el.adminLoginForm.reset();
      showLoginScreen();
      toast('Signed out');
    });

    document.querySelectorAll('.nav-item, .m-tab').forEach((btn) => {
      btn.addEventListener('click', () => setTab(btn.dataset.tab));
    });

    document.querySelectorAll('[data-goto]').forEach((btn) => {
      btn.addEventListener('click', () => setTab(btn.dataset.goto));
    });

    el.saveSettingsBtn.addEventListener('click', async () => {
      const perPage = Number(el.settingPerPage.value) || 40;
      safeSave(STORAGE.settings, { perPage });
      if (isLiveBackend()) {
        cloudSettings = { perPage };
        try { await FB.saveGallerySettings({ perPage }); } catch (err) { console.warn(err); }
      }
      refreshAllUI();
      toast('Settings saved');
    });

    el.togglePexelsKey.addEventListener('click', () => {
      const hidden = el.pexelsKeyInput.type === 'password';
      el.pexelsKeyInput.type = hidden ? 'text' : 'password';
      el.togglePexelsKey.textContent = hidden ? 'Hide' : 'Show';
    });

    el.savePexelsKeyBtn.addEventListener('click', testAndSavePexelsKey);
    el.pexelsKeyInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') testAndSavePexelsKey();
    });

    el.disconnectPexelsBtn.addEventListener('click', async () => {
      safeSave(STORAGE.apiKey, '');
      if (isLiveBackend()) {
        cloudProviderKeys = { ...(cloudProviderKeys || {}), pexelsKey: '' };
        try { await FB.saveProviderKeys({ pexelsKey: '' }); } catch {}
      }
      lastRateLimit = null;
      el.pexelsKeyInput.value = '';
      showAlert(el.apiFeedback, 'Pexels API key removed.', 'ok');
      refreshAllUI();
      toast('Pexels API key removed');
    });

    el.togglePixabayKey.addEventListener('click', () => {
      const hidden = el.pixabayKeyInput.type === 'password';
      el.pixabayKeyInput.type = hidden ? 'text' : 'password';
      el.togglePixabayKey.textContent = hidden ? 'Hide' : 'Show';
    });

    el.savePixabayKeyBtn.addEventListener('click', testAndSavePixabayKey);
    el.pixabayKeyInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') testAndSavePixabayKey();
    });

    el.disconnectPixabayBtn.addEventListener('click', async () => {
      safeSave(STORAGE.pixabayKey, '');
      if (isLiveBackend()) {
        cloudProviderKeys = { ...(cloudProviderKeys || {}), pixabayKey: '' };
        try { await FB.saveProviderKeys({ pixabayKey: '' }); } catch {}
      }
      el.pixabayKeyInput.value = '';
      showAlert(el.pixabayFeedback, 'Pixabay API key removed.', 'ok');
      refreshAllUI();
      toast('Pixabay API key removed');
    });

    el.runFetchBtn.addEventListener('click', runMultiFetch);
    el.fetchQuery.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') runMultiFetch();
    });

    el.fetchPresets.querySelectorAll('.chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        el.fetchQuery.value = chip.dataset.q;
        runMultiFetch();
      });
    });

    el.selectAllFetchedBtn.addEventListener('click', () => {
      selectedIds = new Set(fetchedItems.map((i) => i.id));
      renderFetchGrid();
    });

    el.clearFetchedSelBtn.addEventListener('click', () => {
      selectedIds.clear();
      renderFetchGrid();
    });

    el.publishSelectedBtn.addEventListener('click', publishSelected);
    el.addBulkUrlsBtn.addEventListener('click', addBulkUrls);

    el.clearCustomLibBtn.addEventListener('click', async () => {
      if (isLiveBackend()) {
        try {
          await FB.clearAllWallpapers();
          cloudCustomWallpapers = [];
        } catch (err) {
          toast(`Clear failed: ${err.message || err}`);
          return;
        }
      }
      safeSave(STORAGE.customWallpapers, []);
      refreshAllUI();
      toast('Custom library cleared');
    });
  }

  /* -------------------- Init -------------------- */
  function init() {
    applyTheme(safeLoad(STORAGE.theme, 'dark'));
    bindEvents();

    if (isLiveBackend()) {
      const userLbl = document.querySelector('label[for="adminUser"]');
      if (userLbl) userLbl.textContent = 'Admin email';
      el.adminUser.type = 'email';
      el.adminUser.placeholder = 'admin@example.com';
      const note = document.querySelector('.login-note');
      if (note) note.textContent = 'Secured by Firebase Authentication & Firestore Admin Roles (/admins/{uid}).';

      const gWrap = $('adminGoogleWrap');
      const gBtn = $('adminGoogleBtn');
      if (gWrap && gBtn) {
        gWrap.classList.remove('hidden');
        gBtn.classList.remove('hidden');
        gBtn.addEventListener('click', async () => {
          el.loginError.classList.add('hidden');
          gBtn.disabled = true;
          try {
            const { user } = await FB.signInWithProvider('google');
            const ok = await FB.checkIsAdmin(user);
            if (!ok) {
              await FB.signOut();
              showAlert(
                el.loginError,
                `Signed in, but this Google account is not granted Admin access yet. Add UID "${user.uid}" to Firestore -> admins collection with { active: true }.`,
                'err'
              );
              return;
            }
            const label = user.displayName || user.email || 'Admin';
            saveAdminSession(label, true);
            await syncFromFirestore();
            toast('Signed in with Google');
            showAdminDashboard({ username: label });
          } catch (err) {
            showAlert(el.loginError, FB.formatAuthError(err), 'err');
          } finally {
            gBtn.disabled = false;
          }
        });
      }

      FB.onAuthStateChanged(async (user) => {
        if (!user) {
          showLoginScreen();
          return;
        }
        const ok = await FB.checkIsAdmin(user);
        if (ok) {
          await syncFromFirestore();
          showAdminDashboard({ username: user.displayName || user.email || 'Admin' });
        } else {
          showLoginScreen();
        }
      });
      return;
    }

    const session = getAdminSession();
    if (session && session.username === ADMIN_USER) {
      showAdminDashboard(session);
    } else {
      showLoginScreen();
    }
  }

  init();
})();
