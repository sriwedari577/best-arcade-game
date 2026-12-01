// CORE DRIFT — the game loop and the rules that bind the pieces:
// scoring, collisions, near misses, death and restart. This file owns
// the state object; the other modules each own one part of the game.

import { COLOURS, TUNING, VIEW_H, VIEW_W, distanceBetween, formatScore, makeRng } from './config.js';
import { createInput, clearPressed, isDown, wasPressed, wantsFire } from './input.js';
import { createPlayer, resetPlayer, updatePlayer, playerIsDashing } from './player.js';
import { enemyLabel, enemyScore, updateEnemy } from './enemies.js';
import { startWave, updateWaveDirector, waveIsCleared } from './waves.js';
import { addFloater, burst, spawnCore, spawnPowerup, updateFloaters, updateParticles, updatePickups } from './particles.js';
import { renderGame } from './render.js';
import { isShotMode, stageShot } from './shots.js';
import {
  playCore,
  playGameOver,
  playHit,
  playNearMiss,
  playPower,
  playUi,
  playWaveClear,
  startMusic,
  stopMusic,
  toggleMute,
  unlockAudio,
} from './audio.js';

const BEST_KEY = 'core-drift-best';

function loadBest() {
  try {
    const raw = window.localStorage.getItem(BEST_KEY);
    return raw === null ? 0 : Math.max(0, parseInt(raw, 10) || 0);
  } catch {
    return 0;
  }
}

function saveBest(best) {
  try {
    window.localStorage.setItem(BEST_KEY, String(best));
  } catch {
    // Storage unavailable (private mode, blocked): the best score just
    // does not persist. The game plays on regardless.
  }
}

export function createState() {
  const rng = makeRng((Math.random() * 2147483647) | 0);
  const stars = [];
  for (let i = 0; i < 170; i++) {
    stars.push({
      x: rng() * VIEW_W,
      y: 70 + rng() * (VIEW_H - 70),
      size: rng() < 0.85 ? 2 : 3,
      alpha: 0.35 + rng() * 0.6,
      twinkle: 0.6 + rng() * 1.8,
      colour: rng() < 0.75 ? '#cfe0ff' : '#ffe9a8',
    });
  }
  return {
    mode: 'title',
    now: 0,
    renderTime: 0,
    rng,
    stars,
    player: createPlayer(VIEW_W / 2, VIEW_H / 2 + 60, 0),
    bullets: [],
    enemies: [],
    cores: [],
    powerups: [],
    particles: [],
    floaters: [],
    spawnQueue: [],
    spawnTimer: 0,
    waveActive: false,
    betweenWaves: 0,
    waveClearedAt: 0,
    score: 0,
    best: loadBest(),
    lives: TUNING.startLives,
    wave: 1,
    combo: 0,
    comboTimer: 0,
    shake: 0,
    flash: 0,
    deathTimer: 0,
    deathCause: '',
    waveBanner: '',
    waveBannerTimer: 0,
    runSeed: 0,
  };
}

function startRun(state) {
  state.rng = makeRng((Math.random() * 2147483647) | 0);
  state.score = 0;
  state.lives = TUNING.startLives;
  state.combo = 0;
  state.comboTimer = 0;
  state.bullets = [];
  state.enemies = [];
  state.cores = [];
  state.powerups = [];
  state.particles = [];
  state.floaters = [];
  state.shake = 0;
  state.flash = 0;
  state.deathTimer = 0;
  state.deathCause = '';
  resetPlayer(state.player, VIEW_W / 2, VIEW_H / 2 + 60, TUNING.respawnInvuln);
  state.mode = 'playing';
  startWave(state, 1);
  startMusic();
}

function scoreMultiplier(state) {
  return 1 + Math.min(state.combo, TUNING.comboMax) * 0.5;
}

function addScore(state, base, x, y, label) {
  const gained = Math.round(base * scoreMultiplier(state));
  state.score += gained;
  if (x !== undefined) addFloater(state.floaters, x, y, `${label || ''}+${gained}`.trim(), COLOURS.scoreGold);
  return gained;
}

