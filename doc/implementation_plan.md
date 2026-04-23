# Bluewave Implementation Plan

This document outlines the strategy for building the **Bluewave Music Player**, a premium desktop application for streaming blues radio and podcasts.

## 🎨 Design Philosophy
*   **Aesthetic:** "Midnight Blues" – Deep charcoal and navy backgrounds with neon cyan/blue accents.
*   **Feel:** Smooth transitions, glassmorphism, and high-quality typography.
*   **UX:** Minimalist but powerful. Everything should be accessible within two clicks.

## 🛠 Phased Roadmap

### Phase 1: Core Shell & Layout
*   [x] **Sidebar Component:** Navigation for Radio, Podcasts, and Library.
*   [x] **Player Bar Component:** Global audio controls (Play/Pause, Skip, Volume, Progress).
*   [x] **Main View:** Dynamic grid system for displaying stations and podcast episodes.
*   [x] **Responsive Design:** Ensure the layout works from small window sizes to full screen.

### Phase 2: Audio Engine (The "Heart")
*   [x] **Stream Controller:** Logic to handle HLS and Icecast streams.
*   [x] **State Management:** Tracking current track, buffering status, and playback errors.
*   [x] **Media Session API:** Integration with OS media controls (Play/Pause keys).
*   [x] **Volume Persistence:** Remember user volume settings across sessions.

### Phase 3: Content & Data
*   [x] **Curation:** Build a default list of 10+ high-quality Blues radio stations and 5+ podcasts.
*   [x] **Search & Filter:** Allow users to quickly find specific sub-genres (Delta, Chicago, Rock Blues).
*   [x] **Favorites System:** Local storage integration to save preferred stations.

### Phase 4: Premium Aesthetics & UX
*   [ ] **Animations:** Use smooth transitions for page swaps.
*   [ ] **Visualizer:** A subtle CSS or Canvas-based frequency visualizer.
*   [ ] **Themes:** Support for "Deep Sea" (Blue) and "Voodoo" (Purple/Dark) variants.

## 🚀 Technical Stack
*   **Electron:** Desktop environment.
*   **Vue 3:** Reactive UI framework.
*   **Tailwind CSS v4:** Modern styling system.
*   **Vite:** Blazing fast build tool.

## 🤖 AI Execution Docs
*   **Podcast Streaming Playbook:** `doc/podcast_streaming_plan.md` (milestone-by-milestone, with acceptance criteria and test checklist).
*   **Podcast Streaming Task Board:** `doc/podcast_streaming_task_board.md` (atomic tasks, integration gates, and handoff template for multi-agent execution).
