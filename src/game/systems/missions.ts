import { BAL } from '../config/balance';
import { ANCHORS, EATING, PHONE_SPOTS, TOY_SPOTS } from '../config/venue';
import { PROFILE } from '../config/npcProfiles';
import { dist } from '../core/collision';
import type { Mission, Quest, Vec, World } from '../core/types';
import { gathered } from '../ai/fsm';
import { changeReputation } from './interactions';

export const MISSION_DEFS: { id: string; title: string; deps: string[]; flags: string[] }[] = [
  { id: 'M01', title: 'Deliver the gift', deps: [], flags: [] },
  { id: 'M02', title: 'Greet grandparents', deps: [], flags: ['nani', 'nana'] },
  { id: 'M03', title: 'Congratulate the couple', deps: [], flags: [] },
  { id: 'M04', title: 'Family photograph', deps: [], flags: ['dad', 'riya'] },
  { id: 'M05', title: 'Eat dinner', deps: [], flags: [] },
  { id: 'M06', title: 'Say goodbye', deps: ['M01', 'M02', 'M03', 'M04', 'M05'], flags: ['mom', 'dad'] },
];
export const makeMissions = (): Mission[] => MISSION_DEFS.map(d => ({ id: d.id, title: d.title, deps: d.deps, stage: 0, flags: Object.fromEntries(d.flags.map(f => [f, false])), state: d.deps.length ? 'locked' : 'available', completedAt: null }));
export const M = (w: World, id: string) => w.missions.find(m => m.id === id)!;
export const done = (w: World, id: string) => M(w, id)?.state === 'completed';
export const open = (w: World, id: string) => { const m = M(w, id); return !!m && m.state !== 'completed' && m.state !== 'locked'; };
export const allDone = (w: World) => w.missions.length > 0 && w.missions.every(m => m.state === 'completed');

export function complete(w: World, id: string, rep: number) {
  const m = M(w, id); if (!m || m.state === 'completed' || m.state === 'locked') return false;
  m.state = 'completed'; m.completedAt = w.elapsed; changeReputation(w, rep);
  w.events.push({ type: 'TASK_UPDATED', id, done: true, text: m.title });
  for (const o of w.missions) if (o.state === 'locked' && o.deps.every(d => done(w, d))) { o.state = 'available'; w.events.push({ type: 'WORLD_EVENT', id: 'unlock', text: 'That was the last one. Find Mom and Dad, say goodbye.', tone: 'good' }); }
  if (allDone(w)) w.events.push({ type: 'WORLD_EVENT', id: 'exit', text: 'You are free. Walk to the gate.', tone: 'good' });
  return true;
}
export function setFlag(w: World, id: string, flag: string) {
  const m = M(w, id); if (!m || m.state === 'completed' || m.state === 'locked' || m.flags[flag] !== false) return;
  m.flags[flag] = true; m.state = 'active'; w.events.push({ type: 'TASK_UPDATED', id, done: false, text: m.title });
  if (id !== 'M04' && Object.values(m.flags).every(Boolean)) complete(w, id, id === 'M02' ? BAL.mission.elders : BAL.mission.goodbyeR);
}
export function offerPhoto(w: World) { const m = M(w, 'M04'); if (m && m.stage === 0 && m.state === 'available') { m.stage = 1; m.state = 'active'; w.events.push({ type: 'TASK_UPDATED', id: 'M04', done: false, text: m.title }); } }
export function invite(w: World, id: string) {
  const n = w.byId[id]; if (n.invited) return; n.invited = true; n.invitedAt = w.elapsed; n.thinkAt = 0; if (n.fsm === 'idle' || n.fsm === 'perform') n.goal.type = 'idle';
  if (id === 'dad' || id === 'riya') { setFlag(w, 'M04', id); }
}
export const photoReady = (w: World) => ['dad', 'riya'].every(id => gathered(w.byId[id]));
export function takePhoto(w: World) {
  if (!photoReady(w)) return; w.carrying.photo = true; w.events.push({ type: 'PHOTO' }); complete(w, 'M04', BAL.mission.photoR);
  for (const n of w.npcs) if (n.invited) { n.invited = false; n.fsm = 'idle'; n.goal.type = 'idle'; n.cooldownUntil = w.elapsed + 10; }
}
/** Fairness: a photo guest who truly cannot arrive is placed at the stage after 40 s. */
export function photoFallback(w: World) { for (const n of w.npcs) if (n.invited && !gathered(n) && w.elapsed - n.invitedAt > BAL.mission.photoFallback) { n.invitedAt = w.elapsed; if (n.fsm === 'encounter') continue; const g = n.goal; n.x = n.px = g.x; n.z = n.pz = g.z; n.path = []; } }

