import * as THREE from 'three';
import { Kit, boxGeo, canvasTexture, seeded } from './kit';
import type { Materials } from './materials';

type V3 = [number, number, number];
export interface Flame { pos: V3; size: number }

/** Laterite platform with stone paving and steps into the water. */
export function platform(k: Kit, m: Materials, w = 9, d = 7) {
  k.box(w, 1.6, d, m.laterite, [0, -0.32, 0]);
  k.box(w + 0.16, 0.12, d + 0.16, m.stone, [0, 0.52, 0]);
  for (let i = 0; i < 3; i++) k.box(w * 0.5, 0.17, 0.36, m.stone, [0, 0.36 - i * 0.18, d / 2 + 0.22 + i * 0.34]);
}
export const FLOOR = 0.58;

/** Nilavilakku, the traditional Kerala brass lamp. */
export function brassLamp(k: Kit, m: Materials, flames: Flame[], at: V3, s = 1) {
  const p: [number, number][] = [
    [0, 0], [0.4, 0], [0.42, 0.025], [0.41, 0.05], [0.36, 0.07], [0.33, 0.085], [0.32, 0.12], [0.24, 0.16], [0.13, 0.2],
    [0.075, 0.25], [0.06, 0.29], [0.09, 0.32], [0.1, 0.34], [0.09, 0.36], [0.055, 0.39], [0.045, 0.48], [0.06, 0.52], [0.082, 0.55],
    [0.06, 0.58], [0.042, 0.62], [0.04, 0.78], [0.058, 0.82], [0.088, 0.85], [0.058, 0.88], [0.042, 0.92], [0.045, 1.02],
    [0.08, 1.06], [0.18, 1.085], [0.29, 1.12], [0.34, 1.165], [0.35, 1.18], [0.335, 1.18], [0.28, 1.15], [0.1, 1.13], [0.05, 1.15],
    [0.04, 1.2], [0.055, 1.24], [0.075, 1.27], [0.05, 1.3], [0.032, 1.34], [0.05, 1.39], [0.06, 1.43], [0.035, 1.49], [0.016, 1.55], [0, 1.6],
  ];
  k.add(new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), 64), m.brass, at, [0, 0, 0], s);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * 0.36;
    const z = Math.sin(a) * 0.36;
    k.add(new THREE.ConeGeometry(0.045, 0.13, 12), m.brass, [at[0] + x * s, at[1] + 1.165 * s, at[2] + z * s], [Math.PI / 2, 0, -a + Math.PI / 2], s);
    flames.push({ pos: [at[0] + Math.cos(a) * 0.4 * s, at[1] + 1.2 * s, at[2] + Math.sin(a) * 0.4 * s], size: 0.15 * s });
  }
}

export function clayLamps(k: Kit, m: Materials, flames: Flame[], spots: V3[]) {
  const g = new THREE.LatheGeometry([[0, 0], [0.045, 0], [0.075, 0.035], [0.085, 0.05], [0.075, 0.05], [0.03, 0.025], [0, 0.025]].map(([x, y]) => new THREE.Vector2(x, y)), 20);
  for (const s of spots) {
    k.add(g, m.brass, s);
    flames.push({ pos: [s[0], s[1] + 0.05, s[2]], size: 0.1 });
  }
}

/** Pookalam: a ring pattern of real flower heads. */
export function flowerCarpet(at: V3, radius: number, inner: number) {
  const r = seeded(3);
  const bands = ['#f4a300', '#d63a0f', '#f7e7c0', '#7d0f2a', '#ffc21a', '#2f6b2a', '#f47a00'];
  const petals: { x: number; z: number; c: string }[] = [];
  const rings = 15;
  for (let i = 0; i < rings; i++) {
    const rad = inner + ((radius - inner) * i) / (rings - 1);
    const n = Math.floor((rad * Math.PI * 2) / 0.052);
    for (let j = 0; j < n; j++) {
      const a = (j / n) * Math.PI * 2;
      const wave = Math.sin(a * 8) * 1.2;
      const band = bands[Math.abs(Math.floor((i + wave) / 2.1)) % bands.length];
      petals.push({ x: Math.cos(a) * rad + (r() - 0.5) * 0.02, z: Math.sin(a) * rad + (r() - 0.5) * 0.02, c: band });
    }
  }
  const geo = new THREE.IcosahedronGeometry(0.03, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const f = 0.8 + ((i * 37) % 11) / 22;
    pos.setXYZ(i, pos.getX(i) * f, pos.getY(i) * 0.6 * f, pos.getZ(i) * f);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.8 }), petals.length);
  const o = new THREE.Object3D();
  petals.forEach((p, i) => {
    o.position.set(at[0] + p.x, at[1] + 0.012, at[2] + p.z);
    o.rotation.set(r() * 0.6, r() * 6, r() * 0.6);
    o.scale.setScalar(0.85 + r() * 0.5);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    mesh.setColorAt(i, new THREE.Color(p.c).multiplyScalar(0.75 + r() * 0.4));
  });
  mesh.receiveShadow = true;
  return mesh;
}

