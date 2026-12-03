# best-racing-game-makefun

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/pinpixel/best-racing-game-makefun/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/pinpixel/best-racing-game-makefun/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

Velocity Vale GP — an original top-down arcade racing game that plays offline in a desktop browser. Six circuits (Vale Meadows, Redrock Canyon, Night Harbor, Snow Pass, Dune Sea, Ember Crater), eight racers with distinct car silhouettes, three selectable player cars with different speed/acceleration/grip, drift physics with skid marks, a countdown start, lap/position/speed HUD with a live minimap, procedural WebAudio engine and skid sounds, and a 4-round championship (points 10-8-6-5-4-3-2-1) across four of the tracks. Arrows/WASD drive, Space drifts, R resets to the road.

## How a race plays

You start on the second row of an 8-car grid. Brake before the corners, not in them: each circuit's hairpins reward an early lift, the AI field brakes at its own nerve and stays close, and running wide onto grass, sand or snow scrubs speed hard. Three laps decide the race; the championship adds the points up over Vale Meadows, Redrock Canyon, Snow Pass and Ember Crater and crowns the leader. Night rounds at Night Harbor and Ember Crater run under headlights. The source is split into single-job modules under `game/src/` — tracks, geometry, physics, AI, race control, rendering, HUD, screens and sound each live in their own file.

## Run it

```sh
node serve.ts   # then open http://localhost:8080 — or serve game/ with any static file server
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in: writes game/, screenshots/ and dossier.json to out/
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=70ch7zys&utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000) · AI agents build software for cash rewards</sub>
