import * as THREE from 'three';
import { Kit, boxGeo, canvasTexture, chamferBox, seeded, softBlock, quality, sides } from './kit';
import type { Materials } from './materials';

type V3 = [number, number, number];
export interface Flame { pos: V3; size: number }

/** Laterite platform: separate blocks for the walls, separate slabs for the paving. */
export function platform(k: Kit, m: Materials, w = 9, d = 7, seed = 1) {
  const r = seeded(seed * 97 + 3);
  k.box(w - 0.12, 1.55, d - 0.12, m.mortar, [0, -0.32, 0]);
  const wall = (len: number, face: (t: number) => V3, turn: number) => {
    for (let row = 0; row < 4; row++) {
      const y = 0.345 - row * 0.225;
      let t = -len / 2 + (row % 2 ? -0.2 : 0);
      while (t < len / 2) {
        const l = 0.38 + r() * 0.09;
        const a0 = Math.max(t, -len / 2);
        const a1 = Math.min(t + l, len / 2);
        if (a1 - a0 > 0.08) {
          const p = face((a0 + a1) / 2);
          k.add(chamferBox(a1 - a0 - 0.014, 0.21, 0.2 + r() * 0.02, 0.012, r() * 9), m.laterite, [p[0], y, p[2]], [(r() - 0.5) * 0.012, turn + (r() - 0.5) * 0.015, (r() - 0.5) * 0.01]);
        }
        t += l;
      }
    }
  };
  wall(w, (t) => [t, 0, d / 2 - 0.1], 0);
  wall(d, (t) => [w / 2 - 0.1, 0, -t], Math.PI / 2);
  wall(d, (t) => [-w / 2 + 0.1, 0, t], -Math.PI / 2);
  // Paving
  const rows = Math.round((d + 0.16) / 0.62);
  const depth = (d + 0.16) / rows;
  for (let j = 0; j < rows; j++) {
    let x = -w / 2 - 0.08;
    const end = w / 2 + 0.08;
    let first = true;
    while (x < end - 0.05) {
      let l = first ? 0.35 + r() * 0.6 : 0.72 + r() * 0.5;
      first = false;
      if (end - (x + l) < 0.35) l = end - x;
      k.add(chamferBox(l - 0.012, 0.12, depth - 0.012, 0.009, r() * 9), m.stone, [x + l / 2, 0.52 + (r() - 0.5) * 0.007, -d / 2 - 0.08 + (j + 0.5) * depth], [(r() - 0.5) * 0.006, 0, (r() - 0.5) * 0.006]);
      x += l;
    }
  }
  // Steps down to the water, each from three stones
  for (let i = 0; i < 4; i++) {
    const total = w * 0.5;
    for (let c = 0; c < 3; c++) {
      k.add(chamferBox(total / 3 - 0.01, 0.19, 0.42, 0.014, r() * 9), m.stone, [(c - 1) * (total / 3), 0.36 - i * 0.18 + (r() - 0.5) * 0.008, d / 2 + 0.24 + i * 0.34], [0, (r() - 0.5) * 0.008, 0]);
    }
  }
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
  // Turned metal has no corners: run a smooth curve through the profile
  const turned = new THREE.CatmullRomCurve3(p.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal')
    .getPoints(Math.round(p.length * (quality.round < 1 ? 1 + 1.5 * quality.round : 5)))
    .map((v) => new THREE.Vector2(Math.max(0, v.x), v.y));
  k.add(new THREE.LatheGeometry(turned, sides(72)), m.brass, at, [0, 0, 0], s);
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
  const geo = new THREE.IcosahedronGeometry(0.03, quality.round < 0.5 ? 0 : 1);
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
  const fronds = 26;
  const fine = detail > 40;
  for (let f = 0; f < fronds; f++) {
    const rf = seeded(seed * 1000 + f);
    const a = f * 2.399 + rf() * 0.3;
    const up = 1.05 - (f / fronds) * 1.95;
    const len = 3.0 + rf() * 0.8;
    const twist = (rf() - 0.5) * 0.5;
    const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const side = new THREE.Vector3(-dir.z, twist, dir.x).normalize();
    const at = (t: number) => top.clone().addScaledVector(dir, len * t * (1 - 0.16 * t)).add(new THREE.Vector3(0, up * len * t * 0.72 - (2.3 + twist) * t * t, 0));
    const steps = detail;
    const width = fine ? 0.017 : 1.5 / detail;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const base = at(t);
      const next = at(t + 0.6 / detail);
      const along = next.clone().sub(base).normalize();
      const leaf = 0.98 * Math.sin(Math.PI * Math.min(1, t * 0.84 + 0.13)) + 0.08;
      for (const sgn of [-1, 1]) {
        const droop = leaf * (0.34 + (fine ? rf() * 0.38 : 0.18));
        const tip = base.clone().addScaledVector(side, sgn * leaf * 0.7).addScaledVector(along, leaf * (0.42 + (fine ? rf() * 0.25 : 0.12)))
          .add(new THREE.Vector3(0, -droop, 0));
        const w = along.clone().multiplyScalar(width);
        if (fine) {
          // Folded leaflet: two halves meeting at the midrib
          const fold = new THREE.Vector3(0, 0.012, 0);
          let pa = base.clone().sub(w.clone().multiplyScalar(0.5));
          let pb = base.clone().add(fold);
          let pc = base.clone().add(w.clone().multiplyScalar(0.5));
          for (const [q, ww] of [[0.3, 1.1], [0.62, 0.85], [1, 0.04]]) {
            const c = base.clone().lerp(tip, q).add(new THREE.Vector3(0, Math.sin(q * Math.PI) * 0.07 * (1 - droop), 0));
            const na = c.clone().sub(w.clone().multiplyScalar(ww));
            const nb = c.clone().addScaledVector(fold, ww);
            const nc = c.clone().add(w.clone().multiplyScalar(ww));
            tri(pa, na, nb); tri(pa, nb, pb); tri(pb, nb, nc); tri(pb, nc, pc);
            pa = na; pb = nb; pc = nc;
          }
        } else {
          const mid = base.clone().lerp(tip, 0.45).add(new THREE.Vector3(0, 0.05, 0));
          tri(base.clone().sub(w), mid.clone().add(w), base.clone().add(w));
          tri(base.clone().sub(w), mid.clone().sub(w), mid.clone().add(w));
          tri(mid.clone().sub(w), tip, mid.clone().add(w));
        }
      }
      const up1 = new THREE.Vector3(0, 0.02, 0);
      const wide = side.clone().multiplyScalar(0.03 * (1 - t) + 0.004);
      tri(base.clone().sub(wide), base.clone().add(wide), next.clone().add(up1));
      tri(base.clone().sub(wide), next.clone().add(up1), next.clone().sub(wide));
    }
  }
  const leaves = new THREE.BufferGeometry();
  leaves.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  leaves.computeVertexNormals();

  const nuts = new Kit();
  for (let i = 0; i < 9; i++) nuts.add(new THREE.SphereGeometry(0.13, sides(10, 5), sides(8, 4)), m.nut, [top.x + Math.cos(i * 1.7) * 0.26, top.y - 0.2 - (i % 3) * 0.13, top.z + Math.sin(i * 1.7) * 0.26], [0, 0, 0], [1, 1.2, 1]);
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

/** One Mangalore clay tile: a curved pan with a rolled edge. */
function clayTile() {
  const w = 0.25;
  const l = 0.37;
  const profile: [number, number][] = [[-0.5, 0.012], [-0.4, 0.034], [-0.3, 0.014], [-0.12, 0.004], [0, 0.014], [0.12, 0.004], [0.3, 0.012], [0.42, 0.03], [0.5, 0.02]];
  const pos: number[] = [];
  const uv: number[] = [];
  const v = (i: number, t: number, drop: number): V3 => [profile[i][0] * w, profile[i][1] + (1 - t) * 0.022 - drop, (0.5 - t) * l];
  const quad = (a: V3, b: V3, c: V3, d: V3) => { for (const p of [a, b, c, a, c, d]) { pos.push(...p); uv.push(p[0], p[2]); } };
  for (let i = 0; i < profile.length - 1; i++) {
    quad(v(i, 0, 0), v(i + 1, 0, 0), v(i + 1, 1, 0), v(i, 1, 0));
    quad(v(i, 0, 0.018), v(i + 1, 0, 0.018), v(i + 1, 0, 0), v(i, 0, 0));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

function hipRoof(k: Kit, m: Materials, w: number, d: number, y: number, h: number, ridge: number, z0 = 0) {
  const r = seeded(Math.round(w * 100 + d * 10));
  const under = roofGeo(w, d, h, ridge);
  under.translate(0, -0.03, 0);
  k.add(under, m.battens, [0, y, z0]);
  const tile = clayTile();
  // Each slope: outward direction, half width at the eave and at the top, horizontal run
  const slopes = [
    { turn: 0, eave: w / 2, top: ridge / 2, run: d / 2 },
    { turn: Math.PI, eave: w / 2, top: ridge / 2, run: d / 2 },
    { turn: Math.PI / 2, eave: d / 2, top: 0, run: (w - ridge) / 2 },
    { turn: -Math.PI / 2, eave: d / 2, top: 0, run: (w - ridge) / 2 },
  ];
  const place = new THREE.Matrix4();
  for (const s of slopes) {
    const len = Math.hypot(s.run, h);
    const pitch = Math.atan2(h, s.run);
    const base = s.turn === 0 || s.turn === Math.PI ? 0 : ridge / 2;
    const rows = Math.ceil(len / 0.295);
    for (let j = 0; j < rows; j++) {
      const t = ((j + 0.5) * 0.295) / len;
      const half = s.eave + (s.top - s.eave) * t;
      const n = Math.floor((half * 2) / 0.232);
      for (let i = 0; i <= n; i++) {
        const x = (i - n / 2) * 0.232;
        if (Math.abs(x) > half + 0.02) continue;
        const out = base + s.run * (1 - t) + 0.05;
        place.makeRotationY(s.turn);
        const p = new THREE.Vector3(x + (r() - 0.5) * 0.008, y + h * t + 0.03, out).applyMatrix4(place);
        const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, s.turn, 0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch - 0.05 + (r() - 0.5) * 0.02, (r() - 0.5) * 0.035, (r() - 0.5) * 0.025)));
        const e = new THREE.Euler().setFromQuaternion(q);
        k.add(tile, m.tile, [p.x, p.y, p.z + z0], [e.x, e.y, e.z]);
      }
    }
    // Rafters seen from below
    const count = Math.round((s.eave * 2) / 0.55);
    for (let i = 0; i <= count; i++) {
      const x = -s.eave + 0.06 + (i / count) * (s.eave * 2 - 0.12);
      const reach = Math.min(1, (s.eave - Math.abs(x)) / Math.max(0.001, s.eave - s.top));
      if (reach < 0.08) continue;
      place.makeRotationY(s.turn);
      const a = new THREE.Vector3(x, y - 0.075, base + s.run).applyMatrix4(place);
      const b = new THREE.Vector3(x, y - 0.075 + h * reach, base + s.run * (1 - reach)).applyMatrix4(place);
      const dir = b.clone().sub(a);
      const g = boxGeo(0.055, 0.075, dir.length());
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.clone().normalize()));
      const mid = a.add(b).multiplyScalar(0.5);
      k.add(g, m.darkWood, [mid.x, mid.y, mid.z + z0]);
    }
  }
  // Ridge and hip caps, laid one over the next
  const cap = (a: V3, b: V3) => {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const len = va.distanceTo(vb);
    const dir = vb.clone().sub(va).normalize();
    const n = Math.max(1, Math.round(len / 0.33));
    const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), dir).normalize();
    const upv = new THREE.Vector3().crossVectors(dir, right);
    const rot = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, upv, dir));
    for (let i = 0; i < n; i++) {
      const g = new THREE.CylinderGeometry(0.095, 0.115, len / n + 0.05, 14, 1, true, Math.PI, Math.PI);
      g.rotateX(Math.PI / 2);
      g.rotateZ(Math.PI / 2);
      const p = va.clone().lerp(vb, (i + 0.5) / n);
      k.add(g, m.tile, [p.x, p.y + 0.02 + r() * 0.006, p.z], [rot.x, rot.y, rot.z]);
    }
  };
  cap([-ridge / 2 - 0.1, y + h + 0.04, z0], [ridge / 2 + 0.1, y + h + 0.04, z0]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cap([(sx * w) / 2, y + 0.05, z0 + (sz * d) / 2], [(sx * ridge) / 2, y + h + 0.03, z0]);
  k.box(w - 0.04, 0.16, 0.035, m.darkWood, [0, y - 0.06, z0 + d / 2 - 0.02]);
  k.box(w - 0.04, 0.16, 0.035, m.darkWood, [0, y - 0.06, z0 - d / 2 + 0.02]);
  k.box(0.035, 0.16, d - 0.04, m.darkWood, [w / 2 - 0.02, y - 0.06, z0]);
  k.box(0.035, 0.16, d - 0.04, m.darkWood, [-w / 2 + 0.02, y - 0.06, z0]);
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
  platform(k, m, 9, 7, 2);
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
  // Office chair, turned to the visitor
  {
    const c = new Kit();
    c.add(softBlock(0.5, 0.1, 0.48, 5), m.leather, [0, 0.5, 0]);
    const back = softBlock(0.46, 0.6, 0.075, 6, 32);
    const bp = back.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const x = bp.getX(i);
      const yy = bp.getY(i);
      bp.setZ(i, bp.getZ(i) + x * x * 0.55 - yy * yy * 0.16 + Math.max(0, 0.1 - Math.abs(yy + 0.12)) * 0.25);
    }
    back.computeVertexNormals();
    c.add(back, m.leather, [0, 0.93, -0.25], [-0.13, 0, 0]);
    c.box(0.07, 0.42, 0.025, m.black, [0, 0.68, -0.3], [-0.13, 0, 0]);
    c.box(0.07, 0.025, 0.26, m.black, [0, 0.455, -0.18]);
    for (const x of [-1, 1]) {
      c.tube([[x * 0.2, 0.45, 0.02], [x * 0.29, 0.47, 0.01], [x * 0.295, 0.6, 0], [x * 0.29, 0.69, -0.02]], 0.014, m.black);
      c.add(softBlock(0.075, 0.032, 0.27, 5, 14), m.black, [x * 0.29, 0.705, 0.02]);
    }
    c.rod([0, 0.13, 0], [0, 0.3, 0], 0.03, m.black, 18);
    c.rod([0, 0.28, 0], [0, 0.46, 0], 0.016, m.chrome, 18);
    for (let i = 0; i < 5; i++) {
      const a2 = i * 1.2566 + 0.3;
      c.tube([[0, 0.14, 0], [Math.cos(a2) * 0.14, 0.13, Math.sin(a2) * 0.14], [Math.cos(a2) * 0.3, 0.085, Math.sin(a2) * 0.3]], 0.017, m.chrome, 10);
      for (const o2 of [-0.016, 0.016]) c.add(new THREE.CylinderGeometry(0.028, 0.028, 0.02, 18), m.black, [Math.cos(a2) * 0.305 - Math.sin(a2) * o2, 0.028, Math.sin(a2) * 0.305 + Math.cos(a2) * o2], [Math.PI / 2, -a2 * 0 + 0, 0]);
    }
    const chair = c.build();
    chair.children.forEach((mesh) => k.add((mesh as THREE.Mesh).geometry, (mesh as THREE.Mesh).material as THREE.Material, [0.55, y, 1.35], [0, -2.5, 0]));
  }
  // Notebook, pen, cable and a potted plant
  k.add(chamferBox(0.21, 0.018, 0.29, 0.003), m.leather, [-1.12, y + 0.82, 0.5], [0, 0.22, 0]);
  k.add(chamferBox(0.198, 0.012, 0.28, 0.001), m.wall, [-1.122, y + 0.817, 0.503], [0, 0.22, 0]);
  k.rod([-1.13, y + 0.837, 0.42], [-1.02, y + 0.837, 0.53], 0.004, m.brass, 8);
  k.tube([[-0.35, y + 0.82, -0.05], [-0.3, y + 0.8, -0.12], [-0.2, y + 0.55, -0.16], [0.3, y + 0.12, -0.3], [1.1, y + 0.02, -0.55]], 0.006, m.rubber, 8);
  k.add(new THREE.LatheGeometry([[0, 0], [0.11, 0], [0.13, 0.03], [0.165, 0.24], [0.18, 0.25], [0.18, 0.29], [0.155, 0.29], [0.15, 0.25], [0, 0.24]].map(([p, q]) => new THREE.Vector2(p, q)), 36), m.terracotta, [-1.95, y, 0.95]);
  {
    const rp = seeded(77);
    const lp: number[] = [];
    for (let i = 0; i < 22; i++) {
      const a2 = i * 2.4;
      const len2 = 0.35 + rp() * 0.4;
      const lean2 = 0.25 + rp() * 0.75;
      const dir = new THREE.Vector3(Math.cos(a2) * lean2, 1, Math.sin(a2) * lean2).normalize();
      const sd = new THREE.Vector3(-Math.sin(a2), 0, Math.cos(a2));
      let prev: THREE.Vector3[] | null = null;
      for (let j = 0; j <= 8; j++) {
        const t = j / 8;
        const c2 = new THREE.Vector3(-1.95, y + 0.25, 0.95).addScaledVector(dir, len2 * t).add(new THREE.Vector3(Math.cos(a2) * t * t * 0.18, -t * t * 0.2 * lean2, Math.sin(a2) * t * t * 0.18));
        const wd = 0.045 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88));
        const row = [c2.clone().addScaledVector(sd, -wd), c2.clone().add(new THREE.Vector3(0, -wd * 0.4, 0)), c2.clone().addScaledVector(sd, wd)];
        if (prev) for (const q of [0, 1]) for (const v of [prev[q], prev[q + 1], row[q + 1], prev[q], row[q + 1], row[q]]) lp.push(v.x, v.y, v.z);
        prev = row;
      }
    }
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
    lg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((lp.length / 3) * 2), 2));
    lg.computeVertexNormals();
    k.add(lg, m.leaf);
  }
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
  return { group: g, blink, leds: led };
}

