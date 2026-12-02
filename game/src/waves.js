// The wave director: what each wave throws, and when. Early waves teach one
// kind at a time; later waves mix them, send more shades, send them faster,
// and pack them tighter, so the shape of the threat stays readable while the
// pressure climbs. A wave is over when every shade it sent is broken or has
// breached, and the next one starts after a short breather.

import { SHADE, WAVE } from './config.js';
import { KIND_ARC, KIND_DRIFT, KIND_SPIRAL, KIND_WALL } from './shades.js';

const PATTERN_LADDER = [
  [KIND_DRIFT],
  [KIND_DRIFT, KIND_ARC],
  [KIND_DRIFT, KIND_ARC, KIND_WALL],
  [KIND_DRIFT, KIND_ARC, KIND_WALL, KIND_SPIRAL],
];

export function createWaves() {
  return { wave: 0, toSpawn: [], spawnIn: 0, breather: 0, started: false };
}

export function resetWaves(waves) {
  waves.wave = 0;
  waves.toSpawn = [];
  waves.spawnIn = 0;
  waves.breather = 0;
  waves.started = false;
}

/** How many shades a wave sends, and how fast they close in. */
export function wavePlan(wave) {
  const count = WAVE.baseCount + WAVE.perWave * wave;
  const speed = Math.min(SHADE.maxSpeed, SHADE.baseSpeed + SHADE.speedPerWave * wave);
  const interval = Math.max(WAVE.minInterval, WAVE.spawnInterval * Math.pow(WAVE.intervalScale, wave - 1));
  const kinds = PATTERN_LADDER[Math.min(wave - 1, PATTERN_LADDER.length - 1)];
  return { count, speed, interval, kinds };
}

/** Deal the next wave's spawn queue: kinds in a shuffled order, walls in bursts. */
export function beginWave(waves, random) {
  waves.wave += 1;
  const plan = wavePlan(waves.wave);
  const queue = [];
  for (let i = 0; i < plan.count; i += 1) {
    queue.push(random.pick(plan.kinds));
  }
  // Walls arrive as one line, so keep them together in the queue.
  const walls = queue.filter((kind) => kind === KIND_WALL);
  const rest = queue.filter((kind) => kind !== KIND_WALL);
  waves.toSpawn = [...rest];
  if (walls.length > 0) {
    const at = random.int(0, rest.length);
    waves.toSpawn.splice(at, 0, ...walls);
  }
  waves.spawnIn = WAVE.firstSpawnDelay;
  waves.started = true;
  return plan;
}

/**
 * Advance the director one step. Returns the kinds to spawn this step (a wall
 * kind means one whole line) or null while the wave is still being dealt.
 */
export function stepWaves(waves, dt) {
  if (!waves.started || waves.toSpawn.length === 0) return null;
  waves.spawnIn -= dt;
  if (waves.spawnIn > 0) return null;
  const plan = wavePlan(waves.wave);
  const kind = waves.toSpawn.shift();
  waves.spawnIn = plan.interval;
  return kind;
}

export function waveInProgress(waves, remaining) {
  return waves.toSpawn.length > 0 || remaining > 0;
}
