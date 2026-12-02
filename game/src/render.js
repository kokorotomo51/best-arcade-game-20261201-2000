// Everything the eye sees: the arena, the lantern, the keeper, the shades,
// the feedback, the HUD and the four screens. The renderer never changes a
// rule; it only paints the session it is handed, scaled from the fixed
// 1280x720 logical field to whatever window the game is in.

import { FIELD, FONT, KEEPER, LANTERN, PALETTE, SHADE } from './config.js';
import { KIND_ARC, KIND_DRIFT, KIND_SPIRAL, KIND_WALL } from './shades.js';
import { pulseRadius, rechargeFraction } from './keeper.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const SHADE_COLORS = {
  [KIND_DRIFT]: PALETTE.shadeDrift,
  [KIND_ARC]: PALETTE.shadeArc,
  [KIND_WALL]: PALETTE.shadeWall,
  [KIND_SPIRAL]: PALETTE.shadeSpiral,
};

/** A fixed starfield, dealt once from a fixed seed so every run paints the same sky. */
const STARS = (() => {
  const random = createRandom(20261201);
  const stars = [];
  for (let i = 0; i < 130; i += 1) {
    stars.push({
      x: random.range(0, FIELD.width),
      y: random.range(0, FIELD.height),
      size: random.range(0.6, 2.2),
      twinkle: random.range(0, Math.PI * 2),
    });
  }
  return stars;
})();

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth || FIELD.width;
    const height = canvas.clientHeight || FIELD.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    offsetX = (canvas.width - FIELD.width * scale) / 2;
    offsetY = (canvas.height - FIELD.height * scale) / 2;
  }

  resize();
  window.addEventListener('resize', resize);

  function frame(time, draw) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    // A shake that decays in the session, felt on every breach.
    const shake = draw.shake ?? 0;
    if (shake > 0) {
      const mag = shake * 7;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }
    draw.paint(ctx, time);
  }

  return { canvas, ctx, frame };
}

