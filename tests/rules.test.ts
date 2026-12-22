import { describe, expect, it } from 'vitest';
import { BAL } from '../src/game/config/balance';
import { ANCHORS, BLOCKS } from '../src/game/config/venue';
import { createWorld, sharedGrid, unreachable } from '../src/game/core/createWorld';
import { begin, tick } from '../src/game/core/tick';
import { dist, hits, lineOfSight, slide } from '../src/game/core/collision';
import { dailySeed, makeRng } from '../src/game/core/seededRandom';
import { findPath } from '../src/game/ai/pathfinding';
import { addSuspicion, canSee, perceive } from '../src/game/ai/perception';
import { stepHail } from '../src/game/ai/fsm';
import { gossip } from '../src/game/ai/memory';
import { changeEnergy, choose, closePolitely, costOf, interactables, optionsFor, resolve, startEncounter, stepEncounter, useSlot } from '../src/game/systems/interactions';
import { M, complete, invite, missing, offerPhoto, photoReady, setFlag } from '../src/game/systems/missions';
import { finish, scoreOf, tierOf } from '../src/game/systems/scoring';
import { adaptation, defaults, record, sanitize } from '../src/game/systems/persistence';
import { bestKey } from '../src/game/systems/persistence';
import { chugli } from '../src/game/systems/familyChat';
import { PROFILES } from '../src/game/config/npcProfiles';
import { SCENES } from '../src/game/config/scenes';
import type { Input, World } from '../src/game/core/types';
const still: Input = { mx: 0, mz: 0, sprint: false }, mk = (seed = 1): World => { const w = createWorld({ seed, mode: 'wedding' }); begin(w); return w; };
const run = (w: World, s: number, i: Input = still) => { for (let k = 0; k < Math.round(s / BAL.step); k++) tick(w, i); };
const opt = (w: World, id: string, a: any) => ({ action: a, label: '', tag: '', ...costOf(w.byId[id], a) });

