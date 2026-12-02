// The session: the rules that tie the parts together. It owns the keeper, the
// shades, the wave director, the score and the lantern's flames, and advances
// them one fixed step at a time. It reports what happened this step — breaks,
// breaches, wave clears, game over — so the screens and the sounds can answer
// each one, and so the screenshot pilot can steer by the same rules a player
// plays. In demo mode the lantern never loses a flame: shades that reach it
// simply burn out, which is how the title screen stays alive behind the menu.

import { FLAMES, KEEPER, LANTERN, PALETTE, SCORING, STEP, WAVE } from './config.js';
import { breakByPulse, clearShades, createShades, shadesLeft, spawnShade, spawnWall, stepShades } from './shades.js';
import { KIND_WALL } from './shades.js';
import { createKeeper, pulseRadius, resetKeeper, stepKeeper } from './keeper.js';
import { beginWave, createWaves, resetWaves, stepWaves, waveInProgress, wavePlan } from './waves.js';
import { burst, clearParticles, createParticles, floatText, ring, stepParticles } from './particles.js';

export function createSession(random, demo) {
  return {
    random,
    demo: demo === true,
    keeper: createKeeper(),
    shades: createShades(),
    waves: createWaves(),
    particles: createParticles(),
    score: 0,
    flames: FLAMES,
    time: 0,
    over: false,
    banner: null,
    bannerAge: 0,
    shake: 0,
    kills: 0,
    breaches: 0,
    bestCombo: 0,
  };
}

export function resetSession(session) {
  resetKeeper(session.keeper);
  clearShades(session.shades);
  resetWaves(session.waves);
  clearParticles(session.particles);
  session.demo = false;
  session.score = 0;
  session.flames = FLAMES;
  session.time = 0;
  session.over = false;
  session.banner = null;
  session.bannerAge = 0;
  session.shake = 0;
  session.kills = 0;
  session.breaches = 0;
  session.bestCombo = 0;
}

/** Points for a break, by how close to the lantern the shade died. */
function pointsFor(lanternDist) {
  if (lanternDist <= SCORING.innerEdge) return SCORING.inner;
  if (lanternDist <= SCORING.midEdge) return SCORING.mid;
  return SCORING.outer;
}

function showBanner(session, text, tone) {
  session.banner = { text, tone };
  session.bannerAge = 0;
}

/**
 * Advance the session one fixed step. `move` is the keeper's direction,
 * `pulse` asks for a pulse. Returns what happened: breaks (with points),
 * breaches, whether a wave cleared, and whether the lantern went out.
 */
export function stepSession(session, move, pulse) {
  const happened = { breaks: [], breaches: 0, waveCleared: false, over: false, fired: false };
  if (session.over) return happened;
  session.time += STEP;
  session.bannerAge += STEP;
  if (session.bannerAge > WAVE.bannerTime) session.banner = null;
  session.shake = Math.max(0, session.shake - STEP * 3);

  if (!session.waves.started) {
    beginWave(session.waves, session.random);
    showBanner(session, `WAVE ${session.waves.wave}`, 'wave');
  }
  const spawn = stepWaves(session.waves, STEP);
  if (spawn !== null) {
    const plan = wavePlan(session.waves.wave);
    if (spawn === KIND_WALL) spawnWall(session.shades, session.random, plan.speed, 4);
    else spawnShade(session.shades, session.random, spawn, plan.speed);
  }

  happened.fired = stepKeeper(session.keeper, move, pulse);
  if (happened.fired) {
    ring(session.particles, session.keeper.x, session.keeper.y, KEEPER.pulseRadius, PALETTE.pulse);
  }
  const radius = pulseRadius(session.keeper);
  if (session.keeper.pulse !== null && radius > 0) {
    const broken = breakByPulse(session.shades, session.keeper.pulse.x, session.keeper.pulse.y, radius, session.keeper.pulse.id);
    let combo = 0;
    for (const hit of broken) {
      combo += 1;
      const base = pointsFor(hit.lanternDist);
      const bonus = (combo - 1) * SCORING.multiKillBonus;
      const points = base + bonus;
      session.score += points;
      session.kills += 1;
      const brave = hit.lanternDist <= SCORING.innerEdge;
      happened.breaks.push({ points, brave, combo });
      burst(session.particles, hit.shade.x, hit.shade.y, brave ? PALETTE.brave : PALETTE.shadeDrift, 10, 170);
      floatText(session.particles, hit.shade.x, hit.shade.y - 14, brave ? `BRAVE +${points}` : `+${points}`, brave ? PALETTE.brave : PALETTE.text);
    }
    if (combo > session.bestCombo) session.bestCombo = combo;
  }

  const breached = stepShades(session.shades, session.time);
  for (const shade of breached) {
    happened.breaches += 1;
    session.breaches += 1;
    burst(session.particles, LANTERN.x, LANTERN.y, PALETTE.danger, 22, 240);
    session.shake = 1;
    if (session.demo) {
      showBanner(session, 'A SHADE REACHED THE LANTERN', 'danger');
    } else {
      session.flames -= 1;
      showBanner(session, session.flames > 0 ? 'BREACH! A SHADE REACHED THE LANTERN' : 'THE LANTERN FADES', 'danger');
      if (session.flames <= 0) {
        session.over = true;
        happened.over = true;
      }
    }
    void shade;
  }

  if (!waveInProgress(session.waves, shadesLeft(session.shades)) && !session.over) {
    const bonus = SCORING.waveClear * session.waves.wave;
    session.score += bonus;
    happened.waveCleared = true;
    floatText(session.particles, LANTERN.x, LANTERN.y - 110, `WAVE CLEAR +${bonus}`, PALETTE.brave);
    session.waves.started = false;
  }

  stepParticles(session.particles, STEP);
  return happened;
}
