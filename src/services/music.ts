/** Shaadi band, synthesised: shehnai lead, two-headed dhol, tanpura drone, plucked fills. Original tune, no samples. */
export interface Band { ctx: BaseAudioContext; out: AudioNode; noise: AudioBuffer; last: number }
const SA = 293.66, hz = (semi: number) => SA * 2 ** (semi / 12);
export const stepLen = (lively: boolean) => lively ? .172 : .225;
// eight steps per bar. Calm is keherwa, lively is a bhangra chaal
const BASS = { calm: [1, .5, 0, 0, 0, 0, .8, 0], lively: [1, 0, 0, .75, 0, 0, .95, 0] }, STICK = { calm: [.5, 0, .7, .35, .6, .3, 0, .6], lively: [.8, 0, .7, .8, 0, .7, .8, .65] };
type Note = [step: number, len: number, semi: number];
const PHRASES: Record<string, Note[]> = {
  a: [[0, 3, 7], [3, 1, 9], [4, 4, 7], [8, 2, 5], [10, 2, 4], [12, 4, 2]],
  b: [[0, 2, 2], [2, 2, 4], [4, 3, 5], [7, 1, 4], [8, 6, 0]],
  c: [[0, 3, 12], [3, 1, 11], [4, 2, 9], [6, 2, 7], [8, 4, 9], [12, 3, 7]],
  d: [[0, 2, 9], [2, 2, 7], [4, 2, 5], [6, 2, 4], [8, 1, 2], [9, 1, 4], [10, 5, 0]],
};
const SONG = ['a', 'b', '', 'c', 'd', '', 'a', 'd'], PLUCK = [0, 4, 7, 4, 9, 7, 4, 2];
function env(b: Band, t: number, d: number, g: number, to: AudioNode, attack = .006) { const a = b.ctx.createGain(); a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(g, t + attack); a.gain.exponentialRampToValueAtTime(.0001, t + d); a.connect(to); return a; }
function osc(b: Band, type: OscillatorType, f: number, t: number, d: number, to: AudioNode) { const o = b.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(to); o.start(t); o.stop(t + d + .02); return o; }
function filter(b: Band, type: BiquadFilterType, f: number, q: number, to: AudioNode) { const x = b.ctx.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; x.connect(to); return x; }
function bass(b: Band, t: number, v: number) { osc(b, 'sine', 128, t, .3, env(b, t, .3, .5 * v, b.out)).frequency.exponentialRampToValueAtTime(58, t + .13); osc(b, 'triangle', 190, t, .05, env(b, t, .05, .14 * v, b.out, .002)); }
function stick(b: Band, t: number, v: number) {
  const s = b.ctx.createBufferSource(); s.buffer = b.noise; s.connect(filter(b, 'bandpass', 2300, 1.3, env(b, t, .06, .34 * v, b.out, .002))); s.start(t, (t * 7.3) % 1.5); s.stop(t + .08);
  osc(b, 'triangle', 410, t, .07, env(b, t, .07, .16 * v, b.out, .002)).frequency.exponentialRampToValueAtTime(330, t + .06);
}
/** Double-reed voice: bright saw through two formants, sliding in from the previous note, vibrato blooming late. */
function shehnai(b: Band, t: number, d: number, semi: number) {
  const f = hz(semi), g = b.ctx.createGain(), end = t + d; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.2, t + .035); g.gain.setValueAtTime(.2, Math.max(t + .04, end - .05)); g.gain.linearRampToValueAtTime(.0001, end + .02); g.connect(b.out);
  const lo = filter(b, 'peaking', 1150, 2.2, g), hi = filter(b, 'peaking', 2700, 3, lo), cut = filter(b, 'lowpass', 4200, .7, hi), body = filter(b, 'highpass', 320, .7, cut); lo.gain.value = 9; hi.gain.value = 6;
  const mix = b.ctx.createGain(); mix.gain.value = .34; mix.connect(body); const vib = b.ctx.createOscillator(), dep = b.ctx.createGain(); vib.frequency.value = 5.6; dep.gain.setValueAtTime(0, t); dep.gain.linearRampToValueAtTime(d > .4 ? f * .013 : f * .004, t + Math.min(.4, d)); vib.connect(dep); vib.start(t); vib.stop(end + .04);
  for (const [type, det] of [['sawtooth', -4], ['square', 5]] as const) { const o = osc(b, type, b.last || f * .97, t, d + .02, mix); o.detune.value = det; o.frequency.exponentialRampToValueAtTime(f, t + .055); dep.connect(o.frequency); } b.last = f;
}
/** Schedule everything that starts on one step. */
export function playStep(b: Band, step: number, t: number, lively: boolean) {
  const L = stepLen(lively), k = lively ? 'lively' : 'calm', i = step % 8, at = t + (i % 2 ? L * .14 : 0), part = SONG[(step >> 4) % SONG.length], s = step % 16;
  if (BASS[k][i]) bass(b, at, BASS[k][i]); if (STICK[k][i]) stick(b, at, STICK[k][i] * (lively ? 1 : .75));
  if (i === 0) for (const [semi, v] of [[-12, .06], [-5, .035]]) osc(b, 'sawtooth', hz(semi), t, L * 8, filter(b, 'lowpass', 900, .8, env(b, t, L * 8, v, b.out, .12)));
  if (part) { const n = PHRASES[part].find(n => n[0] === s); if (n) shehnai(b, t, n[1] * L * .96, n[2]); if (s === 0 && PHRASES[part][0][0] !== 0) b.last = 0; }
  else { b.last = 0; if (i % 2 === 0 || lively) { const f = hz(PLUCK[(s >> (lively ? 0 : 1)) % 8]); osc(b, 'triangle', f, at, .36, env(b, at, .36, .2, b.out)); osc(b, 'sawtooth', f * 2.004, at, .14, env(b, at, .14, .035, b.out)); } if (s >= 12) stick(b, at + L / 2, .6); }
}
