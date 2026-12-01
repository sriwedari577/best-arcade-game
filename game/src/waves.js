// CORE DRIFT — waves. Each wave is one readable pattern: the director
// queues its enemies, drips them in, and calls the wave clear when the
// queue and the field are both empty. Later waves are faster and denser.

import { VIEW_H, VIEW_W, WAVE_PATTERNS } from './config.js';
import { spawnEnemyForWave } from './enemies.js';

export function waveName(wave) {
  return WAVE_PATTERNS[(wave - 1) % WAVE_PATTERNS.length];
}

export function buildWaveQueue(wave) {
  const queue = [];
  const pattern = (wave - 1) % WAVE_PATTERNS.length;
  const drifters = 3 + wave;
  const spinners = wave >= 2 ? Math.min(6, wave) : 0;
  const hunters = wave >= 3 ? Math.min(5, wave - 1) : 0;
  if (pattern === 0) {
    for (let i = 0; i < drifters + 2; i++) queue.push('drifter');
  } else if (pattern === 1) {
    for (let i = 0; i < spinners + 1; i++) queue.push('spinner');
    for (let i = 0; i < Math.ceil(drifters / 2); i++) queue.push('drifter');
  } else if (pattern === 2) {
    for (let i = 0; i < hunters; i++) queue.push('hunter');
    for (let i = 0; i < drifters; i++) queue.push('drifter');
  } else if (pattern === 3) {
    for (let i = 0; i < drifters; i++) queue.push('drifter');
    for (let i = 0; i < spinners; i++) queue.push('spinner');
    for (let i = 0; i < hunters; i++) queue.push('hunter');
  } else if (pattern === 4) {
    for (let i = 0; i < spinners + 2; i++) queue.push('spinner');
    for (let i = 0; i < 2; i++) queue.push('drifter');
  } else if (pattern === 5) {
    for (let i = 0; i < hunters + 1; i++) queue.push('hunter');
    for (let i = 0; i < spinners; i++) queue.push('spinner');
  } else if (pattern === 6) {
    for (let i = 0; i < drifters + 4; i++) queue.push('drifter');
  } else {
    for (let i = 0; i < drifters; i++) queue.push('drifter');
    for (let i = 0; i < spinners; i++) queue.push('spinner');
    for (let i = 0; i < hunters; i++) queue.push('hunter');
  }
  return queue;
}

export function speedScaleForWave(wave) {
  return 1 + (wave - 1) * 0.09;
}

export function startWave(state, wave) {
  state.wave = wave;
  state.spawnQueue = buildWaveQueue(wave);
  state.spawnTimer = 0.4;
  state.waveBanner = `WAVE ${wave} — ${waveName(wave)}`;
  state.waveBannerTimer = 2.2;
  state.betweenWaves = 0;
  state.waveActive = true;
}

export function updateWaveDirector(state, dt, rng) {
  if (!state.waveActive) return;
  if (state.spawnQueue.length > 0) {
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      const kind = state.spawnQueue.shift();
      const spawned = spawnEnemyForWave(rng, kind, state.wave, speedScaleForWave(state.wave));
      // Never spawn on top of the skiff: edge spawns can land within
      // collision range of a player hugging the edge, an unavoidable
      // hit with no invulnerability mid-run. Spinners ride a wide ring
      // around the centre, so they are already clear of the player.
      if (spawned.kind !== 'spinner') {
        const dx = spawned.x - state.player.x;
        const dy = spawned.y - state.player.y;
        if (dx * dx + dy * dy < 150 * 150) {
          const corners = [
            { x: 20, y: 100 },
            { x: VIEW_W - 20, y: 100 },
            { x: 20, y: VIEW_H - 20 },
            { x: VIEW_W - 20, y: VIEW_H - 20 },
          ];
          let best = corners[0];
          let bestDist = -1;
          for (const corner of corners) {
            const cx = corner.x - state.player.x;
            const cy = corner.y - state.player.y;
            const dist = cx * cx + cy * cy;
            if (dist > bestDist) {
              bestDist = dist;
              best = corner;
            }
          }
          spawned.x = best.x;
          spawned.y = best.y;
        }
      }
      state.enemies.push(spawned);
      state.spawnTimer = Math.max(0.35, 0.9 - state.wave * 0.05);
    }
    return;
  }
  if (state.enemies.length === 0) {
    state.waveActive = false;
    state.betweenWaves = 2.4;
    state.waveClearedAt = state.now;
  }
}

export function waveIsCleared(state) {
  return !state.waveActive && state.spawnQueue.length === 0 && state.enemies.length === 0;
}
