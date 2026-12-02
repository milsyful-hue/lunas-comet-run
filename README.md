# ☄️ Luna's Comet Run — Score, Lives, Wave Counter, Game Over with Final Score

[![Competition](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/milsyful-hue/lunas-comet-run/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/milsyful-hue/lunas-comet-run/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original 2D arcade game for the make.fun bounty **"Make the best arcade game"**. It runs offline in a desktop browser from static files — no network requests, no build step.

## The story

Luna is the night sky's star courier. A meteor storm has scattered the star shards she must deliver, and the void meteors are trying to knock her out of the sky. Ride her comet across the night, gather the shards wave after wave, chain them into combos, and don't let the storm catch you.

## The eight named systems

1. **Score** — top left, always live. Shards pay 10 points times the combo multiplier; clearing a wave pays a 100 × wave bonus.
2. **Lives** — top right corner, three comet hearts. A meteor costs one life (and breaks the chain); the shield star absorbs one hit instead.
3. **Wave Counter** — top centre. Each wave sets a shard quota (8, then 10, 12…); clearing it opens the next wave, faster and denser.
4. **Shard Combo** — pickups chained within 2.5 seconds raise the multiplier from ×1 to ×5. The chain shows under the score, and Luna's trail grows longer the hotter it gets.
5. **Comet Trail** — Luna leaves a fading trail of sparks behind her. It is her path through the sky — and it stretches as her combo heats up.
6. **Meteor Storm** — void meteors drift down with spin and sideways drift. Every wave they fall faster and spawn more often.
7. **Shield Star** — a rare golden star ringed in cyan, about once every 22 seconds. Catch it and a shield ring guards Luna from the next hit.
8. **Wave Clear** — clearing a wave's quota flashes a WAVE CLEAR banner, pays the bonus, and opens the next wave.

## Controls

| Key | Action |
| --- | --- |
| WASD / arrow keys | Steer Luna |
| Mouse | Luna follows the pointer when no key is held |
| Space / Enter / click | Start, or fly again after game over |
| P / Esc | Pause |

## How to play

`node serve.ts` serves `game/` on http://localhost:8080 — open it in desktop Chrome and fly. Every screenshot under `screenshots/` is a real render of this game's own code, staged with `?shot=title|play|wave|over&seed=N` (see `shots.json`): the cover shows score, lives and wave number live at once; the last shows the game-over panel with the final score.

## Files

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library.
- `game/` — the playable game as static files (`index.html` + ES modules under `src/`).
- `screenshots/` — 4 real renders of the game's own code.
- `vendor/makefun-game.ts` — the kit's library, copied unchanged.
- `serve.ts` — a tiny static server for local play-testing.
- `shots.json` — the four staged screenshot scenes and their seeds.