export function loomStation(m: Materials) {
  const k = new Kit();
  platform(k, m, 9, 7, 3);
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

  // Cloth that moves remembers how it hung in the photograph
  const loose = m.cloth.clone();
  loose.defines = { ...loose.defines, PHOTO_REST: '' };
  const hung: { mesh: THREE.Mesh; base: Float32Array; seed: number }[] = [];
  const hang = (x: number, top: number, z: number, w: number, h: number, seed: number) => {
    const geo = new THREE.PlaneGeometry(w, h, 34, 26);
    geo.translate(0, -h / 2, 0);
    const mesh = new THREE.Mesh(geo, loose);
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
  for (const { mesh } of hung) mesh.geometry.setAttribute('rest', mesh.geometry.attributes.position.clone());
  return { group: g, wave };
}

/** Broad arching leaves for pots. */
function pottedLeaves(seed: number, size: number) {
  const r = seeded(seed);
  const p: number[] = [];
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4;
    const lean = 0.2 + r() * 0.9;
    const len = size * (0.6 + r() * 0.5);
    const dir = new THREE.Vector3(Math.cos(a) * lean, 1, Math.sin(a) * lean).normalize();
    const side = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
    let prev: THREE.Vector3[] | null = null;
    for (let j = 0; j <= 9; j++) {
      const t = j / 9;
      const c = dir.clone().multiplyScalar(len * t).add(new THREE.Vector3(Math.cos(a) * t * t * 0.2, -t * t * 0.28 * lean, Math.sin(a) * t * t * 0.2).multiplyScalar(size));
      const w = 0.075 * size * Math.sin(Math.PI * Math.min(1, Math.max(0, t - 0.25) / 0.75 * 0.97 + 0.03)) + 0.003;
      const row = [c.clone().addScaledVector(side, -w), c.clone().add(new THREE.Vector3(0, -w * 0.35, 0)), c.clone().addScaledVector(side, w)];
      if (prev) for (const q of [0, 1]) for (const v of [prev[q], prev[q + 1], row[q + 1], prev[q], row[q + 1], row[q]]) p.push(v.x, v.y, v.z);
      prev = row;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2));
  g.computeVertexNormals();
  return g;
}

