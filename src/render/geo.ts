import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
/** Low-poly kit: coloured primitives merged into single vertex-coloured meshes to keep draw calls low. */
export type V3 = [number, number, number];
export class Kit {
  parts: THREE.BufferGeometry[] = [];
  add(g: THREE.BufferGeometry, color: string, pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], scale: V3 = [1, 1, 1], color2?: string) {
    let q = g.index ? g.toNonIndexed() : g.clone(); q.deleteAttribute('uv'); q.deleteAttribute('normal');
    const n = q.attributes.position.count, c = new Float32Array(n * 3), a = new THREE.Color(color), b = color2 ? new THREE.Color(color2) : a; q.computeBoundingBox(); const y0 = q.boundingBox!.min.y, h = q.boundingBox!.max.y - y0 || 1, t = new THREE.Color();
    for (let i = 0; i < n; i++) { t.copy(b).lerp(a, (q.attributes.position.getY(i) - y0) / h); t.toArray(c, i * 3); }
    q.setAttribute('color', new THREE.BufferAttribute(c, 3)); q.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scale)));
    if (scale[0] * scale[1] * scale[2] < 0) throw new Error('mirrored part'); this.parts.push(q); return this;
  }
  box(w: number, h: number, d: number, color: string, x: number, y: number, z: number, rot?: V3, c2?: string) { return this.add(new THREE.BoxGeometry(w, h, d), color, [x, y + h / 2, z], rot, undefined, c2); }
  cyl(r1: number, r2: number, h: number, color: string, x: number, y: number, z: number, seg = 10, rot?: V3, c2?: string) { return this.add(new THREE.CylinderGeometry(r1, r2, h, seg), color, [x, y + h / 2, z], rot, undefined, c2); }
  ball(r: number, color: string, x: number, y: number, z: number, s: V3 = [1, 1, 1], detail = 1) { return this.add(new THREE.IcosahedronGeometry(r, detail), color, [x, y, z], undefined, s); }
  geometry() { const g = mergeGeometries(this.parts)!; g.computeVertexNormals(); g.computeBoundingSphere(); return g; }
  mesh(mat: THREE.Material, cast = true, receive = true) { const m = new THREE.Mesh(this.geometry(), mat); m.castShadow = cast; m.receiveShadow = receive; return m; }
}
export const MAT = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
