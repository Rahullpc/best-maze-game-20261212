// Synthesized harbour sound: no audio files, only WebAudio oscillators and
// filtered noise. Oar splashes, pearl chimes, a brass key's clink, a crab's
// snap, gate timbers creaking, a whirlpool's swallow and a small fanfare.

let context = null;
let master = null;
let ambientStarted = false;

export function ensureAudio() {
  if (context) {
    if (context.state === 'suspended') context.resume();
    return context;
  }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  context = new AudioCtor();
  master = context.createGain();
  master.gain.value = 0.5;
  master.connect(context.destination);
  startAmbientWaves();
  return context;
}

function tone({ freq, endFreq, type = 'sine', seconds = 0.18, gain = 0.2, delay = 0 }) {
  if (!context) return;
  const start = context.currentTime + delay;
  const osc = context.createOscillator();
  const amp = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, start + seconds);
  amp.gain.setValueAtTime(0, start);
  amp.gain.linearRampToValueAtTime(gain, start + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(amp).connect(master);
  osc.start(start);
  osc.stop(start + seconds + 0.05);
}

function noiseBurst({ seconds = 0.2, gain = 0.15, filterFreq = 900, delay = 0 }) {
  if (!context) return;
  const start = context.currentTime + delay;
  const frames = Math.max(1, Math.floor(context.sampleRate * seconds));
  const buffer = context.createBuffer(1, frames, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const source = context.createBufferSource();
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const amp = context.createGain();
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  source.connect(filter).connect(amp).connect(master);
  source.start(start);
}

/** A slow wash of filtered noise: the sea breathing under everything. */
function startAmbientWaves() {
  if (!context || ambientStarted) return;
  ambientStarted = true;
  const frames = context.sampleRate * 3;
  const buffer = context.createBuffer(1, frames, context.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < frames; i += 1) {
    last = last * 0.97 + (Math.random() * 2 - 1) * 0.03;
    data[i] = last * 3;
  }
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const amp = context.createGain();
  amp.gain.value = 0.05;
  const lfo = context.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = context.createGain();
  lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain).connect(amp.gain);
  source.connect(filter).connect(amp).connect(master);
  source.start();
  lfo.start();
}

const CUES = {
  start() {
    tone({ freq: 392, type: 'triangle', seconds: 0.16, gain: 0.16 });
    tone({ freq: 587, type: 'triangle', seconds: 0.22, gain: 0.16, delay: 0.1 });
    noiseBurst({ seconds: 0.3, gain: 0.06, filterFreq: 700 });
  },
  chart() {
    tone({ freq: 740, endFreq: 990, type: 'sine', seconds: 0.1, gain: 0.08 });
  },
  pearl() {
    tone({ freq: 1319, type: 'sine', seconds: 0.22, gain: 0.16 });
    tone({ freq: 1760, type: 'sine', seconds: 0.3, gain: 0.12, delay: 0.07 });
  },
  key() {
    tone({ freq: 2093, type: 'square', seconds: 0.09, gain: 0.05 });
    tone({ freq: 2637, type: 'square', seconds: 0.14, gain: 0.05, delay: 0.09 });
    tone({ freq: 784, type: 'triangle', seconds: 0.3, gain: 0.14, delay: 0.05 });
  },
  crab() {
    noiseBurst({ seconds: 0.09, gain: 0.28, filterFreq: 2400 });
    noiseBurst({ seconds: 0.09, gain: 0.22, filterFreq: 1900, delay: 0.11 });
    tone({ freq: 220, endFreq: 140, type: 'sawtooth', seconds: 0.22, gain: 0.1 });
  },
  gate() {
    tone({ freq: 98, endFreq: 74, type: 'sawtooth', seconds: 0.7, gain: 0.07 });
    noiseBurst({ seconds: 0.6, gain: 0.05, filterFreq: 300 });
  },
  gateBlocked() {
    tone({ freq: 165, type: 'square', seconds: 0.14, gain: 0.07 });
    tone({ freq: 147, type: 'square', seconds: 0.18, gain: 0.07, delay: 0.13 });
  },
  locked() {
    tone({ freq: 330, type: 'square', seconds: 0.1, gain: 0.06 });
    noiseBurst({ seconds: 0.12, gain: 0.1, filterFreq: 3200 });
  },
  whirlpool() {
    tone({ freq: 880, endFreq: 110, type: 'sine', seconds: 0.55, gain: 0.18 });
    tone({ freq: 1175, endFreq: 165, type: 'triangle', seconds: 0.55, gain: 0.1, delay: 0.08 });
    noiseBurst({ seconds: 0.5, gain: 0.1, filterFreq: 600 });
  },
  clear() {
    [523, 659, 784, 1047].forEach((freq, i) => {
      tone({ freq, type: 'triangle', seconds: 0.34, gain: 0.16, delay: i * 0.13 });
    });
  },
  victory() {
    [523, 659, 784, 1047, 784, 1047, 1319].forEach((freq, i) => {
      tone({ freq, type: 'triangle', seconds: 0.42, gain: 0.17, delay: i * 0.16 });
    });
    noiseBurst({ seconds: 0.8, gain: 0.05, filterFreq: 5000, delay: 0.2 });
  },
};

export function playCue(name, muted) {
  if (muted || !context) return;
  const cue = CUES[name];
  if (cue) cue();
}
