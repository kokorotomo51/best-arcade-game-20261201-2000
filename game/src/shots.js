// The screenshot scenes behind ?shot=start|play|surge|end, and the headless
// self-test behind ?selftest. Each scene plays the real rules forward from a
// fresh session for a fixed number of steps, steered by an autopilot, so the
// frame is what a real game looks like and the same seed always deals the
// same frame. The steady pilot plays well and keeps its flames; the sloppy
// pilot reacts late and only pulses at close range, so it is caught out once
// the shades speed up, as a hurried player is.

import { KEEPER, LANTERN, STEP } from './config.js';
import { createSession, resetSession, stepSession } from './game.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const END_LIMIT_SECONDS = 600;

/**
 * Steer the keeper: chase the shade nearest the lantern, keep out of the way
 * of the rest, and pulse when a shade is inside the pulse ring. `range` is
 * how close a shade must be before the pilot fires; `speed` scales how fast
 * it answers.
 */
export function autopilot(session, range, speed) {
  const keeper = session.keeper;
  let target = null;
  let targetDist = Infinity;
  for (const shade of session.shades.list) {
    const dist = Math.hypot(shade.x - LANTERN.x, shade.y - LANTERN.y);
    if (dist < targetDist) {
      targetDist = dist;
      target = shade;
    }
  }
  let mx = 0;
  let my = 0;
  if (target !== null) {
    const lead = 0.25;
    const aimX = target.x + target.vx * lead;
    const aimY = target.y + target.vy * lead;
    const dx = aimX - keeper.x;
    const dy = aimY - keeper.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist > 26) {
      mx = (dx / dist) * speed;
      my = (dy / dist) * speed;
    }
  }
  let pulse = false;
  for (const shade of session.shades.list) {
    if (Math.hypot(shade.x - keeper.x, shade.y - keeper.y) <= range) {
      pulse = true;
      break;
    }
  }
  return { mx, my, pulse };
}

function runPilot(session, seconds, range, speed) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (session.over) break;
    const move = autopilot(session, range, speed);
    stepSession(session, { x: move.mx, y: move.my }, move.pulse);
  }
}

/**
 * Play until a wave begins plus a few seconds more, so the frame lands
 * mid-wave with shades on the field instead of in the breather between waves.
 */
function runUntilWave(session, wave, extraSeconds, range, speed) {
  const cap = Math.floor(240 / STEP);
  let sinceWave = -1;
  for (let i = 0; i < cap; i += 1) {
    if (session.over) break;
    if (session.waves.wave >= wave) {
      if (sinceWave < 0) sinceWave = 0;
      else {
        sinceWave += 1;
        if (sinceWave >= extraSeconds / STEP) break;
      }
    }
    const move = autopilot(session, range, speed);
    stepSession(session, { x: move.mx, y: move.my }, move.pulse);
  }
}

/**
 * Set `session` to the named scene (start, play, surge or end; any other name
 * is start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, session) {
  resetSession(session);
  if (name !== 'play' && name !== 'surge' && name !== 'end') {
    session.demo = true;
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      stepSession(session, { x: 0, y: 0 }, false);
    }
    session.demo = false;
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'end') {
    runPilot(session, END_LIMIT_SECONDS, 70, 0.55);
  } else if (name === 'surge') {
    runUntilWave(session, 5, 5, KEEPER.pulseRadius * 0.94, 1);
  } else {
    runUntilWave(session, 2, 4, KEEPER.pulseRadius * 0.94, 1);
  }
  const over = session.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: session.score };
}

/**
 * Run the rules headlessly for a fixed stretch and report the outcome: the
 * score reached, the flames left, the wave reached, how many shades broke and
 * breached, and whether the lantern went out. The caller writes the report
 * where a test can read it.
 */
export function selfTest(random, seconds) {
  const session = createSession(random, false);
  runPilot(session, seconds, KEEPER.pulseRadius * 0.94, 1);
  return {
    seconds,
    score: session.score,
    flames: session.flames,
    wave: session.waves.wave,
    kills: session.kills,
    breaches: session.breaches,
    over: session.over,
    shadesLeft: session.shades.list.length,
  };
}

export function createShotSession(random) {
  return createSession(random, false);
}
