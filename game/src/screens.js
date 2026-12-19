// The screens: title, sortie board, flight (cockpit and chase), debrief, turnaround and the
// ending. Each is a function that reads a run or a session and paints it; none of them changes
// the game's state, so the same functions paint the live game and the staged screenshots.
import { COLORS, FONT, GAME } from './config.js';
import { drawSky, drawLightning } from './skyRenderer.js';
import { drawSea } from './seaRenderer.js';
import { createKarstWorld, drawKarstWorld } from './karstWorld.js';
import { drawRings, drawRunwayEdge } from './rings.js';
import { drawPapi } from './runway.js';
import { drawRain } from './rainAndSpray.js';
import { drawHud } from './hud.js';
import { drawCockpit } from './cockpitView.js';
import { drawAircraft, drawAircraftProfile } from './aircraft.js';
import { drawSortieBoard, SORTIE_STATE } from './sortieBoard.js';
import { drawDebrief, drawDebriefGraph } from './debrief.js';
import { drawTurnaround } from './turnaroundEconomy.js';
import { readInstruments, papiLamps } from './instrumentPanel.js';
import { annunciatorCascade } from './annunciatorCascade.js';
import { distanceHome } from './sortieRun.js';
import { currentRingBearing, currentRingDistance } from './ringThreading.js';
import { aircraftOnScreen } from './chaseCamera.js';
import { formatClock, formatNumber } from './mathUtil.js';
import { drawChartPlotter } from './chartPlotter.js';
import { drawHeadingStrip } from './headingStrip.js';
import { crewNotes } from './mechanicCrew.js';
import { ledgerSummary } from './scoreLedger.js';
import { featCount } from './featLedger.js';
import { HOME_PAD } from './karstWorld.js';

const W = GAME.width;
const H = GAME.height;

function text(ctx, value, x, y, size, colour = COLORS.ink, align = 'left', font = FONT.body) {
  ctx.font = `${size}px ${font}`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.fillText(value, x, y);
}

function vignette(ctx, width, height) {
  const grad = ctx.createRadialGradient(width / 2, height * 0.45, height * 0.3, width / 2, height * 0.5, height * 0.95);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
}

// ── title ────────────────────────────────────────────────────────────────────────────────────

export function drawTitle(ctx, width, height, context = {}) {
  const time = context.time ?? 0;
  const horizon = height * 0.52;
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, '#0a1622');
  sky.addColorStop(0.6, '#27445c');
  sky.addColorStop(1, '#c98a5e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, horizon);
  const sea = ctx.createLinearGradient(0, horizon, 0, height);
  sea.addColorStop(0, '#12363a');
  sea.addColorStop(1, '#061417');
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizon, width, height - horizon);
  // Karst silhouettes on the horizon.
  ctx.fillStyle = 'rgba(30, 42, 38, 0.85)';
  for (let index = 0; index < 7; index += 1) {
    const x = (index * 173 + 40) % width;
    const h = 40 + ((index * 53) % 70);
    ctx.beginPath();
    ctx.moveTo(x - 40, horizon + 2);
    ctx.quadraticCurveTo(x - 20, horizon - h, x + 6, horizon - h * 0.9);
    ctx.quadraticCurveTo(x + 26, horizon - h * 0.5, x + 46, horizon + 2);
    ctx.closePath();
    ctx.fill();
  }
  // A rain wall in the distance.
  ctx.fillStyle = 'rgba(22, 36, 43, 0.55)';
  ctx.beginPath();
  ctx.moveTo(width * 0.55, horizon);
  for (let x = width * 0.55; x <= width; x += 18) ctx.lineTo(x, horizon - 90 - Math.sin(x * 0.02 + time) * 14);
  ctx.lineTo(width, horizon);
  ctx.closePath();
  ctx.fill();

  vignette(ctx, width, height);

  text(ctx, 'SQUALL LINE', width / 2, height * 0.28, 64, COLORS.ink, 'center', FONT.display);
  text(ctx, 'HaiAu07 · Ha Long Bay · before Typhoon No. 9', width / 2, height * 0.34, 15, 'rgba(232, 224, 200, 0.8)', 'center', FONT.mono);
  text(ctx, 'A rescue flying boat, nine sorties, three storm fronts:', width / 2, height * 0.62, 13, 'rgba(232, 224, 200, 0.7)', 'center');
  text(ctx, 'fly the rings, find the rescuees, land on the water lane.', width / 2, height * 0.65, 13, 'rgba(232, 224, 200, 0.7)', 'center');
  text(ctx, 'PRESS SPACE TO BOARD', width / 2, height * 0.78, 16, COLORS.amber, 'center', FONT.mono);
  if (context.summary) text(ctx, context.summary, width / 2, height * 0.86, 12, 'rgba(232, 224, 200, 0.6)', 'center', FONT.mono);
  text(ctx, 'W A S D / arrows to fly · SHIFT/CTRL throttle · G gear · F flaps · C camera · K checklist', width / 2, height - 14, 10, 'rgba(232, 224, 200, 0.45)', 'center', FONT.mono);
}

