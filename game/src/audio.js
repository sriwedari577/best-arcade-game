// CORE DRIFT — sound. Every effect is synthesised with WebAudio:
// no audio files, no network, nothing loaded. M toggles mute.

let audioContext = null;
let muted = false;
let unlocked = false;
let musicTimer = null;
let musicStep = 0;

function ensureContext() {
  if (audioContext) return audioContext;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  audioContext = new Ctor();
  return audioContext;
}

export function unlockAudio() {
  unlocked = true;
  const ctx = ensureContext();
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  if (muted) stopMusic();
  return muted;
}

function playTone(freqStart, freqEnd, duration, type, volume, delay) {
  if (muted || !unlocked) return;
  const ctx = ensureContext();
  if (!ctx || ctx.state !== 'running') return;
  const when = ctx.currentTime + (delay || 0);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, when);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), when + duration);
  gain.gain.setValueAtTime(volume, when);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(when);
  osc.stop(when + duration + 0.02);
}

export function playShoot() {
  playTone(880, 320, 0.09, 'square', 0.05, 0);
}

export function playHit() {
  playTone(220, 60, 0.22, 'sawtooth', 0.12, 0);
  playTone(140, 40, 0.3, 'triangle', 0.1, 0.02);
}

export function playCore() {
  playTone(660, 1320, 0.12, 'sine', 0.12, 0);
  playTone(990, 1980, 0.14, 'sine', 0.08, 0.06);
}

export function playNearMiss() {
  playTone(1200, 1800, 0.08, 'sine', 0.07, 0);
}

export function playDash() {
  playTone(300, 900, 0.14, 'sine', 0.08, 0);
}

export function playPower() {
  playTone(520, 780, 0.1, 'triangle', 0.12, 0);
  playTone(780, 1170, 0.12, 'triangle', 0.12, 0.09);
  playTone(1170, 1560, 0.16, 'triangle', 0.1, 0.18);
}

export function playWaveClear() {
  playTone(440, 440, 0.1, 'triangle', 0.1, 0);
  playTone(554, 554, 0.1, 'triangle', 0.1, 0.1);
  playTone(659, 659, 0.16, 'triangle', 0.11, 0.2);
}

export function playGameOver() {
  playTone(330, 110, 0.5, 'sawtooth', 0.1, 0);
  playTone(220, 82, 0.6, 'triangle', 0.1, 0.25);
}

export function playUi() {
  playTone(700, 900, 0.06, 'sine', 0.06, 0);
}

// A tiny looping bass pulse while playing. It is a timer, not a file.
export function startMusic() {
  if (muted || !unlocked || musicTimer !== null) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const bass = [110, 110, 130.8, 98];
  musicTimer = window.setInterval(() => {
    if (muted) return;
    const note = bass[musicStep % bass.length];
    musicStep += 1;
    playTone(note, note, 0.22, 'triangle', 0.045, 0);
    if (musicStep % 4 === 0) playTone(note * 2, note * 2, 0.12, 'sine', 0.03, 0.11);
  }, 260);
}

export function stopMusic() {
  if (musicTimer !== null) {
    window.clearInterval(musicTimer);
    musicTimer = null;
  }
}
