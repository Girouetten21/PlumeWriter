<p align="center">
  <img src="./src/assets/brand/plume-logo.svg" alt="Plume Writer Logo" width="104" />
</p>

<h1 align="center">Plume Writer</h1>

<p align="center">
  <strong>A 100% local-first creative writing studio and worldbuilding suite for novelists and storytellers.</strong>
</p>

<p align="center">
  <a href="https://github.com/Girouetten21/PlumeWriter/releases">Download Releases</a> ·
  <a href="./docs/getting-started.md">Documentation</a> ·
  <a href="./LICENSE">Apache 2.0 License</a>
</p>

---

**Plume Writer** combines a distraction-free paginated manuscript editor, a structured World Codex, an interactive relationship Graph, and a chronological Matrix Timeline in a fast desktop and web workspace.

Everything lives on your computer: **no accounts, no cloud lock-in, no subscriptions, and zero telemetry**.

<p align="center">
  <img src="./docs/screenshots/writing-studio.jpg" alt="Plume Writer — Writing Studio" width="90%" />
</p>

## Screenshots

| Universes & Projects Dashboard | World Codex |
| :---: | :---: |
| ![Dashboard](./docs/screenshots/dashboard.jpg) | ![World Codex](./docs/screenshots/world-codex.png) |

| Graph & Canvas | Matrix Timeline |
| :---: | :---: |
| ![Graph & Canvas](./docs/screenshots/graph-canvas.jpg) | ![Matrix Timeline](./docs/screenshots/matrix-timeline.png) |

## Key Highlights

- **Writing Studio**: Real paginated sheets (Letter, A4, Landscape), rich block formatting, inline `@mentions` linked to your Codex, Typewriter/Focus/Zen modes, procedural Ambience Soundscape, Read Aloud (TTS) with voice search, Scene Version History with visual diff, and Revision Comments with Editor Mode highlights.
- **World Codex**: Organize Characters, Locations, Items, Factions, and Lore with custom attributes, image galleries, tags, and automatic appearance tracking across every scene.
- **Graph & Canvas**: Map character relationships, alliances, and story threads visually on an interactive node canvas.
- **Matrix Timeline**: Plot multi-track storylines chronologically by plotline and link events directly to manuscript scenes.
- **Narrative Analytics & Goals**: Track real daily word-count trends, act/chapter completion progress, Codex entity coverage, reading-time estimates, and writing sprints.
- **Import, Export & Portable Backups**: Import `.md` and `.docx` files, export/print clean manuscripts, capture automatic non-duplicate snapshots, and download full portable `.zip` or `.json` backups.
- **Themes & Languages**: 6 built-in themes (`Coffee`, `Dark`, `Light`, `Classic Sepia`, `Arctic Nord`, `Catppuccin`) plus OS `System` auto-sync (with dynamic Windows taskbar icon), and 5 interface languages (`English`, `Español`, `Français`, `Italiano`, `Português`) with automatic OS language detection on first launch.

## Installation (Windows & macOS)

Download the latest installer from the official [GitHub Releases](https://github.com/Girouetten21/PlumeWriter/releases) page:

- **Windows**: `Plume-Writer-Setup-0.1.0.exe` (standard interactive installer; stores local project backups in `Documents\Plume Writer`).
- **macOS**: `Plume-Writer-0.1.0-arm64.dmg` (Apple Silicon) or `Plume-Writer-0.1.0-x64.dmg` (Intel).

## User Documentation

Explore the full user guides inside [`docs/`](./docs/):

1. [Getting Started](./docs/getting-started.md) — Installation, workspace structure, projects, acts, chapters, and scenes.
2. [Writing Studio](./docs/writing-studio.md) — Paginated editor, `@mentions`, focus modes, ambience, TTS, versions, and Editor Mode comments.
3. [World Codex](./docs/world-codex.md) — Characters, locations, items, factions, lore, image galleries, and mention tracking.
4. [Graph & Matrix Timeline](./docs/graph-and-timeline.md) — Visual relationship mapping and multi-plotline timelines.
5. [Analytics & Writing Goals](./docs/analytics-and-goals.md) — Word count metrics, completion tracking, Codex coverage, and sprints.
6. [Import, Export & Backups](./docs/import-export-backups.md) — `.md` / `.docx` import, manuscript export, snapshots, and portable `.zip` / `.json` backups.
7. [Shortcuts, Themes & Customization](./docs/shortcuts-and-themes.md) — Keyboard shortcuts, global `Ctrl+K` search/replace, typography, paper styles, and themes.

## Running from Source (Developers)

Requirements: **Node.js 20+** and **pnpm**.

```bash
git clone https://github.com/Girouetten21/PlumeWriter.git
cd PlumeWriter
pnpm install
```

Available commands:

| Command | Purpose |
| :--- | :--- |
| `pnpm dev` | Start the Vite web development server |
| `pnpm build` | Build the production web bundle (`dist/`) |
| `pnpm typecheck` | Run TypeScript type verification |
| `pnpm test` | Run the automated test suite |
| `pnpm desktop:build` | Build the Windows NSIS installer (`release/`) |
| `pnpm desktop:build:mac` | Build macOS `.dmg` and `.zip` packages (macOS only) |

## License & Attribution

Plume Writer is open-source software licensed under the [Apache License, Version 2.0](./LICENSE).

- **Original Author**: [Girouetten21](https://github.com/Girouetten21)
- **Writer Ownership**: Everything you write inside Plume Writer belongs 100% to you.
- **Attribution**: Any redistribution or derivative work must retain `LICENSE` and [`NOTICE`](./NOTICE) and credit **Girouetten21**.
