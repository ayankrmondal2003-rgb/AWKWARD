// Optional flavour text. POST a small enum-only context, get one line plus reactions.
// The model never sees free text from players and never decides costs or outcomes.
const PROVIDERS = [
  { key: 'GEMINI_API_KEY', model: 'GEMINI_MODEL', def: 'gemini-3.5-flash-lite', url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions' },
  { key: 'GROQ_API_KEY', model: 'GROQ_MODEL', def: 'openai/gpt-oss-20b', url: 'https://api.groq.com/openai/v1/chat/completions', extra: { reasoning_effort: 'low' } },
  { key: 'CEREBRAS_API_KEY', model: 'CEREBRAS_MODEL', def: 'gpt-oss-120b', url: 'https://api.cerebras.ai/v1/chat/completions' },
  { key: 'MISTRAL_API_KEY', model: 'MISTRAL_MODEL', def: 'mistral-small-latest', url: 'https://api.mistral.ai/v1/chat/completions' },
  { key: 'OPENROUTER_API_KEY', model: 'OPENROUTER_MODEL', def: '', url: 'https://openrouter.ai/api/v1/chat/completions' },
];
const CAST = {
  mom: 'Mummy (Asha), the player\'s mother, tracks everyone\'s checklist', dad: 'Papa (Raj), calm, dry humour', nani: 'Nani, affectionate grandmother, always asks about food', nana: 'Nana, grandfather, loves chai', riya: 'Riya, cool cousin, on the player\'s side', arjun: 'Arjun, cousin who keeps losing his phone',
  meera: 'Meera Aunty, endlessly curious family friend, warm but persistent', dev: 'Dev Uncle, Dad\'s old colleague, loves career advice', sona: 'Sona Aunty, kind neighbour', kabir: 'Kabir, wedding photographer, always wants one last photo', bride: 'Anika, the bride, tired and happy', groom: 'Vikram, the groom, turban slipping', caterer: 'Maharaj ji, head halwai who guards the paneer', ish: 'Ish, seven-year-old cousin with no filter', neel: 'Neel, family friend who came for the food',
  phupha: 'Phupha ji, uncle who is theatrically offended about tiny things, harmless', pandit: 'Pandit ji, cheerful priest worried about the muhurat timing', shabnam: 'Shabnam Didi, chatty mehndi artist', raju: 'Raju Bhaiya, proud golgappa stall owner', dholi: 'Balwinder, loud and joyful dhol player',
};
const ENUM = {
  persona: ['supportive', 'neutral', 'persistent'], language: ['en', 'hinglish'], zone: ['stage', 'dining', 'lounge', 'hall', 'garden', 'gift', 'entry', 'mandap', 'mehndi', 'chaat', 'baraat', 'corridor'], event: ['none', 'dinner', 'dance'], mood: ['low', 'ok', 'happy'],
  relationship: ['distant', 'friendly', 'close'], suspicion: ['calm', 'curious', 'alert'], last: ['none', 'ignored', 'sprint', 'boundary', 'long', 'brief', 'gossip'], energy: ['low', 'ok'],
};
export const ACTIONS = ['brief', 'long', 'boundary', 'help', 'invite', 'remind', 'congratulate', 'goodbye', 'give', 'photo'];
const TOPICS = ['golgappe and paneer', 'career plans', 'the mandap decorations', 'the DJ and dhol', 'the late baraat', 'mehndi', 'joota chupai', 'old family stories', 'travel', 'sleep and phones', 'the next wedding', 'clothes for tonight', 'cricket', 'hobbies'];
const LAST = { none: 'You have not spoken to them tonight.', ignored: 'Earlier you called out and they walked past you.', sprint: 'You saw them running through the hall.', boundary: 'Earlier they politely asked for space, and you respect that: ask nothing personal.', long: 'You had a lovely long chat earlier.', brief: 'Earlier they gave you a very short answer.', gossip: 'Another guest told you they have been rushing around.' };

export function validate(b) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return null;
  const allowed = ['npcId', 'persona', 'language', 'context', 'allowedActions']; if (Object.keys(b).some(k => !allowed.includes(k))) return null;
  const c = b.context; if (!c || typeof c !== 'object' || !(Object.hasOwn(CAST, b.npcId)) || !ENUM.persona.includes(b.persona) || !ENUM.language.includes(b.language)) return null;
  const keys = ['zone', 'event', 'mood', 'relationship', 'suspicion', 'last', 'energy']; if (Object.keys(c).some(k => !keys.includes(k)) || keys.some(k => !ENUM[k].includes(c[k]))) return null;
  if (!Array.isArray(b.allowedActions) || !b.allowedActions.length || b.allowedActions.length > 4 || b.allowedActions.some(a => !ACTIONS.includes(a))) return null;
  return b;
}
export function clean(raw, actions) { // reject anything outside the contract
  let o; try { o = typeof raw === 'string' ? JSON.parse(raw.replace(/^```(?:json)?|```$/g, '').trim()) : raw; } catch { return null; }
  const ok = (s, n) => typeof s === 'string' && s.trim().length > 1 && s.length <= n && !/https?:|www\.|[<>{}`]/i.test(s); if (!o || !ok(o.line, 140)) return null;
  const reactions = {}; for (const a of actions) if (ok(o.reactions?.[a], 100)) reactions[a] = o.reactions[a].trim(); return { line: o.line.trim(), reactions };
}
function prompt(b) {
  const c = b.context, does = { brief: 'gives a quick polite answer', long: 'sits down for a proper chat', boundary: 'politely sets a boundary (accept it warmly)', help: 'redirects you to the food or asks a favour', invite: 'invites you to the family photo', remind: 'reminds you the photo is waiting', congratulate: 'congratulates you both', goodbye: 'says goodbye', give: 'gives you something you wanted', photo: 'says everyone is ready for the photo' };
  return [{ role: 'system', content: 'You write dialogue for a warm comedy game set at a fictional Indian wedding. You voice one guest speaking to the player (address them as "beta" or "you", never assume gender). Humour comes from busy families, never from mocking anyone. No slurs, sexual content, harassment, medical or financial advice, or humiliating questions about bodies, caste, religion, fertility or marriage pressure. No emoji, no em dashes. Reply with JSON only.' },
    { role: 'user', content: `Guest: ${CAST[b.npcId]}. Persona: ${b.persona}. Mood: ${c.mood}. Relationship: ${c.relationship}. Attention: ${c.suspicion}.\nPlace: ${c.zone}. ${c.event === 'none' ? '' : `Right now: ${c.event} has started.`} ${LAST[c.last]} ${c.energy === 'low' ? 'The player looks exhausted.' : ''}\nLanguage: ${b.language === 'hinglish' ? 'natural spoken Hinglish in Latin script, the way an Indian family really talks (arre, yaar, na, beta, haan ji); mostly Hindi words, no translations' : 'simple English with an occasional Hindi word'}.\nPossible topic: ${TOPICS[Math.floor(Math.random() * TOPICS.length)]}.\nReturn {"line": one funny, specific opening line, at most 110 characters, "reactions": {${b.allowedActions.map(a => `"${a}": your reply when the player ${does[a]}, at most 70 characters`).join(', ')}}}` }];
}
const configured = env => PROVIDERS.filter(p => env[p.key] && (env[p.model] || p.def)); let turn = 0; const cool = new Map();
export async function generate(b, env, fetcher = fetch) {
  const list = configured(env), n = list.length; turn++; // rotate so free quotas are shared
  for (let i = 0; i < Math.min(n, 3); i++) {
    const p = list[(turn + i) % n]; if ((cool.get(p.key) || 0) > Date.now()) continue;
    try {
      const r = await fetcher(p.url, { method: 'POST', signal: AbortSignal.timeout(4500), headers: { 'content-type': 'application/json', authorization: `Bearer ${env[p.key]}` }, body: JSON.stringify({ model: env[p.model] || p.def, messages: prompt(b), temperature: .95, max_tokens: 700, response_format: { type: 'json_object' }, ...p.extra }) });
      if (!r.ok) { cool.set(p.key, Date.now() + (r.status === 429 ? 60000 : 20000)); console.warn(`dialogue: ${p.key.split('_')[0]} returned ${r.status}`); continue; }
      const out = clean((await r.json()).choices?.[0]?.message?.content, b.allowedActions); if (out) return out;
    } catch (e) { cool.set(p.key, Date.now() + 10000); console.warn(`dialogue: ${p.key.split('_')[0]} ${e.name}`); }
  } return null;
}
const hits = new Map();
export function limited(ip, now = Date.now()) { const a = (hits.get(ip) || []).filter(t => now - t < 60000); a.push(now); hits.set(ip, a); if (hits.size > 5000) hits.clear(); return a.length > 24; }
/** @param {{method?: string, body?: any, ip?: string, env: any}} r */
export async function handle({ method, body, ip, env }) {
  if (method === 'GET') return [200, { enabled: configured(env).length > 0 }];
  if (method !== 'POST') return [405, { error: 'method' }]; if (!configured(env).length) return [503, { error: 'disabled' }]; if (limited(ip)) return [429, { error: 'slow down' }];
  let b = body; if (typeof b === 'string') { if (b.length > 2000) return [413, { error: 'too large' }]; try { b = JSON.parse(b); } catch { return [400, { error: 'json' }]; } } else if (JSON.stringify(b ?? '').length > 2000) return [413, { error: 'too large' }];
  b = validate(b); if (!b) return [400, { error: 'schema' }]; const out = await generate(b, env); return out ? [200, out] : [502, { error: 'unavailable' }];
}
export default async function handler(req, res) { const [code, out] = await handle({ method: req.method, body: req.body, ip: String(req.headers['x-forwarded-for'] || '').split(',')[0] || 'local', env: process.env }); res.setHeader('cache-control', 'no-store'); res.status(code).json(out); }
