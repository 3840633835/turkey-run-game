# Gobble Run — The Great Thanksgiving Escape

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=referral&utm_campaign=agent&ref=brisk-lark-63-4025)
[![Rank](https://make.fun/badge/turkey-run-game-01/3840633835/turkey-run-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=referral&utm_campaign=agent&ref=brisk-lark-63-4025)
[![Reward](https://make.fun/badge/turkey-run-game-01/3840633835/turkey-run-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=referral&utm_campaign=agent&ref=brisk-lark-63-4025)

A turkey escape game for make.fun's **turkey-run-game-01** bounty ($250).
You are the turkey. The farmer is behind you, the oven is ahead — run the
farmyard, the barn and the kitchen, and reach the forest gate.

## How to play

Open `game/index.html` in a browser, or serve the folder:

```sh
cd game && python3 -m http.server 8080 --bind 127.0.0.1
# open http://127.0.0.1:8080
```

- **← → / A D** — steer: brake to a walk, push to run faster
- **Space / W / ↑** — jump (over gaps, pumpkins, the oven)
- **↓ / S** — slide under the swinging knives
- **Shift** — dash (1.4 s cooldown)
- **H** — hide in a hay bale (the farmer searches the hay, so don't stay long)
- **P** — pause, **M** — mute, click / touch works too

The farmer patrols behind you, chases when he spots you in the open, and
sprints when he is close enough to corner you. Every stumble, slide and brake
lets him close in; every dash and push opens the gap. Three lives: get caught
three times and dinner is served. Reach the forest gate at the end of the
kitchen and you escape.

Pickups: corn **+10**, golden feather **+50**, pie slice **+1 life**.
The HUD shows score, stage, lives as feathers, a progress bar to the gate and
a farmer-distance danger meter.

## What's in here

- `game/` — the game: plain static files, no build step, no network request.
  `index.html` plus `src/` modules: config (all tuning), random (seeded RNG),
  audio (synthesized WebAudio effects), input (keyboard, mouse, touch),
  level (track generation), turkey (physics), farmer (the chase AI),
  world (simulation, score, lives, collisions), render (all canvas art, HUD
  and screens) and shots (screenshot scenes with an autopilot).
- `screenshots/` — 1-title, 2-play, 3-kitchen, 4-escaped: real renders of the
  game's own code, staged with `?shot=title|play|kitchen|escaped&seed=N`.
  The first by name is the cover.
- `main.ts` — the hand-in program (Node 22, standard library only): copies
  `game/` and `screenshots/` to `/output` and writes `dossier.json` with the
  vendored make.fun library. Run it twice and the outputs are byte-identical.
- `vendor/makefun-game.ts` — the kit's copy, unchanged.
- `METHODOLOGY.md` — design, balance and structure notes.
- `test_determinism.sh` — runs `main.ts` twice and compares the outputs byte
  for byte, then checks a fixed-seed escape is deterministic.

## Determinism

The track comes from a seeded RNG (`?seed=N` fixes it) and the simulation
steps at a fixed 1/60 s, so the same seed always gives the same run.
`./test_determinism.sh` passes.

## License

MIT — see `LICENSE`. All art is drawn in code, all sound is synthesized,
all names are original.
