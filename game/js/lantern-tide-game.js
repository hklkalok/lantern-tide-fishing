// Lantern Tide — One Harbour Day.
// Entry point and game loop: casting, reading the bite, reeling against
// tension, landing fish, and closing the day's ledger.

import { SPOTS, TIME_BANDS, BAITS, SPECIES, speciesById, pickInvestigatingFish, rollFishSize, drawFish } from './species-catalogue.js';
import { W, H, WATER_Y, PIER_Y, ANGLER_X, paintSkyAndWater, paintSpotDressing, paintPier, paintAnglerAndRod, paintLantern, SKIES } from './harbour-scene.js';
import { drawLedgerScreen, drawCatchCard, drawDayEndScreen, GEAR_SHOP, inventoryValue } from './ledger-screens.js';
import { panel, text, shadowText, button, coinBadge, roundRect, GOLD, INK } from './ui-kit.js';
import { initSound, toggleMute, isMuted, sfx } from './harbour-sound.js';

const canvas = document.getElementById('harbour-canvas');
const ctx = canvas.getContext('2d');
const CASTS_PER_DAY = 16;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = Math.floor(W * scale) + 'px';
  canvas.style.height = Math.floor(H * scale) + 'px';
}
window.addEventListener('resize', fitCanvas); fitCanvas();

let rngState = (Date.now() % 2147483647) || 12345;
function rng() { rngState = (rngState * 16807) % 2147483647; return (rngState - 1) / 2147483646; }
function seedRng(seed) { rngState = seed % 2147483647 || 999; }

const state = {
  mode: 'title', paused: false, day: 1,
  spot: 'pier', bait: 'crumb', ownedBaits: ['crumb'],
  gear: { rod: 0, line: 0, lantern: 0 },
  coins: 60, caughtToday: 0, earningsToday: 0, goodwill: 0,
  inventory: [], log: {}, bestCatch: null, lastCatch: null,
  castsUsed: 0, weather: 'calm', wind: 1,
  quests: [], toast: '', toastUntil: 0,
  power: 0, charging: false, aimX: 880, aimY: 600,
  bobber: null, castAnim: null, wait: null, fight: null,
  particles: [], returnMode: 'aim', reelHeld: false, clickHeld: false, demoFrozen: false,
};

const mouse = { x: 880, y: 600, down: false };
let buttons = [];
let elapsed = 0;

function timeBand() { return Math.min(5, Math.floor(state.castsUsed * 6 / CASTS_PER_DAY)); }
function spotName() { return SPOTS.find(s => s.id === state.spot).name; }
function toast(msg, secs = 3.2) { state.toast = msg; state.toastUntil = elapsed + secs; }

function newQuests() {
  const spot = SPOTS[1 + Math.floor(rng() * 2)];
  state.quests = [
    { kind: 'spot', spot: spot.id, need: 2, have: 0, reward: 45, done: false, label: `2 fish from ${spot.name}` },
    { kind: 'size', need: 42, have: 0, reward: 55, done: false, label: 'Land a fish over 42 cm' },
  ];
}

function startDay(keepLog) {
  state.castsUsed = 0; state.caughtToday = 0; state.earningsToday = 0;
  state.bestCatch = null; state.lastCatch = null; state.inventory = [];
  state.weather = 'calm'; state.wind = Math.round(rng() * 4 - 2);
  if (!keepLog) { state.log = {}; state.coins = 60; state.gear = { rod: 0, line: 0, lantern: 0 }; state.ownedBaits = ['crumb']; state.bait = 'crumb'; state.day = 1; state.goodwill = 0; }
  newQuests();
  state.mode = 'aim'; state.paused = false;
  toast(`Day ${state.day} — dawn on the harbour. ${CASTS_PER_DAY} casts before night.`, 4);
}

function rollWeather() {
  const r = rng();
  state.weather = r < 0.55 ? 'calm' : r < 0.82 ? 'breeze' : 'rain';
  const strength = state.weather === 'calm' ? 1 : state.weather === 'breeze' ? 3 : 2;
  state.wind = Math.round((rng() * 2 - 1) * strength);
  if (state.wind === 0) state.wind = 1;
}

// ---------- casting ----------
function castLanding() {
  const reach = 300 + (state.power / 100) * (500 + state.gear.rod * 95);
  const drift = state.wind * (state.weather === 'rain' ? 22 : 15) * (1 - state.gear.rod * 0.22);
  const x = Math.max(600, Math.min(1226, ANGLER_X + 240 + reach + drift));
  const y = Math.max(478, Math.min(728, state.aimY + state.wind * 5));
  const depth = x < 830 ? 0 : x < 1030 ? 1 : 2;
  return { x, y, depth };
}

