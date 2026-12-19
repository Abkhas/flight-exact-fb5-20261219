// Ha Long Bay: the world is a seeded scatter of limestone karst towers, islets, junks, a
// lighthouse and the water runway, projected through the shared camera. Land is drawn back to
// front by distance so a nearer tower hides a farther one, in one style with the sea and sky.
import { COLORS } from './config.js';
import { createRandom, randomRange } from './seededRandom.js';
import { projectPoint } from './projection.js';
import { clamp } from './mathUtil.js';

export const HOME_PAD = { x: 0, z: 0, heading: 84, length: 900, width: 90 };
export const LIGHTHOUSE = { x: 1800, z: 5200 };
export const JUNK_ANCHORAGE = { x: -900, z: 3000 };

export function createKarstWorld(seed) {
  const random = createRandom(seed);
  const karsts = [];
  for (let index = 0; index < 42; index += 1) {
    const angle = random() * Math.PI * 2;
    const distance = 700 + random() * 7000;
    karsts.push({
      x: Math.cos(angle) * distance,
      z: Math.sin(angle) * distance,
      height: randomRange(random, 30, 160),
      width: randomRange(random, 40, 170),
      lean: randomRange(random, -0.25, 0.25),
      trees: random() > 0.45,
    });
  }
  const junks = [];
  for (let index = 0; index < 14; index += 1) {
    junks.push({
      x: JUNK_ANCHORAGE.x + randomRange(random, -1600, 1600),
      z: JUNK_ANCHORAGE.z + randomRange(random, -1200, 1200),
      heading: randomRange(random, 0, 360),
      sail: randomRange(random, 8, 22),
    });
  }
  const islets = [];
  for (let index = 0; index < 26; index += 1) {
    islets.push({
      x: randomRange(random, -8000, 8000),
      z: randomRange(random, -4000, 21000),
      radius: randomRange(random, 60, 260),
    });
  }
  return { karsts, junks, islets, lighthouse: LIGHTHOUSE, home: HOME_PAD };
}

