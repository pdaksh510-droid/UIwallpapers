/* ==========================================================
   UIwallpapers — Shared Firebase Backend Service Layer
   Handles Firebase Auth, User Profiles, Unique Usernames,
   Favorites/Collections Cloud Sync, Admin Role Verification,
   Custom Wallpaper Publishing & Gallery Settings via Firestore.
   Gracefully falls back to local preview mode if unconfigured.
   ========================================================== */

(function () {
  'use strict';

  const SESSION_KEY = 'uiwallpapers_session_v1';
  const cfg = window.FIREBASE_CONFIG || {};
  const isConfigured = Boolean(cfg.apiKey && cfg.projectId && cfg.authDomain);

  let app = null;
  let auth = null;
  let db = null;
  let ready = false;
  let initError = null;

  if (isConfigured && typeof window.firebase !== 'undefined') {
    try {
      app = window.firebase.apps && window.firebase.apps.length
        ? window.firebase.app()
        : window.firebase.initializeApp(cfg);
      auth = window.firebase.auth();
      db = window.firebase.firestore();
      ready = true;
    } catch (err) {
      initError = err;
      console.warn('[UIwallpapers Firebase] Initialization warning:', err);
    }
  }

  function serverTimestamp() {
    if (!ready) return Date.now();
    return window.firebase.firestore.FieldValue.serverTimestamp();
  }

  function normalizeUsername(u) {
    return String(u || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, '')
      .slice(0, 20);
  }

  function writeCachedSession(profile, remember = true) {
    if (!profile) {
      try { localStorage.removeItem(SESSION_KEY); } catch {}
      try { sessionStorage.removeItem(SESSION_KEY); } catch {}
      return null;
    }
    const payload = {
      id: profile.uid || profile.id,
      uid: profile.uid || profile.id,
      name: profile.name || profile.displayName || 'Creator',
      username: profile.username || 'uiwallpapers',
      email: profile.email || '',
      provider: profile.provider || 'email',
      vibes: Array.isArray(profile.vibes) ? profile.vibes : [],
      photoURL: profile.photoURL || '',
      signedInAt: Date.now(),
      backend: 'firebase',
    };
    try {
      if (remember) {
        localStorage.setItem(SESSION_KEY, JSON.stringify(payload));
        sessionStorage.removeItem(SESSION_KEY);
      } else {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(payload));
        localStorage.removeItem(SESSION_KEY);
      }
    } catch {}
    return payload;
  }

  function formatAuthError(err) {
    const code = err && err.code ? err.code : '';
    const map = {
      'auth/invalid-email': 'Enter a valid email address.',
      'auth/user-disabled': 'This account has been disabled.',
      'auth/user-not-found': 'No account found with this email.',
      'auth/wrong-password': 'Incorrect password.',
      'auth/invalid-credential': 'Incorrect email or password.',
      'auth/email-already-in-use': 'An account with this email already exists.',
      'auth/weak-password': 'Password should be at least 6 characters.',
      'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
      'auth/popup-closed-by-user': 'Sign-in window was closed before completing.',
      'auth/popup-blocked': 'Browser blocked the sign-in popup. Please allow popups for this site.',
      'auth/account-exists-with-different-credential': 'An account already exists with this email using a different sign-in method.',
      'auth/operation-not-allowed': 'This sign-in provider is not enabled yet in Firebase Console -> Authentication -> Sign-in method.',
      'auth/network-request-failed': 'Network error. Check your internet connection and try again.',
    };
    return map[code] || (err && err.message) || 'Authentication request failed.';
  }

  /* -------------------- Auth Helpers -------------------- */
  async function setPersistence(remember) {
    if (!ready) return;
    const mode = remember
      ? window.firebase.auth.Auth.Persistence.LOCAL
      : window.firebase.auth.Auth.Persistence.SESSION;
    await auth.setPersistence(mode);
  }

  async function isUsernameAvailable(rawUsername, currentUid = '') {
    const username = normalizeUsername(rawUsername);
    if (!username || username.length < 3) return false;
    if (!ready) return true;
    const snap = await db.collection('usernames').doc(username).get();
    if (!snap.exists) return true;
    return Boolean(currentUid && snap.data().uid === currentUid);
  }

  async function getUserProfile(uid) {
    if (!ready || !uid) return null;
    const snap = await db.collection('users').doc(uid).get();
    return snap.exists ? snap.data() : null;
  }

  async function resolveLoginEmail(identifier) {
    // Public username docs intentionally omit emails for privacy.
    // Users sign in with Email + Password or Google Sign-In.
    return String(identifier || '').trim().toLowerCase();
  }

  async function ensureUserProfile(fbUser, extra = {}) {
    if (!ready || !fbUser) return null;
    const existing = await getUserProfile(fbUser.uid);
    if (existing) {
      writeCachedSession(existing, extra.remember !== false);
      return existing;
    }

    const baseName = (extra.name || fbUser.displayName || (fbUser.email || 'creator').split('@')[0]).slice(0, 80);
    let username = normalizeUsername(extra.username || baseName.replace(/\s+/g, ''));
    if (username.length < 3) username = `user${fbUser.uid.slice(0, 6).toLowerCase()}`;

    const avail = await isUsernameAvailable(username, fbUser.uid);
    if (!avail) {
      username = `${username.slice(0, 14)}${Math.floor(100 + Math.random() * 899)}`;
    }

    const profile = {
      uid: fbUser.uid,
      name: baseName,
      username,
      email: (fbUser.email || '').toLowerCase(),
      provider: extra.provider || (fbUser.providerData?.[0]?.providerId || 'password'),
      vibes: Array.isArray(extra.vibes) ? extra.vibes.slice(0, 5) : [],
      photoURL: fbUser.photoURL || '',
      downloadsCount: 0,
      preferences: {
        theme: 'dark',
        density: 'normal',
      },
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const batch = db.batch();
    batch.set(db.collection('users').doc(fbUser.uid), profile, { merge: true });
    // Store ONLY uid + createdAt publicly so user emails are never exposed
    batch.set(db.collection('usernames').doc(username), {
      uid: fbUser.uid,
      createdAt: serverTimestamp(),
    });
    await batch.commit();

    if (extra.name && fbUser.displayName !== extra.name) {
      try { await fbUser.updateProfile({ displayName: extra.name }); } catch {}
    }

    writeCachedSession({ ...profile, createdAt: Date.now() }, extra.remember !== false);
    return profile;
  }

  async function updateUserProfile(uid, patch = {}) {
    if (!ready || !uid) return null;
    const clean = {
      uid,
      updatedAt: serverTimestamp(),
    };
    if (typeof patch.name === 'string' && patch.name.trim()) {
      clean.name = patch.name.trim().slice(0, 80);
    }
    if (Array.isArray(patch.vibes)) {
      clean.vibes = patch.vibes.slice(0, 3);
    }
    if (patch.preferences && typeof patch.preferences === 'object') {
      clean.preferences = patch.preferences;
    }
    await db.collection('users').doc(uid).set(clean, { merge: true });
    if (clean.name && auth.currentUser && auth.currentUser.uid === uid) {
      try { await auth.currentUser.updateProfile({ displayName: clean.name }); } catch {}
    }
    const updated = await getUserProfile(uid);
    if (updated) writeCachedSession(updated, true);
    return updated;
  }

  async function incrementDownloadCount(uid) {
    if (!ready || !uid) return;
    await db.collection('users').doc(uid).set({
      uid,
      downloadsCount: window.firebase.firestore.FieldValue.increment(1),
      updatedAt: serverTimestamp(),
    }, { merge: true });
  }

  function subscribeUserProfile(uid, cb) {
    if (!ready || !uid) return () => {};
    return db.collection('users').doc(uid).onSnapshot(
      (snap) => { if (snap.exists) cb(snap.data()); },
      (err) => console.warn('[UIwallpapers] Profile listener error:', err)
    );
  }

  function subscribeUserFavorites(uid, cb) {
    if (!ready || !uid) return () => {};
    return db.collection('users').doc(uid).collection('favorites').onSnapshot(
      (snap) => {
        const map = {};
        snap.docs.forEach((d) => { map[d.id] = { ...d.data(), id: d.id }; });
        cb(map);
      },
      (err) => console.warn('[UIwallpapers] Favorites listener error:', err)
    );
  }

  function subscribeUserCollections(uid, cb) {
    if (!ready || !uid) return () => {};
    return db.collection('users').doc(uid).collection('collections').onSnapshot(
      (snap) => {
        const list = snap.docs.map((d) => ({ ...d.data(), id: d.id }));
        cb(list);
      },
      (err) => console.warn('[UIwallpapers] Collections listener error:', err)
    );
  }

  async function signUpWithEmail({ name, username, email, password, vibes = [] }) {
    if (!ready) throw new Error('Firebase is not configured.');
    const handle = normalizeUsername(username);
    const available = await isUsernameAvailable(handle);
    if (!available) {
      const e = new Error('This username is already taken.');
      e.code = 'auth/username-taken';
      throw e;
    }

    await setPersistence(true);
    const cred = await auth.createUserWithEmailAndPassword(email, password);
    const fbUser = cred.user;
    try { await fbUser.updateProfile({ displayName: name }); } catch {}
    const profile = await ensureUserProfile(fbUser, {
      name,
      username: handle,
      provider: 'email',
      vibes,
      remember: true,
    });
    return { user: fbUser, profile };
  }

  async function signInWithEmail({ identifier, password, remember = true }) {
    if (!ready) throw new Error('Firebase is not configured.');
    await setPersistence(remember);
    const email = await resolveLoginEmail(identifier);
    const cred = await auth.signInWithEmailAndPassword(email, password);
    const profile = await ensureUserProfile(cred.user, { remember });
    return { user: cred.user, profile };
  }

  async function signInWithProvider(providerName) {
    if (!ready) throw new Error('Firebase is not configured.');
    const key = String(providerName || '').toLowerCase();
    let provider;
    if (key === 'google') provider = new window.firebase.auth.GoogleAuthProvider();
    else if (key === 'github') provider = new window.firebase.auth.GithubAuthProvider();
    else if (key === 'apple') provider = new window.firebase.auth.OAuthProvider('apple.com');
    else throw new Error(`Unsupported provider: ${providerName}`);

    await setPersistence(true);
    const cred = await auth.signInWithPopup(provider);
    const profile = await ensureUserProfile(cred.user, { provider: key, remember: true });
    return { user: cred.user, profile };
  }

  async function sendPasswordReset(email) {
    if (!ready) throw new Error('Firebase is not configured.');
    await auth.sendPasswordResetEmail(email);
  }

  async function signOut() {
    if (ready) {
      try { await auth.signOut(); } catch {}
    }
    writeCachedSession(null);
  }

  /* -------------------- Admin Role & Private Config -------------------- */
  async function checkIsAdmin(fbUser) {
    const user = fbUser || (ready ? auth.currentUser : null);
    if (!ready || !user) return false;
    try {
      const tokenRes = await user.getIdTokenResult();
      if (tokenRes && tokenRes.claims && tokenRes.claims.admin === true) return true;
    } catch {}
    try {
      const snap = await db.collection('admins').doc(user.uid).get();
      return snap.exists && snap.data().active !== false;
    } catch {
      return false;
    }
  }

  async function getProviderKeys() {
    if (!ready) return null;
    try {
      const snap = await db.collection('config').doc('providers').get();
      return snap.exists ? snap.data() : { pexelsKey: '', pixabayKey: '' };
    } catch {
      return null;
    }
  }

  async function saveProviderKeys(patch) {
    if (!ready) return false;
    await db.collection('config').doc('providers').set({
      ...patch,
      updatedAt: serverTimestamp(),
      updatedBy: auth.currentUser ? auth.currentUser.uid : null,
    }, { merge: true });
    return true;
  }

  /* -------------------- Gallery Settings -------------------- */
  async function getGallerySettings() {
    if (!ready) return null;
    try {
      const snap = await db.collection('settings').doc('gallery').get();
      return snap.exists ? snap.data() : null;
    } catch {
      return null;
    }
  }

  async function saveGallerySettings(patch) {
    if (!ready) return false;
    await db.collection('settings').doc('gallery').set({
      ...patch,
      updatedAt: serverTimestamp(),
      updatedBy: auth.currentUser ? auth.currentUser.uid : null,
    }, { merge: true });
    return true;
  }

  /* -------------------- Public Custom Wallpapers -------------------- */
  async function listWallpapers() {
    if (!ready) return [];
    try {
      const snap = await db.collection('wallpapers').orderBy('createdAt', 'desc').get();
      return snap.docs.map((d) => ({ ...d.data(), id: d.id }));
    } catch {
      const snap = await db.collection('wallpapers').get();
      return snap.docs.map((d) => ({ ...d.data(), id: d.id }));
    }
  }

  async function publishWallpapers(items) {
    if (!ready || !Array.isArray(items) || !items.length) return 0;
    const chunkSize = 400;
    let total = 0;
    for (let i = 0; i < items.length; i += chunkSize) {
      const batch = db.batch();
      const slice = items.slice(i, i + chunkSize);
      slice.forEach((item) => {
        const docId = String(item.id || `w_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`)
          .replace(/[\/\\.#$\[\]]/g, '_');
        batch.set(db.collection('wallpapers').doc(docId), {
          ...item,
          id: docId,
          createdAt: serverTimestamp(),
          publishedBy: auth.currentUser ? auth.currentUser.uid : null,
        }, { merge: true });
      });
      await batch.commit();
      total += slice.length;
    }
    return total;
  }

  async function deleteWallpaper(id) {
    if (!ready || !id) return;
    await db.collection('wallpapers').doc(String(id)).delete();
  }

  async function clearAllWallpapers() {
    if (!ready) return;
    const snap = await db.collection('wallpapers').get();
    const batch = db.batch();
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }

  /* -------------------- User Favorites & Collections Sync -------------------- */
  async function loadUserFavorites(uid) {
    if (!ready || !uid) return {};
    const snap = await db.collection('users').doc(uid).collection('favorites').get();
    const map = {};
    snap.docs.forEach((d) => {
      map[d.id] = { ...d.data(), id: d.id };
    });
    return map;
  }

  async function setFavorite(uid, item, isFav) {
    if (!ready || !uid || !item) return;
    const ref = db.collection('users').doc(uid).collection('favorites').doc(String(item.id));
    if (isFav) {
      await ref.set({ ...item, savedAt: serverTimestamp() });
    } else {
      await ref.delete();
    }
  }

  async function loadUserCollections(uid) {
    if (!ready || !uid) return [];
    const snap = await db.collection('users').doc(uid).collection('collections').get();
    return snap.docs.map((d) => ({ ...d.data(), id: d.id }));
  }

  async function saveUserCollection(uid, col) {
    if (!ready || !uid || !col) return;
    await db.collection('users').doc(uid).collection('collections').doc(String(col.id)).set({
      id: String(col.id),
      name: col.name,
      items: Array.isArray(col.items) ? col.items : [],
      updatedAt: serverTimestamp(),
    });
  }

  async function deleteUserCollection(uid, colId) {
    if (!ready || !uid || !colId) return;
    await db.collection('users').doc(uid).collection('collections').doc(String(colId)).delete();
  }

  /* -------------------- Download History, Recent, Stats & Reports -------------------- */
  async function recordDownloadHistory(uid, item, meta = {}) {
    if (!ready || !uid || !item) return;
    const entryId = `${String(item.id)}_${Date.now()}`.replace(/[\/\\.#$\[\]]/g, '_');
    await db.collection('users').doc(uid).collection('history').doc(entryId).set({
      wallpaperId: String(item.id),
      title: item.title || 'Wallpaper',
      thumb: item.thumb || item.preview || '',
      orientation: item.orientation || 'desktop',
      category: item.category || 'featured',
      preset: meta.preset || 'original',
      format: meta.format || 'jpg',
      downloadedAt: serverTimestamp(),
    });
  }

  async function loadDownloadHistory(uid, limitN = 40) {
    if (!ready || !uid) return [];
    try {
      const snap = await db.collection('users').doc(uid).collection('history')
        .orderBy('downloadedAt', 'desc').limit(limitN).get();
      return snap.docs.map((d) => ({ ...d.data(), id: d.id }));
    } catch {
      const snap = await db.collection('users').doc(uid).collection('history').limit(limitN).get();
      return snap.docs.map((d) => ({ ...d.data(), id: d.id }));
    }
  }

  async function recordRecentlyViewed(uid, item) {
    if (!ready || !uid || !item) return;
    const docId = String(item.id).replace(/[\/\\.#$\[\]]/g, '_');
    await db.collection('users').doc(uid).collection('recent').doc(docId).set({
      wallpaperId: String(item.id),
      title: item.title || 'Wallpaper',
      thumb: item.thumb || item.preview || '',
      orientation: item.orientation || 'desktop',
      category: item.category || 'featured',
      viewedAt: serverTimestamp(),
    }, { merge: true });
  }

  async function loadRecentlyViewed(uid, limitN = 30) {
    if (!ready || !uid) return [];
    try {
      const snap = await db.collection('users').doc(uid).collection('recent')
        .orderBy('viewedAt', 'desc').limit(limitN).get();
      return snap.docs.map((d) => ({ ...d.data(), id: d.id }));
    } catch {
      const snap = await db.collection('users').doc(uid).collection('recent').limit(limitN).get();
      return snap.docs.map((d) => ({ ...d.data(), id: d.id }));
    }
  }

  async function incrementWallpaperDownloadStat(item) {
    if (!ready || !item || !item.id) return;
    const docId = String(item.id).replace(/[\/\\.#$\[\]]/g, '_');
    const ref = db.collection('stats').doc(docId);
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) {
        tx.set(ref, {
          wallpaperId: docId,
          title: item.title || 'Wallpaper',
          category: item.category || 'featured',
          downloads: 1,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.update(ref, {
          title: item.title || snap.data().title || 'Wallpaper',
          category: item.category || snap.data().category || 'featured',
          downloads: (Number(snap.data().downloads) || 0) + 1,
          updatedAt: serverTimestamp(),
        });
      }
    });
  }

  async function loadAllDownloadStats() {
    if (!ready) return {};
    try {
      const snap = await db.collection('stats').get();
      const map = {};
      snap.docs.forEach((d) => { map[d.id] = { ...d.data(), id: d.id }; });
      return map;
    } catch {
      return {};
    }
  }

  async function submitReport({ wallpaperId, title, reason, details = '' }) {
    if (!ready || !auth.currentUser) throw new Error('Sign in required to submit a report.');
    await db.collection('reports').add({
      wallpaperId: String(wallpaperId),
      title: String(title || 'Wallpaper').slice(0, 120),
      reason: String(reason || 'Issue').slice(0, 300),
      details: String(details || '').slice(0, 500),
      reporterUid: auth.currentUser.uid,
      status: 'open',
      createdAt: serverTimestamp(),
    });
  }

  async function listReports() {
    if (!ready) return [];
    const snap = await db.collection('reports').get();
    return snap.docs.map((d) => ({ ...d.data(), id: d.id }));
  }

  async function resolveReport(reportId, status = 'resolved') {
    if (!ready || !reportId) return;
    await db.collection('reports').doc(String(reportId)).set({
      status,
      resolvedAt: serverTimestamp(),
      resolvedBy: auth.currentUser ? auth.currentUser.uid : null,
    }, { merge: true });
  }

  async function updateWallpaper(id, patch = {}) {
    if (!ready || !id) return;
    const clean = { ...patch, updatedAt: serverTimestamp() };
    await db.collection('wallpapers').doc(String(id)).set(clean, { merge: true });
  }

  async function listUsersAdmin() {
    if (!ready) return [];
    const snap = await db.collection('users').get();
    return snap.docs.map((d) => ({ ...d.data(), uid: d.id }));
  }

  window.UIW_FIREBASE = {
    isConfigured,
    isReady: () => ready,
    initError,
    get app() { return app; },
    get auth() { return auth; },
    get db() { return db; },
    get currentUser() { return ready ? auth.currentUser : null; },
    formatAuthError,
    normalizeUsername,
    writeCachedSession,
    onAuthStateChanged: (cb) => (ready ? auth.onAuthStateChanged(cb) : () => {}),
    isUsernameAvailable,
    getUserProfile,
    ensureUserProfile,
    updateUserProfile,
    incrementDownloadCount,
    subscribeUserProfile,
    subscribeUserFavorites,
    subscribeUserCollections,
    signUpWithEmail,
    signInWithEmail,
    signInWithProvider,
    sendPasswordReset,
    signOut,
    checkIsAdmin,
    getProviderKeys,
    saveProviderKeys,
    getGallerySettings,
    saveGallerySettings,
    listWallpapers,
    publishWallpapers,
    deleteWallpaper,
    clearAllWallpapers,
    loadUserFavorites,
    setFavorite,
    loadUserCollections,
    saveUserCollection,
    deleteUserCollection,
    recordDownloadHistory,
    loadDownloadHistory,
    recordRecentlyViewed,
    loadRecentlyViewed,
    incrementWallpaperDownloadStat,
    loadAllDownloadStats,
    submitReport,
    listReports,
    resolveReport,
    updateWallpaper,
    listUsersAdmin,
  };
})();
