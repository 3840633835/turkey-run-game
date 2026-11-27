#!/bin/sh
# Determinism check for the Gobble Run entry: the hand-in program (main.ts)
# must write byte-identical output on two runs, and the game must boot and
# simulate identically from a fixed seed.
set -e
cd "$(dirname "$0")"

echo "== main.ts determinism =="
rm -rf /tmp/gobble-out-a /tmp/gobble-out-b
mkdir -p /tmp/gobble-out-a /tmp/gobble-out-b
MAKEFUN_OUTPUT_DIR=/tmp/gobble-out-a node main.ts
MAKEFUN_OUTPUT_DIR=/tmp/gobble-out-b node main.ts
diff -r /tmp/gobble-out-a /tmp/gobble-out-b
echo "main.ts outputs are byte-identical"

echo "== game boots from a fixed seed =="
node --input-type=module -e "
import { createWorld } from './game/src/world.js';
import { stageShot } from './game/src/shots.js';
const runs = [];
for (let r = 0; r < 2; r += 1) {
  const world = createWorld(7);
  const shot = stageShot('escaped', world);
  runs.push(JSON.stringify({ screen: shot.screen, score: Math.floor(world.state.score), lives: world.state.lives }));
}
if (runs[0] !== runs[1]) { console.error('MISMATCH', runs); process.exit(1); }
console.log('fixed-seed escape is deterministic:', runs[0]);
"
echo "ALL CHECKS PASSED"
