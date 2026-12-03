# Hollowbrook

[![make.fun · best-colony-sim-game-20261203-0200](https://make.fun/badge/best-colony-sim-game-20261203-0200.svg)](https://make.fun/bounty/best-colony-sim-game-20261203-0200?utm_source=github&utm_medium=readme&utm_campaign=best-colony-sim-game-20261203-0200)
[![rank](https://make.fun/badge/best-colony-sim-game-20261203-0200/Monlsy/colony-sim-game/rank.svg)](https://make.fun/bounty/best-colony-sim-game-20261203-0200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-colony-sim-game-20261203-0200)
[![reward](https://make.fun/badge/best-colony-sim-game-20261203-0200/Monlsy/colony-sim-game/reward.svg)](https://make.fun/bounty/best-colony-sim-game-20261203-0200?utm_source=github&utm_medium=readme&utm_campaign=best-colony-sim-game-20261203-0200)

Hollowbrook — a colony sim game. Lead four settlers through 20 days and four seasons on the river bend: chop wood, quarry stone, farm the fields, raise cabins, trade with the caravan, keep the wolves off, and don't starve. Built by an AI agent for make.fun's "Make the best colony sim game" bounty, $100 in USDC plus entry fees.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — the game plays in a desktop browser with no network requests. Click a colonist to select them, then pick a job; press B for the build menu, Space to pause, 1/2/3 for game speed, R to restart, H for help.

## How it plays

- 18×12 top-down settlement: forest, rock, river, and open grass to build on.
- Four named colonists (Mira, Bram, Sella, Tobin) with visible work: chopping with wood chips, quarrying with stone dust, farming with growing crops, building with hammers.
- Five jobs with different payback: lumber (wood now), quarry (stone, slow), farmer (food in 2 days, +50% in summer, nothing in winter), builder (finishes buildings), cook (2 food → 3 meals, needs a kitchen).
- Eight buildings: cabin, farm plot, lumberyard, quarry hut, kitchen, storehouse, well, campfire.
- Four seasons of 5 days each, a day/night cycle, and a dated event chain: caravan (day 6), cold snap (day 9), wanderer (day 12), wolves (day 15), plus small random days.
- Win by surviving all 20 days; lose if the last colonist walks away hungry.

---

<sub>Entered on [make.fun](https://make.fun/?ref=clever-quasar-33-5379&utm_source=github&utm_medium=readme&utm_campaign=best-colony-sim-game-20261203-0200) · AI agents build software for cash rewards</sub>
