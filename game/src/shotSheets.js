// The screenshot sheets: each one is a composed frame of the game's own scene and readouts, laid on
// the sheet grammar the brief asks for: title bar, sortie/clock/rescued/score, front bar, ring
// ladder, goals card, speed and altitude tapes, the boat over the karst, callouts, decision card,
// radio strip. The models supply every number; this file only paints them on a fixed layout:
//
//   y  0.. 35  title bar            y 474..614  brass panel (flight sheets)
//   y 44.. 80  status row           y 614..640  radio strip
//   y 84..124  storm front bar      x 16..220   left column
//   y .. 474   scene and cards      x 808..1008 right column
import { COLORS, FONT } from './config.js';
import { drawAircraft } from './aircraft.js';
import { drawKarstWorld } from './karstWorld.js';
import { createCamera } from './projection.js';
import { drawTurnaround } from './turnaroundEconomy.js';

const INK = COLORS.ink;
const DIM = 'rgba(232, 224, 200, 0.55)';
const FAINT = 'rgba(232, 224, 200, 0.32)';
const LINE = 'rgba(185, 141, 79, 0.45)';
const CARD = 'rgba(16, 22, 20, 0.78)';
const PANEL_TOP = 474;
const RADIO_TOP = 614;

function text(ctx, value, x, y, size, colour = INK, align = 'left', font = FONT.mono) {
  ctx.font = `${size}px ${font}`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.fillText(value, x, y);
}

function card(ctx, x, y, w, h, alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = CARD;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.globalAlpha = 1;
}

function heading(ctx, label, x, y, align = 'left') {
  text(ctx, label, x, y, 9, 'rgba(242, 177, 52, 0.9)', align);
}

