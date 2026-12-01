// CORE DRIFT — enemies. Three kinds, each with one readable behaviour:
// Drifters tumble in straight lines, Spinners sweep in rings, Hunters chase.
// Every kind drops glowing cores when destroyed.

import { VIEW_H, VIEW_W, distanceBetween } from './config.js';

export const ENEMY_KINDS = {
  drifter: { label: 'DRIFTER', score: 50, radius: 26, hp: 1, colour: '#b8a7e8' },
  spinner: { label: 'SPINNER', score: 100, radius: 24, hp: 2, colour: '#ff6b6b' },
  hunter: { label: 'HUNTER', score: 150, radius: 20, hp: 2, colour: '#ffb03d' },
};

export function makeDrifter(rng, x, y, speedScale) {
  const angle = rng() * Math.PI * 2;
  const speed = (46 + rng() * 44) * speedScale;
  const verts = [];
  const count = 8 + Math.floor(rng() * 3);
  for (let i = 0; i < count; i++) {
    verts.push(0.72 + rng() * 0.42);
  }
  return {
    kind: 'drifter',
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: 26,
    hp: 1,
    spin: (rng() - 0.5) * 1.6,
    rotation: rng() * Math.PI * 2,
    verts,
    flash: 0,
    nearMissed: false,
    wobble: rng() * Math.PI * 2,
  };
}

export function makeSpinner(rng, cx, cy, ringRadius, speedScale) {
  const angle = rng() * Math.PI * 2;
  return {
    kind: 'spinner',
    cx,
    cy,
    ringRadius,
    angle,
    spinSpeed: (0.55 + rng() * 0.35) * speedScale * (rng() < 0.5 ? 1 : -1),
    x: cx + Math.cos(angle) * ringRadius,
    y: cy + Math.sin(angle) * ringRadius,
    vx: 0,
    vy: 0,
    radius: 24,
    hp: 2,
    rotation: 0,
    flash: 0,
    nearMissed: false,
    wobble: rng() * Math.PI * 2,
  };
}

export function makeHunter(rng, x, y, speedScale) {
  return {
    kind: 'hunter',
    x,
    y,
    vx: 0,
    vy: 0,
    radius: 20,
    hp: 2,
    speed: (118 + rng() * 42) * speedScale,
    rotation: 0,
    flash: 0,
    nearMissed: false,
    wobble: rng() * Math.PI * 2,
    lungeTimer: 1.4 + rng(),
  };
}

function edgeSpawn(rng) {
  const side = Math.floor(rng() * 4);
  if (side === 0) return { x: rng() * VIEW_W, y: 90 };
  if (side === 1) return { x: rng() * VIEW_W, y: VIEW_H - 20 };
  if (side === 2) return { x: 20, y: 90 + rng() * (VIEW_H - 110) };
  return { x: VIEW_W - 20, y: 90 + rng() * (VIEW_H - 110) };
}

export function spawnEnemyForWave(rng, kind, wave, speedScale) {
  const at = edgeSpawn(rng);
  if (kind === 'drifter') return makeDrifter(rng, at.x, at.y, speedScale);
  if (kind === 'hunter') return makeHunter(rng, at.x, at.y, speedScale);
  return makeSpinner(rng, VIEW_W / 2, VIEW_H / 2 + 40, 130 + wave * 22 + rng() * 60, speedScale);
}

export function updateEnemy(enemy, dt, player, now) {
  enemy.flash = Math.max(0, enemy.flash - dt);
  enemy.wobble += dt * 2;
  if (enemy.kind === 'drifter') {
    enemy.x += enemy.vx * dt;
    enemy.y += enemy.vy * dt;
    enemy.rotation += enemy.spin * dt;
    if (enemy.x < -50) enemy.x = VIEW_W + 40;
    if (enemy.x > VIEW_W + 50) enemy.x = -40;
    if (enemy.y < 40) enemy.y = VIEW_H + 40;
    if (enemy.y > VIEW_H + 50) enemy.y = 40;
  } else if (enemy.kind === 'spinner') {
    enemy.angle += enemy.spinSpeed * dt;
    enemy.x = enemy.cx + Math.cos(enemy.angle) * enemy.ringRadius;
    enemy.y = enemy.cy + Math.sin(enemy.angle) * enemy.ringRadius;
    enemy.rotation += enemy.spinSpeed * 2.4 * dt;
    enemy.cx += Math.sin(now * 0.4 + enemy.wobble) * 6 * dt;
  } else if (enemy.kind === 'hunter') {
    enemy.lungeTimer -= dt;
    const dist = distanceBetween(enemy.x, enemy.y, player.x, player.y) || 1;
    const want = enemy.lungeTimer <= 0 ? enemy.speed * 2.1 : enemy.speed;
    if (enemy.lungeTimer <= 0 && dist < 320) enemy.lungeTimer = 1.4;
    enemy.vx += ((player.x - enemy.x) / dist) * want * 2.2 * dt;
    enemy.vy += ((player.y - enemy.y) / dist) * want * 2.2 * dt;
    const speed = Math.sqrt(enemy.vx * enemy.vx + enemy.vy * enemy.vy);
    if (speed > want) {
      enemy.vx = (enemy.vx / speed) * want;
      enemy.vy = (enemy.vy / speed) * want;
    }
    enemy.x += enemy.vx * dt;
    enemy.y += enemy.vy * dt;
    enemy.rotation = Math.atan2(enemy.vy, enemy.vx);
    enemy.x = Math.max(16, Math.min(VIEW_W - 16, enemy.x));
    enemy.y = Math.max(80, Math.min(VIEW_H - 16, enemy.y));
  }
}

export function enemyLabel(kind) {
  return ENEMY_KINDS[kind].label;
}

export function enemyScore(kind) {
  return ENEMY_KINDS[kind].score;
}
