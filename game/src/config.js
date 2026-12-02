// Luna's Comet Run — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it
// to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const LUNA = {
  radius: 16,
  accel: 2600,
  maxSpeed: 430,
  drag: 4.2,
  invulnerable: 1.5,
};

export const LIVES = 3;

export const SHARD = {
  radius: 13,
  fallMin: 62,
  fallMax: 118,
  sway: 34,
  interval: 0.9,
  points: 10,
  /** Seconds between pickups before the chain breaks. */
  comboWindow: 2.5,
  /** One multiplier step per this many chained pickups. */
  comboStep: 4,
  maxMultiplier: 5,
};

export const METEOR = {
  minRadius: 16,
  maxRadius: 34,
  speed: 150,
  speedPerWave: 26,
  speedJitter: 60,
  interval: 1.15,
  intervalScale: 0.92,
  minInterval: 0.28,
  drift: 48,
  spin: 1.6,
};

/** Shards to clear a wave, and the bonus for clearing it. */
export const WAVE = {
  quotaBase: 6,
  quotaPerWave: 2,
  clearBonus: 100,
  bannerSeconds: 1.6,
};

/** Seconds between shield-star appearances (only while Luna holds no shield). */
export const SHIELD_STAR = { interval: 22 };

/** How many falling things can exist at once; the pools are allocated once, at boot. */
export const POOL = { shards: 48, meteors: 48, shieldStars: 2, trail: 90 };

export const PALETTE = {
  backdrop: '#0b1026',
  skyTop: '#131a3d',
  skyBottom: '#0b1026',
  nebulaA: '#3b2a6b',
  nebulaB: '#1d3a5f',
  moon: '#e8ecf7',
  star: '#dfe6ff',
  luna: '#ffd76a',
  lunaCore: '#fff6d8',
  trail: '#ffcf4d',
  shard: '#f2c94c',
  shardCore: '#fff3b0',
  meteor: '#7a2e2e',
  meteorDark: '#4a1f1f',
  crater: '#381717',
  shield: '#59d8e6',
  panel: '#171e33',
  panelEdge: '#2c3554',
  text: '#eef1f5',
  muted: '#9aa3b5',
  gold: '#f2c94c',
  danger: '#e5534b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'lunas-comet-run.best';
