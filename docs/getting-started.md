# Getting Started with Plume Writer

Welcome to **Plume Writer**, a 100% local-first writing studio designed to take a novel from initial worldbuilding to a clean manuscript.

![Plume Writer Dashboard](./screenshots/dashboard.jpg)

## 1. Local-First Philosophy & Where Your Data Lives

Plume Writer operates completely offline:

- **No accounts or logins**: Open the app and start writing immediately.
- **No external servers**: Your manuscript never leaves your device.
- **Desktop storage (Windows / macOS)**: Workspace state and per-project JSON backups are automatically synced to `Documents/Plume Writer/` (`workspace.json` and `projects/<id>.json`), alongside the app's local IndexedDB database.
- **Web / Browser storage**: Data is persisted locally in IndexedDB and `localStorage`.

> **Tip:** You can open your local backup folder directly from the **Database / Backups** menu in the TopBar (or inside **Settings → Storage & Backups**), and export portable `.zip` archives anytime.

## 2. Interface Overview

The top navigation bar gives you instant access to the five core workspaces:

- **Dashboard**: Switch between novels/universes, create new projects, inspect **Narrative Analytics**, and configure **Writing Goals**.
- **Writing Studio**: The paginated manuscript editor with chapter navigation, formatting, `@mentions`, comments, versions, ambience audio, and Read Aloud (TTS).
- **World Codex**: Your story encyclopedia for Characters, Locations, Items, Factions, and Lore.
- **Graph & Canvas**: An interactive spatial board for mapping relationships and sticky notes.
- **Matrix Timeline**: A multi-track chronological planner linking story events to plotlines and scenes.

## 3. Creating Your First Project

1. Go to **Dashboard → Universes & Projects**.
2. Click **New Project** (or choose a starter project to explore).
3. Enter a **Title**, **Genre**, optional **Synopsis**, and choose a cover color or image.
4. Click into the project to start organizing its hierarchy.

## 4. Story Hierarchy: Acts, Chapters & Scenes

Every manuscript in Plume Writer is structured in three levels inside the Writing Studio left sidebar:

1. **Acts** — Major narrative parts (e.g., *Act I: The Awakening*).
2. **Chapters** — Individual chapters within each act.
3. **Scenes** — The writing units where you draft your prose. Each scene carries its own **Status** badge (`Draft`, `Revision`, `Final`), word count, version history, and revision comments.

You can reorder, rename, add, or switch scenes directly from the left outline sidebar without leaving your draft.

## 5. Language & Appearance on First Launch

- **Automatic Language**: On first launch, Plume Writer detects your operating system language (`English`, `Español`, `Français`, `Italiano`, or `Português`), defaulting to **English** for any other locale. You can switch languages anytime in **Settings → Interface Language**.
- **Quick Theme Switcher**: Click the **Palette** icon in the top-right toolbar (or go to **Settings → Appearance & Theme**) to switch between `Coffee`, `Dark`, `Light`, `Classic Sepia`, `Arctic Nord`, `Catppuccin`, and `System`.
