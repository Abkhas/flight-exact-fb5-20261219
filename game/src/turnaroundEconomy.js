// The turnaround: between sorties the boat is refuelled, patched and re-kitted. Refit cards
// price what can be done, and the choice is a decision: a full tank or a better engine, a
// patched hull or a spare radio. A card's cost is shown, and its effect is applied exactly.
import { COLORS, FONT } from './config.js';

export function createTurnaround(context = {}) {
  return {
    budget: context.budget ?? 2600,
    fuel: context.fuel ?? 60,
    hull: context.hull ?? 1,
    engine: context.engine ?? 1,
    radio: context.radio ?? 1,
    spent: 0,
    picks: [],
  };
}

/** The cards on offer, priced; `refitCatalog` holds the effects. */
export function refitCards(catalog, turnaround) {
  return catalog.map((refit) => ({
    ...refit,
    affordable: refit.cost <= turnaround.budget - turnaround.spent,
  }));
}

export function buyRefit(turnaround, refit) {
  if (refit.cost > turnaround.budget - turnaround.spent) return false;
  turnaround.spent += refit.cost;
  turnaround.picks.push(refit.id);
  refit.apply(turnaround);
  return true;
}

/** The turnaround's report line: what it cost and what changed. */
export function turnaroundReport(turnaround) {
  return `${turnaround.picks.length} refit${turnaround.picks.length === 1 ? '' : 's'} · ${turnaround.spent} spent · fuel ${Math.round(turnaround.fuel)} L · hull ${Math.round(turnaround.hull * 100)}%`;
}

/** Draw the refit cards as three columns with cost and effect lines. */
export function drawTurnaround(ctx, cards, x, y, width, height) {
  const cardW = Math.min(260, width / cards.length - 12);
  cards.forEach((card, index) => {
    const cx = x + index * (cardW + 12);
    ctx.fillStyle = card.affordable ? 'rgba(32, 42, 38, 0.92)' : 'rgba(24, 28, 26, 0.7)';
    ctx.fillRect(cx, y, cardW, height);
    ctx.strokeStyle = card.affordable ? 'rgba(185, 141, 79, 0.6)' : 'rgba(185, 141, 79, 0.2)';
    ctx.strokeRect(cx + 0.5, y + 0.5, cardW - 1, height - 1);
    ctx.fillStyle = card.affordable ? COLORS.ink : 'rgba(232, 224, 200, 0.4)';
    ctx.font = `14px ${FONT.display}`;
    ctx.textAlign = 'left';
    ctx.fillText(card.name, cx + 12, y + 24);
    ctx.font = `10px ${FONT.mono}`;
    ctx.fillStyle = COLORS.amber;
    ctx.fillText(`${card.cost}`, cx + 12, y + 42);
    ctx.fillStyle = 'rgba(232, 224, 200, 0.65)';
    const lines = wrap(card.effect, Math.floor((cardW - 24) / 5.6));
    // The tag sits on the last line, so long effects never run into it.
    const room = Math.floor((height - 62 - 22) / 13);
    lines.slice(0, Math.max(1, room)).forEach((line, lineIndex) => ctx.fillText(line, cx + 12, y + 62 + lineIndex * 13));
    ctx.fillStyle = 'rgba(232, 224, 200, 0.45)';
    ctx.fillText(card.tag ?? '', cx + 12, y + height - 12);
  });
}

function wrap(text, size) {
  const words = text.split(' ');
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
