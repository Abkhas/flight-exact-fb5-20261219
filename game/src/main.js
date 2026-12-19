// Boot and the one loop. Input is read every frame, the run and the sortie advance in fixed
// 1/60 s steps, and the screen paints what is there. The run moves between the title, the
// sortie board, flight, debrief and the ending.
//
// ?shot=NAME (with &seed=N) stages that shot instead of running the loop, paints it, and sets
// window.__shotReady for the screenshot script.
import { GAME, TUNING } from './config.js';
import { createInputMap, KEY } from './inputMap.js';
import { createSoundEngine } from './soundEngine.js';
import { createSaveSlots } from './saveSlots.js';
import { createRun, startNextSortie, finishSortie, buyCard } from './run.js';
import { advanceSortie, autoPilot } from './sortieRun.js';
import { drawTitle, drawBoard, drawFlight, drawFlightChart, drawDebriefScreen, drawEnding } from './screens.js';
import { directShot } from './shotDirector.js';
import { drawCoverSheet, drawCockpitSheet, drawTurnaroundSheet, drawHomeSheet } from './shotSheets.js';
import { createChaseCamera, stepChaseCamera } from './chaseCamera.js';
import { createCockpitCamera, stepCockpitCamera } from './cockpitCamera.js';
import { createRain } from './rainAndSpray.js';
import { hashString } from './seededRandom.js';
import { clamp } from './mathUtil.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : hashString(`${Date.now()}`) % 100000;

const canvas = document.getElementById('game');
const context = canvas.getContext('2d');
const field = { width: GAME.width, height: GAME.height };
const input = createInputMap(canvas);
const sound = createSoundEngine();
const saves = createSaveSlots();

const view = { scale: 1, x: 0, y: 0 };
// The last paint, repeated after a resize: resizing the canvas clears it, and a staged shot
// has no animation loop to paint again.
let repaint = null;

function resize() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.round(window.innerWidth * ratio);
  const height = Math.round(window.innerHeight * ratio);
  canvas.width = width;
  canvas.height = height;
  view.scale = Math.min(width / field.width, height / field.height);
  view.x = (width - field.width * view.scale) / 2;
  view.y = (height - field.height * view.scale) / 2;
  if (repaint) repaint();
}

function beginFrame() {
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.fillStyle = '#05080a';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
}

function ensureSortieExtras(session) {
  if (!session.chase) session.chase = createChaseCamera();
  if (!session.cockpitCamera) session.cockpitCamera = createCockpitCamera();
  if (!session.camera) session.camera = session.cockpitCamera.camera;
  if (!session.rain) session.rain = createRain(session.seed, 220);
}

function flyStep(session, dt, controls) {
  ensureSortieExtras(session);
  advanceSortie(session, dt, controls);
  stepCockpitCamera(session.cockpitCamera, dt, session.state, session.weather, field);
  stepChaseCamera(session.chase, dt, session.state, session.weather, field);
  session.camera = session.view === 'chase' ? session.chase.camera : session.cockpitCamera.camera;
}

// ── the run ────────────────────────────────────────────────────────────────────────────────

const run = createRun({ seed: seed + 1 });
let session = null;
let screen = 'title';
let time = 0;
let last = performance.now();
let accumulator = 0;

function beginSortie() {
  session = startNextSortie(run);
  ensureSortieExtras(session);
  screen = 'flight';
  accumulator = 0;
}

function readControls() {
  const pitch = (input.held(KEY.UP) ? 1 : 0) - (input.held(KEY.DOWN) ? 1 : 0);
  const roll = (input.held(KEY.RIGHT) ? 1 : 0) - (input.held(KEY.LEFT) ? 1 : 0);
  const throttleDelta = (input.held(KEY.THROTTLE_UP) ? 1 : 0) - (input.held(KEY.THROTTLE_DOWN) ? 1 : 0);
  return { pitch, roll, throttleDelta };
}

function handleFlightActions() {
  if (session === null) return;
  if (input.take(KEY.GEAR)) session.state.gear = !session.state.gear;
  if (input.take(KEY.FLAPS)) session.state.flaps = (session.state.flaps + 1) % 3;
  if (input.take(KEY.CAMERA) || input.take(KEY.VIEW)) session.view = session.view === 'chase' ? 'cockpit' : 'chase';
  if (input.take(KEY.CHECKLIST)) session.showChecklist = !session.showChecklist;
  if (session.showChecklist) {
    for (let index = 0; index < session.checklist.length; index += 1) {
      if (input.take(KEY.CONFIRM) && index < session.checklist.length) {
        const item = session.checklist[index];
        item.ticked = !item.ticked;
        break;
      }
    }
  }
}

