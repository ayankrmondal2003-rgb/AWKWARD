import { dist } from '../game/core/collision';
import { zoneAt } from '../game/config/venue';
import { optionsFor } from '../game/systems/interactions';
import type { ActionId, Npc, World } from '../game/core/types';
/** Optional AI wording. Fetched ahead of time while guests wander over; if it is not ready, the authored script is used. */
interface Line { line: string; reactions: Partial<Record<ActionId, string>> }
export type AiStatus = 'off' | 'ready' | 'offline';
const cache = new Map<string, Line>(); let busy = false, nextAt = 0, count = 0, fails = 0; export let status: AiStatus = 'offline';
export async function probe() { try { const r = await fetch('api/dialogue', { signal: AbortSignal.timeout(4000) }); status = r.ok && (await r.json()).enabled === true ? 'ready' : 'offline'; } catch { status = 'offline'; } return status; }
function context(w: World, n: Npc) {
  const l = [...n.memory].pop()?.type ?? 'none', ev = w.elapsed < w.director.interestUntil ? (w.director.interest.dance ? 'dance' : 'dinner') : 'none';
  return { zone: zoneAt(n) ?? 'corridor', event: ev, mood: n.mood < -.1 ? 'low' : n.mood > .3 ? 'happy' : 'ok', relationship: n.relationship < 50 ? 'distant' : n.relationship < 70 ? 'friendly' : 'close', suspicion: n.suspicion < 30 ? 'calm' : n.suspicion < 60 ? 'curious' : 'alert', last: l, energy: w.player.energy <= 35 ? 'low' : 'ok' };
}
const key = (w: World, n: Npc) => [w.seed, n.id, w.lang, [...n.memory].pop()?.type ?? 'none', n.suspicion < 30 ? 0 : n.suspicion < 60 ? 1 : 2, n.memory.length].join('|');
export function provider(w: World, n: Npc, actions: ActionId[]): Line | null { const k = key(w, n), l = cache.get(k); if (!l) return null; cache.delete(k); const reactions: Line['reactions'] = {}; for (const a of actions) if (l.reactions[a]) reactions[a] = l.reactions[a]; return { line: l.line, reactions }; }
export function resetRun() { cache.clear(); count = 0; fails = 0; nextAt = 0; }
const good = (s: unknown, n: number): s is string => typeof s === 'string' && s.length > 1 && s.length <= n;
export function prefetch(w: World, now: number) {
  if (status !== 'ready' || busy || now < nextAt || count >= 24 || w.encounter || w.phase !== 'playing') return;
  const n = w.npcs.filter(n => !cache.has(key(w, n)) && w.elapsed > n.cooldownUntil - 6 && (n.fsm === 'approach' || n.fsm === 'hail' || dist(n, w.player) < 6)).sort((a, b) => (a.fsm === 'approach' ? -9 : 0) + dist(a, w.player) - (b.fsm === 'approach' ? -9 : 0) - dist(b, w.player))[0]; if (!n) return;
  // Ask for reactions to everything this guest could offer, without touching the seeded RNG.
  const saved = w.rng; w.rng = Object.assign(() => 0, { pick: <T,>(a: readonly T[]) => a[0], range: (a: number) => a, shuffle: <T,>(a: readonly T[]) => [...a] }) as World['rng']; const acts = [...new Set(optionsFor(w, n).map(o => o.action))]; w.rng = saved;
  const k = key(w, n); busy = true; count++; nextAt = now + 2600;
  fetch('api/dialogue', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(9000), body: JSON.stringify({ npcId: n.id, persona: n.profile.persona, language: w.lang, context: context(w, n), allowedActions: acts }) })
    .then(async r => { if (!r.ok) throw new Error(String(r.status)); const j = await r.json(); if (!good(j.line, 140)) throw new Error('shape'); const re: Line['reactions'] = {}; for (const a of acts) if (good(j.reactions?.[a], 100)) re[a] = j.reactions[a]; cache.set(k, { line: j.line, reactions: re }); fails = 0; })
    .catch(() => { fails++; nextAt = performance.now() + Math.min(60000, 4000 * 2 ** fails); if (fails >= 5) status = 'offline'; }).finally(() => { busy = false; });
}