// ── sortie board ────────────────────────────────────────────────────────────────────────────

export function drawBoard(ctx, width, height, run) {
  ctx.fillStyle = '#101713';
  ctx.fillRect(0, 0, width, height);
  // A thin horizon of the bay behind the board.
  const grad = ctx.createLinearGradient(0, 0, 0, height * 0.35);
  grad.addColorStop(0, '#223b46');
  grad.addColorStop(1, '#101713');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height * 0.35);

  text(ctx, 'SORTIE BOARD', 28, 42, 26, COLORS.ink, 'left', FONT.display);
  text(ctx, `SQUALL LINE · ${run.board.missions.filter((m) => m.state === SORTIE_STATE.FLOWN).length}/9 FLOWN · ${run.scores.total} PTS`, 28, 62, 12, 'rgba(232, 224, 200, 0.65)', 'left', FONT.mono);

  drawSortieBoard(ctx, run.board, 24, 84, 610, 420);

  // The selected card's detail.
  const entry = run.board.missions[run.board.selected];
  const px = 656;
  let py = 100;
  text(ctx, `${entry.mission.id}. ${entry.mission.name}`, px, py, 22, COLORS.ink, 'left', FONT.display);
  py += 26;
  text(ctx, `FRONT ${entry.mission.front} · ${entry.mission.rings} RINGS · ${entrymission(entry)}`, px, py, 11, COLORS.amber, 'left', FONT.mono);
  py += 22;
  for (const line of wrap(entry.mission.note, 44)) {
    text(ctx, line, px, py, 12, 'rgba(232, 224, 200, 0.75)');
    py += 17;
  }
  py += 8;
  text(ctx, `Rescue: ${entry.mission.rescue} · fuel aboard ${entry.mission.fuel} L`, px, py, 11, 'rgba(232, 224, 200, 0.6)', 'left', FONT.mono);
  py += 26;

  // The boat's state and the crew.
  const t = run.turnaround;
  text(ctx, 'THE BOAT', px, py, 13, COLORS.ink, 'left', FONT.mono);
  py += 18;
  const bars = [['FUEL', t.fuel / 90], ['HULL', t.hull], ['ENGINE', t.engine], ['RADIO', t.radio]];
  for (const [label, value] of bars) {
    text(ctx, label, px, py, 10, 'rgba(232, 224, 200, 0.7)', 'left', FONT.mono);
    ctx.fillStyle = 'rgba(232, 224, 200, 0.12)';
    ctx.fillRect(px + 56, py - 8, 150, 7);
    ctx.fillStyle = value < 0.4 ? COLORS.red : value < 0.7 ? COLORS.amber : COLORS.green;
    ctx.fillRect(px + 56, py - 8, 150 * Math.max(0, Math.min(1, value)), 7);
    py += 16;
  }
  const notes = crewNotes(t);
  py += 6;
  for (const note of notes.slice(0, 2)) {
    text(ctx, `${note.name}:`, px, py, 10, note.urgent ? COLORS.red : COLORS.amber, 'left', FONT.mono);
    py += 13;
    for (const line of wrap(note.line, 46)) {
      text(ctx, line, px, py, 10, 'rgba(232, 224, 200, 0.6)');
      py += 12;
    }
  }

  // The refit cards, priced, across the bottom.
  drawTurnaround(ctx, run.cards, 24, 512, 610, 112);
  text(ctx, `BUDGET ${t.budget - t.spent} · ${t.picks.length} refits`, 656, 532, 11, 'rgba(232, 224, 200, 0.7)', 'left', FONT.mono);

  const prompt = entry.state === SORTIE_STATE.NEXT ? 'ENTER: FLY THIS SORTIE' : entry.state === SORTIE_STATE.FLOWN ? 'ENTER: FLY IT AGAIN' : 'LOCKED: FLY THE EARLIER SORTIES';
  text(ctx, prompt, width - 28, height - 22, 13, COLORS.amber, 'right', FONT.mono);
}