function releaseCast() {
  const land = castLanding();
  state.castAnim = { t: 0, fromX: 620, fromY: 300, toX: land.x, toY: land.y, depth: land.depth };
  state.mode = 'casting'; state.charging = false;
  sfx.castWhoosh();
}

function bobberLanded() {
  const land = state.castAnim;
  state.bobber = { x: land.toX, y: land.toY, depth: land.depth, dip: 0 };
  state.castAnim = null;
  state.castsUsed++;
  if (state.castsUsed % 4 === 0) rollWeather();
  const sp = pickInvestigatingFish(rng, state.spot, timeBand(), state.bait, land.depth, state.goodwill);
  let waitSecs = 1.6 + rng() * 2.6;
  if (state.weather === 'rain') waitSecs *= 0.62;
  if (timeBand() === 5 && state.gear.lantern > 0) waitSecs *= 0.7;
  if (timeBand() === 5 && state.gear.lantern === 0) waitSecs *= 1.5;
  state.wait = {
    sp, phase: 'approach', t: 0, biteAt: waitSecs,
    nibbles: 1 + Math.floor(rng() * 3), nibbleTimer: waitSecs * 0.45,
    biteWindow: 0.95 + state.gear.lantern * 0.15, shadows: [0, 2.1, 4.2],
  };
  state.mode = 'waiting';
  splash(state.bobber.x, state.bobber.y, 10);
  sfx.plop();
  const depthWord = ['the shallows', 'mid water', 'the deep'][land.depth];
  toast(`Bobber down in ${depthWord} at ${spotName()}. Watch the water…`, 2.6);
}

function endCast(message) {
  state.bobber = null; state.wait = null; state.fight = null; state.power = 0;
  if (message) toast(message, 3.4);
  if (state.castsUsed >= CASTS_PER_DAY) { state.mode = 'dayend'; sfx.fanfare(); }
  else state.mode = 'aim';
}

// ---------- bite and hook ----------
function tryHook() {
  const w = state.wait;
  if (!w) return;
  if (w.phase === 'bite') {
    const size = rollFishSize(rng, w.sp);
    state.fight = {
      sp: w.sp, ...size, dist: 1, tension: 34, slackTime: 0,
      runTimer: 1.1, running: 0, leap: 0, x: state.bobber.x, y: state.bobber.y,
      clickTimer: 0,
    };
    state.wait = null; state.mode = 'reeling';
    splash(state.bobber.x, state.bobber.y, 26);
    sfx.hook(); sfx.splash();
    toast('Hooked! Hold to reel — keep the tension in the green.', 3);
  } else {
    splash(state.bobber.x, state.bobber.y, 16);
    sfx.splash();
    endCast('Too soon — you scared it off. Wait for the plunge!');
  }
}

function updateWaiting(dt) {
  const w = state.wait;
  w.t += dt;
  w.shadows = w.shadows.map(a => a + dt * (w.phase === 'bite' ? 0.4 : 1.15));
  if (w.phase === 'approach') {
    state.bobber.dip = Math.sin(elapsed * 2.2) * 2.5;
    w.nibbleTimer -= dt;
    if (w.nibbleTimer <= 0 && w.nibbles > 0) {
      w.nibbles--; w.nibbleTimer = 0.55 + rng() * 0.7;
      state.bobber.dip = 9; ripple(state.bobber.x, state.bobber.y); sfx.nibble();
    }
    if (w.t >= w.biteAt) {
      w.phase = 'bite'; w.t = 0;
      state.bobber.dip = 26;
      splash(state.bobber.x, state.bobber.y, 30);
      sfx.bite();
    }
  } else if (w.phase === 'bite') {
    state.bobber.dip = 24 + Math.sin(elapsed * 18) * 5;
    if (w.t > w.biteWindow) { sfx.splash(); endCast('Too late — it spat the hook and slipped away.'); }
  }
}

