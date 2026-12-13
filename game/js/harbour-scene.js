// Painting the harbour: sky and water by time of day, hills and masts,
// the three fishing spots, the pier, lanterns and the angler.

export const W = 1280, H = 800;
export const WATER_Y = 430;          // horizon line
export const PIER_Y = 640;           // pier deck height
export const ANGLER_X = 300;

// One palette per time band: dawn, morning, noon, afternoon, dusk, night.
export const SKIES = [
  { top: '#5a6fa8', mid: '#e8956d', low: '#ffd9a0', water: '#3d6a8a', deep: '#274a66', sun: '#fff0c4', sunY: 0.86, glow: 0.55 },
  { top: '#6fb3dd', mid: '#a8d4ec', low: '#e8f4f8', water: '#3f84a8', deep: '#2a5d7d', sun: '#fff7d6', sunY: 0.45, glow: 0.12 },
  { top: '#4fa8e0', mid: '#8fcdf2', low: '#dff2fb', water: '#2f7fae', deep: '#1f5a82', sun: '#ffffff', sunY: 0.16, glow: 0.0 },
  { top: '#5b9fd4', mid: '#b5d9ee', low: '#ffe9c4', water: '#35779e', deep: '#235372', sun: '#ffedb8', sunY: 0.5, glow: 0.18 },
  { top: '#3d3a6e', mid: '#b8546e', low: '#ff9e5e', water: '#33506e', deep: '#1f3349', sun: '#ffb37a', sunY: 0.9, glow: 0.9 },
  { top: '#0d1630', mid: '#1b2a4e', low: '#2c4066', water: '#16283e', deep: '#0c1828', sun: '#e8eef7', sunY: 0.3, glow: 1.0 },
];

