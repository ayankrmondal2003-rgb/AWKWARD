import { BAL } from '../config/balance';
import { L } from './memory';
import type { World } from '../core/types';
import { M, offerPhoto, startQuest } from '../systems/missions';
/** Paces the evening. Seeded schedule, one major event per 20 s, never blocks progress. */
export function makeSchedule(w: World) {
  const k = Math.min(1, w.mode === 'speedrun' ? .6 : 1), r = w.rng.range;
  w.director.schedule = w.mode === 'survival' ? [{ id: 'dinner', at: r(45, 80), fired: false }, { id: 'dance', at: r(90, 135), fired: false }]
    : [{ id: 'photo', at: r(35, 60) * k, fired: false }, { id: 'dinner', at: r(BAL.mission.dinnerFrom, BAL.mission.dinnerBy) * k, fired: false }, { id: 'dance', at: r(75, 135) * k, fired: false }, { id: 'quest', at: r(20, 30) * k, fired: false }, { id: 'quest2', at: r(55, 75) * k, fired: false }];
}
const DANCE_CALL: Record<string, [string, string]> = {
  wedding: ['The DJ found the good playlist. Everyone is heading to the dance floor.', 'DJ ne bhangra wala gaana laga diya! Sab dance floor ki taraf!'], diwali: ['Garba in the courtyard! Everyone is making a circle.', 'Aangan mein garba shuru! Sab gol ghera bana rahe hain!'], reunion: ['Innings break! Bhangra in the middle of the pitch.', 'Innings break! Maidaan mein bhangra shuru!'],
  engagement: ['The pianist started a dance number. Everyone is heading to the round floor.', 'Piano par dance number! Sab gol floor ki taraf!'], housewarming: ['Somebody turned the TV volume up. Living room dance party!', 'TV par gaana full volume! Living room mein dance party!'],
};
const major = (w: World, text: string, id: string, from?: string) => { w.director.lastMajor = w.elapsed; w.events.push({ type: 'WORLD_EVENT', id, text, from, tone: 'info' }); };
export const dinnerAt = (w: World) => w.director.schedule.find(e => e.id === 'dinner')?.at ?? 0;
export function stepDirector(w: World) {
  const d = w.director;
  if (!w.dinnerOpen && w.elapsed >= dinnerAt(w)) { // opens on time even if another announcement is running
    w.dinnerOpen = true; const e = d.schedule.find(e => e.id === 'dinner'); if (e) e.fired = true; d.interest = { eat: 1 }; d.interestUntil = w.elapsed + 22; major(w, L(w, 'Dinner is served. The buffet is about to get crowded.', 'Khaana lag gaya! Jaldi jao, buffet par bheed hone wali hai.'), 'dinner'); return;
  }
  if (w.player.energy <= BAL.energy.low && w.elapsed > w.supportAt) {
    w.supportAt = w.elapsed + 40; w.supportUntil = w.elapsed + BAL.director.support;
    w.events.push({ type: 'WORLD_EVENT', id: 'low', text: L(w, 'Battery low. The garden is quiet, and chai helps.', 'Social battery low! Garden mein shaanti hai, chai bhi kaam aayegi.'), tone: 'bad' });
  }
  if (w.elapsed < d.nextCheck) return; d.nextCheck = w.elapsed + BAL.director.every;
  for (const e of d.schedule) {
    if (e.fired || w.elapsed < e.at) continue;
    if (e.id.startsWith('quest')) { if (w.player.energy > 45 && w.remaining > 90) { e.fired = true; startQuest(w); return; } if (w.remaining <= 90) e.fired = true; continue; }
    if (w.elapsed - d.lastMajor < BAL.director.gap) continue;
    e.fired = true;
    if (e.id === 'photo') { if (!M(w, 'M04')) return; offerPhoto(w); major(w, L(w, 'Kabir: "Family photo at the stage! I need Papa and Riya."', 'Kabir: "Stage par family photo! Papa aur Riya ko bulao!"'), 'photo', 'kabir'); }
    if (e.id === 'dinner') { d.interest = { eat: 1 }; d.interestUntil = w.elapsed + 22; major(w, L(w, 'Dinner is served. The buffet is about to get crowded.', 'Khaana lag gaya! Jaldi jao, buffet par bheed hone wali hai.'), 'dinner'); }
    if (e.id === 'dance') { d.interest = { dance: 1 }; d.interestUntil = w.elapsed + 25; major(w, L(w, ...(DANCE_CALL[w.world] ?? DANCE_CALL.wedding)), 'dance'); }
    return;
  }
  if (w.mode === 'survival' && d.schedule.every(e => e.fired)) makeRepeat(w);
}
function makeRepeat(w: World) { w.director.schedule = [{ id: w.rng() < .5 ? 'dinner' : 'dance', at: w.elapsed + w.rng.range(40, 70), fired: false }]; }
