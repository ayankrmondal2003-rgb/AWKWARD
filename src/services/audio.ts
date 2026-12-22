import type { WorldId } from '../game/config/worlds';
import { playStep, stepLen, type Band } from './music';
/** Everything is synthesised here: no audio files, no licences. Starts only after a user gesture. */
let ac: AudioContext | null = null, music: GainNode, sfx: GainNode, crowd: GainNode, noise: AudioBuffer, timer = 0, step = 0, nextT = 0, lively = false; let vol = { music: .5, sfx: .8, mute: false };
export function setVolumes(v: typeof vol) { vol = { music: v.music, sfx: v.sfx, mute: v.mute }; if (!ac) return; const m = v.mute ? 0 : 1; music.gain.setTargetAtTime(v.music * .3 * m, ac.currentTime, .05); sfx.gain.setTargetAtTime(v.sfx * .5 * m, ac.currentTime, .05); crowd.gain.setTargetAtTime(v.music * .05 * m, ac.currentTime, .1); }
export function unlock() {
  if (ac) { if (ac.state === 'suspended') void ac.resume(); return; } try { ac = new AudioContext(); } catch { return; }
  music = ac.createGain(); sfx = ac.createGain(); crowd = ac.createGain(); for (const g of [music, sfx, crowd]) { g.gain.value = 0; g.connect(ac.destination); }
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 480; f.Q.value = .7; s.connect(f).connect(crowd); s.start(); setVolumes(vol); nextT = ac.currentTime + .1; timer = window.setInterval(sched, 60);
}
function tone(f: number, t: number, d: number, g: number, type: OscillatorType, out: AudioNode, f2 = f) { const o = ac!.createOscillator(), a = ac!.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d); a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(g, t + .008); a.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(a).connect(out); o.start(t); o.stop(t + d + .03); }
function hiss(t: number, d: number, g: number, fr: number, out: AudioNode) { const s = ac!.createBufferSource(), f = ac!.createBiquadFilter(), a = ac!.createGain(); s.buffer = noise; f.type = 'highpass'; f.frequency.value = fr; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(f).connect(a).connect(out); s.start(t, Math.random()); s.stop(t + d); }
let band: Band | null = null;
function sched() { if (!ac || ac.state !== 'running') return; if (nextT < ac.currentTime - .5) nextT = ac.currentTime + .05; band ??= { ctx: ac, out: music, noise, last: 0 };
  while (nextT < ac.currentTime + .2) { playStep(band, step++, nextT, lively, style); nextT += stepLen(lively, style); } }
let style: WorldId = 'wedding';
/** Each world has its own band. A change starts that world's tune from the top. */
export const setStyle = (w: WorldId) => { if (w === style) return; style = w; step = 0; if (band) band.last = 0; };
export const setLively = (b: boolean) => { lively = b; };
export function suspend(b: boolean) { if (ac) void (b ? ac.suspend() : ac.resume()); }
export type Sfx = 'tap' | 'notice' | 'good' | 'done' | 'bad' | 'shutter' | 'warn' | 'win' | 'lose' | 'pick' | 'sip';
export function play(s: Sfx) { if (!ac || vol.mute) return; const t = ac.currentTime, a = (f: number[], g = .22, gap = .08, ty: OscillatorType = 'triangle', d = .24) => f.forEach((x, i) => tone(x, t + i * gap, d, g, ty, sfx));
  if (s === 'tap') a([620], .12, 0, 'sine', .07); if (s === 'notice') a([523, 784], .3, .09, 'square', .13); if (s === 'good') a([587, 740], .2); if (s === 'done') a([587, 740, 880, 1175], .26); if (s === 'bad') a([240, 180], .3, .12, 'sawtooth', .22); if (s === 'warn') a([880, 880], .2, .16, 'square', .09); if (s === 'pick') a([660, 990], .18, .06); if (s === 'sip') a([420, 520, 640], .12, .05, 'sine', .1);
  if (s === 'win') a([587, 740, 880, 1175, 1480, 1760], .28, .11, 'triangle', .5); if (s === 'lose') a([440, 392, 330, 262], .26, .2, 'triangle', .5); if (s === 'shutter') { hiss(t, .06, .6, 2500, sfx); hiss(t + .11, .09, .5, 1800, sfx); } }
/** Little spoken-gibberish blips, pitched per character. */
export function babble(p: number, n: number) { if (!ac || vol.mute) return; const t = ac.currentTime; for (let i = 0; i < Math.min(11, Math.ceil(n / 8)); i++) { const f = 185 * p * (1 + (Math.random() - .4) * .4); tone(f, t + i * .075, .07, .13, 'triangle', sfx, f * (.85 + Math.random() * .35)); } }
void timer;
