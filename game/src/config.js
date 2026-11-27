// Gobble Run — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 620 };

// The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate.
export const STEP = 1 / 60;

// The turkey runs right on its own; the player steers speed, jumps, slides and hides.
export const TURKEY = {
  width: 64,
  height: 56,
  // Base run speed; the player can push a little faster or brake to a walk.
  cruise: 330,
  push: 470,
  walk: 170,
  jumpVelocity: -880,
  gravity: 2600,
  slideTime: 0.55,
  dashTime: 0.22,
  dashBoost: 260,
  // A stumble costs speed and lets the farmer close in.
  stumbleSlow: 0.6,
  stumbleTime: 0.45,
  invulnerable: 1.2,
};

export const LIVES = 3;

// The farmer starts behind the turkey; the gap is the whole game. He gains when
// the turkey stumbles, slows or hides badly, and loses when the turkey dashes.
export const FARMER = {
  width: 58,
  height: 92,
  // His top speed sits below the turkey's cruise: a clean run slowly opens
  // the gap, a stumbling one lets him close in, and pushing or dashing opens
  // it fast. Only when he is close enough to corner the turkey does he
  // sprint faster than the cruise.
  topSpeed: 290,
  accel: 520,
  // How close he must get to grab the turkey.
  catchGap: 26,
  // Spotting: when the turkey is ahead of him in the open and within sight, he
  // keeps pace; when it hides, he slows to a search. Only in corner range
  // does he sprint faster than the turkey's cruise.
  sightRange: 560,
  sprintBonus: 60,
  searchSpeed: 190,
  // Seconds he searches a hiding spot before giving up and patrolling on.
  searchTime: 2.2,
};

export const KNIFE = {
  width: 46,
  height: 16,
  // Thrown knives fly left across the track; hanging knives swing above gaps.
  throwSpeed: 520,
  throwSpeedPerStage: 60,
  swingArc: 1.1,
  points: 5,
};

export const PUMPKIN = {
  radius: 30,
  rollSpeed: 300,
  rollSpeedPerStage: 40,
};

export const CORN = { size: 26, points: 10 };
export const FEATHER = { size: 22, points: 50 };
export const PIE = { size: 30, heal: 1 };

// Each stage is a length of track (in pixels) with its own backdrop, hazards
// and density. Farmyard -> barn -> kitchen: the escape gets harder as the
// turkey gets closer to the forest gate.
export const STAGES = [
  {
    name: 'Farmyard',
    sub: 'Dawn — slip past the farmer',
    length: 5200,
    sky: ['#f7b267', '#f4845f'],
    ground: '#7a5230',
    grass: '#5e8c4a',
    speed: 1.0,
    knifeEvery: 1.9,
    pumpkinEvery: 3.4,
    cornEvery: 1.1,
    gapEvery: 2.6,
    hayEvery: 1.7,
  },
  {
    name: 'The Barn',
    sub: 'Hay bales to hide in — the farmer searches',
    length: 6200,
    sky: ['#8a5a33', '#5d3a22'],
    ground: '#6b4a2b',
    grass: '#8a6d3b',
    speed: 1.12,
    knifeEvery: 1.5,
    pumpkinEvery: 2.7,
    cornEvery: 1.0,
    gapEvery: 2.2,
    hayEvery: 1.3,
  },
  {
    name: 'The Kitchen',
    sub: 'Past the oven — freedom is one door away',
    length: 6800,
    sky: ['#3d2b4f', '#241a33'],
    ground: '#4a3b52',
    grass: '#7a6a8a',
    speed: 1.25,
    knifeEvery: 1.15,
    pumpkinEvery: 2.2,
    cornEvery: 0.9,
    gapEvery: 1.9,
    hayEvery: 1.6,
    ovenEvery: 2.4,
  },
];

// Distance points: the turkey earns for every metre it puts between itself and the farm.
export const DISTANCE_POINTS_PER_PX = 0.02;

// How many hazards and pickups can exist at once; pools are allocated once, at boot.
export const POOL_SIZE = 96;

export const PALETTE = {
  panel: '#241a12',
  panelEdge: '#f2c94c',
  text: '#fff3d6',
  muted: '#d9b48a',
  danger: '#e5534b',
  good: '#7fc96b',
  turkeyBody: '#8a5a2e',
  turkeyWing: '#6b4423',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#c97b2d'],
  turkeyHead: '#e8e2d0',
  turkeyWattle: '#e5534b',
  turkeyBeak: '#f2a93b',
  farmerShirt: '#3e6fb0',
  farmerOveralls: '#2f4a6b',
  farmerSkin: '#e8b98a',
  farmerHat: '#d9c25a',
  knifeBlade: '#dfe5ec',
  knifeHandle: '#5a3a22',
  ovenGlow: '#ff7a2f',
  corn: '#f2c94c',
  feather: '#fff3d6',
  pie: '#c96b4a',
  hay: '#d9a94c',
  pumpkin: '#e07b39',
  gate: '#7fc96b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-run.best';
