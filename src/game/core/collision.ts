import { BLOCKS, SIZE, type Block } from '../config/venue';
import { BAL } from '../config/balance';
import type { Vec } from './types';
export const CELL = 0.5;
export interface Grid { w: number; h: number; blocked: Uint8Array }
const R = BAL.move.radius;
export const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.z - b.z);
export const clamp = (v: number, a: number, b: number) => v < a ? a : v > b ? b : v;
export function hits(x: number, z: number, r: number = R, blocks: Block[] = BLOCKS) {
  if (x < r + 0.1 || z < r + 0.1 || x > SIZE.w - r - 0.1 || z > SIZE.d - r - 0.1) return true;
  for (const b of blocks) {
    const dx = x - clamp(x, b.x - b.w / 2, b.x + b.w / 2), dz = z - clamp(z, b.z - b.d / 2, b.z + b.d / 2);
    if (dx * dx + dz * dz < r * r) return true;
  } return false;
}
/** Axis-separated move with substeps: slides along walls and cannot tunnel. */
export function slide(p: Vec, dx: number, dz: number) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.12)); let moved = false;
  for (let i = 0; i < n; i++) {
    if (dx && !hits(p.x + dx / n, p.z)) { p.x += dx / n; moved = true; }
    if (dz && !hits(p.x, p.z + dz / n)) { p.z += dz / n; moved = true; }
  } return moved;
}
export function buildGrid(): Grid {
  const w = SIZE.w / CELL, h = SIZE.d / CELL, blocked = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (hits((i + .5) * CELL, (j + .5) * CELL, R + 0.02)) blocked[j * w + i] = 1;
  return { w, h, blocked };
}
const SIGHT = BLOCKS.filter(b => b.sight);
export function lineOfSight(a: Vec, b: Vec) {
  for (const o of SIGHT) {
    let t0 = 0, t1 = 1, ok = true;
    for (const [p, d, lo, hi] of [[a.x, b.x - a.x, o.x - o.w / 2, o.x + o.w / 2], [a.z, b.z - a.z, o.z - o.d / 2, o.z + o.d / 2]]) {
      if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) { ok = false; break; } continue; }
      let u = (lo - p) / d, v = (hi - p) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) { ok = false; break; }
    }
    if (ok) return false;
  } return true;
}
