# LunchLine Lab v3 — logic audit (2026-12-29)

Scope: production commit 1e9bde9e89b6654660916d77bf3e0672bc7d4d72; isolated branch logic-audit-2026-12-29. No production deployment or CSS/design changes. Existing 22 tests preserved; 31 audit cases added. All results are synthetic, not measured cafeteria outcomes.

## Feature, formula and algorithm inventory

| Feature | Rule / algorithm | Verification |
|---|---|---|
| Arrivals | Seeded per-student RNG derived from seed + hashed ID; simultaneous = 0, staggered = u × span, rush = u^2.4 × span. Span = min(window × 60, duration − 0.5); floor to 0.5-second ticks. Sort by arrival then ID. Admit at most one per entrance cell per tick while current occupancy < 2. | PASS: quantization, paired draws, entrance metering; 0/1/300/2,000 students. |
| Counter selection | Walking estimate = A* path length / speed. Nearest minimizes estimate; shortest minimizes waiting queue × 1000 + estimate; fastest minimizes estimate + waiting × counter service + remaining active service; preference adds 2 × global service when food preference differs. First minimum wins. | PASS: hand-predicted selection for every policy. |
| FIFO queues | Students join on assignment, never overtake in service order. Allocate up to 7 directional lane cells, prioritizing distinct reachable service fronts and avoiding doors, then up to 35 distinct overflow cells by BFS, avoiding seats and other lanes. Beyond slot capacity students share final slot; front counts active service. | FIXED: overlaps, overflow counts/length and overlay. FIFO, uniqueness, overflow regressions. |
| Service | One active student/counter. Start only with queue head present at front. Duration = max(0.5, round((counter override or global service) × factor / 0.5) × 0.5), factor = 1 + (2r−1) × variation. Busy fraction = busy seconds / elapsed time. | FIXED: immutable run snapshot; exact 5 s/10 s service tests. |
| Pathfinding / movement | Cached four-neighbor A*, Manhattan admissible heuristic, unit step cost, no fixtures/walls. Speed = 0.85 + 0.55r cells/s; credit = min(1.5, credit + speed × dt). Move one cell when credit ≥1; block at occupancy ≥3 until 8 s stuck, then allow pass. | PASS: hand detour, adjacent legal moves, traffic/deadline invariants each tick. |
| Seats | Up to four unique reachable adjacent walkable cells/table, excluding doors and designated lane cells. Reserve nearest available by Manhattan with A* route; no duplicate reservation. Release when leaving or at deadline. | FIXED: actual diners vs reservations; capacity and concurrent occupancy, 4-seat shortage. |
| Eating | Start on arrival at reserved seat; end = start + minimum eating minutes × 60. Adequate opportunity if deadline − start ≥ desired; actual completed eating if end ≤ elapsed. | PASS: 300 s hand test, means/opportunity and completion reconciled. |
| Exits | Release seat; choose reachable exit by Manhattan proximity, follow A*; exit on first encountered exit cell. At deadline mark all not served as unserved; retain served students still physically in the room. | PASS: exact exit timeline; disconnected exit rejected; conservation checked every tick. |
| Budget/build | Remaining = budget − spent. Costs: counter 1500, table 200, entrance/exit 500 each, barrier 50, partition 25, waste 100. Rotation swaps footprint dimensions; bounds/overlap and 10-counter/600-object caps checked. Purchases debit once; move/rotate freely; deletion no refund. | FIXED: editor/optimizer object cap matches schema; browser purchase, overlap, move, rotate, delete and budget-zero check. |
| Statistics | Arrived = arrival ≤ time; entry waiting = arrived but not admitted; entry delay = sum(admitted or current − arrival). Served = finished service; unserved = arrived−served. Measured waits = start−join; mean = sum/n, p90 = sorted nearest-rank ceil(.9n)−1. Total queue time includes unfinished joined waits. Seat wait = elapsed service-to-reservation or deadline for students waiting; average opportunity = mean(max(0, deadline−eatStart)). Coverage/adequate % = count/population × 100 (0 when empty); seat utilization = eating person-seconds/(usable seats × elapsed seconds). Peak = largest waiting queue; walking = actual cell steps. | FIXED: zero-pop percentages, seat count/time, fractional final tick, per-counter comparison fairness. Exact tiny scenarios and independent per-tick reconciliation; browser results match. |
| Heatmap / overlays | Each occupied end-of-tick cell gains dt student-seconds; traffic gains one per cell entered, including actual exit. Color alpha = min(.78, .8 × sqrt(cell value/max)); comparable heatmaps use common maximum. Queue view shares engine lane allocation and active-front overflow count; seat view marks reservations. | FIXED: fractional final tick and queue overlay. Per-cell heat/traffic independently accumulated. Browser toggled all views. |
| Bottlenecks | Capacity: utilization >80% and peak >10; imbalance: station peak range >12; entry, seat and blocked delay each >60 student-seconds; any overflow; non-staggered peak >15. | PASS: exact threshold tests. |
| Optimizer | Bounded 1–30 candidates (default 18), policy/schedule/counter positions/table additions/rotation; constraints: no overlap, connected portals/fronts/seats, spending cap, fixed population/time/service/seed/budget. Lexicographic rank: higher adequate %, higher served %, lower p90 and mean (unmeasured penalized), lower spent, lower blocked. Candidate must have no worse rank, adequate count or served count on both paired seeds. Rank their averages; verify winner on unseen seed; otherwise retain baseline. | FIXED: permits affordable single table and caps objects; bad layouts and independent reruns of every Monday Rush seed verify no fabricated data. |
| Undo/redo | Copy scenario before edit (up to 40 undo snapshots); edit clears redo. Undo/redo restore full objects and spending, reset run and selection. Load clears both histories. | PASS: real browser purchase/undo/redo, deletion/move and rotate. |
| Save/load/import/export | JSON scenario v1, bounded numeric/scalar/geometry/budget/IDs; locally stores newest 20 unique names. Copies isolate saved data. Load presets resets run, history and seed/speed settings. JSON export serializes scenario, CSV carries seed/population and numeric metrics (unmeasured waits blank). | FIXED: enforce same object cap before purchasing; constructor validates simulation inputs. Actual save across browser reload and restoration; JSON validation round trip. File picker/download not exercised in this pass. |
| Playback and comparison | Fixed DT = 0.5 s, shorter final tick; animation accumulates wall-clock delta × speed and consumes fixed steps. Run-to-end worker independently restarts same scenario and seed. Cancel terminates worker; pause freezes steps; restart clears result. Comparisons suppress deltas when fixed inputs or retained counter service overrides differ (new counters use global service). | FIXED: comparison fairness. Exact full Result equality for 1/2/5/10-step batches, browser all speed controls and Run to end, cancel/restart, baseline comparison. |
| Additional modes | Sandbox default; blank editable invalid layout cannot run; challenge locks selected parameters and budget, goal compares coverage ≥90% and adequate ≥65% (excellent ≥95%/75%, progress ≥85%/50%); school mode allows grid dimension changes and observed wait/notes; waste station is an obstacle, not a modeled disposal task. | PASS (blank, budget challenge); school-mode controls inspected, not fully exercised. |

