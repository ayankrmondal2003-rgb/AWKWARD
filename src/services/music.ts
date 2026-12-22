import type { WorldId } from '../game/config/worlds';
/** Shaadi band, synthesised: shehnai lead, two-headed dhol, tanpura drone, plucked fills. Original tune, no samples. */
export interface Band { ctx: BaseAudioContext; out: AudioNode; noise: AudioBuffer; last: number }
let SA = 293.66; const hz = (semi: number) => SA * 2 ** (semi / 12);
export const stepLen = (lively: boolean, world: WorldId = 'wedding') => { const l = world === 'wedding' ? [.225, .172] : STYLES[world].len; return l[lively ? 1 : 0]; };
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
export function playStep(b: Band, step: number, t: number, lively: boolean, world: WorldId = 'wedding') {
  if (world !== 'wedding') return playStyle(b, step, t, lively, STYLES[world]); SA = 293.66;
  const L = stepLen(lively), k = lively ? 'lively' : 'calm', i = step % 8, at = t + (i % 2 ? L * .14 : 0), part = SONG[(step >> 4) % SONG.length], s = step % 16;
  if (BASS[k][i]) bass(b, at, BASS[k][i]); if (STICK[k][i]) stick(b, at, STICK[k][i] * (lively ? 1 : .75));
  if (i === 0) for (const [semi, v] of [[-12, .06], [-5, .035]]) osc(b, 'sawtooth', hz(semi), t, L * 8, filter(b, 'lowpass', 900, .8, env(b, t, L * 8, v, b.out, .12)));
  if (part) { const n = PHRASES[part].find(n => n[0] === s); if (n) shehnai(b, t, n[1] * L * .96, n[2]); if (s === 0 && PHRASES[part][0][0] !== 0) b.last = 0; }
  else { b.last = 0; if (i % 2 === 0 || lively) { const f = hz(PLUCK[(s >> (lively ? 0 : 1)) % 8]); osc(b, 'triangle', f, at, .36, env(b, at, .36, .2, b.out)); osc(b, 'sawtooth', f * 2.004, at, .14, env(b, at, .14, .035, b.out)); } if (s >= 12) stick(b, at + L / 2, .6); }
}

