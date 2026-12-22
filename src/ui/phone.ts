import { ZONES } from '../game/config/venue';
import { PROFILE } from '../game/config/npcProfiles';
import { allDone, nextStep, questStep } from '../game/systems/missions';
import { owed } from '../game/systems/familyChat';
import { cur } from '../game/config/worlds';
import type { Npc } from '../game/core/types';
import type { App } from './app';
import { h, icon } from './dom';
export interface ChatMsg { from: string; text: string; t: number; img?: string }
export type PhoneApp = 'home' | 'wa' | 'people' | 'photos' | 'tasks';
const TINT = ['#E8506F', '#0E8F74', '#B4630A', '#7A4BC2', '#1F78B4', '#A8337F', '#5C7F1E'];
/** Party time: each function has its own start and every minute played is a good half hour. */
export const clockAt = (s: number) => { const m = cur.hour * 60 + Math.floor(s * .6); return `${(Math.floor(m / 60) + 11) % 12 + 1}:${String(m % 60).padStart(2, '0')}`; };
const time = (s: number) => `${clockAt(s)} ${Math.floor(cur.hour + s / 100) % 24 >= 12 ? 'PM' : 'AM'}`;
/** Changes only when something on the current screen changes, so buttons never vanish under a tap. */
export function phoneKey(a: App) {
  const w = a.w, live = a.app === 'people' ? Math.floor(w.elapsed / 2) : a.app === 'tasks' ? w.missions.map(m => m.state + m.stage + Object.values(m.flags)).join() + w.quests.map(q => q.state).join() : ''; return ['phone', a.app, a.chat.length, w.chatQueue[0]?.from, w.chugli.filter(c => !c.sorry).length, clockAt(w.elapsed), live, a.unread, !!a.photo].join('|');
}
export function phoneView(a: App): HTMLElement {
  const w = a.w, t = (en: string, hi: string) => a.t(en, hi), go = (x: PhoneApp) => () => { a.app = x; if (x === 'wa') a.unread = 0; a.ovKey = ''; a.overlayUpdate(); }, face = (id: string) => h('img', { src: a.view.portraits[id], alt: '' }), name = (id: string) => id === 'you' ? t('You', 'Tum') : PROFILE[id].name;
  const bar = (title: string, sub?: string, pic?: Node) => h('header', { class: 'abar' }, h('button', { class: 'back', 'aria-label': t('Back', 'Wapas'), onclick: go('home') }, '‹'), pic, h('div', {}, h('b', {}, title), sub ? h('small', {}, sub) : null));
  let body: HTMLElement;
  if (a.app === 'wa') {
    const typing = w.chatQueue[0]?.from, debt = owed(w), msgs: Node[] = []; let last = '';
    a.chat.slice(-40).forEach(m => { const me = m.from === 'you', first = m.from !== last; last = m.from; msgs.push(h('div', { class: 'm' + (me ? ' me' : '') + (first ? ' first' : '') }, !me && first ? face(m.from) : null, h('p', {}, !me && first ? h('b', { style: `color:${TINT[Object.keys(PROFILE).indexOf(m.from) % TINT.length]}` }, name(m.from)) : null, m.img ? h('img', { class: 'pic', src: m.img, alt: 'Family photo' }) : null, m.text, h('time', {}, time(m.t) + (me ? ' ✓✓' : ''))))); });
    const wn = debt ? w.byId[[...w.chugli].reverse().find(c => !c.sorry)!.npcId].profile.name : '';
    body = h('div', { class: 'wapp' }, bar('Khaandaan Parivaar', typing && typing !== 'you' ? t(`${name(typing)} is typing...`, `${name(typing)} type kar rahe hain...`) : 'Mummy, Papa, Nani, Meera Aunty, +16', h('span', { class: 'gpic' }, ...['nana', 'nani', 'mom', 'meera'].map(face))), h('div', { class: 'thread' }, h('span', { class: 'day' }, t('Today', 'Aaj')), ...msgs),
      h('footer', {}, debt ? h('button', { class: 'send', onclick: () => { a.inp.sorry = true; } }, t(`Say sorry to ${wn}`, `${wn} ko sorry bolo`), h('i', {}, '+2 ' + t('reputation', 'izzat'))) : h('span', { class: 'ghost' }, t('Nobody is upset. Yet.', 'Abhi koi naraz nahi hai. Abhi.'))));
  } else if (a.app === 'people') {
    const mem = (n: Npc) => { const m = n.memory[n.memory.length - 1]; return !m ? t('Not met yet', 'Abhi tak mile nahi') : ({ ignored: t('Upset: you walked past', 'Naraz: ignore karke gaye the'), sprint: t('Saw you running', 'Bhaagte dekha tha'), boundary: t('Respects your space', 'Space ki respect karte hain'), long: t('Loved the long chat', 'Gupshup pasand aayi'), brief: t('Got a quick hello', 'Hello ho gaya'), gossip: t(`Heard from ${PROFILE[m.source]?.name}`, `${PROFILE[m.source]?.name} se chugli suni`) } as Record<string, string>)[m.type]; };
    body = h('div', { class: 'plain' }, bar(t('Relatives', 'Rishtedaar'), t('Who thinks what of you', 'Kaun kya sochta hai')), h('div', { class: 'scr' }, ...[...w.npcs].map(n => h('div', { class: 'fam' }, face(n.id), h('b', {}, n.profile.name), h('span', {}, `${Math.round(n.relationship)}%`), h('small', {}, `${n.knownZone ? ZONES[n.knownZone].name + '. ' : ''}${mem(n)}`)))));
  } else if (a.app === 'photos') body = h('div', { class: 'plain' }, bar('Photos'), h('div', { class: 'scr' }, a.photo ? h('figure', { class: 'polo' }, h('img', { src: a.photo, alt: 'Family photo' }), h('figcaption', {}, cur.caption)) : h('p', { class: 'none' }, t('No photos yet. Kabir is at the stage with the camera.', 'Abhi koi photo nahi. Kabir stage par camera leke khade hain.'))));
  else if (a.app === 'tasks') body = h('div', { class: 'plain' }, bar(t('To do', 'Zaroori kaam'), 'Mummy ki list'), h('div', { class: 'scr' }, ...(w.missions.length ? [...w.missions.map(m => ({ n: m.title, d: m.state === 'completed', s: nextStep(w, m).text })), ...w.quests.filter(q => q.state !== 'hidden').map(q => ({ n: q.title, d: q.state === 'completed', s: questStep(w, q).text }))].map(x => h('div', { class: 'todo' + (x.d ? ' d' : '') }, h('i', {}, x.d ? '✓' : ''), h('b', {}, x.n), x.d ? null : h('small', {}, x.s))) : [h('p', { class: 'none' }, t('Greet everyone who asks for you.', 'Jo bulaye, usse milo.'))]), allDone(w) ? h('p', { class: 'none' }, t('All done. Run to the gate.', 'Sab ho gaya. Gate ki taraf bhaago!')) : null));
  else {
    const lastM = a.chat[a.chat.length - 1], tile = (c: string, label: string, glyph: Node | string, f: () => void, n = 0) => h('button', { class: 'app', onclick: f }, h('span', { style: `background:${c}` }, glyph, n ? h('em', {}, String(Math.min(9, n))) : null), label);
    body = h('div', { class: 'home' }, h('div', { class: 'big' }, clockAt(w.elapsed)), h('small', {}, t(...cur.day)), lastM ? h('button', { class: 'noti', onclick: go('wa') }, face(lastM.from), h('span', {}, h('b', {}, `Khaandaan Parivaar${a.unread ? ` (${a.unread})` : ''}`), h('small', {}, `${name(lastM.from)}: ${lastM.text}`))) : null,
      h('div', { class: 'grid' }, tile('#1FAF5A', 'WhatsApp', bubble(), go('wa'), a.unread), tile('#F0406F', t('Relatives', 'Rishtedaar'), icon('heart'), go('people')), tile('#7A4BC2', 'Photos', icon('eye'), go('photos')), tile('#F2A922', t('To do', 'Kaam'), icon('check'), go('tasks')), tile('#1F8FD0', 'Map', icon('map'), () => a.toggle('map'))));
  }
  return h('div', { class: 'phone' + (a.E.ov.querySelector('.phone') ? '' : ' in'), role: 'dialog', 'aria-label': 'Phone' }, h('div', { class: 'screen s-' + a.app }, h('div', { class: 'stat' }, h('b', {}, clockAt(w.elapsed)), h('i', { class: 'notch' }), h('span', {}, '5G ', a.E.pb = h('u', {}, ''))), a.E.pw = h('div', { class: 'warnp' }), body, h('button', { class: 'homebar', 'aria-label': t('Home, or close the phone', 'Home, ya phone band karo'), onclick: () => a.app === 'home' ? a.toggle('phone') : go('home')() })), h('button', { class: 'x shutp', 'aria-label': 'Close', onclick: () => a.toggle('phone') }, '×'));
}
function bubble() { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ic'); const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', 'M12 3a9 9 0 0 0-7.700 13.600L3 21l4.600-1.200A9 9 0 1 0 12 3zM8 10.500h8v1.600H8zm0 3h5.500v1.600H8z'); p.setAttribute('fill-rule', 'evenodd'); s.append(p); return s as unknown as Node; }
/** Live bits updated without rebuilding: battery and the "people are watching" strip. */
export function phoneLive(a: App) {
  const p = a.w.player, g = a.w.d.phoneGrace, left = g - p.phoneFor, W = a.E.pw; if (!W) return; a.E.pb.textContent = `${Math.ceil(p.energy)}%`; const bad = left <= 0; W.className = 'warnp' + (bad ? ' bad' : ''); W.style.setProperty('--p', `${Math.max(0, Math.min(1, left / g)) * 100}%`);
  const T = a.E.ov.querySelector('.thread'); if (bad && W.textContent === '' && T) requestAnimationFrame(() => { T.scrollTop = 1e6; });
  const s = bad ? a.t('People are watching. Reputation is dropping!', 'Log dekh rahe hain! Izzat gir rahi hai!') : ''; if (W.textContent !== s) W.textContent = s;
}