export const QUESTS: Record<Quest['id'], { title: string; r: number }> = { toy: { title: 'Find Ish\'s toy', r: 6 }, chai: { title: 'Bring Nana a chai', r: 5 }, phone: { title: 'Find Arjun\'s phone', r: 5 }, dance: { title: 'Dance with the cousins', r: 4 }, photohelp: { title: 'Get Neel into the photos', r: 5 } };
export function makeQuests(w: World): Quest[] {
  return w.rng.shuffle(Object.keys(QUESTS) as Quest['id'][]).slice(0, 2).map(id => ({ id, title: QUESTS[id].title, stage: 0, progress: 0, state: 'hidden', spot: id === 'toy' ? w.rng.pick(TOY_SPOTS) : id === 'phone' ? w.rng.pick(PHONE_SPOTS) : undefined }));
}
const ASK: Record<Quest['id'], [string, string]> = { toy: ['ish', 'Ish: "I lost my elephant on the dance floor. HELP."'], chai: ['nana', 'Nana would love a chai, if you pass the cart.'], phone: ['arjun', 'Arjun: "I lost my phone. Again. Lounge? Garden?"'], dance: ['riya', 'Riya: "One song! Dance floor! Come on!"'], photohelp: ['kabir', 'Kabir: "Can you get Neel to the stage too?"'] };
export function startQuest(w: World) { const q = w.quests.find(q => q.state === 'hidden'); if (!q) return; q.state = 'active'; w.events.push({ type: 'WORLD_EVENT', id: 'quest', text: ASK[q.id][1], from: ASK[q.id][0], tone: 'info' }); }
export const quest = (w: World, id: Quest['id']) => w.quests.find(q => q.id === id && q.state === 'active');
export function finishQuest(w: World, id: Quest['id']) { const q = quest(w, id); if (!q) return; q.state = 'completed'; changeReputation(w, QUESTS[id].r); w.events.push({ type: 'TASK_UPDATED', id, done: true, text: q.title }); }

