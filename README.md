[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/sriwedari577/best-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/sriwedari577/best-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# Core Drift

An original wave-arena arcade game: pilot a salvage skiff through a neon
asteroid field, blast Drifters, Spinners and Hunters, collect glowing cores,
and chain near misses into combos. Dash through danger — dash kills pay
double. No libraries, no network, no audio files: every sprite is drawn
from canvas shapes and every sound is synthesised with WebAudio.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). No build step.

- **WASD / arrow keys** — fly the skiff
- **Mouse** — aim
- **Click / Space** — fire
- **Shift** — dash (briefly invulnerable; dashing through an enemy destroys it for double score)
- **P** — pause
- **R** — instant restart
- **M** — mute

## Scoring

- Drifter 50 · Spinner 100 · Hunter 150 (dash kills pay double)
- Glowing core 100, multiplied by your combo
- Near miss +25 and +1 combo; cores also build the combo
- Wave clear bonus: 250 × wave number
- 3 credits. Lose one per hit (a Shield power-up absorbs one hit instead).
- Power-ups: Shield, Rapid Fire, Core Magnet.

Waves escalate with a readable pattern each time: drift fields, spinner
rings, hunter pairs, crossfire, spinner storms, hunter packs, asteroid
surges and the swarm.

## Layout

- `game/index.html` — the page and canvas
- `game/src/config.js` — tuning, colours, seeded random
- `game/src/main.js` — loop, scoring, collisions, restart
- `game/src/input.js` — keyboard and mouse
- `game/src/player.js` — the skiff: movement, aim, fire, dash
- `game/src/enemies.js` — Drifters, Spinners, Hunters
- `game/src/waves.js` — wave patterns and the wave director
- `game/src/particles.js` — particles, cores, power-ups, floating text
- `game/src/render.js` — all drawing, including the HUD and overlays
- `game/src/audio.js` — synthesised WebAudio effects and music pulse
- `game/src/shots.js` — deterministic staged screenshot states

## Screenshots

The four images in `screenshots/` are unedited renders of this code,
captured headlessly at 1280×720 with `?shot=cover|wave|gameover|power`
and a fixed seed, so each renders the same frame on every run.

## Hand-in

`main.ts` at the repository root copies `game/` and `screenshots/` to the
output directory and writes `dossier.json` with the kit's
`vendor/makefun-game.ts`. Outside the grader, run:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
