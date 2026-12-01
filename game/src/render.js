// CORE DRIFT — rendering. Every sprite is drawn from shapes, nothing is
// loaded: the skiff, the three enemy kinds, cores and the whole HUD are
// canvas paths and text, so a screenshot is always a render of this code.

import { COLOURS, TUNING, VIEW_H, VIEW_W, formatScore } from './config.js';
import { powerupColour, powerupLabel } from './particles.js';

const FONT = '"Trebuchet MS", Verdana, Geneva, sans-serif';

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-11, -5, -7, -14, 0, -7);
  ctx.bezierCurveTo(7, -14, 11, -5, 0, 5);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = '#ff5d73';
    ctx.fill();
    ctx.strokeStyle = '#ffd7de';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

function drawStarfield(ctx, state) {
  const t = state.renderTime;
  for (const star of state.stars) {
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * star.twinkle + star.x));
    ctx.globalAlpha = star.alpha * tw;
    ctx.fillStyle = star.colour;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

function drawBackground(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, COLOURS.spaceTop);
  grad.addColorStop(1, COLOURS.spaceBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = COLOURS.nebulaA;
  ctx.beginPath();
  ctx.ellipse(240, 190, 300, 130, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLOURS.nebulaB;
  ctx.beginPath();
  ctx.ellipse(1020, 540, 340, 150, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  drawStarfield(ctx, state);
  ctx.save();
  ctx.strokeStyle = COLOURS.grid;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1;
  for (let x = 80; x < VIEW_W; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, 70);
    ctx.lineTo(x, VIEW_H);
    ctx.stroke();
  }
  for (let y = 150; y < VIEW_H; y += 80) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW_W, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCore(ctx, core) {
  const pulse = 1 + 0.18 * Math.sin(core.pulse);
  ctx.save();
  ctx.translate(core.x, core.y);
  ctx.rotate(core.pulse * 0.35);
  ctx.shadowColor = COLOURS.coreCyan;
  ctx.shadowBlur = 16;
  ctx.fillStyle = COLOURS.coreCyan;
  const r = core.radius * pulse;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.72, 0);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.72, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.45);
  ctx.lineTo(r * 0.32, 0);
  ctx.lineTo(0, r * 0.45);
  ctx.lineTo(-r * 0.32, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPowerup(ctx, p) {
  const colour = powerupColour(p.kind);
  const pulse = 1 + 0.15 * Math.sin(p.pulse);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.shadowColor = colour;
  ctx.shadowBlur = 18;
  ctx.strokeStyle = colour;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = colour;
  ctx.font = `700 20px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const glyph = p.kind === 'shield' ? 'S' : p.kind === 'rapid' ? 'R' : 'M';
  ctx.fillText(glyph, 0, 1);
  ctx.font = `700 13px ${FONT}`;
  ctx.fillText(powerupLabel(p.kind), 0, p.radius + 16);
  ctx.restore();
}

function drawDrifter(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.rotation);
  ctx.beginPath();
  for (let i = 0; i < e.verts.length; i++) {
    const a = (i / e.verts.length) * Math.PI * 2;
    const r = e.radius * e.verts[i];
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = e.flash > 0 ? '#ffffff' : '#4a3f78';
  ctx.fill();
  ctx.strokeStyle = COLOURS.drifter;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#d9ccff';
  ctx.beginPath();
  ctx.arc(-e.radius * 0.3, -e.radius * 0.25, 5, 0, Math.PI * 2);
  ctx.arc(e.radius * 0.35, e.radius * 0.3, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSpinner(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.rotation);
  ctx.strokeStyle = COLOURS.spinner;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 8, Math.sin(a) * 8);
    ctx.lineTo(Math.cos(a) * e.radius, Math.sin(a) * e.radius);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(Math.cos(a) * e.radius, Math.sin(a) * e.radius, 7, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = e.flash > 0 ? '#ffffff' : '#ff8a8a';
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5e0f0f';
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHunter(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.rotation);
  ctx.fillStyle = e.flash > 0 ? '#ffffff' : '#7a3d00';
  ctx.strokeStyle = COLOURS.hunter;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(24, 0);
  ctx.lineTo(-14, -14);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-14, 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffe9c4';
  ctx.beginPath();
  ctx.arc(6, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEnemy(ctx, e) {
  if (e.kind === 'drifter') drawDrifter(ctx, e);
  else if (e.kind === 'spinner') drawSpinner(ctx, e);
  else drawHunter(ctx, e);
}

function drawPlayer(ctx, player, now) {
  // One save for the blink dim, matched by one restore at the end: the
  // previous bare restore popped the caller's save when not blinking,
  // dropping the shake transform for the particles drawn afterwards.
  const blinkDim = player.invuln > 0 && Math.floor(now * 12) % 2 === 0 && player.dashTime <= 0;
  if (blinkDim) {
    ctx.save();
    ctx.globalAlpha = 0.45;
  }
  ctx.save();
  ctx.translate(player.x, player.y);
  // Engine trail.
  for (let i = 0; i < player.trail.length; i++) {
    const point = player.trail[i];
    const alpha = Math.max(0, 0.5 - i * 0.035 - point.age * 0.4);
    if (alpha <= 0) continue;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = COLOURS.playerTrim;
    ctx.beginPath();
    ctx.arc(point.x - player.x, point.y - player.y, 7 - i * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.rotate(player.angle);
  if (player.thrusting || player.dashTime > 0) {
    const flame = 16 + Math.sin(now * 40) * 5 + (player.dashTime > 0 ? 12 : 0);
    ctx.fillStyle = '#ffb03d';
    ctx.beginPath();
    ctx.moveTo(-16, -7);
    ctx.lineTo(-16 - flame, 0);
    ctx.lineTo(-16, 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.moveTo(-16, -3.5);
    ctx.lineTo(-16 - flame * 0.55, 0);
    ctx.lineTo(-16, 3.5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.shadowColor = COLOURS.playerHull;
  ctx.shadowBlur = player.dashTime > 0 ? 26 : 12;
  ctx.fillStyle = '#0e3a52';
  ctx.strokeStyle = COLOURS.playerHull;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(26, 0);
  ctx.lineTo(-14, -15);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-14, 15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLOURS.playerTrim;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-8, -8);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-8, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#eaffff';
  ctx.beginPath();
  ctx.arc(6, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (player.shield) {
    ctx.save();
    ctx.strokeStyle = COLOURS.shield;
    ctx.globalAlpha = 0.75 + 0.25 * Math.sin(now * 6);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius + 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if (blinkDim) ctx.restore();
}

function drawHud(ctx, state) {
  const now = state.now;
  ctx.save();
  ctx.fillStyle = COLOURS.hudBar;
  ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(0, 64, VIEW_W, 2);

  // Lives / credits, top-left corner.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < TUNING.startLives; i++) {
    drawHeart(ctx, 34 + i * 34, 24, 20, i < state.lives);
  }
  ctx.fillStyle = COLOURS.hudDim;
  ctx.font = `700 13px ${FONT}`;
  ctx.fillText('CREDITS', 28, 50);

  // Score, big and top-centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.hudDim;
  ctx.font = `700 14px ${FONT}`;
  ctx.fillText('SCORE', VIEW_W / 2, 16);
  ctx.fillStyle = COLOURS.scoreGold;
  ctx.font = `800 34px ${FONT}`;
  ctx.fillText(formatScore(state.score), VIEW_W / 2, 42);

  // Wave, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLOURS.hudDim;
  ctx.font = `700 14px ${FONT}`;
  ctx.fillText('WAVE', VIEW_W - 28, 16);
  ctx.fillStyle = COLOURS.hudText;
  ctx.font = `800 34px ${FONT}`;
  ctx.fillText(String(state.wave), VIEW_W - 28, 42);

  // Combo meter under the score.
  if (state.combo > 0) {
    const frac = Math.max(0, state.comboTimer / TUNING.comboWindow);
    const cx = VIEW_W / 2;
    ctx.textAlign = 'center';
    ctx.fillStyle = COLOURS.comboPink;
    ctx.font = `800 20px ${FONT}`;
    ctx.fillText(`COMBO x${state.combo + 1}`, cx, 84);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(cx - 70, 96, 140, 7);
    ctx.fillStyle = COLOURS.comboPink;
    ctx.fillRect(cx - 70, 96, 140 * frac, 7);
  }

  // Active power-ups, bottom-right, one line each: Rapid Fire used to
  // hide Core Magnet when both were running, so the HUD contradicted
  // the pickups on screen. Only while playing: on the game-over screen
  // these lines showed dimmed through the overlay.
  if (state.mode === 'playing') {
    const powers = [];
    if (state.player.shield) powers.push('SHIELD');
    if (now < state.player.rapidUntil) {
      powers.push(`RAPID FIRE  ${Math.max(0, state.player.rapidUntil - now).toFixed(0)}s`);
    }
    if (now < state.player.magnetUntil) {
      powers.push(`CORE MAGNET  ${Math.max(0, state.player.magnetUntil - now).toFixed(0)}s`);
    }
    ctx.textAlign = 'right';
    ctx.fillStyle = COLOURS.good;
    ctx.font = `800 20px ${FONT}`;
    powers.forEach((label, i) => {
      ctx.fillText(`★ ${label}`, VIEW_W - 24, VIEW_H - 28 - i * 26);
    });
  }

  // Dash readiness, bottom-left, plus the controls hint: playing only,
  // so they do not show dimmed through the game-over overlay.
  if (state.mode === 'playing') {
    ctx.textAlign = 'left';
    const dashReady = state.player.dashCooldown <= 0;
    ctx.fillStyle = dashReady ? COLOURS.coreCyan : COLOURS.hudDim;
    ctx.font = `800 18px ${FONT}`;
    ctx.fillText(dashReady ? 'DASH READY  [SHIFT]' : 'DASH CHARGING…', 24, VIEW_H - 28);
    ctx.fillStyle = COLOURS.hudDim;
    ctx.font = `700 14px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('WASD MOVE  •  MOUSE AIM  •  CLICK / SPACE FIRE  •  SHIFT DASH  •  P PAUSE  •  R RESTART', VIEW_W / 2, VIEW_H - 26);
  }
  ctx.restore();

  // Death cause line, centred under the action: playing only. Its
  // timer freezes on game over (the world stops ticking), so it used
  // to ghost through the GAME OVER overlay along with the wave banner.
  if (state.mode === 'playing' && state.deathTimer > 0 && state.deathCause) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = COLOURS.danger;
    ctx.font = `800 30px ${FONT}`;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 5;
    ctx.strokeText(state.deathCause, VIEW_W / 2, 150);
    ctx.fillText(state.deathCause, VIEW_W / 2, 150);
    ctx.restore();
  }

  // Wave banner: playing only, for the same frozen-timer reason.
  if (state.mode === 'playing' && state.waveBannerTimer > 0 && state.waveBanner) {
    const alpha = Math.min(1, state.waveBannerTimer);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.fillStyle = COLOURS.hudText;
    ctx.font = `800 44px ${FONT}`;
    ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.lineWidth = 6;
    ctx.strokeText(state.waveBanner, VIEW_W / 2, 220);
    ctx.fillText(state.waveBanner, VIEW_W / 2, 220);
    ctx.restore();
  }
}