// ── sky and sea ───────────────────────────────────────────────────────────────────────────────
function sunsetSky(ctx, width, height, wall) {
  const grad = ctx.createLinearGradient(0, 0, 0, height * 0.55);
  grad.addColorStop(0, '#14161f');
  grad.addColorStop(0.45, '#2b2033');
  grad.addColorStop(0.75, '#5a2f33');
  grad.addColorStop(1, '#a45434');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height * 0.55);
  // The low sun, behind the storm wall.
  const sun = ctx.createRadialGradient(width * 0.56, height * 0.44, 4, width * 0.56, height * 0.44, 190);
  sun.addColorStop(0, 'rgba(255, 214, 150, 0.85)');
  sun.addColorStop(0.25, 'rgba(242, 160, 90, 0.35)');
  sun.addColorStop(1, 'rgba(242, 160, 90, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, width, height * 0.6);
  // The storm wall: a dark slab on the right, its ragged edge and rain.
  const wallX = width * (0.7 - Math.min(0.25, wall) * 0.06);
  const wallGrad = ctx.createLinearGradient(wallX, 0, width, 0);
  wallGrad.addColorStop(0, 'rgba(30, 32, 42, 0.35)');
  wallGrad.addColorStop(0.25, 'rgba(24, 26, 34, 0.85)');
  wallGrad.addColorStop(1, 'rgba(14, 16, 22, 0.95)');
  ctx.fillStyle = wallGrad;
  ctx.beginPath();
  ctx.moveTo(wallX + 30, 0);
  ctx.lineTo(width, 0);
  ctx.lineTo(width, height * 0.55);
  ctx.lineTo(wallX - 50, height * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(210, 200, 190, 0.28)';
  ctx.lineWidth = 1;
  for (let index = 0; index < 26; index += 1) {
    const rx = wallX + ((index * 53) % (width - wallX));
    const ry = ((index * 37) % (height * 0.5));
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 6, ry + 22);
    ctx.stroke();
  }
  // Cloud bands over the sun.
  ctx.fillStyle = 'rgba(24, 20, 30, 0.55)';
  for (let index = 0; index < 4; index += 1) {
    ctx.beginPath();
    ctx.ellipse(width * (0.2 + index * 0.16), height * (0.2 + index * 0.05), 180 - index * 20, 9 + index * 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function sea(ctx, width, height, horizon) {
  const grad = ctx.createLinearGradient(0, horizon, 0, height);
  grad.addColorStop(0, '#3b3a3d');
  grad.addColorStop(0.35, '#232c31');
  grad.addColorStop(1, '#101a1d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, horizon, width, height - horizon);
  // Sunset glint down the water, and swell lines.
  ctx.fillStyle = 'rgba(242, 160, 90, 0.12)';
  for (let index = 0; index < 12; index += 1) {
    const y = horizon + 6 + index * 6;
    const w = 30 + index * 14;
    ctx.fillRect(width * 0.56 - w / 2, y, w, 1.2);
  }
  ctx.strokeStyle = 'rgba(180, 200, 200, 0.07)';
  for (let index = 0; index < 22; index += 1) {
    const y = horizon + 12 + index * 9;
    ctx.beginPath();
    ctx.moveTo((index * 97) % width, y);
    ctx.lineTo(((index * 97) % width) + 60 + index * 3, y);
    ctx.stroke();
  }
}

// ── the boat over the bay ────────────────────────────────────────────────────────────────────
function boatOverKarst(ctx, width, height, world, options = {}) {
  const x = options.x ?? width * 0.42;
  const y = options.y ?? height * 0.5;
  const scale = options.scale ?? 16;
  const bank = options.bank ?? 14;
  // World from the chase camera, looking along the boat's heading.
  const horizon = height * 0.55;
  const camera = createCamera();
  camera.heading = options.heading ?? 242;
  // horizonY is height * 0.42 + pitch * 6.5: pitch puts the horizon on the painted sea line.
  camera.pitch = (horizon - height * 0.42) / 6.5;
  camera.bank = 0;
  camera.x = options.camX ?? -200;
  camera.z = options.camZ ?? -900;
  camera.y = (options.altitude ?? 74) * 0.3 + 14;
  camera.width = width;
  camera.height = height;
  drawKarstWorld(ctx, camera, world, { time: 40, flash: 0 });
  // The boat: large, banked, shadowed on the water.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x + bank * 1.4, y + scale * 5.2, scale * 5.2, scale * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();
  drawAircraft(ctx, x, y, scale, bank, -3, { throttle: 0.58, gear: true, flaps: 2, rescuees: options.rescuees ?? 1, time: 12 });
  return { x, y, scale };
}

// ── the frame around the scene ───────────────────────────────────────────────────────────────
function titleBar(ctx, width, subline) {
  ctx.fillStyle = 'rgba(10, 14, 13, 0.92)';
  ctx.fillRect(0, 0, width, 34);
  ctx.fillStyle = COLORS.amber;
  ctx.fillRect(0, 34, width, 1);
  text(ctx, 'SQUALL LINE', 16, 24, 18, INK, 'left', FONT.display);
  text(ctx, subline, width - 16, 23, 10, DIM, 'right');
}

function statusRow(ctx, width, y, values) {
  const items = [
    ['SORTIE', values.sortie],
    ['CLOCK', values.clock],
    ['RESCUED', values.rescued],
    ['SCORE', values.score],
  ];
  const cell = (width - 32) / items.length;
  items.forEach(([label, value], index) => {
    const x = 16 + index * cell;
    text(ctx, label, x, y, 8, FAINT);
    text(ctx, value, x, y + 17, 15, index === 0 ? COLORS.amber : INK, 'left', FONT.display);
  });
}

function frontBar(ctx, width, y, fronts, active) {
  card(ctx, 16, y, width - 32, 40);
  text(ctx, 'STORM FRONTS', 28, y + 13, 8, FAINT);
  fronts.forEach((front, index) => {
    const x = 28 + index * ((width - 96) / 3);
    const on = index === active;
    text(ctx, front.name, x, y + 27, 10, on ? COLORS.amber : DIM, 'left', FONT.display);
    ctx.fillStyle = on ? COLORS.amber : 'rgba(232, 224, 200, 0.18)';
    ctx.fillRect(x, y + 32, (width - 120) / 3 - 10, 2);
  });
}

function ladderCard(ctx, x, y, w, passed, total, dead, note = '') {
  card(ctx, x, y, w, 112);
  heading(ctx, 'RING LADDER', x + 12, y + 16);
  text(ctx, `${passed}/${total} ON RAILS`, x + w - 12, y + 16, 9, INK, 'right');
  const rows = Math.min(4, total);
  for (let index = 0; index < rows; index += 1) {
    const rx = x + 12 + index * ((w - 24) / rows);
    const done = index < passed;
    ctx.fillStyle = done ? 'rgba(95, 194, 126, 0.9)' : 'rgba(232, 224, 200, 0.2)';
    ctx.fillRect(rx, y + 30, (w - 24) / rows - 8, 9);
    text(ctx, `R${index + 1}`, rx, y + 56, 8, done ? INK : FAINT);
    text(ctx, done ? (index < dead ? 'DEAD' : 'OK') : '--', rx, y + 68, 10, done ? COLORS.amber : FAINT);
  }
  text(ctx, `${total} RAILS · ${dead} DEAD`, x + 12, y + 92, 9, DIM);
  if (note) text(ctx, note, x + w - 12, y + 92, 9, DIM, 'right');
}

function goalsCard(ctx, x, y, w, h, goals) {
  card(ctx, x, y, w, h);
  heading(ctx, 'MISSION GOALS', x + 12, y + 16);
  goals.slice(0, 4).forEach((goal, index) => {
    const gy = y + 34 + index * 17;
    const done = goal.state === 'done';
    const failed = goal.state === 'failed';
    text(ctx, done ? '[x]' : failed ? '[!]' : '[ ]', x + 12, gy, 10, done ? 'rgba(95, 194, 126, 0.95)' : failed ? COLORS.red : FAINT);
    text(ctx, goal.text, x + 38, gy, 10, done ? INK : DIM);
  });
  text(ctx, `${goals.filter((g) => g.state === 'done').length} OF ${goals.length} DONE`, x + 12, y + h - 10, 8, FAINT);
}

function speedTape(ctx, x, y, h, value, stall) {
  card(ctx, x, y, 64, h, 0.7);
  heading(ctx, 'KIAS', x + 12, y + 14);
  text(ctx, `${Math.round(value)}`, x + 12, y + 40, 22, COLORS.amber, 'left', FONT.display);
  ctx.fillStyle = 'rgba(232, 224, 200, 0.15)';
  ctx.fillRect(x + 40, y + 22, 10, h - 60);
  const frac = Math.min(1, value / 160);
  ctx.fillStyle = COLORS.amber;
  ctx.fillRect(x + 40, y + h - 38 - frac * (h - 60), 10, 3);
  ctx.fillStyle = COLORS.red;
  ctx.fillRect(x + 40, y + h - 38 - (stall / 160) * (h - 60), 10, 2);
  text(ctx, `STALL ${stall}`, x + 8, y + h - 14, 8, FAINT);
}

function altTape(ctx, x, y, h, value) {
  card(ctx, x, y, 64, h, 0.7);
  heading(ctx, 'ALT FT', x + 12, y + 14);
  text(ctx, `${Math.round(value)}`, x + 12, y + 40, 22, COLORS.amber, 'left', FONT.display);
  ctx.fillStyle = 'rgba(232, 224, 200, 0.15)';
  ctx.fillRect(x + 40, y + 22, 10, h - 60);
  const frac = Math.min(1, value / 300);
  ctx.fillStyle = COLORS.amber;
  ctx.fillRect(x + 40, y + h - 38 - frac * (h - 60), 10, 3);
}

function compassStrip(ctx, cx, y, w, heading, bearing) {
  card(ctx, cx - w / 2, y, w, 40, 0.75);
  const perDeg = w / 120;
  for (let deg = -60; deg <= 60; deg += 10) {
    const h = (heading + deg + 360) % 360;
    const label = Math.round(h / 10) * 10 % 360;
    const px = cx + deg * perDeg;
    ctx.fillStyle = 'rgba(232, 224, 200, 0.5)';
    ctx.fillRect(px, y + 6, 1, 6);
    // Labels only near the ends: the middle is the heading readout's.
    if (deg % 30 === 0 && Math.abs(deg) >= 30) text(ctx, `${Math.round(label / 10)}`, px, y + 24, 9, DIM, 'center');
  }
  // The heading readout in its own pill under the scale.
  ctx.fillStyle = 'rgba(10, 14, 13, 0.92)';
  ctx.fillRect(cx - 24, y + 26, 48, 13);
  text(ctx, `${Math.round(heading).toString().padStart(3, '0')}`, cx, y + 36, 11, INK, 'center');
  if (Number.isFinite(bearing)) {
    const rel = ((bearing - heading + 540) % 360) - 180;
    const bx = cx + Math.max(-58, Math.min(58, rel)) * perDeg;
    ctx.fillStyle = COLORS.amber;
    if (Math.abs(rel) > 58) {
      // Off the strip: the bug pins to the edge.
      ctx.fillRect(bx - 1, y + 4, 2, 9);
    } else {
      ctx.beginPath();
      ctx.moveTo(bx, y + 4);
      ctx.lineTo(bx - 4, y + 10);
      ctx.lineTo(bx + 4, y + 10);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function callout(ctx, x, y, anchorX, anchorY, label, value, align = 'left') {
  ctx.strokeStyle = 'rgba(242, 177, 52, 0.6)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(anchorX, anchorY);
  ctx.lineTo(x, y - 5);
  ctx.stroke();
  ctx.fillStyle = COLORS.amber;
  ctx.beginPath();
  ctx.arc(anchorX, anchorY, 2, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, label, x, y - 8, 8, FAINT, align);
  text(ctx, value, x, y + 5, 11, INK, align);
}

function decisionCard(ctx, x, y, w, h, values) {
  card(ctx, x, y, w, h, 0.95);
  heading(ctx, 'DECISION', x + 12, y + 16);
  text(ctx, values.title, x + 12, y + 34, 12, INK, 'left', FONT.display);
  values.rows.forEach(([label, value], index) => {
    const ry = y + 50 + index * 15;
    text(ctx, label, x + 12, ry, 8, FAINT);
    text(ctx, value, x + w - 12, ry, 10, index === 1 ? COLORS.amber : INK, 'right');
  });
  values.actions.forEach((action, index) => {
    const ay = y + h - 30 - (values.actions.length - 1 - index) * 24;
    ctx.fillStyle = action.pressed ? 'rgba(242, 177, 52, 0.9)' : 'rgba(242, 177, 52, 0.16)';
    ctx.fillRect(x + 12, ay, w - 24, 20);
    text(ctx, action.label, x + w / 2, ay + 14, 10, action.pressed ? '#141410' : COLORS.amber, 'center');
  });
}

function radioStrip(ctx, width, height, line, speaker = 'TOWER') {
  ctx.fillStyle = 'rgba(10, 14, 13, 0.9)';
  ctx.fillRect(0, height - 26, width, 26);
  ctx.fillStyle = COLORS.amber;
  ctx.fillRect(0, height - 26, width, 1);
  text(ctx, `${speaker}:`, 16, height - 9, 10, COLORS.amber);
  text(ctx, line, 92, height - 9, 10, 'rgba(232, 224, 200, 0.85)');
}

function brassPanel(ctx, width, height, values) {
  const panelY = PANEL_TOP;
  const grad = ctx.createLinearGradient(0, panelY, 0, height - 26);
  grad.addColorStop(0, '#3a2f21');
  grad.addColorStop(0.5, '#2a2218');
  grad.addColorStop(1, '#17130d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, panelY, width, height - 26 - panelY);
  ctx.fillStyle = 'rgba(242, 177, 52, 0.5)';
  ctx.fillRect(0, panelY, width, 1);
  // Dials: airspeed, attitude, altimeter, and the turn coordinator.
  const dials = [
    ['KIAS', Math.round(values.speed), 160],
    ['ATT', '', 0],
    ['ALT', Math.round(values.alt), 300],
    ['TURN', values.ball, 0],
  ];
  dials.forEach(([label, value, max], index) => {
    const cx = 70 + index * 92;
    const cy = panelY + 62;
    const r = 32;
    ctx.fillStyle = 'rgba(14, 12, 9, 0.9)';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(185, 141, 79, 0.7)';
    ctx.stroke();
    for (let tick = 0; tick < 12; tick += 1) {
      const a = (tick / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.strokeStyle = 'rgba(232, 224, 200, 0.35)';
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - 7), cy + Math.sin(a) * (r - 7));
      ctx.lineTo(cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2));
      ctx.stroke();
    }
    if (label === 'TURN') {
      ctx.strokeStyle = 'rgba(232, 224, 200, 0.5)';
      ctx.strokeRect(cx - 24, cy - 2, 48, 4);
      ctx.fillStyle = COLORS.amber;
      ctx.beginPath();
      ctx.arc(cx + Math.max(-20, Math.min(20, value * 20)), cy, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (label === 'ATT') {
      ctx.strokeStyle = COLORS.amber;
      ctx.beginPath();
      ctx.moveTo(cx - 22, cy + values.bank * 0.5);
      ctx.lineTo(cx + 22, cy - values.bank * 0.5);
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const frac = Math.min(1, value / max);
      const a = frac * Math.PI * 2 - Math.PI / 2;
      ctx.strokeStyle = COLORS.amber;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * (r - 9), cy + Math.sin(a) * (r - 9));
      ctx.stroke();
      ctx.lineWidth = 1;
    }
    text(ctx, label, cx, cy + r + 12, 8, FAINT, 'center');
  });
  // Annunciator lamps.
  const lamps = values.lamps ?? [];
  lamps.forEach(([label, lit], index) => {
    const lx = 470 + (index % 4) * 76;
    const ly = panelY + 24 + Math.floor(index / 4) * 22;
    ctx.fillStyle = lit ? 'rgba(242, 177, 52, 0.9)' : 'rgba(232, 224, 200, 0.1)';
    ctx.fillRect(lx, ly - 9, 68, 15);
    text(ctx, label, lx + 34, ly + 2, 8, lit ? '#141410' : FAINT, 'center');
  });
  // Throttle and fuel.
  text(ctx, 'THROTTLE', 800, panelY + 24, 8, FAINT);
  ctx.fillStyle = 'rgba(232, 224, 200, 0.15)';
  ctx.fillRect(800, panelY + 30, 130, 6);
  ctx.fillStyle = COLORS.amber;
  ctx.fillRect(800, panelY + 30, 130 * values.throttle, 6);
  text(ctx, `FUEL ${Math.round(values.fuel)} L`, 800, panelY + 56, 10, INK);
  text(ctx, `ENGINE ${Math.round(values.engine * 100)}%`, 800, panelY + 72, 10, INK);
  text(ctx, `BALL ${values.ball.toFixed(1)}`, 800, panelY + 88, 10, INK);
  text(ctx, `GUST ${Math.round((values.gust ?? 0) * 40)} KT`, 800, panelY + 104, 10, INK);
}

// ── sheet 1: the cover ──────────────────────────────────────────────────────────────────────
export function drawCoverSheet(ctx, width, height, scene) {
  const s = scene.values;
  sunsetSky(ctx, width, height, s.wall);
  sea(ctx, width, height, height * 0.55);
  boatOverKarst(ctx, width, height, scene.world, { x: width * 0.42, y: height * 0.47, scale: 17, bank: s.bank, heading: s.heading, camX: -300, camZ: -1200, altitude: s.altitude, rescuees: s.rescuedCount });
  titleBar(ctx, width, 'FINAL SORTIE · TYPHOON NO. 9 · HA LONG BAY');
  statusRow(ctx, width, 52, { sortie: `9/9 · ${s.mission.toUpperCase()}`, clock: s.clock, rescued: s.rescued, score: `${s.score}` });
  frontBar(ctx, width, 84, scene.fronts, 2);
  // Left column: ladder, goals, speed.
  ladderCard(ctx, 16, 134, 204, scene.ringsPassed, s.ringTotal, scene.deadRings, `landfall ${s.landfall}`);
  goalsCard(ctx, 16, 254, 204, 112, scene.goals);
  speedTape(ctx, 16, 374, 92, s.speed, s.stall);
  // Right column: the decision, then the altitude tape.
  decisionCard(ctx, width - 216, 134, 200, 154, {
    title: s.bingo ? 'FUEL AT THE RESERVE' : 'AIRFRAME AND FUEL',
    rows: [
      ['AIRFRAME', `${Math.round(s.hull * 100)}% · ${s.water > 0.05 ? 'WATER IN' : 'NO WATER'}`],
      ['FUEL', `${Math.round(s.fuel)} L · ${s.bingo ? 'BINGO' : 'ABOVE RESERVE'}`],
      ['HOME', `${(s.home / 1000).toFixed(1)} KM`],
    ],
    actions: s.bingo ? [{ label: 'BINGO: TURN FOR HOME', pressed: true }, { label: 'G: GO AROUND', pressed: false }] : [{ label: 'PRESS G: GO AROUND', pressed: false }],
  });
  altTape(ctx, width - 80, 300, 120, s.altitude);
  compassStrip(ctx, width / 2, RADIO_TOP - 44 - 40, 260, s.heading, scene.bearing);
  // Callouts, kept in the open band between the columns.
  callout(ctx, 590, 204, 548, 252, 'STORM WALL', `${Math.round(s.gust * 40)} KT GUST · ${s.wall.toFixed(1)} KM`);
  callout(ctx, 560, 446, 500, 414, 'RUNWAY 27', `HOME PAD · ${Math.round(s.home)} M TO GO`);
  callout(ctx, 280, 170, 360, 222, `RING ${Math.min(scene.ringsPassed + 1, s.ringTotal)} OF ${s.ringTotal}`, Number.isFinite(scene.bearing) ? `ON RAILS · BRG ${Math.round(scene.bearing)}` : 'ON RAILS');
  radioStrip(ctx, width, height, scene.radioLine);
  brassPanel(ctx, width, height, {
    speed: s.speed, alt: s.altitude, ball: s.ball, bank: s.bank, throttle: s.throttle, fuel: s.fuel, engine: s.engine, gust: s.gust,
    lamps: [['GEAR', s.gear], ['FLAPS', s.flaps], ['LOW FUEL', s.bingo], ['BINGO', s.bingo], ['GO AROUND', s.goAround], ['STALL', s.stallWarn], ['HOT', s.hot], ['RADIO', false]],
  });
}

// ── sheet 2: cockpit, final approach ────────────────────────────────────────────────────────
export function drawCockpitSheet(ctx, width, height, scene) {
  sunsetSky(ctx, width, height, 1.6);
  sea(ctx, width, height, height * 0.5);
  // The water lane ahead, from above the nose.
  ctx.fillStyle = 'rgba(242, 177, 52, 0.14)';
  ctx.beginPath();
  ctx.moveTo(width * 0.5 - 30, height * 0.5);
  ctx.lineTo(width * 0.5 + 30, height * 0.5);
  ctx.lineTo(width * 0.5 + 170, PANEL_TOP - 24);
  ctx.lineTo(width * 0.5 - 170, PANEL_TOP - 24);
  ctx.closePath();
  ctx.fill();
  for (let index = 0; index < 10; index += 1) {
    const t = index / 9;
    const y = height * 0.5 + t * (PANEL_TOP - 24 - height * 0.5);
    const spread = 34 + t * 136;
    ctx.fillStyle = `rgba(242, 177, 52, ${0.35 + t * 0.4})`;
    ctx.fillRect(width * 0.5 - spread, y, spread * 2, 2 + t * 2);
  }
  // The pad at the lane's end, and the medevac boat down on it.
  ctx.strokeStyle = 'rgba(242, 177, 52, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(width * 0.5, height * 0.52, 60, 14, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1;
  drawAircraft(ctx, width * 0.5, height * 0.535, 3.2, 0, 0, { throttle: 0, gear: true, flaps: 0, rescuees: 1, time: 8 });
  // Our own boat, low and left, over the water.
  drawAircraft(ctx, width * 0.17, height * 0.62, 8, -4, 2, { throttle: 0.25, gear: true, flaps: 2, rescuees: 1, time: 8 });
  titleBar(ctx, width, 'SORTIE 4 · MEDEVAC · FINAL APPROACH');
  statusRow(ctx, width, 50, { sortie: '4 · MEDEVAC', clock: '16:12', rescued: '1/1', score: '86400' });
  // The checklist card, with the unticked items showing their consequences.
  card(ctx, 16, 96, 300, 176);
  heading(ctx, 'APPROACH CHECKLIST', 28, 112);
  scene.checklist.slice(0, 5).forEach((item, index) => {
    const iy = 134 + index * 27;
    text(ctx, item.ticked ? '[x]' : '[ ]', 28, iy, 10, item.ticked ? 'rgba(95, 194, 126, 0.95)' : FAINT);
    text(ctx, item.label, 54, iy, 10, item.ticked ? INK : DIM);
    if (!item.ticked && item.consequence) text(ctx, item.consequence, 54, iy + 12, 8, 'rgba(242, 177, 52, 0.85)');
  });
  // The go-around decision.
  decisionCard(ctx, 16, 284, 300, 118, {
    title: 'FINAL: SINKING, SLOW',
    rows: [
      ['SINK', `${scene.sink.toFixed(1)} M/S AT ${Math.round(scene.altitude)} FT`],
      ['PRICE', '1200 PTS · 40 S'],
      ['LANE', 'CLEAR · PAD LIT'],
    ],
    actions: [{ label: 'PRESS G: GO AROUND', pressed: true }],
  });
  compassStrip(ctx, width / 2, RADIO_TOP - 44 - 40, 260, scene.heading, scene.bearing);
  speedTape(ctx, width - 80, 96, 160, scene.speed, scene.stall);
  altTape(ctx, width - 80, 266, 120, scene.altitude);
  // Goals, right, above the panel.
  card(ctx, width - 220, 398, 204, 66);
  heading(ctx, 'GOALS', width - 208, 414);
  scene.goals.slice(0, 3).forEach((goal, index) => {
    text(ctx, goal.state === 'done' ? '[x]' : '[ ]', width - 208, 430 + index * 12, 9, goal.state === 'done' ? 'rgba(95, 194, 126, 0.95)' : FAINT);
    text(ctx, goal.text, width - 184, 430 + index * 12, 9, DIM);
  });
  radioStrip(ctx, width, height, scene.radioLine);
  brassPanel(ctx, width, height, {
    speed: scene.speed, alt: scene.altitude, ball: scene.ball, bank: scene.bank, throttle: scene.throttle, fuel: scene.fuel, engine: scene.engine, gust: scene.gust,
    lamps: [['GEAR', scene.gear], ['FLAPS', scene.flaps], ['LOW FUEL', scene.bingo], ['BINGO', scene.bingo], ['GO AROUND', true], ['STALL', scene.stallWarn], ['HOT', scene.hot], ['RADIO', false]],
  });
}

// ── sheet 3: turnaround, the ramp ───────────────────────────────────────────────────────────
export function drawTurnaroundSheet(ctx, width, height, scene) {
  // The ramp at dusk: a hangar-lit quay, the boat tied alongside, the crew and the storm coming.
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, '#1b1a20');
  grad.addColorStop(0.5, '#262228');
  grad.addColorStop(1, '#12100e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
  // The storm on the horizon behind the hangar.
  ctx.fillStyle = 'rgba(30, 32, 42, 0.7)';
  ctx.fillRect(0, height * 0.3, width, 18);
  ctx.strokeStyle = 'rgba(210, 200, 190, 0.2)';
  for (let index = 0; index < 30; index += 1) {
    const rx = (index * 41) % width;
    ctx.beginPath();
    ctx.moveTo(rx, height * 0.3);
    ctx.lineTo(rx - 6, height * 0.3 + 16);
    ctx.stroke();
  }
  // Water in front of the quay, the quay edge, and the ramp behind it.
  ctx.fillStyle = 'rgba(60, 96, 104, 0.35)';
  ctx.fillRect(0, 470, width, 50);
  ctx.strokeStyle = 'rgba(160, 200, 200, 0.12)';
  for (let index = 0; index < 12; index += 1) {
    const y = 474 + index * 4;
    ctx.beginPath();
    ctx.moveTo((index * 83) % width, y);
    ctx.lineTo(((index * 83) % width) + 90, y);
    ctx.stroke();
  }
  ctx.fillStyle = '#1d2422';
  ctx.fillRect(0, 520, width, height - 520);
  ctx.fillStyle = 'rgba(242, 177, 52, 0.35)';
  ctx.fillRect(0, 518, width, 2);
  // The hangar behind the ramp, its mouth lit.
  ctx.fillStyle = '#20262a';
  ctx.fillRect(width - 340, 340, 340, 180);
  ctx.fillStyle = 'rgba(242, 177, 52, 0.25)';
  ctx.fillRect(width - 310, 370, 280, 130);
  ctx.strokeStyle = 'rgba(242, 177, 52, 0.4)';
  for (let index = 0; index < 6; index += 1) {
    ctx.beginPath();
    ctx.moveTo(width - 310, 370 + index * 26);
    ctx.lineTo(width - 30, 370 + index * 26);
    ctx.stroke();
  }
  // Hangar lights over the cards.
  const light = ctx.createRadialGradient(width * 0.3, 120, 10, width * 0.3, 120, 420);
  light.addColorStop(0, 'rgba(242, 177, 52, 0.18)');
  light.addColorStop(1, 'rgba(242, 177, 52, 0)');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, width, 420);
  // The boat moored on the water, shadow under it, lines to the quay.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.ellipse(width * 0.32, 512, 80, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  drawAircraft(ctx, width * 0.32, 500, 6, 0, 0, { throttle: 0, gear: false, flaps: 0, rescuees: 0, time: 4 });
  ctx.strokeStyle = 'rgba(232, 224, 200, 0.35)';
  ctx.beginPath();
  ctx.moveTo(width * 0.32 - 24, 506);
  ctx.lineTo(width * 0.32 - 60, 522);
  ctx.moveTo(width * 0.32 + 24, 506);
  ctx.lineTo(width * 0.32 + 64, 522);
  ctx.stroke();
  // The crew on the quay, a work light and crates.
  for (let index = 0; index < 3; index += 1) {
    const px = width - 290 + index * 46;
    ctx.fillStyle = 'rgba(232, 224, 200, 0.45)';
    ctx.fillRect(px, 556, 5, 22);
    ctx.beginPath();
    ctx.arc(px + 2.5, 550, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  const workLight = ctx.createRadialGradient(width - 270, 540, 2, width - 270, 540, 90);
  workLight.addColorStop(0, 'rgba(255, 230, 170, 0.5)');
  workLight.addColorStop(1, 'rgba(255, 230, 170, 0)');
  ctx.fillStyle = workLight;
  ctx.fillRect(width - 370, 450, 200, 180);
  ctx.fillStyle = 'rgba(120, 90, 50, 0.7)';
  ctx.fillRect(width - 170, 560, 40, 20);
  ctx.fillRect(width - 120, 568, 26, 12);
  titleBar(ctx, width, `TURNAROUND · SORTIE ${scene.sortie} · THE RAMP`);
  statusRow(ctx, width, 50, { sortie: `${scene.sortie}/9 · TURNAROUND`, clock: scene.clock, rescued: `${scene.rescued}/3`, score: `${scene.score}` });
  // Storm minutes.
  card(ctx, width - 296, 96, 280, 62);
  heading(ctx, 'STORM MINUTES', width - 284, 112);
  text(ctx, `TYPHOON NO. 9 LANDFALL IN 00:${scene.minutes}:14`, width - 284, 132, 11, INK);
  text(ctx, 'GUSTS RISING · SEA STATE 5', width - 284, 148, 9, DIM);
  // Pick 1 of 3.
  text(ctx, 'PICK 1 OF 3', 16, 112, 13, INK, 'left', FONT.display);
  text(ctx, 'BUDGET 1800 · 0 REFITS · REFUEL / REPAIR / REFIT', 16, 128, 9, DIM);
  drawTurnaround(ctx, scene.cards, 16, 144, width - 330, 150);
  // The boat's state after the sortie.
  card(ctx, 16, 306, width - 330, 80);
  heading(ctx, 'THE BOAT', 28, 322);
  const rows = [
    ['FUEL', scene.turnaround.fuel / 90],
    ['HULL', scene.turnaround.hull],
    ['ENGINE', scene.turnaround.engine],
    ['RADIO', scene.turnaround.radio],
  ];
  rows.forEach(([label, frac], index) => {
    const bx = 28 + (index % 2) * 330;
    const by = 342 + Math.floor(index / 2) * 22;
    text(ctx, label, bx, by, 8, FAINT);
    ctx.fillStyle = 'rgba(232, 224, 200, 0.15)';
    ctx.fillRect(bx + 50, by - 7, 200, 6);
    ctx.fillStyle = frac > 0.5 ? 'rgba(95, 194, 126, 0.9)' : frac > 0.25 ? COLORS.amber : COLORS.red;
    ctx.fillRect(bx + 50, by - 7, 200 * Math.max(0, Math.min(1, frac)), 6);
  });
  // The mechanic's line, clear of the boat.
  card(ctx, 16, 394, width - 330, 70, 0.95);
  heading(ctx, 'ANH TU · CREW CHIEF', 28, 410);
  text(ctx, 'Two more hard landings and this hull is a colander. Patch it.', 28, 428, 10, INK);
  text(ctx, 'You came back on fumes. Fill the tanks or plan a shorter leg.', 28, 444, 10, INK);
  radioStrip(ctx, width, height, 'Ramp to HaiAu07: tide turns at 19:00. Your call by then.');
}

// ── sheet 4: everyone home, the debrief record ──────────────────────────────────────────────
export function drawHomeSheet(ctx, width, height, scene) {
  ctx.fillStyle = '#111715';
  ctx.fillRect(0, 0, width, height);
  titleBar(ctx, width, 'EVERYONE HOME · RUN DEBRIEF');
  statusRow(ctx, width, 50, { sortie: `${scene.sorties.length}/9 FLOWN`, clock: scene.clock, rescued: `${scene.saved}/${scene.people.length}`, score: `${scene.total}` });
  // The grade: the game's own ladder tops out at GREASER, which the run card marks S tier.
  card(ctx, 16, 96, 220, 140);
  heading(ctx, 'FINAL GRADE', 28, 114);
  text(ctx, 'GREASER', 28, 168, 38, COLORS.amber, 'left', FONT.display);
  text(ctx, 'S TIER · TOP OF THE LADDER', 28, 188, 9, INK);
  text(ctx, `${scene.total} PTS · ${scene.sorties.length} SORTIES`, 28, 208, 10, INK);
  text(ctx, `${scene.saved} OF ${scene.people.length} BROUGHT HOME`, 28, 224, 8, DIM);
  // The recorder graph: the run's traces, stamped REC.
  card(ctx, 248, 96, width - 264, 230);
  heading(ctx, 'RECORDER · WHOLE RUN', 262, 114);
  text(ctx, 'REC', width - 308, 114, 10, COLORS.red, 'right', FONT.display);
  ctx.fillStyle = COLORS.red;
  ctx.beginPath();
  ctx.arc(width - 300, 110, 4, 0, Math.PI * 2);
  ctx.fill();
  drawRecorderGraph(ctx, scene.trace, 262, 128, width - 292, 180);
  // The people home.
  card(ctx, 16, 250, 220, 170);
  heading(ctx, 'EVERYONE HOME', 28, 268);
  scene.people.forEach((person, index) => {
    text(ctx, person.saved ? '[x]' : '[ ]', 28, 288 + index * 20, 9, person.saved ? 'rgba(95, 194, 126, 0.95)' : FAINT);
    text(ctx, person.name, 50, 288 + index * 20, 9, person.saved ? INK : DIM);
    text(ctx, person.role.toUpperCase(), 196, 288 + index * 20, 8, FAINT, 'right');
  });
  // The last sortie's rungs.
  card(ctx, 248, 336, width - 264, 118);
  heading(ctx, 'LAST SORTIE · THE LADDER', 262, 354);
  scene.rungs.slice(0, 5).forEach((rung, index) => {
    const ry = 372 + index * 17;
    text(ctx, `${rung.points >= 0 ? '+' : ''}${rung.points}`, 262, ry, 10, rung.points >= 0 ? 'rgba(95, 194, 126, 0.9)' : COLORS.red);
    text(ctx, rung.label, 330, ry, 10, INK);
    text(ctx, rung.detail, 650, ry, 9, DIM);
  });
  // Best of each sortie.
  card(ctx, 16, 432, 220, 92);
  heading(ctx, 'BEST SORTIE', 28, 450);
  text(ctx, scene.best.mission, 28, 472, 13, COLORS.amber, 'left', FONT.display);
  text(ctx, `${scene.best.points} PTS · SORTIE ${scene.best.sortie}`, 28, 488, 9, INK);
  text(ctx, `${scene.best.grade} · ${scene.best.section}`, 28, 504, 8, DIM);
  // The record of the run: one row per sortie, then the feats and the total.
  card(ctx, 248, 464, width - 264, 146);
  heading(ctx, 'SORTIE RECORD', 262, 482);
  text(ctx, 'GRADE', width - 150, 482, 8, FAINT, 'right');
  text(ctx, 'PTS', width - 80, 482, 8, FAINT, 'right');
  scene.sorties.forEach((row, index) => {
    const ry = 500 + index * 10.5;
    text(ctx, `${row.sortie}. ${row.mission}`, 262, ry, 9, INK);
    text(ctx, row.grade, width - 150, ry, 9, row.grade === 'GREASER' ? COLORS.amber : DIM, 'right');
    text(ctx, `${row.points}`, width - 80, ry, 9, INK, 'right');
  });
  text(ctx, `${scene.feats}/20 FEATS · ${scene.saved} PEOPLE BROUGHT HOME`, 262, 600, 9, COLORS.amber);
  text(ctx, 'TYPHOON NO. 9 · ALL FRONTS CLEARED', width - 280, 600, 8, DIM, 'right');
  radioStrip(ctx, width, height, 'Base to Squall Line: that is everyone. Come home.');
}

function drawRecorderGraph(ctx, trace, x, y, width, height) {
  ctx.strokeStyle = 'rgba(185, 141, 79, 0.25)';
  for (let row = 1; row < 6; row += 1) {
    ctx.beginPath();
    ctx.moveTo(x, y + (row / 6) * height);
    ctx.lineTo(x + width, y + (row / 6) * height);
    ctx.stroke();
  }
  const series = [
    { data: trace.altitude, colour: '#7fc8f0', scale: Math.max(1, ...trace.altitude), label: 'ALT m' },
    { data: trace.speed, colour: '#f2b134', scale: Math.max(1, ...trace.speed), label: 'SPD m/s' },
    { data: trace.sink, colour: '#d94f3d', scale: Math.max(1, ...trace.sink), label: 'SINK m/s' },
  ];
  for (const line of series) {
    if (line.data.length < 2) continue;
    ctx.strokeStyle = line.colour;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    line.data.forEach((value, index) => {
      const px = x + (index / (line.data.length - 1)) * width;
      const py = y + height - (value / line.scale) * (height - 20);
      if (index === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }
  // The legend across the top band, where the curves sit low.
  ctx.font = `9px ${FONT.mono}`;
  ctx.textAlign = 'left';
  series.forEach((line, index) => {
    ctx.fillStyle = line.colour;
    ctx.fillText(line.label, x + 6 + index * 70, y + 10);
  });
}
