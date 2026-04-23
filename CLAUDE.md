# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Bluewave is an Electron desktop app for streaming blues/jazz radio and podcasts. See `AGENT.md` for project vision, aesthetic rules, and roadmap status.

## Commands

```bash
npm run dev          # Start dev mode (sets ELECTRON_DISABLE_SANDBOX=1 for Linux)
npm run build        # Build for current platform
npm run build:linux  # Linux-specific build (AppImage, snap, deb)
npm test             # Run unit tests with Vitest
npm run test:e2e     # Run Playwright E2E tests
npm run lint         # ESLint
npm run format       # Prettier
```

To run a single unit test file:
```bash
npx vitest run tests/unit/AudioService.spec.js
```

## Architecture

### Electron Process Model

Three processes communicate via IPC:

- **`src/main/index.js`** — Creates a frameless BrowserWindow (900×670px). Implements ICY metadata extraction from Icecast streams (handles CORS limitations the renderer can't resolve). IPC handlers: `audio:get-icy-title`, `window:close`, `window:restore`, `window:toggle-maximize`.
- **`src/preload/index.js`** — Context bridge exposing `window.electron.ipcRenderer.{send, on, once, removeListener, invoke}` to the renderer.
- **`src/renderer/`** — Vue 3 SPA. Cannot make direct Icecast metadata requests due to CORS; delegates to main via `ipcRenderer.invoke('audio:get-icy-title', url)`.

### Renderer Data Flow

```
stations.js (static data)
    ↓
App.vue (state: activeView, currentTrack)
    ↓ props/emits
StationList.vue → PlayerBar.vue → Visualizer.vue
    ↓
AudioService.js (reactive singleton) ←→ StorageService.js (favorites, localStorage)
```

`AudioService` holds all playback state (`isPlaying`, `isBuffering`, `volume`, `currentUrl`, `nowPlaying`, `error`) as a Vue `reactive()` object. Components import the service directly — there is no Vuex/Pinia store. `StorageService` persists favorites under the `bluewave_favorites` localStorage key.

### ICY Metadata Flow

`AudioService.startMetadataMonitor()` polls every 15 seconds. It first tries `ipcRenderer.invoke('audio:get-icy-title', url)` (main process, bypasses CORS). On failure it falls back to a direct `fetch` with `Icy-Metadata: 1`. After 2 consecutive misses, monitoring stops gracefully.

### Station Data

All stations and podcasts are defined in `src/renderer/src/data/stations.js` as plain arrays. Each entry: `{ id, name, artist, url, description, tags }`. The `url` must be a direct audio stream URL (not a web player URL).

## Testing Setup

Unit tests use **jsdom** + `@vue/test-utils`. `tests/setup.js` provides global mocks for `window.electron` (ipcRenderer), `HTMLAudioElement`, `localStorage`, `MediaSession`, and the Web Audio API (`AudioContext`). Every component and service has a corresponding spec in `tests/unit/`.

E2E tests use Playwright and launch the actual Electron app (`tests/e2e/launch.spec.js`).

## Build Configuration

`electron.vite.config.mjs` — renderer alias `@renderer` → `src/renderer/src`. Tailwind CSS v4 is loaded via `@tailwindcss/vite` plugin (no `tailwind.config.js`; configuration is inline in CSS).

`electron-builder.yml` — App ID `com.electron.app`, product name `bluewave`. Targets: NSIS (Windows), DMG (macOS), AppImage/snap/deb (Linux).
