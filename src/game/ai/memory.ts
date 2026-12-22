import { BAL } from '../config/balance';
import { BLESS, GUEST_CHAT, HAIL, MEMORY, OPENERS, REACTIONS, SPECIAL, type T } from '../config/dialogueTemplates';
import { PROFILE } from '../config/npcProfiles';
import type { ActionId, Memory, Npc, World } from '../core/types';
export function remember(n: Npc, m: Memory) { n.memory.push(m); if (n.memory.length > 10) n.memory.shift(); }
export const tr = (w: World, t: T) => t[w.lang === 'hinglish' ? 1 : 0];
/** Pick wording for the current language. */
export const L = (w: { lang: World['lang'] }, en: string, hi: string) => w.lang === 'hinglish' ? hi : en;
export const say = (w: World, n: Npc, text: string, dur = 2.6, tone: 'talk' | 'alert' | 'gossip' = 'talk') => { n.bubble = { text, until: w.elapsed + dur, tone }; };
export function openingLine(w: World, n: Npc): string {
  const last = [...n.memory].reverse().find(m => MEMORY[m.type]); let pool: T[] | null = null, src = '';
  if (last && !(n.id in OPENERS && n.profile.voice === 'neutral' && n.lines === 0)) { pool = MEMORY[last.type]; src = PROFILE[last.source]?.name ?? ''; }
  else if (n.lines === 0 && w.adapt.pastAvoid.includes(n.id)) pool = MEMORY.pastAvoid;
  else if (n.lines === 0 && w.adapt.pastBoundary.includes(n.id)) pool = MEMORY.pastBoundary;
  if (!pool) pool = OPENERS[n.id] ?? OPENERS[n.profile.voice];
  const off = (w.seed + w.npcs.indexOf(n)) % pool.length; return tr(w, pool[(off + n.lines++) % pool.length]).replace('{src}', src);
}
export function reactionLine(w: World, n: Npc, a: ActionId) { if (a === 'brief' && (n.id === 'nani' || n.id === 'nana')) return tr(w, w.rng.pick(BLESS)); return tr(w, w.rng.pick(SPECIAL[a] ?? REACTIONS[n.profile.persona][a] ?? REACTIONS.neutral.brief!)); }
export const hailLine = (w: World) => tr(w, w.rng.pick(HAIL));
/** Two guests chatting: at most one witnessed event is passed on, with its source. */
export function gossip(w: World, a: Npc, b: Npc) {
  const news = [...a.memory].reverse().find(m => (m.type === 'ignored' || m.type === 'sprint') && m.source === 'self');
  if (!news || w.elapsed - a.gossipAt < BAL.ai.gossipEvery || b.memory.some(m => m.type === 'gossip' && m.source === a.id)) { say(w, a, tr(w, w.rng.pick(GUEST_CHAT)), 2.8); return false; }
  a.gossipAt = w.elapsed; remember(b, { type: 'gossip', t: news.t, source: a.id });
  if (b.suspicion < BAL.suspicion.gossipCap) { b.suspicion = Math.min(BAL.suspicion.gossipCap, b.suspicion + BAL.suspicion.gossip); b.lastConcern = w.elapsed; }
  say(w, a, tr(w, news.type === 'sprint' ? ['Did you see someone running?', 'Dekha? Koi poori speed mein bhaag raha tha!'] : ['They walked right past me...', 'Mujhe dekh ke bhi seedha nikal gaye. Kya zamaana hai!']), 3, 'gossip'); return true;
}