function stepRun(dt) {
  if (screen === 'title') {
    if (input.take(KEY.CONFIRM)) {
      sound.start();
      screen = 'board';
    }
    return;
  }
  if (screen === 'board') {
    if (input.take(KEY.LEFT)) run.board.selected = Math.max(0, run.board.selected - 1);
    if (input.take(KEY.RIGHT)) run.board.selected = Math.min(8, run.board.selected + 1);
    if (input.take(KEY.UP)) run.board.selected = Math.max(0, run.board.selected - 3);
    if (input.take(KEY.DOWN)) run.board.selected = Math.min(8, run.board.selected + 3);
    if (input.take(KEY.FLAPS)) buyCard(run, 0);
    if (input.take(KEY.GEAR)) buyCard(run, 1);
    if (input.take(KEY.VIEW)) buyCard(run, 2);
    if (input.take(KEY.CONFIRM)) {
      const entry = run.board.missions[run.board.selected];
      if (entry.state !== 'locked') beginSortie();
    }
    return;
  }
  if (screen === 'flight' && session !== null) {
    handleFlightActions();
    const controls = readControls();
    flyStep(session, dt, controls);
    if (session.finished) {
      const result = finishSortie(run, session);
      run.debrief = result.debrief;
      run.debrief.trace = session.trace;
      screen = 'debrief';
      sound.chime(session.wrecked ? 'down' : 'up');
    }
    sound.update(session.state.throttle, clamp(session.state.airspeed / TUNING.maxSpeed, 0, 1));
    return;
  }
  if (screen === 'debrief') {
    if (input.take(KEY.CONFIRM)) {
      if (run.finishedAll) screen = 'ending';
      else screen = 'board';
    }
    return;
  }
  if (screen === 'ending') {
    if (input.take(KEY.CONFIRM)) {
      window.location.reload();
    }
  }
}

function draw() {
  beginFrame();
  if (screen === 'title') {
    drawTitle(context, field.width, field.height, { time, summary: run.scores.rows.length > 0 ? `${run.scores.total} pts` : '' });
  } else if (screen === 'board') {
    drawBoard(context, field.width, field.height, run);
  } else if (screen === 'flight' && session !== null) {
    drawFlight(context, session, field.width, field.height, 1 / 60, time);
    drawFlightChart(context, session, field.width, field.height);
    if (input.held(KEY.PAUSE)) {
      context.fillStyle = 'rgba(5, 8, 10, 0.55)';
      context.fillRect(0, 0, field.width, field.height);
    }
  } else if (screen === 'debrief' && run.debrief) {
    drawDebriefScreen(context, field.width, field.height, run.debrief);
  } else if (screen === 'ending') {
    drawEnding(context, field.width, field.height, run);
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  accumulator += Math.min((now - last) / 1000, GAME.maxFrame);
  last = now;
  time += accumulator;
  while (accumulator >= GAME.step) {
    stepRun(GAME.step);
    accumulator -= GAME.step;
  }
  draw();
}

// ── screenshots ───────────────────────────────────────────────────────────────────────────

function drawSheet(directed) {
  const { width, height } = field;
  const painters = { cover: drawCoverSheet, cockpit: drawCockpitSheet, turnaround: drawTurnaroundSheet, home: drawHomeSheet };
  const painter = painters[directed.sheet];
  if (!painter) return;
  context.save();
  context.fillStyle = '#0d1412';
  context.fillRect(0, 0, width, height);
  painter(context, width, height, directed.scene ?? {});
  context.restore();
}

function runShot(name) {
  const directed = directShot(name);
  if (!directed) {
    window.__shotReady = true;
    return;
  }
  if (directed.sheet) {
    // Composed sheets: the background is a painted scene, the overlays are the sheet grammar.
    repaint = () => drawSheet(directed);
    repaint();
    window.__shotReady = true;
    return;
  }
  session = directed.session;
  ensureSortieExtras(session);
  session.board = run.board;
  // Settle the cameras on the staged frame without flying it: the flight model keeps the
  // staged state exactly, so the panel reads what the shot staged.
  for (let index = 0; index < 40; index += 1) {
    stepCockpitCamera(session.cockpitCamera, GAME.step, session.state, session.weather, field);
    stepChaseCamera(session.chase, GAME.step, session.state, session.weather, field);
  }
  session.view = directed.shot.view;
  session.camera = session.view === 'chase' ? session.chase.camera : session.cockpitCamera.camera;
  session.camera.width = field.width;
  session.camera.height = field.height;
  screen = 'flight';
  // Painted twice, synchronously: the second pass has every gradient and cached label warm.
  repaint = draw;
  draw();
  draw();
  window.__shotReady = true;
}

function drawBoardAfterStaging() {
  repaint = draw;
  draw();
  draw();
  window.__shotReady = true;
}

resize();
window.addEventListener('resize', resize);
if (shotName) runShot(shotName);
else requestAnimationFrame(frame);
