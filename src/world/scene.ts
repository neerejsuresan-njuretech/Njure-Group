import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { Water } from 'three/examples/jsm/objects/Water.js';
import { Kit, quality, seeded } from './kit';
import { createMaterials } from './materials';
import { PhotoWorld, type View } from './photo';
import {
  FLOOR, bikeStation, brassLamp, canoe, clayLamps, dozoStation, flowerCarpet, houseboat, loomStation, palms, platform,
  starLantern, techStation, type Flame,
} from './props';

type V3 = [number, number, number];

export interface WorldOptions {
  canvas: HTMLCanvasElement | OffscreenCanvas;
  /** Size on the page, in CSS pixels, and the screen's pixel ratio */
  width: number;
  height: number;
  dpr: number;
  /** The light version, for phones and tablets */
  lite: boolean;
  festive: boolean;
  still: boolean;
  /** The stop to show first */
  start: number;
  /** Extra detail, for the offline film renders only */
  film?: boolean;
  /** Called when the device can't keep up even at the lowest resolution */
  onSlow?: () => void;
}

export interface World {
  /** 0 = lamp, 1–4 = the four businesses, 5 = open water */
  setStation: (value: number, jump?: boolean) => void;
  /** Fetch every photograph, for pages that travel the whole route */
  preload: () => void;
  setActive: (active: boolean) => void;
  setPointer: (x: number, y: number) => void;
  resize: (width: number, height: number, dpr: number) => void;
  dispose: () => void;
}

const PLACES: V3[] = [[0, 0, 0], [17, 0, -30], [-7, 0, -62], [17, 0, -94], [-5, 0, -126]];

interface Shot { pos: V3; look: V3; side: number; light: V3; lamp: V3; lampPower: number; keyPower: number }
const at = (i: number, x: number, y: number, z: number): V3 => [PLACES[i][0] + x, y, PLACES[i][2] + z];
/** side: 1 puts the subject on the right of the screen, -1 on the left */
const SHOTS: Shot[] = [
  { pos: at(0, -0.9, 1.75, 6.9), look: at(0, 0, 1.75, 0), side: 1, light: at(0, -4, 5.5, 6), lamp: at(0, 0, 2.7, 0.5), lampPower: 16, keyPower: 25 },
  { pos: at(1, -1.6, 2.15, 7.2), look: at(1, 0.2, 1.75, 0), side: -1, light: at(1, -3.5, 5, 7), lamp: at(1, 0, 2.95, 0.4), lampPower: 24, keyPower: 40 },
  { pos: at(2, 1.7, 2.3, 7.6), look: at(2, 0, 1.75, 0), side: 1, light: at(2, 4, 5, 7), lamp: at(2, 0.4, 3.1, 1.6), lampPower: 18, keyPower: 52 },
  { pos: at(3, -2.2, 2.0, 8.6), look: at(3, 0.5, 2.15, 0), side: -1, light: at(3, -4, 5, 9), lamp: at(3, 0.5, 2.6, 0.5), lampPower: 16, keyPower: 55 },
  { pos: at(4, 1.3, 1.65, 6.2), look: at(4, 0, 1.45, 0), side: 1, light: at(4, 3, 5.5, 5), lamp: at(4, -2, 3, 2), lampPower: 12, keyPower: 63 },
  { pos: [3, 5.2, -138], look: [-1, 3.6, -190], side: 0, light: at(4, 3, 5.5, 5), lamp: at(4, 0, 3, 2), lampPower: 0, keyPower: 0 },
];

/** Points the camera curves around between stops */
const VIA: V3[] = [[14, 2.8, 5], [5.5, 3, -26], [4, 3, -57], [5, 3, -89], [10, 3.6, -122]];

const SUN = new THREE.Vector3(-0.1, 0.062, -1).normalize();

// Framing shared with tools/film/render.py. The photographs are slightly
// larger than the view, so the camera has room to move.
const STEP_BACK = 1.6;
const DROP = 0.21;
const ASIDE = 0.205;
const TAN_WIDE = Math.tan(THREE.MathUtils.degToRad(19));
const TAN_TALL = Math.tan(THREE.MathUtils.degToRad(25));

/** Lens for a window shape, never wider than the photographs. */
function fit(aspect: number) {
  const portrait = aspect < 0.85;
  return { portrait, tan: portrait ? Math.min(TAN_TALL, 0.285 / aspect) : Math.min(TAN_WIDE, (TAN_WIDE * 16) / 9 / aspect) };
}

function photoView(station: number, portrait: boolean): View {
  const shot = SHOTS[station];
  const pos = new THREE.Vector3(...shot.pos);
  if (!portrait) {
    const w = (2 * TAN_WIDE * 16) / 9;
    return { pos: shot.pos, look: shot.look, cx: -shot.side * ASIDE * w, cy: 0, sx: w * 1.07, sy: 2 * TAN_WIDE * 1.09 };
  }
  pos.addScaledVector(pos.clone().sub(new THREE.Vector3(...shot.look)).setY(0).normalize(), STEP_BACK);
  return { pos: [pos.x, pos.y, pos.z], look: shot.look, cx: 0, cy: station === 5 ? 0 : -2 * DROP * TAN_TALL, sx: 0.6, sy: 2 * TAN_TALL * 1.07 };
}

