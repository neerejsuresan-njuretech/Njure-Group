import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { Water } from 'three/examples/jsm/objects/Water.js';
import { Kit, seeded } from './kit';
import { createMaterials } from './materials';
import {
  FLOOR, bikeStation, brassLamp, canoe, clayLamps, dozoStation, flowerCarpet, houseboat, loomStation, palms, platform,
  starLantern, techStation, type Flame,
} from './props';

type V3 = [number, number, number];

export interface WorldOptions {
  canvas: HTMLCanvasElement;
  festive: boolean;
  still: boolean;
  onReady: () => void;
}

export interface World {
  /** 0 = lamp, 1–4 = the four businesses, 5 = open water */
  setStation: (value: number, jump?: boolean) => void;
  setActive: (active: boolean) => void;
  setPointer: (x: number, y: number) => void;
  resize: () => void;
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

const SUN = new THREE.Vector3(-0.1, 0.062, -1).normalize();

export async function createWorld(o: WorldOptions): Promise<World> {
  const coarse = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;
  const renderer = new THREE.WebGLRenderer({ canvas: o.canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  let ratio = Math.min(window.devicePixelRatio || 1, coarse ? 1.6 : 1.75);
  renderer.setPixelRatio(ratio);

  const base = `${import.meta.env.BASE_URL}world/`;
  const manager = new THREE.LoadingManager();
  const textures = new THREE.TextureLoader(manager);
  const load = (name: string, colour = false) => {
    const t = textures.load(base + name);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = coarse ? 4 : 8;
    if (colour) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  const scene = new THREE.Scene();
  const haze = new THREE.Color(0.17, 0.098, 0.088);
  scene.fog = new THREE.FogExp2(haze, 0.0088);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 900);
  const m = createMaterials(load);

  // ---- Sky: photographed cloud detail lit by a sunset gradient
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(600, 48, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { clouds: { value: load('clouds.jpg') }, sun: { value: SUN }, haze: { value: haze } },
      vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `
        varying vec3 d; uniform sampler2D clouds; uniform vec3 sun; uniform vec3 haze;
        void main(){
          vec3 v = normalize(d);
          float h = max(v.y, 0.);
          float toSun = max(dot(v, sun), 0.);
          float az = pow(max(dot(normalize(vec2(v.x, v.z)), normalize(sun.xz)) * .5 + .5, 0.), 3.);
          vec3 low = mix(vec3(.15,.075,.085), vec3(1.05,.34,.075), az);
          vec3 mid = mix(vec3(.045,.066,.105), vec3(.23,.105,.115), az);
          vec3 high = vec3(.006,.024,.042);
          vec3 c = mix(low, mid, smoothstep(0., .17, h));
          c = mix(c, high, smoothstep(.1, .72, h));
          vec2 uv = vec2(atan(v.x, -v.z) / 6.2831853 + .5, clamp(h * 1.25, .004, .99));
          float n = texture2D(clouds, uv).r;
          float cover = smoothstep(.42, .82, n) * smoothstep(.015, .1, h) * (1. - smoothstep(.5, .95, h));
          vec3 lit = mix(vec3(.12,.08,.105), vec3(1.25,.40,.13), pow(toSun, 5.) * .85 + az * .12);
          c = mix(c, lit, cover * .72);
          c += vec3(1.5,.62,.2) * pow(toSun, 90.) * .55 + vec3(1.2,.5,.18) * pow(toSun, 9.) * .22;
          c += vec3(9.,5.2,2.3) * smoothstep(.99972, .99986, toSun);
          c = mix(haze * mix(.95, 3.1, az), c, smoothstep(-.005, .05, v.y));
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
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
    // Turn the photograph so its sun matches ours
    scene.environmentRotation.set(0, 1.95, 0);
    scene.environmentIntensity = 0.62;
    hdr.dispose();
    pmrem.dispose();
  });
  scene.add(new THREE.HemisphereLight('#7f8fae', '#2a1a10', 0.32));
  const sunLight = new THREE.DirectionalLight('#ff8a3c', 2.9);
  sunLight.position.copy(SUN).multiplyScalar(100);
  scene.add(sunLight);
  const key = new THREE.SpotLight('#ffd2a0', 100, 24, 0.62, 0.75, 1.7);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(coarse ? 512 : 1536);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 24;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.02;
  scene.add(key, key.target);
  const lamp = new THREE.PointLight('#ff9d3f', 16, 13, 1.8);
  scene.add(lamp);

  // ---- Water
  const water = new Water(new THREE.PlaneGeometry(1000, 1000), {
    textureWidth: coarse ? 384 : 900,
    textureHeight: coarse ? 384 : 900,
    waterNormals: load('water.jpg'),
    sunDirection: SUN.clone(),
    sunColor: 0xff9a50,
    waterColor: 0x0a2f2a,
    distortionScale: 1.1,
    fog: true,
  });
  water.rotation.x = -Math.PI / 2;
  (water.material as THREE.ShaderMaterial).uniforms.size.value = 3.4;
  scene.add(water);

  // ---- Banks, trees and undergrowth
  const rnd = seeded(41);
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
  const perSide = coarse ? 34 : 52;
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
  scene.add(palms(m, near, 5, 30), palms(m, groves[0], 5, 14), palms(m, groves[1], 19, 14));

  // Small grassy islets under the free-standing palms
  const islet = new Kit();
  for (const [x, z, s] of [[6.2, -6.6, 2.6], [11.2, -35.6, 1.7], [-13.5, -66.6, 1.8], [24.4, -99.6, 1.9], [10.4, -100, 1.6], [1.6, -133, 1.6], [-8.4, -10, 1.7], [-11.6, -132, 1.8]]) {
    islet.add(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), m.grass, [x, -0.12, z], [0, x, 0], [s, 0.42, s * 0.8]);
  }
  scene.add(islet.build(false));

  // Each bush is a ball of separate leaves
  const leafPos: number[] = [];
  const leafNor: number[] = [];
  for (let i = 0; i < (coarse ? 260 : 440); i++) {
    const y = 1 - rnd() * 1.35;
    const a = i * 2.39996;
    const ring = Math.sqrt(Math.max(0, 1 - y * y));
    const n = new THREE.Vector3(Math.cos(a) * ring, y, Math.sin(a) * ring);
    const c = n.clone().multiplyScalar(0.62 + rnd() * 0.4 + 0.12 * Math.sin(a * 3));
    const u = new THREE.Vector3(rnd() - 0.5, rnd() - 0.2, rnd() - 0.5).normalize();
    const w = u.clone().cross(n).normalize().multiplyScalar(0.062);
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
  const bushCount = coarse ? 170 : 300;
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
    platform(k, m, 8, 6.4);
    k.add(new THREE.CylinderGeometry(0.72, 0.78, 0.16, 8), m.granite, [0, FLOOR + 0.08, 0], [0, Math.PI / 8, 0]);
    brassLamp(k, m, f, [0, FLOOR + 0.16, 0], 1.32);
    brassLamp(k, m, f, [2.6, FLOOR, -1.5], 0.74);
    brassLamp(k, m, f, [-2.6, FLOOR, -1.5], 0.74);
    const spots: V3[] = [];
    for (let i = 0; i < 12; i++) if (Math.abs(i - 5.5) > 0) spots.push([-3.6 + i * 0.655, FLOOR, 2.95]);
    for (let i = 0; i < 5; i++) spots.push([-1.8 + i * 0.9, 0.27, 3.77]);
    clayLamps(k, m, f, spots);
    put(k.build(), 0);
    scene.add(flowerCarpet([0, FLOOR, 0], 1.95, 0.84));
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

  // Christmas star lanterns
  const stars: THREE.Mesh[] = [];
  if (o.festive) {
    const strings = new Kit();
    const star = (p: V3, size: number, top: number) => {
      const s = starLantern(size);
      s.position.set(...p);
      scene.add(s);
      stars.push(s);
      strings.rod([p[0], p[1] + size * 0.8, p[2]], [p[0], top, p[2]], 0.006, m.black, 5);
      glows.push({ pos: p, size: size * 5, colour: '#ff6a35' });
    };
    // A bamboo arch over the first platform
    for (const x of [-3.2, 3.2]) strings.rod(at(0, x, FLOOR, -2.5), at(0, x, FLOOR + 4, -2.5), 0.05, m.wood);
    strings.tube([at(0, -3.4, FLOOR + 3.8, -2.5), at(0, -1.6, FLOOR + 4.15, -2.5), at(0, 1.6, FLOOR + 4.15, -2.5), at(0, 3.4, FLOOR + 3.8, -2.5)], 0.045, m.wood);
    star(at(0, -1.9, FLOOR + 3.05, -2.5), 0.42, FLOOR + 4.1);
    star(at(0, 1.75, FLOOR + 3.25, -2.5), 0.34, FLOOR + 4.1);
    star(at(1, -2.05, FLOOR + 2.0, 1.75), 0.27, FLOOR + 2.65);
    star(at(2, -2.1, FLOOR + 2.1, -2.0), 0.26, FLOOR + 2.7);
    star(at(3, -2.0, FLOOR + 2.05, 0.95), 0.3, FLOOR + 2.7);
    star(at(3, 3.05, FLOOR + 2.1, 0.95), 0.25, FLOOR + 2.7);
    scene.add(strings.build(false));
  }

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
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } },
      vertexShader: `attribute vec4 off; attribute vec3 tint; varying vec2 q; varying vec3 c; varying float seed;
        void main(){ q = position.xy; c = tint; seed = off.x * 13.1 + off.z * 7.7;
          vec4 v = viewMatrix * vec4(off.xyz, 1.); v.xy += position.xy * off.w; gl_Position = projectionMatrix * v; }`,
      fragmentShader: `varying vec2 q; varying vec3 c; varying float seed; uniform float t; void main(){ ${fragment}
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    });
    const mesh = new THREE.Mesh(g, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 5;
    scene.add(mesh);
    return mat;
  };
  const white = new THREE.Color('#fff');
  const flameMat = sprites(flames.length, (i) => ({ p: [flames[i].pos[0], flames[i].pos[1] + flames[i].size * 0.42, flames[i].pos[2]], s: flames[i].size * 1.5, c: white }), `
    vec2 p = q * 2.; float y = p.y * .5 + .5;
    p.x += sin(t * 7. + seed + y * 3.) * .09 * y * y + sin(t * 2.3 + seed) * .07 * y;
    float w = .34 * pow(max(y, 0.), .55) * pow(max(1. - y, 0.), .62) * 1.7;
    float body = smoothstep(w, w * .35, abs(p.x)) * step(.02, y);
    float core = smoothstep(w * .6, 0., abs(p.x)) * smoothstep(.95, .1, y);
    vec3 col = mix(vec3(1.,.22,.02), vec3(1.,.62,.16), core) * body * 3.4 + vec3(1.,.86,.5) * core * 3.;
    col = mix(col, vec3(.1,.25,1.) * body, smoothstep(.2, .02, y) * .5);
    gl_FragColor = vec4(col, 1.);`);
  const all = [...flames.map((f) => ({ pos: [f.pos[0], f.pos[1] + f.size * 0.5, f.pos[2]] as V3, size: f.size * 5.5, colour: '#ff8a2e' })), ...glows];
  const glowMat = sprites(all.length, (i) => ({ p: all[i].pos, s: all[i].size, c: new THREE.Color(all[i].colour) }), `
    float r = length(q) * 2.; float a = pow(max(1. - r, 0.), 3.) * (.2 + .025 * sin(t * 5. + seed));
    gl_FragColor = vec4(c * a, 1.);`);

  // ---- Fireflies drifting above the water
  const flyMat = sprites(coarse ? 40 : 80, () => ({ p: [(rnd() > 0.5 ? 1 : -1) * (24 + rnd() * 14), 0.6 + rnd() * 3.5, 6 - rnd() * 150], s: 0.05 + rnd() * 0.05, c: new THREE.Color('#ffcf6a') }), `
    float r = length(q) * 2.; float a = pow(max(1. - r, 0.), 2.) * smoothstep(.1, 1., sin(t * .9 + seed * 3.)) * 1.8;
    gl_FragColor = vec4(c * a, 1.);`);

  // ---- Camera
  let target = 0;
  let current = 0;
  const pointer = new THREE.Vector2();
  const eased = new THREE.Vector2();
  const look = new THREE.Vector3();
  const mix = (a: V3, b: V3, t: number, out: THREE.Vector3) => out.set(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
  let width = 1;
  let height = 1;

  function frameCamera(time: number) {
    const i = Math.min(SHOTS.length - 2, Math.max(0, Math.floor(current)));
    const raw = Math.min(1, Math.max(0, current - i));
    const t = raw * raw * (3 - 2 * raw);
    const a = SHOTS[i];
    const b = SHOTS[i + 1];
    mix(a.pos, b.pos, t, camera.position);
    mix(a.look, b.look, t, look);
    const portrait = width / height < 0.85;
    // Step back on narrow screens so the subject still fits
    if (portrait) camera.position.addScaledVector(camera.position.clone().sub(look).setY(0).normalize(), 1.6);
    const travel = Math.sin(raw * Math.PI);
    camera.position.y += travel * 0.5 + Math.sin(time * 0.55) * 0.025;
    camera.position.x += eased.x * 0.35;
    camera.position.y -= eased.y * 0.16;
    camera.lookAt(look);
    camera.rotateZ(Math.sin(time * 0.4) * 0.0022);
    const side = a.side + (b.side - a.side) * t;
    if (portrait) camera.setViewOffset(width, height, 0, height * 0.21 * Math.min(1, 5 - current), width, height);
    else camera.setViewOffset(width, height, -side * width * 0.205, 0, width, height);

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
    flameMat.uniforms.t.value = glowMat.uniforms.t.value = flyMat.uniforms.t.value = time;
    for (const b of boats) {
      b.o.position.x = b.x + Math.sin(time * 0.06 + b.seed) * b.drift;
      b.o.position.y = b.y + Math.sin(time * 0.8 + b.seed) * 0.025;
      b.o.rotation.z = Math.sin(time * 0.7 + b.seed) * 0.012;
    }
    for (let i = 0; i < stars.length; i++) stars[i].rotation.y = Math.sin(time * 0.3 + i) * 0.8;
    if (current > 0.4 && current < 1.6) tech.blink(time);
    if (current > 1.3 && current < 2.7) loom.wave(time);
  }

  function resize() {
    width = o.canvas.clientWidth || window.innerWidth;
    height = o.canvas.clientHeight || window.innerHeight;
    camera.aspect = width / height;
    camera.fov = width / height < 0.85 ? 50 : width / height < 1.3 ? 44 : 38;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.updateProjectionMatrix();
    if (o.still) draw(0, 0);
  }

  function draw(time: number, dt: number) {
    current += (target - current) * (dt ? 1 - Math.exp(-dt * 5) : 1);
    eased.lerp(pointer, dt ? 1 - Math.exp(-dt * 3) : 0);
    animate(time);
    frameCamera(time);
    renderer.render(scene, camera);
  }

  let active = false;
  let raf = 0;
  let last = 0;
  let clock = 0;
  let slow = 0;
  let frames = 0;
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    clock += dt;
    draw(clock, dt);
    // Lower the resolution on devices that can't keep up
    if (++frames > 40) {
      slow = slow * 0.95 + (dt > 0.024 ? 0.05 : 0);
      if (slow > 0.55 && ratio > 0.7) {
        ratio = Math.max(0.7, ratio * 0.82);
        slow = 0;
        frames = 0;
        resize();
      }
    }
  }
  const sync = () => {
    const run = active && !document.hidden && !o.still;
    if (run && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
    if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  document.addEventListener('visibilitychange', sync);

  await Promise.all([
    env,
    new Promise<void>((done, fail) => {
      manager.onLoad = () => done();
      manager.onError = (url) => fail(new Error(`Could not load ${url}`));
    }),
  ]);
  resize();
  if (import.meta.env.DEV) Object.assign(window, { worldInfo: renderer.info });
  await renderer.compileAsync(scene, camera);
  draw(0, 0);
  o.onReady();

  return {
    setStation(value, jump = false) {
      target = Math.min(5, Math.max(0, value));
      if (jump) current = target;
      if (o.still) draw(0, 0);
    },
    setActive(value) { active = value; sync(); },
    setPointer(x, y) { pointer.set(x, y); },
    resize,
    dispose() {
      active = false;
      sync();
      document.removeEventListener('visibilitychange', sync);
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
        (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose());
      });
      renderer.dispose();
    },
  };
}
