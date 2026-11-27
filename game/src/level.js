// One stage's track: everything the turkey runs through, generated from a
// seeded random so the same seed always builds the same stage. The track is
// a list of things placed along the run, in track-x (the turkey starts at 0
// and the gate sits at the stage length). The world scrolls it past the
// turkey; nothing here knows about the screen.
import { FIELD } from './config.js';

export const KIND_CORN = 'corn';
export const KIND_FEATHER = 'feather';
export const KIND_PIE = 'pie';
export const KIND_KNIFE_THROWN = 'knife';
export const KIND_KNIFE_SWING = 'swing';
export const KIND_PUMPKIN = 'pumpkin';
export const KIND_GAP = 'gap';
export const KIND_HAY = 'hay';
export const KIND_OVEN = 'oven';
export const KIND_GATE = 'gate';

// How far ahead of the turkey the track is generated, and how far behind it
// things are forgotten.
const LOOKAHEAD = 1800;
const BEHIND = 400;

export function createLevel(stage, random) {
  // Next placement position for each kind, staggered so hazards and pickups
  // never pile onto the same metre of track.
  const next = {
    knife: 900 + random.range(0, 400),
    pumpkin: 1400 + random.range(0, 500),
    corn: 500 + random.range(0, 300),
    gap: 1100 + random.range(0, 500),
    hay: 700 + random.range(0, 400),
    oven: 1600 + random.range(0, 600),
    feather: 2600 + random.range(0, 1200),
  };
  const items = [];
  let generatedTo = 0;

  function placeCorn(x, y) {
    items.push({ kind: KIND_CORN, x, y, taken: false });
  }

  function placeCornArc(x) {
    // A little arc of corn over a gap or a hazard: worth the jump.
    const base = FIELD.groundY - 120;
    for (let i = 0; i < 3; i += 1) {
      placeCorn(x + i * 44, base - Math.sin((i / 2) * Math.PI) * 70);
    }
  }

  function generateUntil(x) {
    while (generatedTo < x) {
      generatedTo += 120;
      const at = generatedTo;
      if (at > stage.length - 500) break;
      if (at >= next.knife) {
        next.knife = at + stage.knifeEvery * 1000 * random.range(0.8, 1.25);
        if (random.chance(0.45)) {
          // A knife thrown across the track at chest height.
          items.push({ kind: KIND_KNIFE_THROWN, x: at, y: FIELD.groundY - 90, active: false });
        } else {
          // A knife swinging above the track: duck or slide under it.
          items.push({ kind: KIND_KNIFE_SWING, x: at, y: FIELD.groundY - 190, phase: random.range(0, Math.PI * 2), active: true });
        }
      }
      if (at >= next.pumpkin) {
        next.pumpkin = at + stage.pumpkinEvery * 1000 * random.range(0.8, 1.3);
        items.push({ kind: KIND_PUMPKIN, x: at, y: FIELD.groundY, roll: 0, active: true });
      }
      if (at >= next.corn) {
        next.corn = at + stage.cornEvery * 1000 * random.range(0.8, 1.2);
        if (random.chance(0.5)) placeCornArc(at);
        else placeCorn(at, FIELD.groundY - 110 - random.range(0, 60));
      }
      if (at >= next.gap) {
        next.gap = at + stage.gapEvery * 1000 * random.range(0.85, 1.2);
        const width = random.range(110, 190);
        items.push({ kind: KIND_GAP, x: at, width, active: true });
        placeCornArc(at + width / 2 - 44);
      }
      if (at >= next.hay) {
        next.hay = at + stage.hayEvery * 1000 * random.range(0.85, 1.25);
        items.push({ kind: KIND_HAY, x: at, occupied: false, active: true });
      }
      if (stage.ovenEvery && at >= next.oven) {
        next.oven = at + stage.ovenEvery * 1000 * random.range(0.85, 1.2);
        items.push({ kind: KIND_OVEN, x: at, width: 150, active: true });
        placeCornArc(at + 30);
      }
      if (at >= next.feather) {
        next.feather = at + 3200 + random.range(0, 1500);
        items.push({ kind: KIND_FEATHER, x: at, y: FIELD.groundY - 190, taken: false });
      }
      if (random.chance(0.06)) {
        items.push({ kind: KIND_PIE, x: at + 60, y: FIELD.groundY - 110, taken: false });
      }
    }
    // The gate always waits at the end of the stage.
    if (!items.some((item) => item.kind === KIND_GATE)) {
      items.push({ kind: KIND_GATE, x: stage.length, active: true });
    }
  }

  return {
    stage,
    items,
    generateUntil,
    // Drop what the turkey has long passed; keep the list short.
    prune(beforeX) {
      for (let i = items.length - 1; i >= 0; i -= 1) {
        const item = items[i];
        if (item.x < beforeX - BEHIND && item.kind !== KIND_GATE) items.splice(i, 1);
      }
    },
    lookahead: LOOKAHEAD,
  };
}
