import { BAL, DIFF, type Diff } from '../config/balance';
import { ANCHORS, EATING, JOOTA_SPOTS, PHONE_SPOTS, TOY_SPOTS } from '../config/venue';
import { PROFILES } from '../config/npcProfiles';
import { applyWorld, cur, type WorldId } from '../config/worlds';
import { makeSchedule } from '../ai/director';
import { findPath } from '../ai/pathfinding';
import { TASKS } from '../config/tasks';
import { makeMissions, makeQuests } from '../systems/missions';
import { buildGrid, hits } from './collision';
import { makeRng } from './seededRandom';
import type { Adaptation, Lang, Mode, Npc, World } from './types';
const grids: Partial<Record<WorldId, ReturnType<typeof buildGrid>>> = {};
/** One walkable grid per floor plan. */
export const sharedGrid = () => grids[cur.id] ??= buildGrid();
/** Every task anchor must be reachable from spawn, or the venue is broken. */
export function unreachable(): string[] {
  const pts: [string, { x: number; z: number }][] = [...Object.entries(ANCHORS), ...[...EATING, ...TOY_SPOTS, ...PHONE_SPOTS, ...JOOTA_SPOTS, ...TASKS[cur.id].flatMap(t => typeof t === 'string' ? [] : [...(t.spots ?? []), ...(t.end?.at ? [t.end.at] : [])].map(([x, z]) => ({ x, z })))].map((p, i) => ['spot' + i, p] as [string, typeof p]), ...PROFILES.map(p => [p.id, p.home] as [string, typeof p.home])];
  return pts.filter(([, p]) => hits(p.x, p.z, .2) || !findPath(sharedGrid(), ANCHORS.spawn, p)).map(p => p[0]);
}
export function createWorld(o: { seed: number; mode: Mode; lang?: Lang; adapt?: Adaptation; diff?: Diff; name?: string; world?: WorldId }): World {
  applyWorld(o.world ?? 'wedding');
  const diff: Diff = o.mode === 'daily' ? 'medium' : o.diff ?? 'medium', d = DIFF[diff], rng = makeRng(o.seed), adapt = o.adapt ?? { curiosityBias: 0, pastAvoid: [], pastBoundary: [], easier: false };
  const npcs: Npc[] = PROFILES.map((p, i) => {
    const j = p.leash === undefined ? 1.2 : 0; let x = p.home.x + rng.range(-j, j), z = p.home.z + rng.range(-j, j); if (hits(x, z)) { x = p.home.x; z = p.home.z; }
    return { id: p.id, profile: p, x, z, px: x, pz: z, facing: p.zones[0] === 'stage' && p.id !== 'kabir' ? Math.PI / 2 : p.id === 'kabir' ? -Math.PI / 2 : rng.range(0, 6.28), moving: false, goal: { type: 'idle', x, z, since: 0, dur: 0 }, fsm: 'idle', path: [], mood: .2, suspicion: 0, relationship: p.r, curiosity: Math.max(0, Math.min(1, p.c + adapt.curiosityBias + d.curious)), visible: false, seenFor: 0, lastSeen: null, memory: [], cooldownUntil: (p.persona === 'persistent' ? 4 : 9) + rng() * 4, partnerId: null, invited: false, invitedAt: 0,
      needs: { hunger: rng() * .5, fatigue: rng() * .4, dance: rng() * .5 }, thinkAt: i * .033 + rng() * 1.5, performUntil: 0, approachStart: 0, replanAt: 0, stuckFor: 0, lastConcern: -99, respectful: false, sprintId: -1, sprintGain: 0, repAt: -99, repTotal: 0, gossipAt: -99, socialUntil: rng() * 5, supportAt: 0, bubble: null, scores: {}, knownZone: null, scene: null, lines: 0 };
  });
  const w: World = {
    seed: o.seed, world: o.world ?? 'wedding', mode: o.mode, diff, d, name: o.name ?? '', chatQueue: [], chugli: [], phoneTold: false, lang: o.lang ?? 'en', rng, phase: 'ready', elapsed: 0, remaining: BAL.time[o.mode] * d.time, npcs, byId: Object.fromEntries(npcs.map(n => [n.id, n])),
    player: { ...ANCHORS.spawn, px: ANCHORS.spawn.x, pz: ANCHORS.spawn.z, facing: -Math.PI / 2, moving: false, sprinting: false, sprintId: 0, energy: BAL.start.energy, reputation: d.startR, slots: [], restFor: 0, gardenUsed: 0, earbuds: false, phone: false, phoneFor: 0, phoneHit: 0 },
    missions: o.mode === 'survival' ? [] : makeMissions(o.lang), quests: [], duties: [], dutySeq: 0, nextDuty: 3, carrying: { gift: o.mode !== 'survival' && TASKS[cur.id].includes('M01'), plate: false, toy: false, phone: false, tea: false, photo: false, joota: false }, taken: { chai: 0, sweets: 0, golgappa: 0, earbuds: false }, hail: null, encounter: null, action: null, focus: null, helped: false, dinnerOpen: o.mode === 'survival',
    events: [], grid: sharedGrid(), globalCooldown: 4, supportUntil: 0, supportAt: 0, warned: [], director: { nextCheck: 5, lastMajor: -99, schedule: [], interest: {}, interestUntil: 0 },
    stats: { ignored: 0, forced: 0, boundaries: new Set(), persistentTalks: 0, longs: 0, briefs: 0, talks: 0, duties: 0, missed: 0 }, adapt, result: null, textProvider: null, aiReactions: null,
  };
  if (o.mode !== 'survival') w.quests = makeQuests(w); makeSchedule(w); return w;
}
