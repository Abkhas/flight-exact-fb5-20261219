// Rain and spray: rain streaks blown by the wind across the view, heavier inside a squall
// wall, and spray thrown up by the hull when it skips or lands. Screen space, seeded, so a
// screenshot is repeatable.
import { createRandom } from './seededRandom.js';
import { clamp } from './mathUtil.js';

export function createRain(seed, count = 220) {
  const random = createRandom(seed);
  const drops = [];
  for (let index = 0; index < count; index += 1) {
    drops.push({ x: random(), y: random(), length: 0.3 + random() * 0.7, speed: 0.8 + random() * 0.6 });
  }
  return { drops, random };
}

/** Advance and draw rain; `intensity` 0..1 comes from the wall the aircraft is in. */
export function drawRain(ctx, rain, camera, dt, intensity, windSlant = 0.2, time = 0) {
  const { width, height } = camera;
  const count = Math.floor(rain.drops.length * clamp(intensity, 0, 1));
  ctx.strokeStyle = 'rgba(180, 205, 210, 0.38)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let index = 0; index < count; index += 1) {
    const drop = rain.drops[index];
    drop.y += (0.9 + drop.speed) * dt * 1.6;
    drop.x += windSlant * dt * 0.15;
    if (drop.y > 1) drop.y -= 1;
    if (drop.x > 1) drop.x -= 1;
    if (drop.x < 0) drop.x += 1;
    const x = drop.x * width;
    const y = drop.y * height;
    const len = 8 + drop.length * 18;
    ctx.moveTo(x, y);
    ctx.lineTo(x - windSlant * len, y + len);
  }
  ctx.stroke();

  // Mist on the glass: a soft grey band at the bottom of the view in a wall.
  if (intensity > 0.3) {
    const mist = ctx.createLinearGradient(0, height * 0.6, 0, height);
    mist.addColorStop(0, 'rgba(160, 180, 180, 0)');
    mist.addColorStop(1, `rgba(160, 180, 180, ${0.08 + intensity * 0.1})`);
    ctx.fillStyle = mist;
    ctx.fillRect(0, height * 0.6, width, height * 0.4);
  }
  return time;
}

export function createSpray(seed, count = 80) {
  const random = createRandom(seed);
  const particles = [];
  for (let index = 0; index < count; index += 1) {
    particles.push({ x: 0, y: 0, vx: 0, vy: 0, life: 0, size: 1 + random() * 3 });
  }
  return { particles, random, next: 0 };
}

/** Throw a burst of spray from the hull: `strength` in m/s of impact. */
export function burstSpray(spray, x, y, strength) {
  const count = Math.min(spray.particles.length, Math.floor(strength * 6));
  for (let index = 0; index < count; index += 1) {
    const p = spray.particles[spray.next];
    spray.next = (spray.next + 1) % spray.particles.length;
    p.x = x + (spray.random() - 0.5) * 30;
    p.y = y;
    p.vx = (spray.random() - 0.5) * strength * 3;
    p.vy = -spray.random() * strength * 1.2;
    p.life = 0.4 + spray.random() * 0.4;
  }
}

export function stepSpray(spray, dt) {
  for (const p of spray.particles) {
    if (p.life <= 0) continue;
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 9.8 * dt;
  }
}

export function drawSpray(ctx, spray) {
  ctx.fillStyle = 'rgba(220, 238, 236, 0.55)';
  for (const p of spray.particles) {
    if (p.life <= 0) continue;
    ctx.globalAlpha = Math.min(1, p.life * 2);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
