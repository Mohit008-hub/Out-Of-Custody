// Procedural cinematic score for Out of Custody.
// Everything is synthesized with the Web Audio API: no audio files, no assets.
// A slow minor-key drone, sparse music-box bells, a sub-bass pulse and room
// tone. `setMusicTension` raises the dissonant layer as the clock runs down.

const CHORD_SECONDS = 24;
const LOOKAHEAD = 0.4;
const TICK_MS = 200;
const MASTER_LEVEL = 0.85;

const PAD_LEVEL = 0.045;
const BELL_LEVEL = 0.055;
const SUB_LEVEL = 0.085;
const ROOM_LEVEL = 0.013;
const TENSION_LEVEL = 0.05;

// Dm - Bb - Gm - A: minor, filmic, loops forever.
const CHORDS: number[][] = [
  [73.42, 110.0, 146.83, 174.61],
  [58.27, 116.54, 146.83, 174.61],
  [49.0, 98.0, 146.83, 196.0],
  [55.0, 110.0, 164.81, 220.0],
];

// D minor pentatonic, two octaves: bells always sit inside the drone.
const BELLS = [293.66, 349.23, 392.0, 440.0, 523.25, 587.33, 698.46, 783.99];

export function clamp01(v: number) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** Music tension from the clock: calm until the last minute, then a straight ramp. */
export function tensionFor(secondsLeft: number) {
  const s = Number.isFinite(secondsLeft) ? secondsLeft : 0;
  if (s >= 60) return 0;
  return clamp01((60 - s) / 60);
}

interface Score {
  ctx: AudioContext;
  master: GainNode;
  dry: GainNode;
  reverbIn: GainNode;
  tensionGain: GainNode;
  airGain: GainNode;
  tremOsc: OscillatorNode;
  timer: number;
  nextChordAt: number;
  nextBellAt: number;
  nextSubAt: number;
  nextPulseAt: number;
  chordIndex: number;
  tension: number;
  target: number;
  muted: boolean;
}

let score: Score | null = null;
let mutedFlag = false;

// Silence the score while the tab is hidden; pick it back up on return.
function onVisibility() {
  if (!score) return;
  try {
    if (document.hidden) void score.ctx.suspend();
    else if (!score.muted) void score.ctx.resume();
  } catch {
    /* context closed */
  }
}

function impulse(a: AudioContext, seconds = 3.0, decay = 3.4) {
  const len = Math.max(1, Math.floor(a.sampleRate * seconds));
  const buf = a.createBuffer(2, len, a.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
  }
  return buf;
}

function noiseBuffer(a: AudioContext, seconds = 5) {
  const len = Math.max(1, Math.floor(a.sampleRate * seconds));
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.5;
  }
  return buf;
}

function loopingNoise(a: AudioContext, filter: BiquadFilterNode, gain: number, out: AudioNode) {
  const src = a.createBufferSource();
  src.buffer = noiseBuffer(a);
  src.loop = true;
  const g = a.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(out);
  src.start();
  return g;
}

function padChord(a: AudioContext, chord: number[], t: number, s: Score) {
  const filter = a.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 360;
  filter.Q.value = 0.9;

  const env = a.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(PAD_LEVEL, t + 6);
  env.gain.setValueAtTime(PAD_LEVEL, t + CHORD_SECONDS - 5);
  env.gain.linearRampToValueAtTime(0.0001, t + CHORD_SECONDS + 1);

  filter.connect(env);
  env.connect(s.dry);
  env.connect(s.reverbIn);

  for (const freq of chord) {
    for (const cents of [-7, 7]) {
      const o = a.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = freq;
      o.detune.value = cents;
      o.connect(filter);
      o.start(t);
      o.stop(t + CHORD_SECONDS + 1.4);
    }
  }
}

function bell(a: AudioContext, freq: number, t: number, level: number, s: Score) {
  const env = a.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(level, t + 0.02);
  env.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);

  const o = a.createOscillator();
  o.type = "sine";
  o.frequency.value = freq;

  const shimmer = a.createOscillator();
  shimmer.type = "triangle";
  shimmer.frequency.value = freq * 2.01;
  const shimmerGain = a.createGain();
  shimmerGain.gain.value = 0.22;

  o.connect(env);
  shimmer.connect(shimmerGain).connect(env);
  env.connect(s.dry);
  env.connect(s.reverbIn);

  o.start(t);
  o.stop(t + 2.6);
  shimmer.start(t);
  shimmer.stop(t + 2.6);
}

function sub(a: AudioContext, t: number, s: Score) {
  const o = a.createOscillator();
  o.type = "sine";
  o.frequency.setValueAtTime(58, t);
  o.frequency.exponentialRampToValueAtTime(41, t + 2.2);

  const env = a.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(SUB_LEVEL, t + 0.3);
  env.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);

  o.connect(env);
  env.connect(s.dry);
  env.connect(s.reverbIn);
  o.start(t);
  o.stop(t + 2.8);
}

function thump(a: AudioContext, t: number, level: number, s: Score) {
  const o = a.createOscillator();
  o.type = "sine";
  o.frequency.setValueAtTime(120, t);
  o.frequency.exponentialRampToValueAtTime(62, t + 0.12);
  const env = a.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(level, t + 0.01);
  env.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
  o.connect(env).connect(s.dry);
  o.start(t);
  o.stop(t + 0.22);
}

