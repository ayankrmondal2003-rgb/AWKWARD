import { BAL } from '../config/balance';
import { ANCHORS, EATING } from '../config/venue';
import { CHOICES, PRANAM } from '../config/dialogueTemplates';
import { cur } from '../config/worlds';
import { clamp, dist, lineOfSight } from '../core/collision';
import type { ActionId, Interactable, ItemId, Npc, Option, World } from '../core/types';
import { L as T, openingLine, reactionLine, remember, say, tr } from '../ai/memory';
import { idle } from '../ai/fsm';
import { openSpots, readyToEnd, task, M, allDone, complete, done, finishDuty, finishQuest, invite, missing, offerPhoto, open, photoReady, quest, setFlag, takePhoto } from './missions';
import { finish } from './scoring';

export function changeEnergy(w: World, v: number) { const o = w.player.energy; w.player.energy = clamp(o + v, 0, 100); if (Math.abs(v) >= 1 && w.player.energy !== o) w.events.push({ type: 'METRIC_CHANGED', metric: 'energy', delta: Math.round(w.player.energy - o) }); }
export function changeReputation(w: World, v: number) { const o = w.player.reputation; w.player.reputation = clamp(o + v, 0, 100); if (w.player.reputation !== o) w.events.push({ type: 'METRIC_CHANGED', metric: 'reputation', delta: w.player.reputation - o }); }

