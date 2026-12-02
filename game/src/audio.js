// Procedural sound: short oscillator blips, no audio files and no network.
// The context is created on the first key or click, so browsers that block
// sound before a gesture simply stay silent until the player acts, and every
// call is guarded so a missing audio device never breaks the game.

export function createAudio() {
  return { context: null, unlocked: false, muted: false };
}

/** Silence every blip until unmuted; the context stays alive. */
export function setMuted(audio, muted) {
  audio.muted = muted;
}

export function isMuted(audio) {
  return audio.muted;
}

export function unlockAudio(audio) {
  if (audio.unlocked) return;
  try {
    const Ctor = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctor) return;
    audio.context = new Ctor();
    audio.unlocked = true;
  } catch {
    audio.context = null;
  }
}

function blip(audio, frequency, duration, type, gain, slideTo) {
  if (!audio.context || audio.muted) return;
  try {
    if (audio.context.state === 'suspended') void audio.context.resume();
    const now = audio.context.currentTime;
    const osc = audio.context.createOscillator();
    const amp = audio.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(amp);
    amp.connect(audio.context.destination);
    osc.start(now);
    osc.stop(now + duration);
  } catch {
    // Sound is garnish: never let it interrupt play.
  }
}

export function soundPulse(audio) {
  blip(audio, 320, 0.16, 'sine', 0.16, 90);
}

export function soundBreak(audio, combo) {
  blip(audio, 520 + Math.min(combo, 6) * 60, 0.09, 'triangle', 0.14, 880);
}

export function soundBreach(audio) {
  blip(audio, 140, 0.4, 'sawtooth', 0.2, 55);
}

export function soundWave(audio) {
  blip(audio, 440, 0.12, 'sine', 0.12, 660);
  setTimeout(() => blip(audio, 660, 0.14, 'sine', 0.1, 880), 90);
}

export function soundOver(audio) {
  blip(audio, 330, 0.5, 'sine', 0.16, 110);
}
