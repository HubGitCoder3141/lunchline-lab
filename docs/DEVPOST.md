# Devpost description

## Inspiration
At my school, Glenda Dawson High School in Pearland, Texas, Eagle Hour is a shared hour for lunch, tutorials and clubs. I often spend around ten minutes waiting to get food, particularly during the opening rush. I wanted a way for students to explore how a different lunch setup could recover that time.

## What it does
LunchLine Lab lets students change hypothetical operating conditions, predict an outcome, run reproducible experiments and compare average queue wait, students served and students with enough time to eat. The animated example and experiment history make the effect of changes visible.

## How it was built
I used TypeScript, React and Vite. The model simulates individual buyers with varied arrival times, walking speeds, service times, queue choices and group behavior. Each line serves FIFO; we compare eight paired seeds and show uncertainty rather than claiming small differences are improvements. The CDC recommends 20 minutes of seated lunch time, which defines eating opportunity. School facts are separated from model assumptions with links to sources.

## Challenges and limitations
Actual cafeteria demand, serving times, geometry and seating capacity were unavailable. This is a Dawson-inspired model, not a measured digital replica or a promise that a policy change will work. The scenario is not tuned to my personal wait. The project does not collect student information.

## What I learned and what's next
The project explores how arrival demand and service capacity interact, and how apparent improvements can vary with randomness. Next I would ask permission to record anonymous aggregate observations and validate assumptions with the school before proposing changes.

## Tools, AI and prior work
TypeScript, React, Vite, Vitest, GitHub, Vercel. ChatGPT/Codex assisted research, development, debugging, testing, interface design and documentation. The student reports all work began during the official build window. No runtime AI is required. Review and personalize these statements before submitting.

## Team
[Add all team member names before submitting.]
Division: Middle and High School.
Demo video: [Add public video URL after recording.]
