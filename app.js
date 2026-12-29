/* ==========================================================
   PrismWall — Expressive Wallpaper Web App Engine
   Powered by Pexels API + Verified Curated Pexels Showcase
   ========================================================== */

(function () {
  'use strict';

  const STORAGE = {
    theme: 'prismwall_theme_v1',
    apiKey: 'prismwall_pexels_key_v1',
    pixabayKey: 'uiwallpapers_pixabay_key_v1',
    favorites: 'prismwall_favs_v1',
    collections: 'prismwall_cols_v1',
    density: 'prismwall_density_v1',
    settings: 'uiwallpapers_settings_v1',
    customWallpapers: 'uiwallpapers_custom_wallpapers_v1',
  };

  const CATEGORIES = [
    { id: 'featured', label: 'Featured', query: '' },
    { id: 'marvel', label: 'Marvel', query: 'marvel superhero avengers' },
    { id: 'anime', label: 'Anime', query: 'anime illustration scenery' },
    { id: 'cartoon', label: 'Cartoon', query: 'cartoon illustration colorful' },
    { id: 'comics', label: 'Comics', query: 'superhero comic art' },
    { id: 'gaming', label: 'Gaming', query: 'video game fantasy landscape' },
    { id: 'god', label: 'God', query: 'lord shiva krishna ganesha hanuman buddha divine' },
    { id: 'amoled', label: 'Dark', query: 'dark night minimal aesthetic' },
    { id: 'minimal', label: 'Minimal', query: 'minimalist aesthetic' },
    { id: 'mountains', label: 'Mountains', query: 'mountain landscape' },
    { id: 'cyberpunk', label: 'Cyberpunk', query: 'cyberpunk neon city night' },
    { id: 'technology', label: 'Technology', query: 'technology futuristic circuit minimal' },
    { id: 'space', label: 'Space', query: 'galaxy nebula starry night' },
    { id: 'nature', label: 'Nature', query: 'nature forest mist' },
    { id: 'ocean', label: 'Ocean', query: 'ocean waves turquoise' },
    { id: 'abstract', label: 'Abstract', query: 'abstract colorful fluid texture' },
    { id: 'pastel', label: 'Pastel', query: 'pastel sky clouds aesthetic' },
    { id: 'city', label: 'City', query: 'city skyline night lights' },
    { id: 'architecture', label: 'Architecture', query: 'modern minimalist architecture' },
    { id: 'cars', label: 'Cars', query: 'sports car dark aesthetic' },
    { id: 'botanical', label: 'Botanical', query: 'autumn leaves forest aesthetic' },
  ];

  const PEXELS_COLORS = [
    { id: 'red', name: 'Red', hex: '#ef4444' },
    { id: 'orange', name: 'Orange', hex: '#f97316' },
    { id: 'yellow', name: 'Yellow', hex: '#eab308' },
    { id: 'green', name: 'Green', hex: '#22c55e' },
    { id: 'turquoise', name: 'Turquoise', hex: '#06b6d4' },
    { id: 'blue', name: 'Blue', hex: '#3b82f6' },
    { id: 'violet', name: 'Violet', hex: '#8b5cf6' },
    { id: 'pink', name: 'Pink', hex: '#ec4899' },
    { id: 'brown', name: 'Brown', hex: '#92400e' },
    { id: 'black', name: 'Black', hex: '#18181b' },
    { id: 'gray', name: 'Gray', hex: '#64748b' },
    { id: 'white', name: 'White', hex: '#f8fafc' },
  ];

  const EXPORT_PRESETS = {
    original: { label: 'Original', w: 0, h: 0 },
    mobile_hd: { label: 'Mobile HD', w: 1080, h: 2400 },
    mobile_promax: { label: 'Pro Max', w: 1290, h: 2796 },
    mobile_4k: { label: 'Mobile 4K', w: 1440, h: 3200 },
    desktop_fhd: { label: 'Full HD', w: 1920, h: 1080 },
    desktop_qhd: { label: 'QHD', w: 2560, h: 1440 },
    ultrawide: { label: '21:9', w: 3440, h: 1440 },
    desktop_4k: { label: '4K UHD', w: 3840, h: 2160 },
    desktop_6k: { label: '6K', w: 6016, h: 3384 },
    desktop_8k: { label: '8K', w: 7680, h: 4320 },
    tablet: { label: 'Tablet 3:4', w: 2048, h: 2732 },
  };

  const DEFAULT_FILTERS = {
    blur: 0,
    brightness: 100,
    contrast: 100,
    saturation: 100,
    dim: 0,
    zoom: 100,
    rotate: 0,
  };

  /* -------------------- App State -------------------- */
  const state = {
    apiKey: safeLoad(STORAGE.apiKey, ''),
    pixabayKey: safeLoad(STORAGE.pixabayKey, ''),
    theme: safeLoad(STORAGE.theme, 'dark'),
    density: safeLoad(STORAGE.density, 'normal'),
    favorites: safeLoad(STORAGE.favorites, {}), // map id -> photo snapshot
    collections: safeLoad(STORAGE.collections, [
      { id: 'col_daily', name: 'Daily Rotation', items: [] },
      { id: 'col_phone', name: 'Phone Lockscreens', items: [] },
    ]),
    device: 'all', // all | desktop | mobile
    category: 'featured',
    query: '',
    color: '',
    resFilter: 'all', // all | 4k | 6k | 8k
    sort: 'curated',
    fitMode: 'contain', // contain | cover | none
    beforeAfter: false,
    page: 1,
    hasMore: false,
    loading: false,
    items: [], // currently displayed normalized photo items
    apiRemaining: null,
    heroPairIndex: 0,
    studioIndex: -1,
    studioPhoto: null,
    previewMode: 'clean', // clean | desktop | lockscreen | homescreen
    darkClock: false,
    showExtras: true,
    cropFocus: 'center',
    filters: { ...DEFAULT_FILTERS },
    drawerTab: 'favorites',
    activeRequestId: 0,
  };

  /* -------------------- DOM Refs -------------------- */
  const $ = (id) => document.getElementById(id);

  const el = {
    topHeader: $('topHeader'),
    brandHome: $('brandHome'),
    searchInput: $('searchInput'),
    searchClear: $('searchClear'),
    colorTrigger: $('colorTrigger'),
    colorDotIndicator: $('colorDotIndicator'),
    colorPopover: $('colorPopover'),
    colorSwatches: $('colorSwatches'),
    colorReset: $('colorReset'),
    devicePillBg: $('devicePillBg'),
    openSavedBtn: $('openSavedBtn'),
    savedBadge: $('savedBadge'),
    themeToggle: $('themeToggle'),
    heroSourceChip: $('heroSourceChip'),
    heroSourceText: $('heroSourceText'),
    heroExploreDesktop: $('heroExploreDesktop'),
    heroExploreMobile: $('heroExploreMobile'),
    heroSurpriseBtn: $('heroSurpriseBtn'),
    metricCount: $('metricCount'),
    stageDesktopCard: $('stageDesktopCard'),
    stageMobileCard: $('stageMobileCard'),
    heroDesktopImg: $('heroDesktopImg'),
    heroMobileImg: $('heroMobileImg'),
    heroDesktopTime: $('heroDesktopTime'),
    heroPhoneTime: $('heroPhoneTime'),
    heroPhoneDate: $('heroPhoneDate'),
    stageCycleBtn: $('stageCycleBtn'),
    categoriesStrip: $('categoriesStrip'),
    catPillBg: $('catPillBg'),
    pmodePillBg: $('pmodePillBg'),
    drawerPillBg: $('drawerPillBg'),
    studioTopDownloadBtn: $('studioTopDownloadBtn'),
    studioTopDownloadText: $('studioTopDownloadText'),
    galleryHeading: $('galleryHeading'),
    resultCount: $('resultCount'),
    activeColorChip: $('activeColorChip'),
    activeColorSwatch: $('activeColorSwatch'),
    activeColorName: $('activeColorName'),
    clearActiveColor: $('clearActiveColor'),
    resFilterSelect: $('resFilterSelect'),
    sortSelect: $('sortSelect'),
    emptyRetryBtn: $('emptyRetryBtn'),
    scrollSentinel: $('scrollSentinel'),
    galleryGrid: $('galleryGrid'),
    skeletonGrid: $('skeletonGrid'),
    emptyState: $('emptyState'),
    emptyTitle: $('emptyTitle'),
    emptyDesc: $('emptyDesc'),
    emptyResetBtn: $('emptyResetBtn'),
    loadMoreBtn: $('loadMoreBtn'),
    loadSpinner: $('loadSpinner'),
    loadMoreText: $('loadMoreText'),
    footerShortcutsBtn: $('footerShortcutsBtn'),
    mnavSavedBtn: $('mnavSavedBtn'),
    // Studio
    studioModal: $('studioModal'),
    studioOrientBadge: $('studioOrientBadge'),
    studioTitle: $('studioTitle'),
    studioFavBtn: $('studioFavBtn'),
    studioCloseBtn: $('studioCloseBtn'),
    studioPrevBtn: $('studioPrevBtn'),
    studioNextBtn: $('studioNextBtn'),
    mockupContainer: $('mockupContainer'),
    studioImg: $('studioImg'),
    studioDimOverlay: $('studioDimOverlay'),
    mockDeskDate: $('mockDeskDate'),
    mockDeskTime: $('mockDeskTime'),
    mockPhoneSmallTime: $('mockPhoneSmallTime'),
    mockLockDate: $('mockLockDate'),
    mockLockTime: $('mockLockTime'),
    mockupInlineTools: $('mockupInlineTools'),
    toggleClockToneBtn: $('toggleClockToneBtn'),
    toggleMockExtrasBtn: $('toggleMockExtrasBtn'),
    studioAvatar: $('studioAvatar'),
    studioPhotographer: $('studioPhotographer'),
    studioCategoryLabel: $('studioCategoryLabel'),
    studioPexelsLink: $('studioPexelsLink'),
    studioRes: $('studioRes'),
    studioRatio: $('studioRatio'),
    studioFormat: $('studioFormat'),
    studioSize: $('studioSize'),
    studioDownloads: $('studioDownloads'),
    studioColorBtn: $('studioColorBtn'),
    studioColorSwatch: $('studioColorSwatch'),
    studioColorHex: $('studioColorHex'),
    exportPresetNote: $('exportPresetNote'),
    exportPresetSelect: $('exportPresetSelect'),
    exportScaleBadge: $('exportScaleBadge'),
    exportFormatSelect: $('exportFormatSelect'),
    cropFocusRow: $('cropFocusRow'),
    dlProgressWrap: $('dlProgressWrap'),
    dlProgressFill: $('dlProgressFill'),
    dlProgressLabel: $('dlProgressLabel'),
    studioDownloadBtn: $('studioDownloadBtn'),
    studioDownloadText: $('studioDownloadText'),
    studioCopyUrlBtn: $('studioCopyUrlBtn'),
    studioSaveToColBtn: $('studioSaveToColBtn'),
    studioSimilarColorBtn: $('studioSimilarColorBtn'),
    studioReportBtn: $('studioReportBtn'),
    beforeAfterBtn: $('beforeAfterBtn'),
    studioFullscreenBtn: $('studioFullscreenBtn'),
    resetFiltersBtn: $('resetFiltersBtn'),
    sliderZoom: $('sliderZoom'),
    valZoom: $('valZoom'),
    valRotate: $('valRotate'),
    sliderBlur: $('sliderBlur'),
    sliderBrightness: $('sliderBrightness'),
    sliderContrast: $('sliderContrast'),
    sliderSaturation: $('sliderSaturation'),
    sliderDim: $('sliderDim'),
    valBlur: $('valBlur'),
    valBrightness: $('valBrightness'),
    valContrast: $('valContrast'),
    valSaturation: $('valSaturation'),
    valDim: $('valDim'),
    collectionPicker: $('collectionPicker'),
    cpCloseBtn: $('cpCloseBtn'),
    cpList: $('cpList'),
    cpNewForm: $('cpNewForm'),
    cpNewInput: $('cpNewInput'),
    // Saved Drawer
    savedDrawer: $('savedDrawer'),
    savedSummary: $('savedSummary'),
    closeSavedBtn: $('closeSavedBtn'),
    drawerBody: $('drawerBody'),
    // Shortcuts Modal
    shortcutsModal: $('shortcutsModal'),
    closeShortcutsBtn: $('closeShortcutsBtn'),
    toastHost: $('toastHost'),
  };

  /* -------------------- Utilities -------------------- */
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
      // Storage quota fallback ignored
    }
  }

  function isPexelsLive() {
    return Boolean(state.apiKey && state.apiKey.trim().length > 10);
  }

  function isPixabayLive() {
    return Boolean(state.pixabayKey && state.pixabayKey.trim().length > 10);
  }

  function isLiveMode() {
    return isPexelsLive() || isPixabayLive();
  }

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, (m) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[m]));
  }

  function hexToRgb(hex) {
    if (!hex) return null;
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return null;
    const n = parseInt(clean, 16);
    if (Number.isNaN(n)) return null;
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function colorDistance(hexA, hexB) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    if (!a || !b) return 999;
    return Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b);
  }

  function nearestPexelsColor(hex) {
    let best = PEXELS_COLORS[5];
    let min = Infinity;
    for (const c of PEXELS_COLORS) {
      const d = colorDistance(hex, c.hex);
      if (d < min) {
        min = d;
        best = c;
      }
    }
    return best.id;
  }

  function formatRatio(w, h) {
    if (!w || !h) return '—';
    const r = w / h;
    if (r >= 2.05) return '21:9';
    if (r >= 1.65) return '16:9';
    if (r >= 1.45) return '16:10';
    if (r >= 1.25) return '4:3';
    if (r >= 0.92) return '1:1';
    if (r >= 0.7) return '3:4';
    if (r >= 0.59) return '2:3';
    return '9:19';
  }

  function getOrientation(w, h) {
    return h > w * 1.04 ? 'mobile' : 'desktop';
  }

  function normalizePexelsPhoto(p) {
    const w = p.width || 1600;
    const h = p.height || 1000;
    const orient = getOrientation(w, h);
    const id = String(p.id);
    const base = `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg`;
    return {
      id,
      title: (p.alt && p.alt.trim()) ? p.alt.trim() : `${orient === 'mobile' ? 'Portrait' : 'Widescreen'} Study`,
      photographer: p.photographer || 'UIwallpapers',
      photographerUrl: p.photographer_url || `https://www.pexels.com/photo/${id}/`,
      url: p.url || `https://www.pexels.com/photo/${id}/`,
      width: w,
      height: h,
      orientation: orient,
      avgColor: p.avg_color || '#334155',
      category: state.category,
      popularity: 100,
      thumb: p.src?.large || `${base}?auto=compress&cs=tinysrgb&w=800`,
      preview: p.src?.large2x || `${base}?auto=compress&cs=tinysrgb&w=1600`,
      original: p.src?.original || `${base}?auto=compress&cs=tinysrgb&w=3840`,
    };
  }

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
    }, 2400);
  }

  function debounce(fn, delay) {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), delay);
    };
  }

  /* -------------------- Dynamic Accent (Neutralized) -------------------- */
  function applyDynamicAccent() {
    // Keep neutral monochrome chrome so photography carries all color.
  }

  function resetDynamicAccent() {
    // No-op: neutral CSS tokens handle light/dark themes.
  }

  /* -------------------- Theme -------------------- */
  function applyTheme(theme, persistCloud = true) {
    state.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    safeSave(STORAGE.theme, theme);
    if (persistCloud) syncUserPrefsToCloud();
  }

  /* -------------------- Live Clocks for Mockups -------------------- */
  function updateClocks() {
    const now = new Date();
    const h24 = now.getHours();
    const m = String(now.getMinutes()).padStart(2, '0');
    const hh24 = String(h24).padStart(2, '0');
    const h12 = h24 % 12 || 12;
    const ampm = h24 >= 12 ? 'PM' : 'AM';
    const shortDate = now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    const fullDate = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

    el.heroDesktopTime.textContent = `${hh24}:${m}`;
    el.heroPhoneTime.textContent = `${hh24}:${m}`;
    el.heroPhoneDate.textContent = shortDate;
    el.mockDeskDate.textContent = shortDate;
    el.mockDeskTime.textContent = `${h12}:${m} ${ampm}`;
    el.mockPhoneSmallTime.textContent = `${h12}:${m}`;
    el.mockLockDate.textContent = fullDate;
    el.mockLockTime.textContent = `${hh24}:${m}`;
  }

  /* -------------------- Gliding Tab Pill Helpers -------------------- */
  function glidePill(pillEl, activeBtn) {
    if (!pillEl || !activeBtn || !activeBtn.offsetWidth) return;
    pillEl.style.width = `${activeBtn.offsetWidth}px`;
    pillEl.style.transform = `translateX(${activeBtn.offsetLeft}px)`;
    pillEl.classList.add('is-ready');
  }

  function updateCategoryPill(scrollIntoView = false) {
    const strip = el.categoriesStrip;
    if (!strip) return;
    const pill = $('catPillBg') || el.catPillBg;
    const activeBtn = strip.querySelector(`.cat-chip[data-cat="${state.category}"]`) || strip.querySelector('.cat-chip.active');
    if (pill && activeBtn) {
      glidePill(pill, activeBtn);
      if (scrollIntoView && typeof activeBtn.scrollIntoView === 'function') {
        activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    }
  }

  function updatePreviewModePill() {
    const pill = $('pmodePillBg') || el.pmodePillBg;
    const activeBtn = document.querySelector(`.pmode-btn[data-pmode="${state.previewMode}"]`) || document.querySelector('.pmode-btn.active');
    if (pill && activeBtn) glidePill(pill, activeBtn);
  }

  function updateDrawerPill() {
    const pill = $('drawerPillBg') || el.drawerPillBg;
    const activeBtn = document.querySelector(`.drawer-tab[data-dtab="${state.drawerTab}"]`) || document.querySelector('.drawer-tab.active');
    if (pill && activeBtn) glidePill(pill, activeBtn);
  }

  /* -------------------- Segmented Device Pill Position -------------------- */
  function updateDevicePill() {
    const btns = Array.from(document.querySelectorAll('.device-btn'));
    const activeBtn = btns.find((b) => b.dataset.device === state.device) || btns[0];
    btns.forEach((b) => {
      const active = b === activeBtn;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
    });
    if (el.devicePillBg && activeBtn && activeBtn.offsetWidth) {
      el.devicePillBg.style.width = `${activeBtn.offsetWidth}px`;
      el.devicePillBg.style.transform = `translateX(${activeBtn.offsetLeft - 3}px)`;
    }
    document.querySelectorAll('.mnav-btn[data-device]').forEach((b) => {
      b.classList.toggle('active', b.dataset.device === state.device);
    });
  }

  /* -------------------- Source Status UI (Public-Neutral) -------------------- */
  function updateApiStatusUI() {
    const live = isLiveMode();
    const totalCurated = getShowcaseList().length;
    el.heroSourceChip.classList.toggle('is-live', live);
    el.heroSourceText.textContent = live ? 'Live Library' : 'Curated Collection';
    el.metricCount.textContent = live ? `${totalCurated}+` : `${totalCurated}`;
  }

  const FB = window.UIW_FIREBASE || null;
  function isCloudReady() {
    return Boolean(FB && FB.isReady());
  }
  let cloudCustomList = null;
  let cloudSettings = null;
  let cloudUid = null;
  let cloudProfile = null;
  let cloudStats = {};
  let cloudHistory = [];
  let cloudRecent = [];
  const fileSizeCache = new Map();
  let unsubProfile = null;
  let unsubFavs = null;
  let unsubCols = null;

  function cleanupCloudListeners() {
    if (unsubProfile) { unsubProfile(); unsubProfile = null; }
    if (unsubFavs) { unsubFavs(); unsubFavs = null; }
    if (unsubCols) { unsubCols(); unsubCols = null; }
  }

  function hideAuthGate() {
    const gate = $('authGate');
    if (gate) {
      gate.setAttribute('aria-busy', 'false');
      gate.classList.add('is-hidden');
    }
  }

  function syncUserPrefsToCloud() {
    if (!isCloudReady() || !cloudUid) return;
    FB.updateUserProfile(cloudUid, {
      preferences: {
        theme: state.theme,
        density: state.density,
      },
    }).catch((e) => console.warn(e));
  }

  function updateAccountStatsUI() {
    const fEl = $('acctStatFavs');
    const cEl = $('acctStatCols');
    const dEl = $('acctStatDls');
    if (fEl) fEl.textContent = String(Object.keys(state.favorites).length);
    if (cEl) cEl.textContent = String(state.collections.length);
    if (dEl) dEl.textContent = String((cloudProfile && Number(cloudProfile.downloadsCount)) || 0);
  }

  function getCustomWallpapers() {
    if (isCloudReady() && Array.isArray(cloudCustomList) && cloudCustomList.length) {
      return cloudCustomList;
    }
    const arr = safeLoad(STORAGE.customWallpapers, []);
    return Array.isArray(arr) ? arr : [];
  }

  function getPerPage() {
    if (isCloudReady() && cloudSettings && Number(cloudSettings.perPage) >= 12) {
      return Math.min(80, Number(cloudSettings.perPage));
    }
    const s = safeLoad(STORAGE.settings, {});
    const val = Number(s.perPage);
    return val >= 12 && val <= 80 ? val : 40;
  }

  async function hydrateCloudCatalog() {
    if (!isCloudReady()) return;
    try {
      const [walls, settings, stats] = await Promise.all([
        FB.listWallpapers(),
        FB.getGallerySettings(),
        FB.loadAllDownloadStats(),
      ]);
      if (stats && typeof stats === 'object') cloudStats = stats;
      if (Array.isArray(walls) && walls.length) {
        cloudCustomList = walls;
        safeSave(STORAGE.customWallpapers, walls);
        updateApiStatusUI();
        updateHeroStage();
        loadWallpapers(true);
      } else if (stats && typeof stats === 'object') {
        renderGallery();
      }
      if (settings && typeof settings === 'object') {
        cloudSettings = settings;
        safeSave(STORAGE.settings, settings);
      }
    } catch (err) {
      console.warn('[UIwallpapers] Cloud catalog load skipped:', err);
    }
  }

  async function hydrateUserCloudLibrary(user) {
    if (!isCloudReady() || !user) return;
    cleanupCloudListeners();
    cloudUid = user.uid;
    try {
      const profile = await FB.ensureUserProfile(user);
      if (profile) {
        cloudProfile = profile;
        FB.writeCachedSession(profile, true);
        if (profile.preferences) {
          if (profile.preferences.theme === 'dark' || profile.preferences.theme === 'light') {
            applyTheme(profile.preferences.theme, false);
          }
          if (['cozy', 'normal', 'compact'].includes(profile.preferences.density)) {
            state.density = profile.preferences.density;
            safeSave(STORAGE.density, state.density);
            document.querySelectorAll('.density-btn').forEach((b) => b.classList.toggle('active', b.dataset.density === state.density));
          }
        }
      }

      // Live real-time subscriptions strictly to the logged-in user's own docs
      unsubProfile = FB.subscribeUserProfile(user.uid, (data) => {
        cloudProfile = data;
        FB.writeCachedSession(data, true);
        syncHeaderAuth();
        updateAccountStatsUI();
      });

      let firstFavs = true;
      unsubFavs = FB.subscribeUserFavorites(user.uid, (favMap) => {
        if (firstFavs) {
          firstFavs = false;
          // Push any pre-existing local-only favorites up to user's cloud library once
          const merged = { ...state.favorites, ...favMap };
          Object.entries(merged).forEach(([id, item]) => {
            if (!favMap[id]) FB.setFavorite(user.uid, item, true).catch(() => {});
          });
          state.favorites = merged;
        } else {
          state.favorites = favMap;
        }
        safeSave(STORAGE.favorites, state.favorites);
        updateSavedBadge();
        updateAccountStatsUI();
        renderGallery();
        if (!el.savedDrawer.classList.contains('hidden')) renderDrawer();
      });

      unsubCols = FB.subscribeUserCollections(user.uid, (cols) => {
        if (cols.length) {
          state.collections = cols;
          safeSave(STORAGE.collections, cols);
        }
        updateSavedBadge();
        updateAccountStatsUI();
        if (!el.savedDrawer.classList.contains('hidden')) renderDrawer();
      });

      // Load user's own history & recently viewed lists
      Promise.all([
        FB.loadDownloadHistory(user.uid),
        FB.loadRecentlyViewed(user.uid),
      ]).then(([hist, rec]) => {
        cloudHistory = Array.isArray(hist) ? hist : [];
        cloudRecent = Array.isArray(rec) ? rec : [];
        if (!el.savedDrawer.classList.contains('hidden')) renderDrawer();
      }).catch(() => {});

      syncHeaderAuth();
      updateAccountStatsUI();
    } catch (err) {
      console.warn('[UIwallpapers] Cloud user sync warning:', err);
    }
  }

  /* -------------------- Hero Spotlight Stage -------------------- */
  function getShowcaseList() {
    const custom = getCustomWallpapers();
    const builtin = window.CURATED_WALLPAPERS || [];
    if (!custom.length) return builtin;
    const seen = new Set(custom.map((w) => w.id));
    return custom.concat(builtin.filter((w) => !seen.has(w.id)));
  }

  function updateHeroStage(animate = false) {
    const all = getShowcaseList();
    const desktops = all.filter((w) => w.orientation === 'desktop');
    const mobiles = all.filter((w) => w.orientation === 'mobile');
    if (!desktops.length || !mobiles.length) return;

    const dItem = desktops[state.heroPairIndex % desktops.length];
    const mItem = mobiles[state.heroPairIndex % mobiles.length];
    const nextD = desktops[(state.heroPairIndex + 1) % desktops.length];
    const nextM = mobiles[(state.heroPairIndex + 1) % mobiles.length];

    const applyImages = () => {
      el.heroDesktopImg.src = dItem.preview || dItem.original || dItem.thumb;
      el.heroDesktopImg.alt = dItem.title;
      el.stageDesktopCard.dataset.id = dItem.id;

      el.heroMobileImg.src = mItem.preview || mItem.original || mItem.thumb;
      el.heroMobileImg.alt = mItem.title;
      el.stageMobileCard.dataset.id = mItem.id;

      if (!state.color) {
        applyDynamicAccent(dItem.avgColor);
      }

      // Preload next pair smoothly for zero-blink auto-slide
      [nextD, nextM].forEach((nxt) => {
        if (nxt && (nxt.preview || nxt.original)) {
          const pre = new Image();
          pre.src = nxt.preview || nxt.original;
        }
      });
    };

    if (animate) {
      el.heroDesktopImg.classList.add('is-swapping');
      el.heroMobileImg.classList.add('is-swapping');
      setTimeout(() => {
        applyImages();
        requestAnimationFrame(() => {
          el.heroDesktopImg.classList.remove('is-swapping');
          el.heroMobileImg.classList.remove('is-swapping');
        });
      }, 240);
    } else {
      applyImages();
    }
  }

  let heroSlideTimer = null;
  function startHeroAutoSlide() {
    clearInterval(heroSlideTimer);
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    heroSlideTimer = setInterval(() => {
      if (document.hidden) return;
      state.heroPairIndex += 1;
      updateHeroStage(true);
    }, 4200);
  }

  function bindHero3DTilt() {
    const stage = document.querySelector('.hero-stage');
    if (!stage) return;
    stage.addEventListener('pointerenter', () => clearInterval(heroSlideTimer));
    stage.addEventListener('pointerleave', () => {
      stage.style.setProperty('--tilt-x', '0deg');
      stage.style.setProperty('--tilt-y', '0deg');
      startHeroAutoSlide();
    });
    stage.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const rect = stage.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      stage.style.setProperty('--tilt-y', `${(px * 14).toFixed(2)}deg`);
      stage.style.setProperty('--tilt-x', `${(-py * 10).toFixed(2)}deg`);
    });
  }

  /* -------------------- Render Categories & Color Swatches -------------------- */
  function renderCategories() {
    el.categoriesStrip.innerHTML = `<span class="tab-glide-pill" id="catPillBg" aria-hidden="true"></span>` + CATEGORIES.map((cat) => `
      <button type="button" class="cat-chip ${state.category === cat.id ? 'active' : ''}" data-cat="${cat.id}" role="tab" aria-selected="${state.category === cat.id}">
        <span>${escapeHtml(cat.label)}</span>
      </button>
    `).join('');
    el.catPillBg = $('catPillBg');

    el.categoriesStrip.querySelectorAll('.cat-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.category = btn.dataset.cat;
        if (state.category !== 'featured') {
          state.query = '';
          el.searchInput.value = '';
          el.searchClear.classList.add('hidden');
        }
        el.categoriesStrip.querySelectorAll('.cat-chip').forEach((c) => {
          const act = c.dataset.cat === state.category;
          c.classList.toggle('active', act);
          c.setAttribute('aria-selected', String(act));
        });
        updateCategoryPill(true);
        loadWallpapers(true);
      });
    });

    requestAnimationFrame(() => updateCategoryPill(false));
  }

  function renderColorSwatches() {
    el.colorSwatches.innerHTML = PEXELS_COLORS.map((c) => `
      <button type="button" class="swatch-btn ${state.color === c.id ? 'active' : ''}" data-color="${c.id}" style="background:${c.hex}" title="${c.name}" aria-label="${c.name}"></button>
    `).join('');

    el.colorSwatches.querySelectorAll('.swatch-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        setColorFilter(state.color === btn.dataset.color ? '' : btn.dataset.color);
        el.colorPopover.classList.add('hidden');
        el.colorTrigger.setAttribute('aria-expanded', 'false');
      });
    });
  }

  function setColorFilter(colorId) {
    state.color = colorId;
    const found = PEXELS_COLORS.find((c) => c.id === colorId);
    if (found) {
      el.colorDotIndicator.style.background = found.hex;
      el.activeColorChip.classList.remove('hidden');
      el.activeColorSwatch.style.background = found.hex;
      el.activeColorName.textContent = found.name;
      applyDynamicAccent(found.hex);
    } else {
      el.colorDotIndicator.style.background = 'conic-gradient(#ef4444, #f59e0b, #10b981, #06b6d4, #6366f1, #ec4899, #ef4444)';
      el.activeColorChip.classList.add('hidden');
      resetDynamicAccent();
    }
    renderColorSwatches();
    loadWallpapers(true);
  }

  /* -------------------- Data Loading (Live Pexels API OR Curated Showcase) -------------------- */
  function buildHeading() {
    const devPrefix = state.device === 'desktop' ? 'Desktop · ' : state.device === 'mobile' ? 'Mobile · ' : '';
    if (state.query.trim()) {
      return `${devPrefix}“${state.query.trim()}”`;
    }
    const cat = CATEGORIES.find((c) => c.id === state.category);
    return `${devPrefix}${cat ? cat.label : 'Featured'} Collection`;
  }

  const CURATED_FIRST_CATEGORIES = new Set(['marvel', 'anime', 'cartoon', 'comics', 'gaming', 'god']);
  const CURATED_KEYWORDS = [
    'marvel', 'avengers', 'spider', 'iron man', 'ironman', 'thor', 'hulk',
    'captain america', 'caption amirica', 'captain', 'doctor strange', 'dr strange',
    'deadpool', 'venom', 'wolverine', 'black panther', 'scarlet witch', 'wanda',
    'loki', 'thanos', 'moon knight', 'daredevil', 'guardians', 'groot', 'black widow',
    'hawkeye', 'ant-man', 'x-men',
    'anime', 'naruto', 'goku', 'dragon ball', 'one piece', 'luffy', 'zoro',
    'demon slayer', 'jujutsu', 'gojo', 'attack on titan', 'solo leveling', 'ghibli', 'manga',
    'cartoon', 'animated', 'doraemon', 'doremon', 'nobita', 'shinchan', 'shin-chan', 'crayon',
    'ben 10', 'ben10', 'omnitrix', 'tom and jerry', 'kung fu panda', 'dragon',
    'spongebob', 'simpsons', 'rick', 'adventure time', 'gravity falls', 'pokemon', 'pikachu',
    'batman', 'joker', 'superman', 'flash', 'dc', 'comic', 'superhero',
    'gaming', 'valorant', 'zelda', 'elden ring', 'god of war', 'cyberpunk', 'gta', 'halo',
    'god', 'shiva', 'mahadev', 'krishna', 'ganesha', 'ganesh', 'hanuman',
    'ram', 'rama', 'durga', 'kali', 'lakshmi', 'vishnu', 'hindu', 'buddha',
    'divine', 'spiritual', 'zeus', 'mythology', 'porsche', 'lamborghini',
  ];

  const SEARCH_ALIASES = {
    doremon: 'doraemon',
    doraeman: 'doraemon',
    sinchan: 'shinchan',
    'shin chan': 'shinchan',
    'ben 10': 'ben10',
    'iron man': 'ironman',
    'caption amirica': 'captain america',
    'captain amirica': 'captain america',
    'caption america': 'captain america',
    'dr strange': 'doctor strange',
    'spider man': 'spiderman',
    'spidey': 'spiderman',
  };

  function normalizeSearchQuery(raw) {
    let q = String(raw || '').trim().toLowerCase();
    for (const [alias, canonical] of Object.entries(SEARCH_ALIASES)) {
      if (q.includes(alias)) q = q.replaceAll(alias, canonical);
    }
    return q;
  }

  function shouldPreferCurated() {
    if (CURATED_FIRST_CATEGORIES.has(state.category)) return true;
    const q = state.query.trim().toLowerCase();
    if (q && CURATED_KEYWORDS.some((kw) => q.includes(kw))) return true;
    return false;
  }

  async function loadWallpapers(reset = true) {
    if (reset) {
      state.page = 1;
      state.items = [];
      state.hasMore = false;
      el.galleryGrid.innerHTML = '';
      el.emptyState.classList.add('hidden');
      showSkeletons(true);
    }

    const reqId = ++state.activeRequestId;
    state.loading = true;
    el.galleryHeading.textContent = buildHeading();
    updateLoadMoreUI();

    // Always serve verified curated + Firestore catalog for Marvel/Anime/Cartoon/Comics/Gaming
    // so stock-photo APIs never hide or break those categories.
    if (shouldPreferCurated()) {
      await loadFromShowcase(reset, reqId);
    } else if (isPexelsLive()) {
      await fetchFromPexels(reset, reqId);
    } else if (isPixabayLive()) {
      await fetchFromPixabay(reset, reqId);
    } else {
      await loadFromShowcase(reset, reqId);
    }
  }

  function normalizePixabayPhoto(p) {
    const w = p.imageWidth || 1920;
    const h = p.imageHeight || 1080;
    const orient = getOrientation(w, h);
    const title = (p.tags || 'High-res Study')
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
      orientation: orient,
      avgColor: '#27272a',
      category: state.category,
      popularity: Math.min(99, Math.round((p.likes || 50) / 10) + 60),
      thumb: p.webformatURL || p.previewURL,
      preview: p.largeImageURL || p.webformatURL,
      original: p.largeImageURL || p.webformatURL,
    };
  }

  async function fetchFromPixabay(reset, reqId) {
    const catObj = CATEGORIES.find((c) => c.id === state.category);
    const effectiveQuery = state.query.trim() || (catObj ? catObj.query : '') || 'wallpaper';
    const perPage = Math.max(20, Math.min(80, getPerPage()));
    const params = new URLSearchParams({
      key: state.pixabayKey.trim(),
      q: effectiveQuery,
      page: String(state.page),
      per_page: String(perPage),
      safesearch: 'true',
      image_type: ['anime', 'cartoon', 'comics', 'abstract'].includes(state.category) ? 'all' : 'photo',
    });
    if (state.device === 'desktop') params.set('orientation', 'horizontal');
    if (state.device === 'mobile') params.set('orientation', 'vertical');

    try {
      const res = await fetch(`https://pixabay.com/api/?${params.toString()}`);
      if (!res.ok) throw new Error('Could not reach live catalog.');
      const data = await res.json();
      if (reqId !== state.activeRequestId) return;

      let photos = (data.hits || []).map(normalizePixabayPhoto);
      if (state.device !== 'all') {
        photos = photos.filter((p) => p.orientation === state.device);
      }
      if (state.sort === 'resolution') {
        photos.sort((a, b) => (b.width * b.height) - (a.width * a.height));
      }

      if (!photos.length && reset) {
        await loadFromShowcase(reset, reqId);
        return;
      }

      if (reset) {
        state.items = photos;
      } else {
        const seen = new Set(state.items.map((x) => x.id));
        state.items = state.items.concat(photos.filter((x) => !seen.has(x.id)));
      }

      state.hasMore = state.items.length < (data.totalHits || 0);
      state.loading = false;
      showSkeletons(false);
      renderGallery();
      el.resultCount.textContent = `${(data.totalHits || state.items.length).toLocaleString()} wallpapers`;
      updateLoadMoreUI();
    } catch {
      if (reqId !== state.activeRequestId) return;
      state.loading = false;
      showSkeletons(false);
      toast('Live catalog unavailable — showing curated collection');
      await loadFromShowcase(reset, reqId);
    }
  }

  async function fetchFromPexels(reset, reqId) {
    const catObj = CATEGORIES.find((c) => c.id === state.category);
    const effectiveQuery = state.query.trim() || (catObj ? catObj.query : '');
    const needsSearch = Boolean(effectiveQuery || state.device !== 'all' || state.color);
    const perPage = getPerPage();

    let endpoint;
    if (!needsSearch) {
      endpoint = `https://api.pexels.com/v1/curated?page=${state.page}&per_page=${perPage}`;
    } else {
      const params = new URLSearchParams();
      params.set('query', effectiveQuery || 'aesthetic wallpaper');
      params.set('page', String(state.page));
      params.set('per_page', String(perPage));
      if (state.device === 'desktop') params.set('orientation', 'landscape');
      if (state.device === 'mobile') params.set('orientation', 'portrait');
      if (state.color) params.set('color', state.color);
      endpoint = `https://api.pexels.com/v1/search?${params.toString()}`;
    }

    try {
      const res = await fetch(endpoint, {
        headers: { Authorization: state.apiKey.trim() },
      });

      const rem = res.headers.get('X-Ratelimit-Remaining');
      if (rem !== null) {
        state.apiRemaining = rem;
        updateApiStatusUI();
      }

      if (!res.ok) {
        throw new Error('Could not reach live catalog.');
      }

      const data = await res.json();
      if (reqId !== state.activeRequestId) return;

      let photos = (data.photos || []).map(normalizePexelsPhoto);
      if (state.device !== 'all') {
        // Ensure strict match with orientation filter
        photos = photos.filter((p) => p.orientation === state.device);
      }

      if (state.sort === 'resolution') {
        photos.sort((a, b) => (b.width * b.height) - (a.width * a.height));
      }

      if (!photos.length && reset) {
        await loadFromShowcase(reset, reqId);
        return;
      }

      if (reset) {
        state.items = photos;
      } else {
        const seen = new Set(state.items.map((x) => x.id));
        state.items = state.items.concat(photos.filter((x) => !seen.has(x.id)));
      }

      state.hasMore = Boolean(data.next_page);
      state.loading = false;
      showSkeletons(false);
      renderGallery();
      el.resultCount.textContent = `${data.total_results ? data.total_results.toLocaleString() : state.items.length} wallpapers`;
      updateLoadMoreUI();
    } catch (err) {
      if (reqId !== state.activeRequestId) return;
      state.loading = false;
      showSkeletons(false);
      toast('Live catalog unavailable — showing curated collection');
      await loadFromShowcase(reset, reqId);
    }
  }

  async function loadFromShowcase(reset, reqId) {
    // Brief silky transition feel
    await new Promise((r) => setTimeout(r, 80));
    if (reqId !== state.activeRequestId) return;

    let list = [...getShowcaseList()];

    if (state.category !== 'featured') {
      const catLower = state.category.toLowerCase();
      const matched = list.filter((w) =>
        w.category.toLowerCase().includes(catLower) ||
        (w.tags || []).some((t) => t.toLowerCase().includes(catLower))
      );
      list = matched;
    }

    if (state.query.trim()) {
      const normalized = normalizeSearchQuery(state.query);
      const qTokens = normalized.split(/\s+/).filter(Boolean);
      list = list.filter((w) => {
        const hay = `${w.title} ${w.category} ${w.photographer} ${(w.tags || []).join(' ')} ${w.orientation}`.toLowerCase();
        return qTokens.every((tok) => hay.includes(tok));
      });
    }

    if (state.color) {
      const target = PEXELS_COLORS.find((c) => c.id === state.color);
      if (target) {
        list = list.filter((w) => w.colorBucket === state.color || colorDistance(w.avgColor, target.hex) < 115);
      }
    }

    if (state.device !== 'all') {
      const orientFiltered = list.filter((w) => w.orientation === state.device);
      if (orientFiltered.length > 0) {
        list = orientFiltered;
      } else if (list.length > 0 && state.category !== 'featured') {
        toast(`Showing all ${state.category} wallpapers (auto-crops for ${state.device} export)`);
      }
    }

    if (state.resFilter && state.resFilter !== 'all') {
      list = list.filter((w) => {
        const longEdge = Math.max(w.width || 0, w.height || 0);
        if (state.resFilter === '8k') return longEdge >= 7680;
        if (state.resFilter === '6k') return longEdge >= 5760;
        if (state.resFilter === '4k') return longEdge >= 3840;
        return true;
      });
    }

    if (state.sort === 'popular') {
      list.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
    } else if (state.sort === 'downloads') {
      list.sort((a, b) => ((cloudStats[b.id]?.downloads || 0) - (cloudStats[a.id]?.downloads || 0)) || ((b.popularity || 0) - (a.popularity || 0)));
    } else if (state.sort === 'recent') {
      list.sort((a, b) => {
        const ta = a.createdAt?.seconds ? a.createdAt.seconds * 1000 : (Number(a.createdAt) || 0);
        const tb = b.createdAt?.seconds ? b.createdAt.seconds * 1000 : (Number(b.createdAt) || 0);
        return tb - ta;
      });
    } else if (state.sort === 'trending') {
      list.sort((a, b) => {
        const sa = (a.popularity || 0) + (cloudStats[a.id]?.downloads || 0) * 8;
        const sb = (b.popularity || 0) + (cloudStats[b.id]?.downloads || 0) * 8;
        return sb - sa;
      });
    } else if (state.sort === 'resolution') {
      list.sort((a, b) => (b.width * b.height) - (a.width * a.height));
    }

    const perPage = getPerPage();
    const visibleCount = state.page * perPage;
    state.items = list.slice(0, visibleCount);
    state.hasMore = list.length > visibleCount;
    state.loading = false;
    showSkeletons(false);
    renderGallery();
    el.resultCount.textContent = `${list.length} ${list.length === 1 ? 'wallpaper' : 'wallpapers'}`;
    updateLoadMoreUI();
  }

  function showSkeletons(show) {
    el.skeletonGrid.classList.toggle('hidden', !show);
    if (show) {
      const heights = [220, 340, 240, 300, 210, 360, 250, 290];
      el.skeletonGrid.innerHTML = heights.map((h) => `<div class="skeleton-card" style="height:${h}px"></div>`).join('');
    }
  }

  function updateLoadMoreUI() {
    el.loadMoreBtn.classList.toggle('hidden', !state.hasMore);
    el.loadSpinner.classList.toggle('hidden', !state.loading);
    el.loadMoreText.textContent = state.loading ? 'Loading more…' : 'Load more';
  }

  /* -------------------- JS-Balanced Masonry Grid -------------------- */
  function getColumnCount() {
    const w = window.innerWidth;
    if (state.device === 'mobile') {
      // Portrait 9:16 cards look crisp and balanced with more columns instead of giant tall blocks
      if (w < 540) return 2;
      if (w < 840) return 3;
      if (w < 1180) return state.density === 'cozy' ? 3 : state.density === 'compact' ? 5 : 4;
      return state.density === 'cozy' ? 4 : state.density === 'compact' ? 6 : 5;
    }
    if (w < 540) return state.density === 'compact' ? 2 : 1;
    if (w < 840) return state.density === 'cozy' ? 2 : 2;
    if (w < 1180) return state.density === 'cozy' ? 2 : state.density === 'compact' ? 4 : 3;
    return state.density === 'cozy' ? 3 : state.density === 'compact' ? 5 : 4;
  }

  function renderGallery() {
    if (!state.items.length) {
      el.galleryGrid.innerHTML = '';
      el.emptyState.classList.remove('hidden');
      el.emptyTitle.textContent = 'No wallpapers found';
      el.emptyDesc.textContent = 'Try a broader keyword, clear the color filter, or switch device orientation.';
      return;
    }

    el.emptyState.classList.add('hidden');
    const colCount = getColumnCount();
    const cols = Array.from({ length: colCount }, () => {
      const div = document.createElement('div');
      div.className = 'masonry-col';
      return { node: div, height: 0 };
    });

    state.items.forEach((item, idx) => {
      // Pick shortest column so masonry stays crisp & balanced
      let shortest = cols[0];
      for (let i = 1; i < cols.length; i++) {
        if (cols[i].height < shortest.height) shortest = cols[i];
      }

      const ratio = item.height / item.width;
      const clampedRatio = state.device === 'mobile'
        ? Math.max(1.2, Math.min(2.05, ratio))
        : Math.max(0.56, Math.min(1.68, ratio));
      shortest.height += clampedRatio;

      const card = buildCard(item, idx, clampedRatio);
      shortest.node.appendChild(card);
    });

    el.galleryGrid.innerHTML = '';
    cols.forEach((c) => el.galleryGrid.appendChild(c.node));
  }

  function buildCard(item, idx, displayRatio) {
    const isFav = Boolean(state.favorites[item.id]);
    const card = document.createElement('article');
    card.className = 'wall-card';
    card.style.animationDelay = `${Math.min(idx % 16, 12) * 35}ms`;
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `${item.title} (${item.orientation})`);

    const resTag = item.width >= 3800 || item.height >= 3800 ? '4K+' : item.width >= 2500 || item.height >= 2500 ? 'QHD' : 'HD';
    const dlCount = cloudStats[item.id]?.downloads || 0;

    card.innerHTML = `
      <div class="card-media" style="aspect-ratio:${(1 / displayRatio).toFixed(3)}; background:${escapeHtml(item.avgColor)};">
        <img src="${escapeHtml(item.thumb)}" alt="${escapeHtml(item.title)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" />
        <div class="card-badges-top">
          <span class="orient-pill ${item.orientation}">
            <span class="o-dot"></span>
            ${item.orientation === 'mobile' ? 'Mobile' : 'Desktop'} · ${resTag}
          </span>
          <button type="button" class="card-fav-btn ${isFav ? 'is-fav' : ''}" data-act="fav" aria-label="${isFav ? 'Remove favorite' : 'Add favorite'}">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>
          </button>
        </div>
        <div class="card-overlay">
          <div class="card-overlay-inner">
            <div class="card-meta-text">
              <div class="card-title">${escapeHtml(item.title)}</div>
              <div class="card-sub">
                <span class="card-color-dot" style="background:${escapeHtml(item.avgColor)}"></span>
                <span>${item.width}×${item.height}</span>
                ${dlCount > 0 ? `<span class="card-dl-pill">↓ ${dlCount}</span>` : ''}
              </div>
            </div>
            <div class="card-quick-actions">
              <button type="button" class="quick-act-btn" data-act="preview" title="Preview in device mockup" aria-label="Device preview">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
              </button>
              <button type="button" class="quick-act-btn" data-act="download" title="Download wallpaper" aria-label="Download wallpaper">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    const img = card.querySelector('img');
    img.addEventListener('load', () => img.classList.add('loaded'));
    let fallbackStep = 0;
    img.addEventListener('error', () => {
      if (fallbackStep === 0 && item.fallbackThumb && item.fallbackThumb !== img.src) {
        fallbackStep = 1;
        img.src = item.fallbackThumb;
      } else if (fallbackStep <= 1 && item.preview && item.preview !== img.src) {
        fallbackStep = 2;
        img.src = item.preview;
      } else if (fallbackStep <= 2 && item.original && item.original !== img.src) {
        fallbackStep = 3;
        img.src = item.original;
      } else {
        card.remove();
      }
    });
    if (img.complete && img.naturalWidth > 0) img.classList.add('loaded');

    card.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-act]');
      if (btn) {
        e.stopPropagation();
        const act = btn.dataset.act;
        if (act === 'fav') {
          toggleFavorite(item, btn);
        } else if (act === 'preview') {
          openStudio(item, item.orientation === 'mobile' ? 'lockscreen' : 'desktop');
        } else if (act === 'download') {
          triggerDownload(item, 'original', DEFAULT_FILTERS, 'center');
        }
        return;
      }
      openStudio(item, 'clean');
    });

    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openStudio(item, 'clean');
      }
    });

    return card;
  }

  /* -------------------- Favorites & Collections -------------------- */
  function toggleFavorite(item, btnEl) {
    let added = false;
    if (state.favorites[item.id]) {
      delete state.favorites[item.id];
      toast('Removed from Favorites', '♡');
    } else {
      state.favorites[item.id] = item;
      added = true;
      toast('Saved to Favorites', '♥');
    }
    safeSave(STORAGE.favorites, state.favorites);
    if (isCloudReady() && cloudUid) {
      FB.setFavorite(cloudUid, item, added).catch((e) => console.warn(e));
    }
    updateSavedBadge();
    const isFav = Boolean(state.favorites[item.id]);
    if (btnEl) btnEl.classList.toggle('is-fav', isFav);
    if (state.studioPhoto && state.studioPhoto.id === item.id) {
      el.studioFavBtn.classList.toggle('is-fav', isFav);
    }
    // Sync card button if present
    renderGalleryFavState(item.id, isFav);
    if (!el.savedDrawer.classList.contains('hidden')) {
      renderDrawer();
    }
  }

  function renderGalleryFavState(id, isFav) {
    el.galleryGrid.querySelectorAll('.wall-card').forEach((card, i) => {
      if (state.items[i] && state.items[i].id === id) {
        const b = card.querySelector('.card-fav-btn');
        if (b) b.classList.toggle('is-fav', isFav);
      }
    });
  }

  function updateSavedBadge() {
    const count = Object.keys(state.favorites).length;
    el.savedBadge.textContent = String(count);
    el.savedSummary.textContent = `${count} favorite${count === 1 ? '' : 's'} · ${state.collections.length} collection${state.collections.length === 1 ? '' : 's'}`;
  }

  function findPhotoById(id) {
    return (
      state.items.find((x) => x.id === id) ||
      state.favorites[id] ||
      getShowcaseList().find((x) => x.id === id) ||
      state.collections.flatMap((c) => c.items).find((x) => x.id === id) ||
      null
    );
  }

  function renderCollectionPicker() {
    if (!state.studioPhoto || !el.cpList) return;
    const pid = state.studioPhoto.id;
    el.cpList.innerHTML = state.collections.map((col) => {
      const inCol = col.items.some((x) => x.id === pid);
      return `
        <button type="button" class="cp-item ${inCol ? 'in-col' : ''}" data-col="${col.id}">
          <span>${escapeHtml(col.name)}</span>
          <span>${inCol ? '✓ Added' : '+ Add'}</span>
        </button>
      `;
    }).join('');

    el.cpList.querySelectorAll('.cp-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const col = state.collections.find((c) => c.id === btn.dataset.col);
        if (!col) return;
        const exists = col.items.findIndex((x) => x.id === pid);
        if (exists >= 0) {
          col.items.splice(exists, 1);
          toast(`Removed from ${col.name}`, '−');
        } else {
          col.items.unshift(state.studioPhoto);
          toast(`Added to ${col.name}`, '✓');
        }
        safeSave(STORAGE.collections, state.collections);
        if (isCloudReady() && cloudUid) {
          FB.saveUserCollection(cloudUid, col).catch((e) => console.warn(e));
        }
        renderCollectionPicker();
        updateSavedBadge();
      });
    });
  }

  function openDrawer(tab = 'favorites') {
    state.drawerTab = tab;
    document.querySelectorAll('.drawer-tab').forEach((t) => t.classList.toggle('active', t.dataset.dtab === tab));
    el.savedDrawer.classList.remove('hidden');
    requestAnimationFrame(() => updateDrawerPill());
    updateSavedBadge();
    renderDrawer();
  }

  function renderDrawer() {
    if (state.drawerTab === 'favorites') {
      const favs = Object.values(state.favorites);
      if (!favs.length) {
        el.drawerBody.innerHTML = `<div class="drawer-empty">No favorites yet.<br/>Tap the heart on any wallpaper to save it here.</div>`;
        return;
      }
      el.drawerBody.innerHTML = `<div class="drawer-grid">${favs.map((item) => `
        <div class="saved-thumb ${item.orientation === 'mobile' ? 'is-mobile' : ''}" data-open-id="${escapeHtml(item.id)}">
          <img src="${escapeHtml(item.thumb)}" alt="${escapeHtml(item.title)}" />
          <button type="button" class="saved-thumb-rm" data-rm-fav="${escapeHtml(item.id)}" aria-label="Remove favorite">×</button>
        </div>
      `).join('')}</div>`;

      el.drawerBody.querySelectorAll('[data-open-id]').forEach((card) => {
        card.addEventListener('click', (e) => {
          const rm = e.target.closest('[data-rm-fav]');
          if (rm) {
            e.stopPropagation();
            const p = state.favorites[rm.dataset.rmFav];
            if (p) toggleFavorite(p);
            return;
          }
          const p = state.favorites[card.dataset.openId];
          if (p) {
            el.savedDrawer.classList.add('hidden');
            openStudio(p, p.orientation === 'mobile' ? 'lockscreen' : 'desktop');
          }
        });
      });
    } else if (state.drawerTab === 'collections') {
      el.drawerBody.innerHTML = state.collections.map((col) => `
        <div class="collection-block">
          <div class="col-block-head">
            <strong>${escapeHtml(col.name)} <span style="opacity:.55;font-weight:600">(${col.items.length})</span></strong>
            <button type="button" data-del-col="${escapeHtml(col.id)}">Delete</button>
          </div>
          ${col.items.length ? `<div class="drawer-grid">${col.items.map((item) => `
            <div class="saved-thumb ${item.orientation === 'mobile' ? 'is-mobile' : ''}" data-open-col-item="${escapeHtml(item.id)}">
              <img src="${escapeHtml(item.thumb)}" alt="${escapeHtml(item.title)}" />
            </div>
          `).join('')}</div>` : `<div style="font-size:.8rem;color:var(--text-3)">Empty — open any wallpaper and press “+ Collection”.</div>`}
        </div>
      `).join('');

      el.drawerBody.querySelectorAll('[data-del-col]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const delId = btn.dataset.delCol;
          state.collections = state.collections.filter((c) => c.id !== delId);
          safeSave(STORAGE.collections, state.collections);
          if (isCloudReady() && cloudUid) {
            FB.deleteUserCollection(cloudUid, delId).catch((e) => console.warn(e));
          }
          updateSavedBadge();
          renderDrawer();
          toast('Collection deleted');
        });
      });
      el.drawerBody.querySelectorAll('[data-open-col-item]').forEach((card) => {
        card.addEventListener('click', () => {
          const p = findPhotoById(card.dataset.openColItem);
          if (p) {
            el.savedDrawer.classList.add('hidden');
            openStudio(p, 'clean');
          }
        });
      });
    } else if (state.drawerTab === 'recent') {
      if (!cloudRecent.length) {
        el.drawerBody.innerHTML = `<div class="drawer-empty">No recently viewed wallpapers yet.<br/>Open any wallpaper to start building your trail.</div>`;
        return;
      }
      el.drawerBody.innerHTML = `<div class="hist-list">${cloudRecent.map((r) => `
        <div class="hist-row" data-open-recent="${escapeHtml(r.wallpaperId || r.id)}">
          <img src="${escapeHtml(r.thumb)}" alt="${escapeHtml(r.title)}" loading="lazy" referrerpolicy="no-referrer" />
          <div>
            <strong>${escapeHtml(r.title)}</strong>
            <small>${escapeHtml(r.category || 'featured')} · ${escapeHtml(r.orientation || 'desktop')}</small>
          </div>
        </div>
      `).join('')}</div>`;
      el.drawerBody.querySelectorAll('[data-open-recent]').forEach((row) => {
        row.addEventListener('click', () => {
          const p = findPhotoById(row.dataset.openRecent);
          if (p) {
            el.savedDrawer.classList.add('hidden');
            openStudio(p, 'clean');
          }
        });
      });
    } else if (state.drawerTab === 'history') {
      if (!cloudHistory.length) {
        el.drawerBody.innerHTML = `<div class="drawer-empty">No downloads yet.<br/>Download any wallpaper and it will be logged here.</div>`;
        return;
      }
      el.drawerBody.innerHTML = `<div class="hist-list">${cloudHistory.map((h) => `
        <div class="hist-row" data-open-hist="${escapeHtml(h.wallpaperId)}">
          <img src="${escapeHtml(h.thumb)}" alt="${escapeHtml(h.title)}" loading="lazy" referrerpolicy="no-referrer" />
          <div>
            <strong>${escapeHtml(h.title)}</strong>
            <small>${escapeHtml(h.preset || 'original')} · ${escapeHtml((h.format || 'jpg').toUpperCase())}</small>
          </div>
        </div>
      `).join('')}</div>`;
      el.drawerBody.querySelectorAll('[data-open-hist]').forEach((row) => {
        row.addEventListener('click', () => {
          const p = findPhotoById(row.dataset.openHist);
          if (p) {
            el.savedDrawer.classList.add('hidden');
            openStudio(p, 'clean');
          }
        });
      });
    }
  }

  function detectFormatLabel(url) {
    const m = String(url || '').toLowerCase().match(/\.(png|webp|avif|jpe?g)(?:[?#]|$)/);
    if (!m) return 'JPG';
    return m[1] === 'jpeg' ? 'JPG' : m[1].toUpperCase();
  }

  function formatBytes(bytes) {
    const n = Number(bytes);
    if (!n || Number.isNaN(n)) return '—';
    if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
    return `${Math.round(n / 1024)} KB`;
  }

  async function probeRealFileSize(item) {
    if (!el.studioSize) return;
    const url = item.original || item.preview;
    if (!url) { el.studioSize.textContent = '—'; return; }
    if (fileSizeCache.has(url)) {
      el.studioSize.textContent = fileSizeCache.get(url);
      return;
    }
    el.studioSize.textContent = '…';
    try {
      const res = await fetch(url, { method: 'HEAD', mode: 'cors', referrerPolicy: 'no-referrer' });
      const len = res.headers.get('content-length');
      const label = len ? formatBytes(len) : '—';
      fileSizeCache.set(url, label);
      if (state.studioPhoto && state.studioPhoto.id === item.id) el.studioSize.textContent = label;
    } catch {
      fileSizeCache.set(url, '—');
      if (state.studioPhoto && state.studioPhoto.id === item.id) el.studioSize.textContent = '—';
    }
  }

  /* -------------------- Full-Screen Studio Modal -------------------- */
  function openStudio(item, initialMode = 'clean') {
    state.studioPhoto = item;
    state.studioIndex = state.items.findIndex((x) => x.id === item.id);
    state.previewMode = initialMode;
    state.beforeAfter = false;
    state.filters = { ...DEFAULT_FILTERS };
    el.collectionPicker?.classList.add('hidden');
    el.dlProgressWrap?.classList.add('hidden');
    el.beforeAfterBtn?.classList.remove('active');

    // Sync sliders (if sidebar controls exist)
    if (el.sliderBlur) el.sliderBlur.value = 0;
    if (el.sliderBrightness) el.sliderBrightness.value = 100;
    if (el.sliderContrast) el.sliderContrast.value = 100;
    if (el.sliderSaturation) el.sliderSaturation.value = 100;
    if (el.sliderDim) el.sliderDim.value = 0;
    if (el.sliderZoom) el.sliderZoom.value = 100;
    document.querySelectorAll('.rot-btn').forEach((b) => b.classList.toggle('active', b.dataset.rot === '0'));
    applyStudioFilters();

    // Update topbar header metadata
    if (el.studioOrientBadge) el.studioOrientBadge.textContent = item.orientation === 'mobile' ? 'MOBILE' : 'DESKTOP';
    if (el.studioTitle) el.studioTitle.textContent = item.title;
    if (el.studioFavBtn) el.studioFavBtn.classList.toggle('is-fav', Boolean(state.favorites[item.id]));

    // Optional inspector fields (safely guarded if sidebar removed)
    if (el.studioPhotographer) el.studioPhotographer.textContent = item.photographer;
    if (el.studioCategoryLabel) el.studioCategoryLabel.textContent = item.category || 'featured';
    if (el.studioAvatar) el.studioAvatar.textContent = (item.photographer || 'U').charAt(0).toUpperCase();
    if (el.studioPexelsLink) el.studioPexelsLink.href = item.url || item.original || '#';
    if (el.studioRes) el.studioRes.textContent = `${item.width} × ${item.height}`;
    if (el.studioRatio) el.studioRatio.textContent = formatRatio(item.width, item.height);
    if (el.studioFormat) el.studioFormat.textContent = detectFormatLabel(item.original || item.preview);
    if (el.studioDownloads) el.studioDownloads.textContent = String(cloudStats[item.id]?.downloads || 0);
    if (el.studioColorSwatch) el.studioColorSwatch.style.background = item.avgColor;
    if (el.studioColorHex) el.studioColorHex.textContent = (item.avgColor || '#27272a').toUpperCase();

    // Record recently viewed in Firestore (signed-in owner only)
    if (isCloudReady() && cloudUid) {
      FB.recordRecentlyViewed(cloudUid, item).catch(() => {});
      cloudRecent = [
        { wallpaperId: item.id, title: item.title, thumb: item.thumb, orientation: item.orientation, category: item.category },
        ...cloudRecent.filter((r) => (r.wallpaperId || r.id) !== item.id),
      ].slice(0, 30);
    }

    // Smart default export preset (if selector present)
    if (el.exportPresetSelect) {
      el.exportPresetSelect.value = item.orientation === 'mobile' ? 'mobile_promax' : 'desktop_4k';
      updatePresetNote();
    }

    // Set image sources using sharpest full-res first (prevents 169x300 / 300x169 Wallhaven blur)
    const setImgWithFallback = (imgEl) => {
      const chain = [item.original, item.preview, item.fallbackThumb, item.thumb].filter(Boolean);
      const unique = [...new Set(chain)];
      let idx = 0;
      imgEl.onerror = () => {
        idx += 1;
        if (idx < unique.length) imgEl.src = unique[idx];
      };
      imgEl.src = unique[0] || '';
    };
    el.studioImg.alt = item.title;
    setImgWithFallback(el.studioImg);
    document.querySelectorAll('.mock-wallpaper-img').forEach((img) => setImgWithFallback(img));

    // Show/hide nav arrows
    const canCycle = state.items.length > 1 && state.studioIndex >= 0;
    el.studioPrevBtn.style.visibility = canCycle ? 'visible' : 'hidden';
    el.studioNextBtn.style.visibility = canCycle ? 'visible' : 'hidden';

    setPreviewMode(initialMode);
    el.studioModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => updatePreviewModePill());
    applyDynamicAccent(item.avgColor);
  }

  function closeStudio() {
    el.studioModal.classList.add('hidden');
    document.body.style.overflow = '';
    if (!state.color) {
      const firstDesk = getShowcaseList().find((w) => w.orientation === 'desktop');
      if (firstDesk) applyDynamicAccent(firstDesk.avgColor);
    }
  }

  function stepStudio(delta) {
    if (!state.items.length || state.studioIndex < 0) return;
    const nextIdx = (state.studioIndex + delta + state.items.length) % state.items.length;
    openStudio(state.items[nextIdx], state.previewMode);
  }

  function setPreviewMode(mode) {
    state.previewMode = mode;
    el.mockupContainer.className = `mockup-container mode-${mode}${state.darkClock ? ' dark-clock' : ''}${state.showExtras ? '' : ' extras-hidden'}`;
    document.querySelectorAll('.pmode-btn').forEach((b) => b.classList.toggle('active', b.dataset.pmode === mode));
    el.mockupInlineTools?.classList.toggle('hidden', mode === 'clean');
    updatePreviewModePill();
  }

  function applyStudioFilters() {
    const f = state.filters;
    if (el.valBlur) el.valBlur.textContent = `${f.blur}px`;
    if (el.valBrightness) el.valBrightness.textContent = `${f.brightness}%`;
    if (el.valContrast) el.valContrast.textContent = `${f.contrast}%`;
    if (el.valSaturation) el.valSaturation.textContent = `${f.saturation}%`;
    if (el.valDim) el.valDim.textContent = `${f.dim}%`;
    if (el.valZoom) el.valZoom.textContent = `${f.zoom}%`;
    if (el.valRotate) el.valRotate.textContent = `${f.rotate}°`;

    const bypass = state.beforeAfter;
    const cssFilter = bypass
      ? 'none'
      : `blur(${f.blur}px) brightness(${f.brightness}%) contrast(${f.contrast}%) saturate(${f.saturation}%)`;
    const transform = bypass
      ? 'none'
      : `scale(${f.zoom / 100}) rotate(${f.rotate}deg)`;

    el.studioImg.style.filter = cssFilter;
    el.studioImg.style.transform = transform;
    el.studioImg.style.objectFit = state.fitMode;

    document.querySelectorAll('.mock-wallpaper-img').forEach((img) => {
      img.style.filter = cssFilter;
    });
    document.querySelectorAll('.dim-overlay').forEach((ov) => {
      ov.style.opacity = bypass ? '0' : String(f.dim / 100);
    });
  }

  function updatePresetNote() {
    if (!el.exportPresetSelect) return;
    const key = el.exportPresetSelect.value;
    const preset = EXPORT_PRESETS[key] || EXPORT_PRESETS.original;
    if (el.exportPresetNote) el.exportPresetNote.textContent = preset.label;
    el.cropFocusRow?.classList.toggle('hidden', key === 'original');

    if (el.exportScaleBadge && state.studioPhoto) {
      if (preset.w === 0) {
        el.exportScaleBadge.textContent = 'Native resolution';
        el.exportScaleBadge.className = 'scale-badge is-native';
      } else {
        const isUpscaled = preset.w > (state.studioPhoto.width || 0) || preset.h > (state.studioPhoto.height || 0);
        el.exportScaleBadge.textContent = isUpscaled
          ? `Upscaled from ${state.studioPhoto.width}×${state.studioPhoto.height}`
          : 'Native downscale';
        el.exportScaleBadge.className = `scale-badge ${isUpscaled ? 'is-upscaled' : 'is-native'}`;
      }
    }
  }

  /* -------------------- One-Click Direct Download & Canvas Resize Engine -------------------- */
  function buildCanvasFilter(filters) {
    return `blur(${filters.blur}px) brightness(${filters.brightness}%) contrast(${filters.contrast}%) saturate(${filters.saturation}%)`;
  }

  function extFromBlob(blob, fallbackUrl = '') {
    const t = (blob && blob.type) || '';
    if (t.includes('png')) return 'png';
    if (t.includes('webp')) return 'webp';
    if (t.includes('jpeg') || t.includes('jpg')) return 'jpg';
    const m = String(fallbackUrl).toLowerCase().match(/\.(png|webp|jpe?g)(?:[?#]|$)/);
    return m ? (m[1] === 'jpeg' ? 'jpg' : m[1]) : 'jpg';
  }

  async function fetchImageBlob(urls, onProgress) {
    let lastErr = null;
    for (const url of urls) {
      if (!url) continue;
      try {
        const res = await fetch(url, { mode: 'cors', referrerPolicy: 'no-referrer' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const total = Number(res.headers.get('content-length')) || 0;
        if (res.body && res.body.getReader && total > 0 && onProgress) {
          const reader = res.body.getReader();
          const chunks = [];
          let loaded = 0;
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            chunks.push(value);
            loaded += value.length;
            onProgress(Math.min(99, Math.round((loaded / total) * 100)));
          }
          const mime = res.headers.get('content-type') || 'image/jpeg';
          return { blob: new Blob(chunks, { type: mime }), url };
        }
        const blob = await res.blob();
        if (blob && blob.size > 0) {
          if (onProgress) onProgress(100);
          return { blob, url };
        }
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error('Download failed');
  }

  async function triggerDownload(item, presetKey, filters, focus) {
    const preset = EXPORT_PRESETS[presetKey] || EXPORT_PRESETS.original;
    const chosenFmt = (el.exportFormatSelect && el.exportFormatSelect.value) || 'auto';
    const hasEdits = (
      filters.blur > 0 ||
      filters.brightness !== 100 ||
      filters.contrast !== 100 ||
      filters.saturation !== 100 ||
      filters.dim > 0 ||
      filters.rotate !== 0 ||
      filters.zoom !== 100
    );

    const baseName = `${item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 42) || 'uiwallpapers'}-${item.id}-${presetKey}`;
    const candidateUrls = [item.original, item.preview, item.thumb];

    if (el.studioDownloadText) el.studioDownloadText.textContent = 'Downloading…';
    const topDlText = $('studioTopDownloadText') || el.studioTopDownloadText;
    if (topDlText) topDlText.textContent = 'Downloading…';
    if (el.dlProgressWrap) {
      el.dlProgressWrap.classList.remove('hidden');
      if (el.dlProgressFill) el.dlProgressFill.style.width = '8%';
      if (el.dlProgressLabel) el.dlProgressLabel.textContent = 'Connecting…';
    }
    toast('Starting download…', '↓');

    try {
      const { blob: sourceBlob, url: usedUrl } = await fetchImageBlob(candidateUrls, (pct) => {
        if (el.dlProgressFill) el.dlProgressFill.style.width = `${pct}%`;
        if (el.dlProgressLabel) el.dlProgressLabel.textContent = `Downloading… ${pct}%`;
        if (topDlText) topDlText.textContent = `Downloading… ${pct}%`;
      });

      let finalExt = extFromBlob(sourceBlob, usedUrl);
      const needsCanvas = preset.w > 0 || hasEdits || (chosenFmt !== 'auto' && chosenFmt !== finalExt);

      if (needsCanvas) {
        if (el.dlProgressLabel) el.dlProgressLabel.textContent = 'Processing image…';
        finalExt = chosenFmt === 'auto' ? 'jpg' : chosenFmt;
        const mime = finalExt === 'png' ? 'image/png' : finalExt === 'webp' ? 'image/webp' : 'image/jpeg';
        const outBlob = await renderBlobToCanvas(sourceBlob, preset, filters, focus, mime);
        downloadBlob(outBlob, `${baseName}.${finalExt}`);
        toast(`Downloaded ${preset.label} (${finalExt.toUpperCase()})!`, '✓');
      } else {
        downloadBlob(sourceBlob, `${baseName}.${finalExt}`);
        toast(`Wallpaper downloaded (${finalExt.toUpperCase()})!`, '✓');
      }

      // Count download & record history STRICTLY AFTER successful Blob export
      if (isCloudReady() && cloudUid) {
        const nextCount = (cloudStats[item.id]?.downloads || 0) + 1;
        cloudStats[item.id] = { ...(cloudStats[item.id] || {}), wallpaperId: item.id, downloads: nextCount };
        if (state.studioPhoto && state.studioPhoto.id === item.id && el.studioDownloads) {
          el.studioDownloads.textContent = String(nextCount);
        }
        cloudHistory = [
          { wallpaperId: item.id, title: item.title, thumb: item.thumb, preset: presetKey, format: finalExt },
          ...cloudHistory,
        ].slice(0, 40);
        FB.incrementDownloadCount(cloudUid).catch(() => {});
        FB.incrementWallpaperDownloadStat(item).catch(() => {});
        FB.recordDownloadHistory(cloudUid, item, { preset: presetKey, format: finalExt }).catch(() => {});
      }
    } catch {
      toast('Download failed — please check your connection and retry.', '⚠');
    } finally {
      if (el.studioDownloadText) el.studioDownloadText.textContent = 'Download';
      if (topDlText) topDlText.textContent = 'Download';
      setTimeout(() => el.dlProgressWrap?.classList.add('hidden'), 900);
    }
  }

  function renderBlobToCanvas(sourceBlob, preset, filters, focus, mime = 'image/jpeg') {
    return new Promise((resolve, reject) => {
      const objUrl = URL.createObjectURL(sourceBlob);
      const img = new Image();
      img.onload = () => {
        try {
          const rot = ((filters.rotate || 0) % 360 + 360) % 360;
          const swapped = rot === 90 || rot === 270;
          const srcW = swapped ? img.naturalHeight : img.naturalWidth;
          const srcH = swapped ? img.naturalWidth : img.naturalHeight;
          const targetW = preset.w > 0 ? preset.w : srcW;
          const targetH = preset.h > 0 ? preset.h : srcH;

          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');

          const scale = Math.max(targetW / srcW, targetH / srcH) * ((filters.zoom || 100) / 100);
          const drawW = img.naturalWidth * scale;
          const drawH = img.naturalHeight * scale;
          let offsetY = 0;
          if (focus === 'top') offsetY = (targetH - (swapped ? drawW : drawH)) / -2;
          else if (focus === 'bottom') offsetY = (targetH - (swapped ? drawW : drawH)) / 2;

          ctx.save();
          ctx.translate(targetW / 2, targetH / 2 + (preset.w > 0 ? offsetY * -1 : 0));
          ctx.rotate((rot * Math.PI) / 180);
          ctx.filter = buildCanvasFilter(filters);
          ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
          ctx.restore();
          ctx.filter = 'none';

          if (filters.dim > 0) {
            ctx.fillStyle = `rgba(0,0,0,${filters.dim / 100})`;
            ctx.fillRect(0, 0, targetW, targetH);
          }

          canvas.toBlob((blob) => {
            URL.revokeObjectURL(objUrl);
            if (blob) resolve(blob);
            else reject(new Error('Canvas export failed'));
          }, mime, mime === 'image/png' ? undefined : 0.94);
        } catch (e) {
          URL.revokeObjectURL(objUrl);
          reject(e);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        reject(new Error('Image decode failed'));
      };
      img.src = objUrl;
    });
  }

  function downloadBlob(blob, filename) {
    const a = document.createElement('a');
    const url = URL.createObjectURL(blob);
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  /* -------------------- Event Wiring -------------------- */
  function bindEvents() {
    // Scroll shadow
    window.addEventListener('scroll', () => {
      el.topHeader.classList.toggle('scrolled', window.scrollY > 18);
    }, { passive: true });

    // Resize masonry & gliding pills
    window.addEventListener('resize', debounce(() => {
      updateDevicePill();
      updateCategoryPill(false);
      if (el.studioModal && !el.studioModal.classList.contains('hidden')) updatePreviewModePill();
      if (el.savedDrawer && !el.savedDrawer.classList.contains('hidden')) updateDrawerPill();
      renderGallery();
    }, 150));

    // Brand reset
    el.brandHome.addEventListener('click', (e) => {
      e.preventDefault();
      state.device = 'all';
      state.category = 'featured';
      state.query = '';
      el.searchInput.value = '';
      el.searchClear.classList.add('hidden');
      setColorFilter('');
      updateDevicePill();
      renderCategories();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // Search
    const runSearch = debounce(() => {
      state.query = el.searchInput.value;
      el.searchClear.classList.toggle('hidden', !state.query.length);
      loadWallpapers(true);
    }, 320);
    el.searchInput.addEventListener('input', runSearch);
    el.searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        state.query = el.searchInput.value;
        loadWallpapers(true);
        document.getElementById('controlsBar').scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
    el.searchClear.addEventListener('click', () => {
      el.searchInput.value = '';
      state.query = '';
      el.searchClear.classList.add('hidden');
      loadWallpapers(true);
    });

    // Color popover
    el.colorTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = el.colorPopover.classList.contains('hidden');
      el.colorPopover.classList.toggle('hidden', !willOpen);
      el.colorTrigger.setAttribute('aria-expanded', String(willOpen));
    });
    el.colorReset.addEventListener('click', () => {
      setColorFilter('');
      el.colorPopover.classList.add('hidden');
    });
    el.clearActiveColor.addEventListener('click', () => setColorFilter(''));
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.search-wrap')) {
        el.colorPopover.classList.add('hidden');
        el.colorTrigger.setAttribute('aria-expanded', 'false');
      }
    });

    // Device switcher (desktop + mobile bottom nav)
    document.querySelectorAll('.device-btn, .mnav-btn[data-device]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.device = btn.dataset.device;
        updateDevicePill();
        loadWallpapers(true);
      });
    });

    // Resolution filter & sort
    el.resFilterSelect?.addEventListener('change', () => {
      state.resFilter = el.resFilterSelect.value;
      loadWallpapers(true);
    });
    el.emptyRetryBtn?.addEventListener('click', () => loadWallpapers(true));

    // Infinite scroll sentinel
    if (el.scrollSentinel && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        if (entries.some((en) => en.isIntersecting) && state.hasMore && !state.loading) {
          state.page += 1;
          loadWallpapers(false);
        }
      }, { rootMargin: '420px 0px' });
      io.observe(el.scrollSentinel);
    }

    // Fit, Before/After, Fullscreen, Zoom, Rotation & Report
    document.querySelectorAll('[data-fit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.fitMode = btn.dataset.fit;
        document.querySelectorAll('[data-fit]').forEach((b) => b.classList.toggle('active', b === btn));
        applyStudioFilters();
      });
    });
    el.beforeAfterBtn?.addEventListener('click', () => {
      state.beforeAfter = !state.beforeAfter;
      el.beforeAfterBtn.classList.toggle('active', state.beforeAfter);
      el.beforeAfterBtn.textContent = state.beforeAfter ? 'Showing original' : 'Before / After';
      applyStudioFilters();
    });
    el.studioFullscreenBtn?.addEventListener('click', () => {
      const stage = document.querySelector('.studio-stage');
      if (!stage) return;
      if (document.fullscreenElement) document.exitFullscreen?.();
      else stage.requestFullscreen?.().catch(() => {});
    });
    el.sliderZoom?.addEventListener('input', () => {
      state.filters.zoom = Number(el.sliderZoom.value);
      applyStudioFilters();
    });
    document.querySelectorAll('.rot-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filters.rotate = Number(btn.dataset.rot);
        document.querySelectorAll('.rot-btn').forEach((b) => b.classList.toggle('active', b === btn));
        applyStudioFilters();
      });
    });
    el.studioReportBtn?.addEventListener('click', async () => {
      if (!state.studioPhoto) return;
      const reason = window.prompt('Briefly describe the issue (e.g., broken image, wrong category, duplicate):', '');
      if (!reason || !reason.trim()) return;
      try {
        if (isCloudReady()) {
          await FB.submitReport({
            wallpaperId: state.studioPhoto.id,
            title: state.studioPhoto.title,
            reason: reason.trim(),
          });
        }
        toast('Report submitted for admin review', '✓');
      } catch (err) {
        toast(err.message || 'Could not submit report');
      }
    });

    // Sort & density
    el.sortSelect.addEventListener('change', () => {
      state.sort = el.sortSelect.value;
      loadWallpapers(true);
    });
    document.querySelectorAll('.density-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.density === state.density);
      btn.addEventListener('click', () => {
        state.density = btn.dataset.density;
        safeSave(STORAGE.density, state.density);
        syncUserPrefsToCloud();
        document.querySelectorAll('.density-btn').forEach((b) => b.classList.toggle('active', b === btn));
        renderGallery();
      });
    });

    // Theme
    el.themeToggle.addEventListener('click', () => {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    });

    // Hero buttons
    el.heroExploreDesktop.addEventListener('click', () => {
      state.device = 'desktop';
      updateDevicePill();
      loadWallpapers(true);
      document.getElementById('controlsBar').scrollIntoView({ behavior: 'smooth' });
    });
    el.heroExploreMobile.addEventListener('click', () => {
      state.device = 'mobile';
      updateDevicePill();
      loadWallpapers(true);
      document.getElementById('controlsBar').scrollIntoView({ behavior: 'smooth' });
    });
    el.heroSurpriseBtn.addEventListener('click', () => {
      const pool = state.items.length ? state.items : getShowcaseList();
      if (!pool.length) return;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      openStudio(pick, pick.orientation === 'mobile' ? 'lockscreen' : 'desktop');
    });
    el.stageCycleBtn.addEventListener('click', () => {
      state.heroPairIndex += 1;
      updateHeroStage(true);
      startHeroAutoSlide();
    });
    el.stageDesktopCard.addEventListener('click', () => {
      const p = findPhotoById(el.stageDesktopCard.dataset.id);
      if (p) openStudio(p, 'desktop');
    });
    el.stageMobileCard.addEventListener('click', () => {
      const p = findPhotoById(el.stageMobileCard.dataset.id);
      if (p) openStudio(p, 'lockscreen');
    });

    // Load more & empty states
    el.loadMoreBtn.addEventListener('click', () => {
      if (state.loading || !state.hasMore) return;
      state.page += 1;
      loadWallpapers(false);
    });
    el.emptyResetBtn.addEventListener('click', () => {
      state.device = 'all';
      state.category = 'featured';
      state.query = '';
      el.searchInput.value = '';
      el.searchClear.classList.add('hidden');
      setColorFilter('');
      updateDevicePill();
      renderCategories();
    });

    // Saved Drawer
    el.openSavedBtn.addEventListener('click', () => openDrawer('favorites'));
    el.mnavSavedBtn.addEventListener('click', () => openDrawer('favorites'));
    el.closeSavedBtn.addEventListener('click', () => el.savedDrawer.classList.add('hidden'));
    el.savedDrawer.addEventListener('click', (e) => {
      if (e.target === el.savedDrawer) el.savedDrawer.classList.add('hidden');
    });
    document.querySelectorAll('.drawer-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        state.drawerTab = tab.dataset.dtab;
        document.querySelectorAll('.drawer-tab').forEach((t) => t.classList.toggle('active', t === tab));
        updateDrawerPill();
        renderDrawer();
      });
    });

    // Studio Modal
    el.studioCloseBtn.addEventListener('click', closeStudio);
    el.studioModal.addEventListener('click', (e) => {
      if (e.target === el.studioModal) closeStudio();
    });
    el.studioPrevBtn.addEventListener('click', () => stepStudio(-1));
    el.studioNextBtn.addEventListener('click', () => stepStudio(1));
    el.studioFavBtn.addEventListener('click', () => {
      if (state.studioPhoto) toggleFavorite(state.studioPhoto);
    });
    document.querySelectorAll('.pmode-btn').forEach((btn) => {
      btn.addEventListener('click', () => setPreviewMode(btn.dataset.pmode));
    });
    el.toggleClockToneBtn.addEventListener('click', () => {
      state.darkClock = !state.darkClock;
      el.toggleClockToneBtn.textContent = state.darkClock ? 'Dark Text' : 'Light Text';
      setPreviewMode(state.previewMode);
    });
    el.toggleMockExtrasBtn.addEventListener('click', () => {
      state.showExtras = !state.showExtras;
      el.toggleMockExtrasBtn.textContent = state.showExtras ? 'Widgets On' : 'Widgets Off';
      setPreviewMode(state.previewMode);
    });

    // Filter sliders (if sidebar controls exist)
    const wireSlider = (input, key) => {
      if (!input) return;
      input.addEventListener('input', () => {
        state.filters[key] = Number(input.value);
        applyStudioFilters();
      });
    };
    wireSlider(el.sliderBlur, 'blur');
    wireSlider(el.sliderBrightness, 'brightness');
    wireSlider(el.sliderContrast, 'contrast');
    wireSlider(el.sliderSaturation, 'saturation');
    wireSlider(el.sliderDim, 'dim');
    el.resetFiltersBtn?.addEventListener('click', () => {
      state.filters = { ...DEFAULT_FILTERS };
      if (el.sliderBlur) el.sliderBlur.value = 0;
      if (el.sliderBrightness) el.sliderBrightness.value = 100;
      if (el.sliderContrast) el.sliderContrast.value = 100;
      if (el.sliderSaturation) el.sliderSaturation.value = 100;
      if (el.sliderDim) el.sliderDim.value = 0;
      if (el.sliderZoom) el.sliderZoom.value = 100;
      state.beforeAfter = false;
      el.beforeAfterBtn?.classList.remove('active');
      if (el.beforeAfterBtn) el.beforeAfterBtn.textContent = 'Before / After';
      document.querySelectorAll('.rot-btn').forEach((b) => b.classList.toggle('active', b.dataset.rot === '0'));
      applyStudioFilters();
    });

    // Export controls (top download always active; sidebar controls safely guarded)
    el.exportPresetSelect?.addEventListener('change', updatePresetNote);
    document.querySelectorAll('.focus-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.cropFocus = btn.dataset.focus;
        document.querySelectorAll('.focus-pill').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });
    el.studioDownloadBtn?.addEventListener('click', () => {
      if (state.studioPhoto) {
        triggerDownload(state.studioPhoto, el.exportPresetSelect?.value || 'original', state.filters, state.cropFocus);
      }
    });
    $('studioTopDownloadBtn')?.addEventListener('click', () => {
      if (state.studioPhoto) {
        triggerDownload(state.studioPhoto, el.exportPresetSelect?.value || 'original', state.filters, state.cropFocus);
      }
    });
    el.studioColorBtn?.addEventListener('click', () => {
      if (!state.studioPhoto) return;
      navigator.clipboard?.writeText(state.studioPhoto.avgColor.toUpperCase());
      toast(`Copied ${state.studioPhoto.avgColor.toUpperCase()}`, '●');
    });
    el.studioCopyUrlBtn?.addEventListener('click', () => {
      if (!state.studioPhoto) return;
      navigator.clipboard?.writeText(state.studioPhoto.original);
      toast('Copied high-res image URL', '⌘');
    });
    el.studioSimilarColorBtn?.addEventListener('click', () => {
      if (!state.studioPhoto) return;
      const bucket = state.studioPhoto.colorBucket || nearestPexelsColor(state.studioPhoto.avgColor);
      closeStudio();
      setColorFilter(bucket);
      document.getElementById('controlsBar').scrollIntoView({ behavior: 'smooth' });
    });

    // Collection picker (if sidebar controls exist)
    el.studioSaveToColBtn?.addEventListener('click', () => {
      if (!el.collectionPicker) return;
      const open = el.collectionPicker.classList.contains('hidden');
      el.collectionPicker.classList.toggle('hidden', !open);
      if (open) renderCollectionPicker();
    });
    el.cpCloseBtn?.addEventListener('click', () => el.collectionPicker?.classList.add('hidden'));
    el.cpNewForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = el.cpNewInput?.value.trim();
      if (!name) return;
      const newCol = { id: `col_${Date.now()}`, name, items: state.studioPhoto ? [state.studioPhoto] : [] };
      state.collections.push(newCol);
      safeSave(STORAGE.collections, state.collections);
      if (isCloudReady() && cloudUid) {
        FB.saveUserCollection(cloudUid, newCol).catch((e) => console.warn(e));
      }
      el.cpNewInput.value = '';
      renderCollectionPicker();
      updateSavedBadge();
      toast(`Created “${name}”`, '✓');
    });

    // Shortcuts modal
    el.footerShortcutsBtn.addEventListener('click', () => el.shortcutsModal.classList.remove('hidden'));
    el.closeShortcutsBtn.addEventListener('click', () => el.shortcutsModal.classList.add('hidden'));
    el.shortcutsModal.addEventListener('click', (e) => {
      if (e.target === el.shortcutsModal) el.shortcutsModal.classList.add('hidden');
    });

    // Global Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
      const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
      const studioOpen = !el.studioModal.classList.contains('hidden');

      if (e.key === 'Escape') {
        if (studioOpen) closeStudio();
        el.savedDrawer.classList.add('hidden');
        el.shortcutsModal.classList.add('hidden');
        el.colorPopover.classList.add('hidden');
        return;
      }

      if (typing) return;

      if (e.key === '/') {
        e.preventDefault();
        el.searchInput.focus();
      } else if (e.key === '?') {
        el.shortcutsModal.classList.remove('hidden');
      } else if (studioOpen) {
        if (e.key === 'ArrowRight') stepStudio(1);
        else if (e.key === 'ArrowLeft') stepStudio(-1);
        else if (e.key.toLowerCase() === 'f' && state.studioPhoto) toggleFavorite(state.studioPhoto);
        else if (e.key.toLowerCase() === 'p') {
          const modes = ['clean', 'desktop', 'lockscreen', 'homescreen'];
          const next = modes[(modes.indexOf(state.previewMode) + 1) % modes.length];
          setPreviewMode(next);
        }
      }
    });
  }

  /* -------------------- Header Auth Session Sync -------------------- */
  function readAuthSession() {
    try {
      const local = localStorage.getItem('uiwallpapers_session_v1');
      if (local) return JSON.parse(local);
      const sess = sessionStorage.getItem('uiwallpapers_session_v1');
      return sess ? JSON.parse(sess) : null;
    } catch {
      return null;
    }
  }

  /* -------------------- Profile Editor Modal -------------------- */
  let editProfileVibes = [];

  function bindProfileModal() {
    const openBtn = $('openProfileBtn');
    const modal = $('profileModal');
    const closeBtn = $('closeProfileBtn');
    const cancelBtn = $('cancelProfileBtn');
    const form = $('profileForm');
    const nameInput = $('profileNameInput');
    const vibeCount = $('profileVibeCount');
    const saveBtn = $('saveProfileBtn');
    if (!modal || !form) return;

    const syncChips = () => {
      document.querySelectorAll('.pf-vibe-chip').forEach((c) => {
        c.classList.toggle('selected', editProfileVibes.includes(c.dataset.pvibe));
      });
      if (vibeCount) vibeCount.textContent = `${editProfileVibes.length} / 3`;
    };

    const openModal = () => {
      const ses = cloudProfile || readAuthSession() || {};
      nameInput.value = ses.name || '';
      editProfileVibes = Array.isArray(ses.vibes) ? ses.vibes.slice(0, 3) : [];
      syncChips();
      $('accountPopover')?.classList.add('hidden');
      modal.classList.remove('hidden');
    };

    const closeModal = () => modal.classList.add('hidden');

    openBtn?.addEventListener('click', openModal);
    closeBtn?.addEventListener('click', closeModal);
    cancelBtn?.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

    document.querySelectorAll('.pf-vibe-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const v = chip.dataset.pvibe;
        const idx = editProfileVibes.indexOf(v);
        if (idx >= 0) editProfileVibes.splice(idx, 1);
        else if (editProfileVibes.length < 3) editProfileVibes.push(v);
        else toast('Select up to 3 vibes');
        syncChips();
      });
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = nameInput.value.trim();
      if (!name) return;
      saveBtn.disabled = true;
      saveBtn.textContent = 'Saving…';
      try {
        if (isCloudReady() && cloudUid) {
          const updated = await FB.updateUserProfile(cloudUid, {
            name,
            vibes: [...editProfileVibes],
          });
          if (updated) cloudProfile = updated;
        }
        syncHeaderAuth();
        toast('Profile saved to Firestore', '✓');
        closeModal();
      } catch (err) {
        toast(`Could not save profile: ${err.message || err}`);
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = 'Save changes';
      }
    });
  }

  function syncHeaderAuth() {
    const signInBtn = $('headerSignInBtn');
    const menuWrap = $('accountMenuWrap');
    const avatarBtn = $('accountAvatarBtn');
    const avatarText = $('accountAvatarText');
    const popover = $('accountPopover');
    const popName = $('acctPopName');
    const popHandle = $('acctPopHandle');
    const popEmail = $('acctPopEmail');
    const popVibes = $('acctPopVibes');
    const signOutBtn = $('headerSignOutBtn');
    if (!signInBtn || !menuWrap) return;

    const session = cloudProfile || readAuthSession();
    if (session) {
      const initials = (session.name || session.username || 'UI')
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((s) => s[0].toUpperCase())
        .join('');
      signInBtn.classList.add('hidden');
      menuWrap.classList.remove('hidden');
      if (session.photoURL) {
        avatarText.innerHTML = `<img src="${escapeHtml(session.photoURL)}" alt="${escapeHtml(session.name || 'Avatar')}" />`;
      } else {
        avatarText.textContent = initials || 'UI';
      }
      popName.textContent = session.name || session.username || 'Creator';
      popHandle.textContent = `@${session.username || 'uiwallpapers'}`;
      if (popEmail) popEmail.textContent = session.email || '';
      if (popVibes) {
        const vibes = Array.isArray(session.vibes) ? session.vibes : [];
        if (vibes.length) {
          popVibes.innerHTML = vibes.map((v) => `<span>${escapeHtml(v)}</span>`).join('');
          popVibes.classList.remove('hidden');
        } else {
          popVibes.classList.add('hidden');
        }
      }
      updateAccountStatsUI();
    } else {
      signInBtn.classList.remove('hidden');
      menuWrap.classList.add('hidden');
      popover?.classList.add('hidden');
    }

    if (!avatarBtn.dataset.bound) {
      avatarBtn.dataset.bound = '1';
      avatarBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const willOpen = popover.classList.contains('hidden');
        popover.classList.toggle('hidden', !willOpen);
        avatarBtn.setAttribute('aria-expanded', String(willOpen));
        updateAccountStatsUI();
      });
      document.addEventListener('click', (e) => {
        if (!e.target.closest('#accountMenuWrap')) {
          popover.classList.add('hidden');
          avatarBtn.setAttribute('aria-expanded', 'false');
        }
      });
      signOutBtn.addEventListener('click', async () => {
        cleanupCloudListeners();
        if (isCloudReady()) {
          await FB.signOut();
          cloudUid = null;
          cloudProfile = null;
        }
        try { localStorage.removeItem('uiwallpapers_session_v1'); } catch {}
        try { sessionStorage.removeItem('uiwallpapers_session_v1'); } catch {}
        if (isCloudReady()) {
          window.location.replace('auth.html?next=index.html');
          return;
        }
        syncHeaderAuth();
        toast('Signed out of UIwallpapers', '↺');
      });
    }
  }

  /* -------------------- Init -------------------- */
  function init() {
    applyTheme(state.theme, false);
    updateClocks();
    setInterval(updateClocks, 15000);
    renderCategories();
    renderColorSwatches();
    updateApiStatusUI();
    updateSavedBadge();
    updateHeroStage();
    bindHero3DTilt();
    startHeroAutoSlide();
    bindEvents();
    bindProfileModal();
    syncHeaderAuth();
    window.addEventListener('focus', syncHeaderAuth);
    requestAnimationFrame(() => {
      updateDevicePill();
      updateCategoryPill(false);
    });

    if (isCloudReady()) {
      let booted = false;
      FB.onAuthStateChanged((user) => {
        if (!user) {
          cleanupCloudListeners();
          cloudUid = null;
          cloudProfile = null;
          const gateText = $('authGateText');
          if (gateText) gateText.textContent = 'Redirecting to sign in…';
          window.location.replace('auth.html?next=index.html');
          return;
        }
        if (!booted) {
          booted = true;
          hideAuthGate();
          hydrateCloudCatalog();
          loadWallpapers(true);
        }
        hydrateUserCloudLibrary(user);
      });
    } else {
      hideAuthGate();
      loadWallpapers(true);
    }
  }

  init();
})();
