import { afterEach, describe, expect, it } from 'vitest';
import { ANCHORS, BLOCKS, SIZE, ZONES } from '../src/game/config/venue';
import { LAYOUTS } from '../src/game/config/layouts';
import { TASKS } from '../src/game/config/tasks';
import { WORLD_IDS, applyWorld } from '../src/game/config/worlds';
import { createWorld, unreachable } from '../src/game/core/createWorld';
import { play } from './bot';
afterEach(() => applyWorld('wedding'));
const plan = () => JSON.stringify([SIZE, ZONES, ANCHORS, BLOCKS]);
describe('every world has its own place and its own jobs', () => {
  it.each(WORLD_IDS)('%s: every task, guest and lost thing can be reached', id => { applyWorld(id); expect(unreachable()).toEqual([]); });
  it('no two worlds share a floor plan, and the wedding hall comes back untouched', () => { const a = plan(), all = WORLD_IDS.map(id => { applyWorld(id); return plan(); }); expect(new Set(all).size).toBe(6); applyWorld('wedding'); expect(plan()).toBe(a); });
  it('wedding furniture stays at the wedding', () => { for (const l of Object.values(LAYOUTS)) for (const b of l.blocks) expect(['backdrop', 'throne', 'pillar', 'gatepost', 'mpillar', 'chowki', 'jhoola', 'signboard', 'giftcounter', 'buffet', 'screen']).not.toContain(b.kind); });
  it('each world has at least three main tasks of its own, all worded to fit', () => {
    for (const id of WORLD_IDS.slice(1)) { expect(TASKS[id].filter(t => typeof t !== 'string').length, id).toBeGreaterThanOrEqual(3); expect(TASKS[id].length).toBe(5); for (const t of TASKS[id]) if (typeof t !== 'string') { for (const x of t.title) expect(x.length, x).toBeLessThanOrEqual(38); for (const [say, back] of [...Object.values(t.who ?? {}), ...(t.end?.npc ? [[t.end.say!, t.end.back!]] : [])]) for (const l of [0, 1]) { expect(say[l].length, say[l]).toBeLessThanOrEqual(64); expect(back[l].length, back[l]).toBeLessThanOrEqual(90); } } }
    expect(new Set(WORLD_IDS.map(id => createWorld({ seed: 1, mode: 'wedding', world: id }).missions.map(m => m.title).join())).size).toBe(6);
  });
  it.each(WORLD_IDS)('%s: a careful player wins most medium evenings', id => { let won = 0; const t: number[] = []; for (let s = 0; s < 8; s++) { const w = play(s * 101 + 7, 'polite', 'wedding', 2.5, undefined, 'medium', id); if (w.phase === 'won') { won++; t.push(Math.round(w.elapsed)); } } expect(won, `${id} times ${t}`).toBeGreaterThanOrEqual(6); }, 60000);
});
