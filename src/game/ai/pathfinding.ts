import { CELL, dist, type Grid } from '../core/collision';
import type { Vec } from '../core/types';
export function nearestOpen(g: Grid, p: Vec): number {
  const cx = Math.min(g.w - 1, Math.max(0, Math.floor(p.x / CELL))), cz = Math.min(g.h - 1, Math.max(0, Math.floor(p.z / CELL)));
  if (!g.blocked[cz * g.w + cx]) return cz * g.w + cx;
  let best = -1, bd = Infinity;
  for (let r = 1; r < 8; r++) {
    for (let j = cz - r; j <= cz + r; j++) for (let i = cx - r; i <= cx + r; i++) {
      if (i < 0 || j < 0 || i >= g.w || j >= g.h || g.blocked[j * g.w + i]) continue;
      const d = dist(p, { x: (i + .5) * CELL, z: (j + .5) * CELL }); if (d < bd) { bd = d; best = j * g.w + i; }
    }
    if (best >= 0) return best;
  } return best;
}
/** A* over 0.5 m cells, 8-connected, no corner cutting. */
export function findPath(g: Grid, from: Vec, to: Vec): Vec[] | null {
  const s = nearestOpen(g, from), e = nearestOpen(g, to); if (s < 0 || e < 0) return null;
  if (s === e) return [{ x: to.x, z: to.z }].filter(() => !g.blocked[e]);
  const n = g.w * g.h, cost = new Float32Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), closed = new Uint8Array(n);
  const ex = e % g.w, ez = (e / g.w) | 0, H = (c: number) => { const dx = Math.abs(c % g.w - ex), dz = Math.abs(((c / g.w) | 0) - ez); return Math.max(dx, dz) + .414 * Math.min(dx, dz); };
  const heap: [number, number][] = [[H(s), s]]; cost[s] = 0;
  const push = (x: [number, number]) => { heap.push(x); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const t = heap[0], l = heap.pop()!; if (heap.length) { heap[0] = l; let i = 0; for (;;) { let m = i; const a = 2 * i + 1; if (a < heap.length && heap[a][0] < heap[m][0]) m = a; if (a + 1 < heap.length && heap[a + 1][0] < heap[m][0]) m = a + 1; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return t; };
  while (heap.length) {
    const c = pop()[1]; if (closed[c]) continue; closed[c] = 1; if (c === e) break;
    const x = c % g.w, z = (c / g.w) | 0;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dz) continue; const nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= g.w || nz >= g.h) continue;
      const k = nz * g.w + nx; if (g.blocked[k] || closed[k] || (dx && dz && (g.blocked[z * g.w + nx] || g.blocked[nz * g.w + x]))) continue;
      const v = cost[c] + (dx && dz ? 1.414 : 1); if (v < cost[k]) { cost[k] = v; prev[k] = c; push([v + H(k), k]); }
    }
  }
  if (!closed[e]) return null;
  const out: Vec[] = []; for (let c = e; c !== s; c = prev[c]) out.push({ x: (c % g.w + .5) * CELL, z: (((c / g.w) | 0) + .5) * CELL });
  return out.reverse();
}
