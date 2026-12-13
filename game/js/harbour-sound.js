// Synthesised harbour sound: no audio files, just oscillators and noise.

let audioCtx = null;
let muted = false;
let ambienceGain = null;

export function initSound() {
  if (audioCtx) { if (audioCtx.state === 'suspended') audioCtx.resume(); return; }
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    startWaterAmbience();
  } catch (e) { audioCtx = null; }
}

export function toggleMute() { muted = !muted; if (ambienceGain) ambienceGain.gain.value = muted ? 0 : 0.035; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
  if (!audioCtx || muted) return;
  const t0 = audioCtx.currentTime + delay;
  const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(audioCtx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, vol, filterFreq, delay = 0) {
  if (!audioCtx || muted) return;
  const t0 = audioCtx.currentTime + delay;
  const len = Math.floor(audioCtx.sampleRate * dur);
  const buffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = audioCtx.createBufferSource(); src.buffer = buffer;
  const filter = audioCtx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = filterFreq;
  const gain = audioCtx.createGain(); gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(audioCtx.destination);
  src.start(t0);
}

function startWaterAmbience() {
  const len = audioCtx.sampleRate * 3;
  const buffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const white = Math.random() * 2 - 1; last = (last + 0.03 * white) / 1.03; data[i] = last * 3.2; }
  const src = audioCtx.createBufferSource(); src.buffer = buffer; src.loop = true;
  const filter = audioCtx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 520;
  ambienceGain = audioCtx.createGain(); ambienceGain.gain.value = muted ? 0 : 0.035;
  const lfo = audioCtx.createOscillator(), lfoGain = audioCtx.createGain();
  lfo.frequency.value = 0.14; lfoGain.gain.value = 180;
  lfo.connect(lfoGain).connect(filter.frequency);
  src.connect(filter).connect(ambienceGain).connect(audioCtx.destination);
  src.start(); lfo.start();
}

export const sfx = {
  castWhoosh() { noiseBurst(0.32, 0.14, 1400); },
  plop() { tone(420, 0.16, 'sine', 0.18, 130); noiseBurst(0.1, 0.06, 900); },
  nibble() { tone(760, 0.07, 'sine', 0.07); },
  bite() { tone(980, 0.12, 'square', 0.1); tone(1310, 0.16, 'square', 0.1, null, 0.09); noiseBurst(0.22, 0.16, 1100); },
  hook() { tone(520, 0.14, 'triangle', 0.2, 880); },
  reelClick() { noiseBurst(0.03, 0.05, 2600); },
  splash(big = false) { noiseBurst(big ? 0.5 : 0.28, big ? 0.26 : 0.15, 800); tone(300, 0.2, 'sine', 0.1, 110); },
  snap() { noiseBurst(0.08, 0.22, 3200); tone(1500, 0.2, 'sawtooth', 0.08, 300); },
  coin() { tone(1320, 0.1, 'sine', 0.14); tone(1760, 0.22, 'sine', 0.14, null, 0.08); },
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'triangle', 0.16, null, i * 0.13)); },
  thud() { tone(120, 0.18, 'sine', 0.22, 60); },
};