// ---------- reeling ----------
function updateReeling(dt) {
  const f = state.fight;
  const holding = state.reelHeld || mouse.down;
  f.runTimer -= dt;
  if (f.runTimer <= 0) {
    f.running = rng() < 0.62 ? 0.75 + rng() * 0.8 : 0;
    f.runTimer = 1.0 + rng() * 1.5 / f.sp.fight;
    if (f.running && rng() < 0.55) { f.leap = 1; splash(f.x, f.y, 20); sfx.splash(); }
  }
  if (f.running > 0) f.running -= dt;
  if (f.leap > 0) f.leap = Math.max(0, f.leap - dt * 1.5);
  const lineFactor = 1 + state.gear.line * 0.38;
  if (holding) {
    const strain = (24 + f.sp.fight * 13 + (f.running > 0 ? 40 * f.sp.fight * 0.6 : 0)) / lineFactor;
    f.tension += dt * strain;
    const inGreen = f.tension >= 22 && f.tension <= 78;
    f.dist -= dt * (0.135 + state.gear.rod * 0.018) * (inGreen ? 1.25 : 0.72) / (0.75 + f.sp.fight * 0.32);
    f.clickTimer -= dt;
    if (f.clickTimer <= 0) { f.clickTimer = 0.11; sfx.reelClick(); }
  } else {
    f.tension -= dt * 42;
    if (f.tension < 10) { f.dist += dt * 0.028; f.slackTime += dt; } else f.slackTime = 0;
  }
  f.tension = Math.max(0, Math.min(112, f.tension));
  const startX = state.bobber ? state.bobber.x : 1000;
  f.x = 486 + (startX - 486) * Math.max(0, f.dist);
  f.y = 648 - Math.sin(Math.max(0, f.dist) * Math.PI * 0.5) * 10 + Math.sin(elapsed * 6) * 5 - Math.sin(f.leap * Math.PI) * 118;
  if (f.tension >= 100) { sfx.snap(); splash(f.x, f.y + 40, 24); endCast('The line snapped! Ease off when it runs.'); return; }
  if (f.slackTime > 1.7) { sfx.splash(); endCast('Too much slack — it threw the hook.'); return; }
  if (f.dist <= 0) landFish();
}

function landFish() {
  const f = state.fight;
  const isNew = !state.log[f.sp.id];
  state.caughtToday++;
  state.lastCatch = { sp: f.sp, lengthCm: f.lengthCm, weightKg: f.weightKg, value: f.value, isNewSpecies: isNew, landedAt: elapsed };
  const entry = state.log[f.sp.id] || { count: 0, bestKg: 0 };
  entry.count++; entry.bestKg = Math.max(entry.bestKg, f.weightKg);
  state.log[f.sp.id] = entry;
  if (!state.bestCatch || f.weightKg > state.bestCatch.weightKg) state.bestCatch = state.lastCatch;
  for (const q of state.quests) {
    if (q.done) continue;
    if (q.kind === 'spot' && state.spot === q.spot) q.have++;
    if (q.kind === 'size' && f.lengthCm > q.need) q.have = 1;
    if ((q.kind === 'spot' && q.have >= q.need) || (q.kind === 'size' && q.have >= 1)) {
      q.done = true; state.coins += q.reward; state.earningsToday += q.reward;
      toast(`Ledger quest done: +${q.reward}¢`, 4);
    }
  }
  state.fight = null; state.bobber = null;
  state.mode = 'catch';
  splash(520, PIER_Y - 6, 30); sfx.splash(true); sfx.thud(); sfx.fanfare();
}

function resolveCatch(keep) {
  const f = state.lastCatch;
  if (keep) { state.inventory.push(f); toast(`${f.sp.name} into the crate — sell it at the stall (L).`, 3); sfx.coin(); }
  else { state.goodwill = Math.min(5, state.goodwill + 1); toast('Released with thanks. Goodwill rises — rare fish notice.', 3); sfx.plop(); }
  state.lastCatch = null; state.power = 0;
  if (state.castsUsed >= CASTS_PER_DAY) { state.mode = 'dayend'; sfx.fanfare(); }
  else state.mode = 'aim';
}

// ---------- shop ----------
function buyItem(id) {
  if (id.startsWith('bait-')) {
    const bait = BAITS.find(b => b.id === id.slice(5));
    if (bait && state.coins >= bait.price && !state.ownedBaits.includes(bait.id)) {
      state.coins -= bait.price; state.ownedBaits.push(bait.id); state.bait = bait.id;
      toast(`${bait.name} bought and tied on.`, 3); sfx.coin();
    }
    return;
  }
  const gear = GEAR_SHOP.find(g => g.id === id);
  if (gear && state.coins >= gear.price && state.gear[gear.kind] < gear.level) {
    state.coins -= gear.price; state.gear[gear.kind] = gear.level;
    toast(`${gear.name} is yours. ${gear.blurb}.`, 3.4); sfx.coin();
  }
}

function sellAll() {
  const total = inventoryValue(state);
  if (total <= 0) return;
  state.coins += total; state.earningsToday += total; state.inventory = [];
  toast(`Sold the crate for ${total}¢.`, 3.4); sfx.coin();
}

