# 🎸 Bluewave Music Player

Bluewave is a premium desktop application built with Electron, Vue 3, and Tailwind CSS v4, designed specifically for streaming high-quality blues radio and podcasts.

## ✨ Features

- **Blues Curation:** Pre-loaded with top-tier blues radio stations and podcasts.
- **Modern UI:** A sleek "Midnight Blues" aesthetic with glassmorphism and smooth animations.
- **Lightweight:** Built with `electron-vite` for optimal performance.
- **Linux Optimized:** Configuration included to handle SUID sandbox issues automatically.

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (Latest LTS recommended)
- [npm](https://www.npmjs.com/)

### Installation

```bash
npm install
```

### Development

Run the application in development mode:

```bash
npm run dev
```

> **Note for Linux Users:** The `dev` command is pre-configured with `ELECTRON_DISABLE_SANDBOX=1` to avoid common permission errors with the SUID sandbox.

### Build

Create production bundles for your platform:

```bash
# Windows
npm run build:win

# macOS
npm run build:mac

# Linux
npm run build:linux
```

## 📖 Documentation

Detailed project plans and architectural decisions can be found in the [doc](./doc) folder:
- [Implementation Plan](./doc/implementation_plan.md)

## 🛠 Tech Stack

- **Framework:** [Vue 3](https://vuejs.org/)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/)
- **Build Tool:** [electron-vite](https://electron-vite.org/)
- **Desktop Engine:** [Electron](https://www.electronjs.org/)

## ✅ Quality Checks

```bash
npm run lint
npm test
```

## 📦 Publish On GitHub

1. Create a new empty repository on GitHub named `bluewave`.
2. Connect this local project to the remote and push:

```bash
git remote add origin https://github.com/<your-username>/bluewave.git
git branch -M main
git push -u origin main
```

If the remote already exists, update it with:

```bash
git remote set-url origin https://github.com/<your-username>/bluewave.git
git push -u origin main
```

## 📄 License

This project is licensed under the MIT License. See the [LICENSE](./LICENSE) file for details.
