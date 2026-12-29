# LunchLine Lab — Dawson-inspired experiments

A student-led project for **Cosmo Hacks 2026**, Tech for Student & Community Life. At Glenda Dawson High School, Pearland, Texas, waiting in the lunch line takes time away from eating, relaxing, tutoring and clubs during Eagle Hour.

## Try an experiment
Change buyer count, number of open lines, mean service time, rush window, hypothetical A/B buying split, counter arrangement, or outside seating. Predict if waits will increase or decrease; run and compare with a fixed reference scenario at the same buyer count. Play the first seed's queue timeline, inspect paired uncertainty, and review the last six experiments in the current session.

The official schedule is one shared hour with A and B half-hour activity blocks. Student observations: four lines, early rush, permitted outside seating, typical personal wait around ten minutes. The district reported 2,584 enrolled students on October 31, 2025; this does not establish cafeteria demand. No actual floor plan, serving speed, or buyer counts are claimed. The reference scenario is an assumption, not a measurement or calibration.

## Technical implementation
TypeScript/React/Vite, deterministic event simulation with seeded per-buyer random draws, FIFO servers, variable service duration, noisy queue choice, group arrivals, approximate walking/crowd slowdown and indoor/outside seat opportunity. Eight paired seeds estimate differences; approximate paired 95% t intervals distinguish changes from simulation variation, not real-world statistical certainty. The audited grid simulator and its non-removed tests remain in the repository; the new faster event model powers the experiment. No personal data or paid APIs.

Queue load: lambda = buyers × largest-wave fraction / peak minutes; mu = 60 / mean service seconds; rho = lambda / (lines × mu). For 400 buyers, all A, 5 minutes, 4 lines, 20 s: 80/min arrival, 3/min per line, 12/min total, rho=6.67. This is transient offered load, not a steady-state waiting time prediction. See How it works for sources, definitions, limitations and assumptions.

## Test and build
npm ci
npm test
npm run build
npm run dev
# With app running, run node tests/browser.mjs

The scenario matrix is 200/400/600 buyers × 10/20/30 seconds × 5/10-minute arrival peaks × eight seeds. Tests check conservation, FIFO, service-duration bounds, hand-computed queue load, reproducibility, metrics and controls. The app is an educational model, not school policy or validated real-world predictions.

## Sources
See the in-app How it works page for ten opened sources and their populations, plus the explicit assumptions. Dawson's official [bell schedule](https://dhs.pearlandisd.org/our-school-dhs/bell-schedule) and the [Pearland ISD handbook index](https://www.pearlandisd.org/parents/dresscode) are linked there. The specific outside-seating policy remains unverified beyond student observation.

## AI and prior work
ChatGPT/Codex assisted planning, research, architecture, implementation, tests, design and documentation. No runtime generative AI is required. The student reports all project work began during the official build window (December 19, 2026–January 18, 2027). Independent verification of creation dates and student understanding is pending; the student must review and explain the code. [Rules](https://cosmohacks.devpost.com/rules) and [judging rubric](https://www.cosmohacks.com/judging.html).

Preview branch only; production remains unchanged. MIT license.