export interface Target extends Vec { label: string; npcId?: string; kind: 'main' | 'side' | 'exit' }
/** Next visible action and live marker(s) for every open task. */
export function nextStep(w: World, m: Mission): { text: string; targets: Target[] } {
  const at = (id: string): Target => ({ x: w.byId[id].x, z: w.byId[id].z, npcId: id, label: PROFILE[id].name, kind: 'main' }), pt = (p: Vec, label: string): Target => ({ x: p.x, z: p.z, label, kind: 'main' });
  if (m.state === 'completed') return { text: 'Done', targets: [] };
  if (m.state === 'locked') return { text: 'Unlocks when the other five are done', targets: [] };
  const left = Object.keys(m.flags).filter(f => !m.flags[f]);
  switch (m.id) {
    case 'M01': return { text: 'Take it to the gift counter', targets: [pt(ANCHORS.gift, 'Gift counter')] };
    case 'M02': return { text: `Find ${left.map(l => PROFILE[l].name).join(' and ')} in the lounge`, targets: left.map(at) };
    case 'M03': return { text: 'Anika and Vikram are on the stage', targets: [at('bride')] };
    case 'M04': if (m.stage === 0) return { text: 'Ask Kabir, the photographer', targets: [at('kabir')] };
      if (left.length) return { text: `Invite ${left.map(l => PROFILE[l].name).join(' and ')}`, targets: left.map(at) };
      if (!photoReady(w)) return { text: 'They are walking to the stage. Do something else meanwhile', targets: [pt(ANCHORS.photographer, 'Wait here')] };
      return { text: 'Everyone is there. Tell Kabir', targets: [at('kabir')] };
    case 'M05': return w.carrying.plate ? { text: 'Take your plate to a table', targets: EATING.map(e => pt(e, 'Eat here')).sort((a, b) => dist(a, w.player) - dist(b, w.player)).slice(0, 1) } : w.dinnerOpen ? { text: 'Fill a plate at the buffet', targets: [pt(ANCHORS.buffet, 'Buffet')] } : { text: 'The buffet opens in a minute', targets: [] };
    case 'M06': return { text: `Find ${left.map(l => PROFILE[l].name).join(' and ')}`, targets: left.map(at) };
  } return { text: '', targets: [] };
}
export function questStep(w: World, q: Quest): { text: string; targets: Target[] } {
  const at = (id: string): Target => ({ x: w.byId[id].x, z: w.byId[id].z, npcId: id, label: PROFILE[id].name, kind: 'side' }), pt = (p: Vec, label: string): Target => ({ x: p.x, z: p.z, label, kind: 'side' });
  switch (q.id) {
    case 'toy': return w.carrying.toy ? { text: 'Give it back to Ish', targets: [at('ish')] } : { text: 'Look around the dance floor', targets: [pt(q.spot!, 'Toy')] };
    case 'phone': return w.carrying.phone ? { text: 'Return it to Arjun', targets: [at('arjun')] } : { text: 'Lounge or garden', targets: [pt(q.spot!, 'Phone')] };
    case 'chai': return w.carrying.tea ? { text: 'Deliver it warm', targets: [at('nana')] } : { text: 'Pick one up at the chai cart', targets: [pt(ANCHORS.chai, 'Chai')] };
    case 'dance': return { text: `${Math.min(5, Math.floor(q.progress))} of 5 seconds danced`, targets: [pt(ANCHORS.hall, 'Dance')] };
    case 'photohelp': return w.byId.neel.invited ? { text: 'Neel is on his way', targets: [] } : { text: 'Talk to Neel', targets: [at('neel')] };
  }
}
export function allTargets(w: World): Target[] {
  if (w.mode === 'survival') return w.duties.map(d => d.kind === 'dance' ? { ...ANCHORS.hall, label: 'Dance', kind: 'main' } : { x: w.byId[d.npcId!].x, z: w.byId[d.npcId!].z, npcId: d.npcId, label: PROFILE[d.npcId!].name, kind: 'main' });
  if (allDone(w)) return [{ ...ANCHORS.exit, label: 'Leave', kind: 'exit' }];
  return [...w.missions.flatMap(m => nextStep(w, m).targets), ...w.quests.filter(q => q.state === 'active').flatMap(q => questStep(w, q).targets)];
}
export function missing(w: World): string[] {
  const out = w.missions.filter(m => m.state !== 'completed').map(m => m.title); if (w.player.reputation < BAL.exitReputation) out.push(`Repair relationships first (reputation ${Math.round(w.player.reputation)} of ${BAL.exitReputation})`); return out;
}
/** Social Survival: small obligations keep arriving, each with a deadline. */
export function stepDuties(w: World, dt: number, dancing: boolean) {
  const S = BAL.survival;
  if (w.elapsed >= w.nextDuty && w.duties.length < 4) {
    w.nextDuty = w.elapsed + Math.max(7, S.every - w.elapsed / 60); const free = w.npcs.filter(n => !['caterer', 'bride', 'groom', 'kabir'].includes(n.id) && !w.duties.some(d => d.npcId === n.id));
    const dance = w.rng() < .2 && !w.duties.some(d => d.kind === 'dance'); w.duties.push({ id: ++w.dutySeq, kind: dance ? 'dance' : 'meet', npcId: dance ? undefined : w.rng.pick(free).id, deadline: w.elapsed + S.deadline, progress: 0 });
  }
  for (const d of [...w.duties]) {
    if (d.kind === 'dance' && dancing) { d.progress += dt; if (d.progress >= 4) finishDuty(w, d.id); }
    if (w.elapsed > d.deadline) { w.duties = w.duties.filter(o => o !== d); w.stats.missed++; w.player.energy = Math.max(0, w.player.energy - S.miss); changeReputation(w, -4); w.events.push({ type: 'WORLD_EVENT', id: 'missed', text: d.kind === 'dance' ? 'You skipped the dance. People noticed.' : `${PROFILE[d.npcId!].name} gave up waiting for you.`, tone: 'bad' }); }
  }
}
export function finishDuty(w: World, id: number) { const d = w.duties.find(d => d.id === id); if (!d) return; w.duties = w.duties.filter(o => o !== d); w.stats.duties++; w.player.energy = Math.min(100, w.player.energy + BAL.survival.reward); w.events.push({ type: 'TASK_UPDATED', id: 'duty', done: true, text: d.kind === 'dance' ? 'Danced' : `Met ${PROFILE[d.npcId!].name}` }); }
