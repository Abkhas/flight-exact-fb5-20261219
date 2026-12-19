// The sky over the bay: dusk low down, storm dark on top, cloud banks layered by distance, the
// cliff of a squall wall on the horizon, and a flash of lightning that lights the whole plate
// for a few frames. Drawn before the sea and the land, so they sit against it.
import { COLORS } from './config.js';
import { horizonY } from './projection.js';

export function drawSky(ctx, camera, options = {}) {
  const { width, height } = camera;
  const horizon = horizonY(camera);
  const storm = options.storm ?? 0.3;
  const time = options.time ?? 0;
  const flash = options.flash ?? 0;

  const sky = ctx.createLinearGradient(0, 0, 0, horizon + 40);
  sky.addColorStop(0, storm > 0.5 ? COLORS.storm : COLORS.skyTop);
  sky.addColorStop(0.55, COLORS.skyDusk);
  sky.addColorStop(1, COLORS.skyHorizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, horizon + 40);

  // Cloud banks: wide soft ellipses, darker and lower as the storm closes.
  const banks = 9;
  for (let index = 0; index < banks; index += 1) {
    const depth = (index + 1) / banks;
    const y = horizon - 20 - depth * horizon * 0.75;
    const x = ((index * 313 + time * (4 + depth * 10) * (1 + storm)) % (width + 320)) - 160;
    const w = 180 + depth * 260;
    const h = 16 + depth * 34 * (0.6 + storm);
    ctx.fillStyle = `rgba(${Math.round(51 - storm * 30)}, ${Math.round(75 - storm * 40)}, ${Math.round(92 - storm * 30)}, ${0.22 + 0.3 * (1 - depth)})`;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // The squall wall: a dark cliff of rain standing on the horizon.
  if (storm > 0.05) {
    ctx.fillStyle = `rgba(22, 36, 43, ${0.35 + storm * 0.5})`;
    ctx.beginPath();
    ctx.moveTo(0, horizon + 2);
    for (let x = 0; x <= width; x += 16) {
      const top = horizon - 30 - storm * 150 - Math.sin(x * 0.013 + time * 0.4) * 22 * storm;
      ctx.lineTo(x, top);
    }
    ctx.lineTo(width, horizon + 2);
    ctx.closePath();
    ctx.fill();
  }

  if (flash > 0) {
    ctx.fillStyle = `rgba(215, 232, 255, ${flash * 0.55})`;
    ctx.fillRect(0, 0, width, horizon + 40);
  }
}

/** A lightning bolt across the upper sky; `flash` fades it out. */
export function drawLightning(ctx, camera, bolt, flash) {
  if (!bolt || flash <= 0) return;
  ctx.strokeStyle = `rgba(230, 240, 255, ${flash})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  let x = bolt.x;
  let y = bolt.y;
  ctx.moveTo(x, y);
  for (let index = 0; index < 7; index += 1) {
    x += bolt.jitter[index % bolt.jitter.length];
    y += 28 + (bolt.jitter[(index + 3) % bolt.jitter.length] % 18);
    ctx.lineTo(x, y);
  }
  ctx.stroke();
}
