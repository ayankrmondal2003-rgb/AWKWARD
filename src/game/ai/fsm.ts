import { BAL } from '../config/balance';
import { ANCHORS, DANCE, EATING, ZONES, inRect, type Rect } from '../config/venue';
import { clamp, dist, hits, lineOfSight, slide } from '../core/collision';
import type { Goal, GoalType, Npc, Vec, World } from '../core/types';
import { findPath } from './pathfinding';
import { best, scoreGoals } from './utility';
import { addSuspicion } from './perception';
import { L, gossip, hailLine, remember, say } from './memory';
import { chugli } from '../systems/familyChat';
import { changeReputation } from '../systems/interactions';

const pointIn = (w: World, r: Rect): Vec => { for (let i = 0; i < 20; i++) { const p = { x: w.rng.range(r.x0 + .4, r.x1 - .4), z: w.rng.range(r.z0 + .4, r.z1 - .4) }; if (!hits(p.x, p.z, .4)) return p; } return { x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 }; };
export const gatherPoint = (id: string): Vec => id === 'dad' ? ANCHORS.gatherDad : id === 'riya' ? ANCHORS.gatherRiya : ANCHORS.gatherNeel;
export const gathered = (n: Npc) => n.invited && dist(n, gatherPoint(n.id)) < BAL.mission.gatherRadius;

function face(n: Npc, a: number, dt: number, rate = 8) { let d = a - n.facing; d = Math.atan2(Math.sin(d), Math.cos(d)); n.facing += clamp(d, -rate * dt, rate * dt); }
export function setGoal(w: World, n: Npc, type: GoalType, at: Vec, dur: number, npcId?: string) {
  n.goal = { type, x: at.x, z: at.z, npcId, since: w.elapsed, dur } satisfies Goal; plan(w, n, at);
  n.fsm = type === 'approach' || type === 'support' ? 'approach' : 'travel'; n.stuckFor = 0;
}
function plan(w: World, n: Npc, to: Vec) { if (w.elapsed < n.replanAt && n.path.length) return; n.replanAt = w.elapsed + BAL.ai.replan; n.path = findPath(w.grid, n, to) ?? []; }
function release(w: World, n: Npc) { if (n.partnerId) { const o = w.byId[n.partnerId]; if (o?.partnerId === n.id) { o.partnerId = null; o.socialUntil = w.elapsed + 6; if (o.fsm === 'perform') o.performUntil = w.elapsed; } n.partnerId = null; } }
export function idle(w: World, n: Npc, wait = 1) { release(w, n); n.fsm = 'idle'; n.path = []; n.thinkAt = w.elapsed + wait; n.goal = { type: 'idle', x: n.x, z: n.z, since: w.elapsed, dur: 0 }; }

