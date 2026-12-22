import { BAL } from '../config/balance';
import { ZONES, inRect, zoneAt } from '../config/venue';
import { sorry, stepChat, stepPhone } from '../systems/familyChat';
import { stepDirector } from '../ai/director';
import { onDanceFloor, separate, stepHail, stepNpc } from '../ai/fsm';
import { L } from '../ai/memory';
import { perceive } from '../ai/perception';
import { changeEnergy, choose, closePolitely, interactables, stepEncounter, useSlot } from '../systems/interactions';
import { finishQuest, photoFallback, quest, stepDuties } from '../systems/missions';
import { finish } from '../systems/scoring';
import { slide } from './collision';
import type { Input, World } from './types';
export function begin(w: World) { if (w.phase === 'ready') w.phase = 'playing'; }
let frame = 0;
/** One fixed 1/30 s step. Order: clock and battery, failure, then player actions and exit. */
export function tick(w: World, inp: Input, dt: number = BAL.step) {
  if (w.phase !== 'playing') return; const p = w.player, S = BAL.survival; frame = Math.round(w.elapsed / dt);
  p.px = p.x; p.pz = p.z; for (const n of w.npcs) { n.px = n.x; n.pz = n.z; }
  w.elapsed += dt; w.remaining -= dt;
  for (const s of BAL.time.warn) if (w.remaining <= s && !w.warned.includes(s)) { w.warned.push(s); w.events.push({ type: 'WORLD_EVENT', id: 'time', text: s === 60 ? L(w, 'One minute left.', 'Bas ek minute bacha hai!') : L(w, 'Fifteen seconds!', 'Pandrah second! Bhaago!'), tone: 'bad' }); }
  const zone = zoneAt(p); let drain = zone && ZONES[zone].busy ? BAL.energy.busyDrain : 0; if (w.mode === 'survival') drain += S.drain + w.elapsed * S.ramp; if (p.sprinting && p.moving) drain += BAL.energy.sprintDrain;
  p.energy = Math.max(0, p.energy - drain * w.d.drain * dt);
  if (p.energy <= 0) return finish(w, false, 'energy'); if (w.remaining <= 0) { w.remaining = 0; return finish(w, false, 'time'); }

  if (inp.sorry) sorry(w); stepPhone(w, !!inp.phone && !w.encounter && !w.action, dt); stepChat(w);
  if (inp.cancel) { if (w.action) w.action = null; else closePolitely(w); }
  if (w.encounter) { if (inp.choice !== undefined) choose(w, inp.choice); p.moving = p.sprinting = false; p.restFor = 0; const n = w.byId[w.encounter.npcId]; p.facing = Math.atan2(n.z - p.z, n.x - p.x); stepEncounter(w, dt); }
  else if (w.action) { p.moving = p.sprinting = false; p.restFor = 0; w.action.t += dt; if (w.action.t >= w.action.dur) { const a = w.action; w.action = null; a.done(); } }
  else {
    const len = Math.hypot(inp.mx, inp.mz), run = inp.sprint && len > .1; if (run && !p.sprinting) p.sprintId++; p.sprinting = run; p.moving = len > .1;
    if (p.moving) { const k = (run ? BAL.move.sprint : BAL.move.walk) * Math.min(1, len) / len * dt; p.facing = Math.atan2(inp.mz, inp.mx); slide(p, inp.mx * k, inp.mz * k); }
    if (inp.use !== undefined) useSlot(w, inp.use);
    w.focus = interactables(w)[0] ?? null; if (inp.interact && w.focus) { w.focus.run(); if (w.phase !== 'playing') return; }
    // Garden: stand still, breathe, recover up to the cap
    if (!p.moving && inRect(p, ZONES.garden)) { p.restFor += dt; if (p.restFor > BAL.garden.warmup && p.gardenUsed < BAL.garden.cap && p.energy < 100) { const g = Math.min((BAL.garden.perSecond + (p.earbuds ? BAL.garden.earbudsBonus : 0)) * dt, BAL.garden.cap - p.gardenUsed, 100 - p.energy); p.energy += g; p.gardenUsed += g; } } else p.restFor = 0;
    if (w.mode === 'survival') p.gardenUsed = Math.max(0, p.gardenUsed - dt * .25);
  }
  const dancing = onDanceFloor(p) && !w.encounter, dq = quest(w, 'dance'); if (dq && dancing) { dq.progress += dt; if (dq.progress >= BAL.quest.danceSeconds) { changeEnergy(w, -BAL.quest.danceEnergy); finishQuest(w, 'dance'); } }
  if (w.mode === 'survival') stepDuties(w, dt, dancing);
  const every = Math.round(BAL.ai.perceive / dt); w.npcs.forEach((n, i) => { if ((frame + i) % every === 0) perceive(w, n, BAL.ai.perceive); stepNpc(w, n, dt); });
  stepHail(w, dt); separate(w, dt); photoFallback(w); stepDirector(w); if (w.events.length > 200) w.events.splice(0, 100);
}
