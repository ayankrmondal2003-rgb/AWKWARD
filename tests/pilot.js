// Browser smoke pilot. In a ?debug page: const p = await import('/tests/pilot.js'); p.fly(awkward)
// Steers through the same stick/interact/choice inputs a player uses.
export async function fly(app, opt = {}) {
  const { findPath } = await import('/src/game/ai/pathfinding.ts'), { allTargets, allDone } = await import('/src/game/systems/missions.ts'); let path = [], at = 0, think = 0; const think_ = opt.think ?? 1200, style = opt.style ?? 'brief';
  const D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), must = ['goodbye', 'congratulate', 'photo', 'invite', 'give', 'remind']; app.pilot && clearInterval(app.pilot);
  app.pilot = setInterval(() => {
    const w = app.w, p = w.player; if (app.screen !== 'play') return; app.stick = { x: 0, y: 0 };
    if (w.encounter) { if (w.encounter.selected < 0) { think ||= performance.now(); if (performance.now() - think > think_) { think = 0; const o = w.encounter.options; let i = o.findIndex(x => must.includes(x.action) || x.give); if (i < 0) i = o.findIndex(x => x.action === style); app.inp.choice = Math.max(0, i); } } return; }
    if (w.action) return; if (w.hail && w.focus?.npcId === w.hail.npcId) { app.inp.interact = true; return; }
    const all = allTargets(w), t = all.filter(t => t.label !== 'Wait here' || all.length === 1).sort((a, b) => D(a, p) - D(b, p))[0]; if (!t) return; const d = D(p, t), f = w.focus;
    if (f && d < 1.45 && (t.npcId ? f.npcId === t.npcId : !f.npcId && !['chai', 'sweets', 'earbuds'].includes(f.key) && (f.key !== 'exit' || allDone(w)))) { app.inp.interact = true; return; }
    if (performance.now() > at) { at = performance.now() + 400; path = findPath(w.grid, p, t) ?? []; } while (path.length && D(path[0], p) < .3) path.shift(); if (!path.length || d < (t.npcId ? 1.1 : .3)) return;
    const x = path[0].x - p.x, z = path[0].z - p.z, l = Math.hypot(x, z), r = Math.SQRT1_2; app.stick = { x: (x - z) / l * r, y: (x + z) / l * r };
  }, 33);
}