// ---------- the other five functions: same scheduler, different band, key, speed and original tune ----------
type Voice = (b: Band, t: number, d: number, semi: number) => void;
interface Style { sa: number; len: [calm: number, lively: number]; swing: number; lead: Voice; fill: Voice; phrases: Record<string, Note[]>; song: string[]; /** One chord per bar, as semitones. */ chords: number[][]; chord: (b: Band, t: number, L: number, i: number, notes: number[], lively: boolean) => void; drums: (b: Band, t: number, i: number, bar: number, lively: boolean) => void }
const tick = (b: Band, t: number, v: number, f = 7000, d = .04) => { const s = b.ctx.createBufferSource(); s.buffer = b.noise; s.connect(filter(b, 'highpass', f, .7, env(b, t, d, v, b.out, .002))); s.start(t, (t * 5.1) % 1.5); s.stop(t + d + .02); };
const clap = (b: Band, t: number, v: number) => { for (const o of [0, .012, .026]) { const s = b.ctx.createBufferSource(); s.buffer = b.noise; s.connect(filter(b, 'bandpass', 1500, 1.1, env(b, t + o, .11, v, b.out, .002))); s.start(t + o, (t * 3.7 + o) % 1.5); s.stop(t + o + .13); } };
const kick = (b: Band, t: number, v: number) => { osc(b, 'sine', 150, t, .22, env(b, t, .22, .55 * v, b.out, .003)).frequency.exponentialRampToValueAtTime(48, t + .1); };
/** Tabla: a sliding bass stroke and a ringing treble one. */
const ge = (b: Band, t: number, v: number) => { osc(b, 'sine', 92, t, .32, env(b, t, .32, .42 * v, b.out, .004)).frequency.exponentialRampToValueAtTime(128, t + .16); };
const na = (b: Band, t: number, v: number) => { osc(b, 'sine', SA * 1.5, t, .16, env(b, t, .16, .16 * v, b.out, .002)); tick(b, t, .07 * v, 3200, .02); };
const bell = (b: Band, t: number, semi: number, v: number, d = 1.6) => { const f = hz(semi); for (const [m, g] of [[1, 1], [2.01, .45], [2.98, .3], [4.2, .16]]) osc(b, 'sine', f * m, t, d / m, env(b, t, d / Math.sqrt(m), v * g, b.out, .003)); };
const santoor: Voice = (b, t, d, semi) => { const f = hz(semi); for (let i = 0; i < Math.max(1, Math.round(d / .17)); i++) { const at = t + i * .17, v = .2 * .72 ** i; osc(b, 'triangle', f, at, .6, env(b, at, .6, v, b.out, .002)); osc(b, 'sine', f * 2.003, at, .4, env(b, at, .4, v * .5, b.out, .002)); osc(b, 'sine', f * 4.01, at, .12, env(b, at, .12, v * .3, b.out, .001)); } };
const synth: Voice = (b, t, d, semi) => { const f = hz(semi), e = env(b, t, Math.max(.14, d * .92), .13, b.out, .008), lp = filter(b, 'lowpass', 3200, .8, e); osc(b, 'square', f, t, d, lp); osc(b, 'square', f * 1.006, t, d, lp); osc(b, 'triangle', f * 2, t, d * .5, env(b, t, d * .5, .05, b.out)); };
const flute: Voice = (b, t, d, semi) => {
  const f = hz(semi), end = t + d, g = b.ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.2, t + .07); g.gain.setValueAtTime(.18, Math.max(t + .08, end - .08)); g.gain.linearRampToValueAtTime(.0001, end + .04); g.connect(b.out);
  const vib = b.ctx.createOscillator(), dep = b.ctx.createGain(); vib.frequency.value = 5; dep.gain.setValueAtTime(0, t); dep.gain.linearRampToValueAtTime(f * .012, t + Math.min(.5, d)); vib.connect(dep); vib.start(t); vib.stop(end + .06);
  const o = osc(b, 'sine', b.last || f * .94, t, d + .05, g); o.frequency.exponentialRampToValueAtTime(f, t + .08); dep.connect(o.frequency); const h = b.ctx.createGain(); h.gain.value = .22; h.connect(g); const o2 = osc(b, 'triangle', f * 2, t, d + .05, h); dep.connect(o2.frequency); b.last = f;
  const s = b.ctx.createBufferSource(); s.buffer = b.noise; s.connect(filter(b, 'bandpass', Math.min(5000, f * 3), 2, env(b, t, Math.min(.22, d), .05, b.out, .02))); s.start(t, (t * 2.3) % 1.2); s.stop(t + .25);
};
const strings: Voice = (b, t, d, semi) => { const f = hz(semi), g = env(b, t, d * 1.15, .15, b.out, Math.min(.12, d * .3)), lp = filter(b, 'lowpass', 2100, .7, g); for (const x of [-7, 0, 7]) osc(b, 'sawtooth', f, t, d * 1.15, lp).detune.value = x; };
const guitar: Voice = (b, t, d, semi) => { const f = hz(semi), n = Math.max(.5, d * 1.4), lp = filter(b, 'lowpass', 3400, .9, env(b, t, n, .2, b.out, .003)); lp.frequency.setValueAtTime(3400, t); lp.frequency.exponentialRampToValueAtTime(500, t + n * .7); osc(b, 'sawtooth', f, t, n, lp); osc(b, 'triangle', f, t, n, lp); };
const whistle: Voice = (b, t, d, semi) => { const f = hz(semi + 12), o = osc(b, 'sine', b.last || f, t, d, env(b, t, d, .13, b.out, .03)); o.frequency.exponentialRampToValueAtTime(f, t + .05); b.last = f; guitar(b, t, d, semi); };
const soft = (b: Band, t: number, d: number, notes: number[], v: number) => { for (const n of notes) { const g = env(b, t, d, v, b.out, .25), lp = filter(b, 'lowpass', 1100, .6, g); osc(b, 'sawtooth', hz(n - 12), t, d, lp); osc(b, 'triangle', hz(n - 12) * 1.004, t, d, lp); } };
export const STYLES: Record<Exclude<WorldId, 'wedding'>, Style> = {
  // santoor over tabla, small bells, bright major with a flat seventh
  diwali: { sa: 277.18, len: [.2, .158], swing: .06, lead: santoor, fill: santoor,
    phrases: { a: [[0, 2, 0], [2, 1, 4], [3, 1, 5], [4, 4, 7], [8, 2, 9], [10, 2, 10], [12, 4, 7]], b: [[0, 1, 12], [1, 1, 10], [2, 2, 9], [4, 2, 7], [6, 2, 5], [8, 2, 4], [10, 2, 5], [12, 4, 4]], c: [[0, 2, 7], [2, 2, 9], [4, 2, 12], [6, 2, 14], [8, 4, 16], [12, 2, 14], [14, 2, 12]], d: [[0, 2, 9], [2, 1, 7], [3, 1, 5], [4, 2, 4], [6, 2, 2], [8, 6, 0]] }, song: ['a', 'b', 'a', 'd', '', 'c', 'b', 'd'], chords: [[0, 7]],
    chord: (b, t, L, i, n) => { if (i === 0) soft(b, t, L * 8, n, .03); }, drums: (b, t, i, bar, l) => { if ([0, 3, 6].includes(i)) ge(b, t, i ? .7 : 1); if ([1, 2, 4, 5, 7].includes(i)) na(b, t, i === 4 ? 1 : .6); if (l) tick(b, t, .06); if (i === 0 && bar % 4 === 0) bell(b, t, 24, .07); } },
  // party pop: four on the floor, claps, bouncing synth
  birthday: { sa: 261.63, len: [.205, .176], swing: 0, lead: synth, fill: synth,
    phrases: { a: [[0, 1, 7], [1, 1, 7], [2, 2, 12], [4, 1, 11], [5, 1, 9], [6, 2, 7], [8, 1, 4], [9, 1, 5], [10, 2, 7], [12, 3, 9]], b: [[0, 2, 9], [2, 1, 9], [3, 1, 11], [4, 2, 12], [6, 2, 9], [8, 2, 7], [10, 1, 5], [11, 1, 4], [12, 3, 2]], c: [[0, 1, 0], [1, 1, 4], [2, 1, 7], [3, 1, 12], [4, 2, 16], [6, 2, 14], [8, 2, 12], [10, 2, 14], [12, 3, 12]] }, song: ['a', 'b', 'a', 'c', '', 'b', 'c', ''], chords: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]],
    chord: (b, t, L, i, n) => { if (i % 4 === 2) for (const x of n) osc(b, 'square', hz(x), t, L * .8, filter(b, 'lowpass', 1800, .7, env(b, t, L * .8, .035, b.out))); if (i % 2 === 0) osc(b, 'triangle', hz(n[0] - 24 + (i === 6 ? 7 : 0)), t, L * 1.5, env(b, t, L * 1.5, .3, b.out)); }, drums: (b, t, i, _bar, l) => { if (i % 2 === 0 && (l || i % 4 === 0)) kick(b, t, .8); if (i % 4 === 2) clap(b, t, .13); tick(b, t, i % 2 ? .07 : .035); } },
  // picnic: strummed guitar, whistled tune, shaker
  reunion: { sa: 196, len: [.21, .18], swing: .18, lead: whistle, fill: guitar,
    phrases: { a: [[0, 2, 12], [2, 1, 14], [3, 1, 16], [4, 3, 19], [7, 1, 16], [8, 2, 14], [10, 2, 12], [12, 4, 9]], b: [[0, 2, 9], [2, 2, 12], [4, 2, 14], [6, 2, 12], [8, 1, 16], [9, 1, 14], [10, 6, 12]], c: [[0, 3, 19], [3, 1, 21], [4, 2, 19], [6, 2, 16], [8, 2, 17], [10, 2, 16], [12, 4, 14]] }, song: ['a', 'b', '', 'c', 'b', '', 'a', 'b'], chords: [[0, 7, 12, 16], [5, 12, 17, 21], [7, 14, 19, 23], [0, 7, 12, 16]],
    chord: (b, t, L, i, n) => { if ([0, 3, 4, 6].includes(i)) n.forEach((x, k) => { const at = t + (i % 4 ? n.length - k : k) * .011; osc(b, 'sawtooth', hz(x), at, .5, filter(b, 'lowpass', 1900, .8, env(b, at, L * 3, i ? .035 : .055, b.out, .003))); }); if (i === 0 || i === 4) osc(b, 'triangle', hz(n[0] - 12 + (i ? 7 : 0)), t, L * 3, env(b, t, L * 3, .26, b.out)); }, drums: (b, t, i, _bar, l) => { tick(b, t, i % 2 ? .035 : .06, 5200, .05); if (i === 0 || (l && i === 4)) kick(b, t, .5); if (i === 2 || i === 6) clap(b, t, l ? .1 : .045); } },
  // slow romance: strings, soft pads, santoor sparkles
  engagement: { sa: 233.08, len: [.25, .19], swing: .04, lead: strings, fill: santoor,
    phrases: { a: [[0, 4, 7], [4, 2, 9], [6, 2, 11], [8, 6, 12]], b: [[0, 3, 14], [3, 1, 12], [4, 4, 11], [8, 2, 9], [10, 2, 7], [12, 4, 9]], c: [[0, 4, 16], [4, 2, 14], [6, 2, 12], [8, 4, 14], [12, 4, 11]], d: [[0, 2, 9], [2, 2, 11], [4, 4, 12], [8, 2, 7], [10, 2, 4], [12, 4, 5]] }, song: ['a', 'b', 'd', '', 'c', 'b', 'a', ''], chords: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]],
    chord: (b, t, L, i, n, l) => { if (i === 0) soft(b, t, L * 8.4, n, .035); if (!l && i % 2) { const x = n[(i >> 1) % 3] + 12; osc(b, 'sine', hz(x), t, .7, env(b, t, .7, .07, b.out, .003)); } if (i === 0 || i === 5) osc(b, 'sine', hz(n[0] - 24), t, L * 3, env(b, t, L * 3, .32, b.out, .01)); }, drums: (b, t, i, _bar, l) => { if (l ? [0, 3, 6].includes(i) : i === 0 || i === 6) ge(b, t, l ? .95 : .5); if (i === 4 || (l && [2, 5, 7].includes(i))) na(b, t, l ? 1 : .6); if (l) clap(b, t, i === 4 ? .11 : 0.0002); } },
  // morning puja: bansuri, temple bell, gentle tabla
  housewarming: { sa: 261.63, len: [.255, .195], swing: .05, lead: flute, fill: santoor,
    phrases: { a: [[0, 4, 4], [4, 2, 7], [6, 2, 9], [8, 6, 12]], b: [[0, 2, 14], [2, 2, 12], [4, 4, 9], [8, 2, 7], [10, 2, 9], [12, 4, 7]], c: [[0, 3, 4], [3, 1, 2], [4, 4, 0], [8, 2, 2], [10, 2, 4], [12, 4, 7]], d: [[0, 4, 16], [4, 2, 14], [6, 2, 12], [8, 2, 9], [10, 2, 7], [12, 4, 4]] }, song: ['a', 'b', '', 'c', 'd', 'b', '', 'c'], chords: [[0, 7]],
    chord: (b, t, L, i, n) => { if (i === 0) soft(b, t, L * 8.2, n, .04); }, drums: (b, t, i, bar, l) => { if (i === 0 || i === 3 || (l && i === 6)) ge(b, t, .6); if (i === 2 || i === 5 || i === 7) na(b, t, l ? .9 : .5); if (i === 0 && bar % 4 === 0) bell(b, t, 12, .1, 2.6); if (l) tick(b, t, .04); } },
};
function playStyle(b: Band, step: number, t: number, lively: boolean, S: Style) {
  SA = S.sa; const L = S.len[lively ? 1 : 0], i = step % 8, s = step % 16, bar = step >> 3, at = t + (i % 2 ? L * S.swing : 0), part = S.song[(step >> 4) % S.song.length], ch = S.chords[bar % S.chords.length];
  S.drums(b, at, i, bar, lively); S.chord(b, at, L, i, ch, lively);
  if (part) { const n = S.phrases[part].find(n => n[0] === s); if (n) S.lead(b, at, n[1] * L * .96, n[2]); } else { b.last = 0; if (i % 2 === 0) S.fill(b, at, L, (S.chords.length > 1 ? ch : [0, 4, 7, 9])[(s >> 1) % (S.chords.length > 1 ? ch.length : 4)] + (s >= 8 ? 12 : 0)); }
}
