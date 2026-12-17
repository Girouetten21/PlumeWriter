# Writing Studio

The **Writing Studio** is where you draft, revise, listen to, and structure your manuscript on realistic paginated sheets.

![Writing Studio](./screenshots/writing-studio.jpg)

## 1. Paginated Sheets & Page Layout

Unlike an infinite scroll box, Plume Writer splits your scene across realistic pages so you can judge pacing and density visually:

- **Page Sizes**: Switch between **Letter**, **A4**, and **Landscape** in **Settings → Typography & Paper**.
- **Paper Themes**: Choose distinct paper surface palettes (`Sepia`, `Dark`, `Emerald`, `Obsidian`, `Ivory`, `Rose`, `Nordic`, `Coffee`) independent of the global UI theme.
- **Typography**: Pick editorial fonts (`Lora`, `Garamond`, `Merriweather`, `Literata`, `Sans`, `Mono`) and customize font size, line height, and text ink color.

## 2. Formatting & Scene Structure

Use the top editor toolbar (or keyboard shortcuts) to style text cleanly:

- **Bold**, *Italic*, Underline, Strikethrough
- Block types: **Paragraph**, **Heading 1 / 2**, **Dialogue / Quote**, and **Scene Separator**
- Text alignment (`Left`, `Center`, `Right`, `Justify`)
- **Manual Page Break**: Insert a forced break whenever you want the next paragraph to start on a fresh sheet.

## 3. `@Mentions` & Codex Integration

Type `@` anywhere while writing to open the **Codex Mention Menu**:

- Search and select any existing Character, Location, Item, Faction, or Lore entry.
- The mention is inserted as an inline chip inside your prose.
- Clicking a mention chip opens the entity's reference card without losing your place in the scene.
- Every mention automatically updates the entity's coverage metrics and **Where it appears** references in the World Codex.

## 4. Distraction-Free Focus Tools

Toggle focus helpers from **Settings → Writing Tools & Focus** or the editor controls:

- **Typewriter Mode**: Keeps your active cursor line centered vertically on screen as you type.
- **Paragraph Focus Mode**: Dims surrounding paragraphs so only the active paragraph stays in full contrast.
- **Zen / Fullscreen Mode**: Hides surrounding toolbars and sidebars so only your sheet remains visible.
- **Writing Sprints**: Launch timed writing bursts (`15`, `25`, `45` minutes, etc.) directly from the Writing Studio.

## 5. Revision Comments & Editor Mode

Built for self-editing or collaborating with beta readers/editors:

1. **Highlight text** in your manuscript with the mouse (even across multiple words or `@mentions`).
2. Click **Add Comment** (from the floating selection button, the shortcut key, or the **Comments** sidebar tab).
3. Pick a category (`Continuity`, `Style`, `Plot`, `Note`, etc.) and write your feedback. Each comment records the exact **Chapter** and **Scene** location.
4. **Editor Mode Toggle**: Enable the **Editor Mode** switch inside the **Comments** tab to display subtle non-shifting underlines across all commented phrases. Hovering over any underlined phrase reveals its comment card inline; clicking a comment in the right panel briefly highlights the exact anchored text on the page.
5. Mark comments **Resolved** or filter between active and resolved notes as you revise.

## 6. Scene Versions & Diff Comparison

Open **Versions** from the top-right tools menu to safeguard rewrites:

- Save named manual checkpoints of the current scene at any moment.
- Compare any saved version side-by-side against your current draft using line/paragraph diff highlighting (additions and deletions).
- Restore a previous version whenever an experiment doesn't work out.

## 7. Ambience Soundscape & Read Aloud (TTS)

- **Ambience**: Built-in procedural audio generator (`Brown Noise`, `Rain`, `Fireplace`, `Coffee Shop`, `Forest`, etc.) with volume control — works 100% offline using Web Audio synthesis without external audio downloads.
- **Read Aloud (TTS)**: Uses your operating system's native text-to-speech voices to read your scene aloud (from the beginning or from your cursor position), with adjustable playback speed (`0.8x`, `1x`, `1.2x`, `1.5x`) and a **voice search filter** to quickly find installed Windows/macOS voices.

## 8. Global Find & Replace (`Ctrl + K`)

Press `Ctrl + K` (or click the **Search** icon in the TopBar) to search across **all scenes in your project**, jump directly to matches, or perform safe project-wide Find & Replace while protecting `@mentions`.
