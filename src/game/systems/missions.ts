import { BAL } from '../config/balance';
import { ANCHORS, EATING, JOOTA_SPOTS, PHONE_SPOTS, TOY_SPOTS } from '../config/venue';
import { PROFILE } from '../config/npcProfiles';
import { dist } from '../core/collision';
import type { Mission, Quest, Vec, World } from '../core/types';
import { gathered } from '../ai/fsm';
import { L, tr } from '../ai/memory';
import { cur, type Skin } from '../config/worlds';
import { TASKS, taskOf } from '../config/tasks';
import { chugli } from './familyChat';
import { changeReputation } from './interactions';

export const MISSION_DEFS: { id: string; title: [string, string]; deps: string[]; flags: string[] }[] = [
  { id: 'M01', title: ['Deliver the gift', 'Shagun ka gift do'], deps: [], flags: [] },
  { id: 'M02', title: ['Greet grandparents', 'Nana-Nani ka aashirwad lo'], deps: [], flags: ['nani', 'nana'] },
  { id: 'M03', title: ['Congratulate the couple', 'Dulha-dulhan ko badhai do'], deps: [], flags: [] },
  { id: 'M04', title: ['Family photograph', 'Family photo khinchwao'], deps: [], flags: ['dad', 'riya'] },
  { id: 'M05', title: ['Eat dinner', 'Shaadi ka khaana khao'], deps: [], flags: [] },
  { id: 'M06', title: ['Say goodbye', 'Mummy-Papa ko bye bolo'], deps: ['M01', 'M02', 'M03', 'M04', 'M05'], flags: ['mom', 'dad'] },
];
export const missionTitle = (d: { id: string; title: [string, string] }) => cur.missions[d.id] ?? d.title;
/** This world's checklist: a mix of classic tasks and its own, then goodbye. */
export function missionList(): { id: string; title: [string, string]; deps: string[]; flags: string[] }[] {
  const ids = TASKS[cur.id].map(x => typeof x === 'string' ? x : x.id);
  return [...TASKS[cur.id].map(x => typeof x === 'string' ? MISSION_DEFS.find(d => d.id === x)! : { id: x.id, title: x.title, deps: [], flags: [...(x.spots ?? []).map((_, i) => 's' + i), ...Object.keys(x.who ?? {}), ...(x.end ? ['end'] : [])] }), { ...MISSION_DEFS[5], deps: ids }];
}
export const task = (id: string) => taskOf(cur.id, id);
/** Spots that can be used right now. */
export function openSpots(m: Mission) { const t = task(m.id); if (!t?.spots) return []; const l = t.spots.map(([x, z], i) => ({ x, z, flag: 's' + i })).filter(s => m.flags[s.flag] === false); return t.order ? l.slice(0, 1) : l; }
export const readyToEnd = (m: Mission) => !!task(m.id)?.end && m.flags.end === false && Object.entries(m.flags).every(([k, v]) => v || k === 'end');
export const makeMissions = (lang: World['lang'] = 'en'): Mission[] => missionList().map(d => ({ id: d.id, title: L({ lang }, ...missionTitle(d)), deps: d.deps, stage: 0, flags: Object.fromEntries(d.flags.map(f => [f, false])), state: d.deps.length ? 'locked' : 'available', completedAt: null }));
export const M = (w: World, id: string) => w.missions.find(m => m.id === id)!;
export const done = (w: World, id: string) => M(w, id)?.state === 'completed';
export const open = (w: World, id: string) => { const m = M(w, id); return !!m && m.state !== 'completed' && m.state !== 'locked'; };
export const allDone = (w: World) => w.missions.length > 0 && w.missions.every(m => m.state === 'completed');

