// CORE DRIFT — particles, pickups and floating score text.
// Particles are pure decoration; cores and power-ups are the economy:
// cores pay the combo, power-ups change how the skiff plays.

import { TUNING, VIEW_H, VIEW_W } from './config.js';

export function burst(particles, x, y, colour, count, speed, rng) {
  const rand = rng || Math.random;
  for (let i = 0; i < count; i++) {
    const angle = rand() * Math.PI * 2;
    const v = speed * (0.3 + rand() * 0.9);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      life: 0.45 + rand() * 0.4,
      maxLife: 0.85,
      size: 2 + rand() * 4,
      colour,
    });
  }
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - 2.2 * dt;
    p.vy *= 1 - 2.2 * dt;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

export function addFloater(floaters, x, y, text, colour) {
  floaters.push({ x, y, text, colour, life: 1.1 });
}

export function updateFloaters(floaters, dt) {
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i];
    f.y -= 42 * dt;
    f.life -= dt;
    if (f.life <= 0) floaters.splice(i, 1);
  }
}

export function spawnCore(cores, x, y, rng) {
  const angle = rng() * Math.PI * 2;
  const speed = 40 + rng() * 70;
  cores.push({
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: 11,
    pulse: rng() * Math.PI * 2,
    life: 9,
    value: TUNING.coreValue,
  });
}

export function spawnPowerup(powerups, x, y, kind, rng) {
  powerups.push({
    x,
    y,
    radius: 16,
    kind,
    pulse: rng ? rng() * Math.PI * 2 : 0,
    life: 10,
    vy: 18,
  });
}

export function powerupLabel(kind) {
  if (kind === 'shield') return 'SHIELD';
  if (kind === 'rapid') return 'RAPID FIRE';
  return 'CORE MAGNET';
}

export function powerupColour(kind) {
  if (kind === 'shield') return '#5ec8ff';
  if (kind === 'rapid') return '#ffe45e';
  return '#37f2e2';
}

export function updatePickups(state, dt, rng) {
  for (let i = state.cores.length - 1; i >= 0; i--) {
    const core = state.cores[i];
    core.pulse += dt * 5;
    core.life -= dt;
    const magnet = state.now < state.player.magnetUntil;
    const dx = state.player.x - core.x;
    const dy = state.player.y - core.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    if (magnet && dist < TUNING.magnetRadius) {
      core.vx += (dx / dist) * 620 * dt;
      core.vy += (dy / dist) * 620 * dt;
    } else {
      core.vx *= 1 - 1.6 * dt;
      core.vy *= 1 - 1.6 * dt;
    }
    core.x += core.vx * dt;
    core.y += core.vy * dt;
    if (core.life <= 0) state.cores.splice(i, 1);
  }
  for (let i = state.powerups.length - 1; i >= 0; i--) {
    const p = state.powerups[i];
    p.pulse += dt * 4;
    p.life -= dt;
    p.y += p.vy * dt;
    if (p.y > VIEW_H - 30) p.y = VIEW_H - 30;
    if (p.life <= 0) state.powerups.splice(i, 1);
  }
  void rng;
  void VIEW_W;
}