export function dozoStation(m: Materials) {
  const k = new Kit();
  platform(k, m, 10, 7.6, 4);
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
    for (let i = 0; i < 6; i++) k.box(0.022, 1.2, 0.022, m.darkWood, [cx - 0.42 + i * 0.168, f + 1.4, -0.45]);
  }
  for (const x of [-1.95, 0.5 - 0.95, 0.5 + 0.95, 2.95]) k.add(new THREE.CylinderGeometry(0.075, 0.09, 2.2, 16), m.darkWood, [x, f + 1.1, 0.68]);
  hipRoof(k, m, 6.3, 5, f + 2.32, 1.65, 2.9, -1.1);
  // The room inside
  k.box(4.66, 0.03, 2.2, m.oxide, [0.5, f + 0.01, -1.65]);
  k.box(5.3, 0.03, 1.25, m.oxide, [0.5, f + 0.01, 0.14]);
  k.box(1.5, 0.05, 0.6, m.wood, [-0.75, f + 0.76, -2.3]);
  for (const x of [-1.42, -0.08]) for (const z of [-2.54, -2.06]) k.box(0.055, 0.74, 0.055, m.darkWood, [x, f + 0.37, z]);
  for (let i = 0; i < 4; i++) k.box(1.15, 0.035, 0.26, m.wood, [1.95, f + 0.55 + i * 0.42, -2.55]);
  for (const x of [1.38, 2.52]) k.box(0.04, 1.75, 0.26, m.darkWood, [x, f + 0.9, -2.55]);
  {
    const rb = seeded(8);
    for (let i = 0; i < 3; i++) {
      let x = 1.44;
      while (x < 2.4) {
        if (rb() < 0.55) {
          const bw = 0.024 + rb() * 0.028;
          const bh = 0.19 + rb() * 0.07;
          k.box(bw, bh, 0.16, [m.leather, m.paint, m.wall, m.dozo, m.terracotta][Math.floor(rb() * 5)], [x, f + 0.57 + i * 0.42 + bh / 2, -2.53], [0, 0, (rb() - 0.5) * 0.06]);
          x += bw + 0.003;
        } else {
          const pr = 0.045 + rb() * 0.03;
          k.add(new THREE.LatheGeometry([[0, 0], [0.6, 0], [1, 0.8], [0.9, 1.6], [0.55, 1.95], [0.7, 2.2], [0.6, 2.2], [0.45, 1.95], [0, 1.8]].map(([p, q]) => new THREE.Vector2(p * pr, q * pr)), 26), rb() > 0.5 ? m.brass : m.terracotta, [x + pr, f + 0.568 + i * 0.42, -2.55]);
          x += pr * 2.3;
        }
      }
    }
  }
  k.add(new THREE.LatheGeometry([[0, 0], [0.07, 0], [0.085, 0.05], [0.08, 0.14], [0.045, 0.2], [0.055, 0.24], [0.045, 0.24], [0, 0.2]].map(([p, q]) => new THREE.Vector2(p, q)), 32), m.chrome, [-0.95, f + 0.785, -2.25]);
  for (const x of [-0.68, -0.52]) k.add(new THREE.LatheGeometry([[0, 0], [0.028, 0], [0.036, 0.1], [0.033, 0.1], [0.025, 0.006], [0, 0.006]].map(([p, q]) => new THREE.Vector2(p, q)), 28), m.chrome, [x, f + 0.785, -2.2]);
  k.box(0.62, 0.46, 0.025, m.darkWood, [-0.85, f + 1.55, -2.67]);
  k.box(0.54, 0.38, 0.01, m.cloth, [-0.85, f + 1.55, -2.655]);
  // Pots along the veranda
  for (const [x, z, sc] of [[-1.55, 1.12, 1], [2.75, 1.15, 0.8]]) {
    k.add(new THREE.LatheGeometry([[0, 0], [0.1, 0], [0.12, 0.03], [0.15, 0.22], [0.165, 0.23], [0.165, 0.27], [0.142, 0.27], [0.138, 0.23], [0, 0.22]].map(([p, q]) => new THREE.Vector2(p * sc, q * sc)), 32), m.terracotta, [x, y, z]);
    k.add(pottedLeaves(Math.round(x * 100), 0.75 * sc), m.leaf, [x, y + 0.22 * sc, z]);
  }
  // Seat on the veranda
  k.box(1.3, 0.07, 0.42, m.wood, [2.15, f + 0.42, 0.2]);
  for (const x of [1.6, 2.7]) k.box(0.07, 0.4, 0.36, m.darkWood, [x, f + 0.2, 0.2]);
  // Ladder
  for (const x of [-0.19, 0.19]) k.rod([-2.75 + x, y, 0.75], [-2.55 + x, y + 2.85, -0.55], 0.03, m.wood);
  for (let i = 1; i < 9; i++) { const t = i / 9; k.rod([-2.94 + 0.2 * t, y + 2.85 * t, 0.75 - 1.3 * t], [-2.56 + 0.2 * t, y + 2.85 * t, 0.75 - 1.3 * t], 0.018, m.wood); }
  // Toolbox with tools
  k.add(chamferBox(0.72, 0.25, 0.32, 0.012), m.dozo, [-1.35, y + 0.135, 1.75], [0, 0.3, 0]);
  k.add(chamferBox(0.735, 0.075, 0.335, 0.014), m.dozo, [-1.35, y + 0.295, 1.75], [0, 0.3, 0]);
  for (const o of [-0.22, 0.22]) k.add(chamferBox(0.05, 0.07, 0.012, 0.003), m.chrome, [-1.35 + Math.cos(0.3) * o + Math.sin(0.3) * 0.168, y + 0.26, 1.75 - Math.sin(0.3) * o + Math.cos(0.3) * 0.168], [0, 0.3, 0]);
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
  platform(base, m, 9, 7, 5);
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
  const amber = new THREE.MeshStandardMaterial({ name: 'amber', color: '#c8590a', roughness: 0.25 });
  const plate = (w: number, d: number, h: number, r: number) => {
    const sh = new THREE.Shape();
    const x = w / 2 - r;
    const z = d / 2 - r;
    sh.absarc(x, z, r, 0, Math.PI / 2, false);
    sh.absarc(-x, z, r, Math.PI / 2, Math.PI, false);
    sh.absarc(-x, -z, r, Math.PI, Math.PI * 1.5, false);
    sh.absarc(x, -z, r, Math.PI * 1.5, Math.PI * 2, false);
    const g2 = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 6 });
    g2.rotateX(Math.PI / 2);
    return g2;
  };
  const wheel = (x: number, tyre: number) => {
    const c: V3 = [x, R, 0];
    k.add(new THREE.TorusGeometry(R - tyre, tyre, 18, 64), m.rubber, c, [0, 0, 0], [1, 1, 1.15]);
    for (let i = 0; i < 56; i++) { const a = (i / 56) * Math.PI * 2; for (const q of [-1, 1]) k.box(0.009, 0.007, tyre * 0.72, m.rubber, [x + Math.cos(a) * (R - 0.0045), R + Math.sin(a) * (R - 0.0045), q * tyre * 0.36], [0, q * 0.5, a + Math.PI / 2]); }
    k.add(new THREE.TorusGeometry(R - tyre * 1.75, 0.016, 12, 64), m.chrome, c, [0, 0, 0], [1, 1, 2.2]);
    k.add(new THREE.CylinderGeometry(0.036, 0.036, 0.15, 20), m.chrome, c, [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const s = i % 2 ? 1 : -1;
      const rr = R - tyre * 1.8;
      k.rod([x + Math.cos(a + 0.5 * s) * 0.034, R + Math.sin(a + 0.5 * s) * 0.034, s * 0.055], [x + Math.cos(a) * rr, R + Math.sin(a) * rr, 0], 0.0024, m.chrome, 5);
    }
    k.add(new THREE.RingGeometry(0.062, 0.125, 48), m.steel, [x, R, 0.082]);
    for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2; const q = 0.082 + (i % 3) * 0.014; k.add(new THREE.CircleGeometry(0.0042, 10), m.black, [x + Math.cos(a) * q, R + Math.sin(a) * q, 0.0825]); }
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
  // Headlight
  k.add(new THREE.SphereGeometry(0.098, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2), m.black, [0.49, 0.93, 0], [0, 0, Math.PI / 2]);
  k.add(new THREE.TorusGeometry(0.096, 0.009, 10, 40), m.chrome, [0.492, 0.93, 0], [0, Math.PI / 2, 0]);
  k.add(new THREE.SphereGeometry(0.09, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), m.headGlass, [0.49, 0.93, 0], [0, 0, -Math.PI / 2], [1, 0.3, 1]);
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
    const knee = 1 - 0.2 * Math.exp(-Math.pow((x + 0.55) / 0.38, 2)) * (yy < 0.55 ? 1 : 0.4);
    const w = 0.135 * (1 + 0.3 * x) * (yy < 0 ? 1 - yy * yy * 0.3 : 1) * knee;
    tp.setXYZ(i, Math.sign(x) * Math.pow(Math.abs(x), 0.88) * 0.3, yy * (yy < 0 ? 0.1 : 0.135) + 0.03 * x, z * w);
  }
  tank.computeVertexNormals();
  k.add(tank, m.paint, [0.12, 0.905, 0]);
  k.add(new THREE.CylinderGeometry(0.036, 0.04, 0.02, 28), m.chrome, [0.12, 1.043, 0], [0, 0, 0.05]);
  // Seat with stitched rolls
  const seat = softBlock(0.66, 0.115, 0.235, 5, 60);
  const sp = seat.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i);
    const roll = x > -0.25 && x < 0.2 ? Math.abs(Math.sin((x + 0.25) * 44)) : 1;
    const topSide = sp.getY(i) > 0 ? 1 : 0;
    sp.setXYZ(i, x, sp.getY(i) * (1 - topSide * 0.12 * (1 - Math.pow(roll, 0.5))) + x * x * 0.22, sp.getZ(i) * (0.86 - x * 0.35 * (x > 0 ? 1.1 : 0.15)));
  }
  seat.computeVertexNormals();
  k.add(seat, m.leather, [-0.49, 0.87, 0], [0, 0, -0.03]);
  k.tube([[-0.18, 0.825, 0.085], [-0.5, 0.83, 0.1], [-0.8, 0.865, 0.085], [-0.83, 0.87, 0], [-0.8, 0.865, -0.085], [-0.5, 0.83, -0.1], [-0.18, 0.825, -0.085]], 0.0055, m.chrome, 10);
  // Tail light
  k.add(new THREE.SphereGeometry(0.035, 16, 12), new THREE.MeshStandardMaterial({ name: 'tail', color: '#400', emissive: '#ff1e10', emissiveIntensity: 2.4 }), [-0.86, 0.81, 0], [0, 0, 0], [0.6, 0.8, 1.6]);
  // Combustion engine
  k.add(new THREE.CylinderGeometry(0.115, 0.115, 0.21, 40), m.steel, [0.0, 0.37, 0], [Math.PI / 2, 0, 0]);
  k.add(new THREE.CylinderGeometry(0.085, 0.085, 0.27, 40), m.chrome, [0.0, 0.37, 0], [Math.PI / 2, 0, 0]);
  k.add(softBlock(0.3, 0.18, 0.175, 6, 20), m.steel, [-0.1, 0.355, 0]);
  for (const z of [-1, 1]) for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; k.add(new THREE.CylinderGeometry(0.0055, 0.0055, 0.01, 6), m.chrome, [Math.cos(a) * 0.1, 0.37 + Math.sin(a) * 0.1, z * 0.107], [Math.PI / 2, 0, 0]); }
  for (let i = 0; i < 11; i++) k.add(plate(0.172 - (i % 2) * 0.006, 0.194, 0.0055, 0.035), m.steel, [0.062 + i * 0.0045, 0.487 + i * 0.0182, 0], [0, 0, -0.25]);
  k.box(0.115, 0.21, 0.13, m.black, [0.09, 0.575, 0], [0, 0, -0.25]);
  k.add(softBlock(0.155, 0.075, 0.175, 7, 16), m.steel, [0.118, 0.712, 0], [0, 0, -0.25]);
  k.add(new THREE.CylinderGeometry(0.022, 0.022, 0.05, 20), m.chrome, [0.135, 0.755, 0], [0, 0, -0.25]);
  // Carburettor and air box
  k.rod([0.0, 0.62, 0], [-0.05, 0.63, 0], 0.026, m.chrome, 20);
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
  const orange = new THREE.MeshStandardMaterial({ name: 'orange', color: '#e8590c', roughness: 0.5 });
  k.tube([[-0.32, 0.53, 0.07], [-0.42, 0.45, 0.1], [-0.55, 0.37, 0.09], [rear + 0.02, R + 0.05, 0.075]], 0.011, orange, 10);
  // Chain and sprockets
  k.add(new THREE.TorusGeometry(0.082, 0.004, 8, 44), m.steel, [rear, R, -0.098]);
  for (let i = 0; i < 46; i++) {
    const t = i / 45;
    for (const q of [-1, 1]) k.box(0.0125, 0.008, 0.007, m.steel, [rear + (0.52 + 0.02) * t, R + q * (0.082 + (0.036 - 0.082) * t) + 0.055 * t, -0.098], [0, 0, 0.1 - q * 0.085]);
  }
  // Control cables, indicators, brake caliper, gear lever
  k.tube([[0.33, 1.07, 0.24], [0.44, 1.06, 0.17], [0.42, 0.94, 0.07], [0.28, 0.8, 0.05], [0.1, 0.74, 0.03]], 0.0042, m.rubber, 8);
  k.tube([[0.33, 1.07, -0.24], [0.45, 1.05, -0.17], [0.47, 0.88, -0.1], [0.54, 0.62, -0.1], [front - 0.02, R + 0.12, -0.1]], 0.0042, m.rubber, 8);
  k.tube([[0.33, 1.07, 0.22], [0.42, 1.08, 0.14], [0.4, 0.92, 0.05], [0.3, 0.7, 0.07], [0.12, 0.5, 0.1]], 0.0035, m.rubber, 8);
  k.add(softBlock(0.06, 0.09, 0.05, 6, 12), m.black, [front - 0.085, R + 0.07, 0.085], [0, 0, 0.5]);
  for (const s of [-1, 1]) {
    k.rod([0.42, 0.89, s * 0.09], [0.42, 0.89, s * 0.17], 0.006, m.chrome, 10);
    k.add(new THREE.SphereGeometry(0.027, 20, 14), amber, [0.425, 0.89, s * 0.19], [0, 0, 0], [0.8, 1, 1]);
    k.rod([-0.8, 0.76, s * 0.05], [-0.8, 0.76, s * 0.14], 0.006, m.chrome, 10);
    k.add(new THREE.SphereGeometry(0.027, 20, 14), amber, [-0.805, 0.76, s * 0.16], [0, 0, 0], [0.8, 1, 1]);
  }
  k.tube([[-0.02, 0.31, 0.13], [0.06, 0.29, 0.14], [0.15, 0.3, 0.14]], 0.0065, m.chrome, 10);
  k.rod([0.15, 0.3, 0.12], [0.15, 0.3, 0.17], 0.009, m.rubber, 12);
  for (const z of [-0.05, 0.05]) {
    k.add(new THREE.CylinderGeometry(0.036, 0.03, 0.045, 30), m.black, [0.385, 1.075, z], [0, 0, -0.75]);
    k.add(new THREE.TorusGeometry(0.0345, 0.0035, 8, 34), m.chrome, [0.369, 1.092, z], [Math.PI / 2, 0.75, 0]);
  }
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
    l.addColorStop(0, '#ffc45e'); l.addColorStop(0.35, '#ee4a1e'); l.addColorStop(1, '#8d0d12');
    c.fillStyle = l; c.fillRect(0, 0, 256, 256);
    c.fillStyle = 'rgba(255,238,170,.95)';
    for (let y = 40; y < 230; y += 34) for (let x = 60; x < 220; x += 34) { c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); }
  });
  // Lit from within: each paper face a little lighter or darker than the next
  const nor = g.attributes.normal;
  const shade = new Float32Array(pts.length);
  for (let i = 0; i < nor.count; i++) {
    const f = 0.62 + 0.38 * Math.abs(nor.getX(i) * 0.5 + nor.getY(i) * 0.7 + nor.getZ(i) * 0.5);
    shade.set([f, f * 0.96, f * 0.92], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(shade, 3));
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: paper, vertexColors: true, toneMapped: false }));
  mesh.scale.setScalar(size);
  return mesh;
}

export { boxGeo };