function decide(w: World, n: Npc) {
  const pr = n.profile, pick = best(scoreGoals(w, n)), near = (): Vec => { const l = pr.leash!; for (let i = 0; i < 12; i++) { const p = { x: pr.home.x + w.rng.range(-l, l), z: pr.home.z + w.rng.range(-l, l) }; if (!hits(p.x, p.z, .32)) return p; } return pr.home; };
  if (pick === n.goal.type && n.fsm !== 'idle') return;
  release(w, n);
  switch (pick) {
    case 'mission': return setGoal(w, n, 'mission', gatherPoint(n.id), 9999);
    case 'approach': n.approachStart = w.elapsed; return setGoal(w, n, 'approach', n.lastSeen ?? n, 0);
    case 'support': n.approachStart = w.elapsed; return setGoal(w, n, 'support', n.lastSeen ?? n, 0);
    case 'socialize': {
      const c = w.npcs.filter(o => o !== n && !o.partnerId && !o.invited && (o.fsm === 'idle' || o.fsm === 'perform' || o.fsm === 'travel') && o.goal.type !== 'mission' && w.elapsed > o.socialUntil).sort((a, b) => dist(a, n) - dist(b, n)).slice(0, 3);
      if (!c.length) break; const o = pr.leash !== undefined && dist(c[0], n) > pr.leash + 1.5 ? null : w.rng.pick(c); if (!o) { n.socialUntil = w.elapsed + 5; break; }
      n.partnerId = o.id; o.partnerId = n.id; if (o.fsm !== 'perform') { o.fsm = 'perform'; o.path = []; } o.performUntil = w.elapsed + 9; o.goal = { type: 'socialize', x: o.x, z: o.z, npcId: n.id, since: w.elapsed, dur: 9 };
      const a = Math.atan2(n.z - o.z, n.x - o.x); return setGoal(w, n, 'socialize', { x: o.x + Math.cos(a) * .95, z: o.z + Math.sin(a) * .95 }, w.rng.range(3, 7), o.id);
    }
    case 'eat': { const e = w.rng.pick(EATING); n.needs.hunger = 0; return setGoal(w, n, 'eat', { x: e.x + w.rng.range(-.7, .7), z: e.z + w.rng.range(-.4, 1) }, w.rng.range(4, 10)); }
    case 'dance': n.needs.dance = 0; return setGoal(w, n, 'dance', pointIn(w, DANCE), w.rng.range(5, 10));
    case 'rest': n.needs.fatigue = 0; return setGoal(w, n, 'rest', pr.leash !== undefined ? pr.home : pointIn(w, w.rng() < .5 ? ZONES.garden : ZONES.lounge), w.rng.range(3, 10));
  }
  // Persistent guests drift back to where they last actually saw you.
  if (pr.persona === 'persistent' && n.lastSeen && w.elapsed - n.lastSeen.t < 60 && w.rng() < BAL.ai.followLastSeen) { const l = n.lastSeen, p = { x: l.x + w.rng.range(-2, 2), z: l.z + w.rng.range(-2, 2) }; if (!hits(p.x, p.z, .3)) return setGoal(w, n, 'roam', p, w.rng.range(2, 4)); }
  setGoal(w, n, 'roam', pr.leash !== undefined ? near() : pointIn(w, ZONES[w.rng.pick(pr.zones)]), w.rng.range(2, 6));
}
function walk(w: World, n: Npc, speed: number, dt: number) {
  n.moving = false; const p = n.path[0]; if (!p) return true;
  const d = dist(n, p), s = speed * dt, bx = n.x, bz = n.z;
  if (d <= Math.max(.12, s)) { n.path.shift(); if (!n.path.length) return true; }
  const q = n.path[0], a = Math.atan2(q.z - n.z, q.x - n.x); slide(n, Math.cos(a) * s, Math.sin(a) * s); face(n, a, dt, 9); n.moving = true;
  if (Math.hypot(n.x - bx, n.z - bz) < s * .25) { n.stuckFor += dt; if (n.stuckFor > BAL.ai.stuck) { n.stuckFor = 0; n.replanAt = 0; const e = n.goal; n.path = findPath(w.grid, n, e) ?? []; if (!n.path.length) return true; } } else n.stuckFor = 0;
  return false;
}
/** Called every fixed step. Goals come from decide(); this moves the body. */
export function stepNpc(w: World, n: Npc, dt: number) {
  const pl = w.player, pr = n.profile;
  if (n.bubble && w.elapsed > n.bubble.until) n.bubble = null;
  n.needs.hunger = Math.min(1, n.needs.hunger + dt * .008); n.needs.fatigue = Math.min(1, n.needs.fatigue + dt * .006); n.needs.dance = Math.min(1, n.needs.dance + dt * .009 * pr.s);
  if (n.fsm === 'encounter') { n.moving = false; face(n, Math.atan2(pl.z - n.z, pl.x - n.x), dt); return; }
  if (n.fsm === 'hail') { const d = dist(n, pl); face(n, Math.atan2(pl.z - n.z, pl.x - n.x), dt); n.moving = false; if (d > 1.7 && n.visible) { plan(w, n, pl); walk(w, n, 2.2, dt); } return; }
  if (n.fsm === 'approach') {
    const support = n.goal.type === 'support', since = w.elapsed - n.approachStart;
    if (n.visible) { n.goal.x = pl.x; n.goal.z = pl.z; if (!n.path.length || dist(n.path[n.path.length - 1], pl) > 1) plan(w, n, pl); }
    const unseen = w.elapsed - (n.lastSeen?.t ?? 0);
    if (n.invited || unseen > BAL.ai.approachUnseen || since > BAL.ai.approachMax) { n.cooldownUntil = Math.max(n.cooldownUntil, w.elapsed + 8); return idle(w, n); }
    if (w.encounter || w.action) { // busy player: wait politely a few steps away
      n.approachStart += dt; if (dist(n, pl) > 2.6) walk(w, n, pr.speed, dt); else { n.moving = false; face(n, Math.atan2(pl.z - n.z, pl.x - n.x), dt); } return;
    }
    if (dist(n, pl) <= BAL.move.interact && lineOfSight(n, pl) && (support || w.elapsed >= w.globalCooldown)) {
      if (support) {
        n.supportAt = w.elapsed + 40; say(w, n, w.lang === 'hinglish' ? 'Tum garden mein jao, yahan hum sambhaal lenge.' : 'Go sit in the garden. I\'ll cover for you.', 4);
        for (const o of w.npcs) if (o.profile.persona === 'persistent') o.cooldownUntil = Math.max(o.cooldownUntil, w.elapsed + 12);
        w.events.push({ type: 'WORLD_EVENT', id: 'support', text: L(w, `${pr.name} is covering for you. Find somewhere quiet.`, `${pr.name} sambhaal lenge. Tum koi shaant jagah dhoondho.`), from: n.id, tone: 'good' }); return idle(w, n, 3);
      }
      n.fsm = 'hail'; n.path = []; w.hail = { npcId: n.id, t: 0 }; w.stats.forced++; say(w, n, hailLine(w), w.d.hail, 'alert'); return;
    }
    walk(w, n, BAL.ai.approachSpeed * w.d.speed, dt); return;
  }
  if (w.elapsed >= n.thinkAt) {
    n.thinkAt = w.elapsed + BAL.ai.think;
    if (n.invited) { if (n.goal.type !== 'mission') setGoal(w, n, 'mission', gatherPoint(n.id), 9999); }
    else if (n.fsm === 'idle') decide(w, n);
    else if (w.elapsed - n.goal.since > BAL.ai.hold) { const s = scoreGoals(w, n), b = best(s); if (b === 'approach' || b === 'support') { release(w, n); decide2(w, n, b); } }
  }
  if (n.fsm === 'travel') {
    if (n.goal.type === 'socialize' && (!n.partnerId || w.byId[n.partnerId].partnerId !== n.id)) return idle(w, n, .5);
    if (walk(w, n, n.invited ? Math.max(1.9, pr.speed) : pr.speed, dt)) {
      n.moving = false;
      if (n.goal.type === 'mission' && dist(n, n.goal) > 1) { if (w.elapsed > n.replanAt) plan(w, n, n.goal); return; }
      n.fsm = 'perform'; n.performUntil = w.elapsed + n.goal.dur;
      if (n.goal.type === 'socialize') { const o = w.byId[n.partnerId!]; o.performUntil = n.performUntil; gossip(w, n, o); }
    }
    if (w.elapsed - n.goal.since > 30 && !n.invited) idle(w, n);
    return;
  }
  if (n.fsm === 'perform') {
    n.moving = false; const o = n.partnerId ? w.byId[n.partnerId] : null;
    if (o) face(n, Math.atan2(o.z - n.z, o.x - n.x), dt, 5); else if (n.goal.type === 'mission' || n.profile.zones[0] === 'stage') face(n, n.id === 'kabir' ? -Math.PI / 2 : Math.PI / 2, dt, 4);
    else face(n, n.facing + Math.sin(w.elapsed * .6 + n.x * 5) * .5, dt, 1.2);
    if (w.elapsed >= n.performUntil && !n.invited) { if (n.goal.type === 'socialize') n.socialUntil = w.elapsed + w.rng.range(5, 12); idle(w, n, .2); }
    return;
  }
  n.moving = false; face(n, n.facing + Math.sin(w.elapsed * .5 + n.z * 5) * .5, dt, 1);
}
function decide2(w: World, n: Npc, g: 'approach' | 'support') { n.approachStart = w.elapsed; setGoal(w, n, g, n.lastSeen ?? w.player, 0); }
/** The explicit-greeting window: respond, politely wave it off, or be seen ignoring it. */
export function stepHail(w: World, dt: number) {
  const h = w.hail; if (!h) return; const n = w.byId[h.npcId]; h.t += dt;
  if (h.t < w.d.hail) return;
  w.hail = null; w.stats.ignored++; addSuspicion(w, n, BAL.ignore.s * w.d.notice); changeReputation(w, w.d.ignoreR); chugli(w, n); n.relationship = clamp(n.relationship + w.d.ignoreR, 0, 100); n.mood = clamp(n.mood - .3, -1, 1);
  remember(n, { type: 'ignored', t: w.elapsed, source: 'self' }); n.cooldownUntil = w.elapsed + BAL.social.cooldown; w.globalCooldown = w.elapsed + BAL.social.globalBuffer; n.repAt = w.elapsed;
  say(w, n, w.lang === 'hinglish' ? 'Haww! Dekh ke bhi andekha kar diya?' : 'Did they not hear me?', 3, 'alert'); w.events.push({ type: 'WORLD_EVENT', id: 'ignored', text: L(w, `${n.profile.name} saw you ignore them.`, `${n.profile.name} ne dekh liya ki tumne ignore kiya.`), from: n.id, tone: 'bad' }); idle(w, n, 2);
}
/** Soft separation so nobody forms a wall. The player is never pushed. */
export function separate(w: World, dt: number) {
  for (let i = 0; i < w.npcs.length; i++) {
    const a = w.npcs[i];
    for (let j = i + 1; j < w.npcs.length; j++) { const b = w.npcs[j], d = dist(a, b); if (d < .55 && d > 1e-4) { const k = (.55 - d) * 4 * dt / d, x = (a.x - b.x) * k, z = (a.z - b.z) * k; slide(a, x, z); slide(b, -x, -z); } }
    const d = dist(a, w.player); if (d < .6 && d > 1e-4) { const k = (.6 - d) * 8 * dt / d; slide(a, (a.x - w.player.x) * k, (a.z - w.player.z) * k); }
  }
}
export const onDanceFloor = (p: Vec) => inRect(p, DANCE);
