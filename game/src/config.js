// Lanternkeep: every tuning number in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size.

/**
 * Every tuning number the game runs on, in one place. The shape of the game
 * comes from three of them: the pulse recharges in under a second so the
 * keeper is always about to act; a breach costs a flame but the lantern
 * flashes for 0.4 s so the cost is felt, not just counted; and the score
 * bands pay five times as much at the lantern as at the edge, so standing
 * close to the danger is the way to win.
 */
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

/** The lantern the shades march on: its core, the ring the keeper may not enter, and its glow. */
export const LANTERN = { x: 640, y: 360, core: 52, keepOut: 104, glow: 170 };

/** The keeper: how fast it moves, how far a pulse reaches, how long it lasts and recharges, and how close to the field's edge it may stand. */
export const KEEPER = {
  radius: 14,
  speed: 348,
  pulseRadius: 178,
  pulseTime: 0.16,
  cooldown: 0.85,
  margin: 24,
};

/** Flames on the lantern: the lives. Three breaches and the light goes out. */
export const FLAMES = 3;

/** Shades: how fast they close in, and how much faster each wave makes them. */
export const SHADE = {
  radius: 13,
  baseSpeed: 54,
  speedPerWave: 7,
  maxSpeed: 172,
  wobble: 26,
};

/**
 * Scoring pays for risk: a shade broken far from the lantern is worth little,
 * one broken almost on top of it is worth five times as much. The two edges
 * are distances from the lantern's centre.
 */
export const SCORING = {
  outer: 10,
  mid: 25,
  inner: 50,
  innerEdge: 155,
  midEdge: 285,
  waveClear: 50,
  multiKillBonus: 10,
};

/** Waves: how many shades, how fast they arrive, the breather between waves, and the pause before a wave's first shade appears. */
export const WAVE = {
  baseCount: 5,
  perWave: 3,
  spawnInterval: 0.85,
  minInterval: 0.3,
  intervalScale: 0.93,
  bannerTime: 1.4,
  firstSpawnDelay: 0.4,
};

export const PALETTE = {
  backdrop: '#0d0a1e',
  backdropEdge: '#171233',
  grid: '#241d4d',
  star: '#8f86c9',
  lanternGlow: '#ffb347',
  lanternCore: '#ffe9b0',
  flame: '#ff9d2e',
  flameLost: '#4a3a55',
  keeper: '#4de8e0',
  keeperCore: '#eafffd',
  shadeDrift: '#ff4d8d',
  shadeArc: '#b678ff',
  shadeWall: '#ff6b4a',
  shadeSpiral: '#ff4dd8',
  pulse: '#7df9ff',
  spark: '#ffd76a',
  panel: '#14102acc',
  panelEdge: '#ffb347',
  text: '#f4f1ff',
  muted: '#a49cc9',
  danger: '#ff4d4d',
  brave: '#ffd76a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'lanternkeep.best';
