# UIwallpapers

A modern, responsive desktop and mobile wallpaper discovery, preview, editing, and downloading platform powered by **Firebase Authentication**, **Cloud Firestore**, and **Firebase Hosting**.

**Live Site:** https://uiwallpapers-app.web.app/

## Features

- **1,390+ Curated Wallpapers** (`catalog.js`) spanning Desktop & Mobile across categories including Featured, Marvel, Anime, Cartoon, Comics, Gaming, God, Dark/AMOLED, Minimal, Mountains, Cyberpunk, Technology, Space, Nature, Ocean, Abstract, Pastel, City, Architecture, Cars, and Botanical.
- **Advanced Search, Filters & Sorting**
  - Search by title, category, keywords, tags, or orientation
  - Filter by device (`All` / `Desktop` / `Mobile`), dominant color palette, and resolution (`All` / `4K+` / `6K+` / `8K+`)
  - Sort by Curated, Most Popular, Most Downloaded, Recently Uploaded, Trending, or Highest Resolution
  - Infinite scrolling via `IntersectionObserver` with skeleton loading and retry handling
- **Interactive Preview Studio & Editor**
  - Preview in **Full**, **Desktop Monitor**, **Phone Lock Screen**, or **Phone Home Screen** mockups, plus **Fullscreen** mode
  - Image fit options (`Contain` / `Cover` / `Original`), **Zoom** (`50%–250%`), **Rotation** (`0°`/`90°`/`180°`/`270°`), Blur, Brightness, Contrast, Saturation, Dim overlay, and **Before / After** toggle
  - Real metadata display: resolution, aspect ratio, format, file size, category, tone hex, and live download count
- **One-Click Downloads & Custom Exports**
  - Direct streaming Blob download with progress indicator (no popup windows)
  - Export presets: Original, Mobile HD, Phone Pro Max, Mobile 4K, Full HD, QHD, Ultrawide, 4K UHD, 6K, 8K, and Tablet 3:4
  - Clear **Native vs Upscaled** indicator and format selector (`Auto` / `JPG` / `PNG` / `WebP`)
- **Firebase Auth & Cloud Firestore Sync**
  - Protected main gallery & admin portal using **Email/Password** and **Google Sign-In**
  - Real-time synced user profile, vibes, theme/density preferences, favorites, collections, recently viewed items, and download history
  - Strict owner-only rules in `firestore.rules`
- **Admin Dashboard (`admin.html`)**
  - Role-gated via `/admins/{uid}` (or custom claim `admin: true`)
  - Manage provider API keys, multi-fetch/bulk-add wallpapers, edit/delete custom wallpapers, review download analytics, view user directory, and moderate user reports

## Project Structure

- `index.html`, `styles.css`, `app.js` — Main protected gallery, preview studio, editor, and download engine
- `auth.html`, `auth.css`, `auth.js` — Login, sign-up, Google Sign-In, and password reset portal
- `admin.html`, `admin.css`, `admin.js` — Admin dashboard, catalog management, analytics, and moderation
- `catalog.js` — Verified wallpaper catalog
- `firebase-config.js` — Firebase Web SDK client configuration
- `firebase-backend.js` — Shared Firebase Auth & Firestore service layer
- `firebase.json`, `.firebaserc`, `firestore.rules`, `firestore.indexes.json` — Firebase Hosting & Firestore configuration

## Local Development

Serve over `http://localhost` (required for Google Sign-In popups):

```bash
python -m http.server 5000
# or
npx firebase-tools serve --only hosting --port 5000
```

Then open `http://localhost:5000/`.

## Deploying to Firebase

```bash
firebase deploy --only firestore,hosting
```