function killEnemy(state, enemy, byDash) {
  const idx = state.enemies.indexOf(enemy);
  if (idx >= 0) state.enemies.splice(idx, 1);
  const base = enemyScore(enemy.kind) * (byDash ? 2 : 1);
  addScore(state, base, enemy.x, enemy.y - 20, '');
  burst(state.particles, enemy.x, enemy.y, enemy.kind === 'spinner' ? '#ff6b6b' : enemy.kind === 'hunter' ? '#ffb03d' : '#b8a7e8', 16, 240);
  spawnCore(state.cores, enemy.x, enemy.y, state.rng);
  if (state.rng() < 0.55) spawnCore(state.cores, enemy.x + 18, enemy.y + 10, state.rng);
  if (state.wave >= 2 && state.rng() < 0.14) {
    const kinds = ['shield', 'rapid', 'magnet'];
    spawnPowerup(state.powerups, enemy.x, enemy.y, kinds[Math.floor(state.rng() * kinds.length)], state.rng);
  }
  playHit();
}

function hitPlayer(state, enemy) {
  const player = state.player;
  if (player.shield) {
    player.shield = false;
    player.invuln = Math.max(player.invuln, 1.0);
    burst(state.particles, player.x, player.y, COLOURS.shield, 20, 260);
    addFloater(state.floaters, player.x, player.y - 30, 'SHIELD DOWN', COLOURS.shield);
    const idx = state.enemies.indexOf(enemy);
    if (idx >= 0) state.enemies.splice(idx, 1);
    burst(state.particles, enemy.x, enemy.y, '#5ec8ff', 12, 200);
    playHit();
    return;
  }
  state.lives -= 1;
  state.combo = 0;
  state.comboTimer = 0;
  state.deathCause = `HIT BY ${enemyLabel(enemy.kind)}`;
  state.deathTimer = 2.2;
  state.flash = 1;
  state.shake = 1;
  burst(state.particles, player.x, player.y, '#ff4d5e', 26, 280);
  burst(state.particles, player.x, player.y, '#8ef6ff', 14, 200);
  playHit();
  const idx = state.enemies.indexOf(enemy);
  if (idx >= 0) state.enemies.splice(idx, 1);
  if (state.lives <= 0) {
    state.mode = 'gameover';
    if (state.score > state.best) {
      state.best = state.score;
      saveBest(state.best);
    }
    stopMusic();
    playGameOver();
    return;
  }
  resetPlayer(player, VIEW_W / 2, VIEW_H / 2 + 60, TUNING.respawnInvuln);
}

