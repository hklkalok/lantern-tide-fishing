// The harbour's fish: twelve original species, where they live, when they
// bite, what bait tempts them, and how each one is drawn.

export const SPOTS = [
  { id: 'pier',    name: 'Lantern Pier', key: '1', blurb: 'Easy water, small fish, any hour' },
  { id: 'reed',    name: 'Reed Bank',    key: '2', blurb: 'Shallows that wake at dawn and dusk' },
  { id: 'channel', name: 'Deep Channel', key: '3', blurb: 'Big fish, long casts, strong line' },
];

export const TIME_BANDS = ['Dawn', 'Morning', 'Noon', 'Afternoon', 'Dusk', 'Night'];

export const BAITS = [
  { id: 'crumb',  name: 'Bread Crumb', price: 0,  blurb: 'Harbour staple' },
  { id: 'shrimp', name: 'Pink Shrimp', price: 45, blurb: 'Tempts perch and bream' },
  { id: 'worm',   name: 'Mud Worm',    price: 60, blurb: 'Eels and bottom feeders' },
  { id: 'lure',   name: 'Glass Lure',  price: 110, blurb: 'For predators' },
];

// shape: round | long | flat | spiny | ribbon | koi
export const SPECIES = [
  { id: 'perch',    name: 'Harbour Perch',  shape: 'round',  body: '#e8873a', belly: '#f7c873', fin: '#b85a1e', spots: ['pier', 'reed'],    times: [0, 1, 2, 3],    bait: 'shrimp', depth: 0, len: [14, 30],  kg: [0.2, 0.9],  value: 9,   stars: 1, fight: 0.7 },
  { id: 'sprat',    name: 'Silver Sprat',   shape: 'long',   body: '#b9d6e2', belly: '#eef7fa', fin: '#6f9db3', spots: ['pier'],            times: [0, 1, 2, 3, 4], bait: 'crumb',  depth: 0, len: [10, 20],  kg: [0.1, 0.4],  value: 6,   stars: 1, fight: 0.5 },
  { id: 'bream',    name: 'Copper Bream',   shape: 'round',  body: '#c96f4a', belly: '#eec39a', fin: '#8f4526', spots: ['pier', 'reed'],    times: [1, 2, 3],       bait: 'shrimp', depth: 1, len: [22, 42],  kg: [0.6, 2.0],  value: 18,  stars: 2, fight: 1.0 },
  { id: 'reedling', name: 'Reedling',       shape: 'long',   body: '#7fae56', belly: '#d9e8a8', fin: '#4d7a33', spots: ['reed'],            times: [0, 4],          bait: 'crumb',  depth: 0, len: [16, 34],  kg: [0.3, 1.1],  value: 16,  stars: 2, fight: 0.9 },
  { id: 'eel',      name: 'Ribbon Eel',     shape: 'ribbon', body: '#4a6b8a', belly: '#9fc3d9', fin: '#2e4a63', spots: ['reed', 'channel'], times: [4, 5],          bait: 'worm',   depth: 2, len: [45, 95],  kg: [0.8, 3.2],  value: 34,  stars: 3, fight: 1.5 },
  { id: 'flounder', name: 'Moon Flounder',  shape: 'flat',   body: '#8a7a5c', belly: '#d8c9a3', fin: '#5f5138', spots: ['reed', 'channel'], times: [1, 2, 3],       bait: 'worm',   depth: 2, len: [25, 50],  kg: [0.7, 2.6],  value: 30,  stars: 3, fight: 1.3 },
  { id: 'lantern',  name: 'Lanternfish',    shape: 'spiny',  body: '#3d4a7a', belly: '#8fa3d9', fin: '#232c52', spots: ['pier', 'channel'], times: [4, 5],          bait: 'lure',   depth: 1, len: [18, 36],  kg: [0.4, 1.4],  value: 42,  stars: 3, fight: 1.2 },
  { id: 'mackerel', name: 'Channel Mackerel', shape: 'long', body: '#2e7d8c', belly: '#cfe8e2', fin: '#1c5563', spots: ['channel'],         times: [1, 2, 3],       bait: 'lure',   depth: 1, len: [30, 55],  kg: [0.9, 3.0],  value: 38,  stars: 3, fight: 1.7 },
  { id: 'grouper',  name: 'Old Grouper',    shape: 'round',  body: '#6b5a7a', belly: '#b3a3c4', fin: '#463a56', spots: ['channel'],         times: [2, 3, 4],       bait: 'worm',   depth: 2, len: [40, 75],  kg: [2.5, 8.0],  value: 70,  stars: 4, fight: 2.2 },
  { id: 'sailfin',  name: 'Sailfin Runner', shape: 'spiny',  body: '#d94f6a', belly: '#f6b8c4', fin: '#9c2c44', spots: ['channel', 'reed'], times: [0, 4],          bait: 'lure',   depth: 1, len: [35, 65],  kg: [1.2, 4.2],  value: 64,  stars: 4, fight: 2.0 },
  { id: 'ghost',    name: 'Ghost Mullet',   shape: 'long',   body: '#dfe6ea', belly: '#ffffff', fin: '#a9bcc7', spots: ['pier', 'reed'],    times: [5],             bait: 'crumb',  depth: 0, len: [24, 44],  kg: [0.5, 1.8],  value: 55,  stars: 4, fight: 1.4 },
  { id: 'emperor',  name: 'Emperor Carp',   shape: 'koi',    body: '#f2b234', belly: '#ffe3a1', fin: '#d97e1e', spots: ['reed', 'channel'], times: [0, 4],          bait: 'lure',   depth: 2, len: [55, 95],  kg: [3.5, 10.0], value: 180, stars: 5, fight: 2.6 },
];

