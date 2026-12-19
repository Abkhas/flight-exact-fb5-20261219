// The aircraft: Linh's rescue flying boat (HaiAu07), a hull, a parasol-ish high wing, two
// floats, a tail, and the mission kit on the cabin roof. Drawn in the chase view from behind
// with its attitude (bank, pitch), its control surfaces moving with the stick, the prop disc
// turning with the throttle, navigation lights, and the rescue rescuees visible in the cabin.
import { COLORS } from './config.js';
import { clamp } from './mathUtil.js';

function shade(hex, factor) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp(Math.round(((n >> 16) & 255) * factor), 0, 255);
  const g = clamp(Math.round(((n >> 8) & 255) * factor), 0, 255);
  const b = clamp(Math.round((n & 255) * factor), 0, 255);
  return `rgb(${r}, ${g}, ${b})`;
}

/**
 * Draw the flying boat centred at (x, y) at `scale` pixels per metre, banked by `bank` degrees
 * and pitched by `pitch` degrees, seen from behind and above.
 * options: { throttle, gear, flaps, damage, rescuees, time, propAngle }
 */
export function drawAircraft(ctx, x, y, scale, bank, pitch, options = {}) {
  const throttle = options.throttle ?? 0;
  const time = options.time ?? 0;
  const span = 12.5 * scale;
  const length = 10 * scale;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((bank * Math.PI) / 180);
  // Pitch: the tail rises and the nose drops when pitched down, seen from behind.
  const pitchShift = (pitch / 14) * length * 0.18;
  ctx.translate(0, pitchShift);

  const hull = '#e8e4d6';
  const accent = COLORS.rescue;

  // Shadow on the water/air, offset by altitude light.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, length * 0.55, span * 0.42, length * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wing (high, seen from behind: a wide bar over the hull).
  const wingY = -length * 0.18;
  const wingGrad = ctx.createLinearGradient(-span / 2, wingY, span / 2, wingY);
  wingGrad.addColorStop(0, shade(hull, 0.72));
  wingGrad.addColorStop(0.5, hull);
  wingGrad.addColorStop(1, shade(hull, 0.72));
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(-span / 2, wingY);
  ctx.lineTo(-span * 0.4, wingY - span * 0.045);
  ctx.lineTo(span * 0.4, wingY - span * 0.045);
  ctx.lineTo(span / 2, wingY);
  ctx.lineTo(span * 0.36, wingY + span * 0.035);
  ctx.lineTo(-span * 0.36, wingY + span * 0.035);
  ctx.closePath();
  ctx.fill();

  // Ailerons: one up, one down with the bank.
  const aileron = (bank / 55) * span * 0.02;
  ctx.fillStyle = shade(hull, 0.55);
  ctx.fillRect(-span * 0.34, wingY + span * 0.035 - aileron, span * 0.16, span * 0.012);
  ctx.fillRect(span * 0.18, wingY + span * 0.035 + aileron, span * 0.16, span * 0.012);

  // Floats: two struts and two small pontoons below the wing.
  for (const side of [-1, 1]) {
    const fx = side * span * 0.32;
    ctx.strokeStyle = shade(hull, 0.5);
    ctx.lineWidth = Math.max(1, scale * 0.12);
    ctx.beginPath();
    ctx.moveTo(fx, wingY + span * 0.02);
    ctx.lineTo(fx, length * 0.3);
    ctx.stroke();
    ctx.fillStyle = shade(hull, 0.82);
    ctx.beginPath();
    ctx.ellipse(fx, length * 0.34, scale * 0.9, scale * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hull: a rounded boat body, wide at the cabin, pointed at the nose.
  const hullGrad = ctx.createLinearGradient(0, -length * 0.3, 0, length * 0.5);
  hullGrad.addColorStop(0, shade(hull, 1.05));
  hullGrad.addColorStop(0.6, hull);
  hullGrad.addColorStop(1, shade(hull, 0.7));
  ctx.fillStyle = hullGrad;
  ctx.beginPath();
  ctx.moveTo(0, -length * 0.36);
  ctx.bezierCurveTo(span * 0.16, -length * 0.2, span * 0.2, length * 0.1, span * 0.1, length * 0.46);
  ctx.lineTo(-span * 0.1, length * 0.46);
  ctx.bezierCurveTo(-span * 0.2, length * 0.1, -span * 0.16, -length * 0.2, 0, -length * 0.36);
  ctx.closePath();
  ctx.fill();

  // The red band the rescue boat wears, and the cabin windows.
  ctx.fillStyle = accent;
  ctx.fillRect(-span * 0.2, length * 0.08, span * 0.4, length * 0.05);
  ctx.fillStyle = 'rgba(18, 32, 38, 0.9)';
  for (let index = 0; index < 3; index += 1) {
    ctx.fillRect(-span * 0.11 + index * span * 0.09, -length * 0.12, span * 0.06, length * 0.045);
  }

  // Rescuees in the cabin: little heads in the windows, one per rescued person.
  const rescuees = Math.min(3, options.rescuees ?? 0);
  ctx.fillStyle = '#c99a72';
  for (let index = 0; index < rescuees; index += 1) {
    ctx.beginPath();
    ctx.arc(-span * 0.08 + index * span * 0.09, -length * 0.1, Math.max(1, scale * 0.16), 0, Math.PI * 2);
    ctx.fill();
  }

  // Tail: fin and stabiliser, the elevator moving with pitch.
  const tailY = length * 0.4;
  ctx.fillStyle = shade(hull, 0.95);
  ctx.beginPath();
  ctx.moveTo(0, tailY);
  ctx.lineTo(-span * 0.02, tailY - length * 0.16);
  ctx.lineTo(span * 0.06, tailY - length * 0.14);
  ctx.lineTo(span * 0.01, tailY);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-span * 0.16, tailY - length * 0.02, span * 0.32, length * 0.018);
  ctx.fillStyle = shade(hull, 0.55);
  const elevator = (pitch / 14) * length * 0.02;
  ctx.fillRect(-span * 0.16, tailY - length * 0.02 + elevator, span * 0.32, length * 0.012);

  // Prop: the disc while turning, blades when slow.
  const propX = 0;
  const propY = -length * 0.38;
  if (throttle > 0.08) {
    ctx.fillStyle = `rgba(210, 220, 214, ${0.08 + throttle * 0.18})`;
    ctx.beginPath();
    ctx.ellipse(propX, propY, scale * 0.9, scale * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const angle = options.propAngle ?? time * (4 + throttle * 30);
  ctx.strokeStyle = 'rgba(40, 44, 40, 0.8)';
  ctx.lineWidth = Math.max(1, scale * 0.1);
  ctx.beginPath();
  ctx.moveTo(propX - Math.cos(angle) * scale * 0.85, propY - Math.sin(angle) * scale * 0.14);
  ctx.lineTo(propX + Math.cos(angle) * scale * 0.85, propY + Math.sin(angle) * scale * 0.14);
  ctx.stroke();

  // Navigation lights: red left, green right, blinking white at the tail.
  ctx.fillStyle = '#e2543c';
  ctx.beginPath();
  ctx.arc(-span / 2, wingY, Math.max(1, scale * 0.12), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5fc27e';
  ctx.beginPath();
  ctx.arc(span / 2, wingY, Math.max(1, scale * 0.12), 0, Math.PI * 2);
  ctx.fill();
  if (Math.sin(time * 4) > 0.2) {
    ctx.fillStyle = '#eef2ec';
    ctx.beginPath();
    ctx.arc(0, tailY - length * 0.16, Math.max(0.8, scale * 0.09), 0, Math.PI * 2);
    ctx.fill();
  }

  // Damage: smoke from the engine compartment as health drops.
  const damage = options.damage ?? 0;
  if (damage > 0) {
    for (let index = 0; index < 5; index += 1) {
      const t = (time * 0.6 + index * 0.2) % 1;
      ctx.fillStyle = `rgba(40, 36, 34, ${(1 - t) * 0.35 * damage})`;
      ctx.beginPath();
      ctx.arc(propX + Math.sin(t * 9 + index) * scale * 0.5, propY - t * length * 0.5, scale * (0.2 + t * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Flaps: the trailing edge drops when they are set.
  if (options.flaps > 0) {
    ctx.fillStyle = shade(hull, 0.6);
    ctx.fillRect(-span * 0.3, wingY + span * 0.05, span * 0.24, span * 0.014 * options.flaps);
    ctx.fillRect(span * 0.06, wingY + span * 0.05, span * 0.24, span * 0.014 * options.flaps);
  }

  ctx.restore();
}

/** A small side-profile of the boat for the board and the debrief cards. */
export function drawAircraftProfile(ctx, x, y, scale, colour = COLORS.rescue) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#e8e4d6';
  ctx.beginPath();
  ctx.moveTo(-5 * scale, 0);
  ctx.quadraticCurveTo(0, 1.6 * scale, 5 * scale, 0.4 * scale);
  ctx.lineTo(4.6 * scale, 0);
  ctx.lineTo(-4.6 * scale, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = colour;
  ctx.fillRect(-1.6 * scale, -0.5 * scale, 3.2 * scale, 0.5 * scale);
  ctx.fillRect(-4.2 * scale, -0.9 * scale, 8 * scale, 0.25 * scale);
  ctx.fillStyle = 'rgba(20, 30, 30, 0.8)';
  ctx.fillRect(-0.8 * scale, -0.4 * scale, 1.6 * scale, 0.35 * scale);
  ctx.restore();
}
