# Ember Clash — a two-player fighting game

[![Competition](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/m1651/makefun-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/m1651/makefun-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

**Ember Clash** is an original two-player fighting game that runs offline in a desktop browser from static files — no network requests, no libraries, just a small fighting engine written for this game. Ember the Flame-Fox faces Boulder the Stone-Badger on a sunset rooftop: two fighters on one screen, health bars, meter, moves with distinct reach and recovery, and rounds that end with a winner.

## Play

Open `game/index.html` (or serve `game/` with `node serve.ts` and open http://localhost:8080), click **FIGHT** or press Enter. First to 2 rounds takes the match; rounds are 60 seconds, and a timeout goes to the fighter with more health.

- **P1 Ember** — A/D move · W jump · S block · F jab · G roundhouse kick · V sweep · H ember fireball (costs 50 meter) · Shift dash
- **P2 Boulder** — ←/→ move · ↑ jump · ↓ block · , jab · . kick · M sweep · / stone shockwave (costs 50 meter) · Shift dash
- **C** toggles a CPU opponent for Boulder, so one player can play alone · **R** rematch · mouse clicks the FIGHT / REMATCH / CPU buttons

## The fighters

- **Ember**, the Flame-Fox — quick and light: faster walk and jump, longer kick reach, weaker hits. Her game is spacing: stay at roundhouse range and punish whiffs.
- **Boulder**, the Stone-Badger — slow and heavy: harder hits, more health per trade, a shockwave that crawls along the rooftop. His game is walking you down and making every opening count.

## How it works

- `game/src/config.js` — arena, fighters, and the move table: every move's range, damage, startup, active and recovery frames in one place
- `game/src/fighters.js` — one Fighter: its state machine (idle, walk, jump, block, attack, hitstun, down, win) and its hitboxes
- `game/src/match.js` — the match: phases, round timer, hit resolution, block and chip damage, projectiles, hitstop, screen shake, sparks, and the CPU opponent
- `game/src/render.js` — everything drawn: the sunset-rooftop stage, both vector fighters posed by state, HUD, banners and the title screen
- `game/src/input.js` — keyboard (edge-triggered attacks, so a held key never auto-combos) and mouse buttons
- `game/src/audio.js` — every sound synthesized with WebAudio; no audio files ship
- `game/src/shots.js` — deterministic scenes behind `?shot=start|play|end`
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`

## Feel

Hits freeze the action for a few frames, sparks fly, the screen shakes on heavy blows, and a low sweep beats a standing block — so reading your opponent pays. Meter builds when you land hits and when you block; spend 50 on a special and the projectile has to be jumped or blocked.

## License

MIT — see [LICENSE](LICENSE).
