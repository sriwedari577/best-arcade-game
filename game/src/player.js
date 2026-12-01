// CORE DRIFT — the salvage skiff. Movement, aiming, firing, dashing and
// the trail it leaves behind. Collisions and scoring live in main.js.

import { TUNING, VIEW_H, VIEW_W, clampValue } from './config.js';
import { moveVector, wantsDash, wantsFire } from './input.js';
import { playDash, playShoot } from './audio.js';

export function createPlayer(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: TUNING.playerRadius,
    fireCooldown: 0,
    dashTime: 0,
    dashCooldown: 0,
    invuln: 0,
    shield: false,
    rapidUntil: 0,
    magnetUntil: 0,
    dashDirectionX: 0,
    dashDirectionY: -1,
    trail: [],
    thrusting: false,
    dashKills: 0,
  };
}

export function resetPlayer(player, x, y, invulnSeconds) {
  player.x = x;
  player.y = y;
  player.vx = 0;
  player.vy = 0;
  player.angle = -Math.PI / 2;
  player.fireCooldown = 0;
  player.dashTime = 0;
  player.dashCooldown = 0;
  player.invuln = invulnSeconds;
  player.shield = false;
  player.rapidUntil = 0;
  player.magnetUntil = 0;
  player.trail.length = 0;
  player.dashKills = 0;
}

export function updatePlayer(player, input, dt, now, spawnBullet) {
  const move = moveVector(input);
  player.thrusting = move.x !== 0 || move.y !== 0;

  // Aim at the mouse: the skiff's nose always tracks the cursor.
  player.angle = Math.atan2(input.mouseY - player.y, input.mouseX - player.x);

  if (wantsDash(input) && player.dashCooldown <= 0 && player.dashTime <= 0) {
    const dx = move.x !== 0 || move.y !== 0 ? move.x : Math.cos(player.angle);
    const dy = move.x !== 0 || move.y !== 0 ? move.y : Math.sin(player.angle);
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    player.dashDirectionX = dx / len;
    player.dashDirectionY = dy / len;
    player.dashTime = TUNING.dashTime;
    player.dashCooldown = TUNING.dashCooldown;
    player.invuln = Math.max(player.invuln, TUNING.dashInvuln);
    playDash();
  }

  if (player.dashTime > 0) {
    player.dashTime -= dt;
    player.vx = player.dashDirectionX * TUNING.dashSpeed;
    player.vy = player.dashDirectionY * TUNING.dashSpeed;
  } else {
    player.vx += move.x * TUNING.playerThrust * dt;
    player.vy += move.y * TUNING.playerThrust * dt;
    const drag = Math.max(0, 1 - TUNING.playerDrag * dt);
    player.vx *= drag;
    player.vy *= drag;
    const speed = Math.sqrt(player.vx * player.vx + player.vy * player.vy);
    if (speed > TUNING.playerMaxSpeed) {
      player.vx = (player.vx / speed) * TUNING.playerMaxSpeed;
      player.vy = (player.vy / speed) * TUNING.playerMaxSpeed;
    }
  }

  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.x = clampValue(player.x, 28, VIEW_W - 28);
  player.y = clampValue(player.y, 78, VIEW_H - 28);
  if (player.x === 28 || player.x === VIEW_W - 28) player.vx = 0;
  if (player.y === 78 || player.y === VIEW_H - 28) player.vy = 0;

  player.fireCooldown -= dt;
  player.dashCooldown -= dt;
  player.invuln -= dt;

  // Fire a bolt from the nose toward the mouse.
  if (wantsFire(input) && player.fireCooldown <= 0) {
    const rapid = now < player.rapidUntil;
    player.fireCooldown = rapid ? TUNING.rapidFireInterval : TUNING.fireInterval;
    const noseX = player.x + Math.cos(player.angle) * 24;
    const noseY = player.y + Math.sin(player.angle) * 24;
    spawnBullet(noseX, noseY, Math.cos(player.angle), Math.sin(player.angle));
    player.vx -= Math.cos(player.angle) * 14;
    player.vy -= Math.sin(player.angle) * 14;
    playShoot();
  }

  player.trail.unshift({ x: player.x, y: player.y, age: 0 });
  if (player.trail.length > 14) player.trail.pop();
  for (const point of player.trail) point.age += dt;
}

export function playerIsDashing(player) {
  return player.dashTime > 0;
}

export function playerHasPower(player, now) {
  if (player.shield) return 'SHIELD';
  if (now < player.rapidUntil) return 'RAPID FIRE';
  if (now < player.magnetUntil) return 'CORE MAGNET';
  return null;
}
