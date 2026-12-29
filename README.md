# LunchLine Lab

**Less waiting. More eating.** An interactive school cafeteria simulation and optimization game designed to reduce lunch-line congestion and maximize student eating time. Built for Cosmo Hacks 2026.

## v3.0 — Production edition

A simulation-first workbench with metered entrances, interpolated student animation, paired-seed optimization and independent holdout validation. No paid API or backend needed.

## Play online

[Open LunchLine Lab](https://lunchline-lab.vercel.app/) — production website hosted on Vercel Hobby.

## Play locally

Requirements: Node.js 20.19+ or 22.12+ and npm.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. To make a static distribution, run `npm run build`. Run automated engine and stress tests with `npm test`.

## Play the lab

1. **Design:** select, move, rotate, remove or place furniture on the floor plan.
2. **Simulate:** watch the seeded students, or use **Run to end** to compute a complete lunch period in a Web Worker.
3. **Analyze:** inspect service coverage, waiting times, eating opportunity, counter queues and congestion.
4. **Optimize:** allow specific changes and search within the fictional budget. Compare the best result to the baseline and apply it.
5. **Save:** store anonymous scenarios on your device or export/import versioned JSON.

Additional templates and modes are available under Load: challenges and anonymous real-school modeling. No accounts, cloud database, telemetry, AI tokens or paid APIs are required.

## Documentation

- [Original product requirements v1.0](docs/PRD.md)
- [Architecture, testing, and current limitations](docs/IMPLEMENTATION.md)
- [v3 design decisions](docs/DESIGN.md)

## License

[MIT](LICENSE).
