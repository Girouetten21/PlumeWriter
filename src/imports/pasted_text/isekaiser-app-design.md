Create a high-fidelity, comprehensive UI/UX application dashboard for "Isekaiser", an all-in-one narrative project manager, multi-level worldbuilding engine, and contextual writing workstation for fiction authors. The design aesthetic is "Cozy Creative Studio": warm, inviting, tactile, and stress-free. It combines paper-like textures, soft pastel badges, rounded containers, and gentle typography. Optimized for a React + TypeScript architecture utilizing Tailwind CSS and Shadcn UI components.

Design System & Cozy Aesthetics:
- Vibe: Warm, peaceful, intellectual, tactile, and deeply organized.
- Color Palette: Warm Paper & Artisan Ink. Base canvas background in soft ivory (`bg-[#F7F4EE]`), elevated cards/containers in crisp warm paper (`bg-[#FFFDFA]`), and sidebars/panels in soft porcelain (`bg-[#EFECE6]`). Primary text in deep espresso (`text-[#2C221E]`) and muted walnut for secondary labels (`text-[#6E635B]`).
- Accents: Terracotta (`bg-[#C86D51]`, `text-[#C86D51]`), Sage Green (`bg-[#E2EADF]`, `text-[#3B5B38]`), Warm Amber (`bg-[#FDF3D8]`, `text-[#8A6A1C]`), and Dusty Lavender (`bg-[#E8E1F0]`, `text-[#5A4570]`).
- Radii & Elevation: Generous rounded corners (`rounded-2xl` and `rounded-3xl`), with soft ambient drop shadows (`shadow-[0_4px_20px_rgba(44,34,30,0.04)]`) and thin warm borders (`border-[#E8E2D5]`).
- Typography: Warm Serif for manuscripts and story cards (`font-serif leading-relaxed text-[#2C221E]`) and clean, rounded Sans-Serif for navigation, node tags, and system telemetry (`font-sans`).

Layout Architecture & Interactive Views:

1. Global Top Bar & Workspace Switcher
- Header bar (`w-full h-16 bg-[#EFECE6] border-b border-[#E0DACF] px-8 flex items-center justify-between sticky top-0 z-50`).
- Left: "Isekaiser" logo in a warm serif italic font, followed by a Workspace Dropdown selector (`bg-[#FFFDFA] border border-[#E0DACF] px-3 py-1.5 rounded-xl text-xs font-medium text-[#2C221E] flex items-center gap-2`).
- Center: Global View Navigation Bar (`bg-[#F7F4EE] p-1 rounded-2xl border border-[#E0DACF] flex gap-1 text-xs font-sans text-[#6E635B]`):
  * Active Tabs: [ 🏛️ Projects ] [ ✍️ Writing Studio ] [ 🌍 World Codex ] [ 🕸️ Graph & Canvas ] [ ⏳ Matrix Timeline ].
- Right: Quick Search (`[ Cmd + K ]`), Coffee Ambience Audio Toggle (`☕ Playing`), and User Profile Avatar.

2. VIEW 1: Multi-Project Dashboard (Workspace-style)
- Full viewport canvas (`p-10 max-w-7xl mx-auto flex flex-col gap-8`).
- Header: "My Universes & Sagabooks" with a primary "+ Create New Universe" button (`bg-[#C86D51] text-white rounded-2xl px-5 py-2.5 shadow-sm font-medium text-sm`).
- Workspace Grid: `grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8`.
- Project Card Component:
  * Container: `bg-[#FFFDFA] border border-[#E8E2D5] rounded-3xl p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between h-80 relative overflow-hidden group`.
  * Top Half: Book cover placeholder thumbnail, Universe Tag (`[ Epic Fantasy ]`), Status Pill (`In Review 🟡`), and Total Words ("142,500 words").
  * Bottom Half: Progress bar ("72% Complete"), Chapter count, and an "Enter Workspace" button appearing on hover (`bg-[#2C221E] text-white rounded-xl text-xs py-2 w-full font-medium`).

