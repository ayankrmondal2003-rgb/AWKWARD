import { BAL } from '../config/balance';
import { dist, lineOfSight } from '../core/collision';
import type { Npc, Vec, World } from '../core/types';
import { zoneAt } from '../config/venue';
import { remember } from './memory';
export const rangeOf = (n: Npc) => BAL.vision[n.profile.persona];
export function canSee(n: Npc, p: Vec) {
  const d = dist(n, p); if (d > rangeOf(n)) return false;
  if (d > BAL.vision.near && ((p.x - n.x) * Math.cos(n.facing) + (p.z - n.z) * Math.sin(n.facing)) / d < Math.cos(BAL.vision.halfAngle)) return false;
  return lineOfSight(n, p);
}
export function addSuspicion(w: World, n: Npc, v: number) {
  const o = n.suspicion; n.suspicion = Math.max(0, Math.min(100, o + v)); if (v > 0) { n.lastConcern = w.elapsed; n.respectful = false; }
  if (o < 60 && n.suspicion >= 60) w.events.push({ type: 'NPC_NOTICED', npcId: n.id, reason: 'suspicion' });
}
/** Runs at 5 Hz per NPC. Guests only learn what they can see. */
export function perceive(w: World, n: Npc, dt: number) {
  const p = w.player; n.visible = canSee(n, p);
  if (n.visible) {
    n.lastSeen = { x: p.x, z: p.z, t: w.elapsed }; n.seenFor += dt;
    if (p.sprinting) {
      if (n.sprintId !== p.sprintId) { n.sprintId = p.sprintId; n.sprintGain = 0; }
      const add = Math.min(BAL.suspicion.sprintPerSec * w.d.notice * dt, BAL.suspicion.sprintCap - n.sprintGain);
      if (add > 0) { n.sprintGain += add; addSuspicion(w, n, add); if (n.sprintGain > 4 && n.sprintGain - add <= 4) { remember(n, { type: 'sprint', t: w.elapsed, source: 'self' }); w.events.push({ type: 'NPC_NOTICED', npcId: n.id, reason: 'sprint' }); } }
    }
  }
  if (w.elapsed - n.lastConcern > BAL.suspicion.decayAfter || n.respectful) n.suspicion = Math.max(0, n.suspicion - (n.respectful ? BAL.suspicion.respectDecay : BAL.suspicion.decay) * dt);
  if (dist(n, p) < 8 && lineOfSight(n, p)) n.knownZone = zoneAt(n); // what the player has seen, for the phone
}
export function attention(w: World) { let m = 0; for (const n of w.npcs) if (dist(n, w.player) <= 7) m = Math.max(m, n.suspicion); return m; }
