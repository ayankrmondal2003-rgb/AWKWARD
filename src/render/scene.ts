import * as THREE from 'three';
import { ANCHORS, SIZE, groundY } from '../game/config/venue';
import { BAL } from '../game/config/balance';
import { PLAYER_LOOK, PROFILES, type Look } from '../game/config/npcProfiles';
import { onDanceFloor } from '../game/ai/fsm';
import { rangeOf } from '../game/ai/perception';
import { dist, lineOfSight } from '../game/core/collision';
import { allDone, allTargets, openSpots, quest, task, type Target } from '../game/systems/missions';
import { LAYOUTS, WEDDING_VIEW } from '../game/config/layouts';
import { applyWorld, cur, type WorldId } from '../game/config/worlds';
import type { Npc, World } from '../game/core/types';
import { MAT, Kit } from './geo';
import { animate, buildFigure, type Figure, type Hold, type Pose } from './models';
import { buildVenue } from './venueMesh';
import { buildWorld, taskItem } from './worldVenue';
export interface ViewOptions { quality: 'high' | 'low'; reducedMotion: boolean; cones: boolean }
const PITCH = 35 * Math.PI / 180, DIR = new THREE.Vector3(Math.cos(PITCH) * Math.SQRT1_2, Math.sin(PITCH), Math.cos(PITCH) * Math.SQRT1_2);
export class View {
  renderer: THREE.WebGLRenderer; scene = new THREE.Scene(); cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 120); target = new THREE.Vector3(15, 0, SIZE.d - 5); zoom = 1; venue: ReturnType<typeof buildVenue>; world: WorldId = 'wedding'; hemi: THREE.HemisphereLight;
  figs = new Map<string, Figure>(); player: Figure; sun: THREE.DirectionalLight; markers: THREE.Mesh[] = []; cones: THREE.Mesh[] = []; items: Record<string, THREE.Object3D> = {}; held: Record<string, THREE.Mesh> = {}; petals: THREE.Points; ring: THREE.Mesh; portraits: Record<string, string> = {}; targets: Target[] = []; t = 0; w = 1; h = 1; coneAt = 0; step = 0; studio = false; spin = 0; spinHeld = false; showFor = 0; studioScene?: { sc: THREE.Scene; cam: THREE.PerspectiveCamera }; shower = 0; menu = true;
  constructor(public canvas: HTMLCanvasElement, public opt: ViewOptions, world: WorldId = 'wedding', look: Look = PLAYER_LOOK) {
    applyWorld(world); this.venue = this.build();
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); const r = this.renderer; r.toneMapping = THREE.NoToneMapping; r.shadowMap.type = THREE.PCFShadowMap; r.setClearColor('#2C1C3D');
    const s = this.scene; this.hemi = new THREE.HemisphereLight('#FFF3E0', '#8B6A9C', 2.1); s.add(this.hemi); this.sun = new THREE.DirectionalLight('#FFDDA8', 1.75); this.sun.position.set(30, 26, 8.5); this.sun.target.position.set(21, 0, 16.5); const c = this.sun.shadow.camera; c.left = -28; c.right = 28; c.top = 25; c.bottom = -25; c.near = 1; c.far = 60; this.sun.shadow.mapSize.set(3072, 3072); this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .03; s.add(this.sun, this.sun.target, this.venue.group);
    for (const p of PROFILES) { const f = buildFigure(p.look); this.figs.set(p.id, f); s.add(f.root); } this.player = buildFigure(look); s.add(this.player.root);
    this.ring = new THREE.Mesh(new THREE.RingGeometry(.42, .54, 26), new THREE.MeshBasicMaterial({ color: '#3FE0C2', transparent: true, opacity: .95, depthTest: false })); this.ring.rotation.x = -Math.PI / 2; this.ring.renderOrder = 2; s.add(this.ring);
    const og = new THREE.OctahedronGeometry(.2); for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(og, new THREE.MeshBasicMaterial({ color: '#FFC73A', depthTest: false, transparent: true })); m.scale.y = 1.45; m.renderOrder = 5; m.visible = false; this.markers.push(m); s.add(m); }
    for (let i = 0; i < 4; i++) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(20 * 9), 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#FFC73A', transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false })); m.frustumCulled = false; m.renderOrder = 1; m.visible = false; this.cones.push(m); s.add(m); }
    const item = (k: string, kit: Kit) => { const m = kit.mesh(MAT); m.visible = false; this.items[k] = m; s.add(m); };
    item('toy', new Kit().ball(.2, '#6AA7D8', 0, .3, 0).ball(.13, '#6AA7D8', 0, .48, .16).cyl(.03, .04, .2, '#6AA7D8', 0, .28, .3, 6, [.5, 0, 0]).ball(.09, '#F29BB0', .14, .5, .1, [.4, 1, 1]).ball(.09, '#F29BB0', -.14, .5, .1, [.4, 1, 1]));
    item('phone', new Kit().box(.2, .04, .36, '#1B1220', 0, .05, 0).box(.17, .01, .31, '#7FE3FF', 0, .09, 0)); item('earbuds', new Kit().box(.24, .12, .2, '#FFFFFF', .9, .5, 0).box(.06, .02, .02, '#24806F', .9, .56, .1)); const held = (k: string, kit: Kit) => { const m = kit.mesh(MAT); m.visible = false; this.held[k] = m; }; held('gift', new Kit().box(.34, .26, .26, '#C94C6E', 0, 0, 0).box(.36, .27, .06, '#F2B33D', 0, 0, 0).ball(.07, '#F2B33D', 0, .3, 0)); held('plate', new Kit().cyl(.19, .15, .04, '#FFFFFF', 0, 0, 0, 12).ball(.07, '#D9572B', .05, .06, 0).ball(.06, '#E7B53C', -.06, .06, .03)); held('mobile', new Kit().box(.1, .19, .018, '#1B1220', 0, -.095, 0).box(.086, .165, .006, '#9BE8FF', 0, -.083, -.011).ball(.012, '#6B5B80', .03, .07, .011)); item('joota', new Kit().box(.13, .09, .32, '#C98A2E', -.1, .03, 0).box(.13, .09, .32, '#C98A2E', .1, .03, 0).cyl(0, .05, .14, '#F2B33D', -.1, .06, .2, 6, [.6, 0, 0]).cyl(0, .05, .14, '#F2B33D', .1, .06, .2, 6, [.6, 0, 0]).ball(.03, '#C94C6E', -.1, .13, .08).ball(.03, '#C94C6E', .1, .13, .08)); held('cup', new Kit().cyl(.07, .05, .13, '#B5683A', 0, 0, 0, 8));
    item('joota:diwali', new Kit().box(.42, .13, .3, '#C2185B', 0, .02, 0).box(.44, .05, .32, '#FFD166', 0, .14, 0).box(.13, .04, .13, '#F4F1EA', -.09, .19, 0, [0, .78, 0]).box(.13, .04, .13, '#F4F1EA', .1, .19, .02, [0, .78, 0]));
    item('joota:birthday', new Kit().box(.34, .05, .2, '#FFFFFF', 0, .02, 0).cyl(.025, .025, .26, '#FF5D8F', -.1, .06, 0, 6).cyl(.025, .025, .26, '#FFC93C', 0, .06, 0, 6).cyl(.025, .025, .26, '#2BB9A9', .1, .06, 0, 6).ball(.035, '#FF9A2E', -.1, .36, 0, [1, 1.7, 1], 0).ball(.035, '#FF9A2E', 0, .36, 0, [1, 1.7, 1], 0).ball(.035, '#FF9A2E', .1, .36, 0, [1, 1.7, 1], 0));
    item('joota:reunion', new Kit().box(.4, .09, .32, '#8A3B2A', 0, .03, 0).box(.38, .07, .3, '#FFF6E3', .015, .04, 0).box(.4, .025, .32, '#A34A35', 0, .12, 0).box(.18, .012, .14, '#FFD166', 0, .145, 0));
    item('joota:engagement', new Kit().box(.26, .12, .24, '#6A41A6', 0, .02, 0).box(.26, .16, .05, '#7F51BC', 0, .13, -.12, [-.25, 0, 0]).add(new THREE.TorusGeometry(.06, .016, 6, 14), '#FFCF4A', [0, .2, 0]).add(new THREE.OctahedronGeometry(.04), '#C9F6FF', [0, .28, 0]));
    item('joota:housewarming', new Kit().add(new THREE.TorusGeometry(.1, .02, 6, 14), '#E5AE3C', [0, .2, 0]).box(.05, .24, .025, '#E5AE3C', -.05, -.08, 0, [0, 0, -.3]).box(.05, .24, .025, '#C9CDD2', .07, -.08, 0, [0, 0, .3]).ball(.07, '#C8553D', .14, .2, 0));
    const n = 240, pos = new Float32Array(n * 3), col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos.set([Math.random() * SIZE.w, Math.random() * 6, Math.random() * SIZE.d], i * 3); new THREE.Color(['#FF9FB6', '#FFC73A', '#FF8A3C'][i % 3]).toArray(col, i * 3); } const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3)); this.petals = new THREE.Points(pg, new THREE.PointsMaterial({ size: 4, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: .85 })); s.add(this.petals);
    for (const k of ['toy', 'joota']) this.held[k] = new THREE.Mesh((this.items[k] as THREE.Mesh).geometry, MAT); this.attach(); this.lights(); this.makePortraits(); this.apply(opt); this.resize();
  }
  build() { return cur.id === 'wedding' ? buildVenue() : buildWorld(); }
  taskMeshes: { id: string; flag: string; pre: THREE.Mesh | null; post: THREE.Mesh | null; twin: boolean }[] = []; taskWorld: World | null = null;
  /** Diyas, balloons, boxes... each with a before and an after. */
  syncTasks(w: World) {
    if (this.taskWorld !== w) {
      for (const t of this.taskMeshes) for (const m of [t.pre, t.post]) if (m) { m.removeFromParent(); m.geometry.dispose(); } this.taskMeshes = []; this.taskWorld = w;
      for (const m of w.missions) { const t = task(m.id); if (!t?.item || !t.spots) continue; t.spots.forEach(([x, z], i) => { const mk = (d: boolean) => { const k = taskItem(t.item!, d); if (!k) return null; const o = k.mesh(MAT); o.position.set(x, groundY(x, z), z); this.scene.add(o); return o; }; this.taskMeshes.push({ id: m.id, flag: 's' + i, pre: mk(false), post: mk(true), twin: !!t.order }); }); }
    }
    for (const t of this.taskMeshes) { const m = w.missions.find(m => m.id === t.id)!, d = m.flags[t.flag]; if (t.pre) t.pre.visible = !d && (!t.twin || openSpots(m)[0]?.flag === t.flag); if (t.post) t.post.visible = d; }
    if (this.venue.lamps && this.world === 'engagement') { const m = w.missions.find(m => m.id === 'T2'); this.venue.lamps.visible = this.menu || !m || m.state === 'completed'; }
  }
  /** Light, sky and drifting petals, sparks or confetti for the current world. */
  lights() {
    const l = cur.light, c = this.petals.geometry.attributes.color as THREE.BufferAttribute, t = new THREE.Color(); this.world = cur.id; this.hemi.color.set(l.sky); this.hemi.groundColor.set(l.ground); this.hemi.intensity = l.hemi; this.sun.color.set(l.sun); this.sun.intensity = l.power; this.renderer.setClearColor(l.bg);
    for (let i = 0; i < c.count; i++) { t.set(cur.bits[i % cur.bits.length]); c.setXYZ(i, t.r, t.g, t.b); } c.needsUpdate = true; (this.petals.material as THREE.PointsMaterial).size = cur.id === 'birthday' ? 6 : 4;
    for (const [k, m] of Object.entries(this.items)) if (k.startsWith('joota')) m.visible = false; this.held.joota.visible = false; const g = (this.items[cur.id === 'wedding' ? 'joota' : 'joota:' + cur.id] as THREE.Mesh).geometry; this.held.joota.geometry = g;
  }
  /** Move the whole party: new place, new light, new clothes for everyone. */
  setWorld(id: WorldId, look: Look) {
    applyWorld(id); if (this.world !== id) {
      const s = this.scene, drop = (o: THREE.Object3D) => { o.removeFromParent(); o.traverse(m => { const x = m as THREE.Mesh; if (x.isMesh) { x.geometry.dispose(); for (const q of [x.material].flat()) if (q !== MAT) { (q as THREE.MeshBasicMaterial).map?.dispose(); q.dispose(); } } }); };
      drop(this.venue.group); this.venue = this.build(); s.add(this.venue.group); for (const p of PROFILES) { const o = this.figs.get(p.id)!, f = buildFigure(p.look); f.root.position.copy(o.root.position); f.root.rotation.copy(o.root.rotation); drop(o.root); this.figs.set(p.id, f); s.add(f.root); }
      this.studioScene = undefined; this.lights(); this.makePortraits();
    } this.setLook(look);
  }
  apply(o: ViewOptions) { this.opt = o; this.renderer.shadowMap.enabled = o.quality === 'high'; this.sun.castShadow = o.quality === 'high'; this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, o.quality === 'high' ? 2 : 1)); this.petals.visible = !o.reducedMotion && o.quality === 'high'; this.scene.traverse(m => { const x = m as THREE.Mesh; if (x.isMesh) for (const q of [x.material].flat()) q.needsUpdate = true; }); this.resize(); }
  resize() { this.w = innerWidth; this.h = innerHeight; this.renderer.setSize(this.w, this.h, false); }
  /** Head shots for dialogue and phone, rendered once from the same models. */
  /** Carried things are children of the body, so they follow every lean and turn. */
  attach() {
    const H = this.held, f = this.player, y = (v: number) => v - f.hip; for (const k of ['gift', 'plate', 'toy', 'joota', 'mobile']) f.bodyG.add(H[k]); f.foreR.add(H.cup); H.cup.position.set(0, -.25, .02); H.cup.rotation.x = 1.5;
    H.plate.position.set(-.12, y(.93), .34); H.toy.position.set(0, y(.72), .36); H.toy.scale.setScalar(.8); H.joota.position.set(0, y(.86), .32); H.mobile.position.set(0, y(1.08), .33); H.mobile.rotation.x = .55;
  }
  setLook(l: Look) {
    const old = this.player, at = old.root.parent, f = buildFigure(l); f.root.position.copy(old.root.position); f.root.rotation.copy(old.root.rotation); f.phase = old.phase; old.root.removeFromParent(); this.player = f; at?.add(f.root); this.attach(); const kept = new Set<unknown>(Object.values(this.held)); old.root.traverse(m => { const x = m as THREE.Mesh; if (x.isMesh && !kept.has(x)) x.geometry.dispose(); }); this.makePortraits(true);
  }
  makePortraits(mine = false) {
    const N = 160, rt = new THREE.WebGLRenderTarget(N, N, { samples: 4 }), sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .1, 10); sc.add(new THREE.HemisphereLight('#FFF3E0', '#8B6A9C', 2.2)); const l = new THREE.DirectionalLight('#FFDDA8', 1.7); l.position.set(2, 3, 4); sc.add(l); const old = new THREE.Color(); this.renderer.getClearColor(old);
    for (const [id, f] of [...(mine ? [] : this.figs), ['you', this.player] as [string, Figure]]) { const p = f.root.parent; sc.add(f.root); f.root.position.set(0, 0, 0); f.root.rotation.y = -.25; const k = f.root.scale.x; cam.position.set(0, 1.42 * k, 2.15 * k); cam.lookAt(0, 1.33 * k, 0); this.renderer.setClearColor('#000000', 0); this.portraits[id] = this.capture(sc, cam, rt); p?.add(f.root); }
    this.renderer.setRenderTarget(null); this.renderer.setClearColor(old, 1); rt.dispose();
  }
  poseOf(w: World, n: Npc): Pose { if (n.moving) return 'walk'; const e = w.encounter; if (n.fsm === 'encounter') { const o = e && e.selected >= 0 ? e.options[e.selected] : null; return o?.pose === 'pranam' ? 'bless' : o?.action === 'photo' ? 'photo' : 'talk'; } if (e && e.selected >= 0 && e.options[e.selected].action === 'photo' && (n.invited || n.id === 'bride' || n.id === 'groom')) return 'smile'; if (n.fsm === 'hail') return 'wave'; if (n.fsm === 'perform') { const g = n.goal.type; if (g === 'dance') return 'dance'; if (g === 'eat') return 'eat'; if (g === 'socialize') return 'talk'; } if (n.id === 'kabir' && !n.partnerId) return 'photo'; return 'idle'; }
  sipping(w: World) { return w.action?.key === 'use' && w.action.dur === BAL.items.chai.use; }
  project(x: number, y: number, z: number) { const v = new THREE.Vector3(x, y, z).project(this.cam); return { x: (v.x + 1) / 2 * this.w, y: (1 - v.y) / 2 * this.h }; }
  /** Character creator: your figure alone on a lit stage, beside or above the panel. */
  renderStudio(dt: number) {
    this.t += dt; const S = this.studioScene ??= this.makeStudio(), f = this.player, a = this.w / this.h, wide = a > 1, cam = S.cam; if (f.root.parent !== S.sc) S.sc.add(f.root); this.showFor -= dt; if (!this.spinHeld) this.spin += (Math.sin(this.t * .5) * .55 - this.spin) * Math.min(1, dt * 1.6);
    f.root.position.set(0, 0, 0); f.root.rotation.y = this.spin; for (const k in this.held) this.held[k].visible = false; animate(f, this.showFor > 0 ? 'namaste' : 'idle', this.t, this.opt.reducedMotion);
    cam.aspect = a; cam.fov = wide ? 24 : 34; cam.position.set(0, 1.15, wide ? 5.6 : 6.6); cam.lookAt(0, .92, 0); cam.setViewOffset(this.w, this.h, wide ? this.w * .24 : 0, wide ? 0 : this.h * .27, this.w, this.h); cam.updateProjectionMatrix(); this.renderer.render(S.sc, cam);
  }
  makeStudio() {
    const sc = new THREE.Scene(); sc.background = new THREE.Color(cur.ui.mid).lerp(new THREE.Color(cur.ui.deep), .45); sc.add(new THREE.HemisphereLight('#FFF3E0', '#8B6A9C', 2.2)); const l = new THREE.DirectionalLight('#FFDDA8', 1.7); l.position.set(2, 4, 4); sc.add(l);
    const B = cur.id === 'wedding' ? ['#FFB02E', '#EE8B22', '#FFF1D6'] : [cur.dance[0], cur.dance[1], cur.dance[2], cur.dance[3]], balloons = cur.deco === 'bunting';
    const k = new Kit().cyl(1, 1.06, .12, cur.ui.stage, 0, -.12, 0, 40).cyl(1.08, 1.12, .06, cur.ui.edge, 0, -.16, 0, 40); for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; k.ball(.055, B[i % 2], Math.cos(a) * .98, .02, Math.sin(a) * .98); }
    if (balloons) for (const s of [-1, 1]) for (let i = 0; i < 9; i++) k.ball(.17, B[i % B.length], s * (1.3 + (i % 2) * .16), .15 + i * .27, -1, [1, 1.15, 1]); else for (const s of [-1, 1]) for (let i = 0; i < 24; i++) k.ball(.07, i % 4 === 3 ? '#FFF1D6' : B[i % 2], s * 1.35, .02 + i * .105, -1); for (let i = 0; i <= 26; i++) { const t = i / 26; if (balloons) k.add(new THREE.ConeGeometry(.075, .15, 3), B[i % B.length], [-1.35 + t * 2.7, 2.4 - Math.sin(t * Math.PI) * .34, -1], [Math.PI, 0, 0]); else k.ball(.07, B[i % 2], -1.35 + t * 2.7, 2.45 - Math.sin(t * Math.PI) * .34, -1); }
    sc.add(k.mesh(MAT, false, false)); return { sc, cam: new THREE.PerspectiveCamera(24, 1, .1, 40) };
  }
  endStudio() { this.studio = false; this.scene.add(this.player.root); }
  /** Kabir's photo: the real scene, from his side of the stage, with everyone lined up. */
  snap(w: World): string {
    const W = 640, H = 430, line = ['dad', 'you', 'groom', 'bride', 'riya', ...(w.byId.neel.goal.type === 'idle' && w.quests.some(q => q.id === 'photohelp' && q.state === 'completed') ? ['neel'] : [])], undo: (() => void)[] = [], hide = (o: THREE.Object3D) => { const v = o.visible; o.visible = false; undo.push(() => { o.visible = v; }); };
    const fig = (id: string) => id === 'you' ? this.player : this.figs.get(id)!; for (const [id, f] of this.figs) if (!line.includes(id)) hide(f.root); for (const o of [this.ring, ...this.markers, ...this.cones, ...Object.values(this.held)]) hide(o);
    line.forEach((id, i) => { const f = fig(id), p = f.root.position.clone(), r = f.root.rotation.y, A = ANCHORS.stage, x = A.x + (i - (line.length - 1) / 2) * .82, z = A.z - (id === 'groom' || id === 'bride' ? .7 : .45); f.root.position.set(x, groundY(x, z), z); f.root.rotation.y = (A.x - x) * .1; for (let q = 0; q < 24; q++) animate(f, id === 'you' || id === 'riya' ? 'smile' : id === 'dad' ? 'namaste' : 'idle', this.t, true); undo.push(() => { f.root.position.copy(p); f.root.rotation.y = r; }); });
    for (const o of this.venue.occluders) { const v = o.mat.opacity; o.mat.opacity = 1; undo.push(() => { o.mat.opacity = v; }); }
    const cam = new THREE.PerspectiveCamera(34, W / H, .5, 40); const A = ANCHORS.stage; cam.position.set(A.x, 2.35, A.z + 5.4); cam.lookAt(A.x, 1.55, A.z - .7); const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 }), url = this.capture(this.scene, cam, rt, 'image/jpeg'); rt.dispose(); undo.forEach(f => f()); return url;
  }
  capture(sc: THREE.Scene, cam: THREE.Camera, rt: THREE.WebGLRenderTarget, type = 'image/png'): string {
    const W = rt.width, H = rt.height, buf = new Uint8Array(W * H * 4), old = this.renderer.getRenderTarget(); this.renderer.setRenderTarget(rt); this.renderer.clear(); this.renderer.render(sc, cam); this.renderer.readRenderTargetPixels(rt, 0, 0, W, H, buf); this.renderer.setRenderTarget(old);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d')!, im = cx.createImageData(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = ((H - 1 - y) * W + x) * 4, b = (y * W + x) * 4; for (let i = 0; i < 3; i++) { const v = buf[a + i] / 255; im.data[b + i] = 255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055); } im.data[b + 3] = buf[a + 3]; } cx.putImageData(im, 0, 0); return cv.toDataURL(type, .85);
  }
  render(w: World, alpha: number, dt: number) {
    if (this.studio) return this.renderStudio(dt);
    const o = this.opt; this.t += dt; const L = (a: number, b: number) => a + (b - a) * alpha, P = w.player, px = L(P.px, P.x), pz = L(P.pz, P.z);
    const put = (f: Figure, x: number, z: number, a: number) => { f.root.position.set(x, groundY(x, z), z); const want = Math.PI / 2 - a; let d = want - f.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); f.root.rotation.y += d * Math.min(1, dt * 14); };
    for (const n of w.npcs) { const f = this.figs.get(n.id)!; put(f, L(n.px, n.x), L(n.pz, n.z), n.facing); animate(f, this.poseOf(w, n), this.t, o.reducedMotion); }
    // bowing steps in close enough to actually reach the feet
    const e = w.encounter, pick = e && e.selected >= 0 ? e.options[e.selected] : null, en = e ? w.byId[e.npcId] : null, bowing = pick?.pose === 'pranam', gap = en ? dist(en, P) : 0; this.step += ((bowing && e!.elapsed < 1.6 ? Math.max(-.4, gap - 1.22) : 0) - this.step) * Math.min(1, dt * 9);
    const c = w.carrying, using = w.action?.key === 'eat' || w.action?.key === 'use', hold: Hold = bowing ? null : P.phone ? c.gift ? 'phonegift' : 'phone' : c.gift ? 'gift' : c.plate ? 'plate' : c.tea || this.sipping(w) ? 'cup' : c.toy || c.joota ? 'small' : null, show = (k: string, on: boolean) => { this.held[k].visible = on; };
    show('gift', c.gift && !bowing); show('plate', c.plate && !bowing && !P.phone && !c.gift); show('cup', hold === 'cup'); show('toy', hold === 'small' && c.toy); show('joota', hold === 'small' && c.joota && !c.toy); show('mobile', P.phone);
    const G = this.held.gift, H = this.player.hip; if (hold === 'phonegift') { G.position.set(-.3, .8 - H, .16); G.scale.setScalar(.72); } else { G.position.set(0, .8 - H, .36); G.scale.setScalar(1); }
    put(this.player, px + Math.cos(P.facing) * this.step, pz + Math.sin(P.facing) * this.step, P.facing); animate(this.player, bowing ? e!.elapsed < 1.45 ? 'pranam' : 'namaste' : pick?.action === 'boundary' ? 'namaste' : pick?.action === 'photo' ? 'smile' : w.encounter ? 'talk' : using ? 'eat' : P.moving ? P.sprinting ? 'run' : 'walk' : onDanceFloor(P) && w.phase === 'playing' ? 'dance' : 'idle', this.t, o.reducedMotion, hold);
    const gy = groundY(px, pz); this.ring.position.set(this.player.root.position.x, gy + .03, this.player.root.position.z); this.ring.visible = w.phase !== 'ready' || !this.menu;
    const I = this.items;
    const q = (k: 'toy' | 'phone', has: boolean) => { const it = quest(w, k); I[k].visible = !!it && !has; if (it?.spot) { I[k].position.set(it.spot.x, .06 + (o.reducedMotion ? 0 : Math.abs(Math.sin(this.t * 3)) * .1), it.spot.z); I[k].rotation.y = this.t; } }; q('toy', c.toy); q('phone', c.phone); const J = this.world === 'wedding' ? 'joota' : 'joota:' + this.world, jq = quest(w, 'joota'), jm = I[J]; jm.visible = !!jq && !c.joota; if (jq?.spot) { jm.position.set(jq.spot.x, .06 + (o.reducedMotion ? 0 : Math.abs(Math.sin(this.t * 3)) * .1), jq.spot.z); jm.rotation.y = this.t; } I.earbuds.visible = !P.earbuds; I.earbuds.position.set(ANCHORS.earbuds.x, 0, ANCHORS.earbuds.z);
    this.syncTasks(w);
    // markers
    this.targets = this.menu ? [] : allTargets(w); this.markers.forEach((m, i) => { const t = this.targets[i]; m.visible = !!t; if (!t) return; const n = t.npcId ? w.byId[t.npcId] : null, x = n ? L(n.px, n.x) : t.x, z = n ? L(n.pz, n.z) : t.z; m.position.set(x, groundY(x, z) + (n ? 2.25 * (n.profile.look.scale ?? 1) : 1.75) + (o.reducedMotion ? 0 : Math.sin(this.t * 3.4 + i) * .1), z); m.rotation.y = this.t * 1.5; (m.material as THREE.MeshBasicMaterial).color.set(t.kind === 'side' ? '#8FE3FF' : t.kind === 'exit' ? '#4BE39A' : '#FFC73A'); });
    const free = w.missions.length > 0 && allDone(w) && P.reputation >= w.d.exit; (this.venue.gateMark.material as THREE.MeshBasicMaterial).color.set(free ? '#4BE39A' : '#C94C6E');
    this.updateCones(w); this.fade(px, gy + .8, pz, dt); this.venue.tick(this.t, w.elapsed < w.director.interestUntil && !!w.director.interest.dance);
    this.shower -= dt; if (this.petals.visible) { const a = this.petals.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < a.count; i++) { let y = a.getY(i) - dt * (.35 + (i % 5) * .08) * (this.shower > 0 ? 3 : cur.rise ? -1.3 : 1); if (y > 6.2) y = 0; if (y < 0) { y = 6; if (this.shower > 0) { a.setXYZ(i, px + (Math.random() - .5) * 7, y, pz - 2 + (Math.random() - .5) * 7); continue; } } a.setXYZ(i, a.getX(i) + Math.sin(this.t + i) * dt * .25, y, a.getZ(i)); } a.needsUpdate = true; }
    // camera: smooth follow, bounded, wide enough on portrait phones
    const V = LAYOUTS[this.world]?.view ?? WEDDING_VIEW, aspect = this.w / this.h, vh = (this.menu ? 19 : Math.max(aspect < 1 ? 9.6 / aspect : 14, 10)) / this.zoom, vw = vh * aspect, k = o.reducedMotion ? 1 : Math.min(1, dt * 5);
    const gx = this.menu ? V[0] + (o.reducedMotion ? 0 : Math.sin(this.t * .12) * 1.5) : Math.max(4, Math.min(SIZE.w - 4, px)), gz = this.menu ? V[1] + (o.reducedMotion ? 0 : Math.cos(this.t * .1) * 2) : Math.max(3, Math.min(SIZE.d - 2, pz)), shift = this.menu && aspect > 1 ? vw * .23 : 0, lift = this.menu && aspect <= 1 ? vh * .27 / Math.sin(PITCH) * Math.SQRT1_2 : 0; this.target.x += (gx + lift - shift * Math.SQRT1_2 - this.target.x) * k; this.target.z += (gz + lift + shift * Math.SQRT1_2 - this.target.z) * k;
    this.cam.left = -vw / 2; this.cam.right = vw / 2; this.cam.top = vh / 2; this.cam.bottom = -vh / 2; this.cam.updateProjectionMatrix(); this.cam.position.copy(this.target).addScaledVector(DIR, 45); this.cam.lookAt(this.target); this.cam.updateMatrixWorld(); this.renderer.render(this.scene, this.cam);
  }
  fade(x: number, y: number, z: number, dt: number) { for (const o of this.venue.occluders) { let hit = false; for (let i = 1; i < 26 && !hit; i++) { const s = i * .22, X = x + DIR.x * s, Y = y + DIR.y * s, Z = z + DIR.z * s, b = o.block; hit = X > b.x0 - .3 && X < b.x1 + .3 && Z > b.z0 - .3 && Z < b.z1 + .3 && Y < b.h; } const m = o.mat, w = hit ? .28 : 1; m.opacity += (w - m.opacity) * Math.min(1, dt * 9); const tr = m.opacity < .98; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } } }
  /** Vision cones for relevant nearby guests, clipped by walls just like real perception. */
  updateCones(w: World) {
    if (this.menu || !this.opt.cones || w.phase !== 'playing') { for (const c of this.cones) c.visible = false; return; }
    const near = w.npcs.filter(n => dist(n, w.player) < 9 && n.fsm !== 'encounter' && (n.curiosity >= .7 || n.suspicion >= 30)).sort((a, b) => b.suspicion + b.curiosity * 20 - a.suspicion - a.curiosity * 20).slice(0, 4);
    this.cones.forEach((m, i) => { const n = near[i]; m.visible = !!n; if (!n) return; const a = m.geometry.attributes.position as THREE.BufferAttribute, R: number = rangeOf(n), y = .06; let last: number[] | null = null, v = 0; const p = { x: 0, z: 0 };
      for (let s = 0; s <= 20; s++) { const g = n.facing - BAL.vision.halfAngle + s / 20 * 2 * BAL.vision.halfAngle; let r = R; p.x = n.x + Math.cos(g) * R; p.z = n.z + Math.sin(g) * R; if (!lineOfSight(n, p)) { let lo = 0, hi = R; for (let k = 0; k < 6; k++) { const mid = (lo + hi) / 2; p.x = n.x + Math.cos(g) * mid; p.z = n.z + Math.sin(g) * mid; if (lineOfSight(n, p)) lo = mid; else hi = mid; } r = lo; }
        const cur = [n.x + Math.cos(g) * r, n.z + Math.sin(g) * r]; if (last) { a.setXYZ(v++, n.x, y, n.z); a.setXYZ(v++, last[0], y, last[1]); a.setXYZ(v++, cur[0], y, cur[1]); } last = cur; } a.needsUpdate = true;
      const mt = m.material as THREE.MeshBasicMaterial; mt.color.set(n.suspicion >= 60 || n.fsm === 'approach' || n.fsm === 'hail' ? '#E0325A' : n.visible ? '#FF9A2E' : '#FFD777'); mt.opacity = n.visible ? .34 : .2; });
  }
}
