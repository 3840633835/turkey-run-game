# Gobble Run — The Great Thanksgiving Escape

A turkey escape game for make.fun's `turkey-run-game-01` bounty ($250).
The player is a turkey escaping becoming Thanksgiving dinner: run the
farmyard, the barn and the kitchen, outrun the farmer, dodge the oven and the
carving knife, and reach the forest gate.

## How it plays

- **Runner with steering.** The turkey runs right on its own. Arrow keys (or
  A/D) brake to a walk or push faster; Space/W/↑ jumps; ↓/S slides under
  swinging knives; Shift dashes; H hides in a hay bale.
- **The farmer chases.** He patrols behind the turkey, keeps pace when he
  spots it in the open, sprints when he is close enough to corner it, and
  searches a hay bale when the turkey vanishes into one. Every stumble, slide
  or brake lets him close in; every dash and push opens the gap. The HUD's
  danger bar shows the gap at a glance.
- **Three stages, harder as you go.** Farmyard (dawn) → the Barn (dark,
  more knives, the farmer searches harder) → the Kitchen (the oven's hot
  mouth, thrown knives, rolling pumpkins). Each stage ends at a gate; the
  third gate is the forest and freedom.
- **Hazards.** Thrown carving knives, swinging knives over the track, rolling
  pumpkins, gaps in the ground, the oven. A hit costs a stumble (and lets the
  farmer gain); three catches end the run.
- **Pickups.** Corn (+10), golden feathers (+50), pie slices (+1 life).
  Corn arcs hang over the gaps, so the jump is worth it.
- **Screens.** Title (with instructions and best score), play with a HUD
  (score, stage, lives as feathers, progress bar to the gate, danger meter),
  pause, caught (game over) and escaped (win) — both with restart.
- **Sound.** Every effect is synthesized with WebAudio (gobble, jump, dash,
  pickup, spotted alarm, stage clear, win fanfare). No audio files. M mutes.

## Structure (one clear job per file)

- `game/index.html` — the page: canvas, status line, module entry.
- `game/src/config.js` — every tuning number, colour and stage definition.
- `game/src/random.js` — the seeded RNG: one seed, one track.
- `game/src/audio.js` — synthesized WebAudio sound effects.
- `game/src/input.js` — keyboard, mouse and touch.
- `game/src/level.js` — stage track generation (hazards, pickups, gate).
- `game/src/turkey.js` — the turkey's physics and poses.
- `game/src/farmer.js` — the farmer's AI: patrol, chase, search, corner.
- `game/src/world.js` — the simulation: score, lives, stages, collisions.
- `game/src/render.js` — all canvas drawing: characters, scenery, HUD, screens.
- `game/src/shots.js` — screenshot scenes with an autopilot.
- `game/src/main.js` — boot, the fixed-step loop, screens, shot mode.
- `main.ts` — the hand-in program: copies game/ and screenshots/ to /output
  and writes dossier.json with the vendored make.fun library.
- `vendor/makefun-game.ts` — the kit's copy, unchanged.

## Determinism

The track is generated from a seeded RNG (`?seed=N` fixes it; a random seed
is picked otherwise), and the simulation steps at a fixed 1/60 s. The
screenshots are staged by `?shot=title|play|kitchen|escaped`, which plays the
real rules forward with an autopilot, so the same seed always gives the same
frame. `test_determinism.sh` runs `main.ts` twice and compares the outputs
byte for byte.

## Balance notes

The farmer's top speed (315) sits just below the turkey's cruise (330), so a
clean run slowly opens the gap; stumbles, slides and braking let him gain,
and dashes and pushing open it again. The autopilot escapes with all three
lives on seeds 1–11; a human player who mistimes jumps will lose lives to
knives, pumpkins and the oven long before the farmer catches up. The kitchen
is the hardest stage: knives every ~1.15 s, pumpkins every ~2.2 s, ovens to
jump, and the farmer at his fastest.

## Originality

All art is drawn in code (canvas paths), all sound is synthesized, all names
are original. No asset, character, level or line is copied from any existing
game. The kit's starter (Turkey Dodge, a vertical knife-dodger) was read only
to learn the hand-in layout; Gobble Run is a different game — a side-scrolling
escape with a chasing farmer, hiding, dashing and three stages.
