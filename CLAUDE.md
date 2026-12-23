# Cool Dudez Arcade: rules

This is the one rules file for this repo. `README.md` says what the arcade is, how to run it and how it is hosted; read it first. `backlog.md` covers the Studio game maker.

- **This repo is public.** No keys, no private links, and nothing about a child beyond what the site itself shows.
- Treat a merge to `main` as a possible deploy.
- Games stay sandboxed on the `games.` address. Never let a game reach the arcade's cookies or storage, and never let anything but the arcade page submit scores.
- Keep `numReplicas` at 1. The games list and the rate limits live in memory.
- A game's file name is its identity. Renaming it resets its leaderboard.
- Run `npm run typecheck` and `npm run build` before every push.
