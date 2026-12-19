// The cockpit view: the instrument panel across the bottom of the view, seen from the left
// seat, with the glareshield, the compass, the annunciator row, the checklist card, the wiper
// and the windshield frame. Every gauge reads from readInstruments(), so the needle, the model
// and the debrief always agree.
import { COLORS, FONT } from './config.js';
import { drawAttitude } from './attitudeIndicator.js';
import { drawBallTube, drawDial, drawPapiLamps } from './dialRenderer.js';
import { annunciatorTone, ANNUNCIATORS } from './annunciatorCascade.js';
import { ballDisplacement } from './turnCoordinator.js';
import { formatClock } from './mathUtil.js';

const PANEL_Y = 498;

/**
 * Draw the panel. context: { instruments, turnCoordinator, annunciators, checklist,
 * papiLamps, clock, mission, wall, wiper, radio }
 */
export function drawCockpit(ctx, width, height, context = {}) {
  const ins = context.instruments;
  if (!ins) return;
  // The panel's layout is written for the 1024x640 field: scale it to whatever frame it is in.
  const field = { width: 1024, height: 640 };
  const scale = Math.min(width / field.width, height / field.height);
  ctx.save();
  ctx.translate((width - field.width * scale) / 2, (height - field.height * scale) / 2);
  ctx.scale(scale, scale);
  drawPanel(ctx, field.width, field.height, context);
  ctx.restore();
}