function entrymission(entry) {
  return entry.mission.rescue.toUpperCase();
}

// ── flight ──────────────────────────────────────────────────────────────────────────────────

/** Everything the views and the panel read for one frame of a sortie. */
export function flightContext(session, time) {
  const ins = readInstruments({
    state: session.state,
    engine: session.engine,
    fuel: session.fuel,
    heading: session.state.heading,
    massFactor: 1 + (session.rescued > 0 ? 0.08 : 0),
    drift: session.gyro.drift,
  });
  const home = distanceHome(session.state);
  const annunciators = annunciatorCascade(
    {
      fuel: session.fuel,
      distanceHome: home,
      speed: session.state.airspeed,
      throttle: session.state.throttle,
      enginePower: session.engine.power,
      stall: ins.buffet > 0.1,
      gear: session.state.gear,
      gearTransit: false,
      flapsTransit: false,
      electrical: true,
      waterInHull: session.hull.water,
      // Unstable approach: too fast to settle, or sinking hard near the water.
      goAround: session.state.airspeed > 46 || (session.state.y < 40 && session.state.verticalSpeed < -4.5),
    },
    session.state,
    session.engine,
  );
  const toThreshold = Math.max(1, home - HOME_PAD.length / 2);
  return {
    ins,
    annunciators,
    papiLamps: papiLamps(ins.altitude, toThreshold, toThreshold * 0.172),
    papiRunway: papiLamps(ins.altitude, toThreshold, toThreshold * 0.172),
    bearing: currentRingBearing(session.threading, session.state.x, session.state.z),
    ringDistance: currentRingDistance(session.threading, session.state.x, session.state.z),
    home,
    checklist: session.checklist,
    clock: session.clock,
    mission: `SORTIE ${session.mission.id} · ${session.mission.name}`,
    front: `FRONT ${session.mission.front}`,
    wall: session.weather.wall,
    time,
  };
}

/** The world behind both views: sky, sea, karst, rings, runway, rain. */
function drawWorld(ctx, session, camera, dt, time) {
  ctx.save();
  ctx.translate(0, -camera.bank * 0.6);
  drawSky(ctx, camera, { storm: Math.max(0.35, session.weather.wall), time, flash: session.flash ?? 0 });
  drawSea(ctx, camera, { seaState: session.weather.seaState, time, rain: session.weather.rain });
  drawKarstWorld(ctx, camera, session.world, { time, flash: session.flash ?? 0 });
  drawRings(ctx, camera, session.rings, session.threading.current);
  drawRunwayEdge(ctx, camera, time);
  drawPapi(ctx, camera);
  ctx.restore();
  if (session.rain) drawRain(ctx, session.rain, camera, dt, session.weather.rain, 0.25, time);
}

