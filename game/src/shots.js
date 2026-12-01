// CORE DRIFT — staged screenshots. ?shot=cover|wave|gameover|power&seed=N
// builds one exact, frozen scene from a seeded source, so the same URL
// renders the same frame on every run. Shot mode never advances: the
// loop renders the staged frame and the game does not tick.

import { TUNING, VIEW_H, VIEW_W, makeRng } from './config.js';
import { createPlayer } from './player.js';
import { makeDrifter, makeHunter, makeSpinner } from './enemies.js';
import { burst } from './particles.js';

function scatterStars(state, rng) {
  state.stars = [];
  for (let i = 0; i < 170; i++) {
    state.stars.push({
      x: rng() * VIEW_W,
      y: 70 + rng() * (VIEW_H - 70),
      size: rng() < 0.85 ? 2 : 3,
      alpha: 0.35 + rng() * 0.6,
      twinkle: 0.6 + rng() * 1.8,
      colour: rng() < 0.75 ? '#cfe0ff' : '#ffe9a8',
    });
  }
}

function placeCores(state, rng, count, cx, cy, spread) {
  for (let i = 0; i < count; i++) {
    state.cores.push({
      x: cx + (rng() - 0.5) * spread,
      y: cy + (rng() - 0.5) * spread * 0.6,
      vx: 0,
      vy: 0,
      radius: 11,
      pulse: rng() * Math.PI * 2,
      life: 9,
      value: TUNING.coreValue,
    });
  }
}

function placeBullets(state, fromX, fromY, targetX, targetY, count) {
  for (let i = 0; i < count; i++) {
    const t = 0.25 + i * 0.18;
    const dx = targetX - fromX;
    const dy = targetY - fromY;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    state.bullets.push({
      x: fromX + (dx / len) * 90 * t * 3.2 + (i % 2 === 0 ? 0 : 14),
      y: fromY + (dy / len) * 90 * t * 3.2 + (i % 2 === 0 ? -10 : 10),
      vx: (dx / len) * TUNING.bulletSpeed,
      vy: (dy / len) * TUNING.bulletSpeed,
      radius: TUNING.bulletRadius,
      life: 1,
    });
  }
}

export function isShotMode(params) {
  return params.has('shot');
}

