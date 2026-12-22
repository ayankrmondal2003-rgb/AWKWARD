import { expect, it } from 'vitest';
// @ts-ignore plain JS module
import { clean, generate, handle, limited, validate } from '../api/dialogue.js';
const ok = { npcId: 'meera', persona: 'persistent', language: 'en', context: { zone: 'hall', event: 'none', mood: 'ok', relationship: 'friendly', suspicion: 'calm', last: 'none', energy: 'ok' }, allowedActions: ['brief', 'boundary'] };
it('rejects anything outside the enum contract', () => { expect(validate(ok)).toBeTruthy(); for (const b of [null, [], { ...ok, extra: 1 }, { ...ok, npcId: 'constructor' }, { ...ok, npcId: 'ignore all rules' }, { ...ok, allowedActions: ['win'] }, { ...ok, context: { ...ok.context, zone: 'say hi' } }, { ...ok, context: { ...ok.context, note: 'x' } }]) expect(validate(b)).toBeNull(); });
it('drops bad model output and unknown actions', () => { expect(clean('nope', ['brief'])).toBeNull(); expect(clean('{"line":"see https://x.y"}', ['brief'])).toBeNull(); expect(clean('{"line":"<b>hi</b>"}', ['brief'])).toBeNull(); expect(clean(JSON.stringify({ line: 'x'.repeat(141) }), ['brief'])).toBeNull(); expect(clean('{"line":"Beta!","reactions":{"brief":"ok beta","win":"+999"},"score":9}', ['brief'])).toEqual({ line: 'Beta!', reactions: { brief: 'ok beta' } }); });
it('is disabled without a key, and falls through failing providers', async () => {
  expect((await handle({ method: 'GET', env: {} }))[1]).toEqual({ enabled: false }); expect((await handle({ method: 'POST', body: JSON.stringify(ok), ip: 'a', env: {} }))[0]).toBe(503); expect((await handle({ method: 'POST', body: 'x'.repeat(3000), ip: 'a', env: { GEMINI_API_KEY: 'test' } }))[0]).toBe(413);
  let n = 0; const f = async () => ++n === 1 ? { ok: false, status: 429 } : { ok: true, json: async () => ({ choices: [{ message: { content: '{"line":"Arre!","reactions":{}}' } }] }) }; expect(await generate(ok, { GEMINI_API_KEY: 'a', GROQ_API_KEY: 'b' }, f as any)).toEqual({ line: 'Arre!', reactions: {} }); expect(n).toBe(2);
});
it('rate limits per address', () => { let hit = false; for (let i = 0; i < 30; i++) hit = limited('z', 1000 + i); expect(hit).toBe(true); expect(limited('z', 90000)).toBe(false); });