function updatePlaying(state, input, dt, spawnBullet) {
  const player = state.player;
  updatePlayer(player, input, dt, state.now, spawnBullet);

  for (let i = state.bullets.length - 1; i >= 0; i--) {
    const b = state.bullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.x < -20 || b.x > VIEW_W + 20 || b.y < 50 || b.y > VIEW_H + 20) {
      state.bullets.splice(i, 1);
    }
  }

  for (const enemy of state.enemies) updateEnemy(enemy, dt, player, state.now);

  // Bullets vs enemies.
  for (let i = state.bullets.length - 1; i >= 0; i--) {
    const b = state.bullets[i];
    let spent = false;
    for (const enemy of [...state.enemies]) {
      if (distanceBetween(b.x, b.y, enemy.x, enemy.y) < enemy.radius + b.radius) {
        enemy.hp -= 1;
        enemy.flash = 0.12;
        spent = true;
        if (enemy.hp <= 0) killEnemy(state, enemy, false);
        break;
      }
    }
    if (spent) state.bullets.splice(i, 1);
  }

  // Near misses and collisions with the skiff.
  for (const enemy of [...state.enemies]) {
    const dist = distanceBetween(player.x, player.y, enemy.x, enemy.y);
    if (dist > TUNING.nearMissRadius + 50) enemy.nearMissed = false;
    if (dist < TUNING.nearMissRadius && !enemy.nearMissed && dist > enemy.radius + player.radius) {
      enemy.nearMissed = true;
      if (state.combo < TUNING.comboMax) state.combo += 1;
      state.comboTimer = TUNING.comboWindow;
      addScore(state, 25, player.x, player.y - 34, 'NEAR MISS ');
      playNearMiss();
    }
    if (dist < enemy.radius + player.radius - 4 && player.invuln <= 0) {
      if (playerIsDashing(player)) {
        killEnemy(state, enemy, true);
        player.dashKills += 1;
        addFloater(state.floaters, enemy.x, enemy.y - 30, 'DASH KILL x2', COLOURS.coreCyan);
      } else {
        hitPlayer(state, enemy);
        if (state.mode !== 'playing') return;
      }
    }
  }

  // Cores.
  for (let i = state.cores.length - 1; i >= 0; i--) {
    const core = state.cores[i];
    if (distanceBetween(player.x, player.y, core.x, core.y) < player.radius + core.radius + 4) {
      state.cores.splice(i, 1);
      if (state.combo < TUNING.comboMax) state.combo += 1;
      state.comboTimer = TUNING.comboWindow;
      addScore(state, core.value, core.x, core.y - 16, '');
      burst(state.particles, core.x, core.y, COLOURS.coreCyan, 8, 120);
      playCore();
    }
  }

  // Power-ups.
  for (let i = state.powerups.length - 1; i >= 0; i--) {
    const p = state.powerups[i];
    if (distanceBetween(player.x, player.y, p.x, p.y) < player.radius + p.radius + 4) {
      state.powerups.splice(i, 1);
      if (p.kind === 'shield') player.shield = true;
      if (p.kind === 'rapid') player.rapidUntil = state.now + TUNING.powerDuration;
      if (p.kind === 'magnet') player.magnetUntil = state.now + TUNING.powerDuration;
      addFloater(state.floaters, p.x, p.y - 26, `${p.kind.toUpperCase()}!`, '#7dff9a');
      burst(state.particles, p.x, p.y, '#7dff9a', 12, 160);
      playPower();
    }
  }

  updatePickups(state, dt, state.rng);
  updateParticles(state.particles, dt);
  updateFloaters(state.floaters, dt);
  updateWaveDirector(state, dt, state.rng);

  if (waveIsCleared(state)) {
    state.betweenWaves -= dt;
    if (state.betweenWaves <= 0) {
      const bonus = TUNING.waveClearBonus * state.wave;
      state.score += bonus;
      addFloater(state.floaters, VIEW_W / 2, 260, `WAVE CLEAR +${bonus}`, COLOURS.scoreGold);
      playWaveClear();
      startWave(state, state.wave + 1);
    }
  }

  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 0;
  }
  state.deathTimer = Math.max(0, state.deathTimer - dt);
  state.waveBannerTimer = Math.max(0, state.waveBannerTimer - dt);
  state.flash = Math.max(0, state.flash - dt * 2.2);
  state.shake = Math.max(0, state.shake - dt * 2.4);
}

