# LunchLine Lab

LunchLine Lab is a browser-based cafeteria simulation and optimization lab for Cosmo Hacks 2026. Design a floor plan, watch individual students move and queue, detect bottlenecks, and compare a budget-constrained improvement against the original cafeteria.

[Open the live lab](https://lunchline-lab.vercel.app/)

## Demo workflow

1. Load **The Monday Rush** (300 students on a 30×22 grid).
2. Select or place objects, respecting the fictional improvement budget. Deleting an object does not refund purchases.
3. Run, pause, restart, change playback speed (1×, 2×, 5×, 10×), or run to end. Toggle the heatmap to see accumulated occupancy.
4. Optimize with or without building and staggered arrivals. Inspect the actual baseline and recommendation, then apply the validated result.
5. Save a scenario locally or load a preset.

## How it works

The deterministic TypeScript engine advances independent students every 0.5 simulated seconds, using A* grid navigation, FIFO serving queues and exclusive seating reservations. It measures student service coverage, queue waits and adequate eating opportunity. The optimizer searches a bounded set of permitted layouts and policies, comparing each against the baseline on two paired random seeds, then validating the winner on a separate holdout seed. It keeps the baseline when no qualifying improvement is found. These are synthetic experiments, not measured school outcomes or a globally optimal design.

## Run locally

Node.js 20.19+ or 22.12+ and npm.

```sh
npm ci
npm run dev
npm test
npm run build
```

For browser regression testing, start the dev server first, install Chromium with `npx playwright install chromium`, then run `node tests/browser.mjs`. Set `CHROMIUM_PATH` for an existing Chromium executable. Set `BASE_URL` to test another deployment.

## AI Tools Disclosure

ChatGPT assisted with architectural reasoning, implementation, UI simplification, documentation and automated tests. The project uses custom deterministic simulation and heuristic optimization, not a runtime generative AI service. The creator should verify and understand the code and disclose assistance as required by the event. No paid API, backend or student personal data is needed.

See the [original PRD](docs/PRD.md), [implementation notes](docs/IMPLEMENTATION.md), and [design decisions](docs/DESIGN.md). Licensed under [MIT](LICENSE).
