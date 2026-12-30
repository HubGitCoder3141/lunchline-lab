# LunchLine Lab — Dawson High School

Dawson lunch lines reduce students' time for eating, tutoring and activities. LunchLine Lab helps students experiment with shorter lines by changing the floor plan, arrival timing, service speed and counter selection, then comparing simulated outcomes against the original Dawson setup.

## Start here
The only default setup models four serving lines and a shared 60-minute Eagle Hour (student observations). The 400 meal buyers, 20-second mean serving time and five-minute early arrival rush are estimates, not measured Dawson statistics. The inherited illustrative 30×22 map has 35 tables with four usable seats each (140 estimated seats). The 15-minute eating target and 25% service variation are model assumptions. No A/B-specific arrivals or outdoor seating are modeled.

Move or add objects, run the simulation or run directly to the end, inspect queues and the occupancy heatmap, then compare. Reset Dawson restores the original setup. Results are simulated, not forecasts; no student records are collected.

## Technical implementation
The TypeScript simulation advances individual agents every 0.5 simulated seconds, with seeded arrival and service variation, A* navigation, FIFO service queues, congestion and exclusive seating reservations. The default counter rule weighs walking time and estimated workload. Every experiment compares against the unmodified Dawson setup on five matched seeds (42–46). A shorter wait is called consistent only if every paired trial reduces waiting, the mean reduction exceeds the baseline's across-seed standard deviation, and neither service coverage nor adequate eating opportunity declines on any seed. This is a conservative heuristic, not statistical significance.

Seed 42: 400 served, 17m 31s average queue wait, 400 with adequate eating opportunity; four lines served 101/100/100/99. 258 waited for a seat; all served students eventually reached a seat. This is not calibrated to a student's observed wait.

## Run
npm ci; npm run dev; npm test; npm run build.

## AI disclosure
ChatGPT assisted with architecture, coding, debugging, testing, and drafting documentation. The simulation uses deterministic algorithms, not a runtime AI service. No paid API or backend is required.

Copy setup code or use the code in the results' Share this idea proposal. The code contains only numeric layout and editable settings. Paste it into Load setup code to validate the layout and recalculate every result. Invalid codes leave the current setup unchanged.