export function bootGame() {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const state = createState();
  const input = createInput(canvas);
  const params = new URLSearchParams(window.location.search);
  const shotName = params.get('shot');
  const probe = params.has('probe');

  window.__coreDrift = {
    state,
    startRun: () => startRun(state),
    version: 'core-drift-1',
  };

  function spawnBullet(x, y, dx, dy) {
    state.bullets.push({ x, y, vx: dx * TUNING.bulletSpeed, vy: dy * TUNING.bulletSpeed, radius: TUNING.bulletRadius, life: 1.1 });
    if (probe) state.probeShots = (state.probeShots || 0) + 1;
  }

  if (shotName) {
    const seed = parseInt(params.get('seed') || '7', 10) || 7;
    stageShot(state, shotName, seed);
    // Frozen frame: render the staged scene every frame, never tick it.
    const renderFrozen = () => {
      renderGame(ctx, state);
      requestAnimationFrame(renderFrozen);
    };
    renderFrozen();
    return { state, input };
  }

  if (probe) {
    // Headless self-check: start, fly right and fire, then report state.
    // Inputs are re-asserted every frame: a headless window blur clears
    // them, which would otherwise make the probe report a frozen game.
    startRun(state);
    input.mouseX = VIEW_W - 200;
    input.mouseY = 300;
    state.probeShots = 0;
    state.probeMaxX = state.player.x;
    const probeEl = document.createElement('div');
    probeEl.id = 'probe-result';
    probeEl.style.display = 'none';
    document.body.appendChild(probeEl);
    window.setTimeout(() => {
      probeEl.textContent = `PROBE mode=${state.mode} score=${state.score} wave=${state.wave} enemies=${state.enemies.length} bullets=${state.bullets.length} lives=${state.lives} x=${Math.round(state.player.x)} maxX=${Math.round(state.probeMaxX)} shots=${state.probeShots} cores=${state.cores.length}`;
      document.title = probeEl.textContent;
    }, 3000);
  }

  let last = performance.now();
  function frame(nowMs) {
    requestAnimationFrame(frame);
    let dt = (nowMs - last) / 1000;
    last = nowMs;
    if (dt > 0.05) dt = 0.05;
    if (dt <= 0) return;

    // Global keys, handled before the world ticks.
    if (probe) {
      input.keys.add('KeyD');
      input.mouseDown = true;
    }
    if (wasPressed(input, 'KeyM')) {
      const mutedNow = toggleMute();
      // Unmuting mid-run used to leave the music silent until the next
      // run: restart it here when the game is actually playing.
      if (!mutedNow && state.mode === 'playing') startMusic();
    }
    if (wasPressed(input, 'KeyP') && (state.mode === 'playing' || state.mode === 'paused')) {
      state.mode = state.mode === 'playing' ? 'paused' : 'playing';
      if (state.mode === 'paused') stopMusic();
      else startMusic();
      playUi();
    }
    if (wasPressed(input, 'KeyR') && state.mode !== 'title') {
      startRun(state);
      playUi();
    }
    if (state.mode === 'title' && (wasPressed(input, 'Enter', 'Space') || input.justClicked)) {
      unlockAudio();
      startRun(state);
      playUi();
    }
    if (state.mode === 'gameover' && wasPressed(input, 'Enter')) {
      startRun(state);
      playUi();
    }
    if (state.mode === 'playing') {
      state.now += dt;
      state.renderTime = state.now;
      updatePlaying(state, input, dt, spawnBullet);
      if (probe) state.probeMaxX = Math.max(state.probeMaxX || 0, state.player.x);
    } else {
      state.renderTime += dt;
      updateParticles(state.particles, dt);
      updateFloaters(state.floaters, dt);
      // The hit flash and shake used to freeze at full strength on the
      // game-over screen (nothing decayed them outside updatePlaying),
      // leaving the whole screen red-tinted for good. Fade them here.
      state.flash = Math.max(0, state.flash - dt * 2.2);
      state.shake = Math.max(0, state.shake - dt * 2.4);
      if (state.mode === 'title') {
        // Idle drift behind the title screen.
        for (const enemy of state.enemies) updateEnemy(enemy, dt, state.player, state.renderTime);
      }
    }
    clearPressed(input);
    renderGame(ctx, state);
    void wantsFire;
    void isDown;
  }

  // A few drifters drifting behind the title screen.
  const titleRng = makeRng(1234);
  for (let i = 0; i < 5; i++) {
    const e = { kind: 'drifter', x: 120 + i * 220, y: 140 + (i % 2) * 320, vx: 18 + i * 6, vy: 10, radius: 26, hp: 1, spin: 0.4, rotation: i, verts: [0.9, 1.1, 0.8, 1.05, 0.9, 1.0, 0.85, 1.1], flash: 0, nearMissed: false, wobble: i };
    void titleRng;
    state.enemies.push(e);
  }

  canvas.addEventListener('mousedown', () => {
    unlockAudio();
    if (state.mode === 'title') {
      startRun(state);
      playUi();
    }
  });
  requestAnimationFrame(frame);
  return { state, input };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootGame);
} else {
  bootGame();
}

export { formatScore };
