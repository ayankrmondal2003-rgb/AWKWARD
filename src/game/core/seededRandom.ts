export interface Rng { (): number; pick<T>(a: readonly T[]): T; range(a: number, b: number): number; shuffle<T>(a: readonly T[]): T[] }
export function makeRng(seed: number): Rng {
  let a = seed >>> 0;
  const r = (() => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }) as Rng;
  r.pick = arr => arr[Math.floor(r() * arr.length)];
  r.range = (lo, hi) => lo + (hi - lo) * r();
  r.shuffle = arr => { const o = [...arr]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
  return r;
}
export function hashSeed(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function dailySeed(d: Date) { return hashSeed(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}:daily:v1`); }