function drawPanel(ctx, width, height, context) {
  const ins = context.instruments;
  const tc = context.turnCoordinator;
  const papi = context.papiLamps ?? { white: 2 };

  // The windshield: a dark frame over the view, the wipers resting at the base.
  ctx.strokeStyle = 'rgba(12, 16, 14, 0.9)';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(width * 0.16, 0);
  ctx.quadraticCurveTo(width * 0.06, height * 0.3, width * 0.07, PANEL_Y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(width, 0);
  ctx.lineTo(width * 0.86, 0);
  ctx.quadraticCurveTo(width * 0.95, height * 0.3, width * 0.94, PANEL_Y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(12, 16, 14, 0.55)';
  ctx.lineWidth = 5;
  const wiper = context.wiper ?? 0;
  ctx.beginPath();
  ctx.moveTo(width * 0.2, PANEL_Y);
  ctx.lineTo(width * 0.2 + Math.sin(0.6 + wiper) * 120, PANEL_Y - Math.cos(0.6 + wiper) * 150);
  ctx.stroke();

  // Glareshield.
  ctx.fillStyle = '#0b0f0d';
  ctx.fillRect(0, PANEL_Y - 34, width, 34);
  ctx.fillStyle = '#151b17';
  ctx.fillRect(0, PANEL_Y - 28, width, 8);

  // Compass on the glareshield and the PAPI lamps.
  ctx.fillStyle = COLORS.ink;
  ctx.font = `11px ${FONT.mono}`;
  ctx.textAlign = 'center';
  ctx.fillText(`HDG ${Math.round(ins.heading).toString().padStart(3, '0')}`, width / 2, PANEL_Y - 12);
  drawPapiLamps(ctx, width / 2 - 60, PANEL_Y - 16, papi);
  drawPapiLamps(ctx, width / 2 + 48, PANEL_Y - 16, papi);

  // The panel itself: a dark green board with a brass rim.
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(0, PANEL_Y, width, height - PANEL_Y);
  ctx.fillStyle = COLORS.panelDark;
  ctx.fillRect(0, PANEL_Y, width, 6);
  ctx.fillStyle = COLORS.panelLight;
  ctx.fillRect(0, PANEL_Y + 6, width, 2);

  // Left to right: nine dials across 690 px, then the annunciator column, then the checklist card.
  const rowY = PANEL_Y + 74;
  const dialR = 27;
  let x = 42;
  const gap = 74;

  drawDial(ctx, { x, y: rowY, r: dialR, value: ins.airspeed, min: 0, max: 200, major: 40, minor: 10, label: 'AIRSPEED', unit: 'KIAS', redFrom: ins.stallAirspeed, greenFrom: ins.stallAirspeed + 10, greenTo: 130, text: `${Math.round(ins.airspeed)}` });
  x += gap;
  drawAttitude(ctx, x, rowY, dialR * 0.86, ins.bank, ins.pitch, ins.drift);
  x += gap;
  drawDial(ctx, { x, y: rowY, r: dialR, value: ins.altitude, min: 0, max: 1200, major: 200, minor: 50, label: 'ALT', unit: 'FT', text: `${Math.round(ins.altitude)}` });
  x += gap;
  drawDial(ctx, { x, y: rowY, r: dialR, value: ins.heading, min: 0, max: 360, major: 30, minor: 10, label: 'HEADING', unit: 'DEG', text: `${Math.round(ins.heading).toString().padStart(3, '0')}` });
  x += gap;
  drawDial(ctx, { x, y: rowY, r: dialR, value: ins.verticalSpeed, min: -1000, max: 1000, major: 500, minor: 100, label: 'V/S', unit: 'FPM', text: `${Math.round(ins.verticalSpeed)}` });
  x += gap + 6;

  // The turn coordinator: the wings and the ball.
  ctx.fillStyle = COLORS.face;
  ctx.beginPath();
  ctx.arc(x, rowY, dialR * 0.86, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.brass;
  ctx.lineWidth = 2;
  ctx.stroke();
  const turnAngle = Math.max(-0.32, Math.min(0.32, (tc?.turnRate ?? 0) * 0.2));
  ctx.save();
  ctx.translate(x, rowY - 6);
  ctx.rotate(turnAngle);
  ctx.fillStyle = COLORS.ink;
  ctx.fillRect(-dialR * 0.36, -1.5, dialR * 0.72, 3);
  ctx.fillStyle = COLORS.amber;
  ctx.beginPath();
  ctx.arc(-dialR * 0.3, 0, 2.4, 0, Math.PI * 2);
  ctx.arc(dialR * 0.3, 0, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  drawBallTube(ctx, x - dialR * 0.55, rowY + 16, dialR * 1.1, 7, ballDisplacement(tc ?? { ball: 0 }));
  ctx.fillStyle = 'rgba(232, 224, 200, 0.6)';
  ctx.font = `7px ${FONT.mono}`;
  ctx.textAlign = 'center';
  ctx.fillText('TURN', x, rowY + 34);
  x += gap;

  drawDial(ctx, { x, y: rowY, r: dialR, value: ins.oilTemperature, min: 20, max: 130, major: 20, minor: 5, label: 'OIL °C', unit: 'TEMP', redFrom: 104, amberFrom: 95, text: `${Math.round(ins.oilTemperature)}` });
  x += gap;
  drawDial(ctx, { x, y: rowY, r: dialR, value: ins.oilPressure, min: 0, max: 100, major: 20, minor: 5, label: 'OIL PSI', unit: 'PRESS', redFrom: 0, greenFrom: 40, greenTo: 85, text: `${Math.round(ins.oilPressure)}` });
  x += gap;
  drawDial(ctx, { x, y: rowY, r: dialR, value: ins.fuelLitres, min: 0, max: 90, major: 15, minor: 5, label: 'FUEL', unit: 'L', redFrom: 0, amberFrom: 0, text: `${Math.round(ins.fuelLitres)}` });
  x += gap;
  drawDial(ctx, { x, y: rowY, r: dialR, value: ins.rpm, min: 0, max: 3000, major: 500, minor: 100, label: 'RPM', unit: '×100', text: `${Math.round(ins.rpm)}` });
  x += gap;

  // The annunciator column: each lamp a state from the cascade.
  const lit = new Set(context.annunciators ?? []);
  const lampW = 66;
  const lampH = 13;
  const cols = 2;
  const startX = 712;
  ctx.font = `8px ${FONT.mono}`;
  ANNUNCIATORS.forEach((ann, index) => {
    const cx = startX + (index % cols) * (lampW + 6);
    const cy = PANEL_Y + 22 + Math.floor(index / cols) * (lampH + 4);
    const on = lit.has(ann.id);
    const tone = annunciatorTone(ann.id, on);
    ctx.fillStyle = on ? (tone === 'red' ? COLORS.red : COLORS.amber) : 'rgba(30, 38, 32, 0.9)';
    ctx.fillRect(cx, cy, lampW, lampH);
    ctx.fillStyle = on ? '#11140f' : 'rgba(232, 224, 200, 0.35)';
    ctx.textAlign = 'center';
    ctx.fillText(ann.id, cx + lampW / 2, cy + 10);
  });

  // The checklist card at the panel's right edge.
  const card = context.checklist ?? [];
  if (card.length > 0) {
    const cardX = width - 164;
    const cardY = PANEL_Y + 12;
    ctx.fillStyle = 'rgba(232, 224, 200, 0.92)';
    ctx.fillRect(cardX, cardY, 156, 92);
    ctx.fillStyle = '#1a1d18';
    ctx.font = `9px ${FONT.mono}`;
    ctx.textAlign = 'left';
    ctx.fillText('WATER LANDING', cardX + 8, cardY + 14);
    card.slice(0, 6).forEach((item, index) => {
      const y = cardY + 28 + index * 11;
      ctx.fillStyle = item.ticked ? (item.ok ? '#2c6b3c' : '#a33a2a') : 'rgba(26, 29, 24, 0.6)';
      ctx.fillText(`${item.ticked ? (item.ok ? '[x]' : '[!]') : '[ ]'} ${item.label}`, cardX + 8, y);
    });
  }

  // The clock and the sortie, at the glareshield's outer edges (the radio and the compass
  // own the middle of that band).
  ctx.fillStyle = COLORS.ink;
  ctx.font = `10px ${FONT.mono}`;
  ctx.textAlign = 'left';
  ctx.fillText(`${formatClock(context.clock ?? 287)}`, 14, PANEL_Y - 10);
  if (context.mission) {
    ctx.textAlign = 'right';
    ctx.fillText(context.mission, width - 14, PANEL_Y - 10);
  }
}