## Precomputed hand checks

- 12×10 grid, 1 student, forced walking 2 cells/s, 5 s fixed service, 15 min lunch, 5 min eating. Expect admission/join 0.5 s, service start 2 s, served 7 s, seat arrival 8.5 s, eating ends 308.5 s, exit 313.5 s, distance 18 (3+4+11), heat sum 313 student-seconds; wait 1.5 s, utilization 300/(4×900), server utilization 5/900. All match.
- Two simultaneous students: starts 2 and 7.5 s, service ends 7 and 12.5 s, waits 1.5 and 7 s; mean 4.25, p90 7, total queue 8.5, entry delay 1 s, eating utilization 600/(4×900), busy 10/900. All match.
- Single wall on direct two-step path: shortest detour 4 steps, no wall entry. Five students, four seats held through deadline: remaining student's wait = 900 − served time = 871 s, not 871.5.
- 0 students: all counts and ratios finite, zero. Fractional 900.06 s period with stationary occupant: heat 900.06, not 900.5.

## Stress and regression evidence

| Students / case | Served | Not served | Evidence |
|---|---:|---:|---|
| 0 | 0 | 0 | finite metrics each tick |
| 1 | 1 | 0 | conservation and exact routes |
| 300 Monday Rush | 138 | 162 | every tick, 3600 ticks |
| 2,000 Monday Rush | 138 | 1,862 | every tick, 3600 ticks |
| 2,000 simultaneous / fastest workload selection | 320 | 1,680 | every tick; all three counters served students |
| 50 / four seats | 50 | 0 | never >4 simultaneous diners |
| no entrance/counter/exit/table, blocked exits | rejected | — | engine throws; blank UI disables run/optimize |
| $0 budget; invalid population, geometry, numeric and JSON data | rejected or valid baseline | — | boundary/purchase tests; UI showed budget message |

