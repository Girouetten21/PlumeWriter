# Import, Export, Snapshots & Backups

Your words should never be trapped inside a proprietary format. Plume Writer makes moving manuscripts in and backing up your entire universe simple and reliable.

## 1. Importing Manuscripts (`.md` and `.docx`)

Already started writing elsewhere? Import existing drafts directly into your project:

- **Markdown (`.md`)**: Automatically detects heading hierarchy (`#` Acts, `##` Chapters, `###` Scenes) — or structures plain continuous text cleanly if no headings exist.
- **Microsoft Word (`.docx`)**: Built-in native `.docx` parser imports chapters and paragraphs cleanly offline without external converters.

Access the importer from the project actions or **TopBar → Import**.

## 2. Exporting & Printing

- Export clean manuscript formats or print directly from the **Writing Studio** (`Print / PDF` view hides UI chrome and formats your paginated sheets cleanly).

## 3. Automatic & Manual Snapshots

Snapshots protect your project state against major structural edits:

- **Non-duplicate detection**: Automatic snapshots compare changes against the latest snapshot so idle sessions never bloat your history.
- Open the **Snapshots** modal from the TopBar to inspect timestamps, capture a manual snapshot before big rewrites, or roll back safely.

## 4. Portable `.zip` & JSON Backups

![Backup & Export Menu](./screenshots/backup-menu.png)

Click the **Database** icon in the TopBar (or visit **Settings → Storage & Backups**) to manage full backups:

- **Export Portable `.zip` Backup**: Bundles your complete workspace (`plume-writer-backup.json`), all embedded images (`images/` for covers and Codex galleries), and a `README.txt` restore guide into a single portable `.zip` file.
- **Export Standard `.json`**: Lightweight full-workspace JSON export validated with Zod schemas.
- **Restore Backup (`.json`)**: Load a backup file to hydrate all 7 data models (Projects, Codex Entities, Relationships, Graph Nodes, Sticky Notes, Plotlines, and Matrix Events) on the same device or a brand-new computer. Invalid or corrupted files are safely rejected before overwriting your data.
- **Desktop Local Folder (`Documents\Plume Writer`)**: On Windows and macOS desktop builds, you can click **Open Data Folder** to access your live `workspace.json` and per-project `.json` files directly.
