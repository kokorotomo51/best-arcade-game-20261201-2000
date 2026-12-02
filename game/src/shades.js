// Shades: the shards that march on the lantern. Four kinds, each with its own
// way of closing in, so later waves read differently at a glance. A shade is
// broken when a pulse ring touches it, and breaches when it reaches the
// lantern's core. Every shade remembers the last pulse that hit it, so one
// pulse never counts the same shade twice.

import { FIELD, LANTERN, SHADE, STEP } from './config.js';

export const KIND_DRIFT = 'drift';
export const KIND_ARC = 'arc';
export const KIND_WALL = 'wall';
export const KIND_SPIRAL = 'spiral';

const KIND_SPEED = {
  [KIND_DRIFT]: 1.0,
  [KIND_ARC]: 0.92,
  [KIND_WALL]: 0.85,
  [KIND_SPIRAL]: 0.95,
};

export function createShades() {
  return { list: [] };
}

export function clearShades(shades) {
  shades.list.length = 0;
}

/** Where a shade enters: a random point on the arena's edge. */
function edgeSpawn(random) {
  const side = random.int(0, 3);
  const margin = 30;
  if (side === 0) return { x: random.range(margin, FIELD.width - margin), y: -margin };
  if (side === 1) return { x: random.range(margin, FIELD.width - margin), y: FIELD.height + margin };
  if (side === 2) return { x: -margin, y: random.range(margin, FIELD.height - margin) };
  return { x: FIELD.width + margin, y: random.range(margin, FIELD.height - margin) };
}

/**
 * Add one shade of `kind` at the arena's edge, aimed at the lantern. `speed`
 * is the wave's closing speed; a wall shade spawns as part of a line, so its
 * caller places it and only its aim is set here.
 */
export function spawnShade(shades, random, kind, speed, at) {
  const point = at ?? edgeSpawn(random);
  const dx = LANTERN.x - point.x;
  const dy = LANTERN.y - point.y;
  const dist = Math.hypot(dx, dy) || 1;
  const velocity = (speed * (KIND_SPEED[kind] ?? 1)) / dist;
  shades.list.push({
    x: point.x,
    y: point.y,
    vx: dx * velocity,
    vy: dy * velocity,
    kind,
    speed: speed * (KIND_SPEED[kind] ?? 1),
    wobble: random.range(0, Math.PI * 2),
    spin: random.range(-2.4, 2.4),
    angle: random.range(0, Math.PI * 2),
    lastPulse: 0,
    alive: true,
  });
  return shades.list[shades.list.length - 1];
}

/** A line of wall shades across one edge, all marching together. */
export function spawnWall(shades, random, speed, count) {
  const horizontal = random.chance(0.5);
  const fromTop = random.chance(0.5);
  const fromLeft = random.chance(0.5);
  for (let i = 0; i < count; i += 1) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const at = horizontal
      ? { x: 80 + t * (FIELD.width - 160), y: fromTop ? -30 : FIELD.height + 30 }
      : { x: fromLeft ? -30 : FIELD.width + 30, y: 80 + t * (FIELD.height - 160) };
    spawnShade(shades, random, KIND_WALL, speed, at);
  }
}

function stepShade(shade, time) {
  const wobble = Math.sin(time * 2.2 + shade.wobble) * SHADE.wobble;
  if (shade.kind === KIND_ARC) {
    // Arcs bend sideways as they close in, so the line to the lantern curves.
    const dist = Math.hypot(LANTERN.x - shade.x, LANTERN.y - shade.y) || 1;
    const px = (-(LANTERN.y - shade.y) / dist) * wobble;
    const py = ((LANTERN.x - shade.x) / dist) * wobble;
    shade.x += (shade.vx + px) * STEP;
    shade.y += (shade.vy + py) * STEP;
  } else if (shade.kind === KIND_SPIRAL) {
    // Spirals circle the lantern while they close in, tightening every turn.
    const dx = LANTERN.x - shade.x;
    const dy = LANTERN.y - shade.y;
    const dist = Math.hypot(dx, dy) || 1;
    const inward = 0.72;
    const tangent = 0.7 * Math.min(1, dist / 320);
    shade.x += ((dx / dist) * inward + (-dy / dist) * tangent) * shade.speed * STEP;
    shade.y += ((dy / dist) * inward + (dx / dist) * tangent) * shade.speed * STEP;
  } else {
    shade.x += shade.vx * STEP;
    shade.y += shade.vy * STEP;
  }
  shade.angle += shade.spin * STEP;
}

/**
 * Move every shade one step. Returns the shades that reached the lantern this
 * step; the caller scores the breach and takes the flame.
 */
export function stepShades(shades, time) {
  const breached = [];
  for (const shade of shades.list) {
    if (!shade.alive) continue;
    stepShade(shade, time);
    const dist = Math.hypot(shade.x - LANTERN.x, shade.y - LANTERN.y);
    if (dist <= LANTERN.core + SHADE.radius * 0.4) {
      shade.alive = false;
      breached.push(shade);
    }
  }
  shades.list = shades.list.filter((shade) => shade.alive);
  return breached;
}

/**
 * Break every shade the pulse ring touches. Returns the broken shades with
 * their distance from the lantern, so the caller can pay for the risk taken.
 */
export function breakByPulse(shades, pulseX, pulseY, radius, pulseId) {
  const broken = [];
  for (const shade of shades.list) {
    if (!shade.alive || shade.lastPulse === pulseId) continue;
    const dist = Math.hypot(shade.x - pulseX, shade.y - pulseY);
    if (dist <= radius + SHADE.radius) {
      shade.alive = false;
      shade.lastPulse = pulseId;
      broken.push({ shade, lanternDist: Math.hypot(shade.x - LANTERN.x, shade.y - LANTERN.y) });
    }
  }
  shades.list = shades.list.filter((shade) => shade.alive);
  return broken;
}

export function shadesLeft(shades) {
  return shades.list.length;
}