Each stress run compares unique IDs, admitted vs inside+exited, total vs inside+exited+outside+future, path adjacency and legal cells, queue membership, distinct reservations/diners, nonnegative timestamps, counts, mean wait, finite metrics, actual dining count, adequate/completed count, independent per-cell heat and traffic, and terminal served+unserved. Different speed batches and repeat seed return equal complete Result objects.

Reproduced and fixed 13 defects (tests went red before fixes): zero-pop NaN; invalid engine input; mutable service snapshot; reserved students counted as seated; active counter missing from overflow count; intersecting/door lanes; fractional tick overcount; single table affordability; overflow capacity >35; unfair per-counter service comparison; >600 objects allowed in editor but not schema; seat wait extra tick; queue overlay active slot omitted. Existing tests not weakened; browser test selectors updated for current View UI.

## Monday Rush optimization (seed 42, 18 layouts / 38 simulations)

| Metric | Baseline | Recommended |
|---|---:|---:|
| Served | 138/300 (46%) | 300/300 (100%) |
| Adequate eating opportunity | 68 (22.7%) | 148 (49.3%) |
| Mean measured queue wait | 814.453 s (13:34) | 414.945 s (6:54) |
| p90 wait | 1407 s (23:27) | 838 s (13:58) |
| Total queue time | 332,944.5 student-s | 124,483.5 student-s |
| Peak counter queue | 251 | 54 |
| Unserved | 162 | 0 |
| Usable seats | 140 | 148 |
| Spending | $0 | $1,900 ($1,600 remaining) |

Recommendation: add one serving counter and two tables, stagger arrivals (5 min), fastest estimated service. Held-out seed 44 independently reproduced.

| Seed | Adequate before → after | Served before → after | Mean wait before → after (s) |
|---|---:|---:|---:|
| 42 | 68 → 148 | 138 → 300 | 814.453 → 414.945 |
| 43 | 68 → 148 | 141 → 300 | 823.271 → 407.168 |
| 44 holdout | 68 → 148 | 139 → 300 | 824.193 → 402.538 |

Optimization is not globally optimal; it improves the documented lexicographic rank and does not imply every individual metric improves. Seat waits, for instance, increase when more students receive meals. Reported times are simulated, not predictions calibrated to a school.

## Verification and limits

- npm test: 53/53 (22 pre-existing, 31 audit tests); npm run build: TypeScript + Vite passed.
- Local in-app browser: actual purchase/overlap/move/rotate/delete/undo/redo, save/reload/load, temporary-save cleanup, no-budget and blank-layout guards, all four speed toggles, pause/resume/restart, all views, worker Run to end and matching displayed results, optimizer/cancel/apply/re-run, fixed comparison warning and suppressed deltas. No captured console error entries.
- Full Playwright browser suite could not launch: Chromium missing; installed Edge closed with crashpad named-pipe error (0x6D). Browser coverage above was conducted directly, not an assertion that the full script passed. Full real-time 30-minute playback at each speed, file-picker import/export, and school-mode end-to-end not checked; equivalent fixed-step batching and JSON validation tested. The published UI/import population range remains 25–500; 0, 1 and 2,000 are direct engine stress cases, not changed UI limits.
- Soft walkway occupancy intentionally allows shared cells and timed bypass; seating reservations and eating occupancy are exclusive. No real-world traffic, food service, or school-data calibration performed. No deployment.
