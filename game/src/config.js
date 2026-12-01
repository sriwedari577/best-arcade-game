// CORE DRIFT — tuning, colours and the seeded random source.
// One job: every number the rest of the game reads, in one place.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const COLOURS = {
  spaceTop: '#070b24',
  spaceBottom: '#120826',
  nebulaA: '#1d2f6e',
  nebulaB: '#4b1d6e',
  grid: '#1c2a5e',
  hudBar: 'rgba(4, 8, 28, 0.72)',
  hudText: '#f4f7ff',
  hudDim: '#9fb4e8',
  scoreGold: '#ffd94d',
  comboPink: '#ff5da2',
  coreCyan: '#37f2e2',
  coreGold: '#ffd94d',
  playerHull: '#8ef6ff',
  playerTrim: '#ff9e3d',
  bullet: '#ffe45e',
  drifter: '#b8a7e8',
  drifterEdge: '#6d5aa8',
  spinner: '#ff6b6b',
  hunter: '#ffb03d',
  shield: '#5ec8ff',
  danger: '#ff4d5e',
  good: '#7dff9a',
};

export const TUNING = {
  playerRadius: 18,
  playerThrust: 900,
  playerMaxSpeed: 340,
  playerDrag: 2.6,
  bulletSpeed: 720,
  bulletRadius: 5,
  fireInterval: 0.16,
  rapidFireInterval: 0.08,
  dashSpeed: 780,
  dashTime: 0.18,
  dashCooldown: 1.1,
  dashInvuln: 0.3,
  startLives: 3,
  respawnInvuln: 2.0,
  comboWindow: 4.0,
  comboMax: 8,
  nearMissRadius: 74,
  coreValue: 100,
  waveClearBonus: 250,
  magnetRadius: 260,
  powerDuration: 9,
};

export const WAVE_PATTERNS = [
  'DRIFT FIELD',
  'SPINNER RING',
  'HUNTER PAIR',
  'CROSSFIRE',
  'SPINNER STORM',
  'HUNTER PACK',
  'ASTEROID SURGE',
  'THE SWARM',
];

// Deterministic random source: the same seed always deals the same field.
// Gameplay uses a fresh seed per run; staged screenshots pin one seed.
export function makeRng(seed) {
  let a = seed >>> 0;
  if (a === 0) a = 0x9e3779b9;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickFrom(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export function clampValue(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

export function wrapAngle(angle) {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
}

export function distanceBetween(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return Math.sqrt(dx * dx + dy * dy);
}

export function formatScore(score) {
  return String(Math.max(0, Math.floor(score))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
