// The market stall, species log, catch card and day-end ledger:
// screens that show what the day was worth.

import { SPECIES, BAITS, drawFish } from './species-catalogue.js';
import { panel, text, shadowText, button, coinBadge, stars, roundRect, GOLD, INK } from './ui-kit.js';

export const GEAR_SHOP = [
  { id: 'rod1',    kind: 'rod',     level: 1, name: 'Bamboo Rod',    price: 120, blurb: 'Casts farther, steadier' },
  { id: 'rod2',    kind: 'rod',     level: 2, name: 'Harbour Rod',   price: 320, blurb: 'Long casts, calm hands' },
  { id: 'line1',   kind: 'line',    level: 1, name: 'Braided Line',  price: 100, blurb: 'Holds bigger fights' },
  { id: 'line2',   kind: 'line',    level: 2, name: 'Steel Leader',  price: 260, blurb: 'Channel-proof' },
  { id: 'lantern1', kind: 'lantern', level: 1, name: 'Bright Lantern', price: 90, blurb: 'Night fish come closer' },
];

export function inventoryValue(state) {
  return state.inventory.reduce((sum, f) => sum + f.value, 0);
}

// Market stall (left) + species log (right) on one ledger screen.
export function drawLedgerScreen(ctx, state, buttons, mouse) {
  ctx.fillStyle = 'rgba(8,12,22,0.82)'; ctx.fillRect(0, 0, 1280, 800);
  panel(ctx, 46, 42, 1188, 716, 'rgba(22,32,46,0.98)');
  shadowText(ctx, 'THE DAY’S LEDGER', 640, 92, 46, GOLD);
  coinBadge(ctx, 104, 92, state.coins, 34);
  text(ctx, `Day ${state.day} · caught ${state.caughtToday} fish · earned ${state.earningsToday}¢`, 640, 136, 25, INK, 'center', 600);

  // --- market stall ---
  text(ctx, 'MARKET STALL', 330, 182, 30, GOLD, 'center', 800);
  const inv = state.inventory;
  if (inv.length === 0) {
    text(ctx, 'The crate is empty —', 330, 250, 26, INK, 'center', 600);
    text(ctx, 'go and catch something!', 330, 288, 26, INK, 'center', 600);
  } else {
    const shown = inv.slice(-5);
    shown.forEach((f, i) => {
      const y = 224 + i * 52;
      drawFish(ctx, f.sp, 140, y, 92, 1);
      text(ctx, `${f.sp.name} · ${f.lengthCm} cm`, 206, y, 24, INK, 'left', 700);
      text(ctx, `${f.value}¢`, 566, y, 26, GOLD, 'right', 800);
    });
    if (inv.length > 5) text(ctx, `…and ${inv.length - 5} more in the crate`, 330, 224 + 5 * 52, 22, INK, 'center', 600);
  }
  button(ctx, buttons, 'sell-all', `SELL ALL  ·  ${inventoryValue(state)}¢`, 150, 496, 360, 58,
    { mouse, disabled: inv.length === 0, size: 28 });

  // gear for sale
  text(ctx, 'GEAR', 330, 592, 26, GOLD, 'center', 800);
  const offers = [];
  for (const g of GEAR_SHOP) if (state.gear[g.kind] < g.level && g.level === state.gear[g.kind] + 1) offers.push({ ...g, owned: false });
  for (const b of BAITS) if (b.price > 0 && !state.ownedBaits.includes(b.id)) offers.push({ id: 'bait-' + b.id, name: b.name, price: b.price, blurb: b.blurb });
  offers.slice(0, 3).forEach((o, i) => {
    const y = 634 + i * 0; // one row of three cards
    const x = 76 + i * 176;
    roundRect(ctx, x, 618, 164, 104, 14);
    ctx.fillStyle = 'rgba(255,244,214,0.1)'; ctx.fill();
    ctx.strokeStyle = 'rgba(242,178,52,0.55)'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, o.name, x + 82, 642, 21, INK, 'center', 800);
    text(ctx, o.blurb, x + 82, 668, 15, 'rgba(244,234,210,0.8)', 'center', 600);
    button(ctx, buttons, 'buy:' + o.id, `${o.price}¢`, x + 32, 682, 100, 34,
      { mouse, disabled: state.coins < o.price, size: 22 });
  });
  if (offers.length === 0) text(ctx, 'Fully kitted out, keeper.', 330, 668, 24, INK, 'center', 600);

  // --- species log ---
  ctx.strokeStyle = 'rgba(242,178,52,0.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(640, 170); ctx.lineTo(640, 726); ctx.stroke();
  const found = SPECIES.filter(sp => state.log[sp.id]).length;
  text(ctx, `SPECIES LOG  ${found}/${SPECIES.length}`, 940, 182, 30, GOLD, 'center', 800);
  SPECIES.forEach((sp, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 736 + col * 172, y = 238 + row * 122;
    const entry = state.log[sp.id];
    roundRect(ctx, x - 80, y - 52, 160, 110, 14);
    ctx.fillStyle = entry ? 'rgba(255,244,214,0.12)' : 'rgba(10,16,28,0.35)'; ctx.fill();
    drawFish(ctx, sp, x, y - 12, 116, 1, !entry);
    text(ctx, entry ? sp.name : '???', x, y + 34, 19, entry ? INK : 'rgba(244,234,210,0.45)', 'center', 700);
    if (entry) text(ctx, `best ${entry.bestKg.toFixed(1)} kg · ×${entry.count}`, x, y + 54, 16, GOLD, 'center', 700);
  });
  button(ctx, buttons, 'close-ledger', 'BACK TO THE PIER', 800, 688, 300, 52, { mouse, size: 25 });
}