describe('world', () => {
  it('every anchor, guest and item is reachable from spawn', () => expect(unreachable()).toEqual([]));
  it('has 20 distinct guests and six missions', () => { const w = mk(); expect(new Set(w.npcs.map(n => n.id)).size).toBe(20); expect(w.missions).toHaveLength(6); });
  it('player cannot leave the venue or enter furniture', () => { const r = makeRng(3), p = { ...ANCHORS.spawn }; for (let i = 0; i < 6000; i++) { const a = r() * 6.28; for (let k = 0; k < 4; k++) slide(p, Math.cos(a) * .17, Math.sin(a) * .17); expect(hits(p.x, p.z)).toBe(false); } });
  it('A* never cuts corners or crosses blocked cells', () => { const g = sharedGrid(), path = findPath(g, ANCHORS.spawn, ANCHORS.garden)!; let q = path[0]; for (const p of path) { expect(g.blocked[Math.floor(p.z * 2) * g.w + Math.floor(p.x * 2)]).toBe(0); expect(dist(p, q)).toBeLessThan(.72); q = p; } });
  it('same seed, same evening; daily seed is per date', () => { const a = mk(9), b = mk(9); run(a, 60); run(b, 60); expect(a.npcs.map(n => [n.x, n.z, n.goal.type])).toEqual(b.npcs.map(n => [n.x, n.z, n.goal.type])); expect(a.quests).toEqual(b.quests); expect(dailySeed(new Date(2026, 11, 22))).toBe(dailySeed(new Date(2026, 11, 22, 23))); expect(dailySeed(new Date(2026, 11, 22))).not.toBe(dailySeed(new Date(2026, 11, 23))); });
});
describe('perception', () => {
  it('uses range, field of view and occlusion', () => { const w = mk(), n = w.byId.meera; n.x = 5; n.z = 9.6; n.facing = 0; expect(lineOfSight(n, { x: 7.5, z: 9.6 })).toBe(true); expect(canSee(n, { x: 7.5, z: 9.6 })).toBe(true); expect(canSee(n, { x: 10.5, z: 9.8 })).toBe(false); expect(canSee(n, { x: 2.6, z: 9.8 })).toBe(false); n.x = 12; expect(canSee(n, { x: 20.5, z: 9.6 })).toBe(false); });
  it('walking past costs nothing; sprinting in view does, capped at 12', () => {
    const w = mk(), n = w.byId.sona; n.x = 14; n.z = 12; n.facing = 0; w.player.x = 16; w.player.z = 12; w.player.moving = true; for (let i = 0; i < 20; i++) perceive(w, n, .2); expect(n.suspicion).toBe(0);
    w.player.sprinting = true; w.player.sprintId = 1; for (let i = 0; i < 60; i++) perceive(w, n, .2); expect(n.suspicion).toBeCloseTo(12, 5); expect(w.byId.nani.suspicion).toBe(0);
  });
  it('decays only after four quiet seconds', () => { const w = mk(), n = w.byId.sona; n.x = 28; n.z = 2; n.facing = 0; addSuspicion(w, n, 40); perceive(w, n, .2); expect(n.suspicion).toBe(40); w.elapsed = 5; for (let i = 0; i < 5; i++) perceive(w, n, .2); expect(n.suspicion).toBeCloseTo(38, 5); });
  it('gossip adds 5, never above 40, and keeps its source', () => { const w = mk(), a = w.byId.meera, b = w.byId.dev; a.memory.push({ type: 'ignored', t: 1, source: 'self' }); b.suspicion = 38; w.elapsed = 30; expect(gossip(w, a, b)).toBe(true); expect(b.suspicion).toBe(40); expect(b.memory.at(-1)).toMatchObject({ type: 'gossip', source: 'meera' }); expect(gossip(w, a, b)).toBe(false); });
});
describe('conversations', () => {
  it('charges the listed costs once, with persona modifiers', () => {
    const w = mk(); expect(costOf(w.byId.meera, 'long').e).toBe(16); expect(costOf(w.byId.riya, 'long').e).toBe(8); expect(costOf(w.byId.nani, 'brief').r).toBe(5);
    startEncounter(w, w.byId.neel, false); const i = w.encounter!.options.findIndex(o => o.action === 'brief'); choose(w, i); choose(w, 0); stepEncounter(w, 1); expect(w.player.energy).toBe(100); stepEncounter(w, 1.1); expect(w.player.energy).toBe(96); expect(w.player.reputation).toBe(63); stepEncounter(w, 5); expect(w.player.energy).toBe(96);
  });
  it('always offers 3-4 choices including a boundary', () => { for (const n of mk().npcs) { const w = mk(); startEncounter(w, w.byId[n.id], false); const o = w.encounter!.options; expect(o.length).toBeGreaterThanOrEqual(3); expect(o.length).toBeLessThanOrEqual(4); expect(o.some(x => x.action === 'boundary')).toBe(true); } });
  it('cannot farm reputation', () => { const w = mk(), n = w.byId.neel; for (let i = 0; i < 40; i++) { w.elapsed += 3; w.player.energy = 100; resolve(w, n, opt(w, 'neel', 'long')); } expect(w.player.reputation).toBe(72); });
  it('boundary lowers suspicion, costs no reputation, holds 20 s', () => { const w = mk(), n = w.byId.meera; n.suspicion = 50; w.elapsed = 10; resolve(w, n, opt(w, 'meera', 'boundary')); expect(n.suspicion).toBe(38); expect(w.player.reputation).toBe(60); expect(n.cooldownUntil).toBe(30); });
  it('ignoring an explicit greeting is applied once, to that guest only', () => { const w = mk(), n = w.byId.meera; n.fsm = 'hail'; w.hail = { npcId: 'meera', t: 0 }; for (let i = 0; i < 300; i++) stepHail(w, .1); expect(n.suspicion).toBe(18); expect(w.player.reputation).toBe(56); expect(w.stats.ignored).toBe(1); expect(w.byId.dev.suspicion).toBe(0); });
  it('Esc is a respectful exit from greeting and dialogue', () => { const w = mk(); w.hail = { npcId: 'meera', t: 0 }; closePolitely(w); expect(w.hail).toBeNull(); expect(w.stats.boundaries.has('meera')).toBe(true); expect(w.player.reputation).toBe(60); startEncounter(w, w.byId.dev, true); closePolitely(w); expect(w.encounter!.options[w.encounter!.selected].action).toBe('boundary'); });
  it('bad AI text provider cannot change costs', () => { const w = mk(); w.textProvider = () => ({ line: 'x', reactions: { brief: 'y' } }); startEncounter(w, w.byId.neel, false); expect(w.encounter!.ai).toBe(true); expect(w.encounter!.options.find(o => o.action === 'brief')).toMatchObject({ e: 4, r: 3, s: -10 }); });
});
describe('missions', () => {
  it('goodbye unlocks only after M01-M05, rewards never repeat', () => { const w = mk(); expect(complete(w, 'M06', 6)).toBe(false); for (const m of ['M01', 'M02', 'M03', 'M04']) complete(w, m, 0); expect(M(w, 'M06').state).toBe('locked'); complete(w, 'M05', 4); expect(M(w, 'M06').state).toBe('available'); expect(complete(w, 'M05', 4)).toBe(false); expect(w.player.reputation).toBe(64); setFlag(w, 'M06', 'mom'); expect(M(w, 'M06').state).toBe('active'); setFlag(w, 'M06', 'dad'); expect(M(w, 'M06').state).toBe('completed'); });
  it('photo guests physically walk to the stage', () => { const w = mk(4); w.byId.dad.x = 26; w.byId.dad.z = 13; expect(optionsFor(w, w.byId.dad).some(o => o.action === 'invite')).toBe(false); offerPhoto(w); expect(optionsFor(w, w.byId.dad)[0].action).toBe('invite'); invite(w, 'dad'); invite(w, 'riya'); expect(photoReady(w)).toBe(false); let last = { x: w.byId.dad.x, z: w.byId.dad.z }, jump = 0; for (let i = 0; i < 30 * 28; i++) { tick(w, still); jump = Math.max(jump, dist(last, w.byId.dad)); last = { x: w.byId.dad.x, z: w.byId.dad.z }; } expect(photoReady(w)).toBe(true); expect(jump).toBeLessThan(.3); });
  it('gate explains what is missing, including the reputation gate', () => { const w = mk(); w.player.x = ANCHORS.exit.x; w.player.z = ANCHORS.exit.z - .4; interactables(w).find(i => i.key === 'exit')!.run(); expect(w.phase).toBe('playing'); expect(missing(w)).toHaveLength(6); for (const m of w.missions) { m.state = 'completed'; } w.player.reputation = 39; expect(missing(w)[0]).toContain('Repair relationships first'); interactables(w).find(i => i.key === 'exit')!.run(); expect(w.phase).toBe('playing'); w.player.reputation = 40; interactables(w)[0].run(); expect(w.phase).toBe('won'); });
});
describe('phone, chugli and difficulty', () => {
  const chats = (w: World) => w.events.filter(e => e.type === 'CHAT') as { from: string; text: string }[];
  it('ignoring someone lands in the family group, and one sorry fixes it once', () => {
    const w = createWorld({ seed: 3, mode: 'wedding', lang: 'hinglish', name: 'Chintu' }); begin(w); w.npcs.forEach(n => n.cooldownUntil = 1e9); w.hail = { npcId: 'meera', t: 0 }; run(w, 4.1); expect(chats(w)[0].from).toBe('meera'); expect(chats(w)[0].text).toContain('Chintu'); run(w, 3); expect(chats(w).length).toBe(2);
    const r = w.player.reputation; tick(w, { ...still, sorry: true }); expect(w.player.reputation).toBe(r + 2); tick(w, { ...still, sorry: true }); expect(w.player.reputation).toBe(r + 2); run(w, 2); expect(chats(w).filter(c => c.from === 'meera').length).toBe(2);
  });
  it('a quick look at the phone is free, staring costs reputation, putting it away stops it', () => {
    const w = mk(); w.npcs.forEach(n => n.cooldownUntil = 1e9); const ph = { ...still, phone: true }; run(w, 6.5, ph); expect(w.player.reputation).toBe(60); run(w, 6, ph); const r = w.player.reputation; expect(r).toBeLessThan(59); expect(r).toBeGreaterThan(54); expect(chats(w).length).toBe(1); run(w, 5); expect(w.player.reputation).toBe(r); expect(w.player.phone).toBe(false);
  });
  it('difficulty changes time, patience and the exit bar; daily is the same for everyone', () => {
    const [e, m, h] = (['easy', 'medium', 'hard'] as const).map(diff => createWorld({ seed: 1, mode: 'wedding', diff })); expect(e.remaining).toBeGreaterThan(m.remaining); expect(h.remaining).toBeLessThan(m.remaining); expect(m.remaining).toBe(300); expect([e.d.exit, m.d.exit, h.d.exit]).toEqual([30, 40, 60]); expect(createWorld({ seed: 1, mode: 'daily', diff: 'hard' }).diff).toBe('medium');
    expect(optionsFor(h, h.byId.meera).find(o => o.action === 'long')!.e).toBeGreaterThan(optionsFor(m, m.byId.meera).find(o => o.action === 'long')!.e);
  });
  it('bests are separate per difficulty and looks survive a save', () => {
    const s = defaults(), w = createWorld({ seed: 1, mode: 'speedrun', diff: 'hard' }); begin(w); w.elapsed = 90; finish(w, true, 'left'); expect(record(s, w, '2026-12-22')).toBe(true); expect(s.bestTime).toBeNull(); expect(s.best[bestKey('speedrun', 'hard')]).toBe(90);
    s.looks.wedding = { outfit: 'saree', main: '#123456', trim: '#ffffff', skin: '#7D4B2C', hair: 'braid', hairC: '#20130F', bottom: '#33303F', scale: 1.08, wide: 1, glasses: true }; s.name = 'Chintu'; const t = sanitize(JSON.parse(JSON.stringify(s))); expect(t.looks).toEqual(s.looks); expect(t.name).toBe('Chintu'); expect(t.best['speedrun:hard']).toBe(90);
    expect(sanitize({ version: 1, name: '<img src=x>', look: { outfit: 'spacesuit', main: 'red;}', scale: 99 } })).toMatchObject({ name: 'img srcx', looks: { wedding: { outfit: 'kurta', main: '#14A38B', scale: 1 } } });
  });
  it('chugli never comes from the person being talked about twice in one go', () => { for (let i = 0; i < 9; i++) { const w = mk(i); chugli(w, w.byId.dev); chugli(w, w.byId.dev); expect(w.chatQueue.every(c => c.from !== 'dev')).toBe(true); } });
});
describe('dialogue scenes', () => {
  it('every guest has scenes that fit the screen and never assume who the player is', () => {
    for (const p of PROFILES) { expect(SCENES[p.id]?.length, p.id).toBeGreaterThanOrEqual(2); for (const s of SCENES[p.id]) for (const lang of [0, 1]) {
      expect(s.line[lang].length, s.line[lang]).toBeLessThanOrEqual(90); for (const a of ['brief', 'long', 'boundary'] as const) { const [say, back] = s[a]; expect(say[lang].length, say[lang]).toBeLessThanOrEqual(64); expect(back[lang].length, back[lang]).toBeLessThanOrEqual(90); expect(say[lang]).not.toMatch(/\b\w+(ta|ti|raha|rahi|unga|ungi) hoon\b|\b\w+(unga|ungi)\b/i); }
    } }
  });
  it('answers match the question, the comeback matches the answer, and a long chat leaks', () => {
    const w = createWorld({ seed: 4, mode: 'wedding', lang: 'hinglish', name: 'Chintu' }); begin(w); const n = w.byId.meera; w.npcs.forEach(x => x.cooldownUntil = 1e9); startEncounter(w, n, false); const s = SCENES.meera.find(s => s.line[1] === w.encounter!.line)!; expect(s).toBeTruthy();
    const o = w.encounter!.options.find(o => o.action === 'long')!; expect(o.label).toBe(s.long[0][1]); const rep = w.player.reputation; w.encounter = null; resolve(w, n, o); expect(n.bubble!.text).toBe(s.long[1][1]); const after = w.player.reputation; run(w, 8); expect(w.events.some(e => e.type === 'CHAT' && (e as any).from === 'meera')).toBe(true); expect(w.player.reputation).toBe(after); expect(after).toBeGreaterThan(rep);
  });
  it('a guest does not repeat a line in four chats', () => { const w = mk(2), n = w.byId.dev, seen = new Set<string>(); for (let i = 0; i < 4; i++) { startEncounter(w, n, false); seen.add(w.encounter!.line); const o = w.encounter!.options.find(o => o.action === 'brief')!; w.encounter = null; resolve(w, n, o); } expect(seen.size).toBe(4); });
});
describe('shaadi rituals', () => {
  const act = (w: World, key: string, at: { x: number; z: number }) => { w.player.x = at.x; w.player.z = at.z; const i = interactables(w).find(i => i.key === key); expect(i, key).toBeTruthy(); i!.run(); w.npcs.forEach(n => n.cooldownUntil = 1e9); run(w, 4.2); };
  const only = (id: any, spot?: any) => { const w = mk(); w.quests = [{ id, title: id, stage: 0, progress: 0, state: 'active', spot }]; return w; };
  it('joota chupai: steal the shoes, then hand them to Riya', () => { const w = only('joota', { x: 40, z: 7 }); act(w, 'joota', { x: 40, z: 7 }); expect(w.carrying.joota).toBe(true); const o = optionsFor(w, w.byId.riya).find(o => o.give === 'joota')!; resolve(w, w.byId.riya, o); expect(w.carrying.joota).toBe(false); expect(w.quests[0].state).toBe('completed'); });
  it('mehndi and petals finish on the spot', () => { for (const [id, at] of [['mehndi', ANCHORS.mehndi], ['phool', ANCHORS.mandap]] as const) { const w = only(id); act(w, id, at); expect(w.quests[0].state).toBe('completed'); } });
  it('golgappe are limited to two', () => { const w = mk(); w.player.energy = 40; for (let i = 0; i < 2; i++) act(w, 'golgappa', ANCHORS.golgappa); expect(w.taken.golgappa).toBe(2); expect(interactables(w).some(i => i.key === 'golgappa')).toBe(false); });
  it('every run offers one ritual and one favour near the hall', () => { for (let s = 1; s < 20; s++) { const q = mk(s).quests.map(q => q.id); expect(q).toHaveLength(2); expect(['joota', 'mehndi', 'phool']).toContain(q[0]); } });
  it('elders bless you in Hinglish', () => { const w = createWorld({ seed: 1, mode: 'wedding', lang: 'hinglish' }); begin(w); expect(optionsFor(w, w.byId.nani)[0].label).toContain('Pranam'); expect(w.missions[1].title).toBe('Nana-Nani ka aashirwad lo'); });
});
describe('meters and endings', () => {
  it('clamps energy', () => { const w = mk(); changeEnergy(w, 50); expect(w.player.energy).toBe(100); changeEnergy(w, -500); expect(w.player.energy).toBe(0); });
  it('garden warms up for 2 s and stops at +40', () => { const w = mk(); w.npcs.forEach(n => n.cooldownUntil = 1e9); w.player.x = 26; w.player.z = 13; w.player.energy = 30; run(w, 1.9); expect(w.player.energy).toBeCloseTo(30, 1); run(w, 60); expect(w.player.energy).toBeCloseTo(70, 0); });
  it('items are limited and consumed only on completion', () => { const w = mk(); w.player.slots = ['chai']; w.player.energy = 50; useSlot(w, 0); run(w, 1); tick(w, { ...still, cancel: true }); expect(w.player.slots).toEqual(['chai']); useSlot(w, 0); run(w, 2.1); expect(w.player.slots).toEqual([]); expect(w.player.energy).toBeCloseTo(62, 0); w.taken.chai = 2; w.player.x = ANCHORS.chai.x; w.player.z = ANCHORS.chai.z; expect(interactables(w).some(i => i.key === 'chai')).toBe(false); });
  it('zero energy and zero time each end the run once', () => { const a = mk(); a.player.energy = .0001; a.player.x = 15; a.player.z = 12; tick(a, still); expect(a.result).toMatchObject({ won: false, reason: 'energy' }); const r = a.result; finish(a, true, 'left'); expect(a.result).toBe(r); const b = mk(); b.remaining = .01; tick(b, still); expect(b.result!.reason).toBe('time'); const t = b.elapsed; tick(b, still); expect(b.elapsed).toBe(t); });
  it('score formula and tiers', () => { expect(scoreOf(6, 2, 70, 90, 100)).toBe(1200 + 200 + 800 + 200); expect([2400, 2399, 2099, 1749].map(tierOf)).toEqual(['S', 'A', 'B', 'C']); });
});
describe('save', () => {
  it('survives garbage', () => { for (const x of [null, 5, 'x', [], { version: 9 }, { version: 1, settings: { music: 'loud', quality: 7 }, best: { wedding: NaN }, memory: [1] }]) expect(sanitize(x)).toEqual(defaults()); expect(sanitize({ version: 1, settings: { music: 99 } }).settings.music).toBe(1); });
  it('keeps scores per mode and bounds adaptation', () => { const s = defaults(), w = mk(); w.missions.forEach(m => m.state = 'completed'); finish(w, true, 'left'); expect(record(s, w, '2026-12-22')).toBe(true); expect(s.best.wedding).toBe(w.result!.score); expect(s.best.daily).toBeUndefined(); s.memory = { meera: { ignored: 10, boundary: 0, long: 0 }, dev: { ignored: 10, boundary: 0, long: 0 } }; expect(adaptation(s, 'wedding').curiosityBias).toBe(.08); expect(adaptation(s, 'daily').curiosityBias).toBe(0); expect(sanitize(JSON.parse(JSON.stringify(s))).best).toEqual(s.best); });
  it('furniture list is sane', () => { for (const b of BLOCKS) { expect(b.w).toBeGreaterThan(0); expect(b.d).toBeGreaterThan(0); } });
});