function drawTitle(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(3, 6, 22, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.coreCyan;
  ctx.font = `800 92px ${FONT}`;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 8;
  ctx.strokeText('CORE DRIFT', VIEW_W / 2, 218);
  ctx.fillText('CORE DRIFT', VIEW_W / 2, 218);
  ctx.fillStyle = COLOURS.scoreGold;
  ctx.font = `700 26px ${FONT}`;
  ctx.fillText('SALVAGE THE FIELD. CHAIN THE RISK. DON’T GET CLIPPED.', VIEW_W / 2, 268);
  ctx.fillStyle = COLOURS.hudText;
  ctx.font = `700 21px ${FONT}`;
  ctx.fillText('WASD / ARROWS — fly      MOUSE — aim      CLICK / SPACE — fire', VIEW_W / 2, 340);
  ctx.fillText('SHIFT — dash through danger      P — pause      R — instant restart', VIEW_W / 2, 372);
  ctx.fillStyle = COLOURS.hudDim;
  ctx.font = `700 19px ${FONT}`;
  ctx.fillText('Collect glowing cores. Near misses build your combo. Dash kills pay double.', VIEW_W / 2, 412);
  const pulse = 0.7 + 0.3 * Math.sin(state.renderTime * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 30px ${FONT}`;
  ctx.fillText('CLICK OR PRESS ENTER TO START', VIEW_W / 2, 486);
  ctx.globalAlpha = 1;
  if (state.best > 0) {
    ctx.fillStyle = COLOURS.scoreGold;
    ctx.font = `800 22px ${FONT}`;
    ctx.fillText(`BEST SCORE  ${formatScore(state.best)}`, VIEW_W / 2, 540);
  }
  ctx.restore();
}

function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(3, 6, 22, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.hudText;
  ctx.font = `800 64px ${FONT}`;
  ctx.fillText('PAUSED', VIEW_W / 2, 330);
  ctx.font = `700 24px ${FONT}`;
  ctx.fillText('Press P to resume  •  R to restart', VIEW_W / 2, 384);
  ctx.restore();
}

function drawGameOver(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 2, 10, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.danger;
  ctx.font = `800 84px ${FONT}`;
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.lineWidth = 8;
  ctx.strokeText('GAME OVER', VIEW_W / 2, 250);
  ctx.fillText('GAME OVER', VIEW_W / 2, 250);
  ctx.fillStyle = COLOURS.hudDim;
  ctx.font = `700 22px ${FONT}`;
  ctx.fillText('FINAL SCORE', VIEW_W / 2, 330);
  ctx.fillStyle = COLOURS.scoreGold;
  ctx.font = `800 58px ${FONT}`;
  ctx.fillText(formatScore(state.score), VIEW_W / 2, 392);
  ctx.fillStyle = COLOURS.hudText;
  ctx.font = `700 24px ${FONT}`;
  ctx.fillText(`BEST  ${formatScore(state.best)}      WAVE REACHED  ${state.wave}`, VIEW_W / 2, 448);
  const pulse = 0.85 + 0.15 * Math.sin(state.renderTime * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 30px ${FONT}`;
  ctx.fillText('PRESS R TO PLAY AGAIN', VIEW_W / 2, 520);
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function renderGame(ctx, state) {
  ctx.save();
  if (state.shake > 0) {
    const mag = state.shake * 10;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  drawBackground(ctx, state);
  for (const core of state.cores) drawCore(ctx, core);
  for (const p of state.powerups) drawPowerup(ctx, p);
  for (const enemy of state.enemies) drawEnemy(ctx, enemy);
  ctx.save();
  ctx.fillStyle = COLOURS.bullet;
  ctx.shadowColor = COLOURS.bullet;
  ctx.shadowBlur = 10;
  for (const b of state.bullets) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLOURS.bullet;
  }
  ctx.restore();
  if (state.mode === 'playing' || state.mode === 'paused') {
    drawPlayer(ctx, state.player, state.now);
  }
  ctx.save();
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.save();
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.min(1, f.life);
    ctx.fillStyle = f.colour;
    ctx.font = `800 22px ${FONT}`;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 4;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255, 60, 80, ${state.flash * 0.45})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  ctx.restore();

  if (state.mode === 'playing' || state.mode === 'paused' || state.mode === 'gameover') {
    drawHud(ctx, state);
  }
  if (state.mode === 'title') drawTitle(ctx, state);
  if (state.mode === 'paused') drawPaused(ctx);
  if (state.mode === 'gameover') drawGameOver(ctx, state);
}