/** Coconut palms: one detailed tree, repeated with different sizes and leans. */
export function palms(m: Materials, spots: { x: number; y: number; z: number; s: number; r: number }[], seed: number, detail: number) {
  const r = seeded(seed);
  const height = 8.2;
  const lean = 1.5 + r() * 0.9;
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.6, 0), new THREE.Vector3(lean * 0.12, height * 0.3, 0),
    new THREE.Vector3(lean * 0.45, height * 0.66, 0.1), new THREE.Vector3(lean, height, 0),
  ]);
  const trunk = new THREE.TubeGeometry(trunkCurve, 40, 0.14, 9);
  const tp = trunk.attributes.position;
  for (let i = 0; i < tp.count; i++) {
    const ring = Math.floor(i / 10);
    const c = trunkCurve.getPointAt(ring / 40);
    const f = (1.5 - ring / 52 + (ring < 4 ? (4 - ring) * 0.16 : 0)) * (ring % 2 ? 1.05 : 0.97);
    tp.setXYZ(i, c.x + (tp.getX(i) - c.x) * f, tp.getY(i), c.z + (tp.getZ(i) - c.z) * f);
  }
  trunk.computeVertexNormals();

  const verts: number[] = [];
  const top = trunkCurve.getPointAt(1);
  const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => verts.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  const fronds = 22;
  for (let f = 0; f < fronds; f++) {
    const a = f * 2.399 + r() * 0.3;
    const up = 0.95 - (f / fronds) * 1.5;
    const len = 3.1 + r() * 0.7;
    const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const side = new THREE.Vector3(-dir.z, 0, dir.x);
    const at = (t: number) => top.clone().addScaledVector(dir, len * t * (1 - 0.14 * t)).add(new THREE.Vector3(0, up * len * t * 0.75 - 2.5 * t * t, 0));
    const steps = detail;
    const width = 1.5 / detail;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const base = at(t);
      const next = at(t + 0.6 / detail);
      const along = next.clone().sub(base).normalize();
      const leaf = 0.95 * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.12)) + 0.1;
      for (const sgn of [-1, 1]) {
        const tip = base.clone().addScaledVector(side, sgn * leaf * 0.7).addScaledVector(along, leaf * 0.55)
          .add(new THREE.Vector3(0, -leaf * (0.34 + r() * 0.3), 0));
        const w = along.clone().multiplyScalar(width);
        const mid = base.clone().lerp(tip, 0.45).add(new THREE.Vector3(0, 0.05, 0));
        tri(base.clone().sub(w), mid.clone().add(w), base.clone().add(w));
        tri(base.clone().sub(w), mid.clone().sub(w), mid.clone().add(w));
        tri(mid.clone().sub(w), tip, mid.clone().add(w));
      }
      const up1 = new THREE.Vector3(0, 0.02, 0);
      const wide = side.clone().multiplyScalar(0.028 * (1 - t));
      tri(base.clone().sub(wide), base.clone().add(wide), next.clone().add(up1));
    }
  }
  const leaves = new THREE.BufferGeometry();
  leaves.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  leaves.computeVertexNormals();

  const nuts = new Kit();
  for (let i = 0; i < 9; i++) nuts.add(new THREE.SphereGeometry(0.13, 10, 8), m.nut, [top.x + Math.cos(i * 1.7) * 0.26, top.y - 0.2 - (i % 3) * 0.13, top.z + Math.sin(i * 1.7) * 0.26], [0, 0, 0], [1, 1.2, 1]);
  const nutGeo = (nuts.build().children[0] as THREE.Mesh).geometry;

  const group = new THREE.Group();
  const o = new THREE.Object3D();
  for (const [geo, mat] of [[trunk, m.trunk], [leaves, m.leaf], [nutGeo, m.nut]] as [THREE.BufferGeometry, THREE.Material][]) {
    const mesh = new THREE.InstancedMesh(geo, mat, spots.length);
    spots.forEach((s, i) => {
      o.position.set(s.x, s.y, s.z);
      o.rotation.set(0, s.r, 0);
      o.scale.setScalar(s.s);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  return group;
}

function hullGeo(length: number, beam: number, depth: number, rise: number) {
  const nu = 48;
  const nv = 14;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= nu; i++) {
    const u = (i / nu) * 2 - 1;
    const e = Math.abs(u);
    const half = beam * Math.pow(Math.max(0, 1 - Math.pow(e, 2.6)), 0.8);
    const lift = rise * Math.pow(e, 4);
    for (let j = 0; j <= nv; j++) {
      const a = (j / nv) * Math.PI;
      pos.push((u * length) / 2, lift - Math.pow(Math.sin(a), 0.7) * depth * (1 - 0.7 * Math.pow(e, 3)), -Math.cos(a) * half);
      uv.push(u * length * 0.5, j / nv);
    }
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = i * (nv + 1) + j;
    idx.push(a, a + nv + 1, a + 1, a + 1, a + nv + 1, a + nv + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function canoe(m: Materials) {
  const k = new Kit();
  k.add(hullGeo(6.2, 0.55, 0.5, 0.75), m.hull, [0, 0.34, 0]);
  for (const x of [-1.6, 0, 1.6]) k.box(0.26, 0.035, 0.98, m.wood, [x, 0.27, 0]);
  k.box(4.4, 0.03, 0.5, m.darkWood, [0, -0.06, 0]);
  k.rod([-1.9, 0.34, 0.2], [1.2, 0.42, -0.15], 0.022, m.wood);
  k.add(new THREE.SphereGeometry(0.13, 12, 8), m.wood, [1.35, 0.42, -0.17], [0, 0.1, 0], [1.6, 0.14, 0.8]);
  return k.build();
}

/** Kettuvallam: the thatched houseboat of the backwaters. */
export function houseboat(m: Materials) {
  const k = new Kit();
  k.add(hullGeo(17, 1.9, 1.15, 1.9), m.hull, [0, 0.85, 0]);
  k.box(11.5, 0.1, 3.1, m.wood, [0, 0.8, 0]);
  const arch = new THREE.CylinderGeometry(1.75, 1.75, 8.4, 30, 1, true, 0, Math.PI);
  k.add(arch, m.cane, [-0.4, 1.95, 0], [Math.PI / 2, 0, Math.PI / 2], [1, 1, 0.92]);
  k.box(8, 1.1, 0.07, m.cane, [-0.4, 1.4, 1.68]);
  k.box(8, 1.1, 0.07, m.cane, [-0.4, 1.4, -1.68]);
  for (let i = 0; i < 4; i++) {
    k.add(new THREE.PlaneGeometry(0.95, 0.62), m.warmGlass, [-3.4 + i * 2, 1.62, 1.75]);
    k.box(1.1, 0.06, 0.09, m.darkWood, [-3.4 + i * 2, 1.96, 1.74]);
    k.box(1.1, 0.06, 0.09, m.darkWood, [-3.4 + i * 2, 1.28, 1.74]);
  }
  for (const x of [4.2, 5.4]) for (const z of [-1.2, 1.2]) k.rod([x, 0.85, z], [x, 2.6, z], 0.045, m.wood);
  k.add(new THREE.CylinderGeometry(1.4, 1.4, 1.9, 20, 1, true, 0, Math.PI), m.cane, [4.8, 2.3, 0], [Math.PI / 2, 0, Math.PI / 2], [1, 1, 0.55]);
  k.add(new THREE.SphereGeometry(0.1, 12, 10), m.lampGlass, [4.8, 2.5, 0]);
  return k.build();
}

function roofGeo(w: number, d: number, h: number, ridge: number) {
  const x = w / 2;
  const z = d / 2;
  const q = ridge / 2;
  const v: V3[][] = [
    [[-x, 0, z], [x, 0, z], [q, h, 0], [-q, h, 0]],
    [[x, 0, -z], [-x, 0, -z], [-q, h, 0], [q, h, 0]],
    [[x, 0, z], [x, 0, -z], [q, h, 0], [q, h, 0]],
    [[-x, 0, -z], [-x, 0, z], [-q, h, 0], [-q, h, 0]],
  ];
  const pos: number[] = [];
  const uv: number[] = [];
  v.forEach((f, n) => {
    const slope = Math.hypot(h, n < 2 ? z : x - q);
    const put = (p: V3, top: number) => {
      pos.push(...p);
      uv.push((n < 2 ? p[0] : p[2]) * 0.55, (1 - top) * slope * 0.55);
    };
    put(f[0], 0); put(f[1], 0); put(f[2], 1);
    if (n < 2) { put(f[0], 0); put(f[2], 1); put(f[3], 1); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

function hipRoof(k: Kit, m: Materials, w: number, d: number, y: number, h: number, ridge: number, z0 = 0) {
  k.add(roofGeo(w, d, h, ridge), m.tile, [0, y, z0]);
  k.rod([-ridge / 2, y + h + 0.02, z0], [ridge / 2, y + h + 0.02, z0], 0.085, m.tile);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.rod([(sx * ridge) / 2, y + h, z0], [(sx * w) / 2, y + 0.02, z0 + (sz * d) / 2], 0.07, m.tile);
  k.box(w, 0.14, 0.05, m.darkWood, [0, y - 0.05, z0 + d / 2]);
  k.box(w, 0.14, 0.05, m.darkWood, [0, y - 0.05, z0 - d / 2]);
  k.box(0.05, 0.14, d, m.darkWood, [w / 2, y - 0.05, z0]);
  k.box(0.05, 0.14, d, m.darkWood, [-w / 2, y - 0.05, z0]);
}

export function pavilion(k: Kit, m: Materials, w: number, d: number) {
  const x = w / 2 - 0.45;
  const z = d / 2 - 0.45;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    k.box(0.36, 0.34, 0.36, m.granite, [sx * x, FLOOR + 0.17, sz * z]);
    k.add(new THREE.LatheGeometry([[0.1, 0], [0.12, 0.05], [0.085, 0.12], [0.085, 1.9], [0.12, 1.98], [0.14, 2.06], [0.1, 2.12], [0.1, 2.3]].map(([a, b]) => new THREE.Vector2(a, b)), 20), m.darkWood, [sx * x, FLOOR + 0.34, sz * z]);
  }
  k.box(w - 0.5, 0.17, 0.15, m.darkWood, [0, FLOOR + 2.62, z]);
  k.box(w - 0.5, 0.17, 0.15, m.darkWood, [0, FLOOR + 2.62, -z]);
  k.box(0.15, 0.17, d - 0.5, m.darkWood, [x, FLOOR + 2.62, 0]);
  k.box(0.15, 0.17, d - 0.5, m.darkWood, [-x, FLOOR + 2.62, 0]);
  hipRoof(k, m, w + 0.7, d + 0.7, FLOOR + 2.7, 1.5, w * 0.42);
}

function dashboard() {
  return canvasTexture(1024, 576, (c) => {
    c.fillStyle = '#0b1220'; c.fillRect(0, 0, 1024, 576);
    c.fillStyle = '#0f1a2e'; c.fillRect(0, 0, 196, 576); c.fillRect(0, 0, 1024, 58);
    c.fillStyle = '#fff'; c.font = '700 25px "Plus Jakarta Sans", Arial, sans-serif'; c.fillText('SCRIBBLE-IT', 20, 39);
    c.font = '600 18px "Plus Jakarta Sans", Arial, sans-serif';
    ['Dashboard', 'Incidents', 'Requests', 'Changes', 'Assets', 'Access'].forEach((t, i) => {
      if (i === 0) { c.fillStyle = '#1579ff'; c.fillRect(12, 82, 172, 42); }
      c.fillStyle = i ? '#8fa3c0' : '#fff'; c.fillText(t, 28, 110 + i * 52);
    });
    ['#22c58b', '#1fa2ff', '#f7b32b', '#e5566d'].forEach((col, i) => {
      c.fillStyle = '#13203a'; c.fillRect(218 + i * 198, 82, 184, 100);
      c.fillStyle = col; c.fillRect(218 + i * 198, 82, 6, 100); c.fillRect(242 + i * 198, 146, 92 - i * 14, 12);
      c.fillStyle = '#cbd7ea'; c.fillText(['Open', 'In progress', 'Waiting', 'Urgent'][i], 242 + i * 198, 118);
    });
    c.fillStyle = '#13203a'; c.fillRect(218, 204, 482, 344); c.fillRect(722, 204, 278, 344);
    c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 1;
    for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(238, 256 + i * 50); c.lineTo(680, 256 + i * 50); c.stroke(); }
    for (const [col, a, b] of [['#1fa2ff', 0, 40], ['#22c58b', 1.7, 88]] as [string, number, number][]) {
      c.strokeStyle = col; c.lineWidth = 5; c.beginPath();
      for (let x = 0; x <= 440; x += 6) c.lineTo(240 + x, 360 + b - x * 0.16 + Math.sin(x / 42 + a) * 30);
      c.stroke();
    }
    for (let i = 0; i < 6; i++) {
      c.fillStyle = ['#22c58b', '#1fa2ff', '#f7b32b'][i % 3]; c.beginPath(); c.arc(752, 244 + i * 52, 8, 0, 7); c.fill();
      c.fillStyle = '#2c3d5e'; c.fillRect(776, 236 + i * 52, 200 - (i % 3) * 40, 14);
    }
  });
}

export function techStation(m: Materials) {
  const k = new Kit();
  platform(k, m);
  pavilion(k, m, 5.6, 4.2);
  const y = FLOOR;
  // Desk
  k.box(2.6, 0.06, 1, m.wood, [-0.35, y + 0.78, 0.35]);
  for (const x of [-1.55, 0.85]) for (const z of [-0.05, 0.75]) k.box(0.07, 0.76, 0.07, m.darkWood, [x, y + 0.38, z]);
  k.box(2.4, 0.09, 0.03, m.darkWood, [-0.35, y + 0.7, -0.08]);
  // Monitor
  k.box(1.46, 0.86, 0.045, m.black, [-0.35, y + 1.42, 0.05]);
  k.box(0.07, 0.36, 0.05, m.steel, [-0.35, y + 0.98, 0.0]);
  k.box(0.46, 0.02, 0.26, m.steel, [-0.35, y + 0.82, 0.05]);
  // Keyboard, mouse, cup
  k.box(0.52, 0.02, 0.17, m.black, [-0.38, y + 0.825, 0.55]);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 13; c++) k.box(0.029, 0.012, 0.029, m.steel, [-0.6 + c * 0.037, y + 0.84, 0.49 + r * 0.038]);
  k.add(new THREE.SphereGeometry(0.04, 14, 10), m.black, [0.06, y + 0.825, 0.56], [0, 0, 0], [0.8, 0.6, 1.3]);
  k.add(new THREE.LatheGeometry([[0.0, 0], [0.04, 0], [0.045, 0.1], [0.052, 0.12], [0.045, 0.12], [0.036, 0.02], [0, 0.02]].map(([a, b]) => new THREE.Vector2(a, b)), 24), m.brass, [0.45, y + 0.81, 0.5]);
  // Chair
  k.box(0.52, 0.08, 0.5, m.leather, [0.75, y + 0.5, 1.15], [0, -0.7, 0]);
  k.box(0.5, 0.55, 0.06, m.leather, [0.93, y + 0.86, 1.31], [0.08, -0.7 + Math.PI, 0]);
  k.rod([0.75, y + 0.08, 1.15], [0.75, y + 0.48, 1.15], 0.03, m.chrome);
  for (let i = 0; i < 5; i++) k.rod([0.75, y + 0.09, 1.15], [0.75 + Math.cos(i * 1.257) * 0.3, y + 0.04, 1.15 + Math.sin(i * 1.257) * 0.3], 0.018, m.chrome);
  // Server racks
  const leds: { p: V3; c: string }[] = [];
  const r = seeded(12);
  for (const x of [1.42, 2.02]) {
    k.box(0.56, 1.95, 0.75, m.black, [x, y + 0.98, -0.9]);
    k.box(0.02, 1.95, 0.04, m.steel, [x - 0.27, y + 0.98, -0.51]);
    k.box(0.02, 1.95, 0.04, m.steel, [x + 0.27, y + 0.98, -0.51]);
    for (let u = 0; u < 17; u++) {
      const uy = y + 0.16 + u * 0.104;
      k.box(0.5, 0.088, 0.03, u % 4 === 3 ? m.black : m.steel, [x, uy, -0.52]);
      for (let v = 0; v < 9; v++) k.box(0.024, 0.055, 0.01, m.black, [x - 0.06 + v * 0.032, uy, -0.503]);
      for (let l = 0; l < 3; l++) leds.push({ p: [x - 0.21 + l * 0.035, uy, -0.5], c: r() > 0.2 ? '#35f29a' : r() > 0.5 ? '#ffb347' : '#46a8ff' });
    }
  }
  const g = k.build();
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.79), new THREE.MeshBasicMaterial({ map: dashboard(), color: '#d8dde6' }));
  screen.position.set(-0.35, y + 1.42, 0.075);
  g.add(screen);
  const led = new THREE.InstancedMesh(new THREE.SphereGeometry(0.008, 8, 6), new THREE.MeshBasicMaterial(), leds.length);
  const o = new THREE.Object3D();
  leds.forEach((l, i) => { o.position.set(...l.p); o.updateMatrix(); led.setMatrixAt(i, o.matrix); led.setColorAt(i, new THREE.Color(l.c).multiplyScalar(2.4)); });
  g.add(led);
  const blink = (t: number) => {
    const col = new THREE.Color();
    for (let i = 0; i < leds.length; i += 3) led.setColorAt(i, col.set(leds[i].c).multiplyScalar(Math.sin(t * (3 + (i % 7)) + i) > -0.2 ? 2.6 : 0.25));
    led.instanceColor!.needsUpdate = true;
  };
  return { group: g, blink };
}

export function loomStation(m: Materials) {
  const k = new Kit();
  platform(k, m);
  const y = FLOOR;
  // Loom frame, turned slightly to the visitor
  const lx = -0.75;
  for (const x of [-1.15, 1.15]) {
    k.box(0.13, 1.85, 0.13, m.wood, [lx + x, y + 0.92, -0.75]);
    k.box(0.13, 1.05, 0.13, m.wood, [lx + x, y + 0.52, 1.1]);
    k.box(0.1, 0.13, 2, m.wood, [lx + x, y + 0.72, 0.17]);
    k.box(0.1, 0.1, 2, m.wood, [lx + x, y + 0.22, 0.17]);
  }
  k.box(2.6, 0.14, 0.14, m.wood, [lx, y + 1.8, -0.75]);
  k.box(2.45, 0.1, 0.1, m.wood, [lx, y + 0.3, 1.1]);
  k.rod([lx - 1.3, y + 0.86, 1.1], [lx + 1.3, y + 0.86, 1.1], 0.085, m.darkWood, 20);
  k.rod([lx - 1.3, y + 0.86, -0.72], [lx + 1.3, y + 0.86, -0.72], 0.1, m.darkWood, 20);
  k.rod([lx - 1, y + 0.86, 1.1], [lx + 1, y + 0.86, 1.1], 0.112, m.cloth, 28);
  // Heddles and beater
  for (const z of [-0.2, -0.06]) {
    k.box(2.05, 0.05, 0.03, m.wood, [lx, y + 1.17, z]);
    k.box(2.05, 0.05, 0.03, m.wood, [lx, y + 0.7, z]);
    for (const x of [-0.8, 0.8]) k.rod([lx + x, y + 1.18, z], [lx + x, y + 1.78, -0.72], 0.007, m.wood, 5);
    for (let i = 0; i < 70; i++) k.box(0.004, 0.44, 0.004, m.wall, [lx - 0.97 + i * 0.028, y + 0.935, z]);
  }
  k.box(2.2, 0.09, 0.07, m.darkWood, [lx, y + 1.06, 0.3]);
  k.box(2.2, 0.09, 0.09, m.darkWood, [lx, y + 0.8, 0.3]);
  for (let i = 0; i < 90; i++) k.box(0.003, 0.18, 0.012, m.brass, [lx - 0.98 + i * 0.022, y + 0.93, 0.3]);
  // Warp threads
  for (let i = 0; i < 120; i++) {
    const x = lx - 0.98 + (i / 119) * 1.96;
    const edge = i < 7 || i > 112;
    k.rod([x, y + 0.955, -0.72], [x, y + 0.93, 0.32], 0.0028, edge ? m.brass : m.wall, 4);
  }
  // Woven cloth, front section
  const woven = new THREE.PlaneGeometry(1.96, 0.74);
  k.add(woven, m.cloth, [lx, y + 0.945, 0.69], [-Math.PI / 2, 0, 0]);
  // Shuttle
  k.add(new THREE.SphereGeometry(0.1, 16, 10), m.darkWood, [lx + 0.35, y + 0.97, 0.55], [0, 0.25, 0], [1.6, 0.2, 0.32]);
  // Bench and folded cloth
  k.box(1.5, 0.07, 0.34, m.darkWood, [lx, y + 0.5, 1.72]);
  for (const x of [-0.6, 0.6]) k.box(0.08, 0.48, 0.28, m.darkWood, [lx + x, y + 0.24, 1.72]);
  for (let i = 0; i < 4; i++) k.box(0.52 - i * 0.02, 0.055, 0.36, i % 2 ? m.brass : m.wall, [lx + 0.32, y + 0.565 + i * 0.056, 1.72], [0, 0.05 * i, 0]);
  // Drying frame
  for (const x of [1.2, 3.75]) {
    k.rod([x, y, -1.15], [x, y + 3.05, -1.15], 0.055, m.wood, 12);
    k.box(0.5, 0.08, 0.5, m.granite, [x, y + 0.04, -1.15]);
  }
  k.rod([1.0, y + 2.95, -1.15], [3.95, y + 2.95, -1.15], 0.045, m.wood, 12);
  k.rod([-3.9, y + 2.7, -2.2], [0.7, y + 2.7, -2.2], 0.045, m.wood, 12);
  for (const x of [-3.7, 0.5]) k.rod([x, y, -2.2], [x, y + 2.8, -2.2], 0.055, m.wood, 12);
  const g = k.build();

  const hung: { mesh: THREE.Mesh; base: Float32Array; seed: number }[] = [];
  const hang = (x: number, top: number, z: number, w: number, h: number, seed: number) => {
    const geo = new THREE.PlaneGeometry(w, h, 34, 26);
    geo.translate(0, -h / 2, 0);
    const mesh = new THREE.Mesh(geo, m.cloth);
    mesh.position.set(x, top, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
    hung.push({ mesh, base: (geo.attributes.position.array as Float32Array).slice(), seed });
  };
  hang(1.88, y + 2.99, -1.09, 1.12, 2.45, 1);
  hang(3.12, y + 2.99, -1.09, 1.12, 2.3, 4);
  hang(-2.9, y + 2.74, -2.14, 1.4, 2.1, 7);
  hang(-1.35, y + 2.74, -2.14, 1.4, 2.2, 9);
  const wave = (t: number) => {
    for (const { mesh, base, seed } of hung) {
      const p = mesh.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const x = base[i * 3];
        const d = -base[i * 3 + 1];
        const f = Math.min(1, d * 0.75);
        const folds = Math.sin(x * 15 + seed) * 0.045 * (0.5 + f);
        const wind = (Math.sin(t * 1.25 + x * 2.2 + d * 1.5 + seed) * 0.075 + Math.sin(t * 0.63 + seed * 2 + d) * 0.09) * f;
        p.setXYZ(i, x * (1 - 0.05 * f) + wind * 0.25, base[i * 3 + 1] + Math.abs(wind) * 0.12, folds + wind);
      }
      p.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
    }
  };
  wave(0);
  return { group: g, wave };
}

export function dozoStation(m: Materials) {
  const k = new Kit();
  platform(k, m, 10, 7.6);
  const y = FLOOR;
  // House
  k.box(5.4, 0.32, 3.9, m.stone, [0.5, y + 0.16, -1.1]);
  const f = y + 0.32;
  k.box(5, 2.5, 0.16, m.wall, [0.5, f + 1.25, -2.9]);
  k.box(0.16, 2.5, 2.5, m.wall, [-1.92, f + 1.25, -1.7]);
  k.box(0.16, 2.5, 2.5, m.wall, [2.92, f + 1.25, -1.7]);
  k.box(5, 0.45, 0.16, m.wall, [0.5, f + 2.27, -0.5]);
  k.box(1.55, 0.75, 0.16, m.wall, [-1.22, f + 0.37, -0.5]);
  k.box(1.55, 0.75, 0.16, m.wall, [2.22, f + 0.37, -0.5]);
  for (const x of [-1.85, -0.55, 1.55, 2.85]) k.box(0.3, 1.4, 0.16, m.wall, [x, f + 1.4, -0.5]);
  for (const x of [-0.42, 1.42]) k.box(0.1, 2.05, 0.2, m.darkWood, [x, f + 1.02, -0.5]);
  k.box(1.95, 0.1, 0.2, m.darkWood, [0.5, f + 2.06, -0.5]);
  k.add(new THREE.PlaneGeometry(4.6, 2.3), m.warmGlass, [0.5, f + 1.15, -2.7]);
  for (const s of [-1, 1]) k.box(0.84, 1.98, 0.05, m.wood, [0.5 + s * 0.98, f + 1, -0.12 - 0.02], [0, s * -1.15, 0]);
  for (const cx of [-1.2, 2.2]) {
    k.box(1.02, 0.07, 0.2, m.darkWood, [cx, f + 0.78, -0.48]);
    k.box(1.02, 0.07, 0.2, m.darkWood, [cx, f + 2.02, -0.48]);
    k.add(new THREE.PlaneGeometry(0.98, 1.2), m.warmGlass, [cx, f + 1.4, -0.54]);
    for (let i = 0; i < 6; i++) k.box(0.022, 1.2, 0.022, m.darkWood, [cx - 0.42 + i * 0.168, f + 1.4, -0.45]);
  }
  for (const x of [-1.95, 0.5 - 0.95, 0.5 + 0.95, 2.95]) k.add(new THREE.CylinderGeometry(0.075, 0.09, 2.2, 16), m.darkWood, [x, f + 1.1, 0.68]);
  hipRoof(k, m, 6.3, 5, f + 2.32, 1.65, 2.9, -1.1);
  // Seat on the veranda
  k.box(1.3, 0.07, 0.42, m.wood, [2.15, f + 0.42, 0.2]);
  for (const x of [1.6, 2.7]) k.box(0.07, 0.4, 0.36, m.darkWood, [x, f + 0.2, 0.2]);
  // Ladder
  for (const x of [-0.19, 0.19]) k.rod([-2.75 + x, y, 0.75], [-2.55 + x, y + 2.85, -0.55], 0.03, m.wood);
  for (let i = 1; i < 9; i++) { const t = i / 9; k.rod([-2.94 + 0.2 * t, y + 2.85 * t, 0.75 - 1.3 * t], [-2.56 + 0.2 * t, y + 2.85 * t, 0.75 - 1.3 * t], 0.018, m.wood); }
  // Toolbox with tools
  k.box(0.72, 0.3, 0.34, m.dozo, [-1.35, y + 0.16, 1.75], [0, 0.3, 0]);
  k.box(0.74, 0.03, 0.36, m.black, [-1.35, y + 0.32, 1.75], [0, 0.3, 0]);
  k.tube([[-1.58, y + 0.32, 1.82], [-1.55, y + 0.47, 1.81], [-1.15, y + 0.47, 1.69], [-1.12, y + 0.32, 1.68]], 0.018, m.chrome);
  k.rod([-0.72, y + 0.03, 1.95], [-0.36, y + 0.03, 1.8], 0.022, m.chrome);
  k.add(new THREE.TorusGeometry(0.045, 0.018, 8, 18, 5), m.chrome, [-0.31, y + 0.03, 1.78], [Math.PI / 2, 0, 0.8]);
  for (let i = 0; i < 4; i++) k.add(new THREE.TorusGeometry(0.17 - i * 0.004, 0.014, 8, 40), m.rubber, [-2.15, y + 0.03 + i * 0.025, 2.05], [Math.PI / 2, 0, 0]);
  // Sign
  k.rod([0.75, y, 2.45], [0.75, y + 1.15, 2.45], 0.04, m.darkWood);
  k.box(1.25, 0.72, 0.07, m.dozo, [0.75, y + 0.95, 2.5]);
  const g = k.build();
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.2, 0.67),
    new THREE.MeshStandardMaterial({
      roughness: 0.5,
      map: canvasTexture(768, 430, (c) => {
        c.fillStyle = '#1f7a45'; c.fillRect(0, 0, 768, 430);
        c.strokeStyle = '#f5f1e4'; c.lineWidth = 8; c.strokeRect(18, 18, 732, 394);
        c.fillStyle = '#f5f1e4'; c.textAlign = 'center';
        c.font = '800 190px "Plus Jakarta Sans", Arial, sans-serif'; c.fillText('DoZo', 384, 252);
        c.font = '600 50px "Plus Jakarta Sans", Arial, sans-serif'; c.fillText('Do more with Dozo', 384, 346);
      }),
    }),
  );
  sign.position.set(0.75, y + 0.95, 2.54);
  g.add(sign);
  return { group: g };
}

export function bikeStation(m: Materials) {
  const base = new Kit();
  platform(base, m);
  const y = FLOOR;
  base.add(new THREE.CylinderGeometry(1.55, 1.62, 0.1, 64), m.granite, [0, y + 0.05, 0]);
  base.add(new THREE.TorusGeometry(1.56, 0.018, 8, 90), m.greenLight, [0, y + 0.09, 0], [Math.PI / 2, 0, 0]);
  // Workbench behind
  base.box(2.5, 0.07, 0.65, m.wood, [-1.2, y + 0.88, -2.3]);
  for (const x of [-2.35, -0.05]) base.box(0.09, 0.86, 0.55, m.darkWood, [x, y + 0.43, -2.3]);
  base.box(0.6, 0.34, 0.36, m.black, [-1.9, y + 1.08, -2.3]);
  base.box(0.5, 0.02, 0.02, m.greenLight, [-1.9, y + 1.2, -2.11]);
  base.add(new THREE.CylinderGeometry(0.17, 0.17, 0.26, 32), m.steel, [-0.9, y + 1.05, -2.3], [Math.PI / 2, 0, 0]);
  base.add(new THREE.CylinderGeometry(0.05, 0.05, 0.36, 20), m.chrome, [-0.9, y + 1.05, -2.25], [Math.PI / 2, 0, 0]);
  const g = base.build();

  const k = new Kit();
  const R = 0.305;
  const wheel = (x: number, tyre: number) => {
    const c: V3 = [x, R, 0];
    k.add(new THREE.TorusGeometry(R - tyre, tyre, 18, 64), m.rubber, c, [0, 0, 0], [1, 1, 1.15]);
    for (let i = 0; i < 56; i++) { const a = (i / 56) * Math.PI * 2; k.box(0.012, 0.005, tyre * 1.5, m.rubber, [x + Math.cos(a) * (R - 0.001), R + Math.sin(a) * (R - 0.001), 0], [0, i % 2 ? 0.35 : -0.35, a + Math.PI / 2]); }
    k.add(new THREE.TorusGeometry(R - tyre * 1.75, 0.016, 12, 64), m.chrome, c, [0, 0, 0], [1, 1, 2.2]);
    k.add(new THREE.CylinderGeometry(0.036, 0.036, 0.15, 20), m.chrome, c, [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const s = i % 2 ? 1 : -1;
      const rr = R - tyre * 1.8;
      k.rod([x + Math.cos(a + 0.5 * s) * 0.034, R + Math.sin(a + 0.5 * s) * 0.034, s * 0.055], [x + Math.cos(a) * rr, R + Math.sin(a) * rr, 0], 0.0024, m.chrome, 5);
    }
    k.add(new THREE.RingGeometry(0.062, 0.125, 48), m.steel, [x, R, 0.082]);
    k.add(new THREE.CylinderGeometry(0.125, 0.125, 0.005, 48, 1, true), m.steel, [x, R, 0.08], [Math.PI / 2, 0, 0]);
  };
  const front = 0.72;
  const rear = -0.68;
  wheel(front, 0.045);
  wheel(rear, 0.056);
  // Fork
  for (const z of [-0.085, 0.085]) {
    k.rod([front, R, z], [front - 0.165, R + 0.34, z], 0.026, m.black, 16);
    k.rod([front - 0.16, R + 0.33, z], [front - 0.31, R + 0.65, z], 0.018, m.chrome, 16);
  }
  k.box(0.07, 0.035, 0.24, m.black, [front - 0.27, R + 0.57, 0], [0, 0, 0.44]);
  k.box(0.07, 0.035, 0.24, m.black, [front - 0.315, R + 0.665, 0], [0, 0, 0.44]);
  // Handlebar
  k.tube([[0.27, 1.09, 0.39], [0.33, 1.08, 0.2], [0.4, 1.0, 0.07], [0.4, 1.0, -0.07], [0.33, 1.08, -0.2], [0.27, 1.09, -0.39]], 0.013, m.chrome);
  for (const s of [-1, 1]) {
    k.rod([0.302, 1.085, s * 0.27], [0.265, 1.092, s * 0.41], 0.02, m.rubber, 14);
    k.rod([0.35, 1.075, s * 0.24], [0.36, 1.06, s * 0.4], 0.006, m.chrome, 8);
    k.rod([0.31, 1.09, s * 0.25], [0.27, 1.25, s * 0.33], 0.006, m.chrome, 8);
    k.add(new THREE.SphereGeometry(0.058, 20, 14), m.black, [0.265, 1.28, s * 0.345], [0, 0, 0], [0.28, 0.8, 1.15]);
  }
  k.add(new THREE.CylinderGeometry(0.05, 0.045, 0.05, 28), m.black, [0.4, 1.06, 0], [0, 0, -0.7]);
  // Headlight
  k.add(new THREE.SphereGeometry(0.098, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2), m.black, [0.49, 0.93, 0], [0, 0, Math.PI / 2]);
  k.add(new THREE.TorusGeometry(0.096, 0.009, 10, 40), m.chrome, [0.492, 0.93, 0], [0, Math.PI / 2, 0]);
  k.add(new THREE.SphereGeometry(0.09, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), m.lampGlass, [0.49, 0.93, 0], [0, 0, -Math.PI / 2], [1, 0.3, 1]);
  // Fenders
  const fender = (x: number, tyre: number, from: number, arc: number) => {
    const shell = new THREE.TorusGeometry(R - tyre + 0.012, tyre * 1.32, 18, 48, arc);
    k.add(shell, m.paint, [x, R, 0], [0, 0, from], [1, 1, 1.12]);
    k.rod([x + Math.cos(from + arc) * R, R + Math.sin(from + arc) * R, 0.05], [x, R, 0.075], 0.005, m.chrome, 8);
  };
  fender(front, 0.045, 0.55, 2.15);
  fender(rear, 0.056, 0.75, 2.2);
  // Frame
  const fr = (pts: V3[], r = 0.018) => k.tube(pts, r, m.black, 12);
  for (const z of [-0.075, 0.075]) {
    fr([[0.38, 0.93, 0], [0.1, 0.86, z], [-0.35, 0.74, z], [-0.72, 0.8, z]]);
    fr([[0.39, 0.86, 0], [0.3, 0.55, z], [0.16, 0.24, z], [-0.2, 0.22, z], [-0.32, 0.4, z], [-0.34, 0.74, z]]);
    k.rod([-0.28, 0.33, z * 1.3], [rear, R, z * 1.3], 0.02, m.steel, 14);
    // Shock
    const a: V3 = [-0.6, 0.36, z * 1.75];
    const b: V3 = [-0.47, 0.73, z * 1.5];
    k.rod(a, b, 0.012, m.chrome);
    const coil: V3[] = [];
    for (let i = 0; i <= 60; i++) { const t = 0.12 + (i / 60) * 0.74; coil.push([a[0] + (b[0] - a[0]) * t + Math.cos(i * 0.85) * 0.028, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + Math.sin(i * 0.85) * 0.028]); }
    k.tube(coil, 0.0065, m.paint, 6);
  }
  // Tank
  const tank = new THREE.SphereGeometry(1, 48, 32);
  const tp = tank.attributes.position;
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i);
    const yy = tp.getY(i);
    const z = tp.getZ(i);
    const w = 0.13 * (1 + 0.3 * x) * (yy < 0 ? 1 - yy * yy * 0.3 : 1);
    tp.setXYZ(i, Math.sign(x) * Math.pow(Math.abs(x), 0.88) * 0.3, yy * (yy < 0 ? 0.1 : 0.135) + 0.03 * x, z * w);
  }
  tank.computeVertexNormals();
  k.add(tank, m.paint, [0.12, 0.905, 0]);
  k.add(new THREE.CylinderGeometry(0.036, 0.04, 0.02, 28), m.chrome, [0.12, 1.043, 0], [0, 0, 0.05]);
  // Seat
  const seat = new THREE.CapsuleGeometry(0.105, 0.5, 10, 28);
  k.add(seat, m.leather, [-0.47, 0.88, 0], [0, 0, Math.PI / 2 - 0.05], [0.5, 1, 1.12]);
  for (let i = 0; i < 7; i++) k.add(new THREE.TorusGeometry(0.108, 0.006, 6, 30, Math.PI), m.black, [-0.24 - i * 0.075, 0.885 + i * 0.004, 0], [0, Math.PI / 2, 0], [1.1, 0.5, 1]);
  // Tail light
  k.add(new THREE.SphereGeometry(0.035, 16, 12), new THREE.MeshStandardMaterial({ color: '#400', emissive: '#ff1e10', emissiveIntensity: 2.4 }), [-0.86, 0.81, 0], [0, 0, 0], [0.6, 0.8, 1.6]);
  // Combustion engine
  k.add(new THREE.CylinderGeometry(0.115, 0.115, 0.21, 40), m.steel, [0.0, 0.37, 0], [Math.PI / 2, 0, 0]);
  k.add(new THREE.CylinderGeometry(0.085, 0.085, 0.27, 40), m.chrome, [0.0, 0.37, 0], [Math.PI / 2, 0, 0]);
  k.box(0.27, 0.16, 0.17, m.steel, [-0.1, 0.35, 0]);
  for (let i = 0; i < 9; i++) k.box(0.17, 0.008, 0.19, i % 2 ? m.steel : m.chrome, [0.065 + i * 0.006, 0.49 + i * 0.022, 0], [0, 0, -0.25]);
  k.box(0.115, 0.21, 0.13, m.black, [0.09, 0.575, 0], [0, 0, -0.25]);
  k.box(0.15, 0.07, 0.17, m.steel, [0.125, 0.715, 0], [0, 0, -0.25]);
  // Exhaust
  k.tube([[0.17, 0.6, 0.06], [0.29, 0.52, 0.09], [0.27, 0.3, 0.12], [0.1, 0.2, 0.14], [-0.3, 0.23, 0.15], [-0.5, 0.27, 0.155]], 0.021, m.chrome, 16);
  k.rod([-0.45, 0.265, 0.157], [-0.95, 0.35, 0.165], 0.044, m.chrome, 28);
  k.rod([-0.94, 0.348, 0.165], [-0.96, 0.352, 0.165], 0.03, m.black, 20);
  // Electric side of the hybrid: battery pack, hub motor, orange high-voltage cable
  k.box(0.27, 0.24, 0.17, m.black, [-0.2, 0.6, 0]);
  for (let i = 0; i < 6; i++) k.box(0.275, 0.008, 0.176, m.steel, [-0.2, 0.52 + i * 0.03, 0]);
  k.box(0.2, 0.014, 0.004, m.greenLight, [-0.2, 0.695, 0.088]);
  k.box(0.2, 0.014, 0.004, m.greenLight, [-0.2, 0.695, -0.088]);
  k.add(new THREE.CylinderGeometry(0.105, 0.105, 0.07, 44), m.steel, [rear, R, -0.055], [Math.PI / 2, 0, 0]);
  k.add(new THREE.TorusGeometry(0.075, 0.006, 8, 44), m.greenLight, [rear, R, -0.092]);
  const orange = new THREE.MeshStandardMaterial({ color: '#e8590c', roughness: 0.5 });
  k.tube([[-0.32, 0.53, 0.07], [-0.42, 0.45, 0.1], [-0.55, 0.37, 0.09], [rear + 0.02, R + 0.05, 0.075]], 0.011, orange, 10);
  // Stand and pegs
  k.rod([-0.18, 0.24, -0.08], [-0.24, 0.01, -0.25], 0.012, m.steel);
  for (const s of [-1, 1]) k.rod([-0.12, 0.27, s * 0.1], [-0.12, 0.27, s * 0.27], 0.014, m.rubber);
  const bike = k.build();
  bike.position.set(0, y + 0.1, 0);
  bike.scale.setScalar(1.5);
  bike.rotation.y = -0.42;
  g.add(bike);
  return { group: g, bike };
}