function build(a: AudioContext, muted: boolean): Score {
  const master = a.createGain();
  master.gain.value = muted ? 0 : MASTER_LEVEL;
  const comp = a.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.ratio.value = 6;
  master.connect(comp).connect(a.destination);

  const dry = a.createGain();
  dry.gain.value = 1;
  dry.connect(master);

  const convolver = a.createConvolver();
  convolver.buffer = impulse(a);
  const wet = a.createGain();
  wet.gain.value = 0.85;
  convolver.connect(wet).connect(master);
  const reverbIn = a.createGain();
  reverbIn.gain.value = 1;
  reverbIn.connect(convolver);

  // Room tone: the hum of an empty evidence room.
  const roomFilter = a.createBiquadFilter();
  roomFilter.type = "bandpass";
  roomFilter.frequency.value = 720;
  roomFilter.Q.value = 0.6;
  loopingNoise(a, roomFilter, ROOM_LEVEL, master);

  // Tension drone: a tritone under a tremolo, silent until the clock bites.
  const tensionGain = a.createGain();
  tensionGain.gain.value = 0;
  const lp = a.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 720;
  lp.Q.value = 5;
  const trem = a.createGain();
  trem.gain.value = 0.5;
  const tremOsc = a.createOscillator();
  tremOsc.type = "sine";
  tremOsc.frequency.value = 6;
  const tremDepth = a.createGain();
  tremDepth.gain.value = 0.5;
  tremOsc.connect(tremDepth).connect(trem.gain);

  for (const freq of [146.83, 207.65]) {
    const o = a.createOscillator();
    o.type = "sawtooth";
    o.frequency.value = freq;
    o.connect(lp);
    o.start();
  }
  lp.connect(trem).connect(tensionGain);
  tensionGain.connect(master);
  tensionGain.connect(reverbIn);

  // Air: a high hiss that swells with the pressure.
  const airFilter = a.createBiquadFilter();
  airFilter.type = "highpass";
  airFilter.frequency.value = 2600;
  const airGain = loopingNoise(a, airFilter, 0, master);

  const now = a.currentTime;
  return {
    ctx: a,
    master,
    dry,
    reverbIn,
    tensionGain,
    airGain,
    tremOsc,
    timer: 0,
    nextChordAt: now + 0.2,
    nextBellAt: now + 3,
    nextSubAt: now + 1,
    nextPulseAt: now + 1,
    chordIndex: 0,
    tension: 0,
    target: 0,
    muted,
  };
}

function schedule(s: Score) {
  const a = s.ctx;
  const now = a.currentTime;

  s.tension += (s.target - s.tension) * 0.1;
  s.tensionGain.gain.setTargetAtTime(TENSION_LEVEL * s.tension, now, 0.4);
  s.airGain.gain.setTargetAtTime(0.02 * s.tension, now, 0.4);
  s.tremOsc.frequency.setTargetAtTime(5 + 9 * s.tension, now, 0.5);

  if (s.nextChordAt < now) s.nextChordAt = now + 0.1;
  while (s.nextChordAt < now + LOOKAHEAD) {
    const chord = CHORDS[s.chordIndex % CHORDS.length] ?? CHORDS[0];
    if (!chord) return;
    padChord(a, chord, s.nextChordAt, s);
    s.chordIndex = (s.chordIndex + 1) % CHORDS.length;
    s.nextChordAt += CHORD_SECONDS;
  }

  if (s.nextBellAt < now) s.nextBellAt = now + 0.5;
  while (s.nextBellAt < now + LOOKAHEAD) {
    const freq = BELLS[Math.floor(Math.random() * BELLS.length)] ?? 440;
    bell(a, freq, s.nextBellAt, BELL_LEVEL * (0.7 + Math.random() * 0.6), s);
    if (Math.random() < 0.2 + s.tension * 0.45) {
      bell(a, freq * (s.tension > 0.6 ? 1.41 : 1.5), s.nextBellAt + 0.34, BELL_LEVEL * 0.5, s);
    }
    s.nextBellAt += (7 - 4.2 * s.tension) * (0.6 + Math.random() * 0.8);
  }

  if (s.nextSubAt < now) s.nextSubAt = now + 0.5;
  while (s.nextSubAt < now + LOOKAHEAD) {
    sub(a, s.nextSubAt, s);
    s.nextSubAt += 9 - 4.5 * s.tension;
  }

  if (s.nextPulseAt < now) s.nextPulseAt = now + 0.5;
  while (s.nextPulseAt < now + LOOKAHEAD) {
    if (s.tension > 0.08) thump(a, s.nextPulseAt, 0.06 * s.tension, s);
    s.nextPulseAt += 0.6 - 0.3 * s.tension;
  }
}

/** Start the score. Safe to call repeatedly; needs a user gesture to be audible. */
export function startMusic() {
  if (score || typeof window === "undefined") return;
  try {
    const a = new AudioContext();
    score = build(a, mutedFlag);
    score.timer = window.setInterval(() => {
      if (score) schedule(score);
    }, TICK_MS);
    document.addEventListener("visibilitychange", onVisibility);
    if (a.state === "suspended") void a.resume();
  } catch {
    score = null;
  }
}

export function stopMusic() {
  if (!score) return;
  const s = score;
  score = null;
  window.clearInterval(s.timer);
  document.removeEventListener("visibilitychange", onVisibility);
  try {
    s.master.gain.setTargetAtTime(0, s.ctx.currentTime, 0.15);
    window.setTimeout(() => void s.ctx.close().catch(() => {}), 600);
  } catch {
    /* already closed */
  }
}

export function setMusicMuted(muted: boolean) {
  mutedFlag = muted;
  if (!score) return;
  score.muted = muted;
  try {
    score.master.gain.setTargetAtTime(muted ? 0 : MASTER_LEVEL, score.ctx.currentTime, 0.2);
  } catch {
    /* context closed */
  }
}

/** 0 = calm and spacious, 1 = full pressure. */
export function setMusicTension(t: number) {
  if (!score) return;
  score.target = clamp01(t);
}
