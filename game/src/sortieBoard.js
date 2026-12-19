// The sortie board: the nine cards of the rescue run, each with its state (next, flown,
// locked) and its best grade, and the front it belongs to. The board is the game's map of the
// day; selecting a card flies it.
import { MISSIONS } from './missions.js';
import { COLORS, FONT } from './config.js';

export const SORTIE_STATE = { LOCKED: 'locked', NEXT: 'next', FLOWN: 'flown' };

export function createSortieBoard() {
  return {
    missions: MISSIONS.map((mission) => ({ mission, state: mission.id === 1 ? SORTIE_STATE.NEXT : SORTIE_STATE.LOCKED, grade: null, best: 0 })),
    selected: 0,
  };
}

export function boardEntry(board, missionId) {
  return board.missions.find((entry) => entry.mission.id === missionId) ?? null;
}

export function currentSortie(board) {
  return board.missions.find((entry) => entry.state === SORTIE_STATE.NEXT) ?? board.missions[board.missions.length - 1];
}

export function completeSortie(board, missionId, grade, score) {
  const entry = boardEntry(board, missionId);
  if (!entry) return;
  entry.state = SORTIE_STATE.FLOWN;
  entry.grade = grade;
  entry.best = Math.max(entry.best, score);
  const next = board.missions.find((candidate) => candidate.state === SORTIE_STATE.LOCKED);
  if (next) next.state = SORTIE_STATE.NEXT;
}

export function flownCount(board) {
  return board.missions.filter((entry) => entry.state === SORTIE_STATE.FLOWN).length;
}

/** Draw the board as nine cards in a 3x3 grid, the fronts marked down the side. */
export function drawSortieBoard(ctx, board, x, y, width, height) {
  const cardW = (width - 40) / 3;
  const cardH = (height - 40) / 3;
  board.missions.forEach((entry, index) => {
    const col = index % 3;
    const row = Math.floor(index / 3);
    const cx = x + col * (cardW + 10);
    const cy = y + row * (cardH + 10);
    const selected = board.selected === index;
    ctx.fillStyle = entry.state === SORTIE_STATE.LOCKED ? 'rgba(20, 26, 24, 0.75)' : 'rgba(32, 42, 38, 0.92)';
    ctx.fillRect(cx, cy, cardW, cardH);
    ctx.strokeStyle = selected ? COLORS.amber : 'rgba(185, 141, 79, 0.35)';
    ctx.lineWidth = selected ? 2 : 1;
    ctx.strokeRect(cx + 0.5, cy + 0.5, cardW - 1, cardH - 1);
    ctx.fillStyle = entry.state === SORTIE_STATE.LOCKED ? 'rgba(232, 224, 200, 0.35)' : COLORS.ink;
    ctx.font = `13px ${FONT.display}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${entry.mission.id}. ${entry.mission.name}`, cx + 10, cy + 21);
    ctx.font = `9px ${FONT.mono}`;
    ctx.fillStyle = 'rgba(232, 224, 200, 0.55)';
    ctx.fillText(`FRONT ${entry.mission.front} · ${entry.mission.rings} RINGS`, cx + 10, cy + 36);
    ctx.fillText(entry.mission.rescue.toUpperCase(), cx + 10, cy + 49);
    if (entry.grade) {
      ctx.fillStyle = entry.grade === 'WRECK' ? COLORS.red : COLORS.amber;
      ctx.font = `11px ${FONT.mono}`;
      ctx.textAlign = 'right';
      ctx.fillText(entry.grade, cx + cardW - 10, cy + cardH - 10);
    } else if (entry.state === SORTIE_STATE.NEXT) {
      ctx.fillStyle = COLORS.amber;
      ctx.font = `10px ${FONT.mono}`;
      ctx.textAlign = 'right';
      ctx.fillText('NEXT', cx + cardW - 10, cy + cardH - 10);
    }
  });
}