export function drawFlight(ctx, session, width, height, dt, time) {
  const context = flightContext(session, time);
  const camera = session.camera;
  camera.width = width;
  camera.height = height;
  drawWorld(ctx, session, camera, dt, time);

  if (session.view === 'chase') {
    const spot = aircraftOnScreen(session.chase, { width, height });
    drawAircraft(ctx, spot.x, spot.y, spot.scale, session.state.bank, session.state.pitch, {
      throttle: session.state.throttle,
      flaps: session.state.flaps,
      rescuees: session.rescued,
      damage: 1 - session.engine.health,
      time,
    });
    drawHud(ctx, width, height, context.ins, {
      bearing: context.bearing,
      ringCue: session.threading.current < session.rings.length ? { relative: ((context.bearing - session.state.heading + 540) % 360) - 180, distance: context.ringDistance, label: `${session.mission.id}.${session.threading.current + 1}` } : null,
      wind: session.weather.gust * 360,
      bingo: session.wasAtBingo,
      stall: context.ins.buffet > 0.1,
      time,
      mission: context.mission,
      front: context.front,
      wall: context.wall,
    });
    drawMiniPanel(ctx, width, height, { ...context, turnCoordinator: session.tc });
  } else {
    drawHud(ctx, width, height, context.ins, {
      bearing: context.bearing,
      ringCue: session.threading.current < session.rings.length ? { relative: ((context.bearing - session.state.heading + 540) % 360) - 180, distance: context.ringDistance, label: `${session.mission.id}.${session.threading.current + 1}` } : null,
      wind: session.weather.gust * 360,
      bingo: session.wasAtBingo,
      stall: context.ins.buffet > 0.1,
      time,
      mission: context.mission,
      front: context.front,
      wall: context.wall,
    });
    drawCockpit(ctx, width, height, {
      instruments: context.ins,
      turnCoordinator: session.tc,
      annunciators: context.annunciators,
      checklist: session.checklist,
      papiLamps: context.papiLamps,
      clock: session.clock,
      mission: context.mission,
      wiper: Math.sin(time * 2.4) * 0.5 + 0.5,
    });
  }

  // The radio's last lines, above the panel.
  const radioY = session.view === 'chase' ? height - 130 : 408;
  session.radio.lines.forEach((line, index) => {
    const age = 10 - line.age;
    if (age <= 0) return;
    const alpha = Math.min(1, age / 2);
    ctx.globalAlpha = alpha;
    text(ctx, `${line.speaker.toUpperCase()}:`, 20, radioY + index * 15, 10, COLORS.amber, 'left', FONT.mono);
    text(ctx, line.text, 96, radioY + index * 15, 10, 'rgba(232, 224, 200, 0.85)', 'left', FONT.mono);
    ctx.globalAlpha = 1;
  });

  if (session.showChecklist) drawChecklist(ctx, session);
}

function drawMiniPanel(ctx, width, height, context) {
  const ins = context.ins;
  const y = height - 54;
  ctx.fillStyle = 'rgba(14, 19, 17, 0.85)';
  ctx.fillRect(width / 2 - 240, y, 480, 40);
  ctx.strokeStyle = 'rgba(185, 141, 79, 0.5)';
  ctx.strokeRect(width / 2 - 239.5, y + 0.5, 479, 39);
  const cells = [
    ['KIAS', Math.round(ins.airspeed)],
    ['ALT FT', Math.round(ins.altitude)],
    ['HDG', Math.round(ins.heading).toString().padStart(3, '0')],
    ['V/S', Math.round(ins.verticalSpeed)],
    ['FUEL L', Math.round(ins.fuelLitres)],
    ['BALL', (context.turnCoordinator?.ball ?? 0).toFixed(1)],
  ];
  cells.forEach(([label, value], index) => {
    const cx = width / 2 - 240 + 40 + index * 80;
    text(ctx, label, cx, y + 14, 8, 'rgba(232, 224, 200, 0.5)', 'center', FONT.mono);
    text(ctx, `${value}`, cx, y + 31, 13, COLORS.amber, 'center', FONT.mono);
  });
  drawHeadingStrip(ctx, width / 2 - 150, y - 30, 300, ins.heading, context.bearing);
}

