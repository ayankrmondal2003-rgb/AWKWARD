import { BAL } from '../config/balance';
import { L, remember } from '../ai/memory';
import type { Npc, World } from '../core/types';
import { changeReputation } from './interactions';
/** The family group: ignored relatives complain, others pile on, and an apology helps. Also the cost of staring at your phone. */
type T = [en: string, hi: string];
const KID: T = ['The kid', 'Bachche'];
const COMPLAIN: T[] = [
  ['{n} looked straight at me and walked off. I am fine. Totally fine.', '{n} ne mujhe dekh ke bhi ignore kar diya. Koi baat nahi. Hum toh paraaye hain.'],
  ['{n} saw me, turned around, and pretended to be a pillar.', '{n} ne mujhe dekha, palte, aur khambe ban gaye. KHAMBE!'],
  ['I waved at {n}. The waiter waved back. At least someone is cultured.', 'Maine {n} ko haath hilaya. Waiter ne wapas hilaya. Usme sanskaar hain.'],
  ['I called out to {n} so nicely. No reply. This generation!', 'Maine itne pyaar se awaaz di, {n} ne suna hi nahi. Aaj kal ki generation!'],
  ['Does {n} not recognise me now? I held that child as a baby.', '{n} ne mujhe pehchana nahi kya? Godi mein khilaya hai maine!'],
  ['Breaking news: {n} has no time for family.', 'Breaking news: {n} ke paas parivaar ke liye time nahi hai.'],
];
const PILE: Record<string, T[]> = {
  meera: [['I noticed too. I did not want to say anything. But I am saying it.', 'Notice toh maine bhi kiya tha. Bolna nahi chahti thi, par bol rahi hoon.'], ['Sharma ji\'s child touches everyone\'s feet. Just saying.', 'Sharma ji ka bachcha sabke pair chhoota hai. Bas bata rahi hoon.']],
  dev: [['This is what happens with too much phone and no networking.', 'Yeh sab phone ka asar hai. Networking zero.'], ['In our time we greeted even the caterer.', 'Hamare zamaane mein hum halwai ko bhi namaste karte the.']],
  phupha: [['Good. Now you know how I felt about the invitation card.', 'Ab pata chala? Card par mera naam bhi aise hi chhota tha.'], ['Nobody listens to me either. Leave it.', 'Meri bhi kaun sunta hai is ghar mein. Rehne do.']],
  mom: [['What?? I will talk to them. At home.', 'Kya?? Ghar chalo, phir baat karti hoon.'], ['Beta, reply here right now.', 'Beta, abhi ke abhi yahan reply karo.']],
  nani: [['Must be hungry, poor thing. Someone give them food.', 'Bhookh lagi hogi bechare ko. Koi khaana khilao pehle.'], ['How do I send a photo of my knee', 'ghutne ki photo kaise bhejte hain isme']],
  sona: [['Let it go. I also ignore all of you, nobody noticed.', 'Jaane do na. Main bhi sabko ignore karti hoon, kisi ne notice kiya?']],
  riya: [['Guys it is ONE hello. Relax.', 'Arre ek hello hi toh tha. Chill karo sab.'], ['Muting this group. Again.', 'Group mute kar rahi hoon. Phir se. Love you all.']],
};
const STARE: [string, T][] = [
  ['nana', ['Is {n} here for the wedding or for the phone?', '{n} ko shaadi mein bulaya tha ya phone chalane?']],
  ['meera', ['Someone is smiling at their phone. Who is it, beta?', 'Phone dekh ke muskura rahe ho... kaun hai, beta?']],
  ['dad', ['Put the phone in your pocket. People are watching.', 'Phone jeb mein rakho. Log dekh rahe hain.']],
];
const FORGIVE: T[] = [['Fine, fine. Come and eat something.', 'Chalo theek hai, maaf kiya. Aake kuch kha lo.'], ['See? Such a good child. I always said so.', 'Dekha? Kitne sanskaari hain. Main toh hamesha kehti thi.'], ['Okay. But next time stop and talk for two minutes.', 'Theek hai. Agli baar do minute ruk ke baat karna.'], ['Forgiven. I had already told eleven people though.', 'Maaf kiya. Waise gyarah logon ko bata chuke the hum.']];
const fill = (w: World, t: T) => L(w, ...t).replace('{n}', w.name || L(w, ...KID));
const later = (w: World, wait: number, from: string, t: T) => w.chatQueue.push({ at: w.elapsed + wait, from, text: fill(w, t) });
export const post = (w: World, from: string, text: string, about?: string) => w.events.push({ type: 'CHAT', from, text, about });
/** Someone was ignored: they post in the group and one or two others join in. */
export function chugli(w: World, n: Npc) {
  post(w, n.id, fill(w, COMPLAIN[(w.chugli.length + w.seed) % COMPLAIN.length]), n.id); w.chugli.push({ npcId: n.id, sorry: false });
  const pool = Object.keys(PILE).filter(id => id !== n.id), count = w.chugli.length === 1 ? 1 : 2;
  for (let i = 0; i < count; i++) { const id = pool.splice(Math.floor(w.rng() * pool.length), 1)[0], q = PILE[id]; later(w, BAL.chat.replyGap * (i + 1), id, q[w.chugli.length % q.length]); if (w.byId[id].profile.persona !== 'supportive') remember(w.byId[id], { type: 'gossip', t: w.elapsed, source: n.id }); }
}
export const owed = (w: World) => w.chugli.find(c => !c.sorry);
/** Apologise in the group. Works once per complaint. */
export function sorry(w: World) {
  const c = [...w.chugli].reverse().find(c => !c.sorry); if (!c) return; c.sorry = true; const n = w.byId[c.npcId];
  post(w, 'you', L(w, `Sorry ${n.profile.name}! The music was too loud, I did not hear you 🙏`, `Sorry ${n.profile.name}! Gaana bahut loud tha, suna hi nahi 🙏`));
  changeReputation(w, BAL.chat.apology); n.relationship = Math.min(100, n.relationship + BAL.chat.apology); n.suspicion = Math.max(0, n.suspicion - 15); later(w, 1.6, n.id, FORGIVE[w.chugli.length % FORGIVE.length]);
}
export function stepChat(w: World) { for (const m of w.chatQueue.filter(m => w.elapsed >= m.at)) post(w, m.from, m.text); w.chatQueue = w.chatQueue.filter(m => w.elapsed < m.at); }
/** A quick look is free. Keep staring and Izzat drains until you put it away; the patience refills slowly. */
export function stepPhone(w: World, on: boolean, dt: number) {
  const p = w.player; p.phone = on; if (!on) { p.phoneFor = Math.max(0, p.phoneFor - dt); p.phoneHit = 0; return; }
  p.phoneFor += dt; if (p.phoneFor <= w.d.phoneGrace) return; p.phoneHit -= dt; if (p.phoneHit > 0) return; p.phoneHit = w.d.phoneEvery; changeReputation(w, -1);
  if (!w.phoneTold) { w.phoneTold = true; const [id, t] = STARE[w.seed % STARE.length]; post(w, id, fill(w, t)); }
}
