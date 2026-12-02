// The keeper: the wisp the player steers. It moves in the arena, never inside
// the lantern's keep-out ring, and fires a pulse: a ring that blooms out from
// the keeper and breaks every shade it touches. A pulse takes a short while
// to recharge, and the recharge is drawn as an arc around the keeper so the
// player always knows when the next one is ready.

import { FIELD, KEEPER, LANTERN, STEP } from './config.js';

export function createKeeper() {
  return {
    x: FIELD.width / 2,
    y: LANTERN.y + 260,
    cooldown: 0,
    pulse: null,
    pulseId: 0,
    moved: 0,
  };
}

export function resetKeeper(keeper) {
  keeper.x = FIELD.width / 2;
  keeper.y = LANTERN.y + 260;
  keeper.cooldown = 0;
  keeper.pulse = null;
  keeper.moved = 0;
}

/** Push a point out of the lantern's keep-out ring; returns true when it moved. */
function outsideKeepOut(keeper) {
  const dx = keeper.x - LANTERN.x;
  const dy = keeper.y - LANTERN.y;
  const dist = Math.hypot(dx, dy);
  if (dist >= LANTERN.keepOut || dist === 0) return false;
  keeper.x = LANTERN.x + (dx / dist) * LANTERN.keepOut;
  keeper.y = LANTERN.y + (dy / dist) * LANTERN.keepOut;
  return true;
}

/**
 * Move the keeper one step and, when asked, fire a pulse. Returns true when a
 * pulse fired this step. Movement answers in the same frame it is asked for:
 * there is no acceleration and no drift.
 */
export function stepKeeper(keeper, dir, wantPulse) {
  keeper.cooldown = Math.max(0, keeper.cooldown - STEP);
  if (keeper.pulse !== null) {
    keeper.pulse.t += STEP;
    if (keeper.pulse.t >= KEEPER.pulseTime) keeper.pulse = null;
  }
  const len = Math.hypot(dir.x, dir.y);
  if (len > 0) {
    const nx = (dir.x / len) * KEEPER.speed * STEP;
    const ny = (dir.y / len) * KEEPER.speed * STEP;
    keeper.x = Math.min(FIELD.width - KEEPER.margin, Math.max(KEEPER.margin, keeper.x + nx));
    keeper.y = Math.min(FIELD.height - KEEPER.margin, Math.max(KEEPER.margin, keeper.y + ny));
    keeper.moved = Math.hypot(nx, ny);
    outsideKeepOut(keeper);
  } else {
    keeper.moved = 0;
  }
  if (wantPulse && keeper.cooldown <= 0) {
    keeper.pulseId += 1;
    keeper.pulse = { t: 0, x: keeper.x, y: keeper.y, id: keeper.pulseId };
    keeper.cooldown = KEEPER.cooldown;
    return true;
  }
  return false;
}

/** The pulse ring's current radius, or 0 when no pulse is blooming. */
export function pulseRadius(keeper) {
  if (keeper.pulse === null) return 0;
  const grown = keeper.pulse.t / KEEPER.pulseTime;
  const eased = 1 - (1 - grown) * (1 - grown);
  return eased * KEEPER.pulseRadius;
}

/** How much of the recharge is done, 0 to 1: the arc the renderer draws. */
export function rechargeFraction(keeper) {
  return 1 - keeper.cooldown / KEEPER.cooldown;
}