/** Every solid thing in the bay a projection can show, for the renderer to sort by distance. */
function drawKarst(ctx, screen, karst, haze) {
  if (!screen) return;
  const w = Math.max(6, karst.width * screen.scale);
  const h = Math.max(8, karst.height * screen.scale);
  const base = screen.y;
  const top = base - h;
  const color = (light) => `rgba(${Math.round(91 + light)}, ${Math.round(97 + light)}, ${Math.round(82 + light)}, ${clamp(1 - haze * 0.7, 0.25, 1)})`;

  ctx.fillStyle = color(0);
  ctx.beginPath();
  ctx.moveTo(screen.x - w * 0.5, base);
  ctx.lineTo(screen.x - w * 0.38 + karst.lean * h * 0.2, top + h * 0.16);
  ctx.lineTo(screen.x - w * 0.16, top);
  ctx.lineTo(screen.x + w * 0.2, top + h * 0.1);
  ctx.lineTo(screen.x + w * 0.42, base);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = color(40);
  ctx.beginPath();
  ctx.moveTo(screen.x - w * 0.38 + karst.lean * h * 0.2, top + h * 0.16);
  ctx.lineTo(screen.x - w * 0.16, top);
  ctx.lineTo(screen.x + w * 0.2, top + h * 0.1);
  ctx.lineTo(screen.x + w * 0.05, base);
  ctx.lineTo(screen.x - w * 0.1, base);
  ctx.closePath();
  ctx.fill();

  if (karst.trees) {
    ctx.fillStyle = `rgba(47, 74, 51, ${clamp(1 - haze * 0.6, 0.3, 1)})`;
    for (let index = 0; index < 6; index += 1) {
      const tx = screen.x - w * 0.3 + (index / 5) * w * 0.6;
      const ty = top + h * 0.12 + Math.sin(index * 1.7) * h * 0.06;
      ctx.beginPath();
      ctx.ellipse(tx, ty, w * 0.09, h * 0.05, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawJunk(ctx, screen, junk) {
  if (!screen) return;
  const w = Math.max(4, 16 * screen.scale);
  const h = Math.max(2, 4 * screen.scale);
  ctx.fillStyle = 'rgba(28, 34, 30, 0.9)';
  ctx.fillRect(screen.x - w / 2, screen.y - h, w, h);
  ctx.fillStyle = 'rgba(150, 120, 84, 0.9)';
  const sailW = junk.sail * screen.scale * 0.5;
  const sailH = junk.sail * screen.scale * 1.4;
  ctx.beginPath();
  ctx.moveTo(screen.x, screen.y - h);
  ctx.lineTo(screen.x - sailW * 0.5, screen.y - h - sailH * 0.35);
  ctx.lineTo(screen.x, screen.y - h - sailH);
  ctx.closePath();
  ctx.fill();
}

function drawIslet(ctx, screen, islet) {
  if (!screen) return;
  const w = Math.max(4, islet.radius * screen.scale * 2);
  ctx.fillStyle = 'rgba(45, 62, 50, 0.8)';
  ctx.beginPath();
  ctx.ellipse(screen.x, screen.y, w / 2, Math.max(1.5, w * 0.12), 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawLighthouse(ctx, screen, flash) {
  if (!screen) return;
  const h = Math.max(10, 26 * screen.scale);
  const w = Math.max(2, 3.5 * screen.scale);
  ctx.fillStyle = 'rgba(232, 228, 214, 0.95)';
  ctx.fillRect(screen.x - w / 2, screen.y - h, w, h);
  ctx.fillStyle = 'rgba(180, 40, 40, 0.9)';
  ctx.fillRect(screen.x - w / 2, screen.y - h * 0.7, w, h * 0.12);
  ctx.fillStyle = flash > 0.5 ? '#fff3c4' : 'rgba(242, 177, 52, 0.9)';
  ctx.beginPath();
  ctx.arc(screen.x, screen.y - h - w * 0.6, Math.max(1.5, w * 0.7), 0, Math.PI * 2);
  ctx.fill();
}

/** The water runway: the lane's dashes on the sea, leading to the pad. */
export function drawWaterRunway(ctx, camera, time = 0) {
  const home = HOME_PAD;
  const heading = (home.heading * Math.PI) / 180;
  const forwardX = Math.sin(heading);
  const forwardZ = Math.cos(heading);
  for (let index = 0; index < 14; index += 1) {
    const along = -home.length / 2 + (index / 13) * home.length;
    const wx = home.x + forwardX * along;
    const wz = home.z + forwardZ * along;
    const screen = projectPoint(camera, wx, wz, 0);
    if (!screen) continue;
    const blink = 0.35 + 0.3 * Math.sin(time * 2 + index);
    ctx.fillStyle = `rgba(242, 177, 52, ${blink})`;
    const w = Math.max(2, home.width * 0.25 * screen.scale);
    const h = Math.max(1.5, 7 * screen.scale);
    ctx.fillRect(screen.x - w / 2, screen.y - h / 2, w, h);
  }
  // The pad's end markers: two red buoys and a lit circle.
  const end = projectPoint(camera, home.x + forwardX * (home.length / 2), home.z + forwardZ * (home.length / 2), 0);
  if (end) {
    const r = Math.max(2, 10 * end.scale);
    ctx.strokeStyle = 'rgba(242, 177, 52, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(end.x, end.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(217, 79, 61, 0.9)';
    ctx.beginPath();
    ctx.arc(end.x - r * 1.8, end.y, Math.max(1, r * 0.3), 0, Math.PI * 2);
    ctx.arc(end.x + r * 1.8, end.y, Math.max(1, r * 0.3), 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Draw the whole bay: islets, junks, karst towers and the lighthouse, far to near by depth. */
export function drawKarstWorld(ctx, camera, world, options = {}) {
  const time = options.time ?? 0;
  const flash = options.flash ?? 0;
  const items = [];
  for (const islet of world.islets) {
    const screen = projectPoint(camera, islet.x, islet.z, 0);
    if (screen) items.push({ depth: screen.distance, draw: () => drawIslet(ctx, screen, islet) });
  }
  for (const junk of world.junks) {
    const screen = projectPoint(camera, junk.x, junk.z, 0);
    if (screen) items.push({ depth: screen.distance, draw: () => drawJunk(ctx, screen, junk) });
  }
  for (const karst of world.karsts) {
    const screen = projectPoint(camera, karst.x, karst.z, 0);
    if (screen) items.push({ depth: screen.distance, draw: () => drawKarst(ctx, screen, karst, clamp(screen.distance / 9000, 0, 0.8)) });
  }
  const light = projectPoint(camera, world.lighthouse.x, world.lighthouse.z, 0);
  if (light) items.push({ depth: light.distance, draw: () => drawLighthouse(ctx, light, flash) });
  items.sort((a, b) => b.depth - a.depth);
  for (const item of items) item.draw();
  drawWaterRunway(ctx, camera, time);
}