function drawBackground(ctx, time) {
  const gradient = ctx.createRadialGradient(
    LANTERN.x, LANTERN.y, 60, LANTERN.x, LANTERN.y, 720,
  );
  gradient.addColorStop(0, PALETTE.backdropEdge);
  gradient.addColorStop(1, PALETTE.backdrop);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.5;
  for (let x = 80; x < FIELD.width; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, FIELD.height);
    ctx.stroke();
  }
  for (let y = 80; y < FIELD.height; y += 80) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(FIELD.width, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = PALETTE.star;
  for (const star of STARS) {
    ctx.globalAlpha = 0.35 + 0.35 * Math.sin(time * 1.4 + star.twinkle);
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

function drawFlame(ctx, x, y, size, color, flicker) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.bezierCurveTo(size * 0.72, -size * 0.25, size * 0.45, size * 0.7, 0, size * 0.85);
  ctx.bezierCurveTo(-size * 0.45, size * 0.7, -size * 0.72, -size * 0.25, 0, -size);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.beginPath();
  ctx.arc(size * 0.12 * flicker, size * 0.25, size * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLantern(ctx, time, flames) {
  const flicker = 1 + 0.06 * Math.sin(time * 7.3) + 0.04 * Math.sin(time * 13.1);
  const glow = ctx.createRadialGradient(LANTERN.x, LANTERN.y, 10, LANTERN.x, LANTERN.y, LANTERN.glow * flicker);
  glow.addColorStop(0, 'rgba(255, 179, 71, 0.5)');
  glow.addColorStop(0.5, 'rgba(255, 157, 46, 0.18)');
  glow.addColorStop(1, 'rgba(255, 157, 46, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(LANTERN.x - LANTERN.glow, LANTERN.y - LANTERN.glow, LANTERN.glow * 2, LANTERN.glow * 2);
  // The lantern's cage: a ring and four posts around the light.
  ctx.strokeStyle = PALETTE.lanternGlow;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(LANTERN.x, LANTERN.y, LANTERN.core, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#241a33';
  ctx.beginPath();
  ctx.arc(LANTERN.x, LANTERN.y, LANTERN.core - 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.lanternCore;
  ctx.beginPath();
  ctx.arc(LANTERN.x, LANTERN.y, 20 * flicker, 0, Math.PI * 2);
  ctx.fill();
  // One flame per life still burning, dimmed where a flame is lost.
  for (let i = 0; i < 3; i += 1) {
    const angle = -Math.PI / 2 + (i - 1) * 0.7;
    const fx = LANTERN.x + Math.cos(angle) * 33;
    const fy = LANTERN.y + Math.sin(angle) * 33 - 4;
    if (i < flames) drawFlame(ctx, fx, fy, 11, PALETTE.flame, Math.sin(time * 9 + i));
    else drawFlame(ctx, fx, fy, 11, PALETTE.flameLost, 0);
  }
}

function drawShade(ctx, shade) {
  const color = SHADE_COLORS[shade.kind] ?? PALETTE.shadeDrift;
  ctx.save();
  ctx.translate(shade.x, shade.y);
  ctx.rotate(shade.angle);
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 16;
  const r = SHADE.radius;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.8, 0);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.8, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.beginPath();
  ctx.arc(-r * 0.22, -r * 0.22, r * 0.26, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawKeeper(ctx, keeper, time) {
  const radius = pulseRadius(keeper);
  if (radius > 0) {
    ctx.strokeStyle = PALETTE.pulse;
    ctx.globalAlpha = 0.9 * (1 - radius / KEEPER.pulseRadius) + 0.25;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(keeper.x, keeper.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.14 * (1 - radius / KEEPER.pulseRadius);
    ctx.fillStyle = PALETTE.pulse;
    ctx.beginPath();
    ctx.arc(keeper.x, keeper.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  const bob = Math.sin(time * 5) * 2;
  const glow = ctx.createRadialGradient(keeper.x, keeper.y + bob, 2, keeper.x, keeper.y + bob, 46);
  glow.addColorStop(0, 'rgba(77, 232, 224, 0.55)');
  glow.addColorStop(1, 'rgba(77, 232, 224, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(keeper.x - 46, keeper.y + bob - 46, 92, 92);
  ctx.fillStyle = PALETTE.keeper;
  ctx.shadowColor = PALETTE.keeper;
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.arc(keeper.x, keeper.y + bob, KEEPER.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.keeperCore;
  ctx.beginPath();
  ctx.arc(keeper.x, keeper.y + bob, 6, 0, Math.PI * 2);
  ctx.fill();
  // The recharge arc: a full ring means the next pulse is ready.
  const frac = rechargeFraction(keeper);
  ctx.strokeStyle = frac >= 1 ? '#eafffd' : 'rgba(234, 255, 253, 0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(keeper.x, keeper.y + bob, KEEPER.radius + 7, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
  ctx.stroke();
}

function drawParticles(ctx, particles) {
  for (const item of particles.rings) {
    const grown = item.age / item.life;
    ctx.strokeStyle = item.color;
    ctx.globalAlpha = 0.8 * (1 - grown);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(item.x, item.y, item.maxRadius * grown, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const spark of particles.sparks) {
    ctx.globalAlpha = 1 - spark.age / spark.life;
    ctx.fillStyle = spark.color;
    ctx.fillRect(spark.x - spark.size / 2, spark.y - spark.size / 2, spark.size, spark.size);
  }
  ctx.globalAlpha = 1;
  ctx.font = `700 22px ${FONT}`;
  ctx.textAlign = 'center';
  for (const item of particles.texts) {
    ctx.globalAlpha = 1 - item.age / item.life;
    ctx.fillStyle = item.color;
    ctx.fillText(item.text, item.x, item.y);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, session, best) {
  ctx.fillStyle = 'rgba(10, 7, 26, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, 64);
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'left';
  ctx.font = `700 26px ${FONT}`;
  ctx.fillText(`WAVE ${Math.max(1, session.waves.wave)}`, 28, 42);
  ctx.textAlign = 'center';
  ctx.font = `800 34px ${FONT}`;
  ctx.fillText(session.score.toLocaleString('en-US'), FIELD.width / 2, 44);
  ctx.font = `600 15px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('SCORE', FIELD.width / 2, 62);
  // Lives: flames in the top-right corner.
  for (let i = 0; i < 3; i += 1) {
    const x = FIELD.width - 40 - i * 36;
    if (i < session.flames) drawFlame(ctx, x, 34, 13, PALETTE.flame, 0);
    else drawFlame(ctx, x, 34, 13, PALETTE.flameLost, 0);
  }
  if (session.bestCombo >= 3) {
    ctx.textAlign = 'center';
    ctx.font = `800 20px ${FONT}`;
    ctx.fillStyle = PALETTE.brave;
    ctx.fillText(`BEST COMBO x${session.bestCombo}`, FIELD.width / 2, 92);
  }
  void best;
}

function drawBanner(ctx, session) {
  if (!session.banner) return;
  // A quick fade-in; the session clears the banner after its moment.
  ctx.globalAlpha = Math.min(1, session.bannerAge / 0.2);
  ctx.textAlign = 'center';
  ctx.font = `800 44px ${FONT}`;
  ctx.fillStyle = session.banner.tone === 'danger' ? PALETTE.danger : PALETTE.text;
  ctx.shadowColor = ctx.fillStyle;
  ctx.shadowBlur = 18;
  ctx.fillText(session.banner.text, FIELD.width / 2, 150);
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

function drawTitle(ctx, best) {
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.lanternGlow;
  ctx.font = `800 76px ${FONT}`;
  ctx.shadowColor = PALETTE.lanternGlow;
  ctx.shadowBlur = 26;
  ctx.fillText('LANTERNKEEP', FIELD.width / 2, 184);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 26px ${FONT}`;
  ctx.fillText('Hold the light. Break the shades before they reach it.', FIELD.width / 2, 232);
  ctx.font = `500 21px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Move with WASD or the arrow keys. Pulse with SPACE or a click.', FIELD.width / 2, 272);
  ctx.fillText('A shade broken close to the lantern is worth five times as much.', FIELD.width / 2, 302);
  if (best > 0) {
    ctx.fillStyle = PALETTE.brave;
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText(`BEST  ${best.toLocaleString('en-US')}`, FIELD.width / 2, 350);
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 30px ${FONT}`;
  ctx.fillText('SPACE / CLICK — BEGIN', FIELD.width / 2, 452);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(10, 7, 26, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 54px ${FONT}`;
  ctx.fillText('PAUSED', FIELD.width / 2, 350);
  ctx.font = `600 22px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('P / ESC / CLICK — KEEP PLAYING', FIELD.width / 2, 394);
}

function drawGameOver(ctx, session, best) {
  ctx.fillStyle = 'rgba(10, 7, 26, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, FIELD.width / 2 - 320, 168, 640, 384);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.danger;
  ctx.font = `800 46px ${FONT}`;
  ctx.fillText('THE LANTERN FADES', FIELD.width / 2, 238);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 20px ${FONT}`;
  ctx.fillText('Three shades broke through. The night takes the light.', FIELD.width / 2, 274);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 20px ${FONT}`;
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 330);
  ctx.font = `800 58px ${FONT}`;
  ctx.fillText(session.score.toLocaleString('en-US'), FIELD.width / 2, 392);
  ctx.font = `600 21px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`WAVE ${Math.max(1, session.waves.wave)}   ·   BEST ${best.toLocaleString('en-US')}`, FIELD.width / 2, 434);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 26px ${FONT}`;
  ctx.fillText('SPACE / CLICK — PLAY AGAIN', FIELD.width / 2, 500);
}

/** Paint one frame of the named screen over the session. */
export function drawScene(renderer, session, screen, best, time) {
  renderer.frame(time, {
    shake: session.shake,
    paint(ctx, t) {
      drawBackground(ctx, t);
      drawLantern(ctx, t, session.flames);
      for (const shade of session.shades.list) drawShade(ctx, shade);
      if (screen !== SCREEN_TITLE) drawKeeper(ctx, session.keeper, t);
      drawParticles(ctx, session.particles);
      if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(ctx, session, best);
      if (screen === SCREEN_PLAY) drawBanner(ctx, session);
      if (screen === SCREEN_TITLE) drawTitle(ctx, best);
      if (screen === SCREEN_PAUSED) drawPaused(ctx);
      if (screen === SCREEN_OVER) drawGameOver(ctx, session, best);
    },
  });
}