function seededRand(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function paintSkyAndWater(ctx, band, t, weather) {
  const sky = SKIES[band];
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, sky.top); g.addColorStop(0.62, sky.mid); g.addColorStop(1, sky.low);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, WATER_Y);
  // sun or moon
  const sunX = 980, sunY = 60 + sky.sunY * 330;
  const halo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
  halo.addColorStop(0, sky.sun); halo.addColorStop(0.25, sky.sun + '88'); halo.addColorStop(1, sky.sun + '00');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(sunX, sunY, 150, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = sky.sun; ctx.beginPath(); ctx.arc(sunX, sunY, band === 5 ? 30 : 42, 0, Math.PI * 2); ctx.fill();
  if (band === 5) { // stars and moon shadow
    const rnd = seededRand(77);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 90; i++) { const x = rnd() * W, y = rnd() * 330; ctx.fillRect(x, y, 2.4, 2.4); }
    ctx.fillStyle = sky.top; ctx.beginPath(); ctx.arc(sunX + 16, sunY - 8, 26, 0, Math.PI * 2); ctx.fill();
  }
  // clouds
  ctx.fillStyle = band >= 4 ? 'rgba(40,36,74,0.55)' : 'rgba(255,255,255,0.75)';
  const rndC = seededRand(31);
  for (let i = 0; i < 7; i++) {
    const cx = ((rndC() * 1400 + t * (4 + i)) % 1500) - 110, cy = 46 + rndC() * 170, s = 0.7 + rndC();
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44 * s, cy + 6, 52 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 48 * s, cy + 8, 46 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // distant harbour hills and masts
  ctx.fillStyle = band >= 4 ? 'rgba(24,30,58,0.9)' : 'rgba(74,104,128,0.75)';
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.quadraticCurveTo(180, WATER_Y - 120, 420, WATER_Y - 62);
  ctx.quadraticCurveTo(640, WATER_Y - 16, 860, WATER_Y - 84);
  ctx.quadraticCurveTo(1080, WATER_Y - 140, W, WATER_Y - 58);
  ctx.lineTo(W, WATER_Y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = band >= 4 ? 'rgba(16,22,44,0.95)' : 'rgba(52,76,98,0.9)';
  ctx.lineWidth = 4;
  const rndM = seededRand(9);
  for (let i = 0; i < 9; i++) {
    const mx = 90 + rndM() * 1120, mh = 70 + rndM() * 90;
    ctx.beginPath(); ctx.moveTo(mx, WATER_Y - 4); ctx.lineTo(mx, WATER_Y - mh); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(mx - 13, WATER_Y - mh * 0.55); ctx.lineTo(mx + 13, WATER_Y - mh * 0.55); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(mx, WATER_Y - mh * 0.92); ctx.lineTo(mx + 26, WATER_Y - 8); ctx.lineTo(mx, WATER_Y - 8); ctx.closePath();
    ctx.fillStyle = band >= 4 ? 'rgba(30,38,66,0.85)' : 'rgba(240,244,246,0.8)'; ctx.fill();
    ctx.fillStyle = band >= 4 ? 'rgba(255,190,90,0.95)' : 'rgba(70,90,110,0.9)';
    ctx.beginPath(); ctx.arc(mx, WATER_Y - mh - 4, 4.5, 0, Math.PI * 2); ctx.fill();
  }
  // water
  const wg = ctx.createLinearGradient(0, WATER_Y, 0, H);
  wg.addColorStop(0, sky.water); wg.addColorStop(1, sky.deep);
  ctx.fillStyle = wg; ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // sun glitter path
  ctx.save();
  ctx.globalAlpha = band === 5 ? 0.35 : 0.5;
  ctx.fillStyle = sky.sun;
  const rndG = seededRand(55);
  for (let i = 0; i < 46; i++) {
    const gy = WATER_Y + 12 + rndG() * 300;
    const spread = 26 + (gy - WATER_Y) * 0.55;
    const gx = sunX + (rndG() - 0.5) * spread * 2 + Math.sin(t * 1.6 + i) * 9;
    ctx.fillRect(gx, gy, 16 + rndG() * 42, 3.4);
  }
  ctx.restore();
  // moving light bands
  ctx.save();
  ctx.globalAlpha = 0.16; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
  for (let row = 0; row < 9; row++) {
    const y = WATER_Y + 26 + row * 40;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 32) {
      const yy = y + Math.sin(x * 0.014 + t * 1.3 + row * 1.7) * 4;
      x === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  ctx.restore();
  if (weather === 'rain') paintRain(ctx, t);
}

function paintRain(ctx, t) {
  ctx.save();
  ctx.strokeStyle = 'rgba(210,230,245,0.5)'; ctx.lineWidth = 2;
  const rnd = seededRand(123);
  ctx.beginPath();
  for (let i = 0; i < 110; i++) {
    const x = (rnd() * W + t * 260) % W, y = (rnd() * H + t * 620) % H;
    ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 22);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(220,240,250,0.55)';
  for (let i = 0; i < 26; i++) {
    const x = rnd() * W, y = WATER_Y + 30 + rnd() * 320;
    const r = 4 + ((t * 26 + i * 13) % 20);
    ctx.globalAlpha = 0.6 - r / 44;
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.7, r * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

// Spot dressing: pier lanterns, reed shallows, or the channel buoy.
export function paintSpotDressing(ctx, spotId, band, t, lanternLevel) {
  const glow = Math.max(SKIES[band].glow, lanternLevel > 0 ? 0.75 : 0);
  if (spotId === 'reed') {
    const rnd = seededRand(41);
    for (let i = 0; i < 46; i++) {
      const x = 560 + rnd() * 700, baseY = WATER_Y + 60 + rnd() * 250, hgt = 90 + rnd() * 150;
      const sway = Math.sin(t * 1.2 + i * 1.3) * 9;
      ctx.strokeStyle = i % 3 ? 'rgba(62,110,58,0.9)' : 'rgba(96,140,70,0.9)';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(x, baseY);
      ctx.quadraticCurveTo(x + sway * 0.4, baseY - hgt * 0.6, x + sway, baseY - hgt); ctx.stroke();
      if (i % 4 === 0) { ctx.fillStyle = '#7a5230'; ctx.fillRect(x + sway - 5, baseY - hgt - 26, 10, 30); }
    }
    ctx.fillStyle = 'rgba(120,170,140,0.28)';
    ctx.beginPath(); ctx.ellipse(920, 660, 430, 92, 0, 0, Math.PI * 2); ctx.fill();
  }
  if (spotId === 'channel') {
    const bx = 1060, by = 520 + Math.sin(t * 1.4) * 7;
    ctx.fillStyle = '#c73e3e';
    ctx.beginPath(); ctx.moveTo(bx - 34, by); ctx.lineTo(bx + 34, by); ctx.lineTo(bx + 18, by + 42); ctx.lineTo(bx - 18, by + 42); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4f0e6'; ctx.fillRect(bx - 28, by + 12, 56, 12);
    ctx.strokeStyle = '#5a2e2e'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by - 56); ctx.stroke();
    if (glow > 0.25) {
      const blink = (Math.sin(t * 2.6) > 0.25) ? 1 : 0.15;
      const g = ctx.createRadialGradient(bx, by - 64, 2, bx, by - 64, 66);
      g.addColorStop(0, `rgba(255,90,70,${0.85 * blink})`); g.addColorStop(1, 'rgba(255,90,70,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by - 64, 66, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ff6a55'; ctx.beginPath(); ctx.arc(bx, by - 64, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(bx, by + 46, 58 + Math.sin(t * 2) * 8, 13, 0, 0, Math.PI * 2); ctx.stroke();
  }
  if (spotId === 'pier') {
    for (const px of [520, 760, 1010]) {
      ctx.fillStyle = '#4a3626'; ctx.fillRect(px - 9, 560, 18, 190);
      ctx.fillStyle = '#5f4630'; ctx.fillRect(px - 26, 548, 52, 14);
    }
  }
  // lantern posts along the pier, lit as the light fades
  for (const lx of [96, 452]) paintLantern(ctx, lx, PIER_Y, glow, t, lanternLevel);
}

export function paintLantern(ctx, x, baseY, glow, t, level = 0) {
  ctx.fillStyle = '#3a2a1c'; ctx.fillRect(x - 6, baseY - 196, 12, 196);
  ctx.fillRect(x - 6, baseY - 196, 52, 10);
  const lampX = x + 44, lampY = baseY - 158 + Math.sin(t * 1.8 + x) * 3;
  if (glow > 0.05) {
    const r = 120 + level * 46;
    const g = ctx.createRadialGradient(lampX, lampY, 4, lampX, lampY, r);
    g.addColorStop(0, `rgba(255,196,96,${0.62 * glow})`);
    g.addColorStop(0.5, `rgba(255,166,66,${0.22 * glow})`);
    g.addColorStop(1, 'rgba(255,166,66,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lampX, lampY, r, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.globalAlpha = 0.35 * glow; ctx.fillStyle = '#ffbe62';
    ctx.beginPath(); ctx.ellipse(lampX + 30, baseY + 84, 96, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  ctx.strokeStyle = '#2c2014'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x + 44, baseY - 188); ctx.lineTo(lampX, lampY - 26); ctx.stroke();
  ctx.fillStyle = glow > 0.2 ? '#ffd98a' : '#d9cfb8';
  ctx.beginPath();
  ctx.moveTo(lampX - 17, lampY - 24); ctx.lineTo(lampX + 17, lampY - 24);
  ctx.lineTo(lampX + 22, lampY + 22); ctx.lineTo(lampX - 22, lampY + 22);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = 3.4; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(lampX - 20, lampY - 2); ctx.lineTo(lampX + 20, lampY - 2); ctx.stroke();
  ctx.fillStyle = '#7a4a22'; ctx.fillRect(lampX - 20, lampY - 31, 40, 8); ctx.fillRect(lampX - 20, lampY + 22, 40, 8);
}

export function paintPier(ctx, band) {
  const dark = band >= 4;
  ctx.fillStyle = dark ? '#3d2c1e' : '#6b4c30';
  ctx.beginPath();
  ctx.moveTo(0, PIER_Y); ctx.lineTo(560, PIER_Y); ctx.lineTo(610, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = dark ? 'rgba(20,14,8,0.7)' : 'rgba(46,30,16,0.65)'; ctx.lineWidth = 4;
  for (let i = 0; i < 7; i++) {
    const y = PIER_Y + 14 + i * 24;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(560 + i * 8, y); ctx.stroke();
  }
  for (let i = 0; i < 9; i++) {
    ctx.beginPath(); ctx.moveTo(30 + i * 66, PIER_Y); ctx.lineTo(16 + i * 70, H); ctx.stroke();
  }
  ctx.fillStyle = dark ? '#52402c' : '#84603c';
  ctx.fillRect(0, PIER_Y - 12, 566, 16);
  // crates, bucket and coiled rope
  ctx.fillStyle = dark ? '#4c3a26' : '#7d5c38'; ctx.fillRect(58, PIER_Y - 74, 78, 62);
  ctx.strokeStyle = 'rgba(30,20,10,0.8)'; ctx.lineWidth = 4; ctx.strokeRect(58, PIER_Y - 74, 78, 62);
  ctx.beginPath(); ctx.moveTo(58, PIER_Y - 74); ctx.lineTo(136, PIER_Y - 12); ctx.moveTo(136, PIER_Y - 74); ctx.lineTo(58, PIER_Y - 12); ctx.stroke();
  ctx.fillStyle = '#37586e';
  ctx.beginPath(); ctx.moveTo(404, PIER_Y - 52); ctx.lineTo(456, PIER_Y - 52); ctx.lineTo(448, PIER_Y - 6); ctx.lineTo(412, PIER_Y - 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7fc4dd'; ctx.beginPath(); ctx.ellipse(430, PIER_Y - 52, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.ellipse(196, PIER_Y - 14, 42, 13, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(196, PIER_Y - 22, 30, 10, 0, 0, Math.PI * 2); ctx.stroke();
}

// The keeper: a simple characterful silhouette holding the rod. rodAngle and
// rodBend (0..1) pose the cast and the fight; returns the rod tip position.
export function paintAnglerAndRod(ctx, t, rodAngle, rodBend, rodLevel) {
  const x = ANGLER_X, feetY = PIER_Y - 10;
  ctx.save();
  ctx.fillStyle = 'rgba(10,16,26,0.35)';
  ctx.beginPath(); ctx.ellipse(x + 8, feetY + 8, 62, 13, 0, 0, Math.PI * 2); ctx.fill();
  const coat = '#274b63', coatDark = '#1b3649', skin = '#e8b58a', hat = '#d9a441';
  // legs and boots
  ctx.strokeStyle = coatDark; ctx.lineWidth = 21; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 4, feetY - 96); ctx.lineTo(x - 26, feetY - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8, feetY - 96); ctx.lineTo(x + 34, feetY - 4); ctx.stroke();
  ctx.fillStyle = '#22303c';
  ctx.fillRect(x - 44, feetY - 14, 36, 14); ctx.fillRect(x + 20, feetY - 14, 38, 14);
  // coat
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(x - 34, feetY - 88);
  ctx.quadraticCurveTo(x - 40, feetY - 196, x - 8, feetY - 212);
  ctx.quadraticCurveTo(x + 30, feetY - 214, x + 36, feetY - 160);
  ctx.quadraticCurveTo(x + 40, feetY - 112, x + 34, feetY - 88);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8c95a'; ctx.fillRect(x - 34, feetY - 112, 70, 10); // belt
  // head and sou'wester hat
  ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(x + 6, feetY - 238, 27, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = hat;
  ctx.beginPath(); ctx.ellipse(x + 2, feetY - 256, 46, 13, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 4, feetY - 258, 27, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#16202e'; ctx.beginPath(); ctx.arc(x + 20, feetY - 240, 3.6, 0, Math.PI * 2); ctx.fill();
  // arms to the rod grip
  const gripX = x + 58, gripY = feetY - 168;
  ctx.strokeStyle = coat; ctx.lineWidth = 19;
  ctx.beginPath(); ctx.moveTo(x + 22, feetY - 196); ctx.quadraticCurveTo(x + 52, feetY - 182, gripX, gripY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 16, feetY - 178); ctx.quadraticCurveTo(x + 44, feetY - 152, gripX - 8, gripY + 16); ctx.stroke();
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(gripX, gripY, 10, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(gripX - 9, gripY + 17, 9, 0, Math.PI * 2); ctx.fill();
  // rod: a quadratic curve from grip, bending toward the fish
  const rodLen = 300 + rodLevel * 34;
  const tipX = gripX + Math.cos(rodAngle) * rodLen;
  const tipY = gripY + Math.sin(rodAngle) * rodLen + rodBend * 66;
  const midX = gripX + Math.cos(rodAngle) * rodLen * 0.52;
  const midY = gripY + Math.sin(rodAngle) * rodLen * 0.52 + rodBend * 22;
  ctx.strokeStyle = rodLevel >= 2 ? '#8a4a2e' : '#5f4630';
  ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(gripX - Math.cos(rodAngle) * 34, gripY - Math.sin(rodAngle) * 34 + 8);
  ctx.quadraticCurveTo(midX, midY, tipX, tipY); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,220,150,0.8)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(gripX, gripY); ctx.quadraticCurveTo(midX, midY - 3, tipX, tipY - 2); ctx.stroke();
  // reel
  ctx.fillStyle = '#c8ccd2'; ctx.beginPath(); ctx.arc(gripX - 4, gripY + 24, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a6470'; ctx.beginPath(); ctx.arc(gripX - 4, gripY + 24, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  return { tipX, tipY, gripX, gripY };
}