function drawChecklist(ctx, session) {
  const x = 330;
  const y = 150;
  const w = 330;
  const h = 200 + session.checklist.length * 20;
  ctx.fillStyle = 'rgba(232, 224, 200, 0.95)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = COLORS.brassDark;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  text(ctx, 'WATER LANDING CHECKLIST', x + 14, y + 26, 14, '#1a1d18', 'left', FONT.mono);
  session.checklist.forEach((item, index) => {
    const iy = y + 52 + index * 20;
    text(ctx, `${item.ticked ? (item.ok ? '[x]' : '[!]') : '[ ]'} ${item.label}`, x + 14, iy, 12, item.ticked ? (item.ok ? '#2c6b3c' : '#a33a2a') : '#1a1d18', 'left', FONT.mono);
    if (item.ticked && !item.ok) text(ctx, item.consequence, x + 220, iy, 9, '#a33a2a', 'left', FONT.mono);
  });
  text(ctx, `1-${session.checklist.length} to tick · K to close`, x + 14, y + h - 16, 10, 'rgba(26, 29, 24, 0.6)', 'left', FONT.mono);
}

/** A small chart inset for the flight view, bottom right of the window. */
export function drawFlightChart(ctx, session, width, height) {
  drawChartPlotter(ctx, session.chart, {
    x: width - 180,
    y: 100,
    width: 160,
    height: 120,
    boat: { x: session.state.x, z: session.state.z, heading: session.state.heading },
    rings: session.rings,
    fronts: session.storm.fronts,
    world: session.world,
    currentRing: session.threading.current,
  });
}

// ── debrief ────────────────────────────────────────────────────────────────────────────────

export function drawDebriefScreen(ctx, width, height, debrief) {
  ctx.fillStyle = '#101713';
  ctx.fillRect(0, 0, width, height);
  drawDebrief(ctx, debrief, 28, 44, width);
  drawDebriefGraph(ctx, debrief.trace, 28, 330, width - 56, 150);
  text(ctx, 'SPACE: TURNAROUND', width - 28, height - 22, 13, COLORS.amber, 'right', FONT.mono);
}

// ── ending ────────────────────────────────────────────────────────────────────────────────

export function drawEnding(ctx, width, height, run) {
  ctx.fillStyle = '#0b1216';
  ctx.fillRect(0, 0, width, height);
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, 'rgba(39, 68, 92, 0.6)');
  grad.addColorStop(1, 'rgba(11, 18, 22, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
  text(ctx, 'EVERYONE HOME', width / 2, 90, 40, COLORS.ink, 'center', FONT.display);
  text(ctx, 'The lamp is lit. The bay is quiet. Typhoon No. 9 passes to the north.', width / 2, 118, 13, 'rgba(232, 224, 200, 0.7)', 'center');
  const rows = run.scores.rows;
  rows.forEach((row, index) => {
    const y = 170 + index * 26;
    text(ctx, `${row.mission}`, 120, y, 12, 'rgba(232, 224, 200, 0.8)', 'left', FONT.mono);
    text(ctx, row.grade ?? '', 560, y, 12, row.grade === 'WRECK' ? COLORS.red : COLORS.amber, 'left', FONT.mono);
    text(ctx, `${row.points}`, 760, y, 12, COLORS.ink, 'right', FONT.mono);
  });
  text(ctx, `TOTAL ${formatNumber(run.scores.total)} PTS`, width / 2, height - 110, 20, COLORS.amber, 'center', FONT.mono);
  text(ctx, `${featCount(run.feats)}/20 feats · ${run.cast.savedCount()} people brought home`, width / 2, height - 86, 12, 'rgba(232, 224, 200, 0.7)', 'center', FONT.mono);
  text(ctx, 'SPACE: A NEW RUN', width / 2, height - 30, 14, COLORS.ink, 'center', FONT.mono);
}

// ── helpers ───────────────────────────────────────────────────────────────────────────────

export function wrap(textValue, size) {
  const words = textValue.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    if ((line + ' ' + word).trim().length > size) {
      lines.push(line);
      line = word;
    } else line = (line + ' ' + word).trim();
  }
  if (line) lines.push(line);
  return lines;
}

export { drawAircraftProfile, ledgerSummary, crewNotes, formatClock };
