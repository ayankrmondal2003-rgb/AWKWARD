import { BAL } from '../config/balance';
import { ANCHORS, EATING } from '../config/venue';
import { CHOICES } from '../config/dialogueTemplates';
import { clamp, dist, lineOfSight } from '../core/collision';
import type { ActionId, Interactable, ItemId, Npc, Option, World } from '../core/types';
import { openingLine, reactionLine, remember, say, tr } from '../ai/memory';
import { idle } from '../ai/fsm';
import { M, allDone, complete, done, finishDuty, finishQuest, invite, missing, offerPhoto, open, photoReady, quest, setFlag, takePhoto } from './missions';
import { finish } from './scoring';

export function changeEnergy(w: World, v: number) { const o = w.player.energy; w.player.energy = clamp(o + v, 0, 100); if (Math.abs(v) >= 1 && w.player.energy !== o) w.events.push({ type: 'METRIC_CHANGED', metric: 'energy', delta: Math.round(w.player.energy - o) }); }
export function changeReputation(w: World, v: number) { const o = w.player.reputation; w.player.reputation = clamp(o + v, 0, 100); if (w.player.reputation !== o) w.events.push({ type: 'METRIC_CHANGED', metric: 'reputation', delta: w.player.reputation - o }); }

export function costOf(n: Npc, a: ActionId) {
  const b = BAL.actions[a], p = n.profile; let e: number = b.e, r: number = b.r; if (a === 'long') e = Math.max(0, Math.round(e * BAL.longMult[p.persona]));
  if (r > 0 && p.affectionate) r += BAL.affectionateBonus; return { e, r, s: b.s as number, dur: b.dur as number };
}
const TAG: Record<ActionId, string> = { brief: 'Brief', long: 'Long chat', boundary: 'Boundary', help: 'Redirect', invite: 'Invite', remind: 'Remind', congratulate: 'Congratulate', goodbye: 'Goodbye', give: 'Give', photo: 'Photo' };
export function optionsFor(w: World, n: Npc): Option[] {
  const out: Option[] = [], add = (action: ActionId, label?: string, extra: Partial<Option> = {}) => out.push({ action, label: label ?? tr(w, w.rng.pick(CHOICES[action])), tag: TAG[action], ...costOf(n, action), ...extra });
  const m4 = open(w, 'M04') ? M(w, 'M04') : null, isGuest = n.id === 'dad' || n.id === 'riya';
  if (open(w, 'M06') && M(w, 'M06').flags[n.id] === false) add('goodbye');
  else if ((n.id === 'bride' || n.id === 'groom') && open(w, 'M03')) add('congratulate');
  else if (n.id === 'kabir' && m4 && photoReady(w)) add('photo');
  else if (n.id === 'kabir' && m4 && m4.stage === 0) add('help', 'A family photo? I\'ll round everyone up.', { tag: 'Start photo', give: 'offer' });
  else if (n.id === 'ish' && w.carrying.toy) add('give', 'Look who I found. One elephant.', { give: 'toy' });
  else if (n.id === 'arjun' && w.carrying.phone) add('give', 'Your phone. It was under a cushion. Again.', { give: 'phone' });
  else if (n.id === 'nana' && w.carrying.tea) add('give', 'One chai, extra ginger.', { give: 'chai' });
  else if (isGuest && m4 && m4.stage > 0 && !n.invited) add('invite');
  else if (isGuest && m4 && n.invited && !photoReady(w) && w.elapsed - n.invitedAt > BAL.mission.reminder) add('remind');
  else if (n.id === 'neel' && quest(w, 'photohelp') && !n.invited) add('invite');
  add('brief'); add('long'); add('boundary');
  if (out.length < 4) {
    const need = m4 && m4.stage > 0 && !w.helped && BAL.mission.helpers.includes(n.id) ? ['dad', 'riya'].find(i => !w.byId[i].invited) : undefined;
    if (need && n.id !== 'kabir') add('help', need === 'dad' ? 'Could you send Dad to the stage?' : 'Could you send Riya to the stage?', { tag: 'Ask for help', give: 'send:' + need }); else add('help');
  } return out;
}
export function startEncounter(w: World, n: Npc, forced: boolean) {
  if (w.encounter || w.phase !== 'playing') return; w.action = null; w.hail = null; const options = optionsFor(w, n), local = openingLine(w, n);
  const ai = w.textProvider?.(w, n, options.map(o => o.action)) ?? null; w.aiReactions = ai?.reactions ?? null;
  w.encounter = { npcId: n.id, forced, line: ai?.line ?? local, ai: !!ai, options, selected: -1, elapsed: 0 }; if (n.partnerId) idle(w, n); n.fsm = 'encounter'; n.path = []; n.bubble = null;
  w.events.push({ type: 'ENCOUNTER_START', npcId: n.id, forced });
}
export function choose(w: World, i: number) { const e = w.encounter; if (e && e.selected < 0 && e.options[i]) { e.selected = i; e.elapsed = 0; } }
export function closePolitely(w: World) {
  if (w.hail && !w.encounter) { const n = w.byId[w.hail.npcId]; w.hail = null; resolve(w, n, { action: 'boundary', label: '', tag: '', ...costOf(n, 'boundary') }); return; }
  const e = w.encounter; if (!e || e.selected >= 0) return; choose(w, e.options.findIndex(o => o.action === 'boundary'));
}
export function stepEncounter(w: World, dt: number) { const e = w.encounter; if (!e) return; e.elapsed += dt; if (e.selected >= 0 && e.elapsed >= e.options[e.selected].dur) { const o = e.options[e.selected], n = w.byId[e.npcId]; w.encounter = null; resolve(w, n, o, e.forced); } }

