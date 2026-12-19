// The attitude indicator: sky over earth, a bank scale, a pitch ladder and a fixed aircraft
// symbol, with the gyro's drift tilting the horizon slowly until the pilot cages it.
import { COLORS } from './config.js';

export function drawAttitude(ctx, x, y, r, bank, pitch, drift = 0) {
  const shownBank = bank + drift * 0.5;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();

  ctx.translate(x, y);
  ctx.rotate((-shownBank * Math.PI) / 180);
  const horizonOffset = pitch * r * 0.06;
  ctx.translate(0, horizonOffset);

  ctx.fillStyle = '#2a4a6a';
  ctx.fillRect(-r, -r * 2, r * 2, r * 2);
  ctx.fillStyle = '#5a4630';
  ctx.fillRect(-r, 0, r * 2, r * 2);
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-r, 0);
  ctx.lineTo(r, 0);
  ctx.stroke();

  // Pitch ladder.
  ctx.strokeStyle = 'rgba(232, 224, 200, 0.7)';
  ctx.lineWidth = 1;
  for (let mark = -20; mark <= 20; mark += 5) {
    if (mark === 0) continue;
    const my = -mark * r * 0.06;
    const w = mark % 10 === 0 ? r * 0.5 : r * 0.3;
    ctx.beginPath();
    ctx.moveTo(-w, my);
    ctx.lineTo(w, my);
    ctx.stroke();
  }
  ctx.restore();

  // Bank scale and the fixed aircraft symbol.
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 1;
  for (const angle of [-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60]) {
    const a = (angle * Math.PI) / 180 - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9);
    ctx.lineTo(x + Math.cos(a) * r * (angle === 0 ? 0.78 : 0.84), y + Math.sin(a) * r * (angle === 0 ? 0.78 : 0.84));
    ctx.stroke();
  }
  ctx.fillStyle = COLORS.amber;
  ctx.fillRect(x - r * 0.42, y - 1, r * 0.32, 2.4);
  ctx.fillRect(x + r * 0.1, y - 1, r * 0.32, 2.4);
  ctx.beginPath();
  ctx.arc(x, y, r * 0.045, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = COLORS.brass;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
}