export function costOf(n: Npc, a: ActionId, k = 1) {
  const b = BAL.actions[a], p = n.profile; let e: number = b.e, r: number = b.r; if (a === 'long') e = Math.max(0, Math.round(e * BAL.longMult[p.persona]));
  e = Math.round(e * k); if (r > 0 && p.affectionate) r += BAL.affectionateBonus; return { e, r, s: b.s as number, dur: b.dur as number };
}
const TAG: Record<ActionId, [string, string]> = { brief: ['Brief', 'Chhota jawab'], long: ['Long chat', 'Lambi gupshup'], boundary: ['Boundary', 'Pyaar se mana'], help: ['Redirect', 'Baat ghumao'], invite: ['Invite', 'Bulao'], remind: ['Remind', 'Yaad dilao'], congratulate: ['Congratulate', 'Badhai'], goodbye: ['Goodbye', 'Bye bolo'], give: ['Give', 'De do'], photo: ['Photo', 'Photo'] };
export function optionsFor(w: World, n: Npc): Option[] {
  const out: Option[] = [], add = (action: ActionId, label?: string, extra: Partial<Option> = {}) => out.push({ action, label: label ?? (n.scene && (action === 'brief' || action === 'long' || action === 'boundary') ? tr(w, n.scene[action][0]) : tr(w, w.rng.pick(action === 'congratulate' ? [cur.congrats] : CHOICES[action]))), tag: tr(w, TAG[action]), ...costOf(n, action, w.d.cost), ...extra });
  const m4 = open(w, 'M04') ? M(w, 'M04') : null, isGuest = n.id === 'dad' || n.id === 'riya';
  if (open(w, 'M06') && M(w, 'M06').flags[n.id] === false) add('goodbye');
  else if ((n.id === 'bride' || n.id === 'groom') && open(w, 'M03')) add('congratulate');
  else if (n.id === 'kabir' && m4 && photoReady(w)) add('photo');
  else if (n.id === 'kabir' && m4 && m4.stage === 0) add('help', T(w, 'A family photo? I\'ll round everyone up.', 'Family photo? Ruko, sabko ikattha karte hain!'), { tag: T(w, 'Start photo', 'Photo shuru'), give: 'offer' });
  else if (n.id === 'ish' && w.carrying.toy) add('give', T(w, 'Look who I found. One elephant.', 'Dekho kaun mila! Tumhara haathi!'), { give: 'toy' });
  else if (n.id === 'arjun' && w.carrying.phone) add('give', T(w, 'Your phone. It was under a cushion. Again.', 'Yeh lo apna phone. Phir se kahin bhi chhod diya!'), { give: 'phone' });
  else if (n.id === 'nana' && w.carrying.tea) add('give', T(w, 'One chai, extra ginger.', 'Lijiye Nana, kadak adrak wali chai.'), { give: 'chai' });
  else if (n.id === 'riya' && w.carrying.joota) add('give', tr(w, cur.steal.give!), { give: 'joota' });
  else if (isGuest && m4 && m4.stage > 0 && !n.invited) add('invite');
  else if (isGuest && m4 && n.invited && !photoReady(w) && w.elapsed - n.invitedAt > BAL.mission.reminder) add('remind');
  else if (n.id === 'neel' && quest(w, 'photohelp') && !n.invited) add('invite');
  const job = jobFor(w, n); if (job) add('give', tr(w, job.say), { tag: job.tag, give: `task:${job.id}:${job.flag}`, reply: tr(w, job.back) });
  const bow = (n.id === 'nani' || n.id === 'nana') && open(w, 'M02') && !M(w, 'M02').flags[n.id]; add('brief', bow ? tr(w, PRANAM) : undefined, bow ? { pose: 'pranam' } : {}); add('long'); add('boundary');
  if (out.length < 4) {
    const need = m4 && m4.stage > 0 && !w.helped && BAL.mission.helpers.includes(n.id) ? ['dad', 'riya'].find(i => !w.byId[i].invited) : undefined;
    if (need && n.id !== 'kabir') add('help', need === 'dad' ? T(w, 'Could you send Papa to the stage?', 'Papa ko stage par bhej doge, please?') : T(w, 'Could you send Riya to the stage?', 'Riya ko stage par bhej doge, please?'), { tag: T(w, 'Ask for help', 'Madad maango'), give: 'send:' + need }); else add('help');
  } return out;
}
/** A world task that wants this guest right now. */
function jobFor(w: World, n: Npc) {
  for (const m of w.missions) { const t = open(w, m.id) ? task(m.id) : undefined; if (!t) continue; if (t.who?.[n.id] && m.flags[n.id] === false) return { id: m.id, flag: n.id, say: t.who[n.id][0], back: t.who[n.id][1], tag: t.label, act: m.title }; if (t.end?.npc === n.id && readyToEnd(m)) return { id: m.id, flag: 'end', say: t.end.say!, back: t.end.back!, tag: t.end.label, act: tr(w, t.end.act) }; }
  return null;
}
export function startEncounter(w: World, n: Npc, forced: boolean) {
  if (w.encounter || w.phase !== 'playing') return; w.action = null; w.hail = null; const local = openingLine(w, n); let options = optionsFor(w, n);
  const ai = w.textProvider?.(w, n, options.map(o => o.action)) ?? null; w.aiReactions = ai?.reactions ?? null; if (ai && n.scene) { n.scene = null; options = optionsFor(w, n); } // scripted answers only fit the scripted question
  w.encounter = { npcId: n.id, forced, line: ai?.line ?? local, ai: !!ai, options, selected: -1, elapsed: 0 }; if (n.partnerId) idle(w, n); n.fsm = 'encounter'; n.path = []; n.bubble = null;
  w.events.push({ type: 'ENCOUNTER_START', npcId: n.id, forced });
}
export function choose(w: World, i: number) { const e = w.encounter; if (e && e.selected < 0 && e.options[i]) { e.selected = i; e.elapsed = 0; } }
export function closePolitely(w: World) {
  if (w.hail && !w.encounter) { const n = w.byId[w.hail.npcId]; w.hail = null; resolve(w, n, { action: 'boundary', label: '', tag: '', ...costOf(n, 'boundary', w.d.cost) }); return; }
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
  n.cooldownUntil = w.elapsed + (a === 'boundary' ? BAL.social.boundaryCooldown : BAL.social.cooldown) * w.d.cooldown; w.globalCooldown = w.elapsed + (forced ? BAL.social.globalBuffer : BAL.social.voluntaryBuffer);
  const text = o.reply ?? w.aiReactions?.[a] ?? reactionLine(w, n, o), ai = !!w.aiReactions?.[a]; w.aiReactions = null; say(w, n, text, Math.max(3.2, text.length * .06));
  if (a === 'long' && !ai && n.scene?.leak) w.chatQueue.push({ at: w.elapsed + 7, from: n.id, text: tr(w, n.scene.leak).replace('{n}', w.name || T(w, 'The kid', 'Bachche')) }); n.scene = null; w.events.push({ type: 'ENCOUNTER_RESOLVE', npcId: n.id, action: a, text, ai });
  idle(w, n, a === 'help' && !o.give ? 0 : 1.2);
  if (w.missions.length) {
    if (n.id === 'nani' || n.id === 'nana') setFlag(w, 'M02', n.id);
    if (a === 'congratulate') complete(w, 'M03', BAL.mission.couple);
    if (a === 'goodbye') setFlag(w, 'M06', n.id);
    if (a === 'invite') { invite(w, n.id); if (n.id === 'neel') finishQuest(w, 'photohelp'); }
    if (a === 'remind') { n.replanAt = 0; n.goal.type = 'idle'; }
    if (a === 'photo') { if (photoReady(w)) takePhoto(w); }
    if (o.give === 'offer') offerPhoto(w); if (o.give?.startsWith('task:')) { const [, id, flag] = o.give.split(':'); setFlag(w, id, flag); }
    if (o.give?.startsWith('send:')) { w.helped = true; invite(w, o.give.slice(5)); w.events.push({ type: 'WORLD_EVENT', id: 'help', text: T(w, `${n.profile.name} is sending ${o.give.slice(5) === 'dad' ? 'Papa' : 'Riya'} to the stage.`, `${n.profile.name}: "${o.give.slice(5) === 'dad' ? 'Papa' : 'Riya'} ko abhi stage par bhejte hain!"`), from: n.id, tone: 'good' }); }
    if (o.give === 'toy') { w.carrying.toy = false; finishQuest(w, 'toy'); } if (o.give === 'phone') { w.carrying.phone = false; finishQuest(w, 'phone'); } if (o.give === 'chai') { w.carrying.tea = false; finishQuest(w, 'chai'); } if (o.give === 'joota') { w.carrying.joota = false; finishQuest(w, 'joota'); }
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
    for (const m of w.missions) { const t = open(w, m.id) ? task(m.id) : undefined; if (!t) continue;
      for (const s of openSpots(m)) spot(`${m.id}:${s.flag}`, s, t.label, tr(w, t.act!), () => timed(w, m.id, tr(w, t.doing!), t.secs ?? 1, () => setFlag(w, m.id, s.flag)), .6);
      if (t.end?.at && readyToEnd(m)) spot(m.id + ':end', { x: t.end.at[0], z: t.end.at[1] }, t.end.label, tr(w, t.end.act), () => timed(w, m.id, tr(w, t.end!.doing!), t.end!.secs ?? 1, () => setFlag(w, m.id, 'end')), .6); }
    if (w.carrying.gift && open(w, 'M01')) spot('gift', ANCHORS.gift, cur.counter, T(w, 'Hand over the gift', 'Shagun do'), () => timed(w, 'gift', T(w, 'Handing over the gift', 'Shagun likhwa rahe hain'), BAL.mission.gift, () => { w.carrying.gift = false; complete(w, 'M01', BAL.mission.giftR); }), .6);
    if (open(w, 'M05') && !w.carrying.plate) spot('plate', ANCHORS.buffet, 'Buffet', w.dinnerOpen ? T(w, 'Fill a plate', 'Plate bharo') : T(w, 'Maharaj ji is still setting up', 'Maharaj ji abhi khaana laga rahe hain'), () => w.dinnerOpen && timed(w, 'plate', T(w, 'Filling your plate', 'Paneer, dal, naan... ek aur naan'), BAL.dinner.plate, () => { w.carrying.plate = true; M(w, 'M05').state = 'active'; gain(w, 'plate'); }), .6);
    if (w.carrying.plate) for (const e of EATING) spot('eat', e, 'Table', T(w, 'Eat dinner', 'Khaana khao'), () => timed(w, 'eat', T(w, 'Eating in peace', 'Shaanti se khaana kha rahe hain'), BAL.dinner.eat, () => { w.carrying.plate = false; changeEnergy(w, BAL.dinner.energy); complete(w, 'M05', BAL.mission.dinnerR); }), .6);
    if (dist(p, ANCHORS.exit) <= BAL.move.interact) { const miss = missing(w); L.push({ key: 'exit', name: 'Gate', label: miss.length ? T(w, `Not yet: ${miss[0]}${miss.length > 1 ? ` and ${miss.length - 1} more` : ''}`, `Abhi nahi! ${miss[0]}${miss.length > 1 ? ` aur ${miss.length - 1} kaam baaki` : ''}`) : T(w, 'Leave the wedding', 'Shaadi se niklo'), ...ANCHORS.exit, dist: 0, rank: allDone(w) ? -1 : 1.2, run: () => { const x = missing(w); if (x.length) w.events.push({ type: 'WORLD_EVENT', id: 'denied', text: T(w, `You can't leave yet. ${x.join(', ')}.`, `Aise kaise jaoge? Baaki hai: ${x.join(', ')}.`), tone: 'bad' }); else finish(w, true, 'left'); } }); }
    const toy = quest(w, 'toy'); if (toy && !w.carrying.toy) spot('toy', toy.spot!, 'Haathi', T(w, 'Pick up the elephant', 'Haathi uthao'), () => timed(w, 'toy', T(w, 'Picking it up', 'Utha rahe hain'), 1, () => { w.carrying.toy = true; gain(w, 'toy'); }), .5);
    const ph = quest(w, 'phone'); if (ph && !w.carrying.phone) spot('phone', ph.spot!, T(w, 'A buzzing phone', 'Bajta hua phone'), T(w, 'Pick up the phone', 'Phone uthao'), () => timed(w, 'phone', T(w, 'Picking it up', 'Utha rahe hain'), 1, () => { w.carrying.phone = true; gain(w, 'phone'); }), .5);
    if (quest(w, 'chai') && !w.carrying.tea) spot('tea', ANCHORS.chai, 'Chai cart', T(w, 'Get a chai for Nana', 'Nana ke liye chai lo'), () => timed(w, 'tea', T(w, 'Pouring', 'Chai chhan rahi hai'), 1, () => { w.carrying.tea = true; gain(w, 'tea'); }), .5);
    const jo = quest(w, 'joota'); if (jo && !w.carrying.joota) spot('joota', jo.spot!, cur.steal.label, tr(w, cur.steal.act), () => timed(w, 'joota', tr(w, cur.steal.doing), 1.5, () => { w.carrying.joota = true; gain(w, 'joota'); }), .5);
    if (quest(w, 'mehndi')) spot('mehndi', ANCHORS.mehndi, cur.craft.label, tr(w, cur.craft.act), () => timed(w, 'mehndi', tr(w, cur.craft.doing), 4, () => finishQuest(w, 'mehndi')), .8);
    if (quest(w, 'phool')) spot('phool', ANCHORS.mandap, cur.shower.label, tr(w, cur.shower.act), () => timed(w, 'phool', tr(w, cur.shower.doing), 2, () => { w.events.push({ type: 'SHOWER' }); finishQuest(w, 'phool'); }), .8);
  }
  if (w.taken.chai < BAL.items.chai.limit && room) spot('chai', ANCHORS.chai, 'Chai cart', T(w, `Take a chai (${BAL.items.chai.limit - w.taken.chai} left)`, `Ek cutting chai lo (${BAL.items.chai.limit - w.taken.chai} baaki)`), () => timed(w, 'chai', T(w, 'Pouring', 'Chai chhan rahi hai'), 1, () => { w.taken.chai++; p.slots.push('chai'); gain(w, 'chai'); }));
  if (w.taken.sweets < BAL.items.sweets.limit && room) spot('sweets', ANCHORS.sweets, 'Mithai', T(w, 'Take a ladoo', 'Ladoo uthao'), () => timed(w, 'sweets', T(w, 'Choosing the big one', 'Sabse bada wala dhoondh rahe hain'), 1, () => { w.taken.sweets++; p.slots.push('sweets'); gain(w, 'sweets'); }));
  if (w.taken.golgappa < BAL.items.golgappa.limit && p.energy < 100) spot('golgappa', ANCHORS.golgappa, 'Golgappa', T(w, `Eat golgappe (+${BAL.items.golgappa.energy} battery)`, `Golgappe khao (+${BAL.items.golgappa.energy} battery)`), () => timed(w, 'eat', T(w, 'One more, extra spicy', 'Bhaiya, ek aur! Teekha!'), BAL.items.golgappa.use, () => { w.taken.golgappa++; changeEnergy(w, BAL.items.golgappa.energy); gain(w, 'golgappa'); }));
  if (!p.earbuds) spot('earbuds', ANCHORS.earbuds, T(w, 'Your earbuds', 'Tumhare earbuds'), T(w, 'Pick up (better garden breaks)', 'Uthao (garden mein zyada aaram)'), () => timed(w, 'earbuds', T(w, 'Picking them up', 'Utha rahe hain'), 1, () => { p.earbuds = true; gain(w, 'earbuds'); }));
  for (const n of w.npcs) { const d = dist(p, n); if (d <= BAL.move.interact && lineOfSight(p, n)) { const t = wantsTalk(w, n); L.push({ key: n.id, npcId: n.id, name: n.profile.name, label: w.hail?.npcId === n.id ? T(w, 'Answer', 'Jawab do') : t ?? T(w, 'Talk', 'Baat karo'), x: n.x, z: n.z, dist: d, rank: d - (w.hail?.npcId === n.id ? 2 : t ? .7 : 0), run: () => startEncounter(w, n, w.hail?.npcId === n.id) }); } }
  return L.sort((a, b) => a.rank - b.rank);
}
function wantsTalk(w: World, n: Npc): string | null {
  if (w.missions.length) { const j = jobFor(w, n); if (j) return j.act; }
  if (!w.missions.length) return w.duties.some(d => d.npcId === n.id) ? T(w, 'Say hello', 'Hello bolo') : null;
  if (open(w, 'M02') && M(w, 'M02').flags[n.id] === false) return T(w, 'Greet', 'Pair chhuo'); if (open(w, 'M03') && (n.id === 'bride' || n.id === 'groom')) return T(w, 'Congratulate', 'Badhai do'); if (open(w, 'M06') && M(w, 'M06').flags[n.id] === false) return T(w, 'Say goodbye', 'Bye bolo');
  if (open(w, 'M04')) { if (n.id === 'kabir' && photoReady(w)) return T(w, 'Take the photo', 'Photo khinchwao'); if (n.id === 'kabir' && M(w, 'M04').stage === 0) return T(w, 'Ask about the photo', 'Photo ke baare mein poochho'); if ((n.id === 'dad' || n.id === 'riya') && !n.invited && M(w, 'M04').stage > 0) return T(w, 'Invite to the photo', 'Photo ke liye bulao'); }
  if ((n.id === 'ish' && w.carrying.toy) || (n.id === 'arjun' && w.carrying.phone) || (n.id === 'nana' && w.carrying.tea) || (n.id === 'riya' && w.carrying.joota)) return T(w, 'Give', 'De do'); if (n.id === 'neel' && quest(w, 'photohelp') && !n.invited) return T(w, 'Invite to the photo', 'Photo ke liye bulao'); return null;
}
export function useSlot(w: World, i: number) {
  const it = w.player.slots[i] as ItemId | undefined; if (!it || w.action || w.encounter) return; const c = BAL.items[it];
  timed(w, 'use', it === 'chai' ? T(w, 'Sipping chai', 'Chai ki chuski') : T(w, 'Eating a ladoo', 'Ladoo kha rahe hain'), c.use, () => { const k = w.player.slots.indexOf(it); if (k < 0) return; w.player.slots.splice(k, 1); changeEnergy(w, c.energy); w.events.push({ type: 'ITEM_USE', item: it }); });
}
export { done };
