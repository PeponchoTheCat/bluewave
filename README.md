# 🎸 Bluewave Music Player

Bluewave is a premium desktop application built with Electron, Vue 3, and Tailwind CSS v4, designed specifically for streaming high-quality blues radio and podcasts.

## 📸 Screenshots

![Bluewave - Radio Stations](./doc/bluewave_001.png)
![Bluewave - Podcasts](./doc/bluewave_002.png)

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

## 🎛 Manage Stations And Podcasts

All radio stations and podcast sources are configured in:
- [src/renderer/src/data/stations.js](./src/renderer/src/data/stations.js)

The file exports two arrays:
- `STATIONS` for live radio streams
- `PODCASTS` for podcast feeds

### Add Or Edit A Radio Station

Insert or update an object inside `STATIONS` using this shape:

```js
{
	id: 'unique-station-id',
	name: 'Station Name',
	artist: 'Location or Publisher',
	url: 'https://direct-stream-url.example/stream.mp3',
	description: 'Short station description.',
	tags: ['Blues', 'Jazz', 'USA']
}
```

Rules:
- `id` must be unique and stable over time.
- `url` must be a direct audio stream URL (not a website player page).
- Keep `description` concise and `tags` useful for discovery/filtering.

### Add Or Edit A Podcast

Insert or update an object inside `PODCASTS` using this shape:

```js
{
	id: 'unique-podcast-id',
	name: 'Podcast Name',
	artist: 'Host or Publisher',
	feedUrl: 'https://podcast.example.com/feed.xml',
	description: 'Short podcast description.',
	tags: ['Podcast', 'Blues', 'Interviews']
}
```

Rules:
- `id` must be unique and stable over time.
- `feedUrl` should point to a valid RSS/Atom feed (not a generic page).
- Prefer feeds that provide playable episode audio URLs.

### Validate Changes Quickly

1. Run the app with `npm run dev`.
2. Check that the new station starts playback and metadata appears.
3. Open the Podcasts view and verify episodes load from the new `feedUrl`.
4. Run `npm test` to ensure no regressions.

## ✅ Quality Checks

```bash
npm run lint
npm test
```

## 📄 License

This project is licensed under the MIT License. See the [LICENSE](./LICENSE) file for details.