/** The only place conversation outcomes are applied, exactly once. */
export function resolve(w: World, n: Npc, o: Option, forced = true) {
  const a = o.action, persistent = n.profile.persona === 'persistent'; changeEnergy(w, -o.e);
  if (o.r > 0) { // no reputation farming: once per 30 s, +12 per guest per run
    const allowed = w.elapsed - n.repAt >= BAL.social.repEvery ? Math.min(o.r, BAL.social.repCap - n.repTotal) : 0; if (allowed > 0) { n.repTotal += allowed; n.repAt = w.elapsed; changeReputation(w, allowed); n.relationship = clamp(n.relationship + allowed, 0, 100); }
  } else n.repAt = Math.max(n.repAt, w.elapsed - BAL.social.repEvery + 5);
  n.suspicion = clamp(n.suspicion + o.s, 0, 100); n.respectful = true; n.seenFor = 0; n.mood = clamp(n.mood + (a === 'boundary' ? 0 : .2), -1, 1);
  w.stats.talks++; if (persistent) w.stats.persistentTalks++; if (a === 'boundary') w.stats.boundaries.add(n.id); if (a === 'long') w.stats.longs++; if (a === 'brief') w.stats.briefs++;
  remember(n, { type: a === 'boundary' ? 'boundary' : a === 'long' ? 'long' : 'brief', t: w.elapsed, source: 'self' });
  n.cooldownUntil = w.elapsed + (a === 'boundary' ? BAL.social.boundaryCooldown : BAL.social.cooldown); w.globalCooldown = w.elapsed + (forced ? BAL.social.globalBuffer : BAL.social.voluntaryBuffer);
  const text = w.aiReactions?.[a] ?? reactionLine(w, n, a), ai = !!w.aiReactions?.[a]; w.aiReactions = null; say(w, n, text, 3.2); w.events.push({ type: 'ENCOUNTER_RESOLVE', npcId: n.id, action: a, text, ai });
  idle(w, n, a === 'help' && !o.give ? 0 : 1.2);
  if (w.missions.length) {
    if (n.id === 'nani' || n.id === 'nana') setFlag(w, 'M02', n.id);
    if (a === 'congratulate') complete(w, 'M03', BAL.mission.couple);
    if (a === 'goodbye') setFlag(w, 'M06', n.id);
    if (a === 'invite') { invite(w, n.id); if (n.id === 'neel') finishQuest(w, 'photohelp'); }
    if (a === 'remind') { n.replanAt = 0; n.goal.type = 'idle'; }
    if (a === 'photo') { if (photoReady(w)) takePhoto(w); }
    if (o.give === 'offer') offerPhoto(w);
    if (o.give?.startsWith('send:')) { w.helped = true; invite(w, o.give.slice(5)); w.events.push({ type: 'WORLD_EVENT', id: 'help', text: `${n.profile.name} is sending ${o.give.slice(5) === 'dad' ? 'Dad' : 'Riya'} to the stage.`, from: n.id, tone: 'good' }); }
    if (o.give === 'toy') { w.carrying.toy = false; finishQuest(w, 'toy'); } if (o.give === 'phone') { w.carrying.phone = false; finishQuest(w, 'phone'); } if (o.give === 'chai') { w.carrying.tea = false; finishQuest(w, 'chai'); }
  } else { const d = w.duties.find(d => d.npcId === n.id); if (d) finishDuty(w, d.id); }
  if (a === 'help' && !o.give) n.needs.hunger = 1; // off to the paneer
}
export function timed(w: World, key: string, label: string, dur: number, fn: () => void) { if (!w.action && !w.encounter) w.action = { key, label, dur, t: 0, done: fn }; }
const gain = (w: World, item: string) => w.events.push({ type: 'ITEM_GAIN', item });
/** Everything within reach, nearest first; task targets win ties. */
export function interactables(w: World): Interactable[] {
  const p = w.player, L: (Interactable & { rank: number })[] = [], room = p.slots.length < BAL.items.slots;
  const spot = (key: string, at: { x: number; z: number }, name: string, label: string, run: () => void, bonus = 0) => { const d = dist(p, at); if (d <= BAL.move.interact) L.push({ key, name, label, x: at.x, z: at.z, dist: d, rank: d - bonus, run }); };
  if (w.missions.length) {
    if (w.carrying.gift && open(w, 'M01')) spot('gift', ANCHORS.gift, 'Gift counter', 'Hand over the gift', () => timed(w, 'gift', 'Handing over the gift', BAL.mission.gift, () => { w.carrying.gift = false; complete(w, 'M01', BAL.mission.giftR); }), .6);
    if (open(w, 'M05') && !w.carrying.plate) spot('plate', ANCHORS.buffet, 'Buffet', w.dinnerOpen ? 'Fill a plate' : 'Joseph is still setting up', () => w.dinnerOpen && timed(w, 'plate', 'Filling your plate', BAL.dinner.plate, () => { w.carrying.plate = true; M(w, 'M05').state = 'active'; gain(w, 'plate'); }), .6);
    if (w.carrying.plate) for (const e of EATING) spot('eat', e, 'Table', 'Eat dinner', () => timed(w, 'eat', 'Eating in peace', BAL.dinner.eat, () => { w.carrying.plate = false; changeEnergy(w, BAL.dinner.energy); complete(w, 'M05', BAL.mission.dinnerR); }), .6);
    if (dist(p, ANCHORS.exit) <= BAL.move.interact) { const miss = missing(w); L.push({ key: 'exit', name: 'Gate', label: miss.length ? `Not yet: ${miss[0]}${miss.length > 1 ? ` and ${miss.length - 1} more` : ''}` : 'Leave the wedding', ...ANCHORS.exit, dist: 0, rank: allDone(w) ? -1 : 1.2, run: () => { const x = missing(w); if (x.length) w.events.push({ type: 'WORLD_EVENT', id: 'denied', text: `You can't leave yet. ${x.join(', ')}.`, tone: 'bad' }); else finish(w, true, 'left'); } }); }
    const toy = quest(w, 'toy'); if (toy && !w.carrying.toy) spot('toy', toy.spot!, 'Toy elephant', 'Pick up', () => timed(w, 'toy', 'Picking it up', 1, () => { w.carrying.toy = true; gain(w, 'toy'); }), .5);
    const ph = quest(w, 'phone'); if (ph && !w.carrying.phone) spot('phone', ph.spot!, 'A buzzing phone', 'Pick up', () => timed(w, 'phone', 'Picking it up', 1, () => { w.carrying.phone = true; gain(w, 'phone'); }), .5);
    if (quest(w, 'chai') && !w.carrying.tea) spot('tea', ANCHORS.chai, 'Chai cart', 'Get a chai for Nana', () => timed(w, 'tea', 'Pouring', 1, () => { w.carrying.tea = true; gain(w, 'tea'); }), .5);
  }
  if (w.taken.chai < BAL.items.chai.limit && room) spot('chai', ANCHORS.chai, 'Chai cart', `Take a chai (${BAL.items.chai.limit - w.taken.chai} left)`, () => timed(w, 'chai', 'Pouring', 1, () => { w.taken.chai++; p.slots.push('chai'); gain(w, 'chai'); }));
  if (w.taken.sweets < BAL.items.sweets.limit && room) spot('sweets', ANCHORS.sweets, 'Sweets', 'Take a ladoo', () => timed(w, 'sweets', 'Choosing the big one', 1, () => { w.taken.sweets++; p.slots.push('sweets'); gain(w, 'sweets'); }));
  if (!p.earbuds) spot('earbuds', ANCHORS.earbuds, 'Your earbuds', 'Pick up (better garden breaks)', () => timed(w, 'earbuds', 'Picking them up', 1, () => { p.earbuds = true; gain(w, 'earbuds'); }));
  for (const n of w.npcs) { const d = dist(p, n); if (d <= BAL.move.interact && lineOfSight(p, n)) { const t = wantsTalk(w, n); L.push({ key: n.id, npcId: n.id, name: n.profile.name, label: w.hail?.npcId === n.id ? 'Answer' : t ?? 'Talk', x: n.x, z: n.z, dist: d, rank: d - (w.hail?.npcId === n.id ? 2 : t ? .7 : 0), run: () => startEncounter(w, n, w.hail?.npcId === n.id) }); } }
  return L.sort((a, b) => a.rank - b.rank);
}
function wantsTalk(w: World, n: Npc): string | null {
  if (!w.missions.length) return w.duties.some(d => d.npcId === n.id) ? 'Say hello' : null;
  if (open(w, 'M02') && M(w, 'M02').flags[n.id] === false) return 'Greet'; if (open(w, 'M03') && (n.id === 'bride' || n.id === 'groom')) return 'Congratulate'; if (open(w, 'M06') && M(w, 'M06').flags[n.id] === false) return 'Say goodbye';
  if (open(w, 'M04')) { if (n.id === 'kabir' && photoReady(w)) return 'Take the photo'; if (n.id === 'kabir' && M(w, 'M04').stage === 0) return 'Ask about the photo'; if ((n.id === 'dad' || n.id === 'riya') && !n.invited && M(w, 'M04').stage > 0) return 'Invite to the photo'; }
  if ((n.id === 'ish' && w.carrying.toy) || (n.id === 'arjun' && w.carrying.phone) || (n.id === 'nana' && w.carrying.tea)) return 'Give'; if (n.id === 'neel' && quest(w, 'photohelp') && !n.invited) return 'Invite to the photo'; return null;
}
export function useSlot(w: World, i: number) {
  const it = w.player.slots[i] as ItemId | undefined; if (!it || w.action || w.encounter) return; const c = BAL.items[it];
  timed(w, 'use', it === 'chai' ? 'Sipping chai' : 'Eating a ladoo', c.use, () => { const k = w.player.slots.indexOf(it); if (k < 0) return; w.player.slots.splice(k, 1); changeEnergy(w, c.energy); w.events.push({ type: 'ITEM_USE', item: it }); });
}
export { done };
