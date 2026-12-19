// The sea: a perspective grid of water from the horizon to the near edge, shaded deep to
// shallow, with foam lines whose length and frequency rise with the sea state and a spray band
// under the aircraft when it is low. One style across the whole bay (see karstWorld.js for land).
import { COLORS } from './config.js';
import { horizonY } from './projection.js';
import { clamp } from './mathUtil.js';

export function drawSea(ctx, camera, options = {}) {
  const { width, height } = camera;
  const horizon = horizonY(camera);
  const seaState = options.seaState ?? 1;
  const time = options.time ?? 0;

  const sky = ctx.createLinearGradient(0, horizon, 0, height);
  sky.addColorStop(0, COLORS.seaMid);
  sky.addColorStop(0.35, COLORS.seaDeep);
  sky.addColorStop(1, '#061417');
  ctx.fillStyle = sky;
  ctx.fillRect(0, horizon, width, height - horizon);

  // Distance bands: closer rows are darker and the wave dashes longer.
  const rows = 26;
  for (let row = 0; row < rows; row += 1) {
    const t = row / rows;
    const y = horizon + (height - horizon) * Math.pow(t, 2.1);
    const nextY = horizon + (height - horizon) * Math.pow((row + 1) / rows, 2.1);
    const depth = 1 - t;
    ctx.fillStyle = `rgba(27, 80, 80, ${0.05 + depth * 0.08})`;
    ctx.fillRect(0, y, width, Math.max(1, nextY - y));
    const dash = 4 + t * 26;
    const spacing = 22 + t * 60;
    const offset = ((time * (6 + t * 20)) % spacing + spacing) % spacing;
    ctx.strokeStyle = `rgba(44, 106, 104, ${0.12 + t * 0.22})`;
    ctx.lineWidth = 0.6 + t * 1.4;
    ctx.beginPath();
    for (let x = -offset; x < width; x += spacing) {
      const wobble = Math.sin((x + row * 37 + time * 30) * 0.02) * (1 + t * 3);
      ctx.moveTo(x, y + wobble);
      ctx.lineTo(x + dash * (0.6 + seaState * 0.2), y + wobble);
    }
    ctx.stroke();
  }

  // Foam caps: more of them as the sea state rises.
  const caps = Math.floor(14 + seaState * 18);
  ctx.fillStyle = `rgba(207, 230, 226, ${0.12 + seaState * 0.05})`;
  for (let index = 0; index < caps; index += 1) {
    const t = ((index * 0.618 + time * 0.05 * (1 + seaState * 0.3)) % 1);
    const y = horizon + (height - horizon) * Math.pow(t, 2.1);
    const x = ((index * 271 + time * (10 + seaState * 8)) % (width + 80)) - 40;
    const w = 6 + t * 30;
    ctx.fillRect(x, y, w, 1 + t * 2);
  }

  // A bright line right at the horizon, and the rain haze over it.
  ctx.fillStyle = 'rgba(190, 214, 210, 0.28)';
  ctx.fillRect(0, horizon - 1, width, 1.4);
  if ((options.rain ?? 0) > 0) {
    ctx.fillStyle = `rgba(61, 90, 99, ${clamp(options.rain, 0, 1) * 0.25})`;
    ctx.fillRect(0, horizon - 40, width, 80);
  }
}
