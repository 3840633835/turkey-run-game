// A tiny seeded random number generator, so a seed always builds the same
// track: the same seed gives the same screenshots and the same game.
export function createRandom(seed) {
  let state = seed >>> 0;
  // mulberry32: small, fast, and good enough for level generation.
  function next() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    // A float in [min, max).
    range(min, max) {
      return min + next() * (max - min);
    },
    // An integer in [min, max].
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    // True with the given probability.
    chance(p) {
      return next() < p;
    },
    // One item from the list, uniformly.
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
  };
}
