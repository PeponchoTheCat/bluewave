# Changelog

All notable changes to Bluewave are documented in this file.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Versioning follows [Semantic Versioning](https://semver.org/).

---

## [1.1.0] — 2026-04-23

### Added
- **New stations:** BluesMusicFan Radio (Garnerville NY, 320 kbps), LifeGate Radio Blues (Italian selection), 181.FM True Blues (128 kbps), Houston Blues Radio (Texas, Live365), WWOZ 90.7 FM New Orleans (Jazz/Blues), KJazz 88.1 (Long Beach CA, Live365)
- **ICY metadata extraction via main process** — Icecast `StreamTitle` is now fetched by the Electron main process, bypassing CORS restrictions that blocked the renderer from reading stream metadata headers
- **Favorites system** — stations and podcasts can be bookmarked; a dedicated *Favorites* view filters the saved items
- **Window controls** — custom title bar buttons (Riduci / Massimizza / Chiudi) that wrap the native Electron IPC `window:restore`, `window:toggle-maximize`, `window:close` handlers

### Fixed
- **Metadata flash on station switch** — switching stations no longer briefly shows "Metadati brano non disponibili" for stations that do have metadata. `AudioService` now exposes a `metadataLoading` reactive flag; `PlayerBar` displays "Connessione..." while the first probe is in flight and shows the unavailable message only after the probe definitively returns nothing

### Developer
- Added `CLAUDE.md` with build commands, architecture overview, and testing notes

---

## [1.0.0] — 2026-04-21

### Added
- Initial release of Bluewave, an Electron + Vue 3 desktop player for blues radio streaming
- Core audio engine (`AudioService`) — HTML5 Audio wrapper with ICY metadata polling, Media Session API integration, and volume control
- Persistence layer (`StorageService`) — favorites stored in `localStorage`
- Responsive station grid (`StationList`) with active-state indicator and tag display
- Canvas-based audio visualizer (`Visualizer`) using Web Audio API FFT with gradient bars
- Glassmorphic "Midnight Blues" UI (Tailwind CSS v4, slate-950 background, blue-600 / cyan-500 accents)
- Pre-loaded stations: Radio BlueTu ARCI, The Blues Kitchen podcast
- Full unit test suite (Vitest + `@vue/test-utils`) and E2E scaffold (Playwright)
