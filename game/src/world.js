// The world: one stage at a time, the turkey, the farmer and everything on
// the track, stepped in fixed 1/60 s slices. It owns the score, the lives,
// the stage and the rules of what hits what; it knows nothing about the
// screen. The renderer draws whatever state it holds.
import { FIELD, KNIFE, LIVES, PUMPKIN, STAGES, STEP, TURKEY, DISTANCE_POINTS_PER_PX } from './config.js';
import { createRandom } from './random.js';
import { createLevel, KIND_CORN, KIND_FEATHER, KIND_PIE, KIND_KNIFE_THROWN, KIND_KNIFE_SWING, KIND_PUMPKIN, KIND_GAP, KIND_HAY, KIND_OVEN, KIND_GATE } from './level.js';
import { createTurkey } from './turkey.js';
import { createFarmer } from './farmer.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_STAGE = 4;
export const EVENT_ESCAPED = 8;
export const EVENT_PICKUP = 16;
export const EVENT_FEATHER = 32;
export const EVENT_SPOTTED = 64;

export function createWorld(seed) {
  const random = typeof seed === 'object' && typeof seed.next === 'function' ? seed : createRandom(seed);
  const turkey = createTurkey();
  const farmer = createFarmer();
  const state = {
    stageIndex: 0,
    stage: STAGES[0],
    level: createLevel(STAGES[0], random),
    score: 0,
    lives: LIVES,
    distance: 0,
    bestDistance: 0,
    time: 0,
    over: false,
    escaped: false,
    lastEvent: '',
    // When the farmer last spotted the turkey (for the SPOTTED! flash).
    spottedAt: -10,
    // How far the turkey has run in this stage, for the HUD progress bar.
    stageProgress: 0,
  };

  function loadStage(index) {
    state.stageIndex = index;
    state.stage = STAGES[index];
    state.level = createLevel(state.stage, random);
    state.level.generateUntil(LOOKAHEAD0);
    turkey.reset();
    farmer.reset();
    state.stageProgress = 0;
  }

  // The level needs its first stretch generated before the first step.
  const LOOKAHEAD0 = 2000;

  function reset() {
    state.score = 0;
    state.lives = LIVES;
    state.distance = 0;
    state.bestDistance = 0;
    state.time = 0;
    state.over = false;
    state.escaped = false;
    state.lastEvent = '';
    state.spottedAt = -10;
    loadStage(0);
  }

  function overlap(a, b) {
    return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
  }

  // dt: step. steer: -1/0/1. actions: one-shot input bits. demo: on the title
  // screen the world idles (turkey runs in place, farmer strolls behind).
  function step(dt, steer, actions, bits, demo) {
    if (state.over || state.escaped) return 0;
    let events = 0;
    state.time += dt;
    const t = turkey.state;

    if (demo) {
      // Title-screen idle: the turkey jogs on the spot and the farmer keeps
      // his distance, so the backdrop is alive behind the menu.
      t.runPhase += dt * 14;
      farmer.state.walkPhase += dt * 8;
      return 0;
    }

    const ev = turkey.update(dt, steer, actions, bits.jump, bits.slide, bits.dash, bits.hide);
    if (ev === 'jumped' || ev === 'dashed') state.lastEvent = ev;

    // Hiding needs a hay bale beside the turkey: entering one hides it, and
    // stepping out of its shadow unhides it.
    if (t.hidden) {
      const bale = state.level.items.find(
        (item) => item.kind === KIND_HAY && item.active && Math.abs(item.x - t.x) < 90,
      );
      if (bale) {
        t.hideAt = bale.x;
        bale.occupied = true;
      } else {
        t.hidden = false;
        t.hideAt = 0;
      }
    } else {
      state.level.items.forEach((item) => {
        if (item.kind === KIND_HAY) item.occupied = false;
      });
    }

    const stumbled = t.stumbleLeft > 0;
    const spotted = farmer.update(dt, t.x, t.hidden, stumbled, state.stage.speed);
    if (spotted === 'spotted') {
      events |= EVENT_SPOTTED;
      state.spottedAt = state.time;
      state.lastEvent = 'spotted';
    }

    // The farmer catches the turkey when the gap closes.
    if (farmer.caught(t.x)) {
      state.lives -= 1;
      state.lastEvent = 'caught';
      if (state.lives <= 0) {
        state.over = true;
        return events | EVENT_OVER;
      }
      // A caught-but-alive turkey scrambles free: the farmer is shoved back
      // and the turkey gets a flash of invulnerability.
      farmer.state.x = t.x - 420;
      farmer.state.speed = 0;
      turkey.stumble();
      events |= EVENT_HIT;
    }

    // Score for distance: every metre away from the farm counts.
    const gained = Math.max(0, t.x - state.distance);
    state.distance = t.x;
    state.bestDistance = Math.max(state.bestDistance, t.x);
    state.score += gained * DISTANCE_POINTS_PER_PX;
    state.stageProgress = Math.min(1, t.x / state.stage.length);

    // Keep the track generated ahead and prune what is behind.
    state.level.generateUntil(t.x + state.level.lookahead);
    state.level.prune(t.x);

    const box = turkey.box();
    for (const item of state.level.items) {
      if (!item.active && item.kind !== KIND_KNIFE_THROWN) continue;
      if (item.kind === KIND_CORN || item.kind === KIND_FEATHER || item.kind === KIND_PIE) {
        if (item.taken) continue;
        const pick = { x: item.x - 13, y: item.y - 13, width: 26, height: 26 };
        if (overlap(box, pick)) {
          item.taken = true;
          if (item.kind === KIND_CORN) {
            state.score += 10;
            events |= EVENT_PICKUP;
          } else if (item.kind === KIND_FEATHER) {
            state.score += 50;
            events |= EVENT_FEATHER;
          } else {
            state.lives = Math.min(LIVES, state.lives + 1);
            events |= EVENT_FEATHER;
          }
        }
        continue;
      }
      if (item.kind === KIND_KNIFE_THROWN) {
        // Thrown knives arm once they are on screen, then fly left.
        if (!item.active && item.x - t.x < FIELD.width) item.active = true;
        if (!item.active) continue;
        item.x -= KNIFE.throwSpeed * state.stage.speed * dt;
        const blade = { x: item.x, y: item.y, width: KNIFE.width, height: KNIFE.height };
        if (!t.hidden && overlap(box, blade) && turkey.stumble()) events |= EVENT_HIT;
        continue;
      }
      if (item.kind === KIND_KNIFE_SWING) {
        // A swinging knife: its blade sweeps an arc above the track.
        const swing = Math.sin(state.time * 2.4 + item.phase) * 70;
        const blade = { x: item.x + swing - 20, y: item.y + 60, width: 44, height: 18 };
        if (!t.hidden && t.pose !== 'slide' && overlap(box, blade) && turkey.stumble()) events |= EVENT_HIT;
        continue;
      }
      if (item.kind === KIND_PUMPKIN) {
        item.roll += PUMPKIN.rollSpeed * state.stage.speed * dt;
        item.x -= PUMPKIN.rollSpeed * state.stage.speed * dt * 0.55;
        const ball = { x: item.x - PUMPKIN.radius, y: FIELD.groundY - PUMPKIN.radius * 2, width: PUMPKIN.radius * 2, height: PUMPKIN.radius * 2 };
        if (!t.hidden && overlap(box, ball) && turkey.stumble()) events |= EVENT_HIT;
        continue;
      }
      if (item.kind === KIND_GAP) {
        // A gap in the ground: the turkey must be airborne over it.
        if (t.x + TURKEY.width > item.x && t.x < item.x + item.width && t.grounded) {
          // Fell in: a stumble and a scramble back onto the track.
          if (turkey.stumble()) events |= EVENT_HIT;
          t.x = item.x + item.width + 4;
        }
        continue;
      }
      if (item.kind === KIND_OVEN) {
        // The oven's hot mouth: jump it, never run through it.
        const mouth = { x: item.x, y: FIELD.groundY - 90, width: item.width, height: 90 };
        if (!t.hidden && t.y < 60 && overlap(box, mouth) && turkey.stumble()) events |= EVENT_HIT;
        continue;
      }
      if (item.kind === KIND_GATE) {
        if (t.x >= item.x) {
          if (state.stageIndex + 1 >= STAGES.length) {
            state.escaped = true;
            return events | EVENT_ESCAPED;
          }
          state.score += 100;
          loadStage(state.stageIndex + 1);
          return events | EVENT_STAGE;
        }
      }
    }
    return events;
  }

  reset();

  return {
    state,
    turkey,
    farmer,
    reset,
    step,
    stageCount: STAGES.length,
  };
}

// Re-exported for shots.js: the step signature the autopilot uses.
export { STEP };
