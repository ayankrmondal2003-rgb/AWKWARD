import { expect, it } from 'vitest';
import { hits } from '../src/game/core/collision';
import { zoneAt } from '../src/game/config/venue';
import { play } from './bot';
it('guests pick goals, change zones, talk to each other, approach, and never get stuck in furniture', () => {
  const goals = new Set<string>(), zones: Record<string, Set<string>> = {}; let chats = 0, approach = 0, worst = 0;
  play(42, 'afk', 'wedding', 2, w => { w.player.x = 15; w.player.z = 12.5; for (const n of w.npcs) { goals.add(n.goal.type); const z = zoneAt(n); if (z) (zones[n.id] ??= new Set()).add(z); if (n.fsm === 'perform' && n.partnerId) chats++; if (n.fsm === 'approach') approach++; if (hits(n.x, n.z, .2)) worst++; } });
  expect([...goals]).toEqual(expect.arrayContaining(['roam', 'socialize', 'eat', 'rest', 'dance', 'approach'])); expect(Object.values(zones).filter(z => z.size > 1).length).toBeGreaterThan(5); expect(chats).toBeGreaterThan(100); expect(approach).toBeGreaterThan(5); expect(worst).toBe(0);
}, 30000);