export function complete(w: World, id: string, rep: number) {
  const m = M(w, id); if (!m || m.state === 'completed' || m.state === 'locked') return false;
  m.state = 'completed'; m.completedAt = w.elapsed; changeReputation(w, rep);
  w.events.push({ type: 'TASK_UPDATED', id, done: true, text: m.title });
  for (const o of w.missions) if (o.state === 'locked' && o.deps.every(d => done(w, d))) { o.state = 'available'; w.events.push({ type: 'WORLD_EVENT', id: 'unlock', text: L(w, 'That was the last one. Find Mummy and Papa, say goodbye.', 'Sab kaam ho gaye! Ab Mummy-Papa ko bye bol do.'), tone: 'good' }); }
  if (allDone(w)) w.events.push({ type: 'WORLD_EVENT', id: 'exit', text: L(w, 'You are free. Walk to the gate.', 'Azaadi! Seedha gate ki taraf chalo.'), tone: 'good' });
  return true;
}
export function setFlag(w: World, id: string, flag: string) {
  const m = M(w, id); if (!m || m.state === 'completed' || m.state === 'locked' || m.flags[flag] !== false) return;
  m.flags[flag] = true; m.state = 'active'; w.events.push({ type: 'TASK_UPDATED', id, done: false, text: m.title });
  if (id !== 'M04' && Object.values(m.flags).every(Boolean)) complete(w, id, id === 'M06' ? BAL.mission.goodbyeR : BAL.mission.elders);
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

export const QUESTS: Record<Quest['id'], { title: [string, string]; r: number }> = {
  toy: { title: ['Find Ish\'s toy', 'Ish ka haathi dhoondho'], r: 6 }, chai: { title: ['Bring Nana a chai', 'Nana ke liye chai lao'], r: 5 }, phone: { title: ['Find Arjun\'s phone', 'Arjun ka phone dhoondho'], r: 5 }, dance: { title: ['Dance with the cousins', 'Cousins ke saath naacho'], r: 4 }, photohelp: { title: ['Get Neel into the photos', 'Neel ko photo mein lao'], r: 5 },
  joota: { title: ['Steal the groom\'s shoes', 'Joota chupai'], r: 6 }, mehndi: { title: ['Get mehndi done', 'Mehndi lagwao'], r: 5 }, phool: { title: ['Shower petals at the mandap', 'Mandap par phool barsao'], r: 5 },
};
/** A shaadi ritual out in the new areas first, then a favour around the hall. */
export function makeQuests(w: World): Quest[] {
  return [w.rng.pick(['joota', 'mehndi', 'phool'] as const), w.rng.pick(['toy', 'chai', 'phone', 'dance', 'photohelp'] as const)].map(id => ({ id, title: L(w, ...(SKIN[id]?.().title ?? QUESTS[id].title)), stage: 0, progress: 0, state: 'hidden', spot: id === 'toy' ? w.rng.pick(TOY_SPOTS) : id === 'phone' ? w.rng.pick(PHONE_SPOTS) : id === 'joota' ? w.rng.pick(JOOTA_SPOTS) : undefined }));
}
const ASK: Record<Quest['id'], [string, string, string]> = {
  toy: ['ish', 'Ish: "I lost my elephant on the dance floor. HELP."', 'Ish: "Mera haathi dance floor par kho gaya! HELP!"'], chai: ['nana', 'Nana would love a chai, if you pass the cart.', 'Nana: "Beta, ek adrak wali chai mil jaaye toh..."'],
  phone: ['arjun', 'Arjun: "I lost my phone. Again. Baithak? Garden?"', 'Arjun: "Phone phir gum ho gaya yaar! Baithak ya garden mein hoga."'], dance: ['riya', 'Riya: "One song! Dance floor! Come on!"', 'Riya: "Bas ek gaana! Dance floor par aao na!"'],
  photohelp: ['kabir', 'Kabir: "Can you get Neel to the stage too?"', 'Kabir: "Neel ko bhi stage par bhej do, please!"'], joota: ['riya', 'Riya: "Joota chupai time! The groom\'s shoes are by the mandap. Grab them!"', 'Riya: "Joota chupai! Jeeju ke joote mandap ke paas hain. Chupke se uthao!"'],
  mehndi: ['shabnam', 'Shabnam Didi: "Everyone has mehndi except you. Come!"', 'Shabnam Didi: "Sabki mehndi ho gayi, bas tum bache ho. Aa jao!"'], phool: ['pandit', 'Pandit ji: "The pheras are starting. We need petals at the mandap!"', 'Pandit ji: "Phere shuru ho rahe hain. Mandap par phool barsaiye!"'],
};
const SKIN: Partial<Record<Quest['id'], () => Skin>> = { joota: () => cur.steal, mehndi: () => cur.craft, phool: () => cur.shower };
export function startQuest(w: World) { const q = w.quests.find(q => q.state === 'hidden'); if (!q) return; q.state = 'active'; w.events.push({ type: 'WORLD_EVENT', id: 'quest', text: SKIN[q.id] ? L(w, ...SKIN[q.id]!().ask) : L(w, ASK[q.id][1], ASK[q.id][2]), from: ASK[q.id][0], tone: 'info' }); }
export const quest = (w: World, id: Quest['id']) => w.quests.find(q => q.id === id && q.state === 'active');
export function finishQuest(w: World, id: Quest['id']) { const q = quest(w, id); if (!q) return; q.state = 'completed'; changeReputation(w, QUESTS[id].r); w.events.push({ type: 'TASK_UPDATED', id, done: true, text: q.title }); }

export interface Target extends Vec { label: string; wait?: boolean; npcId?: string; kind: 'main' | 'side' | 'exit' }
/** Next visible action and live marker(s) for every open task. */
export function nextStep(w: World, m: Mission): { text: string; targets: Target[] } {
  const at = (id: string): Target => ({ x: w.byId[id].x, z: w.byId[id].z, npcId: id, label: PROFILE[id].name, kind: 'main' }), pt = (p: Vec, label: string): Target => ({ x: p.x, z: p.z, label, kind: 'main' });
  if (m.state === 'completed') return { text: L(w, 'Done', 'Ho gaya'), targets: [] };
  if (m.state === 'locked') return { text: L(w, 'Unlocks when the other five are done', 'Pehle baaki paanch kaam karo'), targets: [] };
  const left = Object.keys(m.flags).filter(f => !m.flags[f]);
  const own = task(m.id); if (own) {
    if (readyToEnd(m)) { const e = own.end!; return { text: tr(w, e.step), targets: [e.npc ? at(e.npc) : pt({ x: e.at![0], z: e.at![1] }, e.label)] }; }
    const all = Object.keys(m.flags).filter(f => f !== 'end'), who = left.filter(f => f !== 'end' && w.byId[f]), n = all.filter(f => m.flags[f]).length;
    return { text: tr(w, own.step).replace('{n}', String(n)).replace('{m}', String(all.length)).replace('{who}', who.map(l => PROFILE[l].name).join(L(w, ' and ', ' aur '))), targets: who.length ? who.map(at) : openSpots(m).map(s => pt(s, own.label)) };
  }
  switch (m.id) {
    case 'M01': return { text: L(w, 'Take it to the shagun counter', 'Shagun counter par de do'), targets: [pt(ANCHORS.gift, cur.counter)] };
    case 'M02': return { text: L(w, `Touch ${left.map(l => PROFILE[l].name).join(' and ')}'s feet in the baithak`, `Baithak mein ${left.map(l => PROFILE[l].name).join(' aur ')} ke pair chhuo`), targets: left.map(at) };
    case 'M03': return { text: L(w, 'Anika and Vikram are on the stage', 'Anika aur Vikram stage par baithe hain'), targets: [at('bride')] };
    case 'M04': if (m.stage === 0) return { text: L(w, 'Ask Kabir, the photographer', 'Photographer Kabir se baat karo'), targets: [at('kabir')] };
      if (left.length) return { text: L(w, `Invite ${left.map(l => PROFILE[l].name).join(' and ')}`, `${left.map(l => PROFILE[l].name).join(' aur ')} ko stage par bulao`), targets: left.map(at) };
      if (!photoReady(w)) return { text: L(w, 'They are walking to the stage. Do something else meanwhile', 'Woh stage par aa rahe hain. Tab tak doosra kaam karo'), targets: [{ ...pt(ANCHORS.photographer, L(w, 'Wait here', 'Yahan ruko')), wait: true }] };
      return { text: L(w, 'Everyone is there. Tell Kabir', 'Sab aa gaye! Kabir ko bolo'), targets: [at('kabir')] };
    case 'M05': return w.carrying.plate ? { text: L(w, 'Take your plate to a table', 'Plate lekar table par baitho'), targets: EATING.map(e => pt(e, L(w, 'Eat here', 'Yahan khao'))).sort((a, b) => dist(a, w.player) - dist(b, w.player)).slice(0, 1) } : w.dinnerOpen ? { text: L(w, 'Fill a plate at the buffet', 'Buffet se plate bharo'), targets: [pt(ANCHORS.buffet, 'Buffet')] } : { text: L(w, 'The buffet opens in a minute', 'Khaana ek minute mein lagega'), targets: [] };
    case 'M06': return { text: L(w, `Find ${left.map(l => PROFILE[l].name).join(' and ')}`, `${left.map(l => PROFILE[l].name).join(' aur ')} ko dhoondho`), targets: left.map(at) };
  } return { text: '', targets: [] };
}
export function questStep(w: World, q: Quest): { text: string; targets: Target[] } {
  const at = (id: string): Target => ({ x: w.byId[id].x, z: w.byId[id].z, npcId: id, label: PROFILE[id].name, kind: 'side' }), pt = (p: Vec, label: string): Target => ({ x: p.x, z: p.z, label, kind: 'side' });
  switch (q.id) {
    case 'toy': return w.carrying.toy ? { text: L(w, 'Give it back to Ish', 'Ish ko wapas do'), targets: [at('ish')] } : { text: L(w, 'Look around the dance floor', 'Dance floor ke aas-paas dekho'), targets: [pt(q.spot!, 'Haathi')] };
    case 'phone': return w.carrying.phone ? { text: L(w, 'Return it to Arjun', 'Arjun ko lauta do'), targets: [at('arjun')] } : { text: L(w, 'Baithak or garden', 'Baithak ya garden mein dekho'), targets: [pt(q.spot!, 'Phone')] };
    case 'chai': return w.carrying.tea ? { text: L(w, 'Deliver it warm', 'Garam garam pahunchao'), targets: [at('nana')] } : { text: L(w, 'Pick one up at the chai cart', 'Chai cart se le lo'), targets: [pt(ANCHORS.chai, 'Chai')] };
    case 'dance': return { text: L(w, `${Math.min(5, Math.floor(q.progress))} of 5 seconds danced`, `${Math.min(5, Math.floor(q.progress))}/5 second naach liye`), targets: [pt(ANCHORS.hall, 'Dance')] };
    case 'joota': return w.carrying.joota ? { text: L(w, 'Hand over to Riya, quietly', 'Chupke se Riya ko de do'), targets: [at('riya')] } : { text: tr(w, cur.steal.go), targets: [pt(q.spot!, cur.steal.label)] };
    case 'mehndi': return { text: tr(w, cur.craft.go), targets: [pt(ANCHORS.mehndi, cur.craft.label)] };
    case 'phool': return { text: tr(w, cur.shower.go), targets: [pt(ANCHORS.mandap, cur.shower.label)] };
    case 'photohelp': return w.byId.neel.invited ? { text: L(w, 'Neel is on his way', 'Neel raaste mein hai'), targets: [] } : { text: L(w, 'Talk to Neel', 'Neel se baat karo'), targets: [at('neel')] };
  }
}
export function allTargets(w: World): Target[] {
  if (w.mode === 'survival') return w.duties.map(d => d.kind === 'dance' ? { ...ANCHORS.hall, label: 'Dance', kind: 'main' } : { x: w.byId[d.npcId!].x, z: w.byId[d.npcId!].z, npcId: d.npcId, label: PROFILE[d.npcId!].name, kind: 'main' });
  if (allDone(w)) return [{ ...ANCHORS.exit, label: L(w, 'Leave', 'Niklo!'), kind: 'exit' }];
  return [...w.missions.flatMap(m => nextStep(w, m).targets), ...w.quests.filter(q => q.state === 'active').flatMap(q => questStep(w, q).targets)];
}
export function missing(w: World): string[] {
  const out = w.missions.filter(m => m.state !== 'completed').map(m => m.title); if (w.player.reputation < w.d.exit) out.push(L(w, `Repair relationships first (reputation ${Math.round(w.player.reputation)} of ${w.d.exit})`, `Pehle rishte sudhaaro (izzat ${Math.round(w.player.reputation)}/${w.d.exit})`)); return out;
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
    if (w.elapsed > d.deadline) { w.duties = w.duties.filter(o => o !== d); w.stats.missed++; w.player.energy = Math.max(0, w.player.energy - S.miss); changeReputation(w, -4); if (d.npcId) chugli(w, w.byId[d.npcId]); w.events.push({ type: 'WORLD_EVENT', id: 'missed', text: d.kind === 'dance' ? L(w, 'You skipped the dance. People noticed.', 'Naache nahi tum! Sabne notice kiya.') : L(w, `${PROFILE[d.npcId!].name} gave up waiting for you.`, `${PROFILE[d.npcId!].name} wait karke chale gaye. Naraz hain.`), tone: 'bad' }); }
  }
}
export function finishDuty(w: World, id: number) { const d = w.duties.find(d => d.id === id); if (!d) return; w.duties = w.duties.filter(o => o !== d); w.stats.duties++; w.player.energy = Math.min(100, w.player.energy + BAL.survival.reward); w.events.push({ type: 'TASK_UPDATED', id: 'duty', done: true, text: d.kind === 'dance' ? L(w, 'Danced', 'Naach liye') : L(w, `Met ${PROFILE[d.npcId!].name}`, `${PROFILE[d.npcId!].name} se mil liye`) }); }
