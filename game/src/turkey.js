// The turkey: a runner with a body. It moves along the track on its own and
// the player steers its speed, jumps the gaps and hazards, slides under the
// swinging knives, dashes for distance and hides in hay bales. Every state
// here is one the renderer can show: running, jumping, sliding, dashing,
// hiding, stumbling, and the brief flash after a hit.
import { FIELD, TURKEY } from './config.js';

export const POSE_RUN = 'run';
export const POSE_JUMP = 'jump';
export const POSE_SLIDE = 'slide';
export const POSE_DASH = 'dash';
export const POSE_HIDE = 'hide';
export const POSE_STUMBLE = 'stumble';

export function createTurkey() {
  const turkey = {
    // Track-x: distance from the stage start.
    x: 0,
    // Height above the ground (0 = feet on the ground).
    y: 0,
    vy: 0,
    grounded: true,
    pose: POSE_RUN,
    slideLeft: 0,
    dashLeft: 0,
    dashCooldown: 0,
    stumbleLeft: 0,
    invulnerableLeft: 0,
    hidden: false,
    // Which hay bale it is hiding in, by track-x; 0 when not hiding.
    hideAt: 0,
    runPhase: 0,
    facing: 1,
  };

  return {
    state: turkey,
    reset() {
      turkey.x = 0;
      turkey.y = 0;
      turkey.vy = 0;
      turkey.grounded = true;
      turkey.pose = POSE_RUN;
      turkey.slideLeft = 0;
      turkey.dashLeft = 0;
      turkey.dashCooldown = 0;
      turkey.stumbleLeft = 0;
      turkey.invulnerableLeft = 0;
      turkey.hidden = false;
      turkey.hideAt = 0;
      turkey.runPhase = 0;
    },
    // dt: step. steer: -1 brake, 0 cruise, 1 push. actions: one-shot bits
    // from input (jump / slide / dash / hide, as ACTION_* flags).
    // Returns 'jumped' | 'dashed' | 'hid' | 'unhid' | null for sounds.
    update(dt, steer, actions, jumpBit, slideBit, dashBit, hideBit) {
      let event = null;
      turkey.dashCooldown = Math.max(0, turkey.dashCooldown - dt);
      turkey.invulnerableLeft = Math.max(0, turkey.invulnerableLeft - dt);

      if (turkey.stumbleLeft > 0) {
        turkey.stumbleLeft -= dt;
        turkey.pose = POSE_STUMBLE;
      }

      // Hiding: only while standing beside a hay bale and holding still.
      if (actions & hideBit) {
        if (turkey.hidden) {
          turkey.hidden = false;
          turkey.hideAt = 0;
          event = 'unhid';
        } else if (turkey.grounded && turkey.stumbleLeft <= 0) {
          turkey.hidden = true;
          event = 'hid';
        }
      }
      if (turkey.hidden) {
        turkey.pose = POSE_HIDE;
        turkey.runPhase += dt * 2;
        return event;
      }

      // Speed: cruise, pushed faster, or braked to a walk; a stumble and a
      // slide both slow the bird down.
      let speed = TURKEY.cruise;
      if (steer > 0) speed = TURKEY.push;
      else if (steer < 0) speed = TURKEY.walk;
      if (turkey.stumbleLeft > 0) speed *= TURKEY.stumbleSlow;
      if (turkey.slideLeft > 0) speed *= 0.8;
      if (turkey.dashLeft > 0) speed += TURKEY.dashBoost;
      turkey.x += speed * dt;
      turkey.runPhase += speed * dt * 0.045;

      // Jump: only from the ground, and not while sliding.
      if ((actions & jumpBit) && turkey.grounded && turkey.slideLeft <= 0) {
        turkey.vy = TURKEY.jumpVelocity;
        turkey.grounded = false;
        turkey.pose = POSE_JUMP;
        event = 'jumped';
      }
      // Slide: a low duck that fits under swinging knives; ends on its own.
      if ((actions & slideBit) && turkey.grounded && turkey.slideLeft <= 0) {
        turkey.slideLeft = TURKEY.slideTime;
      }
      if (turkey.slideLeft > 0) {
        turkey.slideLeft -= dt;
        if (turkey.grounded) turkey.pose = POSE_SLIDE;
      }
      // Dash: a short burst of speed with a cooldown; the farmer hates it.
      if ((actions & dashBit) && turkey.dashCooldown <= 0 && turkey.dashLeft <= 0) {
        turkey.dashLeft = TURKEY.dashTime;
        turkey.dashCooldown = 1.4;
        turkey.pose = POSE_DASH;
        event = 'dashed';
      }
      if (turkey.dashLeft > 0) turkey.dashLeft -= dt;

      // Gravity: fall back to the ground.
      if (!turkey.grounded) {
        turkey.vy += TURKEY.gravity * dt;
        turkey.y += turkey.vy * dt;
        if (turkey.y >= 0) {
          turkey.y = 0;
          turkey.vy = 0;
          turkey.grounded = true;
        }
      }
      if (turkey.grounded && turkey.slideLeft <= 0 && turkey.dashLeft <= 0 && turkey.stumbleLeft <= 0) {
        turkey.pose = POSE_RUN;
      }
      return event;
    },
    // A hit the turkey could not dodge: lose a little speed, flash, and let
    // the farmer close in. Returns false while invulnerable (no double hits).
    stumble() {
      if (turkey.invulnerableLeft > 0) return false;
      turkey.stumbleLeft = TURKEY.stumbleTime;
      turkey.invulnerableLeft = TURKEY.invulnerable;
      turkey.hidden = false;
      turkey.hideAt = 0;
      return true;
    },
    // The turkey's hit box, in track coordinates: smaller while sliding.
    box() {
      const height = turkey.pose === POSE_SLIDE ? TURKEY.height * 0.55 : TURKEY.height;
      return { x: turkey.x, y: FIELD.groundY - turkey.y - height, width: TURKEY.width, height };
    },
    isInvulnerable() {
      return turkey.invulnerableLeft > 0;
    },
  };
}