export function speciesById(id) { return SPECIES.find(s => s.id === id); }

// Weighted pick of which fish investigates a bobber. Spot, time band, bait,
// cast depth and goodwill (from released fish) all shift the odds.
export function pickInvestigatingFish(rng, spotId, timeBand, baitId, depthBand, goodwill) {
  let total = 0;
  const weights = SPECIES.map(sp => {
    let w = 10 / (sp.stars * sp.stars);
    if (!sp.spots.includes(spotId)) w *= 0.04;
    if (sp.times.includes(timeBand)) w *= 3.2; else w *= 0.25;
    if (sp.bait === baitId) w *= 3.0;
    const depthGap = Math.abs(sp.depth - depthBand);
    w *= depthGap === 0 ? 2.4 : depthGap === 1 ? 0.8 : 0.25;
    if (sp.stars >= 4) w *= 1 + goodwill * 0.35;
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export function rollFishSize(rng, sp) {
  const t = Math.pow(rng(), 1.4); // big ones are rarer
  const lengthCm = Math.round(sp.len[0] + (sp.len[1] - sp.len[0]) * t);
  const weightKg = +(sp.kg[0] + (sp.kg[1] - sp.kg[0]) * t).toFixed(1);
  const value = Math.max(3, Math.round(sp.value * (0.55 + t * 1.15)));
  return { lengthCm, weightKg, value, sizeT: t };
}

// Draw one fish centred at (x, y), `len` pixels nose-to-tail, facing right
// when flip is 1. Used for shadows, hooked fish, catch cards and the log.
export function drawFish(ctx, sp, x, y, len, flip = 1, silhouette = false, flop = 0) {
  const h = len * (sp.shape === 'flat' ? 0.62 : sp.shape === 'ribbon' ? 0.22 : sp.shape === 'round' ? 0.58 : 0.4);
  const body = silhouette ? 'rgba(16,28,44,0.85)' : sp.body;
  const belly = silhouette ? 'rgba(16,28,44,0.85)' : sp.belly;
  const fin = silhouette ? 'rgba(16,28,44,0.85)' : sp.fin;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  ctx.rotate(flop);
  // tail
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.38, 0);
  ctx.lineTo(-len * 0.58, -h * 0.52);
  ctx.quadraticCurveTo(-len * 0.48, 0, -len * 0.58, h * 0.52);
  ctx.closePath(); ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, body); grad.addColorStop(0.72, body); grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  if (sp.shape === 'flat') {
    ctx.ellipse(0, 0, len * 0.46, h * 0.5, 0, 0, Math.PI * 2);
  } else if (sp.shape === 'ribbon') {
    ctx.moveTo(-len * 0.5, 0);
    ctx.quadraticCurveTo(-len * 0.1, -h * 0.9, len * 0.42, -h * 0.25);
    ctx.quadraticCurveTo(len * 0.55, 0, len * 0.42, h * 0.25);
    ctx.quadraticCurveTo(-len * 0.1, h * 0.9, -len * 0.5, 0);
  } else {
    ctx.moveTo(-len * 0.44, 0);
    ctx.quadraticCurveTo(-len * 0.1, -h * 0.62, len * 0.3, -h * 0.34);
    ctx.quadraticCurveTo(len * 0.52, -h * 0.1, len * 0.52, 0);
    ctx.quadraticCurveTo(len * 0.52, h * 0.12, len * 0.3, h * 0.36);
    ctx.quadraticCurveTo(-len * 0.1, h * 0.62, -len * 0.44, 0);
  }
  ctx.fill();
  // dorsal fin / spines
  ctx.fillStyle = fin;
  if (sp.shape === 'spiny') {
    for (let i = 0; i < 6; i++) {
      const fx = -len * 0.28 + i * len * 0.11;
      ctx.beginPath();
      ctx.moveTo(fx, -h * 0.34);
      ctx.lineTo(fx + len * 0.05, -h * (0.85 - Math.abs(i - 2.5) * 0.1));
      ctx.lineTo(fx + len * 0.1, -h * 0.3);
      ctx.closePath(); ctx.fill();
    }
  } else if (sp.shape !== 'flat' && sp.shape !== 'ribbon') {
    ctx.beginPath();
    ctx.moveTo(-len * 0.18, -h * 0.42);
    ctx.quadraticCurveTo(len * 0.02, -h * 0.78, len * 0.2, -h * 0.36);
    ctx.quadraticCurveTo(0, -h * 0.3, -len * 0.18, -h * 0.42);
    ctx.fill();
  }
  // pectoral fin
  ctx.beginPath();
  ctx.moveTo(len * 0.08, h * 0.12);
  ctx.quadraticCurveTo(-len * 0.08, h * 0.55, -len * 0.16, h * 0.2);
  ctx.quadraticCurveTo(-len * 0.02, h * 0.05, len * 0.08, h * 0.12);
  ctx.fill();
  if (!silhouette) {
    // flank markings
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = fin; ctx.lineWidth = Math.max(2, len * 0.035);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(len * (0.18 - i * 0.17), 0, h * 0.34, -1.1, 1.1);
      ctx.stroke();
    }
    ctx.restore();
    if (sp.id === 'lantern') { // glowing lure dots along the flank
      ctx.fillStyle = '#ffd977';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(-len * 0.3 + i * len * 0.15, h * 0.18, Math.max(2.5, len * 0.03), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (sp.id === 'emperor') { // whiskers
      ctx.strokeStyle = sp.fin; ctx.lineWidth = Math.max(2, len * 0.02);
      ctx.beginPath(); ctx.moveTo(len * 0.48, h * 0.08); ctx.quadraticCurveTo(len * 0.62, h * 0.2, len * 0.66, h * 0.02); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(len * 0.48, -h * 0.02); ctx.quadraticCurveTo(len * 0.62, -h * 0.16, len * 0.66, -h * 0.3); ctx.stroke();
    }
    // eye and mouth
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(len * 0.36, -h * 0.14, Math.max(3, len * 0.045), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#16202e';
    ctx.beginPath(); ctx.arc(len * 0.375, -h * 0.14, Math.max(1.8, len * 0.026), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(22,32,46,0.7)'; ctx.lineWidth = Math.max(1.6, len * 0.016);
    ctx.beginPath(); ctx.arc(len * 0.44, h * 0.1, len * 0.06, 0.4, 2.2); ctx.stroke();
  }
  ctx.restore();
}
