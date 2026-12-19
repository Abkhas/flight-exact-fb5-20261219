// The debrief: the graph of the sortie (altitude, speed, sink over time), the ladder rungs, the
// grade and what the pilot should read from it. Drawn on the debrief screen and summarised in
// the final card.
import { COLORS, FONT } from './config.js';
import { formatClock } from './mathUtil.js';

export function createDebriefTrace() {
  return { altitude: [], speed: [], sink: [], sample: 0 };
}

export function recordTrace(trace, state, dt) {
  trace.sample += dt;
  if (trace.sample < 0.5) return trace;
  trace.sample = 0;
  trace.altitude.push(state.y);
  trace.speed.push(state.airspeed);
  trace.sink.push(-state.verticalSpeed);
  if (trace.altitude.length > 240) {
    trace.altitude.shift();
    trace.speed.shift();
    trace.sink.shift();
  }
  return trace;
}

/** One line per trace curve, drawn in its own colour, with the labels at the left. */
export function drawDebriefGraph(ctx, trace, x, y, width, height) {
  ctx.fillStyle = 'rgba(10, 16, 14, 0.6)';
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = 'rgba(185, 141, 79, 0.4)';
  ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
  const series = [
    { data: trace.altitude, colour: '#7fc8f0', scale: 160, label: 'ALT m' },
    { data: trace.speed, colour: '#f2b134', scale: 80, label: 'SPD m/s' },
    { data: trace.sink, colour: '#d94f3d', scale: 12, label: 'SINK m/s' },
  ];
  for (const line of series) {
    if (line.data.length < 2) continue;
    ctx.strokeStyle = line.colour;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    line.data.forEach((value, index) => {
      const px = x + (index / (line.data.length - 1)) * width;
      const py = y + height - 14 - Math.min(1, Math.max(0, value / line.scale)) * (height - 28);
      if (index === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }
  ctx.font = `9px ${FONT.mono}`;
  ctx.textAlign = 'left';
  series.forEach((line, index) => {
    ctx.fillStyle = line.colour;
    ctx.fillText(line.label, x + 8, y + 14 + index * 12);
  });
}

/** The debrief panel: grade, rungs and the recorded line. */
export function drawDebrief(ctx, debrief, x, y, width) {
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.ink;
  ctx.font = `20px ${FONT.display}`;
  ctx.fillText(`DEBRIEF · ${debrief.mission}`, x, y);
  ctx.font = `13px ${FONT.mono}`;
  ctx.fillStyle = debrief.grade === 'WRECK' ? COLORS.red : COLORS.amber;
  ctx.fillText(`GRADE ${debrief.grade} · ${debrief.score} POINTS · ${formatClock(debrief.seconds)}`, x, y + 24);

  const rungs = debrief.ladder?.rungs ?? [];
  rungs.slice(0, 12).forEach((rung, index) => {
    const ry = y + 50 + index * 17;
    ctx.fillStyle = rung.points >= 0 ? 'rgba(95, 194, 126, 0.9)' : 'rgba(217, 79, 61, 0.9)';
    ctx.font = `11px ${FONT.mono}`;
    ctx.fillText(`${rung.points >= 0 ? '+' : ''}${rung.points}`, x, ry);
    ctx.fillStyle = COLORS.ink;
    ctx.fillText(rung.label, x + 54, ry);
    if (rung.detail) {
      ctx.fillStyle = 'rgba(232, 224, 200, 0.5)';
      ctx.fillText(rung.detail, x + 250, ry);
    }
  });

  if (debrief.recorded) {
    ctx.fillStyle = 'rgba(242, 177, 52, 0.9)';
    ctx.font = `12px ${FONT.mono}`;
    ctx.fillText(`RECORDED: ${debrief.recorded}`, x, y + 50 + 12 * 17 + 10);
  }
  if (debrief.note) {
    ctx.fillStyle = 'rgba(232, 224, 200, 0.75)';
    ctx.font = `11px ${FONT.mono}`;
    ctx.fillText(debrief.note, x, y + 50 + 12 * 17 + 28);
  }
}
