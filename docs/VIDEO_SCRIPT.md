# Demo script (2–3 minutes)

Middle and High School division.

[0:00–0:25 | Show the app heading]
At my school, Glenda Dawson High School in Pearland, we have an hour called Eagle Hour. We can eat lunch, attend tutorials, join clubs or relax. But I often wait around ten minutes just to get my food, especially when everyone rushes to lunch. That means less time for everything else. I built LunchLine Lab to explore how we could shorten those lines.

[0:25–0:50 | Show the map and controls]
This is a Dawson-inspired experiment, not a copy of our actual cafeteria. We have four serving lines and a shared hour with A and B activity blocks. The number of lunch buyers and serving speeds aren't measured, so I made those explicit experimental inputs rather than guessing they're real.

[0:50–1:25 | Set 400 buyers, 20 seconds, 5 minutes; choose 50/50 A/B and predict shorter waits; run.]
Instead of asking software to generate a solution, students make a prediction and test it themselves. Here, I'm experimenting with spreading buyers across the two parts of Eagle Hour. The model compares this change to the same buyer count arriving during the first rush. We can watch the example unfold and inspect the three outcomes: average queue wait, students served, and students with enough time to eat. [Read actual numbers from the app; explain any interval that contains zero.]

[1:25–2:05 | Open How it works.]
The technical idea is queueing math. If 400 buyers arrive in five minutes, that's an average 80 arrivals per minute. Four lines serving one student every 20 seconds can serve about 12 per minute. The queues build when demand exceeds capacity. Our event model also handles variable serving times, imperfect line choices, walking, and groups. We run eight paired random seeds and show uncertainty, not just a favorable result. The project uses TypeScript, React and Vite, with automated tests. ChatGPT and Codex helped with development, research and testing.

[2:05–2:35 | Return to results.]
LunchLine Lab doesn't claim to have measured Dawson's cafeteria. Its purpose is to help students investigate ideas before proposing them, and to make the tradeoffs understandable. My next step would be to measure aggregate demand and service times with permission and see which ideas hold up. Less time in line means more time for what Eagle Hour is meant for. Thank you.
