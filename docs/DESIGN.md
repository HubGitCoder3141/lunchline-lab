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

## Interaction refinement

The floor plan remains the focus. Routine input feedback uses short, interruptible CSS transitions; opening a dialog is the single emphasis moment. Reduced-motion preferences suppress spatial transitions. Tablet layouts below 821 px move the plan above the construction rail so its grid remains readable. No additional animation runtime or brand asset is required.

Reference research: [Emil Kowalski's UI cheatsheet](https://github.com/emilkowalski/skills/blob/main/ui-cheatsheet.md) informed tabular figures, tight tracking, subtle control press, and quick ease-out. [Rive skills](https://github.com/BowTiedSwan/rive-skills) informed the state-driven motion approach. Wiggle's logo animation is less appropriate to this task-focused workbench. No third-party animation assets or dependencies were added.

## User-supplied screen recording references (2026-12-29)

Reviewed eight visual frames from each of the three local recordings in `references/`.

| Recording | Observed design cues | Application to LunchLine Lab |
| --- | --- | --- |
| `021140` — Linear (20.57 s) | Low-chroma charcoal surfaces, quiet dividers, restrained typography, product demonstrations with clear hierarchy, and generous separation between ideas. | Use a calm, cohesive dark tool shell; reserve emphasis for the floor plan, active tool, and measured outcomes. |
| `021242` — Figma Make (34.50 s) | Bright, central working canvas framed by compact control rails, direct selection outlines, cursor-led demonstrations, and contextual controls. | Keep the map dominant; make placement previews, selections, and simulation state visually unmistakable without adding controls. |
| `021310` — Apple (10.87 s) | Strong object-first compositions, minimal copy, consistent action hierarchy, and controlled contrast between light and dark sections. | Make the cafeteria drawing the product hero; keep existing actions concise and distinguish playback from optimization while retaining an original identity. |

These are inspiration for visual principles, not interfaces or assets to reproduce. Use fast, state-driven motion for feedback; do not add marketing-page scroll choreography to the operational workspace. Review normal and reduced-motion behavior at desktop and mobile sizes before shipping. The source recordings are private local design references, not deployable assets.

## Studio 3.1 refinement

The final CSS section is the current palette: near-black shell `#101416`, matte rails `#1c2226`, drafting well `#141a1e`, mint playback `#b9e5d2`, amber optimization `#f1c98c`, and quiet hairlines `#343e43`. Existing plan geometry, object colors, controls, metrics and event hooks stay the same. Tool icons sit in chromatically related wells, the working plan remains the brightest surface, and the toolbar, outcome rail and comparison dialog share one hierarchy. Build-time tests gate Vercel releases.
