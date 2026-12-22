import * as THREE from 'three';
import type { Look } from '../game/config/npcProfiles';
import { Kit, MAT } from './geo';
/** Festive low-poly people. Built facing +z, about 1.7 m tall, from a Look description. */
export interface Figure { root: THREE.Group; bodyG: THREE.Group; armL: THREE.Mesh; armR: THREE.Mesh; legL?: THREE.Mesh; legR?: THREE.Mesh; skirt: boolean; phase: number }
const shade = (c: string, k: number) => '#' + new THREE.Color(c).offsetHSL(0, 0, k).getHexString();
export function buildFigure(l: Look): Figure {
  const k = new Kit(), skirt = l.outfit === 'saree' || l.outfit === 'lehenga', W = l.wide ?? 1, HY = 1.4, dark = shade(l.main, -.1);
  // --- clothes
  if (l.outfit === 'saree') {
    k.cyl(.17 * W, .31 * W, .78, l.main, 0, .03, 0, 12, undefined, dark).cyl(.315 * W, .325 * W, .07, l.trim, 0, .02, 0, 12);
    k.cyl(.15 * W, .19 * W, .4, shade(l.trim, -.12), 0, .78, 0, 10);
    k.add(new THREE.BoxGeometry(.17, .56, .05), l.main, [.02, .98, .165], [-.1, 0, .62]).add(new THREE.BoxGeometry(.035, .58, .055), l.trim, [.09, 1.02, .165], [-.1, 0, .62]);
    k.add(new THREE.BoxGeometry(.24, .78, .05), l.main, [-.13, .83, -.18], [.12, 0, 0], undefined, dark).add(new THREE.BoxGeometry(.25, .07, .055), l.trim, [-.13, .45, -.225], [.12, 0, 0]);
  } else if (l.outfit === 'lehenga') {
    k.cyl(.16, .46, .8, l.main, 0, .03, 0, 14, undefined, shade(l.main, -.08)).cyl(.455, .475, .09, l.trim, 0, .02, 0, 14).cyl(.33, .345, .04, l.trim, 0, .32, 0, 14).cyl(.15, .18, .38, l.main, 0, .8, 0, 10).cyl(.185, .19, .05, l.trim, 0, .8, 0, 10);
    k.add(new THREE.SphereGeometry(.29, 10, 6, 0, Math.PI * 2, 0, 1.7), l.main, [0, HY + .03, -.05], [-.35, 0, 0]).add(new THREE.BoxGeometry(.4, .62, .04), l.main, [0, 1.02, -.25], [.14, 0, 0]);
    k.add(new THREE.TorusGeometry(.13, .022, 5, 12), l.trim, [0, 1.14, .05], [1.25, 0, 0]);
  } else {
    const len = l.outfit === 'suit' ? .5 : l.outfit === 'apron' ? .48 : .72, y = 1.2 - len;
    k.cyl(.16 * W, (l.outfit === 'suit' ? .2 : .25) * W, len, l.main, 0, y, 0, 10, undefined, dark);
    if (l.outfit === 'suit') k.add(new THREE.BoxGeometry(.13, .26, .03), '#FBF3E2', [0, 1.05, .165], [-.12, 0, 0]).add(new THREE.BoxGeometry(.05, .24, .035), '#B3203F', [0, 1.04, .175], [-.12, 0, 0]).box(.08, .05, .02, l.trim, .11, 1.02, .165);
    else if (l.outfit === 'apron') k.box(.32, .55, .04, l.trim, 0, .62, .2, [-.08, 0, 0]).cyl(.2, .205, .05, shade(l.trim, -.08), 0, .84, 0, 10);
    else k.add(new THREE.BoxGeometry(.045, .5, .03), l.trim, [0, .95, .188 * W + .01], [-.12, 0, 0]).cyl(.252 * W, .257 * W, .045, l.trim, 0, y, 0, 10);
    if (l.outfit === 'sherwani' || l.outfit === 'kurti') k.add(new THREE.BoxGeometry(.09, .72, .04), l.outfit === 'kurti' ? l.trim : shade(l.trim, .02), [.13, .88, .185], [-.12, 0, .05]).add(new THREE.BoxGeometry(.09, .6, .04), l.trim, [.13, .92, -.18], [.12, 0, 0]);
  }
  k.cyl(.065, .075, .1, l.skin, 0, 1.17, 0, 8);
  // --- head: big and readable from the camera
  k.ball(.235, l.skin, 0, HY, 0, [1, 1.04, .98], 2);
  for (const s of [-1, 1]) k.ball(.03, '#1B1220', s * .085, HY + .015, .215, [1, 1.35, .6], 1).ball(.035, l.skin, s * .232, HY, 0, [.6, 1, .8]);
  k.ball(.034, shade(l.skin, -.05), 0, HY - .045, .235, [1, 1, .9]);
  if (l.moustache) k.add(new THREE.BoxGeometry(.13, .02, .02), l.hairC === '#E6E2DA' ? '#CFC8BC' : '#2A1D18', [0, HY - .085, .222]); else k.add(new THREE.BoxGeometry(.075, .018, .02), '#7A2E35', [0, HY - .115, .212]);
  if (l.beard) k.add(new THREE.SphereGeometry(.225, 9, 5, 0, Math.PI * 2, 1.95, 1.2), '#20140F', [0, HY + .005, .025]);
  if (l.bindi) k.ball(.018, '#C2203F', 0, HY + .1, .222);
  if (l.glasses) { for (const s of [-1, 1]) k.add(new THREE.TorusGeometry(.06, .011, 4, 10), '#2A2030', [s * .085, HY + .015, .232]); k.box(.05, .012, .012, '#2A2030', 0, HY + .02, .24); }
  const cap = (r: number, th: number, tilt = -.35, z = -.02) => k.add(new THREE.SphereGeometry(r, 10, 6, 0, Math.PI * 2, 0, th), l.hairC, [0, HY + .02, z], [tilt, 0, 0]);
  switch (l.hair) {
    case 'bun': cap(.255, 1.62); k.ball(.115, l.hairC, 0, HY + .06, -.27); if (l.main !== '#F7EFE0') k.add(new THREE.TorusGeometry(.1, .03, 5, 9), '#FFF6E3', [0, HY + .06, -.27]); break;
    case 'long': cap(.258, 1.66); k.add(new THREE.BoxGeometry(.38, .46, .13), l.hairC, [0, HY - .2, -.18], [.1, 0, 0]); break;
    case 'bob': cap(.265, 1.68); k.add(new THREE.BoxGeometry(.44, .24, .26), l.hairC, [0, HY - .08, -.13]); break;
    case 'braid': cap(.255, 1.62); break;
    case 'short': cap(.252, 1.5); k.box(.3, .06, .08, l.hairC, 0, HY + .17, .13); break;
    case 'curly': cap(.25, 1.5); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; k.ball(.085, l.hairC, Math.cos(a) * .17, HY + .17 + (i % 2) * .03, Math.sin(a) * .16 - .03); } k.ball(.1, l.hairC, 0, HY + .25, -.02); break;
    case 'balding': k.add(new THREE.TorusGeometry(.205, .055, 5, 12, 3.7), l.hairC, [0, HY + .015, -.015], [Math.PI / 2, 0, 2.86]); break;
    case 'turban': k.ball(.27, l.hairC, 0, HY + .17, -.02, [1.02, .66, 1]).add(new THREE.TorusGeometry(.215, .065, 6, 12), shade(l.hairC, -.06), [0, HY + .1, 0], [1.35, 0, 0]).ball(.045, '#F2B33D', 0, HY + .2, .25).cyl(.0, .04, .18, '#FFF6E3', 0, HY + .25, .22, 5); break;
    case 'cap': k.add(new THREE.SphereGeometry(.25, 10, 5, 0, Math.PI * 2, 0, 1.45), l.hairC, [0, HY + .04, -.01], [-.1, 0, 0]); if (l.outfit === 'apron') k.cyl(.23, .19, .17, l.hairC, 0, HY + .2, -.02, 10); else k.box(.26, .03, .16, l.hairC, 0, HY + .08, .26); break;
  }
  if (l.prop === 'camera') k.box(.24, .16, .12, '#17131F', 0, .93, .27).cyl(.055, .06, .1, '#4A4458', 0, .96, .37, 9, [Math.PI / 2, 0, 0]).box(.08, .04, .05, '#E9AE4E', 0, 1.09, .27);
  if (l.prop === 'cane') k.cyl(.018, .018, .8, '#6B4226', .36, 0, .16, 6).ball(.035, '#E9AE4E', .36, .81, .16);
  if (l.prop === 'balloon') k.cyl(.007, .007, 1.1, '#FFF6E3', .32, .75, 0, 4).ball(.23, '#C94C6E', .32, 2.05, 0, [1, 1.15, 1]);
  if (l.prop === 'dhol') k.cyl(.2, .2, .52, '#B3203F', 0, .74, .32, 12, [0, 0, Math.PI / 2]).cyl(.215, .215, .05, '#FBF1DC', -.27, .975, .32, 12, [0, 0, Math.PI / 2]).cyl(.215, .215, .05, '#FBF1DC', .27, .975, .32, 12, [0, 0, Math.PI / 2]).cyl(.207, .207, .05, '#F2B33D', 0, .975, .32, 12, [0, 0, Math.PI / 2]);
  if (l.prop === 'bag') k.box(.2, .17, .08, '#C94C6E', .32, .56, .04).add(new THREE.TorusGeometry(.07, .012, 4, 8, Math.PI), '#F2B33D', [.32, .73, .04]);
  const root = new THREE.Group(), bodyG = new THREE.Group(); root.add(bodyG); bodyG.add(k.mesh(MAT, true, false));
  const sleeve = l.outfit === 'saree' ? shade(l.trim, -.12) : l.main;
  const arm = (s: number) => { const a = new Kit().cyl(.058, .05, .24, sleeve, 0, -.24, 0, 7).cyl(.043, .038, .19, l.outfit === 'saree' || l.outfit === 'apron' ? l.skin : sleeve, 0, -.42, 0, 7).ball(.052, l.skin, 0, -.45, 0); if (skirt) a.cyl(.05, .05, .035, '#F2B33D', 0, -.39, 0, 7); const m = a.mesh(MAT, false, false); m.position.set(s * .2 * W, 1.15, 0); m.rotation.z = s * .16; bodyG.add(m); return m; };
  const f: Figure = { root, bodyG, armL: arm(-1), armR: arm(1), skirt, phase: Math.random() * 6 };
  if (!skirt) { const leg = (s: number) => { const m = new Kit().cyl(.075, .058, .5, l.outfit === 'suit' ? dark : l.outfit === 'apron' ? '#3A3348' : '#FBF1DC', 0, -.52, 0, 7).box(.1, .07, .19, l.outfit === 'suit' ? '#1B1220' : '#8A4B2A', 0, -.57, .035).mesh(MAT, false, false); m.position.set(s * .09, .57, 0); bodyG.add(m); return m; }; f.legL = leg(-1); f.legR = leg(1); }
  root.scale.setScalar(l.scale ?? 1); return f;
}
export type Pose = 'idle' | 'walk' | 'run' | 'talk' | 'dance' | 'eat' | 'wave' | 'sit' | 'photo';
/** Code-driven animation: bob, stride, gestures. */
export function animate(f: Figure, pose: Pose, t: number, calm: boolean) {
  const s = t + f.phase, b = f.bodyG, A = f.armL.rotation, B = f.armR.rotation; let y = 0, rz = 0, rx = 0, la = 0, ra = 0, leg = 0, sway = 0;
  if (pose === 'walk' || pose === 'run') { const w = pose === 'run' ? 13 : 8.5, a = pose === 'run' ? .95 : .55; leg = Math.sin(s * w) * a; la = -leg; ra = leg; y = Math.abs(Math.cos(s * w)) * .045; rz = Math.sin(s * w) * (f.skirt ? .055 : .03); rx = pose === 'run' ? .16 : .04; }
  else if (pose === 'talk') { la = -.5 - Math.sin(s * 3.1) * .35; ra = -.7 + Math.sin(s * 4.3) * .45; y = Math.sin(s * 4) * .01; rz = Math.sin(s * 1.7) * .03; }
  else if (pose === 'dance') { la = -2.5 + Math.sin(s * 6) * .4; ra = -2.5 - Math.sin(s * 6) * .4; y = Math.abs(Math.sin(s * 6)) * .09; rz = Math.sin(s * 3) * .13; leg = Math.sin(s * 6) * .35; sway = Math.sin(s * 3) * .5; }
  else if (pose === 'eat') { la = -1; ra = -1.15 - Math.max(0, Math.sin(s * 3)) * .75; }
  else if (pose === 'wave') { ra = -2.75 + Math.sin(s * 11) * .28; rz = Math.sin(s * 5) * .04; y = Math.abs(Math.sin(s * 5)) * .03; }
  else if (pose === 'photo') { la = ra = -1.35; }
  else { y = Math.sin(s * 1.8) * .009; la = Math.sin(s * 1.3) * .06; ra = -la; rz = Math.sin(s * .8) * .015; }
  if (calm) { y = 0; rz = 0; sway = 0; } const k = .3; b.position.y += (y - b.position.y) * k; b.rotation.z += (rz - b.rotation.z) * k; b.rotation.x += (rx - b.rotation.x) * k; b.rotation.y += (sway - b.rotation.y) * k; A.x += (la - A.x) * k; B.x += (ra - B.x) * k; if (f.legL) { f.legL.rotation.x = leg; f.legR!.rotation.x = -leg; }
}
