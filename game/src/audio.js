// Hollowbrook sounds: everything is synthesized with WebAudio, no audio
// files. Created lazily on the first user gesture (browsers block audio
// before interaction); every call is safe when audio is unavailable.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (ctx) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  } catch {
    ctx = null;
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  try {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch {
    // Audio is decoration; never break the game.
  }
}

function noise(dur, vol, lowpass) {
  if (!ctx || muted) return;
  try {
    const t = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t);
  } catch {
    // ignore
  }
}

export const sfx = {
  click() { tone(660, 0.06, 'square', 0.05); },
  chop() { noise(0.09, 0.16, 900); tone(140, 0.08, 'triangle', 0.12, 70); },
  quarry() { tone(1200, 0.05, 'square', 0.05, 700); noise(0.05, 0.08, 2400); },
  harvest() { noise(0.12, 0.10, 1600); tone(520, 0.1, 'sine', 0.06, 780); },
  build() { tone(220, 0.07, 'square', 0.10, 160); noise(0.04, 0.06, 1200); },
  coin() { tone(990, 0.09, 'sine', 0.09); setTimeout(() => tone(1320, 0.14, 'sine', 0.09), 70); },
  cook() { tone(330, 0.12, 'sine', 0.06, 440); },
  error() { tone(180, 0.16, 'sawtooth', 0.07, 120); },
  place() { tone(440, 0.08, 'triangle', 0.09, 330); tone(660, 0.1, 'triangle', 0.07); },
  season() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'sine', 0.07), i * 90)); },
  dawn() { tone(392, 0.3, 'sine', 0.05, 523); },
  event() { tone(587, 0.12, 'triangle', 0.08); setTimeout(() => tone(440, 0.16, 'triangle', 0.08), 110); },
  wolf() { tone(300, 0.5, 'sawtooth', 0.05, 140); },
  join() { [440, 554, 659].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'sine', 0.08), i * 100)); },
};