/** Paper star lantern hung on Kerala homes at Christmas. */
export function starLantern(size: number) {
  const pts: number[] = [];
  const spikes: THREE.Vector3[] = [];
  const core = new THREE.IcosahedronGeometry(0.34, 0);
  const cp = core.attributes.position;
  for (let i = 0; i < cp.count; i += 3) {
    const a = new THREE.Vector3().fromBufferAttribute(cp, i);
    const b = new THREE.Vector3().fromBufferAttribute(cp, i + 1);
    const c = new THREE.Vector3().fromBufferAttribute(cp, i + 2);
    const tip = a.clone().add(b).add(c).normalize();
    spikes.push(tip);
    for (const [p, q] of [[a, b], [b, c], [c, a]]) pts.push(p.x, p.y, p.z, q.x, q.y, q.z, tip.x, tip.y, tip.z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  g.computeVertexNormals();
  const uvs = new Float32Array((pts.length / 3) * 2);
  for (let i = 0; i < uvs.length; i += 6) { uvs[i] = 0; uvs[i + 1] = 0; uvs[i + 2] = 1; uvs[i + 3] = 0; uvs[i + 4] = 0.5; uvs[i + 5] = 1; }
  g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  const paper = canvasTexture(256, 256, (c) => {
    const l = c.createLinearGradient(0, 256, 0, 0);
    l.addColorStop(0, '#ffd27a'); l.addColorStop(0.4, '#f0502a'); l.addColorStop(1, '#a80f14');
    c.fillStyle = l; c.fillRect(0, 0, 256, 256);
    c.fillStyle = 'rgba(255,238,170,.95)';
    for (let y = 40; y < 230; y += 34) for (let x = 60; x < 220; x += 34) { c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); }
  });
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#5a1408', emissive: '#ffffff', emissiveMap: paper, emissiveIntensity: 0.85, roughness: 0.7, flatShading: true }));
  mesh.scale.setScalar(size);
  return mesh;
}

export { boxGeo };
