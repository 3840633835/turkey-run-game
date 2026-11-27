// The farmer: one mind, four moods. He starts behind the turkey and the gap
// between them is the whole game. He patrols the farm, sprints when he spots
// the turkey in the open, searches a hay bale when it vanishes, and corners
// it when the gap closes. He never teleports and never cheats: every mood is
// a speed and a rule the player can read from his walk.
import { FARMER } from './config.js';

export const MOOD_PATROL = 'patrol';
export const MOOD_CHASE = 'chase';
export const MOOD_SEARCH = 'search';
export const MOOD_CORNER = 'corner';

export function createFarmer() {
  const farmer = {
    // Track-x of the farmer; the turkey's x minus this is the gap.
    x: -260,
    speed: 0,
    mood: MOOD_PATROL,
    searchLeft: 0,
    // Where he is searching (a hay bale's track-x).
    searchAt: 0,
    spotted: false,
    walkPhase: 0,
  };

  return {
    state: farmer,
    reset() {
      farmer.x = -260;
      farmer.speed = 0;
      farmer.mood = MOOD_PATROL;
      farmer.searchLeft = 0;
      farmer.spotted = false;
      farmer.walkPhase = 0;
    },
    // dt: step seconds. turkeyX: the turkey's track-x. hidden: is the turkey
    // inside a hay bale right now. stumbled: did the turkey just stumble.
    // Returns 'spotted' the moment he first sees the turkey this chase.
    update(dt, turkeyX, hidden, stumbled, stageSpeed) {
      const gap = turkeyX - farmer.x;
      let target = FARMER.topSpeed * 0.85;
      let becameSpotted = false;

      if (hidden) {
        // He lost the turkey: slow to a search at the bale it vanished into.
        if (farmer.mood !== MOOD_SEARCH) {
          farmer.mood = MOOD_SEARCH;
          farmer.searchLeft = FARMER.searchTime;
          farmer.searchAt = turkeyX;
        }
        farmer.searchLeft -= dt;
        if (farmer.searchLeft <= 0) {
          farmer.mood = MOOD_PATROL;
        }
        target = FARMER.searchSpeed;
      } else if (gap < 320) {
        // Close enough to smell the stuffing: corner it.
        farmer.mood = MOOD_CORNER;
        target = FARMER.topSpeed + FARMER.sprintBonus;
      } else if (gap < FARMER.sightRange) {
        // Spotted in the open: keep pace, never gain on a clean run.
        if (farmer.mood !== MOOD_CHASE) becameSpotted = true;
        farmer.mood = MOOD_CHASE;
        target = FARMER.topSpeed;
      } else {
        farmer.mood = MOOD_PATROL;
        target = FARMER.topSpeed * 0.85;
      }

      // A stumble is a gift: he surges while the turkey is slow.
      if (stumbled) target += 90;
      target *= stageSpeed;

      // Ease toward the target speed; he never stops dead or leaps.
      const accel = FARMER.accel * dt;
      if (farmer.speed < target) farmer.speed = Math.min(target, farmer.speed + accel);
      else farmer.speed = Math.max(target, farmer.speed - accel);
      farmer.x += farmer.speed * dt;
      farmer.walkPhase += farmer.speed * dt * 0.05;
      farmer.spotted = farmer.mood === MOOD_CHASE || farmer.mood === MOOD_CORNER;
      return becameSpotted ? 'spotted' : null;
    },
    // Has he caught the turkey?
    caught(turkeyX) {
      return turkeyX - farmer.x <= FARMER.catchGap;
    },
    gap(turkeyX) {
      return turkeyX - farmer.x;
    },
  };
}
