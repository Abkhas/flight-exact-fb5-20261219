// The chart plotter: the bay from above, the boat's track, the rings, the fronts as grey
// hatched bands, and the chart fix that a drift-corrected heading gives. In the cockpit it is a
// small inset; in the debrief it is the record of where the sortie went.
import { COLORS, FONT } from './config.js';
import { HOME_PAD } from './karstWorld.js';

/** Metres around home that the chart shows. */
export const CHART_RANGE = 22000;

export function createChartPlotter(seed) {
  return { track: [], range: CHART_RANGE, lastSample: 0 };
}

export function plotTrack(chart, x, z, dt) {
  chart.lastSample += dt;
  if (chart.lastSample < 1) return;
  chart.lastSample = 0;
  chart.track.push({ x, z });
  if (chart.track.length > 600) chart.track.shift();
}

/**
 * Draw the chart.
 * context: { x, y, width, height, boat: {x, z, heading}, rings, fronts, world, currentRing }
 */
export function drawChartPlotter(ctx, chart, context) {
  const { x, y, width, height, boat } = context;
  const scale = Math.min(width, height) / 2 / chart.range;
  const cx = x + width / 2;
  const cy = y + height / 2;
  const toPx = (wx, wz) => ({ x: cx + wx * scale, y: cy - wz * scale });

  ctx.fillStyle = 'rgba(8, 20, 22, 0.72)';
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = 'rgba(185, 141, 79, 0.35)';
  ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();

  // The fronts: hatched bands around each wall's centre.
  for (const front of context.fronts ?? []) {
    const p = toPx(front.x, front.z);
    const r = front.radius * scale;
    ctx.fillStyle = 'rgba(120, 140, 150, 0.14)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120, 140, 150, 0.25)';
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Karst dots, so the chart is the bay and not a blank radar.
  ctx.fillStyle = 'rgba(90, 100, 84, 0.5)';
  for (const karst of context.world?.karsts ?? []) {
    const p = toPx(karst.x, karst.z);
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(1, karst.width * scale * 0.6), 0, Math.PI * 2);
    ctx.fill();
  }

  // The rings, the next one bright.
  (context.rings ?? []).forEach((ring, index) => {
    const p = toPx(ring.x, ring.z);
    ctx.strokeStyle = index === context.currentRing ? COLORS.amber : 'rgba(216, 240, 216, 0.5)';
    ctx.lineWidth = index === context.currentRing ? 1.6 : 1;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.stroke();
  });

  // The lighthouse and home.
  const light = toPx(context.world?.lighthouse?.x ?? 0, context.world?.lighthouse?.z ?? 0);
  ctx.fillStyle = COLORS.amber;
  ctx.fillRect(light.x - 1.5, light.y - 1.5, 3, 3);
  const home = toPx(HOME_PAD.x, HOME_PAD.z);
  ctx.strokeStyle = 'rgba(238, 242, 236, 0.7)';
  ctx.beginPath();
  ctx.arc(home.x, home.y, 3.5, 0, Math.PI * 2);
  ctx.stroke();

  // The track.
  if (chart.track.length > 1) {
    ctx.strokeStyle = 'rgba(242, 177, 52, 0.75)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    chart.track.forEach((point, index) => {
      const p = toPx(point.x, point.z);
      if (index === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
  }

  // The boat: a chevron pointing along the heading.
  const b = toPx(boat.x, boat.z);
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate((boat.heading * Math.PI) / 180);
  ctx.fillStyle = COLORS.rescue;
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(4, 5);
  ctx.lineTo(-4, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.restore();

  ctx.fillStyle = 'rgba(232, 224, 200, 0.6)';
  ctx.font = `8px ${FONT.mono}`;
  ctx.textAlign = 'left';
  ctx.fillText(`CHART · ${chart.range / 1000} km`, x + 6, y + height - 6);
}
