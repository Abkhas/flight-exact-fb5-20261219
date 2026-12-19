// The runway and the approach rings. The water runway is a lane on the sea with its threshold
// markings and the PAPI lights at the left edge; a mission's rings are gates in the air, each
// drawn as a lit ellipse with its number, fading as it passes behind the aircraft.
import { projectPoint } from './projection.js';
import { HOME_PAD } from './karstWorld.js';
import { clamp } from './mathUtil.js';

/** The four PAPI lights: two white and two red means on the slope. */
export function drawPapi(ctx, camera) {
  const home = HOME_PAD;
  const heading = (home.heading * Math.PI) / 180;
  const leftX = home.x + Math.cos(heading) * -home.width * 0.8;
  const leftZ = home.z - Math.sin(heading) * -home.width * 0.8;
  const screen = projectPoint(camera, leftX, leftZ, 0);
  if (!screen) return;
  const size = Math.max(1.2, 2.4 * screen.scale);
  const colours = ['#ffffff', '#ffffff', '#e2543c', '#e2543c'];
  for (let index = 0; index < 4; index += 1) {
    ctx.fillStyle = colours[index];
    ctx.fillRect(screen.x + index * size * 1.6, screen.y - size, size, size);
  }
}

/** Draw the runway's markings: threshold bars, centreline dashes and the aiming point. */
export function drawRunwayMarkings(ctx, camera) {
  const home = HOME_PAD;
  const heading = (home.heading * Math.PI) / 180;
  const forwardX = Math.sin(heading);
  const forwardZ = Math.cos(heading);
  for (let index = 0; index < 8; index += 1) {
    const along = -home.length / 2 + index * (home.length / 8);
    const screen = projectPoint(camera, home.x + forwardX * along, home.z + forwardZ * along, 0);
    if (!screen) continue;
    const w = Math.max(2, home.width * 0.5 * screen.scale);
    const h = Math.max(1, 4 * screen.scale);
    ctx.fillStyle = index === 0 ? 'rgba(238, 242, 236, 0.65)' : 'rgba(238, 242, 236, 0.28)';
    ctx.fillRect(screen.x - w / 2, screen.y - h / 2, w, h);
  }
}

/**
 * Draw the approach rings. `rings` are world points {x, z, y, radius, label, passed}; the ring
 * ahead of the aircraft is bright, the one behind fades.
 */
export function drawRings(ctx, camera, rings, currentIndex) {
  const sorted = [...rings].sort((a, b) => {
    const da = Math.hypot(a.x - camera.x, a.z - camera.z);
    const db = Math.hypot(b.x - camera.x, b.z - camera.z);
    return db - da;
  });
  for (const ring of sorted) {
    const screen = projectPoint(camera, ring.x, ring.z, ring.y);
    if (!screen) continue;
    const index = rings.indexOf(ring);
    const passed = index < currentIndex;
    const current = index === currentIndex;
    const radius = Math.max(4, ring.radius * screen.scale);
    const alpha = passed ? 0.18 : current ? 0.95 : 0.5;
    ctx.save();
    ctx.strokeStyle = passed ? 'rgba(95, 194, 126, 0.25)' : current ? `rgba(242, 177, 52, ${alpha})` : `rgba(216, 240, 216, ${alpha})`;
    ctx.lineWidth = current ? 3 : 1.6;
    ctx.beginPath();
    ctx.ellipse(screen.x, screen.y, radius, Math.max(2, radius * 0.42), 0, 0, Math.PI * 2);
    ctx.stroke();
    if (current) {
      ctx.fillStyle = 'rgba(242, 177, 52, 0.85)';
      ctx.font = '11px "Cascadia Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`RING ${ring.label} · ${Math.round(screen.distance)} m`, screen.x, screen.y - radius - 8);
    }
    ctx.restore();
  }
}

/** How close the aircraft is to a ring's centre, 0 to 1, for the pass check. */
export function ringPass(ring, x, z, y) {
  const horizontal = Math.hypot(x - ring.x, z - ring.z);
  const vertical = Math.abs(y - ring.y);
  return {
    horizontal,
    vertical,
    inside: horizontal < ring.radius * 1.4 && vertical < ring.radius * 0.9,
    dead: horizontal < ring.radius * 0.5 && vertical < ring.radius * 0.35,
    tightness: clamp(1 - horizontal / ring.radius, 0, 1),
  };
}
