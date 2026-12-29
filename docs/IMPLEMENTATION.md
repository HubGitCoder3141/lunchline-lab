# LunchLine Lab v1 — implementation notes

## Architecture

- React / TypeScript / Vite: interactive editor and dashboard, local state.
- HTML canvas: original procedural top-down floor-plan sprites and overlays; no copyrighted game artwork or external image dependencies.
- `src/model.ts`: typed, versioned scenario data, fictional cost schedule, validation and samples.
- `src/navigation.ts`: A* on a four-neighbor grid, cache, obstacles, station queue directions and reachability checks.
- `src/engine.ts`: fixed 0.5-second deterministic simulation, seeded per-student arrival and service factors, FIFO station queues, movement credits and logical occupancy, unique seat reservations, metrics and rule-based bottlenecks.
- `src/optimizer.ts`: bounded candidate search with priority ranking (adequate opportunity, coverage, p90 and mean wait, budget). Candidates retain student population, lunch duration, serving assumptions and common seed; each accepted improvement must also rank no worse on a second seed.
- `src/worker.ts`: background complete-run and optimization computations. Cancellation terminates the worker.
- `src/Canvas.tsx`: rendering reads state only; no simulation side effects.
- LocalStorage stores configurations, JSON is validated on import, CSV exports completed metrics.
- Bundled open-source fonts and icons. No external connections or runtime API keys needed.

## Key metric definitions

- Average and p90 wait measure queue assignment to service start; number of observations is reported. Unserved students are reported separately.
- Adequate eating opportunity = population share that started eating with at least the configured minimum duration remaining. Not everyone served is automatically a successful outcome.
- Queue time includes unfinished queue waits at deadline when computing aggregate student-time difference.
- Heatmap is accumulated student-cell occupancy, not real crowd density.
- Serving counter rates and spending are fictional inputs, not measured school data.

## Scope and limitations

This is a working synthetic prototype, not a verified school operations model. Grid cells have no calibrated real-world dimensions; zones, fixtures and chairs are abstractions. Agent movement uses soft occupancy (up to three students per cell, with a timed bypass to avoid indefinite deadlock), not collision physics. Queue overflow uses nearby walkable cells and can share tail cells under heavy load. Seating reservations are exclusive; exact seat count may be below nominal capacity if furniture is obstructed. The simulation does not model food inventory, accessibility, payment, trash trips, staff breaks, or real-time tracking.

The current optimizer explores counter-selection policy, allowed arrival schedules, counter addition, table addition and station orientation. Search is bounded and not globally optimal. Not every candidate is checked on a second seed; accepted improvements are checked against the current best on the second seed. Candidate generation may reach its cap before all families are explored. The current UI offers basic real-school notes and objective-based challenge ratings rather than a full calibration wizard or formal weighted scoring system. Browser animation advances in grid steps. Canvas, plain CSS and native React state were selected instead of PixiJS, Tailwind, Zustand and Recharts to keep the first release light.

Baseline comparison is session-scoped; configurations persist locally. A comparison warning is shown if core inputs differ. No volunteer user testing, measured FPS target or real-school validation has been completed. The analytical zero-walking example in the PRD remains a separate future verification target; automated tests here verify fixed service durations with walking enabled.

## Testing

`npm test` runs deterministic-repeat, valid path/obstacle, FIFO, exclusive seating, termination, service duration, optimizer constraint/ranking and default/500-student stress checks. `npm run build` typechecks and bundles. `tests/browser.mjs` is an optional Playwright smoke test (start dev server on port 5173 and install Chromium using `npx playwright install chromium`; set CHROMIUM_PATH for a custom executable).

## Verified synthetic example (seed 42)

The Monday Rush, 300 students, 30-minute lunch, 15-minute minimum eating opportunity:

| Metric | Baseline | Recommended |
|---|---:|---:|
| Students served | 136/300 | 300/300 |
| Adequate opportunity | 65/300 | 148/300 |
| Average measured queue wait | 900.24 s | 410.76 s |
| Peak station queue | 279 | 53 |
| Additional fictional spending | $0 | $1,900 |

The bounded search tested 18 configurations, checked accepted improvements on seed 43, and recommended a counter, two tables, staggered arrivals, and fastest estimated service. This is illustrative synthetic output only. Tests passed for 300 and 500 students in the development environment. The live browser was used to confirm rendering, run completion, optimization, recommendation application, object placement, and undo. The local Playwright browser process could not run in the sandbox; the live browser check replaced that smoke test.

The GitHub repository remains the source of truth. Vercel was deployed from the committed source because Vercel lacks a GitHub login connection for automatic deployment. Future changes must be deployed manually until the owner links GitHub in Vercel.

## AI assistance

ChatGPT assisted with architecture, code implementation, UI design and test generation. The student creator should review and understand the code, test on their own device, gather anonymous school observations if permitted, and follow the hackathon's disclosure and submission requirements. No claims of real-world impact are made from synthetic output.
