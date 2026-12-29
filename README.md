# 45-Day Interview Prep

A personal, hour-by-hour learning tracker for a **Staff Engineer** role (.NET, Azure, system design, AI). Runs in the browser on a MacBook or iPad, with optional private sync.

- **45 days:** Wed 30 Dec 2026 → Fri 12 Feb 2027, 381.5 study hours
- **8 → 10 hours a day** in four blocks: 8–11, 11:30–1:30, 2:30–5:30, 6:30–8:30. Every hour is 50 min focus + 10 min break
- **Tick a task → 5 questions → 4 right to pass.** Fail, and it unticks and adds 45 min of re-study the same day
- **Spaced repetition** of topics from 1, 3, 7, 14 and 30 days ago, plus weak ones
- **Sunday surprise test** with detailed feedback; three mock-interview days and a 40-question final
- **You choose every topic.** The plan fixes only the time and subject of each study block, and offers a suggestion you can accept or ignore
- **XP, levels, streaks, badges**, and a recovery block after a missed day
- **Habits, mood and a daily reflection**

## Run it

```bash
npm install
npm run dev
```

`npm run check` validates the plan, `npm test` tests the sync merge, `npm run roadmap` regenerates [docs/ROADMAP.md](docs/ROADMAP.md).

## Where things are

| What | Where |
|---|---|
| Plan, start date, hours | [src/data/plan.ts](src/data/plan.ts) |
| Daily timetable | [src/data/routine.ts](src/data/routine.ts) |
| 755 questions in 93 modules | `src/data/q-*.ts` |
| Quiz, XP and level rules | [src/lib/game.ts](src/lib/game.ts) |
| Turn on sync | [docs/SYNC-SETUP.md](docs/SYNC-SETUP.md) |
| Suggested topics, day by day | [docs/ROADMAP.md](docs/ROADMAP.md) |
| AI projects | [docs/AI-PROJECTS.md](docs/AI-PROJECTS.md) |

Progress, journal and mood are never stored in this repository: they live in the browser and, with sync on, in a private database row only the signed-in owner can read.
