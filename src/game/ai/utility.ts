import { BAL } from '../config/balance';
import { dist } from '../core/collision';
import type { GoalType, Npc, World } from '../core/types';
/** Scripted greeting: a curious guest who has watched you for a moment wants to say hello. */
export function wantsGreeting(w: World, n: Npc) {
  const talked = n.memory.some(m => m.source === 'self' && m.type !== 'sprint'), persistent = n.profile.persona === 'persistent';
  return n.curiosity >= 0.45 && n.id !== 'kabir' && n.seenFor > BAL.ai.greetAfter / n.curiosity && (!talked || (persistent && w.elapsed - n.repAt > BAL.ai.rearm));
}
export function canForce(w: World, n: Npc) {
  if (w.hail || w.elapsed < w.globalCooldown || w.elapsed < w.supportUntil || w.elapsed < n.cooldownUntil) return false;
  return !w.npcs.some(o => o !== n && (o.fsm === 'approach' || o.fsm === 'hail'));
}
/** PRD section 10 scores. Highest wins; noise only breaks ties. */
export function scoreGoals(w: World, n: Npc): Record<string, number> {
  const pr = n.profile, tied = pr.leash !== undefined, out: Record<string, number> = {}, noise = () => w.rng() * BAL.ai.noise;
  const ev = (g: GoalType) => w.elapsed < w.director.interestUntil ? w.director.interest[g] ?? 0 : 0;
  if (n.invited) out.mission = 2;
  // Persistent guests with an unasked question go looking where they last saw you (deviation, see README).
  const seeking = pr.persona === 'persistent' && w.elapsed > n.cooldownUntil && (!n.lastSeen || w.elapsed - n.lastSeen.t < 60) && w.elapsed - n.repAt > BAL.ai.rearm;
  out.roam = 0.20 + 0.15 * w.rng() + (seeking ? BAL.ai.seekBonus * n.curiosity : 0);
  if (w.elapsed > n.socialUntil) {
    const partner = w.npcs.some(o => o !== n && !o.partnerId && o.fsm !== 'approach' && o.fsm !== 'hail' && !o.invited && dist(o, n) < 5);
    out.socialize = 0.18 + 0.45 * pr.s + (partner ? 0.18 : -0.4) + noise();
  }
  if (!tied) {
    out.eat = 0.15 + 0.65 * n.needs.hunger + 0.15 * ev('eat') + (ev('eat') ? .3 * w.rng() : 0) + noise();
    out.dance = 0.15 + 0.65 * n.needs.dance * (pr.voice === 'elder' ? .4 : 1) + 0.15 * ev('dance') + (ev('dance') ? .3 * w.rng() : 0) + noise();
  }
  out.rest = 0.15 + 0.65 * n.needs.fatigue + noise();
  if (n.visible && canForce(w, n)) {
    const greet = wantsGreeting(w, n);
    if (n.suspicion >= 30 || greet) out.approach = 0.10 + 0.40 * n.curiosity + 0.35 * n.suspicion / 100 + 0.15 + (greet ? BAL.ai.scriptedGreetBonus : 0) - (w.adapt.easier ? .1 : 0) + noise();
  }
  if (n.visible && pr.persona === 'supportive' && !tied && w.player.energy <= 35 && w.elapsed > n.supportAt && !w.encounter) out.support = 0.25 + 0.5 * (1 - w.player.energy / 100) + 0.2 * n.relationship / 100 + noise();
  n.scores = out; return out;
}
export const best = (s: Record<string, number>) => Object.entries(s).reduce((a, b) => b[1] > a[1] ? b : a)[0] as GoalType;
