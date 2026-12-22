import { BAL } from '../src/game/config/balance';
import { ANCHORS } from '../src/game/config/venue';
import type { WorldId } from '../src/game/config/worlds';
import { createWorld } from '../src/game/core/createWorld';
import { begin, tick } from '../src/game/core/tick';
import { dist } from '../src/game/core/collision';
import { findPath } from '../src/game/ai/pathfinding';
import { allDone, allTargets } from '../src/game/systems/missions';
import type { ActionId, Input, Mode, Vec, World } from '../src/game/core/types';
export type Style = 'polite' | 'chatty' | 'boundary' | 'rude' | 'sprinter' | 'afk';
const MUST: ActionId[] = ['goodbye', 'congratulate', 'photo', 'invite', 'give', 'remind'];
/** Plays with the same inputs a person has. think = seconds spent reading each dialogue. */
export function play(seed: number, style: Style, mode: Mode = 'wedding', think = 2.5, each?: (w: World) => void, diff: 'easy' | 'medium' | 'hard' = 'medium', world: WorldId = 'wedding') {
  const w = createWorld({ seed, mode, diff, world }); begin(w); let path: Vec[] = [], replan = 0, read = 0, rest = false; const cap = mode === 'survival' ? 900 : 400;
  while (w.phase === 'playing' && w.elapsed < cap) {
    const inp: Input = { mx: 0, mz: 0, sprint: false }, p = w.player;
    if (style !== 'afk') {
      if (w.encounter) {
        if (w.encounter.selected < 0 && (read += BAL.step) > think) {
          read = 0; const o = w.encounter.options, f = (a: ActionId) => o.findIndex(x => x.action === a); let i = o.findIndex(x => MUST.includes(x.action) || x.give === 'offer');
          if (i < 0) i = f(style === 'chatty' && p.energy > 25 ? 'long' : style === 'boundary' ? 'boundary' : 'brief'); inp.choice = i;
        }
      } else if (!w.action) {
        if (w.hail && style !== 'rude' && w.focus?.npcId === w.hail.npcId) inp.interact = true;
        else {
          if (p.energy < 28) rest = true; if (p.energy > 48 || p.gardenUsed > 38) rest = false; const ts = allTargets(w).filter(t => !t.wait || allTargets(w).length === 1), tgt = rest ? ANCHORS.garden : ts.sort((a, b) => dist(a, p) - dist(b, p))[0];
          if (tgt) {
            const d = dist(p, tgt), isNpc = 'npcId' in tgt && tgt.npcId, key = w.focus?.key;
            const usable = w.focus && (isNpc ? w.focus.npcId === tgt.npcId : !w.focus.npcId && key !== 'chai' && key !== 'sweets' && key !== 'earbuds' && key !== 'golgappa' && (key !== 'exit' || allDone(w)));
            if (!rest && usable && d < 1.45) inp.interact = true;
            else if (d > (rest ? .8 : isNpc ? 1.1 : .3)) {
              if (w.elapsed > replan) { replan = w.elapsed + .5; path = findPath(w.grid, p, tgt) ?? []; }
              while (path.length && dist(path[0], p) < .22) path.shift(); if (path.length) { inp.mx = path[0].x - p.x; inp.mz = path[0].z - p.z; const l = Math.hypot(inp.mx, inp.mz); inp.mx /= l; inp.mz /= l; inp.sprint = style === 'sprinter'; }
            }
          }
        }
      }
    }
    tick(w, inp); each?.(w); w.events.length = 0;
  } return w;
}
