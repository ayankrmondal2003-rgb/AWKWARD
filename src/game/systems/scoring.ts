import { BAL } from '../config/balance';
import type { Result, World } from '../core/types';
export function scoreOf(missions: number, quests: number, e: number, r: number, left: number) { const S = BAL.score; return S.mission * missions + S.quest * quests + Math.round(S.e * e + S.r * r + S.t * left); }
export const tierOf = (s: number): 'S' | 'A' | 'B' | 'C' => s >= BAL.score.S ? 'S' : s >= BAL.score.A ? 'A' : s >= BAL.score.B ? 'B' : 'C';
export const AWARDS: Record<string, string> = { 'Social Ninja': 'Ignored nobody, interrupted three times or less', 'Family Favourite': 'Left with 95+ reputation', 'Boundary Boss': 'Set boundaries with 3 different guests', 'Balanced Human': 'Left with 60+ energy and 80+ reputation', 'Early Escape': 'Out within two minutes', 'Aunty Magnet': 'Five chats with persistent relatives' };
export function finish(w: World, won: boolean, reason: Result['reason']) {
  if (w.phase !== 'playing') return; w.phase = won ? 'won' : 'lost'; w.encounter = null; w.hail = null; w.action = null;
  const p = w.player, m = w.missions.filter(m => m.state === 'completed').length, q = w.quests.filter(q => q.state === 'completed').length, left = Number.isFinite(w.remaining) ? Math.max(0, w.remaining) : 0, a: string[] = [];
  if (won) { if (!w.stats.ignored && w.stats.forced <= 3) a.push('Social Ninja'); if (p.reputation >= 95) a.push('Family Favourite'); if (w.stats.boundaries.size >= 3) a.push('Boundary Boss'); if (p.energy >= 60 && p.reputation >= 80) a.push('Balanced Human'); if (w.elapsed <= 120) a.push('Early Escape'); }
  if (w.stats.persistentTalks >= 5) a.push('Aunty Magnet');
  const score = w.mode === 'survival' ? Math.round(w.elapsed * 5) + w.stats.duties * 100 : Math.round(scoreOf(m, q, p.energy, p.reputation, left) * w.d.score);
  w.result = { won, reason, score, tier: won ? tierOf(score) : null, missions: m, quests: q, energy: p.energy, reputation: p.reputation, remaining: left, elapsed: w.elapsed, awards: a, duties: w.stats.duties }; w.events.push({ type: 'ROUND_END' });
}
