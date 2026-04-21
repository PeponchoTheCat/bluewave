# 🤖 Agent Context: Bluewave

This file provides critical context for any AI coding assistant working on the Bluewave Music Player.

## 🎯 Project Vision
Bluewave is a premium, high-fidelity Electron music player specifically for the Blues genre. It prioritizes **visual excellence**, **smooth audio performance**, and **developer-first quality (TDD)**.

## 🛠 Tech Stack & Rules
- **Core:** Electron + Vue 3 + Vite.
- **Styling:** Tailwind CSS v4 (using the `@tailwindcss/vite` plugin).
- **Audio:** Native HTML5 Audio API + Web Audio API for visualizations.
- **Testing (MANDATORY):** Vitest for unit tests, Playwright for E2E.
- **Aesthetic:** "Midnight Blues" (Slate-950 background, Blue-600 primary, Cyan-500 accents).

## 🧩 Architectural Decisions
1.  **Audio Engine:** Centralized in `src/renderer/src/services/AudioService.js`. It is a reactive singleton.
2.  **Persistence:** Managed via `src/renderer/src/services/StorageService.js` using `localStorage`.
3.  **Components:** Small, focused, and tested. Every new component must have a corresponding `.spec.js` file in `tests/unit/`.
4.  **Linux Sandbox:** The `dev` script in `package.json` includes `ELECTRON_DISABLE_SANDBOX=1` to bypass SUID permission issues common on Linux dev environments.

## 🚦 Maintenance Rules
- **TDD:** Never implement a feature without a test.
- **Green Only:** Do not proceed with new features if the test suite is failing.
- **Premium UI:** Avoid generic colors. Use gradients, glassmorphism (`backdrop-blur`), and subtle shadows.

## 🗺 Roadmap Status
1.  **Phase 1 (Layout):** ✅ Complete
2.  **Phase 2 (Audio):** ✅ Complete (including Media Session API)
3.  **Phase 3 (Data):** ✅ Complete (including Favorites System)
4.  **Phase 4 (FX):** 🔄 In Progress (Visualizer complete, Transitions pending)