3. VIEW 2: The 3-Panel Smart Writing Workspace
- Main Container: `w-full h-[calc(100vh-4rem)] flex overflow-hidden bg-[#F7F4EE]`.
- LEFT PANEL (Manuscript Tree - 260px): `bg-[#EFECE6] border-r border-[#E0DACF] p-4 flex flex-col justify-between`. Hierarchical tree list (Acts > Chapters > Scenes) with drag-and-drop handles and status badges (`[Draft]`, `[Revised]`, `[Final]`).
- CENTER PANEL (Focused Editor Canvas - Flex 1): 
  * Centered floating paper sheet (`max-w-2xl w-full bg-[#FFFDFA] border border-[#E8E2D5] rounded-3xl p-12 my-6 shadow-sm font-serif text-lg leading-loose text-[#2C221E]`).
  * Features `@Mention` interactive pill for `@Kaelen` (`bg-[#F5EBE6] text-[#C86D51] px-2 py-0.5 rounded-lg border border-[#ECCDC5] text-sm font-sans`).
  * Hover Popover Card: Displays a floating mini card showing Kaelen's avatar, role ("Protagonist"), and Araki-style personality trait.
- RIGHT PANEL (Contextual Inspector - 300px): `bg-[#EFECE6] border-l border-[#E0DACF] p-5 flex flex-col gap-6 overflow-y-auto`.
  * Section A: Auto-detected Entities in Scene (Kaelen, The Crimson Blade, Ruins of Oakhaven).
  * Section B: Scene Notes Scratchpad (Styled as a yellow sticky note `bg-[#FDF3D8] p-4 rounded-2xl border border-[#F4E3B5] text-xs`).

4. VIEW 3: Worldbuilding Codex & Araki Character Sheet
- Split View: Sidebar list of entities on the left, detailed sheet on the right (`flex-1 p-8 bg-[#F7F4EE] overflow-y-auto`).
- Araki Standard Character Profile Card (`bg-[#FFFDFA] border border-[#E8E2D5] rounded-3xl p-8 shadow-sm max-w-4xl mx-auto`):
  * Header: Character Concept Art placeholder, Name ("Kaelen Voss"), Role Tag ("Protagonist"), and Stand/Ability Tag.
  * Tabbed Profile: [ Biometrics & Gestures ] [ Araki Psychology & Traumas ] [ Skills & Lore ] [ Relationship Graph ].
  * Grid Content: Displays habitual gestures, phobias, moral scale slider, past trauma summary, and favorite foods/dislikes in warm card blocks.

5. VIEW 4: Infinite Canvas & Dynamic Relationship Graph (@xyflow/react style)
- Full-screen node canvas workspace with grid background (`bg-[#F7F4EE] relative overflow-hidden`).
- Relationship Node Layer:
  * Character Nodes: Circular avatar cards (`bg-[#FFFDFA] border-2 border-[#C86D51] p-3 rounded-2xl shadow-sm text-xs font-bold text-[#2C221E]`).
  * Tagged Connectors: Curved SVG bezier arrows connecting nodes with directional labels (`--(Rival / Ex-Ally)-->`).
  * Filter Bar Top Floating: Filter links by [ All ], [ Romantic ], [ Enemy ], [ Family ], [ Act 1 State ], [ Act 2 State ].
- Brainstorm Sticky Notes: Freeform draggable yellow, mint, and lavender sticky notes scattered on the canvas (`p-4 rounded-2xl shadow-sm text-xs font-sans`).

6. VIEW 5: Matrix Plot Timeline (Plottr Style Grid)
- Matrix Container: `w-full h-full p-8 overflow-x-auto bg-[#F7F4EE]`.
- Structure: A two-dimensional grid table with sticky row/column headers.
  * Horizontal Columns (Timeline): [ Act I: The Summoning ] -> [ Chapter 1 ] -> [ Chapter 2 ] -> [ Chapter 3 ].
  * Vertical Rows (Plotlines/POVs): Row 1: "Main Quest (Kaelen)", Row 2: "Political Subplot (Elena)", Row 3: "Antagonist Moves".
- Event Card Cells: Intersecting cards (`bg-[#FFFDFA] border border-[#E8E2D5] p-3 rounded-2xl shadow-xs cursor-pointer hover:border-[#C86D51] transition-all`). Displays event title, POV character badge, and drag-and-drop handles.