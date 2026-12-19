// The analogue dial: a brass ring, a dark face, printed ticks and numbers, a red arc for the
// limit, and a needle centred on the value. One function draws the airspeed, altitude, heading,
// vertical speed and engine gauges, so every instrument in the panel is drawn flown, in the
// same hand, at the same scale.
import { COLORS, FONT } from './config.js';

function polar(cx, cy, r, angle) {
  return { x: cx + Math.sin(angle) * r, y: cy - Math.cos(angle) * r };
}

/**
 * Draw one dial.
 * spec: { x, y, r, value, min, max, major, minor, label, unit, needle, arcFrom, arcTo, redFrom,
 *         text, textAt, ticks, clockwise }
 */
export function drawDial(ctx, spec) {
  const { x, y, r, value, min, max } = spec;
  const major = spec.major ?? 1;
  const minor = spec.minor ?? 0.5;
  const startAngle = spec.startAngle ?? (-Math.PI * 1.25);
  const sweep = spec.sweep ?? Math.PI * 1.5;
  const frac = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const angle = startAngle + frac * sweep;

  // Bezel.
  const bezel = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.2, x, y, r);
  bezel.addColorStop(0, '#e0b878');
  bezel.addColorStop(0.55, COLORS.brass);
  bezel.addColorStop(1, COLORS.brassDark);
  ctx.fillStyle = bezel;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  // Face.
  ctx.fillStyle = COLORS.face;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.86, 0, Math.PI * 2);
  ctx.fill();

  // Ticks.
  for (let mark = min; mark <= max + 1e-9; mark += minor) {
    const a = startAngle + ((mark - min) / (max - min)) * sweep;
    const isMajor = Math.abs(mark / major - Math.round(mark / major)) < 1e-6;
    const inner = polar(x, y, r * (isMajor ? 0.62 : 0.7), a);
    const outer = polar(x, y, r * 0.8, a);
    ctx.strokeStyle = isMajor ? COLORS.ink : 'rgba(232, 224, 200, 0.45)';
    ctx.lineWidth = isMajor ? 1.6 : 0.8;
    ctx.beginPath();
    ctx.moveTo(inner.x, inner.y);
    ctx.lineTo(outer.x, outer.y);
    ctx.stroke();
    if (isMajor && spec.ticks !== false) {
      const label = polar(x, y, r * 0.48, a);
      ctx.fillStyle = COLORS.ink;
      ctx.font = `${Math.max(6, r * 0.14)}px ${FONT.mono}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const shown = Math.abs(mark) >= 1000 ? `${Math.round(mark / 100) / 10}k` : `${Math.round(mark)}`;
      ctx.fillText(shown, label.x, label.y);
    }
  }

  // Red arc and the green band.
  if (spec.redFrom !== undefined) {
    ctx.strokeStyle = COLORS.red;
    ctx.lineWidth = Math.max(1.5, r * 0.05);
    const a0 = startAngle + ((spec.redFrom - min) / (max - min)) * sweep;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.78, a0 - Math.PI / 2, startAngle + sweep - Math.PI / 2);
    ctx.stroke();
  }
  if (spec.greenFrom !== undefined && spec.greenTo !== undefined) {
    ctx.strokeStyle = COLORS.green;
    ctx.lineWidth = Math.max(1.5, r * 0.05);
    const a0 = startAngle + ((spec.greenFrom - min) / (max - min)) * sweep;
    const a1 = startAngle + ((spec.greenTo - min) / (max - min)) * sweep;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.78, a0 - Math.PI / 2, a1 - Math.PI / 2);
    ctx.stroke();
  }
  if (spec.amberFrom !== undefined) {
    ctx.strokeStyle = COLORS.amber;
    ctx.lineWidth = Math.max(1.5, r * 0.05);
    const a0 = startAngle + ((spec.amberFrom - min) / (max - min)) * sweep;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.78, a0 - Math.PI / 2, startAngle + sweep - Math.PI / 2);
    ctx.stroke();
  }

  // Label and unit.
  ctx.fillStyle = 'rgba(232, 224, 200, 0.75)';
  ctx.font = `${Math.max(6, r * 0.13)}px ${FONT.mono}`;
  ctx.textAlign = 'center';
  ctx.fillText(spec.label ?? '', x, y + r * 0.28);
  if (spec.unit) {
    ctx.font = `${Math.max(5, r * 0.1)}px ${FONT.mono}`;
    ctx.fillText(spec.unit, x, y + r * 0.42);
  }

  // Needle.
  if (spec.needle !== false) {
    const tip = polar(x, y, r * 0.66, angle);
    const back = polar(x, y, -r * 0.16, angle);
    const left = polar(x, y, r * 0.06, angle - Math.PI / 2);
    const right = polar(x, y, r * 0.06, angle + Math.PI / 2);
    ctx.fillStyle = spec.needleColor ?? COLORS.amber;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.lineTo(left.x, left.y);
    ctx.lineTo(back.x, back.y);
    ctx.lineTo(right.x, right.y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = COLORS.brassDark;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.08, 0, Math.PI * 2);
    ctx.fill();
  }

  // A digital readout under the face, for the exact number.
  if (spec.text !== undefined) {
    ctx.fillStyle = 'rgba(10, 14, 12, 0.85)';
    ctx.fillRect(x - r * 0.32, y + r * 0.5, r * 0.64, r * 0.2);
    ctx.fillStyle = COLORS.amber;
    ctx.font = `${Math.max(6, r * 0.15)}px ${FONT.mono}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(spec.text, x, y + r * 0.6);
  }
  ctx.textBaseline = 'alphabetic';
}

/** A straight glass tube with a ball, for the slip indicator. */
export function drawBallTube(ctx, x, y, width, height, ball) {
  ctx.fillStyle = 'rgba(10, 14, 12, 0.9)';
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, height / 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.brass;
  ctx.lineWidth = 1;
  ctx.stroke();
  const centre = x + width / 2;
  ctx.strokeStyle = 'rgba(232, 224, 200, 0.5)';
  ctx.beginPath();
  ctx.moveTo(centre - 2, y + height * 0.2);
  ctx.lineTo(centre + 2, y + height * 0.2);
  ctx.moveTo(centre - 2, y + height * 0.8);
  ctx.lineTo(centre + 2, y + height * 0.8);
  ctx.stroke();
  const bx = centre + ball * (width / 2 - height * 0.45);
  const grad = ctx.createRadialGradient(bx - height * 0.15, y + height * 0.35, 1, bx, y + height / 2, height * 0.42);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(1, '#9aa39a');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(bx, y + height / 2, height * 0.4, 0, Math.PI * 2);
  ctx.fill();
}

/** The four PAPI lights as a row of lamps on the glareshield. */
export function drawPapiLamps(ctx, x, y, lamps) {
  for (let index = 0; index < 4; index += 1) {
    const lit = index < lamps.white ? 1 : 0;
    ctx.fillStyle = lit ? '#f4f6ea' : COLORS.red;
    ctx.beginPath();
    ctx.arc(x + index * 9, y, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
}