// Big catch card when a fish lands on the pier.
export function drawCatchCard(ctx, state, buttons, mouse, t) {
  const f = state.lastCatch;
  if (!f) return;
  const flop = Math.sin(t * 9) * 0.06 * Math.max(0, 1 - (t - f.landedAt) * 0.7);
  panel(ctx, 330, 128, 620, 520);
  shadowText(ctx, f.isNewSpecies ? 'NEW SPECIES!' : 'CAUGHT!', 640, 182, 52, f.isNewSpecies ? '#8fe388' : GOLD);
  // portrait pool
  ctx.save();
  roundRect(ctx, 400, 216, 480, 210, 18);
  const g = ctx.createLinearGradient(0, 216, 0, 426);
  g.addColorStop(0, '#3f84a8'); g.addColorStop(1, '#1f4a66');
  ctx.fillStyle = g; ctx.fill(); ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.ellipse(640, 392, 90 + i * 56 + Math.sin(t * 3 + i) * 8, 16 + i * 7, 0, 0, Math.PI * 2); ctx.stroke();
  }
  drawFish(ctx, f.sp, 640, 318, 330, 1, false, flop);
  ctx.restore();
  shadowText(ctx, f.sp.name, 640, 466, 44, INK);
  stars(ctx, 640, 504, f.sp.stars, 34, 'center');
  text(ctx, `${f.lengthCm} cm   ·   ${f.weightKg} kg   ·   worth ${f.value}¢`, 640, 544, 30, INK, 'center', 800);
  text(ctx, `Fish caught today: ${state.caughtToday}`, 640, 584, 25, GOLD, 'center', 700);
  button(ctx, buttons, 'keep-fish', 'KEEP  (Enter)', 408, 612, 216, 56, { mouse, size: 26 });
  button(ctx, buttons, 'release-fish', 'RELEASE  (R)', 656, 612, 216, 56,
    { mouse, size: 26, fill: '#9fc3a8' });
  text(ctx, 'Releasing earns goodwill — rare fish notice.', 640, 692 - 8, 19, 'rgba(244,234,210,0.75)', 'center', 600);
}

export function dayGrade(state) {
  const score = state.earningsToday + inventoryValue(state) + state.caughtToday * 8;
  if (score >= 520) return { grade: 'S', word: 'Legend of the harbour' };
  if (score >= 360) return { grade: 'A', word: 'A fine day’s fishing' };
  if (score >= 230) return { grade: 'B', word: 'The stall is pleased' };
  if (score >= 120) return { grade: 'C', word: 'Supper is sorted' };
  return { grade: 'D', word: 'The lanterns still glow' };
}

export function drawDayEndScreen(ctx, state, buttons, mouse) {
  ctx.fillStyle = 'rgba(8,12,24,0.62)'; ctx.fillRect(0, 0, 1280, 800);
  panel(ctx, 290, 84, 700, 632);
  shadowText(ctx, `DAY ${state.day} — LEDGER CLOSED`, 640, 146, 44, GOLD);
  const { grade, word } = dayGrade(state);
  ctx.save();
  ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(640, 268, 74, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#a86f10'; ctx.lineWidth = 5; ctx.stroke();
  text(ctx, grade, 640, 272, 96, '#33240a', 'center', 800);
  ctx.restore();
  shadowText(ctx, word, 640, 378, 32, INK);
  const found = SPECIES.filter(sp => state.log[sp.id]).length;
  const rows = [
    ['Fish caught', String(state.caughtToday)],
    ['Species in the log', `${found} / ${SPECIES.length}`],
    ['Coins earned today', `${state.earningsToday}¢`],
    ['Still in the crate', `${inventoryValue(state)}¢`],
    ['Best catch', state.bestCatch ? `${state.bestCatch.sp.name} · ${state.bestCatch.weightKg} kg` : '—'],
    ['Coin purse', `${state.coins}¢`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 432 + i * 40;
    text(ctx, label, 420, y, 26, 'rgba(244,234,210,0.85)', 'left', 600);
    text(ctx, value, 862, y, 26, INK, 'right', 800);
  });
  if (state.bestCatch) drawFish(ctx, state.bestCatch.sp, 640, 690 - 46, 150, 1);
  button(ctx, buttons, 'next-day', 'START THE NEXT DAY', 440, 648, 400, 58, { mouse, size: 28 });
}
