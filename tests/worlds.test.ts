import { afterEach, describe, expect, it } from 'vitest';
import { scenesFor } from '../src/game/ai/memory';
import { PROFILES } from '../src/game/config/npcProfiles';
import { hairsOf, isHat, lookFor, outfitsOf, randomLook } from '../src/game/config/wardrobe';
import { THEMES, WORLD_IDS, applyWorld, cur, local } from '../src/game/config/worlds';
import { createWorld } from '../src/game/core/createWorld';
import { bestKey, defaults, sanitize } from '../src/game/systems/persistence';
import { STYLES, stepLen } from '../src/services/music';
import { play } from './bot';
afterEach(() => applyWorld('wedding'));
const LEAK = /\b(wedding|bride|groom|dulha|dulhan|baraat|mandap|jai ?mala|varmala|vidaai|pheras?|mehndi)\b/i;
describe.each(WORLD_IDS)('world: %s', id => {
  it('every guest has lines that fit the screen and never assume who the player is', () => {
    applyWorld(id); for (const p of PROFILES) { const sc = scenesFor(p.id); expect(sc.length, p.id).toBeGreaterThanOrEqual(2); for (const s of sc) for (const lang of [0, 1] as const) {
      const t = (x: [string, string]) => local(x[lang], lang); expect(t(s.line).length, t(s.line)).toBeLessThanOrEqual(90);
      for (const a of ['brief', 'long', 'boundary'] as const) { const [say, back] = s[a]; expect(t(say).length, t(say)).toBeLessThanOrEqual(64); expect(t(back).length, t(back)).toBeLessThanOrEqual(90); expect(t(say)).not.toMatch(/\b\w+(ta|ti|raha|rahi|unga|ungi) hoon\b|\b\w+(unga|ungi)\b/i); }
    } }
  });
  it.skipIf(id === 'wedding' || id === 'engagement')('nobody talks about a wedding', () => {
    applyWorld(id); const bad: string[] = []; for (const p of PROFILES) for (const s of scenesFor(p.id)) for (const lang of [0, 1] as const) for (const x of [s.line, ...s.brief, ...s.long, ...s.boundary]) { const t = local(x[lang], lang); if (LEAK.test(t)) bad.push(`${p.id}: ${t}`); }
    expect(bad).toEqual([]);
  });
  it('has its own clothes, hats and colours', () => {
    expect(outfitsOf(id).every(Boolean)).toBe(true); expect(outfitsOf(id).length).toBeGreaterThanOrEqual(4); expect(hairsOf(id).filter(h => isHat(h[0])).map(h => h[0]).sort()).toEqual([...THEMES[id].hats].sort());
    for (let i = 0; i < 20; i++) expect(THEMES[id].outfits).toContain(randomLook(id).outfit); expect(THEMES[id].outfits).toContain(lookFor({}, id).outfit);
  });
  it('can be won', () => { const w = play(7, 'polite', 'wedding', 2.5, undefined, 'easy', id); expect(w.world).toBe(id); expect(w.phase).toBe('won'); }, 60000);
});
describe('switching worlds', () => {
  it('goes back to the wedding exactly as it was', () => { const snap = () => JSON.stringify(PROFILES); applyWorld('wedding'); const a = snap(); applyWorld('birthday'); expect(snap()).not.toBe(a); expect(cur.id).toBe('birthday'); applyWorld('wedding'); expect(snap()).toBe(a); });
  it('worlds use different music', () => { expect(new Set(Object.values(STYLES).map(s => JSON.stringify(s.phrases))).size).toBe(5); for (const id of WORLD_IDS) expect(stepLen(true, id)).toBeLessThan(stepLen(false, id)); });
  it('tunes have notes that exist and stay inside their two bars', () => { for (const s of Object.values(STYLES)) { for (const p of s.song) if (p) expect(s.phrases[p]).toBeTruthy(); for (const p of Object.values(s.phrases)) for (const [at, d] of p) expect(at + d).toBeLessThanOrEqual(16); } });
  it('records are separate and a bad save falls back to the wedding', () => { expect(bestKey('speedrun', 'hard', 'diwali')).not.toBe(bestKey('speedrun', 'hard')); expect(sanitize({ version: 1, world: 'mars' }).world).toBe('wedding'); expect(sanitize({ ...defaults(), world: 'diwali' }).world).toBe('diwali'); expect(createWorld({ seed: 1, mode: 'wedding' }).world).toBe('wedding'); });
});
