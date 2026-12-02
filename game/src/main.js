// Boot and the one loop: input is read every frame, the session advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens: title,
// play, paused and game over.
//
// ?seed=N fixes the wave pattern. ?shot=start|play|surge|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot. ?selftest=N runs the rules headlessly
// for N seconds and writes the outcome into the document title and a
// #selftest node, for a smoke test with no input at all.

import { BEST_KEY, STEP } from './config.js';
import { createRandom, seedFromClock } from './random.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createSession, resetSession, stepSession } from './game.js';
import { createRenderer, drawScene, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createShotSession, selfTest, stageShot } from './shots.js';
import { createAudio, isMuted, setMuted, soundBreach, soundBreak, soundOver, soundPulse, soundWave, unlockAudio } from './audio.js';
import { stepParticles } from './particles.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const selftestSeconds = Number.parseInt(params.get('selftest') ?? '', 10);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : seedFromClock();

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const session = createShotSession(createRandom(seed));
  const scene = stageShot(name, session);
  const best = Math.max(readBest(), scene.best);
  let painted = 0;
  function paint() {
    drawScene(renderer, session, scene.screen, best, session.time);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else {
      document.title = `shot:${name} score=${session.score} flames=${session.flames} wave=${session.waves.wave} kills=${session.kills} breaches=${session.breaches} over=${session.over}`;
      window.__shotReady = true;
    }
  }
  requestAnimationFrame(paint);
}

function runSelftest(seconds) {
  const report = selfTest(createRandom(seed), seconds);
  const line = `selftest seconds=${report.seconds} score=${report.score} flames=${report.flames} wave=${report.wave} kills=${report.kills} breaches=${report.breaches} over=${report.over} shadesLeft=${report.shadesLeft}`;
  document.title = line;
  const node = document.getElementById('selftest');
  if (node) node.textContent = line;
  window.__shotReady = true;
}

function runGame() {
  const session = createSession(createRandom(seed), false);
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each breach.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    resetSession(session);
    session.demo = false;
    session.random = createRandom(seedFromClock());
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Three flames. Pulse the shades before they reach the lantern.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (session.score > best) {
      best = session.score;
      saveBest(best);
    }
    soundOver(audio);
    announce(`Game over. Score ${session.score}. Best ${best}.`);
  }

  function stepTitle() {
    // The title screen idles over a demo session: shades drift in and burn
    // out at the lantern, so the menu sits on a living arena.
    session.demo = true;
    stepSession(session, { x: 0, y: 0 }, false);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    // Input edges are read once per frame: a tap fires one pulse on the first
    // fixed step of the frame, and never leaks into the next frame.
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) unlockAudio(audio);
    if (actions & ACTION_MUTE) {
      setMuted(audio, !isMuted(audio));
      announce(isMuted(audio) ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    const wantPulse = (actions & ACTION_CONFIRM) !== 0 && screen === SCREEN_PLAY;
    let pulseSpent = false;
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        if (screen === SCREEN_PLAY) {
          const fire = wantPulse && !pulseSpent;
          pulseSpent = true;
          const happened = stepSession(session, input.direction(), fire);
          if (happened.fired) soundPulse(audio);
          for (const hit of happened.breaks) soundBreak(audio, hit.combo);
          if (happened.breaches > 0) soundBreach(audio);
          if (happened.waveCleared) soundWave(audio);
          if (happened.over) endGame();
        } else {
          stepTitle();
        }
        accumulator -= STEP;
      }
    } else if (screen === SCREEN_OVER) {
      stepParticles(session.particles, STEP);
      accumulator = 0;
    } else {
      accumulator = 0;
    }
    drawScene(renderer, session, screen, best, session.time);
  }

  // Leaving the tab pauses a running game rather than letting shades march unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Lanternkeep. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else if (Number.isInteger(selftestSeconds) && selftestSeconds > 0) runSelftest(selftestSeconds);
else runGame();
