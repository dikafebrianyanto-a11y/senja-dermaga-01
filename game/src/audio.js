// Harbour sounds, synthesised: no audio files, just a small WebAudio kit
// for the cast whoosh, the splash, the bite bell and the catch chime.

let ctx = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, filterFreq, gain = 0.1, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const length = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ac.createBufferSource();
  source.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  source.connect(filter).connect(amp).connect(ac.destination);
  source.start(t0);
}

export const sfx = {
  cast: () => noiseBurst(0.35, 2400, 0.06),
  splash: () => { noiseBurst(0.3, 900, 0.14); tone(320, 0.18, 'sine', 0.05, 140); },
  nibble: () => tone(880, 0.07, 'triangle', 0.05),
  bite: () => { tone(1318, 0.16, 'triangle', 0.14); tone(1760, 0.22, 'triangle', 0.12, null, 0.09); },
  hook: () => { tone(520, 0.12, 'square', 0.05, 900); noiseBurst(0.2, 1400, 0.1); },
  strain: () => tone(180, 0.1, 'sawtooth', 0.03, 150),
  snap: () => { noiseBurst(0.12, 3600, 0.16); tone(1400, 0.2, 'sawtooth', 0.05, 300); },
  escape: () => tone(600, 0.4, 'sine', 0.08, 220),
  catchFish: (rarity = 0) => {
    const base = [523, 659, 784, 1046];
    base.forEach((f, i) => tone(f * (1 + rarity * 0.12), 0.28, 'triangle', 0.11, null, i * 0.09));
    noiseBurst(0.4, 700, 0.12);
  },
  coin: () => { tone(1568, 0.1, 'square', 0.05); tone(2093, 0.18, 'square', 0.05, null, 0.07); },
  buy: () => tone(740, 0.14, 'triangle', 0.09, 990),
  quest: () => { tone(784, 0.16, 'triangle', 0.1); tone(1175, 0.3, 'triangle', 0.1, null, 0.12); },
  bell: () => { tone(659, 0.7, 'sine', 0.1); tone(988, 0.9, 'sine', 0.06, null, 0.05); },
};
