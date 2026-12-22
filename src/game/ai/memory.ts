import { BAL } from '../config/balance';
import { BLESS, GUEST_CHAT, HAIL, MEMORY, REACTIONS, SPECIAL, type T } from '../config/dialogueTemplates';
import { SCENES, SPECIFIC } from '../config/scenes';
import { PROFILE } from '../config/npcProfiles';
import type { ActionId, Memory, Npc, Option, World } from '../core/types';
export function remember(n: Npc, m: Memory) { n.memory.push(m); if (n.memory.length > 10) n.memory.shift(); }
export const tr = (w: World, t: T) => t[w.lang === 'hinglish' ? 1 : 0];
/** Pick wording for the current language. */
export const L = (w: { lang: World['lang'] }, en: string, hi: string) => w.lang === 'hinglish' ? hi : en;
export const say = (w: World, n: Npc, text: string, dur = 2.6, tone: 'talk' | 'alert' | 'gossip' = 'talk') => { n.bubble = { text, until: w.elapsed + dur, tone }; };
/** What a guest opens with: a callback to something they remember, or a fresh scene. They take turns, so nobody loops. */
export function openingLine(w: World, n: Npc): string {
  n.scene = null;
  const last = [...n.memory].reverse().find(m => MEMORY[m.type]); let pool: T[] | null = null, src = '';
  if (last && (n.lines === 0 ? n.profile.voice !== 'neutral' : n.lines % 2 === 1)) { pool = MEMORY[last.type]; src = PROFILE[last.source]?.name ?? ''; }
  else if (n.lines === 0 && w.adapt.pastAvoid.includes(n.id)) pool = MEMORY.pastAvoid;
  else if (n.lines === 0 && w.adapt.pastBoundary.includes(n.id)) pool = MEMORY.pastBoundary;
  const at = w.seed + w.npcs.indexOf(n) + (n.lines++ >> 1);
  if (!pool) { const s = SCENES[n.id]; n.scene = s[at % s.length]; return tr(w, n.scene.line); }
  return tr(w, pool[at % pool.length]).replace('{src}', src);
}
export function reactionLine(w: World, n: Npc, o: Pick<Option, 'action' | 'give' | 'pose'>) {
  const a = o.action, s = a === 'brief' || a === 'long' || a === 'boundary' ? n.scene?.[a] : undefined; if (o.pose === 'pranam') return tr(w, w.rng.pick(BLESS)); if (s) return tr(w, s[1]);
  return tr(w, w.rng.pick((o.give ? SPECIFIC['give:' + o.give.split(':')[0]] : undefined) ?? SPECIFIC[`${n.id}:${a}`] ?? SPECIAL[a] ?? REACTIONS[n.profile.persona][a] ?? REACTIONS.neutral.brief!));
}
export const hailLine = (w: World) => tr(w, w.rng.pick(HAIL));
/** Two guests chatting: at most one witnessed event is passed on, with its source. */
export function gossip(w: World, a: Npc, b: Npc) {
  const news = [...a.memory].reverse().find(m => (m.type === 'ignored' || m.type === 'sprint') && m.source === 'self');
  if (!news || w.elapsed - a.gossipAt < BAL.ai.gossipEvery || b.memory.some(m => m.type === 'gossip' && m.source === a.id)) { say(w, a, tr(w, w.rng.pick(GUEST_CHAT)), 2.8); return false; }
  a.gossipAt = w.elapsed; remember(b, { type: 'gossip', t: news.t, source: a.id });
  if (b.suspicion < BAL.suspicion.gossipCap) { b.suspicion = Math.min(BAL.suspicion.gossipCap, b.suspicion + BAL.suspicion.gossip); b.lastConcern = w.elapsed; }
  say(w, a, tr(w, news.type === 'sprint' ? ['Did you see someone running?', 'Dekha? Koi poori speed mein bhaag raha tha!'] : ['They walked right past me...', 'Mujhe dekh ke bhi seedha nikal gaye. Kya zamaana hai!']), 3, 'gossip'); return true;
}
