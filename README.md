# Benteng Senja — Duskhold Tactics

[![make.fun competition](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/4carakter/best-turn-based-tactics-game-20261213/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/4carakter/best-turn-based-tactics-game-20261213/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

A turn-based tactics game built for the make.fun bounty
[Best Turn-Based Tactics Game](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600).

Lead four heroes — Sena the Knight, Laras the Archer, Bimo the Mage and Ayu the
Cleric — across three chapters: a river crossing, a pine-forest ambush, and the
assault on Duskhold Gate against Warlord Bram.

## How to play

- Click (or tap) a hero: blue tiles show the movement range, red frames mark
  targets in weapon range. Move, then attack or heal — or Wait.
- Terrain matters: **Forest** +2 DEF, **Hill** +1 range for bows, **Fort**
  +3 DEF and heals 5 HP per turn, **River** is impassable except at bridges.
- Archers strike at range 2–3, mages and hexers at 1–2, the cleric mends allies.
  Defenders counterattack at half strength when you are in their range.
- Enemy AI advances, picks the best trade, and focuses wounded heroes.
- Keyboard: arrows/WASD move the cursor, Enter selects, Tab cycles heroes,
  X waits, E ends the turn, M mutes. WebAudio sound effects included.

## Run it

Static files, no build step, no network: open `game/index.html` in a browser,
or serve it locally:

```sh
node serve.ts        # http://localhost:8080
```

Hand-in (writes `dossier.json` via the vendored make.fun library):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/` — the game (`index.html` + ES modules in `game/src/`: config, world,
  tactics rules, renderer, audio, seeded RNG, screenshot staging)
- `main.ts` — copies `game/` + `screenshots/` to `/output`, writes the dossier
- `vendor/makefun-game.ts` — make.fun kit library, unchanged
- `screenshots/` — real browser renders of the game

MIT licensed.
