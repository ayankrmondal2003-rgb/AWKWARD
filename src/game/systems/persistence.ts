import type { Diff } from '../config/balance';
import type { Look } from '../config/npcProfiles';
import { cleanLook, cleanName } from '../config/wardrobe';
import { WORLD_IDS, isWorld, type WorldId } from '../config/worlds';
import type { Adaptation, Mode, World } from '../core/types';
export interface Settings { music: number; sfx: number; mute: boolean; lang: 'en' | 'hinglish'; quality: 'high' | 'low'; reducedMotion: boolean; cones: boolean; debug: boolean; textScale: number; ai: boolean; diff: Diff; v: 2 }
export interface SaveV1 { version: 1; settings: Settings; world: WorldId; looks: Partial<Record<WorldId, Look>>; name: string; best: Record<string, number>; bestTime: number | null; mostTasks: number; daily: Record<string, number>; runs: number; wins: number; lossStreak: number; achievements: string[]; memory: Record<string, { ignored: number; boundary: number; long: number }> }
const KEY = 'awkward.save';
export const defaults = (): SaveV1 => ({ version: 1, settings: { music: .5, sfx: .8, mute: false, lang: 'hinglish', quality: 'high', reducedMotion: false, cones: true, debug: false, textScale: 1, ai: true, diff: 'medium', v: 2 }, world: 'wedding', looks: {}, name: '', best: {}, bestTime: null, mostTasks: 0, daily: {}, runs: 0, wins: 0, lossStreak: 0, achievements: [], memory: {} });
const num = (v: unknown, d: number, lo = 0, hi = 1e7) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
const obj = (v: unknown): Record<string, any> => v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, any> : {};
/** Accepts anything; returns a valid save. */
export function sanitize(raw: unknown): SaveV1 {
  const d = defaults(), r = obj(raw); if (r.version !== 1) return d; const s = obj(r.settings), D = d.settings, b = (v: unknown, x: boolean) => typeof v === 'boolean' ? v : x;
  d.settings = { music: num(s.music, D.music, 0, 1), sfx: num(s.sfx, D.sfx, 0, 1), mute: b(s.mute, false), lang: s.lang === 'en' && s.v === 2 ? 'en' : 'hinglish', quality: s.quality === 'low' ? 'low' : 'high', reducedMotion: b(s.reducedMotion, false), cones: b(s.cones, true), debug: b(s.debug, false), textScale: num(s.textScale, 1, .85, 1.4), ai: b(s.ai, true), diff: s.diff === 'easy' || s.diff === 'hard' ? s.diff : 'medium', v: 2 }; if (isWorld(r.world)) d.world = r.world; for (const i of WORLD_IDS) { const l = cleanLook(obj(r.looks)[i] ?? (i === 'wedding' ? r.look : null)); if (l) d.looks[i] = l; } d.name = cleanName(r.name).trim();
  for (const m of ['wedding', 'speedrun', 'daily', 'survival'].flatMap(m => [m, m + ':easy', m + ':hard']).flatMap(m => WORLD_IDS.map(i => i === 'wedding' ? m : `${i}/${m}`))) if (Number.isFinite(obj(r.best)[m])) d.best[m] = num(r.best[m], 0);
  d.bestTime = typeof r.bestTime === 'number' ? num(r.bestTime, 180, 0, 300) : null; d.mostTasks = num(r.mostTasks, 0, 0, 6); d.runs = num(r.runs, 0); d.wins = num(r.wins, 0); d.lossStreak = num(r.lossStreak, 0);
  for (const [k, v] of Object.entries(obj(r.daily)).slice(-30)) if (/^\d{4}-\d\d-\d\d$/.test(k)) d.daily[k] = num(v, 0);
  if (Array.isArray(r.achievements)) d.achievements = [...new Set(r.achievements.filter((x: unknown): x is string => typeof x === 'string'))].slice(0, 20);
  for (const [k, v] of Object.entries(obj(r.memory)).slice(0, 20)) { const m = obj(v); d.memory[k] = { ignored: num(m.ignored, 0, 0, 10), boundary: num(m.boundary, 0, 0, 10), long: num(m.long, 0, 0, 10) }; } return d;
}
export function load(): SaveV1 { try { return sanitize(JSON.parse(localStorage.getItem(KEY) ?? 'null')); } catch { return defaults(); } }
export function store(s: SaveV1) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode: play on without saving */ } }
export const dateKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** Bests are kept apart per world and difficulty. Medium keeps the plain key so older saves still count. */
export const bestKey = (m: Mode, d: Diff, w: WorldId = 'wedding') => m === 'daily' ? m : (w === 'wedding' ? '' : w + '/') + (d === 'medium' ? m : `${m}:${d}`);
/** Fold a finished run into the save. Returns true for a new best. */
export function record(s: SaveV1, w: World, today: string): boolean {
  const r = w.result!, key = bestKey(w.mode, w.diff, w.world); let best = false; s.runs++; if (r.won) { s.wins++; s.lossStreak = 0; } else if (w.mode !== 'survival') s.lossStreak++;
  if (w.mode === 'speedrun' && key !== 'speedrun') { if (r.won && r.elapsed < (s.best[key] ?? Infinity)) { s.best[key] = r.elapsed; best = true; } }
  else if (w.mode === 'speedrun') { if (r.won && (s.bestTime === null || r.elapsed < s.bestTime)) { s.bestTime = r.elapsed; best = true; } }
  else if ((r.won || w.mode === 'survival') && r.score > (s.best[key] ?? 0)) { s.best[key] = r.score; best = true; }
  if (w.mode === 'daily' && r.won && r.score > (s.daily[today] ?? 0)) s.daily[today] = r.score;
  if (!r.won) s.mostTasks = Math.max(s.mostTasks, r.missions); for (const a of r.awards) if (!s.achievements.includes(a)) s.achievements.push(a);
  for (const n of w.npcs) for (const m of n.memory) if (m.source === 'self' && (m.type === 'ignored' || m.type === 'boundary' || m.type === 'long')) { const e = s.memory[n.id] ??= { ignored: 0, boundary: 0, long: 0 }; e[m.type] = Math.min(10, e[m.type] + 1); } return best;
}
/** Bounded cross-run adaptation (max ±0.08 curiosity). Setting boundaries never raises difficulty. */
export function adaptation(s: SaveV1, mode: Mode): Adaptation {
  if (mode === 'daily') return { curiosityBias: 0, pastAvoid: [], pastBoundary: [], easier: false }; const v = Object.values(s.memory), ig = v.reduce((a, m) => a + m.ignored, 0), lo = v.reduce((a, m) => a + m.long, 0);
  return { curiosityBias: Math.max(-.08, Math.min(.08, (ig - lo) * .01)), pastAvoid: Object.keys(s.memory).filter(k => s.memory[k].ignored > s.memory[k].boundary), pastBoundary: Object.keys(s.memory).filter(k => s.memory[k].boundary > 0 && s.memory[k].boundary >= s.memory[k].ignored), easier: s.lossStreak >= 2 };
}