export async function createWorld(o: WorldOptions): Promise<World> {
  const coarse = o.lite;
  quality.round = o.film ? 1 : coarse ? 0.36 : 0.6;
  const renderer = new THREE.WebGLRenderer({ canvas: o.canvas, antialias: true, powerPreference: coarse ? 'default' : 'high-performance' });
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = !coarse;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  let ratio = Math.min(o.dpr, coarse ? 1.5 : 1.75);
  renderer.setPixelRatio(ratio);

  const base = `${import.meta.env.BASE_URL}world/`;
  const manager = new THREE.LoadingManager();
  // Pictures are decoded off to the side, already turned the way WebGL wants them
  const images = new THREE.ImageBitmapLoader(manager).setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const load = (name: string, colour = false) => {
    const t = new THREE.Texture();
    t.flipY = false;
    images.load(base + name, (bitmap) => {
      t.image = bitmap;
      t.needsUpdate = true;
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = coarse ? 4 : 8;
    if (colour) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  const scene = new THREE.Scene();
  const haze = new THREE.Color(0.30, 0.17, 0.11);
  scene.fog = new THREE.FogExp2(haze, 0.0105);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 9000);
  const m = createMaterials(load, coarse);

  // ---- Sky: the same physically simulated dusk the photographs were taken under
  const skyMap = load('sky.webp');
  skyMap.wrapT = THREE.ClampToEdgeWrapping;
  skyMap.generateMipmaps = false;
  skyMap.minFilter = THREE.LinearFilter;
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(6500, 48, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { map: { value: skyMap }, linear: { value: 0 } },
      vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `
        varying vec3 d; uniform sampler2D map; uniform float linear;
        void main(){
          vec3 v = normalize(d);
          float h = asin(clamp(v.y, -1., 1.)) / 1.5707963;
          vec3 c = texture2D(map, vec2(atan(v.x, -v.z) / 6.2831853 + .5, clamp(h, .004, .998))).rgb;
          // For reflections the picture is turned back into light
          gl_FragColor = vec4(linear > .5 ? pow(c, vec3(2.6)) * vec3(1.05, .98, .9) : c, 1.);
        }`,
    }),
  );
  sky.renderOrder = -1;
  scene.add(sky);

  // ---- Light
  const env = new HDRLoader(manager).loadAsync(`${base}light.hdr`).then((hdr) => {
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromEquirectangular(hdr).texture;
    scene.environmentIntensity = 1.15;
    hdr.dispose();
    pmrem.dispose();
  });
  scene.add(new THREE.HemisphereLight('#7f8fae', '#2a1a10', 0.32));
  const sunLight = new THREE.DirectionalLight('#ff8a3c', 1.7);
  sunLight.position.copy(SUN).multiplyScalar(100);
  scene.add(sunLight);
  const key = new THREE.SpotLight('#ffd2a0', 100, 24, 0.62, 0.75, 1.7);
  key.castShadow = !coarse;
  key.shadow.mapSize.setScalar(1024);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 24;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.02;
  scene.add(key, key.target);
  const lamp = new THREE.PointLight('#ff9d3f', 16, 13, 1.8);
  scene.add(lamp);

  // ---- Water
  const water = new Water(new THREE.PlaneGeometry(1000, 1000), {
    textureWidth: coarse ? 320 : 768,
    textureHeight: coarse ? 320 : 768,
    waterNormals: load('water.webp'),
    sunDirection: SUN.clone(),
    sunColor: 0xffa050,
    waterColor: 0x0b1a14,
    distortionScale: 0.75,
    fog: true,
  });
  water.rotation.x = -Math.PI / 2;
  (water.material as THREE.ShaderMaterial).uniforms.size.value = 6.5;
  scene.add(water);

  // ---- Banks, trees and undergrowth
  // Placement must never depend on the device: the photographs were taken of exactly this arrangement
  const rnd = seeded(41);
  const loose = seeded(77);
  const bank = (side: number) => {
    const g = new THREE.PlaneGeometry(70, 330, 34, 110);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    const uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + 35;
      const z = p.getZ(i);
      const wob = Math.sin(z * 0.07 + side) * 2.6 + Math.sin(z * 0.19 + side * 3) * 1.1;
      const e = x - 4 - wob;
      p.setXYZ(i, side * (27 + x), e < 0 ? Math.max(-1.6, e * 0.7) : Math.min(1.5, e * 0.55) + Math.sin(x * 0.6 + z * 0.4) * 0.14 + e * 0.035, z - 105);
      uv.setXY(i, x * 0.35, z * 0.35);
    }
    if (side < 0) { const ix = g.index!; for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, t); } }
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, m.grass);
    mesh.receiveShadow = false;
    scene.add(mesh);
  };
  bank(1);
  bank(-1);

  type Spot = { x: number; y: number; z: number; s: number; r: number };
  const groves: Spot[][] = [[], []];
  const perSide = 34;
  for (const side of [1, -1]) {
    for (let i = 0; i < perSide; i++) {
      groves[i % 2].push({ x: side * (35 + rnd() * rnd() * 34), y: 1.2, z: 40 - (i / perSide) * 290 + rnd() * 5, s: 0.85 + rnd() * 0.75, r: side > 0 ? Math.PI + (rnd() - 0.5) * 2 : (rnd() - 0.5) * 2 });
    }
  }
  // Palms rooted beside the platforms, leaning over the water
  const near: Spot[] = [
   
    { x: 5.4, y: -0.1, z: -5.6, s: 0.92, r: 0.5 }, { x: 6.9, y: -0.1, z: -7.6, s: 1.12, r: -0.5 },
    { x: 11.2, y: -0.1, z: -35.5, s: 1, r: 2.9 }, { x: -13.5, y: -0.1, z: -66.5, s: 1.05, r: 3.4 },
    { x: 24, y: -0.1, z: -99.5, s: 1.08, r: 0.2 }, { x: 10.4, y: -0.1, z: -100, s: 0.9, r: 3 }, { x: 1.6, y: -0.1, z: -133, s: 1, r: 0.3 },
    { x: -8.4, y: -0.1, z: -10, s: 1.05, r: 3.1 }, { x: -11.6, y: -0.1, z: -132, s: 1.12, r: 3.4 },
  ];
  scene.add(palms(m, near, 5, o.film ? 76 : coarse ? 20 : 30), palms(m, groves[0], 5, o.film ? 44 : coarse ? 9 : 14), palms(m, groves[1], 19, o.film ? 44 : coarse ? 9 : 14));

  // Small grassy islets under the free-standing palms
  const islet = new Kit();
  const islets = [[6.2, -6.6, 2.6], [11.2, -35.6, 1.7], [-13.5, -66.6, 1.8], [24.4, -99.6, 1.9], [10.4, -100, 1.6], [1.6, -133, 1.6], [-8.4, -10, 1.7], [-11.6, -132, 1.8]];
  for (const [x, z, s] of islets) {
    islet.add(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), m.grass, [x, -0.12, z], [0, x, 0], [s, 0.42, s * 0.8]);
  }
  scene.add(islet.build(false));

  // Grass at the water's edge (the photographs have their own, finer grass)
  if (!o.film) {
    const blade: number[] = [];
    const up: number[] = [];
    for (let i = 0; i < (coarse ? 26 : 44); i++) {
      const a = loose() * 6.283;
      const r = 0.3 * Math.sqrt(loose());
      const h = 0.22 + loose() * 0.34;
      const lean = 0.05 + loose() * 0.3;
      const [x, z, c, d] = [Math.cos(a) * r, Math.sin(a) * r, Math.cos(a + 1.57) * 0.008, Math.sin(a + 1.57) * 0.008];
      const [mx, mz, tx, tz] = [x + Math.cos(a) * lean * 0.35, z + Math.sin(a) * lean * 0.35, x + Math.cos(a) * lean, z + Math.sin(a) * lean];
      blade.push(x - c, -0.05, z - d, x + c, -0.05, z + d, mx + c, h * 0.62, mz + d, x - c, -0.05, z - d, mx + c, h * 0.62, mz + d, mx - c, h * 0.62, mz - d, mx - c, h * 0.62, mz - d, mx + c, h * 0.62, mz + d, tx, h, tz);
      for (let j = 0; j < 9; j++) up.push(Math.cos(a) * 0.5, 0.86, Math.sin(a) * 0.5);
    }
    const tuft = new THREE.BufferGeometry();
    tuft.setAttribute('position', new THREE.Float32BufferAttribute(blade, 3));
    tuft.setAttribute('normal', new THREE.Float32BufferAttribute(up, 3));
    const spots: V3[] = [];
    for (const [x, z, s] of islets) {
      for (let i = 0; i < (coarse ? 20 : 40) * s; i++) {
        const a = loose() * 6.283;
        const r = 0.35 + 0.63 * Math.sqrt(loose());
        // The mound is turned by its own angle, as above
        const [px, pz] = [Math.cos(a) * r * s, Math.sin(a) * r * s * 0.8];
        spots.push([x + px * Math.cos(x) + pz * Math.sin(x), -0.12 + 0.42 * Math.sqrt(1 - r * r), z - px * Math.sin(x) + pz * Math.cos(x)]);
      }
    }
    for (let i = 0; i < (coarse ? 260 : 600); i++) {
      const side = i % 2 ? 1 : -1;
      const z = 20 - loose() * 230;
      const e = 0.15 + loose() * loose() * 5;
      const wob = Math.sin((z + 105) * 0.07 + side) * 2.6 + Math.sin((z + 105) * 0.19 + side * 3) * 1.1;
      spots.push([side * (31 + wob + e), Math.min(1.5, e * 0.55) + e * 0.035, z]);
    }
    const grass = new THREE.InstancedMesh(tuft, new THREE.MeshLambertMaterial({ name: 'blade', color: '#7d8a4a', side: THREE.DoubleSide }), spots.length);
    const g = new THREE.Object3D();
    spots.forEach((at, i) => {
      g.position.set(...at);
      g.rotation.y = loose() * 6.283;
      g.scale.setScalar(0.7 + loose() * 0.9);
      g.updateMatrix();
      grass.setMatrixAt(i, g.matrix);
      grass.setColorAt(i, new THREE.Color().setHSL(0.21 + loose() * 0.07, 0.5, 0.2 + loose() * 0.16));
    });
    grass.frustumCulled = false;
    scene.add(grass);
  }

  // Each bush is a ball of separate leaves
  const leafPos: number[] = [];
  const leafNor: number[] = [];
  for (let i = 0; i < (coarse ? 260 : 440); i++) {
    const any = i < 260 ? rnd : loose;
    const y = 1 - any() * 1.35;
    const a = i * 2.39996;
    const ring = Math.sqrt(Math.max(0, 1 - y * y));
    const n = new THREE.Vector3(Math.cos(a) * ring, y, Math.sin(a) * ring);
    const c = n.clone().multiplyScalar(0.62 + any() * 0.4 + 0.12 * Math.sin(a * 3));
    const u = new THREE.Vector3(any() - 0.5, any() - 0.2, any() - 0.5).normalize();
    // Phones get half the leaves, a little larger
    if (coarse && i % 2) continue;
    const w = u.clone().cross(n).normalize().multiplyScalar(coarse ? 0.09 : 0.062);
    const tip = c.clone().addScaledVector(u, 0.25);
    const back = c.clone().addScaledVector(u, -0.09);
    for (const v of [back, c.clone().add(w), tip, back, tip, c.clone().sub(w)]) {
      leafPos.push(v.x, v.y, v.z);
      leafNor.push(n.x, n.y, n.z);
    }
  }
  const core = new THREE.IcosahedronGeometry(0.66, 1);
  leafPos.push(...core.attributes.position.array);
  leafNor.push(...core.attributes.position.array);
  const blob = new THREE.BufferGeometry();
  blob.setAttribute('position', new THREE.Float32BufferAttribute(leafPos, 3));
  blob.setAttribute('normal', new THREE.Float32BufferAttribute(leafNor, 3));
  const bushCount = 170;
  const bushes = new THREE.InstancedMesh(blob, m.bush, bushCount);
  const ob = new THREE.Object3D();
  for (let i = 0; i < bushCount; i++) {
    const far = i % 5 === 0;
    const side = i % 2 ? 1 : -1;
    if (far) ob.position.set((rnd() - 0.5) * 260, 0.4, -268 - rnd() * 30);
    else ob.position.set(side * (38 + rnd() * 42), 1.2, 55 - rnd() * 320);
    const s = far ? 3 + rnd() * 5 : 1 + rnd() * 3.4;
    ob.scale.set(s * (1 + rnd()), s * (0.7 + rnd() * 0.6), s);
    ob.rotation.set(0, rnd() * 6, 0);
    ob.updateMatrix();
    bushes.setMatrixAt(i, ob.matrix);
    bushes.setColorAt(i, new THREE.Color().setHSL(0.22 + rnd() * 0.08, 0.35, 0.55 + rnd() * 0.4));
  }
  bushes.name = 'bushes';
  bushes.frustumCulled = false;
  scene.add(bushes);

  // ---- The five places
  const flames: Flame[] = [];
  const glows: { pos: V3; size: number; colour: string }[] = [];
  const put = (group: THREE.Object3D, i: number) => { group.position.set(...PLACES[i]); scene.add(group); };
  const place = (i: number, local: Flame[]) => local.forEach((f) => flames.push({ pos: [f.pos[0] + PLACES[i][0], f.pos[1], f.pos[2] + PLACES[i][2]], size: f.size }));

  {
    const k = new Kit();
    const f: Flame[] = [];
    platform(k, m, 8, 6.4, 1);
    k.add(new THREE.CylinderGeometry(0.72, 0.78, 0.16, 8), m.granite, [0, FLOOR + 0.08, 0], [0, Math.PI / 8, 0]);
    brassLamp(k, m, f, [0, FLOOR + 0.16, 0], 1.32);
    brassLamp(k, m, f, [2.6, FLOOR, -1.5], 0.74);
    brassLamp(k, m, f, [-2.6, FLOOR, -1.5], 0.74);
    const spots: V3[] = [];
    for (let i = 0; i < 12; i++) if (Math.abs(i - 5.5) > 0) spots.push([-3.6 + i * 0.655, FLOOR, 2.95]);
    for (let i = 0; i < 5; i++) spots.push([-1.8 + i * 0.9, 0.27, 3.77]);
    clayLamps(k, m, f, spots);
    put(k.build(), 0);
    const flowers = flowerCarpet([0, FLOOR, 0], 1.95, 0.84);
    flowers.name = 'flowers';
    scene.add(flowers);
    place(0, f);
  }
  const tech = techStation(m);
  put(tech.group, 1);
  const loom = loomStation(m);
  put(loom.group, 2);
  put(dozoStation(m).group, 3);
  const bike = bikeStation(m);
  put(bike.group, 4);

  // Hanging lamps and lights
  const lamps = new Kit();
  const hang = (p: V3, top: number) => {
    lamps.rod([p[0], p[1] + 0.12, p[2]], [p[0], top, p[2]], 0.008, m.black, 6);
    lamps.add(new THREE.CylinderGeometry(0.05, 0.2, 0.12, 24, 1, true), m.brass, [p[0], p[1] + 0.09, p[2]]);
    lamps.add(new THREE.SphereGeometry(0.065, 16, 12), m.lampGlass, p);
    glows.push({ pos: p, size: 0.85, colour: '#ffb760' });
  };
  hang(at(1, -0.35, FLOOR + 2.15, 0.45), FLOOR + 3.4);
  hang(at(3, 0.5, FLOOR + 2.25, 0.2), FLOOR + 2.8);
  hang(at(2, -2.75, FLOOR + 2.2, 0.5), FLOOR + 2.8);
  lamps.rod(at(2, -3.4, FLOOR, 0.5), at(2, -3.4, FLOOR + 2.85, 0.5), 0.045, m.darkWood);
  lamps.rod(at(2, -3.45, FLOOR + 2.8, 0.5), at(2, -2.7, FLOOR + 2.8, 0.5), 0.03, m.darkWood);
  for (const x of [-3.6, 3.6]) {
    lamps.rod(at(4, x, FLOOR, -1.6), at(4, x, FLOOR + 2.9, -1.6), 0.05, m.darkWood);
    lamps.rod(at(4, x, FLOOR + 2.85, -1.6), at(4, x * 0.82, FLOOR + 2.85, -1.6), 0.03, m.darkWood);
    hang(at(4, x * 0.84, FLOOR + 2.5, -1.6), FLOOR + 2.85);
  }
  scene.add(lamps.build(false));
  {
    const c = Math.cos(-0.42);
    const s = Math.sin(-0.42);
    const x = 0.55 * 1.5;
    glows.push({ pos: at(4, x * c, FLOOR + 0.1 + 0.93 * 1.5, -x * s), size: 1.1, colour: '#ffe0ae' });
  }

  // Boats
  const boats: { o: THREE.Object3D; x: number; z: number; y: number; drift: number; seed: number }[] = [];
  const boat = (obj: THREE.Object3D, x: number, y: number, z: number, r: number, drift: number, seed: number) => {
    obj.position.set(x, y, z);
    obj.rotation.y = r;
    scene.add(obj);
    boats.push({ o: obj, x, z, y, drift, seed });
  };
  boat(canoe(m), -5.4, 0.02, -2.2, 1.25, 0.12, 1);
  boat(canoe(m), 5.5, 0.02, -44, 0.5, 0.9, 5);
  boat(canoe(m), 7, 0.02, -78, -0.7, 0.4, 3);
  boat(houseboat(m), -14, 0.02, -34, 0.35, 0.5, 2);
  boat(houseboat(m), 6, 0.02, -176, -0.35, 2.4, 8);
  boat(canoe(m), -9, 0.02, -160, 0.35, 1.4, 6);

  // Christmas star lanterns: live only, since they come and go with the season
  const overlays: THREE.Object3D[] = [tech.leds];
  const starGlows: { pos: V3; size: number }[] = [];
  const stars: THREE.Mesh[] = [];
  if (o.festive) {
    const strings = new Kit();
    const bamboo = m.wood.clone();
    bamboo.color.set('#5a3a20');
    const cord = m.black.clone();
    const star = (p: V3, size: number, top: number) => {
      const s = starLantern(size);
      s.position.set(...p);
      scene.add(s);
      stars.push(s);
      overlays.push(s);
      strings.rod([p[0], p[1] + size * 0.8, p[2]], [p[0], top, p[2]], 0.006, cord, 5);
      starGlows.push({ pos: p, size: size * 4.5 });
    };
    // A bamboo arch over the first platform
    for (const x of [-3.2, 3.2]) strings.rod(at(0, x, FLOOR, -2.5), at(0, x, FLOOR + 4, -2.5), 0.05, bamboo);
    strings.tube([at(0, -3.4, FLOOR + 3.8, -2.5), at(0, -1.6, FLOOR + 4.15, -2.5), at(0, 1.6, FLOOR + 4.15, -2.5), at(0, 3.4, FLOOR + 3.8, -2.5)], 0.045, bamboo);
    star(at(0, -1.9, FLOOR + 3.05, -2.5), 0.42, FLOOR + 4.1);
    star(at(0, 1.75, FLOOR + 3.25, -2.5), 0.34, FLOOR + 4.1);
    star(at(1, -2.05, FLOOR + 2.0, 1.75), 0.27, FLOOR + 2.65);
    star(at(2, -2.1, FLOOR + 2.1, -2.0), 0.26, FLOOR + 2.7);
    star(at(3, -2.0, FLOOR + 2.05, 0.95), 0.3, FLOOR + 2.7);
    star(at(3, 3.05, FLOOR + 2.1, 0.95), 0.25, FLOOR + 2.7);
    const hung = strings.build(false);
    scene.add(hung);
    overlays.push(hung);
  }

  let lens = fit(o.width / o.height);

  // ---- Flames and glows, always facing the camera
  const quad = new THREE.PlaneGeometry(1, 1);
  const sprites = (count: number, fill: (i: number) => { p: V3; s: number; c: THREE.Color }, fragment: string) => {
    const g = new THREE.InstancedBufferGeometry();
    g.index = quad.index;
    g.setAttribute('position', quad.attributes.position);
    const off = new Float32Array(count * 4);
    const col = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const f = fill(i);
      off.set([...f.p, f.s], i * 4);
      col.set([f.c.r, f.c.g, f.c.b], i * 3);
    }
    g.setAttribute('off', new THREE.InstancedBufferAttribute(off, 4));
    g.setAttribute('tint', new THREE.InstancedBufferAttribute(col, 3));
    g.instanceCount = count;
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, live: { value: 1 } },
      vertexShader: `attribute vec4 off; attribute vec3 tint; varying vec2 q; varying vec3 c; varying float seed;
        void main(){ q = position.xy; c = tint; seed = off.x * 13.1 + off.z * 7.7;
          vec4 v = viewMatrix * vec4(off.xyz, 1.); v.xy += position.xy * off.w; gl_Position = projectionMatrix * v; }`,
      fragmentShader: `varying vec2 q; varying vec3 c; varying float seed; uniform float t; uniform float live; void main(){ ${fragment} }`,
    });
    const mesh = new THREE.Mesh(g, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 5;
    scene.add(mesh);
    overlays.push(mesh);
    return mat;
  };
  const white = new THREE.Color('#fff');
  const flameMat = sprites(flames.length, (i) => ({ p: [flames[i].pos[0], flames[i].pos[1] + flames[i].size * 0.42, flames[i].pos[2]], s: flames[i].size * 1.5, c: white }), `
    vec2 p = q * 2.; float y = p.y * .5 + .5;
    float lick = sin(t * 7. + seed + y * 3.) * .6 + sin(t * 11.3 + seed * 2.1 + y * 5.) * .4;
    p.x += (lick * .085 * y * y + sin(t * 1.7 + seed) * .05 * y);
    float tall = .93 + .05 * sin(t * 5.3 + seed) + .03 * sin(t * 8.9 + seed * 1.7);
    float v = y / tall;
    float w = .36 * pow(max(v, 0.), .5) * pow(max(1. - v, 0.), .72) * 1.62;
    float d = abs(p.x);
    float body = smoothstep(w, w * .25, d) * smoothstep(.0, .06, y) * step(v, 1.);
    float core = smoothstep(w * .72, w * .05, d) * smoothstep(1., .35, v) * smoothstep(.05, .28, y);
    vec3 col = vec3(1., .46, .10) * pow(body, 1.5) * .9 + vec3(.42, .44, .36) * core;
    col = mix(col, vec3(.10, .20, .55) * body * .7, smoothstep(.24, .04, y) * .75);
    col *= 1. - .7 * smoothstep(.022, .0, d) * smoothstep(.2, .1, y);
    gl_FragColor = vec4(col, 1.);`);
  const halo = `
    float r = length(q) * 2.; float a = pow(max(1. - r, 0.), 2.6) * live * (.30 + .02 * sin(t * 7. + seed));
    gl_FragColor = vec4(c * a, 1.);`;
  const flameHalo = sprites(flames.length, (i) => ({ p: [flames[i].pos[0], flames[i].pos[1] + flames[i].size * 0.5, flames[i].pos[2]], s: flames[i].size * 5.5, c: new THREE.Color('#ff7a24') }), halo);
  const starHalo = starGlows.length ? sprites(starGlows.length, (i) => ({ p: starGlows[i].pos, s: starGlows[i].size, c: new THREE.Color('#ff4a1c') }), halo) : null;
  // The photographs already contain the glow of the lamps, so these only show on the move
  const lampHalo = sprites(glows.length, (i) => ({ p: glows[i].pos, s: glows[i].size, c: new THREE.Color(glows[i].colour) }), halo);

  // ---- Photographs, projected onto the models
  const pictures = new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const photo = new PhotoWorld(
    renderer,
    scene,
    (name) => pictures.loadAsync(`${base}photo/${lens.portrait ? 'tall' : 'wide'}-${name}`).then((bitmap) => {
      const t = new THREE.Texture(bitmap);
      t.flipY = false;
      t.needsUpdate = true;
      t.generateMipmaps = false;
      t.minFilter = THREE.LinearFilter;
      return t;
    }),
    (station) => photoView(station, lens.portrait),
    skyMap,
    SUN.clone().normalize(),
  );
  photo.exclude(sky, ...overlays);
  const extra = new Set<THREE.Object3D>(overlays);
  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || extra.has(obj) || extra.has(obj.parent!) || obj === sky || obj === water) return;
    const mat = mesh.material as THREE.Material;
    photo.attach(mat, mat.name === 'cloth' ? 'cloth' : mat === m.leaf || mat === m.bush || mat.name === 'blade' ? 'leaf' : 'none');
  });
  photo.attachShader(sky.material, '(modelMatrix * vec4(position, 1.)).xyz', 'vec2(0.)', 1.);
  photo.attachShader(water.material as THREE.ShaderMaterial, 'worldPosition.xyz', 'surfaceNormal.xz * vec2(.007, .016) * clamp(9. / length(eye - worldPosition.xyz), .1, 1.1)', 2.);
  // Phones reflect outlines and sky only, all drawn with one simple shader
  const outline = coarse
    ? new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: { map: { value: skyMap } },
        vertexShader: `varying vec3 ray; void main(){ vec4 p = vec4(position, 1.);
          #ifdef USE_INSTANCING
            p = instanceMatrix * p;
          #endif
          p = modelMatrix * p; ray = p.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * p; }`,
        fragmentShader: `varying vec3 ray; uniform sampler2D map; void main(){
          float far = length(ray); vec3 v = ray / far; float side = atan(v.x, -v.z) / 6.2831853 + .5;
          vec3 c = far > 3000. ? texture2D(map, vec2(side, clamp(asin(clamp(v.y, -1., 1.)) / 1.5707963, .004, .998))).rgb
            : mix(vec3(.16, .11, .08), texture2D(map, vec2(side, .03)).rgb * .9, 1. - exp(-max(0., far - 10.) * .012));
          gl_FragColor = vec4(pow(c, vec3(2.6)) * vec3(1.05, .98, .9), 1.); }`,
      })
    : null;
  // Too fine to notice in rippled water
  const small: THREE.Object3D[] = [];
  scene.traverse((x) => {
    const mat = (x as THREE.Mesh).material as THREE.Material | undefined;
    if (mat && (mat.name === 'blade' || mat === m.nut || x.name === 'flowers')) small.push(x);
  });
  const reflect = water.onBeforeRender;
  water.onBeforeRender = (...args) => {
    // A photograph has its own reflections: nothing to draw
    if (photo.measuring || photo.covered) return;
    const wa = photo.a.weight.value;
    const wb = photo.b.weight.value;
    photo.a.weight.value = photo.b.weight.value = 0;
    sky.material.uniforms.linear.value = 1;
    small.forEach((x) => { x.visible = false; });
    const shown = outline ? overlays.map((x) => x.visible) : [];
    if (outline) {
      overlays.forEach((x) => { x.visible = false; });
      scene.overrideMaterial = outline;
    }
    reflect.apply(water, args);
    if (outline) {
      scene.overrideMaterial = null;
      overlays.forEach((x, i) => { x.visible = shown[i]; });
    }
    small.forEach((x) => { x.visible = true; });
    sky.material.uniforms.linear.value = 0;
    photo.a.weight.value = wa;
    photo.b.weight.value = wb;
  };

  // ---- Camera
  let target = 0;
  let current = 0;
  const pointer = new THREE.Vector2();
  const eased = new THREE.Vector2();
  const look = new THREE.Vector3();
  const mix = (a: V3, b: V3, t: number, out: THREE.Vector3) => out.set(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
  let width = o.width;
  let height = o.height;

  function frameCamera(time: number) {
    const i = Math.min(SHOTS.length - 2, Math.max(0, Math.floor(current)));
    const raw = Math.min(1, Math.max(0, current - i));
    const t = raw * raw * (3 - 2 * raw);
    const a = SHOTS[i];
    const b = SHOTS[i + 1];
    // Swing out over the water rather than across the platforms
    const via = VIA[i];
    camera.position.set(...([0, 1, 2].map((n) => (1 - t) * (1 - t) * a.pos[n] + 2 * t * (1 - t) * via[n] + t * t * b.pos[n]) as V3));
    mix(a.look, b.look, t, look);
    const { portrait } = lens;
    // Step back on narrow screens so the subject still fits
    if (portrait) camera.position.addScaledVector(camera.position.clone().sub(look).setY(0).normalize(), STEP_BACK);
    const travel = Math.sin(raw * Math.PI);
    // A slow drift keeps the depth alive even when nothing is touched
    const calm = o.still ? 0 : 1;
    camera.position.y += travel * 0.25 + (Math.sin(time * 0.55) * 0.018 - eased.y * 0.07) * calm;
    camera.position.x += (Math.sin(time * 0.21) * 0.055 + eased.x * 0.13) * calm;
    camera.lookAt(look);
    const side = a.side + (b.side - a.side) * t;
    if (portrait) camera.setViewOffset(width, height, 0, height * DROP * Math.min(1, 5 - current), width, height);
    else camera.setViewOffset(width, height, -side * width * ASIDE, 0, width, height);
    photo.blend(current, camera.position);
    lampHalo.uniforms.live.value = 1 - Math.max(photo.a.weight.value, photo.b.weight.value);

    // The travelling lights belong to the nearest place and fade between places
    const near = SHOTS[Math.round(current)] || SHOTS[0];
    const fade = Math.pow(Math.max(0, Math.cos((current - Math.round(current)) * Math.PI)), 0.8);
    const n = Math.min(4, Math.round(current));
    key.position.set(...near.light);
    key.target.position.set(PLACES[n][0], 1.2, PLACES[n][2]);
    key.intensity = near.keyPower * fade;
    lamp.position.set(...near.lamp);
    lamp.intensity = near.lampPower * fade * (1 + Math.sin(time * 9) * 0.03 + Math.sin(time * 14.3) * 0.025);
  }

  function animate(time: number) {
    (water.material as THREE.ShaderMaterial).uniforms.time.value = time * 0.42;
    for (const x of [flameMat, flameHalo, lampHalo, starHalo]) if (x) x.uniforms.t.value = time;
    for (const b of boats) {
      b.o.position.x = b.x + Math.sin(b.seed) * b.drift;
      b.o.position.y = b.y + Math.sin(b.seed) * 0.025 + (Math.sin(time * 0.8 + b.seed) - Math.sin(b.seed)) * 0.006;
      b.o.rotation.z = Math.sin(b.seed) * 0.012;
    }
    for (let i = 0; i < stars.length; i++) stars[i].rotation.y = Math.sin(time * 0.3 + i) * 0.5;
    photo.uniforms.photoTime.value = time;
    photo.uniforms.photoFlicker.value = Math.sin(time * 9.1) * 0.035 + Math.sin(time * 13.7 + 1.3) * 0.03 + Math.sin(time * 3.1) * 0.025;
    if (current > 0.4 && current < 1.6) tech.blink(time);
    if (current > 1.3 && current < 2.7) loom.wave(time);
  }

  function resize() {
    camera.aspect = width / height;
    const next = fit(camera.aspect);
    if (next.portrait !== lens.portrait) {
      photo.clear();
      failed.clear();
      lens = next;
      fetchPhotos();
    }
    lens = next;
    camera.fov = THREE.MathUtils.radToDeg(Math.atan(lens.tan)) * 2;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.updateProjectionMatrix();
    if (o.still) draw(0, 0);
  }

  /** Fetches the photographs around the current stop, nearest first. */
  let everything = false;
  let fetching = false;
  function fetchPhotos() {
    if (fetching) return;
    const order = [0, 1, 2, 3, 4, 5].sort((p, q) => Math.abs(p - target) - Math.abs(q - target));
    const next = order.find((n) => !photo.has(n) && !failed.has(n) && (everything || Math.abs(n - target) < 1));
    if (next === undefined) return;
    fetching = true;
    photo.request(next)
      .catch(() => { failed.add(next); })
      .finally(() => {
        fetching = false;
        if (o.still) draw(0, 0);
        fetchPhotos();
      });
  }
  const failed = new Set<number>();

  function draw(time: number, dt: number) {
    current += (target - current) * (dt ? 1 - Math.exp(-dt * 5) : 1);
    eased.lerp(pointer, dt ? 1 - Math.exp(-dt * 3) : 0);
    animate(time);
    frameCamera(time);
    sky.position.copy(camera.position);
    renderer.shadowMap.autoUpdate = !photo.covered;
    renderer.render(scene, camera);
  }

  let active = false;
  let raf = 0;
  let last = 0;
  let clock = 0;
  let slow = 0;
  let crawl = 0;
  let frames = 0;
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    // Standing at a stop only the flames and leaves move, so half the frames are enough
    const resting = photo.covered && Math.abs(target - current) < 0.002;
    if (resting && now - last < 30) return;
    // Hopeless devices go back to the moving pictures quickly
    crawl = now - last > 250 ? crawl + 1 : 0;
    if (crawl > 12) {
      active = false;
      sync();
      o.onSlow?.();
      return;
    }
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    clock += dt;
    draw(clock, dt);
    // Lower the resolution on devices that can't keep up
    if (!resting && ++frames > 40) {
      slow = slow * 0.95 + (dt > 0.024 ? 0.05 : 0);
      if (slow > 0.55 && ratio > 0.7) {
        ratio = Math.max(0.7, ratio * 0.82);
        slow = 0;
        frames = 0;
        resize();
      } else if (slow > 0.8 && ratio <= 0.7 && frames > 160 && dt > 0.05) {
        o.onSlow?.();
      }
    }
  }
  const sync = () => {
    const run = active && !o.still;
    if (run && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
    if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
  };

  await Promise.all([
    env,
    new Promise<void>((done, fail) => {
      manager.onLoad = () => done();
      manager.onError = (url) => fail(new Error(`Could not load ${url}`));
    }),
  ]);
  target = current = o.start;
  resize();
  if (import.meta.env.DEV) Object.assign(window, { worldInfo: renderer.info, worldScene: scene, worldShots: SHOTS, worldPlaces: PLACES, worldFlames: flames, worldSun: SUN });
  // Let the graphics driver prepare every shader in the background before the first frame
  await renderer.compileAsync(scene, camera);
  await photo.request(Math.round(o.start)).catch(() => { failed.add(Math.round(o.start)); });
  draw(0, 0);

  return {
    setStation(value, jump = false) {
      target = Math.min(5, Math.max(0, value));
      if (jump) current = target;
      fetchPhotos();
      if (o.still) draw(0, 0);
    },
    preload() { everything = true; fetchPhotos(); },
    setActive(value) { active = value; sync(); },
    setPointer(x, y) { pointer.set(x, y); },
    resize(w, h, dpr) {
      width = w;
      height = h;
      ratio = Math.min(ratio, dpr);
      resize();
    },
    dispose() {
      active = false;
      sync();
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
        (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose());
      });
      photo.dispose();
      renderer.dispose();
    },
  };
}
