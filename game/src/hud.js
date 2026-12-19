// The HUD: the head-up strip of speed, altitude and heading in both views, the ring cue, the
// wind arrow, the stall and bingo flashes, and the cockpit's small prompt line. It reads the
// same instrument numbers the panel does.
import { COLORS, FONT } from './config.js';
import { compassName } from './mathUtil.js';
import { drawHeadingStrip } from './headingStrip.js';

export function drawHud(ctx, width, height, ins, context = {}) {
  const left = 28;
  const top = 26;

  // Speed tape, left.
  ctx.fillStyle = 'rgba(10, 16, 12, 0.5)';
  ctx.fillRect(left, top, 74, 92);
  ctx.strokeStyle = COLORS.hudDim;
  ctx.strokeRect(left + 0.5, top + 0.5, 73, 91);
  ctx.fillStyle = COLORS.hud;
  ctx.font = `20px ${FONT.mono}`;
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.round(ins.airspeed)}`, left + 37, top + 28);
  ctx.font = `9px ${FONT.mono}`;
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('KIAS', left + 37, top + 42);
  ctx.fillStyle = ins.buffet > 0 ? COLORS.red : COLORS.green;
  ctx.fillRect(left + 24, top + 52, 50 * Math.min(1, ins.airspeed / 160), 4);
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText(`STALL ${Math.round(ins.stallAirspeed)}`, left + 37, top + 70);
  if (ins.buffet > 0) {
    ctx.fillStyle = COLORS.red;
    ctx.fillText('BUFFET', left + 37, top + 84);
  }

  // Altitude tape, right.
  const right = width - left - 74;
  ctx.fillStyle = 'rgba(10, 16, 12, 0.5)';
  ctx.fillRect(right, top, 74, 92);
  ctx.strokeStyle = COLORS.hudDim;
  ctx.strokeRect(right + 0.5, top + 0.5, 73, 91);
  ctx.fillStyle = COLORS.hud;
  ctx.font = `20px ${FONT.mono}`;
  ctx.fillText(`${Math.round(ins.altitude)}`, right + 37, top + 28);
  ctx.font = `9px ${FONT.mono}`;
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('FT ALT', right + 37, top + 42);
  ctx.fillStyle = ins.verticalSpeed >= 0 ? COLORS.green : COLORS.amber;
  ctx.fillText(`VS ${Math.round(ins.verticalSpeed)}`, right + 37, top + 60);

  // The heading strip under the crosshair.
  drawHeadingStrip(ctx, width / 2 - 150, top + 4, 300, ins.heading, context.bearing ?? null);

  // The ROT wings, centre.
  ctx.strokeStyle = COLORS.hud;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 70, height * 0.36);
  ctx.lineTo(width / 2 - 24, height * 0.36);
  ctx.moveTo(width / 2 + 24, height * 0.36);
  ctx.lineTo(width / 2 + 70, height * 0.36);
  ctx.stroke();

  // The next ring's cue: an arrow and the distance.
  if (context.ringCue) {
    const { relative, distance, label } = context.ringCue;
    ctx.fillStyle = COLORS.amber;
    ctx.font = `11px ${FONT.mono}`;
    ctx.textAlign = 'left';
    const arrow = relative > 4 ? '>>' : relative < -4 ? '<<' : '^';
    ctx.fillText(`${arrow} RING ${label} · ${Math.round(distance)} m`, width / 2 - 62, height * 0.36 + 18);
  }

  // Wind arrow: the needle points where the wind takes you.
  if (context.wind !== undefined) {
    const angle = (context.wind * Math.PI) / 180;
    ctx.save();
    ctx.translate(width / 2, height * 0.36 + 46);
    ctx.rotate(angle);
    ctx.strokeStyle = COLORS.hudDim;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(0, 12);
    ctx.moveTo(0, 12);
    ctx.lineTo(-4, 6);
    ctx.moveTo(0, 12);
    ctx.lineTo(4, 6);
    ctx.stroke();
    ctx.restore();
  }

  // Flashes: bingo and stall get the frame's edge.
  if (context.bingo) {
    ctx.strokeStyle = `rgba(242, 177, 52, ${0.4 + 0.3 * Math.sin((context.time ?? 0) * 6)})`;
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, width - 8, height - 8);
    ctx.fillStyle = COLORS.amber;
    ctx.font = `12px ${FONT.mono}`;
    ctx.textAlign = 'center';
    // Under the heading strip at the top: the bottom of the frame is the radio's and the panel's.
    ctx.fillText('BINGO · TURN FOR HOME', width / 2, 68);
  }
  if (context.stall) {
    ctx.strokeStyle = `rgba(217, 79, 61, ${0.5 + 0.3 * Math.sin((context.time ?? 0) * 9)})`;
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, width - 8, height - 8);
  }

  // Bottom strip: the mission, the front and the wall.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = `10px ${FONT.mono}`;
  if (context.mission) ctx.fillText(context.mission, left, height - 14);
  if (context.front) {
    ctx.textAlign = 'right';
    ctx.fillText(`${context.front} · WALL ${Math.round((context.wall ?? 0) * 100)}% · ${compassName(ins.heading)}`, width - left, height - 14);
  }
}
