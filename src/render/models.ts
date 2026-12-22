import * as THREE from 'three';
import type { Look } from '../game/config/npcProfiles';
import { Kit, MAT } from './geo';
/** Festive low-poly people. Built facing +z, about 1.7 m tall, from a Look description. */
/** `bodyG` pivots at the hips, `head` at the neck, arms at shoulder and elbow, so figures can bow, look down and hold things. */
export interface Figure { root: THREE.Group; bodyG: THREE.Group; hip: number; head: THREE.Mesh; lower?: THREE.Mesh; armL: THREE.Mesh; armR: THREE.Mesh; foreL: THREE.Mesh; foreR: THREE.Mesh; legL?: THREE.Mesh; legR?: THREE.Mesh; skirt: boolean; phase: number }
const shade = (c: string, k: number) => '#' + new THREE.Color(c).offsetHSL(0, 0, k).getHexString();
export function buildFigure(l: Look): Figure {
  const k = new Kit(), hd = new Kit(), lo = new Kit(), skirt = l.outfit === 'saree' || l.outfit === 'lehenga' || l.outfit === 'dress', W = l.wide ?? 1, HY = 1.4, dark = shade(l.main, -.1);
  // --- clothes
  if (l.outfit === 'saree') {
    lo.cyl(.17 * W, .31 * W, .78, l.main, 0, .03, 0, 12, undefined, dark).cyl(.315 * W, .325 * W, .07, l.trim, 0, .02, 0, 12);
    k.cyl(.15 * W, .19 * W, .4, shade(l.trim, -.12), 0, .78, 0, 10);
    k.add(new THREE.BoxGeometry(.17, .56, .05), l.main, [.02, .98, .165], [-.1, 0, .62]).add(new THREE.BoxGeometry(.035, .58, .055), l.trim, [.09, 1.02, .165], [-.1, 0, .62]);
    k.add(new THREE.BoxGeometry(.24, .78, .05), l.main, [-.13, .83, -.18], [.12, 0, 0], undefined, dark).add(new THREE.BoxGeometry(.25, .07, .055), l.trim, [-.13, .45, -.225], [.12, 0, 0]);
  } else if (l.outfit === 'lehenga') {
    lo.cyl(.16, .46, .8, l.main, 0, .03, 0, 14, undefined, shade(l.main, -.08)).cyl(.455, .475, .09, l.trim, 0, .02, 0, 14).cyl(.33, .345, .04, l.trim, 0, .32, 0, 14); k.cyl(.15, .18, .38, l.main, 0, .8, 0, 10).cyl(.185, .19, .05, l.trim, 0, .8, 0, 10);
    if (l.veil) hd.add(new THREE.SphereGeometry(.29, 10, 6, 0, Math.PI * 2, 0, 1.7), l.main, [0, HY + .03, -.05], [-.35, 0, 0]); k.add(new THREE.BoxGeometry(.4, .62, .04), l.main, [0, 1.02, -.25], [.14, 0, 0]);
    k.add(new THREE.TorusGeometry(.13, .022, 5, 12), l.trim, [0, 1.14, .05], [1.25, 0, 0]);
  } else if (l.outfit === 'dress') {
    for (const s of [-1, 1]) lo.cyl(.055, .045, .42, l.skin, s * .09, .04, 0, 7).box(.1, .07, .19, l.trim, s * .09, 0, .035);
    lo.cyl(.165 * W, .36 * W, .46, l.main, 0, .36, 0, 14, undefined, dark).cyl(.355 * W, .37 * W, .06, l.trim, 0, .35, 0, 14); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; lo.ball(.03, l.trim, Math.cos(a) * .285 * W, .54 + (i % 2) * .08, Math.sin(a) * .285 * W); }
    k.cyl(.16 * W, .175 * W, .4, l.main, 0, .8, 0, 10).cyl(.18 * W, .185 * W, .055, l.trim, 0, .8, 0, 10).add(new THREE.TorusGeometry(.1, .025, 5, 12), l.trim, [0, 1.17, .03], [1.35, 0, 0]);
  } else if (l.outfit === 'tshirt' || l.outfit === 'shirt') {
    const s = l.outfit === 'shirt'; k.cyl(.165 * W, .195 * W, .5, l.main, 0, .7, 0, 10, undefined, dark).cyl(.17 * W, .165 * W, .16, l.bottom ?? '#3E5C86', 0, .55, 0, 10);
    if (s) { k.add(new THREE.BoxGeometry(.03, .44, .02), l.trim, [0, .95, .185 * W], [-.06, 0, 0]).box(.09, .08, .02, shade(l.main, -.07), .09, .97, .172 * W); for (const c of [-1, 1]) k.box(.1, .045, .06, l.trim, c * .06, 1.15, .1, [.3, 0, c * -.35]); for (let i = 0; i < 4; i++) k.ball(.014, dark, 0, .8 + i * .1, .2 * W); }
    else k.cyl(.185 * W, .19 * W, .09, l.trim, 0, .86, 0, 10).cyl(.085, .09, .04, l.trim, 0, 1.17, 0, 10);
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
  hd.ball(.235, l.skin, 0, HY, 0, [1, 1.04, .98], 2);
  for (const s of [-1, 1]) hd.ball(.03, '#1B1220', s * .085, HY + .015, .215, [1, 1.35, .6], 1).ball(.035, l.skin, s * .232, HY, 0, [.6, 1, .8]);
  hd.ball(.034, shade(l.skin, -.05), 0, HY - .045, .235, [1, 1, .9]);
  if (l.moustache) hd.add(new THREE.BoxGeometry(.13, .02, .02), l.hairC === '#E6E2DA' ? '#CFC8BC' : '#2A1D18', [0, HY - .085, .222]); else hd.add(new THREE.BoxGeometry(.075, .018, .02), '#7A2E35', [0, HY - .115, .212]);
  if (l.beard) hd.add(new THREE.SphereGeometry(.225, 9, 5, 0, Math.PI * 2, 1.95, 1.2), '#20140F', [0, HY + .005, .025]);
  if (l.bindi) hd.ball(.018, '#C2203F', 0, HY + .1, .222);
  if (l.glasses) { for (const s of [-1, 1]) hd.add(new THREE.TorusGeometry(.06, .011, 4, 10), '#2A2030', [s * .085, HY + .015, .232]); hd.box(.05, .012, .012, '#2A2030', 0, HY + .02, .24); }
  const cap = (r: number, th: number, tilt = -.35, z = -.02) => hd.add(new THREE.SphereGeometry(r, 10, 6, 0, Math.PI * 2, 0, th), l.hairC, [0, HY + .02, z], [tilt, 0, 0]);
  switch (l.hair) {
    case 'bun': cap(.255, 1.62); hd.ball(.115, l.hairC, 0, HY + .06, -.27); if (l.main !== '#F7EFE0') hd.add(new THREE.TorusGeometry(.1, .03, 5, 9), '#FFF6E3', [0, HY + .06, -.27]); break;
    case 'long': cap(.258, 1.66); hd.add(new THREE.BoxGeometry(.38, .46, .13), l.hairC, [0, HY - .2, -.18], [.1, 0, 0]); break;
    case 'bob': cap(.265, 1.68); hd.add(new THREE.BoxGeometry(.44, .24, .26), l.hairC, [0, HY - .08, -.13]); break;
    case 'braid': cap(.255, 1.62); hd.cyl(.05, .042, .3, l.hairC, .2, HY - .42, .06, 7).cyl(.042, .022, .16, l.hairC, .2, HY - .57, .06, 7).ball(.034, '#C94C6E', .2, HY - .56, .06); break;
    case 'short': cap(.252, 1.5); hd.box(.3, .06, .08, l.hairC, 0, HY + .17, .13); break;
    case 'curly': cap(.25, 1.5); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; hd.ball(.085, l.hairC, Math.cos(a) * .17, HY + .17 + (i % 2) * .03, Math.sin(a) * .16 - .03); } hd.ball(.1, l.hairC, 0, HY + .25, -.02); break;
    case 'balding': hd.add(new THREE.TorusGeometry(.205, .055, 5, 12, 3.7), l.hairC, [0, HY + .015, -.015], [Math.PI / 2, 0, 2.86]); break;
    case 'turban': hd.ball(.27, l.hairC, 0, HY + .17, -.02, [1.02, .66, 1]).add(new THREE.TorusGeometry(.215, .065, 6, 12), shade(l.hairC, -.06), [0, HY + .1, 0], [1.35, 0, 0]).ball(.045, '#F2B33D', 0, HY + .2, .25).cyl(.0, .04, .18, '#FFF6E3', 0, HY + .25, .22, 5); break;
    case 'cap': hd.add(new THREE.SphereGeometry(.25, 10, 5, 0, Math.PI * 2, 0, 1.45), l.hairC, [0, HY + .04, -.01], [-.1, 0, 0]); if (l.outfit === 'apron') hd.cyl(.23, .19, .17, l.hairC, 0, HY + .2, -.02, 10); else hd.box(.26, .03, .16, l.hairC, 0, HY + .08, .26); break;
  }
  if (l.hair === 'partyhat' || l.hair === 'tophat' || l.hair === 'sunhat') {
    hd.add(new THREE.SphereGeometry(.252, 10, 6, 0, Math.PI * 2, 0, 1.5), '#2B1712', [0, HY + .02, -.02], [-.35, 0, 0]);
    if (l.hair === 'partyhat') { hd.cyl(0, .15, .34, l.hairC, 0, HY + .2, -.02, 12).ball(.055, '#FFFFFF', 0, HY + .55, -.02); for (let i = 0; i < 7; i++) { const a = i * 2.4, q = i / 7; hd.ball(.024, '#FFFFFF', Math.cos(a) * .14 * (1 - q * .85), HY + .23 + q * .26, -.02 + Math.sin(a) * .14 * (1 - q * .85)); } }
    else if (l.hair === 'tophat') hd.cyl(.27, .27, .03, l.hairC, 0, HY + .17, -.02, 16).cyl(.18, .165, .3, l.hairC, 0, HY + .18, -.02, 14).cyl(.17, .17, .05, l.trim, 0, HY + .2, -.02, 14);
    else hd.cyl(.4, .43, .03, l.hairC, 0, HY + .13, -.02, 18).cyl(.16, .235, .16, l.hairC, 0, HY + .15, -.02, 14, undefined, shade(l.hairC, -.05)).cyl(.238, .242, .045, '#C8553D', 0, HY + .155, -.02, 14);
  }
  if (l.prop === 'camera') k.box(.24, .16, .12, '#17131F', 0, .93, .27).cyl(.055, .06, .1, '#4A4458', 0, .96, .37, 9, [Math.PI / 2, 0, 0]).box(.08, .04, .05, '#E9AE4E', 0, 1.09, .27);
  if (l.prop === 'cane') k.cyl(.018, .018, .8, '#6B4226', .36, 0, .16, 6).ball(.035, '#E9AE4E', .36, .81, .16);
  if (l.prop === 'balloon') k.cyl(.007, .007, 1.1, '#FFF6E3', .32, .75, 0, 4).ball(.23, '#C94C6E', .32, 2.05, 0, [1, 1.15, 1]);
  if (l.prop === 'dhol') k.cyl(.2, .2, .52, '#B3203F', 0, .74, .32, 12, [0, 0, Math.PI / 2]).cyl(.215, .215, .05, '#FBF1DC', -.27, .975, .32, 12, [0, 0, Math.PI / 2]).cyl(.215, .215, .05, '#FBF1DC', .27, .975, .32, 12, [0, 0, Math.PI / 2]).cyl(.207, .207, .05, '#F2B33D', 0, .975, .32, 12, [0, 0, Math.PI / 2]);
  if (l.prop === 'bag') k.box(.2, .17, .08, '#C94C6E', .32, .56, .04).add(new THREE.TorusGeometry(.07, .012, 4, 8, Math.PI), '#F2B33D', [.32, .73, .04]);
  if (l.mala) for (let i = 0; i < 15; i++) { const a = -2.5 + i / 14 * 5, q = Math.cos(a); k.ball(.036, i % 3 ? '#EE8B22' : '#FFF1D6', Math.sin(a) * .15, .97 + (1 - q) * .1, .2 + q * .03 - (1 - q) * .1); }
  const root = new THREE.Group(), bodyG = new THREE.Group(); root.add(bodyG); const hip = skirt ? .8 : .57, seat = (q: Kit, y: number, at: number) => { const m = q.mesh(MAT, true, false); m.geometry.translate(0, -y, 0); m.position.y = at; return m; }; bodyG.position.y = hip; bodyG.add(seat(k, hip, 0)); const head = seat(hd, 1.2, 1.2 - hip); bodyG.add(head); const lower = skirt ? seat(lo, 0, 0) : undefined; if (lower) root.add(lower);
  const sleeve = l.outfit === 'saree' ? shade(l.trim, -.12) : l.main;
  const arm = (s: number) => {
    const m = new Kit().cyl(.058, .05, .24, sleeve, 0, -.24, 0, 7).mesh(MAT, false, false), a = new Kit().cyl(.045, .038, .19, ['saree', 'apron', 'tshirt', 'dress'].includes(l.outfit) ? l.skin : sleeve, 0, -.19, 0, 7).ball(.052, l.skin, 0, -.22, 0).ball(.046, sleeve, 0, 0, 0); if (skirt && l.outfit !== 'dress') a.cyl(.05, .05, .035, '#F2B33D', 0, -.16, 0, 7);
    const f = a.mesh(MAT, false, false); f.position.y = -.23; m.add(f); m.position.set(s * .2 * W, 1.15 - hip, 0); m.rotation.z = s * .16; bodyG.add(m); return [m, f]; };
  const [armL, foreL] = arm(-1), [armR, foreR] = arm(1), f: Figure = { root, bodyG, hip, head, lower, armL, armR, foreL, foreR, skirt, phase: Math.random() * 6 };
  if (!skirt) { const leg = (s: number) => { const m = new Kit().cyl(.075, .058, .5, l.bottom ?? (l.outfit === 'suit' ? dark : l.outfit === 'apron' ? '#3A3348' : '#FBF1DC'), 0, -.52, 0, 7).box(.1, .07, .19, l.outfit === 'suit' ? '#1B1220' : '#8A4B2A', 0, -.57, .035).mesh(MAT, false, false); m.position.set(s * .09, .57, 0); root.add(m); return m; }; f.legL = leg(-1); f.legR = leg(1); }
  root.scale.setScalar(l.scale ?? 1); return f;
}
export type Pose = 'idle' | 'walk' | 'run' | 'talk' | 'dance' | 'eat' | 'wave' | 'sit' | 'photo' | 'pranam' | 'namaste' | 'bless' | 'smile';
/** What the hands are busy with. It overrides the arms of whatever the legs are doing. */
export type Hold = 'gift' | 'plate' | 'cup' | 'small' | 'phone' | 'phonegift' | null;
/** Code-driven animation: bob, stride, gestures. Arm angles are shoulder then elbow, negative is forward. */
export function animate(f: Figure, pose: Pose, t: number, calm: boolean, hold: Hold = null) {
  const s = t + f.phase, b = f.bodyG; let y = 0, rz = 0, rx = 0, la = 0, ra = 0, le = -.18, re = -.18, lz = -.16, rrz = .16, leg = 0, sway = 0, nod = 0, turn = 0, crouch = 0, lf = 0, rf = 0; // lf, rf bring the hands together
  if (pose === 'walk' || pose === 'run') { const w = pose === 'run' ? 13 : 8.5, a = pose === 'run' ? .95 : .55; leg = Math.sin(s * w) * a; la = -leg; ra = leg; le = re = pose === 'run' ? -1.3 : -.35; y = Math.abs(Math.cos(s * w)) * .045; rz = Math.sin(s * w) * (f.skirt ? .055 : .03); rx = pose === 'run' ? .16 : .04; }
  else if (pose === 'talk') { la = -.3 - Math.sin(s * 3.1) * .25; ra = -.4 + Math.sin(s * 4.3) * .3; le = -.9 - Math.sin(s * 2.3) * .3; re = -1.1 + Math.sin(s * 3.7) * .4; y = Math.sin(s * 4) * .01; rz = Math.sin(s * 1.7) * .03; nod = Math.sin(s * 2.6) * .07; }
  else if (pose === 'dance') { la = -2.5 + Math.sin(s * 6) * .4; ra = -2.5 - Math.sin(s * 6) * .4; le = re = -.5 + Math.sin(s * 6) * .3; y = Math.abs(Math.sin(s * 6)) * .09; rz = Math.sin(s * 3) * .13; leg = Math.sin(s * 6) * .35; sway = Math.sin(s * 3) * .5; }
  else if (pose === 'eat') { la = -.35; le = -1.05; const bite = Math.max(0, Math.sin(s * 3)); ra = -.35 - bite * .3; re = -1.05 - bite * 1.15; rrz = .1 - bite * .1; rf = -bite * .75; nod = .12 + bite * .1; }
  else if (pose === 'wave') { ra = -2.75 + Math.sin(s * 11) * .12; re = -.3 + Math.sin(s * 11) * .3; rz = Math.sin(s * 5) * .04; y = Math.abs(Math.sin(s * 5)) * .03; }
  else if (pose === 'photo') { la = ra = -.4; le = re = -1.1; lz = .1; rrz = -.1; }
  else if (pose === 'pranam') { crouch = 1; rx = f.skirt ? 1.15 : 1.38; la = ra = -rx - .22; le = re = -.1; lz = .12; rrz = -.12; nod = .25; }
  else if (pose === 'namaste') { la = ra = -.45; le = re = -1.9; lz = .1; rrz = -.1; lf = .72; rf = -.72; rx = .1; nod = .22; }
  else if (pose === 'bless') { ra = -1.05; re = -.25; rrz = 0; rx = .2; nod = .4; la = 0; }
  else if (pose === 'smile') { ra = -2.5; re = -.35; rrz = .3; la = -.1; y = Math.sin(s * 3) * .01; }
  else { y = Math.sin(s * 1.8) * .009; la = Math.sin(s * 1.3) * .06; ra = -la; rz = Math.sin(s * .8) * .015; turn = Math.sin(s * .5) * .25; }
  if (hold && pose !== 'pranam') {
    if (hold === 'phone' || hold === 'phonegift') { ra = -.42; re = -1.68; rrz = -.05; rf = -.72; if (hold === 'phone') { la = -.4; le = -1.6; lz = .05; lf = .62; } else { la = -.1; le = -1.25; lz = -.3; } nod = .5; turn = 0; }
    if (hold === 'gift') { la = ra = -.35; le = re = -1.02; lz = rrz = 0; }
    if (hold === 'plate') { la = -.35; le = -1.2; lz = .12; }
    if (hold === 'cup' && pose !== 'eat') { ra = -.35; re = -1.15; rrz = 0; }
    if (hold === 'small') { la = ra = -.35; le = re = -1.1; lz = 0; rrz = 0; lf = .3; rf = -.3; }
  }
  if (calm) { y = 0; rz = 0; sway = 0; turn = 0; } const k = .24, to = (o: THREE.Euler, a: 'x' | 'y' | 'z', v: number) => { o[a] += (v - o[a]) * k; };
  const low = crouch * (f.skirt ? .26 : .14); b.position.y += (f.hip + y - low - b.position.y) * k; if (f.lower) f.lower.scale.y += (1 - low / f.hip - f.lower.scale.y) * k; to(b.rotation, 'x', rx); to(b.rotation, 'y', sway); to(b.rotation, 'z', rz); to(f.head.rotation, 'x', nod); to(f.head.rotation, 'y', turn);
  to(f.armL.rotation, 'x', la); to(f.armL.rotation, 'z', lz); to(f.armR.rotation, 'x', ra); to(f.armR.rotation, 'z', rrz); to(f.foreL.rotation, 'x', le); to(f.foreR.rotation, 'x', re); to(f.foreL.rotation, 'z', lf); to(f.foreR.rotation, 'z', rf);
  if (f.legL) { f.legL.rotation.x = leg; f.legR!.rotation.x = -leg; const q = 1 - low / .57; for (const m of [f.legL, f.legR!]) { m.scale.y += (q - m.scale.y) * k; m.position.y = .57 * m.scale.y + .03 * (1 - m.scale.y); } }
}
