/** 42 x 33 m shaadi venue. x = east, z = south. Renderer and collision both read this file. */
export interface Rect { x0: number; z0: number; x1: number; z1: number }
export interface Block { kind: string; x: number; z: number; w: number; d: number; h: number; sight?: boolean }
export type ZoneId = 'stage' | 'dining' | 'lounge' | 'hall' | 'garden' | 'gift' | 'entry' | 'mandap' | 'mehndi' | 'chaat' | 'baraat';
export const SIZE = { w: 42, d: 33 };
export const ZONES: Record<ZoneId, Rect & { name: string; busy: boolean }> = {
  stage: { x0: 1, z0: 1, x1: 12, z1: 7.2, name: 'Stage', busy: true },
  dining: { x0: 19, z0: 1, x1: 29, z1: 7.8, name: 'Khaana', busy: true },
  lounge: { x0: 1, z0: 8, x1: 8.4, z1: 15.4, name: 'Baithak', busy: false },
  hall: { x0: 9.2, z0: 8, x1: 21.4, z1: 17, name: 'Dance floor', busy: true },
  garden: { x0: 22.8, z0: 8.8, x1: 29.2, z1: 17.4, name: 'Garden', busy: false },
  gift: { x0: 1, z0: 18, x1: 8, z1: 23, name: 'Shagun', busy: false },
  entry: { x0: 10, z0: 18.6, x1: 20, z1: 23.4, name: 'Swagat', busy: false },
  mandap: { x0: 31, z0: 1, x1: 41, z1: 11, name: 'Mandap', busy: true },
  mehndi: { x0: 31, z0: 12.5, x1: 41, z1: 21, name: 'Mehndi', busy: false },
  chaat: { x0: 24.5, z0: 23.4, x1: 41, z1: 32, name: 'Chaat gali', busy: true },
  baraat: { x0: 1, z0: 25, x1: 22.5, z1: 32.4, name: 'Baraat', busy: false },
};
export const DANCE: Rect = { x0: 11.5, z0: 9.2, x1: 18.5, z1: 15.2 };
export const PLATFORM = { x0: 2.6, z0: 1.4, x1: 11.4, z1: 5.4, h: 0.3 };
export const ANCHORS = {
  spawn: { x: 15, z: 30 }, exit: { x: 15, z: 32 }, gift: { x: 4, z: 21 }, buffet: { x: 24, z: 4 }, stage: { x: 7, z: 4 },
  photographer: { x: 7, z: 6.6 }, nani: { x: 4, z: 11 }, nana: { x: 6, z: 12 }, garden: { x: 26, z: 13 }, hall: { x: 15, z: 12 },
  chai: { x: 20.4, z: 3.9 }, sweets: { x: 27.9, z: 4 }, earbuds: { x: 24.2, z: 21.9 },
  gatherDad: { x: 4.9, z: 4.4 }, gatherRiya: { x: 9.1, z: 4.4 }, gatherNeel: { x: 10.2, z: 4.6 },
  mandap: { x: 36, z: 8.4 }, mehndi: { x: 33.2, z: 17.6 }, golgappa: { x: 28, z: 26.3 },
};
export const EATING = [{ x: 25, z: 6 }, { x: 22.7, z: 6 }, { x: 27.9, z: 6.9 }, { x: 20.2, z: 6.9 }];
export const TOY_SPOTS = [{ x: 10.4, z: 14.4 }, { x: 19.6, z: 10.2 }, { x: 19.4, z: 15.4 }, { x: 13, z: 16.4 }];
export const JOOTA_SPOTS = [{ x: 32, z: 6.6 }, { x: 40, z: 7 }, { x: 40, z: 3 }];
export const PHONE_SPOTS = [{ x: 2.8, z: 14.6 }, { x: 27, z: 10.4 }, { x: 24.2, z: 14.8 }];
export const BLOCKS: Block[] = [
  { kind: 'backdrop', x: 7, z: 1.1, w: 8, d: 0.5, h: 3.2, sight: true },
  { kind: 'throne', x: 7, z: 2.1, w: 2.8, d: 0.8, h: 1.1 },
  { kind: 'buffet', x: 24, z: 3, w: 5.4, d: 0.9, h: 1 },
  { kind: 'chai', x: 20.4, z: 2.9, w: 1.2, d: 0.8, h: 1 },
  { kind: 'sweets', x: 27.9, z: 3, w: 1.1, d: 0.8, h: 1 },
  { kind: 'table', x: 26.3, z: 6.1, w: 1.3, d: 1.3, h: 0.8 },
  { kind: 'table', x: 21.4, z: 6.1, w: 1.3, d: 1.3, h: 0.8 },
  { kind: 'sofa', x: 1.3, z: 11, w: 1, d: 3.6, h: 0.9 },
  { kind: 'sofaN', x: 4.6, z: 8.9, w: 3, d: 0.9, h: 0.9 },
  { kind: 'lowtable', x: 3.4, z: 12.9, w: 1.3, d: 0.8, h: 0.45 },
  { kind: 'screen', x: 8.8, z: 9.8, w: 0.35, d: 2.6, h: 1.9, sight: true },
  { kind: 'screen', x: 8.8, z: 14.6, w: 0.35, d: 1.8, h: 1.9, sight: true },
  { kind: 'pillar', x: 10, z: 7.8, w: 0.6, d: 0.6, h: 3.2, sight: true },
  { kind: 'pillar', x: 20.4, z: 7.8, w: 0.6, d: 0.6, h: 3.2, sight: true },
  { kind: 'pillar', x: 10, z: 17.2, w: 0.6, d: 0.6, h: 3.2, sight: true },
  { kind: 'pillar', x: 20.4, z: 17.2, w: 0.6, d: 0.6, h: 3.2, sight: true },
  { kind: 'dj', x: 15, z: 7.4, w: 2.4, d: 0.8, h: 1.1 },
  { kind: 'hedge', x: 22.3, z: 10, w: 0.7, d: 2.8, h: 1.7, sight: true },
  { kind: 'hedge', x: 22.3, z: 15.8, w: 0.7, d: 2.8, h: 1.7, sight: true },
  { kind: 'hedgeX', x: 26.6, z: 17.8, w: 5, d: 0.6, h: 1.4, sight: true },
  { kind: 'bench', x: 28.6, z: 12.4, w: 0.7, d: 2, h: 0.5 },
  { kind: 'fountain', x: 26, z: 15.8, w: 1.5, d: 1.5, h: 0.8 },
  { kind: 'tree', x: 24, z: 9.5, w: 0.5, d: 0.5, h: 2.6 },
  { kind: 'tree', x: 28.6, z: 16.4, w: 0.5, d: 0.5, h: 2.6 },
  { kind: 'giftcounter', x: 4, z: 19.9, w: 4, d: 0.9, h: 1 },
  { kind: 'signboard', x: 18.9, z: 21.6, w: 1, d: 0.3, h: 1.6 },
  { kind: 'gatepost', x: 12.8, z: 23.3, w: 0.5, d: 0.5, h: 3, sight: true },
  { kind: 'gatepost', x: 17.2, z: 23.3, w: 0.5, d: 0.5, h: 3, sight: true },
  { kind: 'table', x: 23.2, z: 20.4, w: 1.3, d: 1.3, h: 0.8 },
  { kind: 'table', x: 27, z: 20.8, w: 1.3, d: 1.3, h: 0.8 },
  // mandap
  { kind: 'mpillar', x: 33.6, z: 3, w: 0.35, d: 0.35, h: 3 }, { kind: 'mpillar', x: 38.4, z: 3, w: 0.35, d: 0.35, h: 3 },
  { kind: 'mpillar', x: 33.6, z: 7.6, w: 0.35, d: 0.35, h: 3 }, { kind: 'mpillar', x: 38.4, z: 7.6, w: 0.35, d: 0.35, h: 3 },
  { kind: 'kund', x: 36, z: 5.6, w: 1, d: 1, h: 0.4 },
  { kind: 'chowki', x: 36, z: 3.7, w: 2.2, d: 0.7, h: 0.4 },
  { kind: 'chairs', x: 33.8, z: 10.2, w: 3.2, d: 0.7, h: 0.9 }, { kind: 'chairs', x: 38.2, z: 10.2, w: 3.2, d: 0.7, h: 0.9 },
  // mehndi corner
  { kind: 'diwan', x: 36.6, z: 13.8, w: 4.4, d: 1.2, h: 0.4 },
  { kind: 'mehnditable', x: 33.2, z: 16.4, w: 1.2, d: 0.8, h: 0.5 },
  { kind: 'jhoola', x: 38, z: 18.6, w: 2.4, d: 0.9, h: 2.2 },
  { kind: 'chhatri', x: 39.8, z: 15.8, w: 0.3, d: 0.3, h: 2.8 }, { kind: 'chhatri', x: 32, z: 14, w: 0.3, d: 0.3, h: 2.8 },
  // chaat gali
  { kind: 'golgappa', x: 28, z: 25.2, w: 1.9, d: 0.9, h: 1 }, { kind: 'jalebi', x: 32.6, z: 25.2, w: 1.9, d: 0.9, h: 1 }, { kind: 'paan', x: 37.2, z: 25.2, w: 1.9, d: 0.9, h: 1 },
  { kind: 'table', x: 30.2, z: 28.6, w: 1.3, d: 1.3, h: 0.8 }, { kind: 'table', x: 34.8, z: 29.4, w: 1.3, d: 1.3, h: 0.8 }, { kind: 'table', x: 39, z: 28.4, w: 1.3, d: 1.3, h: 0.8 },
  // baraat lane
  { kind: 'car', x: 5.4, z: 27.6, w: 4, d: 1.8, h: 1.4 },
  { kind: 'ghodi', x: 20.4, z: 27, w: 1.9, d: 0.7, h: 1.6 },
  { kind: 'gatepost', x: 12.8, z: 32.3, w: 0.5, d: 0.5, h: 3, sight: true }, { kind: 'gatepost', x: 17.2, z: 32.3, w: 0.5, d: 0.5, h: 3, sight: true },
  { kind: 'plant', x: 11.4, z: 25, w: 0.5, d: 0.5, h: 1.1 }, { kind: 'plant', x: 18.6, z: 25, w: 0.5, d: 0.5, h: 1.1 }, { kind: 'plant', x: 1.2, z: 31, w: 0.5, d: 0.5, h: 1.1 },
  { kind: 'plant', x: 23.4, z: 31, w: 0.5, d: 0.5, h: 1.1 }, { kind: 'plant', x: 41, z: 22, w: 0.5, d: 0.5, h: 1.1 }, { kind: 'plant', x: 30.4, z: 1, w: 0.5, d: 0.5, h: 1.1 },
  { kind: 'plant', x: 12.9, z: 5.2, w: 0.5, d: 0.5, h: 1.1 },
  { kind: 'plant', x: 1, z: 7.4, w: 0.5, d: 0.5, h: 1.1 },
  { kind: 'plant', x: 1, z: 16.6, w: 0.5, d: 0.5, h: 1.1 },
  { kind: 'plant', x: 9.4, z: 21.8, w: 0.5, d: 0.5, h: 1.1 },
  { kind: 'plant', x: 18, z: 3, w: 0.5, d: 0.5, h: 1.1 },
];
export function groundY(x: number, z: number) {
  const p = PLATFORM, m = Math.min(x - p.x0, p.x1 - x, p.z1 - z) + 0.25;
  return p.h * Math.max(0, Math.min(1, m / 0.5));
}
export const inRect = (p: { x: number; z: number }, r: Rect) => p.x >= r.x0 && p.x <= r.x1 && p.z >= r.z0 && p.z <= r.z1;
export function zoneAt(p: { x: number; z: number }): ZoneId | null {
  for (const k in ZONES) if (inRect(p, ZONES[k as ZoneId])) return k as ZoneId; return null;
}