export function stageShot(state, shotName, seed) {
  const rng = makeRng(seed);
  state.mode = 'playing';
  state.now = 12;
  state.renderTime = 12;
  state.shake = 0;
  state.flash = 0;
  state.deathTimer = 0;
  state.deathCause = '';
  state.enemies = [];
  state.bullets = [];
  state.cores = [];
  state.powerups = [];
  state.particles = [];
  state.floaters = [];
  state.spawnQueue = [];
  state.waveActive = true;
  state.waveBanner = '';
  state.waveBannerTimer = 0;
  scatterStars(state, rng);

  if (shotName === 'cover') {
    state.score = 4850;
    state.best = 9200;
    state.lives = 3;
    state.wave = 2;
    state.combo = 2;
    state.comboTimer = 2.6;
    state.player = createPlayer(430, 420, 0);
    state.player.angle = -0.5;
    state.player.trail = [
      { x: 400, y: 440, age: 0.05 },
      { x: 372, y: 458, age: 0.1 },
      { x: 346, y: 474, age: 0.15 },
    ];
    state.enemies.push(makeDrifter(rng, 760, 300, 1));
    state.enemies.push(makeDrifter(rng, 950, 480, 1));
    state.enemies.push(makeDrifter(rng, 180, 220, 1));
    state.enemies.push(makeDrifter(rng, 620, 170, 1));
    state.enemies.push(makeSpinner(rng, 880, 360, 190, 1));
    state.enemies.push(makeHunter(rng, 1080, 200, 1));
    state.enemies.push(makeHunter(rng, 300, 560, 1));
    placeCores(state, rng, 5, 640, 380, 340);
    placeCores(state, rng, 2, 620, 180, 160);
    placeBullets(state, 454, 408, 760, 300, 4);
    burst(state.particles, 700, 330, '#ffd94d', 14, 160, rng);
    burst(state.particles, 880, 360, '#ff6b6b', 8, 120, rng);
    state.floaters.push({ x: 640, y: 300, text: '+100', colour: '#37f2e2', life: 1 });
  } else if (shotName === 'wave') {
    state.score = 18300;
    state.best = 18300;
    state.lives = 2;
    state.wave = 5;
    state.combo = 5;
    state.comboTimer = 3.4;
    state.waveBanner = 'WAVE 5 — SPINNER STORM';
    state.waveBannerTimer = 2.2;
    state.player = createPlayer(640, 470, 0);
    state.player.angle = -1.2;
    state.player.shield = true;
    state.player.trail = [
      { x: 620, y: 500, age: 0.05 },
      { x: 602, y: 528, age: 0.1 },
    ];
    for (let i = 0; i < 4; i++) {
      state.enemies.push(makeSpinner(rng, 640, 360, 150 + i * 55, 1.3));
    }
    state.enemies.push(makeDrifter(rng, 220, 220, 1.3));
    state.enemies.push(makeDrifter(rng, 1060, 240, 1.3));
    state.enemies.push(makeHunter(rng, 180, 540, 1.3));
    state.enemies.push(makeHunter(rng, 1100, 560, 1.3));
    placeCores(state, rng, 4, 640, 360, 300);
    placeBullets(state, 660, 450, 900, 280, 3);
    burst(state.particles, 640, 360, '#ff5da2', 18, 200, rng);
    state.floaters.push({ x: 640, y: 250, text: 'NEAR MISS +25', colour: '#ff5da2', life: 1 });
  } else if (shotName === 'gameover') {
    state.score = 24750;
    state.best = 24750;
    state.lives = 0;
    state.wave = 6;
    state.combo = 0;
    state.comboTimer = 0;
    state.mode = 'gameover';
    state.player = createPlayer(640, 380, 0);
    state.enemies.push(makeDrifter(rng, 300, 260, 1));
    state.enemies.push(makeHunter(rng, 980, 520, 1));
    state.enemies.push(makeSpinner(rng, 900, 300, 160, 1));
    placeCores(state, rng, 3, 640, 480, 260);
    burst(state.particles, 640, 380, '#ff4d5e', 26, 260, rng);
    burst(state.particles, 640, 380, '#8ef6ff', 12, 180, rng);
  } else if (shotName === 'power') {
    state.score = 9300;
    state.best = 12400;
    state.lives = 3;
    state.wave = 3;
    state.combo = 3;
    state.comboTimer = 3.1;
    state.player = createPlayer(520, 430, 0);
    state.player.angle = -0.7;
    state.player.magnetUntil = 20;
    state.player.rapidUntil = 20;
    state.player.trail = [
      { x: 492, y: 452, age: 0.05 },
      { x: 466, y: 472, age: 0.1 },
      { x: 442, y: 490, age: 0.15 },
    ];
    state.powerups.push({ x: 700, y: 330, radius: 16, kind: 'magnet', pulse: 1.2, life: 10, vy: 0 });
    state.powerups.push({ x: 880, y: 520, radius: 16, kind: 'rapid', pulse: 2.4, life: 10, vy: 0 });
    state.enemies.push(makeDrifter(rng, 820, 300, 1));
    state.enemies.push(makeSpinner(rng, 980, 400, 150, 1));
    state.enemies.push(makeHunter(rng, 240, 240, 1));
    state.enemies.push(makeHunter(rng, 1040, 180, 1));
    // A stream of cores flying toward the skiff: the magnet at work.
    for (let i = 0; i < 7; i++) {
      state.cores.push({
        x: 560 + i * 34,
        y: 400 - i * 8,
        vx: -90,
        vy: 0,
        radius: 11,
        pulse: i * 0.7,
        life: 9,
        value: TUNING.coreValue,
      });
    }
    placeBullets(state, 544, 418, 820, 300, 3);
    burst(state.particles, 780, 320, '#37f2e2', 10, 140, rng);
    state.floaters.push({ x: 700, y: 280, text: 'CORE MAGNET!', colour: '#37f2e2', life: 1 });
    state.floaters.push({ x: 560, y: 340, text: '+100', colour: '#ffd94d', life: 1 });
  } else {
    // Unknown shot name: fall back to the cover staging.
    stageShot(state, 'cover', seed);
  }
  return state;
}
