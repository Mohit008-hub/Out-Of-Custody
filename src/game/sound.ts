let ctx: AudioContext | null = null;
let muted = false;

export function setMuted(m: boolean) {
  muted = m;
}
export function isMuted() {
  return muted;
}

function ac(): AudioContext | null {
  if (typeof window === "undefined" || muted) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(
  freq: number,
  dur: number,
  type: OscillatorType,
  gain: number,
  when = 0,
  slideTo?: number,
) {
  const a = ac();
  if (!a) return;
  const o = a.createOscillator();
  const g = a.createGain();
  const start = a.currentTime + when;
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(gain, start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g).connect(a.destination);
  o.start(start);
  o.stop(start + dur + 0.05);
}

export const sfx = {
  pick: () => tone(520, 0.08, "triangle", 0.05),
  place: () => {
    tone(180, 0.12, "sine", 0.12);
    tone(90, 0.18, "sine", 0.08, 0.02);
  },
  remove: () => tone(300, 0.1, "triangle", 0.04, 0, 180),
  tick: () => tone(1200, 0.03, "square", 0.015),
  heartbeat: () => {
    tone(60, 0.14, "sine", 0.25);
    tone(55, 0.14, "sine", 0.2, 0.18);
  },
  type: () => tone(1800 + Math.random() * 400, 0.015, "square", 0.008),
  stamp: () => {
    tone(140, 0.2, "sawtooth", 0.06);
    tone(70, 0.25, "sine", 0.2);
  },
  flaw: () => {
    tone(220, 0.6, "sawtooth", 0.08, 0, 110);
    tone(233, 0.6, "sawtooth", 0.06, 0, 116);
  },
  win: () => {
    [392, 523, 659, 784].forEach((f, i) => tone(f, 0.5, "triangle", 0.06, i * 0.12));
  },
  hint: () => tone(660, 0.25, "sine", 0.05, 0, 880),
};
