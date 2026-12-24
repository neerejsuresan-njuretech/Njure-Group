import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** How finely round things are modelled: 1 for the film renders, less for live 3D. */
export const quality = { round: 1 };
export const sides = (n: number, least = 6) => Math.max(least, Math.round(n * quality.round));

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

/** Box with cut corners, so edges catch the light the way real ones do. */
export function chamferBox(w: number, h: number, d: number, c: number, uvShift = 0) {
  const x = w / 2, y = h / 2, z = d / 2;
  const pos: number[] = [];
  const uv: number[] = [];
  const quad = (a: V3, b: V3, e: V3, f: V3) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [f[0] - a[0], f[1] - a[1], f[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]].map(Math.abs);
    const put = (p: V3) => {
      pos.push(...p);
      if (n[0] > n[1] && n[0] > n[2]) uv.push(p[2] + uvShift, p[1] + uvShift * 1.7);
      else if (n[1] > n[2]) uv.push(p[0] + uvShift, p[2] + uvShift * 1.7);
      else uv.push(p[0] + uvShift, p[1] + uvShift * 1.7);
    };
    [a, b, e, a, e, f].forEach(put);
  };
  const X = x - c, Y = y - c, Z = z - c;
  quad([-X, y, Z], [X, y, Z], [X, y, -Z], [-X, y, -Z]);
  quad([-X, -y, -Z], [X, -y, -Z], [X, -y, Z], [-X, -y, Z]);
  quad([-X, -Y, z], [X, -Y, z], [X, Y, z], [-X, Y, z]);
  quad([X, -Y, -z], [-X, -Y, -z], [-X, Y, -z], [X, Y, -z]);
  quad([x, -Y, Z], [x, -Y, -Z], [x, Y, -Z], [x, Y, Z]);
  quad([-x, -Y, -Z], [-x, -Y, Z], [-x, Y, Z], [-x, Y, -Z]);
  quad([-X, Y, z], [X, Y, z], [X, y, Z], [-X, y, Z]);
  quad([X, Y, -z], [-X, Y, -z], [-X, y, -Z], [X, y, -Z]);
  quad([x, Y, Z], [x, Y, -Z], [X, y, -Z], [X, y, Z]);
  quad([-x, Y, -Z], [-x, Y, Z], [-X, y, Z], [-X, y, -Z]);
  quad([X, -Y, z], [x, -Y, Z], [x, Y, Z], [X, Y, z]);
  quad([-x, -Y, Z], [-X, -Y, z], [-X, Y, z], [-x, Y, Z]);
  quad([x, -Y, -Z], [X, -Y, -z], [X, Y, -z], [x, Y, -Z]);
  quad([-X, -Y, -z], [-x, -Y, -Z], [-x, Y, -Z], [-X, Y, -z]);
  const tri = (a: V3, b: V3, e: V3) => { pos.push(...a, ...b, ...e); uv.push(0, 0, 0.01, 0, 0, 0.01); };
  tri([X, Y, z], [x, Y, Z], [X, y, Z]);
  tri([-x, Y, Z], [-X, Y, z], [-X, y, Z]);
  tri([x, Y, -Z], [X, Y, -z], [X, y, -Z]);
  tri([-X, Y, -z], [-x, Y, -Z], [-X, y, -Z]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** Cushion-like rounded block. */
export function softBlock(w: number, h: number, d: number, power = 4, seg = 28) {
  const g = new THREE.SphereGeometry(1, seg * 2, seg);
  const p = g.attributes.position;
  const f = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), 2 / power);
  for (let i = 0; i < p.count; i++) p.setXYZ(i, (f(p.getX(i)) * w) / 2, (f(p.getY(i)) * h) / 2, (f(p.getZ(i)) * d) / 2);
  g.computeVertexNormals();
  return g;
}

type Canvas2D = CanvasRenderingContext2D;

/** Draws a texture. Works on the page and in a background worker, which has no document. */
export function canvasTexture(w: number, h: number, draw: (c: Canvas2D) => void, colour = true) {
  const canvas = typeof document === 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
  draw(canvas.getContext('2d') as Canvas2D);
  const tex = new THREE.CanvasTexture(canvas as HTMLCanvasElement);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  if (colour) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
