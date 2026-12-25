import { get } from './store';
import { on } from './bus';
let ctx: AudioContext | null = null, pad: GainNode | null = null;
const ac = () => (ctx ??= new AudioContext());

on('sfx', (name: string) => {
  if (name === 'collect') sfxCollect();
  else if (name === 'interact') sfxInteract();
  else if (name === 'door') sfxDoor();
  else if (name === 'levelup') sfxLevelUp();
  else if (name === 'click') sfxClick();
});
export function blip(freq = 660, dur = 0.08) {
  const { sfx, mute } = get().settings; if (mute || sfx === 0) return;
  const c = ac(), o = c.createOscillator(), g = c.createGain();
  o.type = 'triangle'; o.frequency.value = freq; g.gain.setValueAtTime(0.15 * sfx, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + dur);
}

export function sfxCollect() {
  const { sfx, mute } = get().settings; if (mute || sfx === 0) return;
  const c = ac(), t = c.currentTime;
  [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t + i * 0.05);
    g.gain.linearRampToValueAtTime(0.12 * sfx, t + i * 0.05 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.05 + 0.25);
    o.connect(g).connect(c.destination);
    o.start(t + i * 0.05); o.stop(t + i * 0.05 + 0.26);
  });
}

export function sfxInteract() {
  const { sfx, mute } = get().settings; if (mute || sfx === 0) return;
  const c = ac(), t = c.currentTime;
  [587.33, 880].forEach((freq, i) => {
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'triangle'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.1 * sfx, t + i * 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.04 + 0.12);
    o.connect(g).connect(c.destination);
    o.start(t + i * 0.04); o.stop(t + i * 0.04 + 0.13);
  });
}

export function sfxDoor() {
  const { sfx, mute } = get().settings; if (mute || sfx === 0) return;
  const c = ac(), t = c.currentTime;
  [392, 493.88, 587.33, 783.99].forEach((freq, i) => {
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.08 * sfx, t + i * 0.07);
    g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.07 + 0.45);
    o.connect(g).connect(c.destination);
    o.start(t + i * 0.07); o.stop(t + i * 0.07 + 0.46);
  });
}

export function sfxLevelUp() {
  const { sfx, mute } = get().settings; if (mute || sfx === 0) return;
  const c = ac(), t = c.currentTime;
  [523.25, 659.25, 783.99, 1046.50, 1318.51].forEach((freq, i) => {
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'triangle'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.14 * sfx, t + i * 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.06 + 0.35);
    o.connect(g).connect(c.destination);
    o.start(t + i * 0.06); o.stop(t + i * 0.06 + 0.36);
  });
}

export function sfxClick() {
  const { sfx, mute } = get().settings; if (mute || sfx === 0) return;
  const c = ac(), o = c.createOscillator(), g = c.createGain();
  o.type = 'triangle'; o.frequency.value = 1200;
  g.gain.setValueAtTime(0.05 * sfx, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.025);
  o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + 0.025);
}
export function applyVolume() { if (pad) { const { music, mute } = get().settings; pad.gain.value = mute ? 0 : 0.05 * music; } setAmb(); }
// Region music: generated arpeggios per region (no audio files needed).
const MUS: Record<string, { root: number; scale: number[]; ms: number; wave: OscillatorType }> = {
  coast: { root: 196, scale: [0, 2, 4, 7, 9], ms: 520, wave: 'triangle' }, bloom: { root: 220, scale: [0, 2, 4, 7, 9], ms: 440, wave: 'sine' },
  astral: { root: 174.6, scale: [0, 3, 5, 7, 10], ms: 700, wave: 'sine' }, academy: { root: 262, scale: [0, 2, 4, 5, 7, 9, 11], ms: 380, wave: 'triangle' },
  celestia: { root: 247, scale: [0, 2, 4, 6, 7, 9, 11], ms: 600, wave: 'sine' },
};
let cur = 'coast', step = 0, tm: ReturnType<typeof setTimeout> | 0 = 0;
export function setMusic(k: string) { cur = MUS[k] ? k : 'coast'; step = 0; setAmb(); }
// Region ambience: filtered noise with a slow swell (waves, wind, room tone). Follows the Effects volume.
const AMB: Record<string, [BiquadFilterType, number, number]> = { coast: ['lowpass', 700, 0.5], bloom: ['bandpass', 2400, 0.14], astral: ['lowpass', 260, 0.35], academy: ['bandpass', 500, 0.06], celestia: ['highpass', 1800, 0.1] };
let amb: { f: BiquadFilterNode; g: GainNode; lg: GainNode } | null = null;
function startAmbient() {
  if (!ctx || amb) return;
  const n = ctx.sampleRate * 2, buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
  src.buffer = buf; src.loop = true; src.connect(f).connect(g).connect(ctx.destination);
  lfo.frequency.value = 0.12; lfo.connect(lg).connect(g.gain); lfo.start(); src.start(); amb = { f, g, lg }; setAmb();
}
function setAmb() {
  if (!amb) return;
  const { sfx, mute } = get().settings, [type, hz, vol] = AMB[cur] ?? AMB.coast, base = mute ? 0 : vol * sfx * 0.08;
  amb.f.type = type; amb.f.frequency.value = hz; amb.g.gain.value = base; amb.lg.gain.value = base * 0.6;
}
function tick() {
  const { music, mute } = get().settings, m = MUS[cur];
  if (ctx && pad && !mute && music > 0) {
    const deg = [0, 2, 1, 3, 2, 4, 3, 1][step % 8] % m.scale.length, f = m.root * Math.pow(2, m.scale[deg] / 12) * (step % 8 === 0 ? 2 : 1), o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime, d = (m.ms / 1000) * 1.8;
    step++; o.type = m.wave; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1.2, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(pad); o.start(); o.stop(t + d + 0.05);
  }
  tm = setTimeout(tick, m.ms);
}
export function startMusic() {
  const c = ac(); void c.resume();
  if (pad) return;
  pad = c.createGain(); pad.connect(c.destination);
  const dg = c.createGain(); dg.gain.value = 0.25; dg.connect(pad);
  [196, 247, 294].forEach(f => { const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.connect(dg); o.start(); });
  applyVolume(); startAmbient(); if (!tm) tick();
}
