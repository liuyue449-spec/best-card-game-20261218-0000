# best-card-game-20261218-0000

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/liuyue449-spec/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/liuyue449-spec/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Emberfall Duel** — a lantern-lit card duel against the Ash Warden. Five elements (Ember, Tide, Thorn, Star, Void) told apart by colour and shape, three battle lanes, an ember curve that grows every round, Harmony bonuses for same-element neighbours, six keywords (Swift, Guard, Echo, Bloom, Spark, Drain), spells that remove, freeze, heal and sweep — and an opponent that telegraphs its biggest play as an intent banner, so every hand is a decision: brace, freeze, or race. Original cards, art (inline SVG) and synthesized sound; no libraries, no network, no build step.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Mouse or keys: 1–8 pick a card, Q/W/E choose a lane, Enter ends the turn, H help, M mute, R new duel.

The entry point `main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's `buildDossier` library (`vendor/makefun-game.ts`, unchanged).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
