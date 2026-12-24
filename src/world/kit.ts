import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Small seeded random generator, so the world looks the same on every visit. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type V3 = [number, number, number];

/** Collects shapes and merges them per material, to keep draw calls low. */
export class Kit {
  private parts = new Map<THREE.Material, THREE.BufferGeometry[]>();

  add(geo: THREE.BufferGeometry, mat: THREE.Material, pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], scale: V3 | number = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const name of Object.keys(g.attributes)) {
      if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
    }
    const sc = typeof scale === 'number' ? new THREE.Vector3(scale, scale, scale) : new THREE.Vector3(...scale);
    g.applyMatrix4(
      new THREE.Matrix4().compose(
        new THREE.Vector3(...pos),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
        sc,
      ),
    );
    if (!this.parts.has(mat)) this.parts.set(mat, []);
    this.parts.get(mat)!.push(g);
    return this;
  }

  /** Box with texture coordinates in metres, so textures keep a true scale. */
  box(w: number, h: number, d: number, mat: THREE.Material, pos: V3, rot: V3 = [0, 0, 0], uv = 1) {
    return this.add(boxGeo(w, h, d, uv), mat, pos, rot);
  }

  tube(points: V3[], radius: number, mat: THREE.Material, sides = 10, tension = 0.5) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', tension);
    return this.add(new THREE.TubeGeometry(curve, Math.max(8, points.length * 8), radius, sides), mat);
  }

  rod(a: V3, b: V3, radius: number, mat: THREE.Material, sides = 10) {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const len = va.distanceTo(vb);
    const g = new THREE.CylinderGeometry(radius, radius, len, sides);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize()));
    const mid = va.add(vb).multiplyScalar(0.5);
    return this.add(g, mat, [mid.x, mid.y, mid.z]);
  }

  build(shadows = true): THREE.Group {
    const group = new THREE.Group();
    this.parts.forEach((geos, mat) => {
      const mesh = new THREE.Mesh(mergeGeometries(geos, false)!, mat);
      mesh.castShadow = shadows;
      mesh.receiveShadow = true;
      group.add(mesh);
      geos.forEach((g) => g.dispose());
    });
    this.parts.clear();
    return group;
  }
}

export function boxGeo(w: number, h: number, d: number, uv = 1) {
  const g = new THREE.BoxGeometry(w, h, d);
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const t = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i));
    const ay = Math.abs(n.getY(i));
    if (ax > 0.5) t.setXY(i, p.getZ(i) * uv, p.getY(i) * uv);
    else if (ay > 0.5) t.setXY(i, p.getX(i) * uv, p.getZ(i) * uv);
    // Long grain follows the longer side
    else if (h > w * 1.5) t.setXY(i, p.getY(i) * uv, p.getX(i) * uv);
    else t.setXY(i, p.getX(i) * uv, p.getY(i) * uv);
  }
  return g;
}

export function canvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, colour = true) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d')!);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  if (colour) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
