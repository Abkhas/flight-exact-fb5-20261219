// The heading strip on the HUD: a tape of degrees and compass points that scrolls under a
// fixed bug, so the pilot reads the heading and the ring's bearing at a glance.
import { FONT } from './config.js';
import { wrapDeg } from './mathUtil.js';

export function drawHeadingStrip(ctx, x, y, width, heading, targetBearing = null) {
  const perDegree = width / 120;
  ctx.fillStyle = 'rgba(10, 16, 12, 0.55)';
  ctx.fillRect(x, y, width, 22);
  ctx.strokeStyle = 'rgba(216, 240, 216, 0.35)';
  ctx.strokeRect(x + 0.5, y + 0.5, width - 1, 21);

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, 22);
  ctx.clip();

  const start = heading - 60;
  for (let degree = Math.ceil(start / 5) * 5; degree <= start + 120; degree += 5) {
    const px = x + (degree - start) * perDegree;
    const shown = wrapDeg(degree);
    const major = shown % 30 === 0;
    ctx.strokeStyle = 'rgba(216, 240, 216, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px, y + 22);
    ctx.lineTo(px, y + (major ? 11 : 16));
    ctx.stroke();
    if (major) {
      ctx.fillStyle = 'rgba(216, 240, 216, 0.8)';
      ctx.font = `9px ${FONT.mono}`;
      ctx.textAlign = 'center';
      ctx.fillText(`${shown}`.padStart(3, '0'), px, y + 9);
    }
  }

  if (targetBearing !== null) {
    const diff = ((targetBearing - heading + 540) % 360) - 180;
    if (Math.abs(diff) < 58) {
      const px = x + width / 2 + diff * perDegree;
      ctx.fillStyle = '#f2b134';
      ctx.beginPath();
      ctx.moveTo(px, y + 18);
      ctx.lineTo(px - 4, y + 22);
      ctx.lineTo(px + 4, y + 22);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();

  ctx.fillStyle = '#d8f0d8';
  ctx.beginPath();
  ctx.moveTo(x + width / 2, y + 2);
  ctx.lineTo(x + width / 2 - 4, y - 4);
  ctx.lineTo(x + width / 2 + 4, y - 4);
  ctx.closePath();
  ctx.fill();
}