// ---------- particles ----------
function splash(x, y, n) {
  for (let i = 0; i < n; i++) {
    state.particles.push({ x, y, vx: (rng() - 0.5) * 260, vy: -60 - rng() * 210, life: 0.55 + rng() * 0.4, r: 2.5 + rng() * 4.5, ring: false });
  }
  if (n >= 8) ripple(x, y);
}
function ripple(x, y) { state.particles.push({ x, y, vx: 0, vy: 0, life: 0.9, r: 8, ring: true }); }
function updateParticles(dt) {
  for (const p of state.particles) {
    p.life -= dt;
    if (p.ring) p.r += dt * 95;
    else { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 640 * dt; }
  }
  state.particles = state.particles.filter(p => p.life > 0);
}
function drawParticles() {
  for (const p of state.particles) {
    if (p.ring) {
      ctx.strokeStyle = `rgba(255,255,255,${Math.min(0.75, p.life)})`; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r * 1.7, p.r * 0.46, 0, 0, Math.PI * 2); ctx.stroke();
    } else {
      ctx.fillStyle = `rgba(235,248,255,${Math.min(0.95, p.life * 1.6)})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
  }
}

// ---------- drawing the play scene ----------
function rodPose() {
  if (state.mode === 'aim') return { angle: state.charging ? -1.15 - state.power * 0.004 : -0.72, bend: state.charging ? state.power / 160 : 0.06 };
  if (state.mode === 'casting') return { angle: -0.32, bend: 0.3 };
  if (state.mode === 'reeling') return { angle: -0.62, bend: 0.25 + state.fight.tension / 130 };
  if (state.mode === 'catch') return { angle: -1.25, bend: 0.05 };
  return { angle: -0.55, bend: 0.14 };
}

function drawLine(tipX, tipY, toX, toY, tension) {
  const sag = tension === null ? 72 : Math.max(4, 84 - tension * 0.95);
  ctx.strokeStyle = tension !== null && tension > 82 ? '#ff5a4a' : tension !== null && tension > 62 ? '#ffd24a' : 'rgba(245,248,250,0.92)';
  ctx.lineWidth = tension !== null && tension > 62 ? 3.6 : 2.6;
  ctx.beginPath(); ctx.moveTo(tipX, tipY);
  ctx.quadraticCurveTo((tipX + toX) / 2, (tipY + toY) / 2 + sag, toX, toY);
  ctx.stroke();
}

function drawBobber(x, y, dip) {
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.ellipse(x, y + 8, 30 + Math.sin(elapsed * 3) * 5, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.translate(x, y + dip);
  ctx.fillStyle = '#e8452e'; ctx.beginPath(); ctx.arc(0, 0, 15, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#f7f2e4'; ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = '#7a2415'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#333'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(0, -34); ctx.stroke();
  ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(0, -38, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawScene() {
  const band = state.mode === 'title' ? 4 : timeBand();
  paintSkyAndWater(ctx, band, elapsed, state.weather);
  paintSpotDressing(ctx, state.spot, band, elapsed, state.gear.lantern);

  // fish shadows circling the bobber
  if (state.mode === 'waiting' && state.bobber) {
    const w = state.wait;
    w.shadows.forEach((a, i) => {
      const r = 86 - i * 14 + Math.sin(elapsed * 1.4 + i) * 12;
      const sx = state.bobber.x + Math.cos(a) * r;
      const sy = state.bobber.y + 34 + Math.sin(a) * r * 0.3;
      ctx.save(); ctx.globalAlpha = 0.62;
      drawFish(ctx, w.sp, sx, sy, 108 - i * 16, Math.cos(a + Math.PI / 2) >= 0 ? 1 : -1, true);
      ctx.restore();
    });
  }
  if (state.mode === 'reeling' && state.fight) {
    const f = state.fight;
    ctx.save(); ctx.globalAlpha = 0.26;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(f.x, Math.min(f.y + 92, 716), 96, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  paintPier(ctx, band);
  const pose = rodPose();
  const rod = paintAnglerAndRod(ctx, elapsed, pose.angle, pose.bend, state.gear.rod);
  paintLantern(ctx, 96, PIER_Y, Math.max(SKIES[band].glow, state.gear.lantern ? 0.75 : 0), elapsed, state.gear.lantern);

  // line and terminal tackle
  if (state.mode === 'aim') {
    const sway = Math.sin(elapsed * 2) * 7;
    drawLine(rod.tipX, rod.tipY, rod.tipX + 26 + sway, rod.tipY + 120, null);
    drawBobber(rod.tipX + 26 + sway, rod.tipY + 126, 0);
    // aim ring on the water
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3.4;
    ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.ellipse(state.aimX, state.aimY, 52, 17, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    const land = castLanding();
    if (state.charging) {
      ctx.strokeStyle = GOLD; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(land.x, land.y, 58, 19, 0, 0, Math.PI * 2); ctx.stroke();
      shadowText(ctx, ['SHALLOW', 'MID WATER', 'DEEP'][land.depth], land.x, land.y - 44, 26, GOLD);
    }
  } else if (state.mode === 'casting' && state.castAnim) {
    const a = state.castAnim, t = a.t;
    const bx = a.fromX + (a.toX - a.fromX) * t;
    const by = a.fromY + (a.toY - a.fromY) * t - Math.sin(t * Math.PI) * 230;
    drawLine(rod.tipX, rod.tipY, bx, by, 30);
    drawBobber(bx, by, 0);
  } else if (state.mode === 'waiting' && state.bobber) {
    drawLine(rod.tipX, rod.tipY, state.bobber.x, state.bobber.y - 30 + state.bobber.dip, null);
    drawBobber(state.bobber.x, state.bobber.y, state.bobber.dip);
    if (state.wait.phase === 'bite') {
      const bx = state.bobber.x, by = state.bobber.y - 118;
      ctx.fillStyle = '#e8452e';
      ctx.beginPath(); ctx.arc(bx, by, 40 + Math.sin(elapsed * 16) * 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bx - 12, by + 34); ctx.lineTo(bx, by + 62); ctx.lineTo(bx + 14, by + 34); ctx.closePath(); ctx.fill();
      shadowText(ctx, '!', bx, by + 2, 62, '#ffffff');
      shadowText(ctx, 'BITE!  CLICK / SPACE!', 812, 238, 54, '#ffd24a');
    }
  } else if (state.mode === 'reeling' && state.fight) {
    const f = state.fight;
    const len = 120 + f.sizeT * 130 + f.sp.stars * 16;
    const flop = Math.sin(elapsed * 11) * 0.16;
    drawFish(ctx, f.sp, f.x, f.y, len, -1, false, flop);
    drawLine(rod.tipX, rod.tipY, f.x - len * 0.46, f.y - 6, f.tension);
    if (f.running > 0) shadowText(ctx, 'IT RUNS!', f.x, Math.max(210, f.y - 130), 40, '#ff8a6a');
  } else if (state.mode === 'catch' && state.lastCatch) {
    const flop = Math.sin(elapsed * 10) * 0.12;
    drawFish(ctx, state.lastCatch.sp, 520, PIER_Y - 34, 190, 1, false, flop);
  }
  drawParticles();
}

function drawHud() {
  const band = timeBand();
  // top-left: day clock
  panel(ctx, 22, 18, 300, 92);
  const cx = 72, cy = 64;
  ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.arc(cx, cy, 34, Math.PI * 0.75, Math.PI * 2.25); ctx.stroke();
  ctx.strokeStyle = GOLD;
  ctx.beginPath(); ctx.arc(cx, cy, 34, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * state.castsUsed / CASTS_PER_DAY)); ctx.stroke();
  text(ctx, '☀', cx, cy + 1, 30, GOLD, 'center', 800);
  text(ctx, `${TIME_BANDS[band]} · Day ${state.day}`, 122, 46, 27, INK, 'left', 800);
  text(ctx, `${CASTS_PER_DAY - state.castsUsed} casts left`, 122, 82, 23, 'rgba(244,234,210,0.85)', 'left', 600);
  // top-right: coins and catch count
  panel(ctx, 906, 18, 352, 92);
  coinBadge(ctx, 950, 64, state.coins, 34);
  text(ctx, `🐟 × ${state.caughtToday}`, 1096, 64, 36, INK, 'left', 800);
  // spot tabs
  SPOTS.forEach((s, i) => {
    const x = 352 + i * 196;
    const active = state.spot === s.id;
    button(ctx, buttons, 'spot:' + s.id, `${s.key} ${s.name}`, x, 18, 186, 54,
      { mouse, size: 22, fill: active ? GOLD : 'rgba(244,234,210,0.88)' });
  });
  const bait = BAITS.find(b => b.id === state.bait);
  button(ctx, buttons, 'cycle-bait', `Bait: ${bait.name} (B)`, 352, 82, 300, 46, { mouse, size: 22, fill: 'rgba(159,195,168,0.95)' });
  button(ctx, buttons, 'open-ledger', 'LEDGER / SHOP (L)', 662, 82, 282, 46, { mouse, size: 22 });
  // weather and wind ribbon
  const windWord = state.wind > 0 ? `wind → ${state.wind}` : `wind ← ${-state.wind}`;
  shadowText(ctx, `${state.weather === 'rain' ? '🌧 light rain · bites faster' : state.weather} · ${windWord}`, 640, 156, 24, 'rgba(255,255,255,0.92)');
  // quests
  panel(ctx, 22, 126, 372, 30 + state.quests.length * 32);
  text(ctx, 'LEDGER QUESTS', 42, 148, 20, GOLD, 'left', 800);
  state.quests.forEach((q, i) => {
    const label = q.done ? `✓ ${q.label} (+${q.reward}¢)` : `${q.label} ${q.kind === 'spot' ? `(${q.have}/${q.need})` : ''} · ${q.reward}¢`;
    text(ctx, label, 42, 180 + i * 32, 19, q.done ? '#8fe388' : INK, 'left', 600);
  });
  // contextual hint + toast
  const hints = {
    aim: 'Aim with mouse · HOLD to charge the cast, release to throw · 1/2/3 spot · L ledger',
    casting: 'Away it goes…',
    waiting: 'Small dips are nibbles — wait for the plunge, then CLICK / SPACE!',
    reeling: 'HOLD mouse / Space to reel · ease off when it runs · never let it go slack',
    catch: 'Keep it for the stall, or release it for goodwill',
  };
  ctx.fillStyle = 'rgba(12,20,32,0.72)'; ctx.fillRect(0, H - 44, W, 44);
  text(ctx, hints[state.mode] || '', 640, H - 22, 23, INK, 'center', 700);
  if (elapsed < state.toastUntil && state.toast) {
    panel(ctx, 290, 640, 700, 54);
    text(ctx, state.toast, 640, 668, 24, INK, 'center', 700);
  }
  shadowText(ctx, 'LANTERN TIDE', 26, 726, 25, 'rgba(255,233,176,0.95)', 'left');
  if (state.mode === 'aim' && state.charging) drawPowerMeter();
  if (state.mode === 'reeling') drawTensionMeter();
}

function drawPowerMeter() {
  const x = 452, y = 560, w = 376;
  panel(ctx, x - 18, y - 52, w + 36, 104);
  shadowText(ctx, 'CAST POWER', 640, y - 24, 28, GOLD);
  roundRect(ctx, x, y, w, 34, 12); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fc46a'); grad.addColorStop(0.62, '#f2b234'); grad.addColorStop(1, '#e8452e');
  roundRect(ctx, x, y, w * state.power / 100, 34, 12); ctx.fillStyle = grad; ctx.fill();
  text(ctx, `${Math.round(state.power)}%`, 640, y + 18, 26, '#26303c', 'center', 800);
}

function drawTensionMeter() {
  const f = state.fight;
  const x = 392, y = 216, w = 496;
  panel(ctx, x - 20, y - 46, w + 40, 146);
  shadowText(ctx, `LINE TENSION — ${f.sp.name}`, 640, y - 20, 27, GOLD);
  roundRect(ctx, x, y, w, 36, 12); ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
  // safe green band
  ctx.fillStyle = 'rgba(110,205,110,0.85)';
  ctx.fillRect(x + w * 0.22, y, w * 0.56, 36);
  ctx.fillStyle = 'rgba(232,69,46,0.9)';
  ctx.fillRect(x + w * 0.86, y, w * 0.14, 36);
  const tx = x + w * Math.min(1, f.tension / 100);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(tx - 5, y - 8, 10, 52);
  ctx.strokeStyle = '#26303c'; ctx.lineWidth = 2.4; ctx.strokeRect(tx - 5, y - 8, 10, 52);
  const label = f.tension > 86 ? 'DANGER — EASE OFF!' : f.tension < 14 ? 'SLACK — REEL!' : 'In the green — keep reeling';
  text(ctx, label, 640, y + 58, 24, f.tension > 86 ? '#ff8a6a' : INK, 'center', 800);
  // fish distance
  text(ctx, `Fish ${Math.max(0, Math.round(f.dist * 40))} m out`, 640, y + 82, 20, 'rgba(244,234,210,0.8)', 'center', 600);
}

function drawTitle() {
  drawScene();
  ctx.fillStyle = 'rgba(10,14,28,0.34)'; ctx.fillRect(0, 0, W, H);
  shadowText(ctx, 'LANTERN TIDE', 640, 128, 104, '#ffe9b0');
  shadowText(ctx, 'One Harbour Day', 640, 204, 48, INK);
  shadowText(ctx, 'Cast at dawn, read the water, fill the ledger by night.', 640, 258, 29, 'rgba(255,255,255,0.94)');
  panel(ctx, 340, 300, 600, 252);
  const lines = [
    '🎣  1 / 2 / 3 — pick a spot: pier, reed bank, deep channel',
    '🖱  Aim with the mouse, HOLD to charge, release to cast',
    '👀  Nibbles telegraph; the plunge is the bite — click fast!',
    '💪  Reel in the green: too tight snaps, too slack loses it',
    '📒  Sell at the stall, buy gear, log all 12 species (L)',
  ];
  lines.forEach((line, i) => text(ctx, line, 384, 342 + i * 44, 24, INK, 'left', 600));
  button(ctx, buttons, 'start-day', 'START THE DAY', 460, 592, 360, 72, { mouse, size: 34 });
  shadowText(ctx, 'Keyboard + mouse · M mute · P pause', 640, 706, 23, 'rgba(255,255,255,0.9)');
}

function drawPause() {
  ctx.fillStyle = 'rgba(8,12,24,0.66)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 440, 240, 400, 320);
  shadowText(ctx, 'PAUSED', 640, 306, 52, GOLD);
  button(ctx, buttons, 'resume', 'RESUME', 520, 356, 240, 56, { mouse, size: 27 });
  button(ctx, buttons, 'restart-day', 'RESTART DAY', 520, 428, 240, 56, { mouse, size: 27, fill: 'rgba(244,234,210,0.92)' });
  button(ctx, buttons, 'to-title', 'TITLE', 520, 500, 240, 56, { mouse, size: 27, fill: 'rgba(244,234,210,0.92)' });
}

function draw() {
  buttons = [];
  if (state.mode === 'title') { drawTitle(); return; }
  drawScene();
  drawHud();
  if (state.mode === 'catch') drawCatchCard(ctx, state, buttons, mouse, elapsed);
  if (state.mode === 'ledger') drawLedgerScreen(ctx, state, buttons, mouse);
  if (state.mode === 'dayend') drawDayEndScreen(ctx, state, buttons, mouse);
  if (state.paused) drawPause();
}

// ---------- update ----------
function update(dt) {
  if (state.paused) return;
  updateParticles(dt);
  if (state.mode === 'aim' && state.charging) {
    state.power = Math.min(100, state.power + dt * 78);
  }
  if (state.mode === 'casting' && state.castAnim) {
    state.castAnim.t += dt / 0.72;
    if (state.castAnim.t >= 1) bobberLanded();
  }
  if (!state.demoFrozen && state.mode === 'waiting') updateWaiting(dt);
  if (!state.demoFrozen && state.mode === 'reeling') updateReeling(dt);
}

let lastStamp = performance.now();
function frame(stamp) {
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  elapsed += dt;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---------- input ----------
function canvasPos(evt) {
  const rect = canvas.getBoundingClientRect();
  return { x: (evt.clientX - rect.left) * W / rect.width, y: (evt.clientY - rect.top) * H / rect.height };
}

function pressButton(id) {
  if (id === 'start-day') { initSound(); startDay(false); }
  else if (id.startsWith('spot:')) {
    if (state.mode === 'aim') { state.spot = id.slice(5); toast(`${spotName()} — ${SPOTS.find(s => s.id === state.spot).blurb}.`, 2.6); }
  }
  else if (id === 'cycle-bait') cycleBait();
  else if (id === 'open-ledger') { if (['aim', 'catch'].includes(state.mode)) { state.returnMode = state.mode; state.mode = 'ledger'; } }
  else if (id === 'close-ledger') state.mode = state.returnMode === 'catch' && state.lastCatch ? 'catch' : 'aim';
  else if (id === 'sell-all') sellAll();
  else if (id.startsWith('buy:')) buyItem(id.slice(4));
  else if (id === 'keep-fish') resolveCatch(true);
  else if (id === 'release-fish') resolveCatch(false);
  else if (id === 'next-day') { state.day++; startDay(true); }
  else if (id === 'resume') state.paused = false;
  else if (id === 'restart-day') { state.paused = false; startDay(true); }
  else if (id === 'to-title') { state.paused = false; state.mode = 'title'; }
}

function cycleBait() {
  const idx = state.ownedBaits.indexOf(state.bait);
  state.bait = state.ownedBaits[(idx + 1) % state.ownedBaits.length];
  toast(`Bait: ${BAITS.find(b => b.id === state.bait).name}`, 2);
}

canvas.addEventListener('mousemove', evt => {
  const p = canvasPos(evt); mouse.x = p.x; mouse.y = p.y;
  state.aimX = Math.max(600, Math.min(1226, p.x));
  state.aimY = Math.max(478, Math.min(728, p.y));
});
canvas.addEventListener('mousedown', evt => {
  initSound();
  const p = canvasPos(evt); mouse.x = p.x; mouse.y = p.y; mouse.down = true;
  const hit = [...buttons].reverse().find(b => !b.disabled && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (hit) { pressButton(hit.id); return; }
  if (state.paused) return;
  if (state.mode === 'aim') { state.charging = true; state.power = 0; }
  else if (state.mode === 'waiting') tryHook();
});
window.addEventListener('mouseup', () => {
  mouse.down = false;
  if (state.mode === 'aim' && state.charging) releaseCast();
});

window.addEventListener('keydown', evt => {
  initSound();
  const key = evt.key.toLowerCase();
  if (key === 'm') { toast(isMuted() ? 'Sound on' : 'Muted', 1.6); toggleMute(); return; }
  if (key === 'p' || key === 'escape') { if (state.mode !== 'title') state.paused = !state.paused; return; }
  if (state.paused) return;
  if (['1', '2', '3'].includes(key) && state.mode === 'aim') {
    state.spot = SPOTS[Number(key) - 1].id;
    toast(`${spotName()} — ${SPOTS[Number(key) - 1].blurb}.`, 2.6);
  }
  else if (key === 'b' && state.mode === 'aim') cycleBait();
  else if (key === 'l' && ['aim', 'catch', 'ledger'].includes(state.mode)) {
    if (state.mode === 'ledger') pressButton('close-ledger');
    else pressButton('open-ledger');
  }
  else if (key === ' ' && !evt.repeat) {
    evt.preventDefault();
    if (state.mode === 'aim') { state.charging = true; state.power = 0; }
    else if (state.mode === 'waiting') tryHook();
    else if (state.mode === 'reeling') state.reelHeld = true;
  }
  else if (key === 'enter') {
    if (state.mode === 'title') pressButton('start-day');
    else if (state.mode === 'catch') resolveCatch(true);
    else if (state.mode === 'dayend') pressButton('next-day');
  }
  else if (key === 'r' && state.mode === 'catch') resolveCatch(false);
});
window.addEventListener('keyup', evt => {
  if (evt.key === ' ') {
    state.reelHeld = false;
    if (state.mode === 'aim' && state.charging) releaseCast();
  }
});

// ---------- staged demo scenes (for screenshots; normal play unaffected) ----------
function stageDemo(name) {
  seedRng(20261213);
  startDay(false);
  state.coins = 342; state.caughtToday = 7; state.earningsToday = 268;
  state.gear = { rod: 1, line: 1, lantern: 1 };
  state.ownedBaits = ['crumb', 'shrimp', 'worm']; state.bait = 'shrimp';
  for (const id of ['perch', 'sprat', 'bream', 'reedling', 'flounder', 'lantern', 'mackerel']) {
    state.log[id] = { count: 2, bestKg: +(speciesById(id).kg[1] * 0.8).toFixed(1) };
  }
  state.inventory = [
    { sp: speciesById('bream'), lengthCm: 38, weightKg: 1.7, value: 29 },
    { sp: speciesById('lantern'), lengthCm: 31, weightKg: 1.1, value: 58 },
    { sp: speciesById('mackerel'), lengthCm: 49, weightKg: 2.6, value: 61 },
    { sp: speciesById('flounder'), lengthCm: 44, weightKg: 2.2, value: 47 },
  ];
  state.toast = ''; state.toastUntil = 0;
  if (name === 'cover') {
    state.spot = 'pier'; state.castsUsed = 13; state.weather = 'calm'; state.wind = 1; // dusk
    const sp = speciesById('emperor');
    state.bobber = { x: 1020, y: 612, depth: 2, dip: 0 };
    state.fight = { sp, lengthCm: 84, weightKg: 7.8, value: 196, sizeT: 0.82, dist: 0.52, tension: 58, slackTime: 0, runTimer: 99, running: 0, leap: 0.5, x: 806, y: 498, clickTimer: 0 };
    state.demoFrozen = true;
    state.mode = 'reeling';
    splash(806, 628, 30); ripple(806, 628);
  } else if (name === 'bite') {
    state.spot = 'reed'; state.castsUsed = 1; state.weather = 'breeze'; state.wind = 2; // dawn
    state.bobber = { x: 900, y: 590, depth: 0, dip: 26 };
    state.wait = { sp: speciesById('reedling'), phase: 'bite', t: 0, biteAt: 2, nibbles: 0, nibbleTimer: 0, biteWindow: 99, shadows: [0.4, 2.5, 4.6] };
    state.mode = 'waiting'; state.demoFrozen = true;
    splash(900, 596, 26);
    ripple(900, 596); ripple(900, 596);
  } else if (name === 'catch') {
    state.spot = 'channel'; state.castsUsed = 12; state.weather = 'calm'; // dusk
    state.caughtToday = 8;
    state.lastCatch = { sp: speciesById('emperor'), lengthCm: 84, weightKg: 7.8, value: 196, isNewSpecies: true, landedAt: 0 };
    state.log.emperor = { count: 1, bestKg: 7.8 };
    state.mode = 'catch';
  } else if (name === 'ledger') {
    state.spot = 'pier'; state.castsUsed = 11;
    state.mode = 'ledger'; state.returnMode = 'aim';
  } else if (name === 'dayend') {
    state.castsUsed = CASTS_PER_DAY;
    state.bestCatch = { sp: speciesById('lantern'), lengthCm: 33, weightKg: 1.3, value: 66 };
    state.mode = 'dayend';
  }
}

const params = new URLSearchParams(window.location.search);
if (params.has('demo')) stageDemo(params.get('demo'));
window.__lanternTide = { state, startDay, pressButton, tryHook, releaseCast, resolveCatch, sellAll, buyItem, stageDemo };
