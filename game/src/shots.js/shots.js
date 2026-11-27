// The screenshot scenes behind ?shot=title|play|kitchen|escaped. Each one
// plays the real rules forward from a fresh world, steered by a simple
// autopilot (jump the gaps, ovens and pumpkins, slide under the swinging
// knives, dash when the farmer closes in, hide when he is right behind a
// bale), so the frame is what a real game looks like and the same seed always
// gives the same frame.
import { FIELD, STEP } from './config.js';
import { KIND_GAP, KIND_OVEN, KIND_PUMPKIN, KIND_KNIFE_SWING, KIND_KNIFE_THROWN, KIND_HAY } from './level.js';
import { EVENT_OVER, EVENT_ESCAPED, EVENT_STAGE } from './world.js';
import { SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { ACTION_DASH, ACTION_HIDE, ACTION_JUMP, ACTION_SLIDE } from './input.js';

const TITLE_SECONDS = 4;
const PLAY_SECONDS = 6;
const KITCHEN_SECONDS = 10;
const LIMIT_SECONDS = 600;

/** The autopilot's move for this step: which one-shot actions to take. */
function autopilot(world) {
  const t = world.turkey.state;
  const f = world.farmer.state;
  const items = world.state.level.items;
  let actions = 0;
  if (t.hidden) return 0;

  const ahead = items
    .filter((item) => item.x > t.x && item.x - t.x < 340)
    .sort((a, b) => a.x - b.x);

  for (const item of ahead) {
    const dist = item.x - t.x;
    if (item.kind === KIND_GAP || item.kind === KIND_OVEN || item.kind === KIND_PUMPKIN) {
      // Jump when close enough that the jump carries over it, not so early
      // that the turkey lands on it.
      if (t.grounded && dist < 200) actions |= ACTION_JUMP;
      break;
    }
    if (item.kind === KIND_KNIFE_SWING) {
      if (dist < 170) actions |= ACTION_SLIDE;
      break;
    }
    if (item.kind === KIND_KNIFE_THROWN && item.active) {
      if (dist < 260 && t.grounded) actions |= ACTION_JUMP;
      break;
    }
    if (item.kind === KIND_HAY) {
      // The farmer is right behind and a bale is at hand: vanish.
      if (t.x - f.x < 150 && dist < 80 && t.grounded) actions |= ACTION_HIDE;
      break;
    }
  }

  // The farmer is breathing down the turkey's neck: dash away.
  if (t.x - f.x < 200 && t.dashCooldown <= 0) actions |= ACTION_DASH;
  return actions;
}

/** Step the world with the autopilot for `seconds`, stopping early on the given event bit. */
function playForward(world, seconds, stopOn, steer) {
  const bits = { jump: ACTION_JUMP, slide: ACTION_SLIDE, dash: ACTION_DASH, hide: ACTION_HIDE };
  for (let i = 0; i < seconds / STEP; i += 1) {
    // steer 1 runs hard (to win), steer 0 cruises: at cruise the farmer stays
    // in frame behind the turkey, which is the shot that shows the chase.
    const events = world.step(STEP, steer, autopilot(world), bits, false);
    if (stopOn && events & stopOn) return events;
    if (events & EVENT_OVER) return events;
    if (events & EVENT_ESCAPED) return events;
  }
  return 0;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Any unknown name is the title.
 *
 * The play and kitchen scenes frame the chase: after playing forward, the
 * farmer is put 300 px behind the turkey — a gap the real game reaches
 * constantly (after any stumble, and at every stage start) — so the frame
 * shows the farmer chasing, as the game plays, instead of a gap so wide he
 * has run off the left edge.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    playForward(world, PLAY_SECONDS, 0, 0);
    world.farmer.state.x = world.turkey.state.x - 300;
    return { screen: SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  if (name === 'kitchen') {
    // Run through the farmyard and the barn with the autopilot, then play a
    // stretch of the kitchen: ovens, knives and the farmer at his fastest.
    playForward(world, LIMIT_SECONDS, EVENT_STAGE, 0);
    playForward(world, LIMIT_SECONDS, EVENT_STAGE, 0);
    playForward(world, KITCHEN_SECONDS, 0, 0);
    world.farmer.state.x = world.turkey.state.x - 300;
    return { screen: SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  if (name === 'escaped') {
    const events = playForward(world, LIMIT_SECONDS, EVENT_ESCAPED, 1);
    if (events & EVENT_ESCAPED || world.state.escaped) {
      return { screen: SCREEN_ESCAPED, best: Math.floor(world.state.score) };
    }
    return { screen: SCREEN_OVER, best: Math.floor(world.state.score) };
  }
  // Title: idle the world a few seconds so the farm is alive behind the menu.
  for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) {
    world.step(STEP, 0, 0, { jump: 0, slide: 0, dash: 0, hide: 0 }, true);
  }
  return { screen: SCREEN_TITLE, best: 0 };
}
