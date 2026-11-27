// Keyboard, mouse and touch, in one place. The game reads actions once a
// frame (takeActions) and a steering direction (-1, 0, 1) every step, so a
// held key and a tap never get lost between frames.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_JUMP = 4;
export const ACTION_SLIDE = 8;
export const ACTION_DASH = 16;
export const ACTION_HIDE = 32;
export const ACTION_MUTE = 64;

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const SLIDE_KEYS = new Set(['ArrowDown', 'KeyS']);
const DASH_KEYS = new Set(['ShiftLeft', 'ShiftRight', 'KeyD']);
const HIDE_KEYS = new Set(['KeyH']);
const CONFIRM_KEYS = new Set(['Space', 'Enter']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const MUTE_KEYS = new Set(['KeyM']);

export function createInput(canvas) {
  const held = new Set();
  let queued = 0;
  let clickX = -1;
  let clickY = -1;
  let clickPending = false;

  function press(code) {
    if (JUMP_KEYS.has(code)) queued |= ACTION_JUMP;
    if (SLIDE_KEYS.has(code)) queued |= ACTION_SLIDE;
    if (DASH_KEYS.has(code)) queued |= ACTION_DASH;
    if (HIDE_KEYS.has(code)) queued |= ACTION_HIDE;
    if (CONFIRM_KEYS.has(code)) queued |= ACTION_CONFIRM;
    if (PAUSE_KEYS.has(code)) queued |= ACTION_PAUSE;
    if (MUTE_KEYS.has(code)) queued |= ACTION_MUTE;
  }

  function onKeyDown(event) {
    // Space scrolls the page and arrows move focus: keep the game in charge.
    if (JUMP_KEYS.has(event.code) || SLIDE_KEYS.has(event.code) || event.code === 'Space') event.preventDefault();
    if (!event.repeat) press(event.code);
    held.add(event.code);
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onPointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    clickX = event.clientX - rect.left;
    clickY = event.clientY - rect.top;
    clickPending = true;
    // A click or tap is a confirm on menus and a jump in play.
    queued |= ACTION_CONFIRM | ACTION_JUMP;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    // One-shot actions since the last call (jump, dash, confirm, pause, ...).
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
    // Steering: -1 brake to a walk, 0 cruise, 1 push faster. Left slows the
    // turkey down (handy before a trap), right pushes it on.
    direction() {
      const left = held.has('ArrowLeft') || held.has('KeyA');
      const right = held.has('ArrowRight') || held.has('KeyD');
      if (left && !right) return -1;
      if (right && !left) return 1;
      return 0;
    },
    // The slide key held down (duck under a swinging knife or into a bale).
    slideHeld() {
      return [...SLIDE_KEYS].some((code) => held.has(code));
    },
    // The last click/tap position in canvas CSS pixels, once.
    takeClick() {
      if (!clickPending) return null;
      clickPending = false;
      return { x: clickX, y: clickY };
    },
  };
}
