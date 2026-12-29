# Design notes — 3.0

LunchLine Lab is a cafeteria planning workbench, not a marketing landing page.
The map, simulation playback, and evidence are the product.

- **Impeccable:** product-first layout, restrained typography, clear hierarchy, intentional interaction feedback.
- **Unslop:** visible tool names, fewer competing visual treatments, no decorative status dots or filler headings.
- **Hallmark:** a single semantic palette, consistent spacing, accessible focus, and reduced-motion support.
- **Astryx:** prebuilt neutral theme and accessible tooltips for icon controls and keyboard shortcuts.
- **Hairline:** the MIT-licensed Slow figure is an illustrative service-bottleneck lesson in Help; it is not simulation output.
- **React Bits:** real progress-feedback guidance inspires the native progress indicator. No React Bits component source is copied.

Keyboard (when the editor has focus): V select, M move, R rotate, Delete delete mode, Ctrl/Cmd+Z undo, Ctrl/Cmd+Shift+Z redo, Escape clears selection/closes dialogs. Focus the map and use arrows, then Enter/Space to use the active tool. V3 uses a matte architectural drafting-studio direction: charcoal shell and rails, a high-contrast paper floor plan, system sans-serif display type and tabular monospace readouts, with tactile mint playback and amber optimization controls. Modes move to Load. The floor plan is the central artifact; analytics prioritize eating opportunity, and optimization evidence is progressively disclosed.

Resources: [Impeccable](https://impeccable.style), [Unslop](https://github.com/heydamir/unslop), [Hallmark](https://github.com/nutlope/hallmark), [Astryx](https://github.com/meta/astryx), [Hairline](https://github.com/lucasmarkes/hairline), [React Bits](https://github.com/DavidHDev/react-bits).


## Studio theme

The canonical visual tokens live in the final studio section of `src/style.css` (runtime-owned). Shell `--shell: #1a2024`, panel `--paper: #293238`, drafting well `--stage: #20282d`, hairline `--line: #414d55`, text `--ink: #edf1f2`, muted `--muted: #aab7bf`, playback `--green: #add4c4`, and optimization `--primary: #e7bb76`. The same tokens govern controls, rails, and dialogs. The canvas renderer uses a brighter paper and strengthened grid strokes with functional object colors; paint constants do not affect simulation geometry or logic. Desktop workbench sizing gives the plan all remaining viewport height, while long rail content scrolls independently; smaller screens use natural document scrolling.
