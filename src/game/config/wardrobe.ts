import type { Look } from './npcProfiles';
import { PLAYER_LOOK } from './npcProfiles';
import { THEMES, WORLD_IDS, type WorldId } from './worlds';
/** Everything the character creator offers. Labels are [English, Hinglish]. */
type Opt<T> = [value: T, en: string, hi: string];
export const OUTFITS: Opt<Look['outfit']>[] = [['kurta', 'Kurta', 'Kurta pajama'], ['sherwani', 'Sherwani', 'Sherwani'], ['suit', 'Suit', 'Suit-tie'], ['kurti', 'Kurti', 'Kurti'], ['saree', 'Saree', 'Saree'], ['lehenga', 'Lehenga', 'Lehenga'], ['tshirt', 'T-shirt', 'T-shirt jeans'], ['shirt', 'Shirt', 'Shirt pant'], ['dress', 'Dress', 'Frock']];
export const HAIRS: Opt<Look['hair']>[] = [['short', 'Short', 'Chhote'], ['curly', 'Curly', 'Ghungrale'], ['long', 'Long', 'Lambe'], ['bob', 'Bob', 'Bob cut'], ['bun', 'Bun', 'Juda'], ['braid', 'Braid', 'Choti'], ['turban', 'Turban', 'Pagdi'], ['cap', 'Cap', 'Topi'], ['partyhat', 'Party hat', 'Party topi'], ['sunhat', 'Sun hat', 'Dhoop wali topi'], ['balding', 'Balding', 'Ganje']];
export const EXTRAS: Opt<'glasses' | 'moustache' | 'beard' | 'bindi' | 'mala'>[] = [['glasses', 'Glasses', 'Chashma'], ['moustache', 'Moustache', 'Moochh'], ['beard', 'Beard', 'Daadhi'], ['bindi', 'Bindi / tilak', 'Bindi / tilak'], ['mala', 'Garland', 'Phoolon ki mala']];
export const HEIGHTS: Opt<number>[] = [[.9, 'Short', 'Chhota kad'], [1, 'Medium', 'Medium'], [1.08, 'Tall', 'Lamba kad']];
export const BUILDS: Opt<number>[] = [[.92, 'Slim', 'Slim'], [1, 'Medium', 'Medium'], [1.14, 'Broad', 'Healthy']];
export const SKINS = ['#E8B98E', '#D29C6E', '#B97A50', '#9C633C', '#7D4B2C', '#5C3520'];
export const CLOTH = ['#14A38B', '#C2315F', '#F2A922', '#3E7CB8', '#5A3E78', '#E0552F', '#6E8F3C', '#7A1F33', '#F6E3B4', '#33303F'];
export const TRIMS = ['#FFD166', '#FFF1CF', '#C94C6E', '#24806F', '#5A3E78', '#8C3B4A'];
export const HAIRC = ['#20130F', '#4A2B1C', '#8A4B2A', '#8D8780', '#E6E2DA', '#C2315F', '#EE8B22', '#2F6FB0'];
export const BOTTOMS = ['#FBF1DC', '#33303F', '#7A1F33', '#24806F', '#E9C46A', '#3E5C86', '#C9B48A'];
const HEX = /^#[0-9a-f]{6}$/i;
/** Saved looks are user data: accept only known values. */
export function cleanLook(v: any): Look | null {
  if (!v || typeof v !== 'object') return null; const D = PLAYER_LOOK, has = <T,>(o: Opt<T>[], x: unknown, d: T) => o.some(q => q[0] === x) ? x as T : d, hex = (x: unknown, d: string) => typeof x === 'string' && HEX.test(x) ? x : d;
  const l: Look = { outfit: has(OUTFITS, v.outfit, D.outfit), main: hex(v.main, D.main), trim: hex(v.trim, D.trim), skin: hex(v.skin, D.skin), hair: has(HAIRS, v.hair, D.hair), hairC: hex(v.hairC, D.hairC), bottom: hex(v.bottom, BOTTOMS[0]), scale: has(HEIGHTS, v.scale, 1), wide: has(BUILDS, v.wide, 1) };
  for (const [k] of EXTRAS) if (v[k] === true) l[k] = true; return l;
}
/** Hair choices that are really hats: their colour is the hat's colour. */
export const isHat = (x: Look['hair']) => ['turban', 'cap', 'partyhat', 'sunhat', 'tophat'].includes(x);
export const outfitsOf = (w: WorldId) => THEMES[w].outfits.map(o => OUTFITS.find(q => q[0] === o)!);
export const hairsOf = (w: WorldId) => HAIRS.filter(q => !isHat(q[0]) || THEMES[w].hats.includes(q[0]));
/** What you wear in one world: the look you saved there, or the same person in that world's clothes. */
export function lookFor(looks: Partial<Record<WorldId, Look>>, w: WorldId): Look {
  const own = looks[w]; if (own) return own; const from = WORLD_IDS.map(i => looks[i]).find(Boolean); if (!from) return cleanLook({ ...PLAYER_LOOK, ...THEMES[w].look })!; const t = { ...PLAYER_LOOK, ...THEMES[w].look }, hat = isHat(from.hair);
  return cleanLook({ ...from, outfit: t.outfit, main: t.main, trim: t.trim, bottom: t.bottom ?? BOTTOMS[0], ...(hat ? { hair: 'short', hairC: HAIRC[0] } : {}), mala: false })!;
}
export const cleanName = (v: unknown) => typeof v === 'string' ? v.replace(/[^\p{L}\p{M}\p{N} .'-]/gu, '').replace(/\s+/g, ' ').trimStart().slice(0, 14) : '';
export function randomLook(w: WorldId = 'wedding'): Look {
  const p = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)], hair = p(hairsOf(w))[0], l = cleanLook({ outfit: p(outfitsOf(w))[0], main: p(THEMES[w].cloth), trim: p(TRIMS), skin: p(SKINS), hair, hairC: isHat(hair) ? p(HAIRC.slice(5)) : p(HAIRC.slice(0, 3)), bottom: p(BOTTOMS), scale: p(HEIGHTS)[0], wide: p(BUILDS)[0] })!;
  for (const [k] of EXTRAS) if (Math.random() < .25) l[k] = true; return l;
}
