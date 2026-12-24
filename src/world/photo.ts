import * as THREE from 'three';

/**
 * Photo projection.
 *
 * Every stop on the journey has a path-traced photograph of the same models,
 * taken from the same camera (see tools/film). Here that photograph is
 * projected back onto the live 3D models. Standing at a stop, the visitor sees
 * exactly the photograph; as the camera moves, the picture is carried by real
 * geometry, so it has true depth. Areas the photograph couldn't see borrow the
 * nearest background, then fall back to live shading.
 */
export interface View {
  pos: [number, number, number];
  look: [number, number, number];
  /** Horizontal and vertical centre and size of the picture, as tangents */
  cx: number;
  cy: number;
  sx: number;
  sy: number;
}

interface Slot {
  map: THREE.IUniform<THREE.Texture | null>;
  lamp: THREE.IUniform<THREE.Texture | null>;
  depth: THREE.IUniform<THREE.Texture | null>;
  matrix: THREE.IUniform<THREE.Matrix4>;
  weight: THREE.IUniform<number>;
  move: THREE.IUniform<number>;
}

interface Photo {
  map: THREE.Texture;
  lamp: THREE.Texture;
  depth: THREE.WebGLRenderTarget;
  matrix: THREE.Matrix4;
  from: THREE.Vector3;
}

const slot = (): Slot => ({
  map: { value: null },
  lamp: { value: null },
  depth: { value: null },
  matrix: { value: new THREE.Matrix4() },
  weight: { value: 0 },
  move: { value: 0 },
});

const PARS_FRAGMENT = /* glsl */ `
varying vec3 vPhotoPos;
uniform sampler2D photoMapA; uniform sampler2D photoLampA; uniform sampler2D photoDepthA; uniform mat4 photoMatA; uniform float photoA; uniform float photoMoveA;
uniform sampler2D photoMapB; uniform sampler2D photoLampB; uniform sampler2D photoDepthB; uniform mat4 photoMatB; uniform float photoB; uniform float photoMoveB;
uniform float photoTime; uniform float photoFlicker;

vec4 photoTake(sampler2D map, sampler2D lamp, sampler2D depth, mat4 m, float move, vec2 shift) {
  vec4 c = m * vec4(vPhotoPos, 1.);
  if (c.w <= 0.) return vec4(0.);
  vec2 uv = c.xy / c.w * .5 + .5;
  vec2 e = min(uv, 1. - uv);
  float inside = smoothstep(0., .012 + min(move * .06, .12), min(e.x, e.y));
  if (inside <= 0.) return vec4(0.);
  float mine = min(c.w, 6000.);
  float seen = texture2D(depth, uv).r;
  // How far the thing in front has slid aside since the photograph was taken
  float slide = seen < mine * .965 - .03 ? move * (1. / max(seen, .1) - 1. / mine) : 0.;
  if (slide > .07) return vec4(0.);
  if (slide > .0012) {
    // Hidden from the photograph: look just past the object in front
    vec2 best = uv; float found = 0.;
    for (int i = 1; i <= 7; i++) {
      float r = max(float(i) * float(i) * .0009, min(slide, .06) * float(i) * .3);
      vec2 a = uv + vec2(r, 0.); vec2 b = uv - vec2(r, 0.); vec2 u = uv + vec2(0., r * 1.4);
      if (texture2D(depth, a).r >= mine * .965 - .03) { best = a + vec2(.0025, 0.); found = 1.; break; }
      if (texture2D(depth, b).r >= mine * .965 - .03) { best = b - vec2(.0025, 0.); found = 1.; break; }
      if (texture2D(depth, u).r >= mine * .965 - .03) { best = u + vec2(0., .003); found = 1.; break; }
    }
    if (found < .5) return vec4(0.);
    uv = best;
  } else if (shift != vec2(0.)) {
    vec2 s = uv + shift;
    if (texture2D(depth, s).r > mine * .9) uv = s;
  }
  vec3 col = texture2D(map, uv).rgb;
  float glow = texture2D(lamp, uv).r;
  col *= 1. + glow * glow * photoFlicker;
  return vec4(col, inside);
}

// reach is how far, in metres, the picture stays true: long for solid things,
// short for leaves, and shorter still for water and sky, which change with the viewer
vec4 photoAll(vec2 shift, float reach) {
  float nearA = photoA * (1. - smoothstep(reach * .15, reach, photoMoveA));
  float nearB = photoB * (1. - smoothstep(reach * .15, reach, photoMoveB));
  vec4 a = nearA > 0. ? photoTake(photoMapA, photoLampA, photoDepthA, photoMatA, photoMoveA, shift) : vec4(0.);
  vec4 b = nearB > 0. ? photoTake(photoMapB, photoLampB, photoDepthB, photoMatB, photoMoveB, shift) : vec4(0.);
  float wa = a.a * nearA; float wb = b.a * nearB;
  float w = 1. - (1. - wa) * (1. - wb);
  return vec4(mix(a.rgb, b.rgb, wb / max(1e-4, wb + wa * (1. - wb))), w);
}
`;

// Evening haze, coloured by the sky behind it, as in the photographs
const HAZE = /* glsl */ `
uniform sampler2D hazeSky; uniform vec3 hazeSun;
vec3 hazed(vec3 colour, vec3 ray, float glow) {
  float far = length(ray);
  // The air glows far more strongly towards the sun
  float glare = pow(max(0., dot(ray / far, hazeSun)), 6.);
  float f = (1. - exp(-max(0., far - 10.) * .0068 * (1. + glow * glare))) * .95;
  vec3 air = texture2D(hazeSky, vec2(atan(ray.x, -ray.z) / 6.2831853 + .5, .03)).rgb;
  float grey = dot(colour, vec3(.3, .59, .11));
  return mix(mix(vec3(grey), colour, 1.18), air * vec3(.96, .94, .9), f);
}
`;

export class PhotoWorld {
  readonly a = slot();
  readonly b = slot();
  readonly uniforms: Record<string, THREE.IUniform>;
  private photos = new Map<number, Photo>();
  private pending = new Map<number, Promise<void>>();
  private hidden: THREE.Object3D[] = [];
  private depthMaterial: THREE.ShaderMaterial;
  private camera = new THREE.PerspectiveCamera();

  constructor(
    private renderer: THREE.WebGLRenderer,
    private scene: THREE.Scene,
    private load: (name: string) => Promise<THREE.Texture>,
    private view: (station: number) => View,
    sky: THREE.Texture,
    sun: THREE.Vector3,
  ) {
    const { a, b } = this;
    this.uniforms = {
      photoMapA: a.map, photoLampA: a.lamp, photoDepthA: a.depth, photoMatA: a.matrix, photoA: a.weight, photoMoveA: a.move,
      photoMapB: b.map, photoLampB: b.lamp, photoDepthB: b.depth, photoMatB: b.matrix, photoB: b.weight, photoMoveB: b.move,
      photoTime: { value: 0 }, photoFlicker: { value: 0 }, hazeSky: { value: sky }, hazeSun: { value: sun },
    };
    this.depthMaterial = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      vertexShader: `varying float z; void main(){ vec4 p = vec4(position, 1.);
        #ifdef USE_INSTANCING
          p = instanceMatrix * p;
        #endif
        p = modelViewMatrix * p; z = -p.z; gl_Position = projectionMatrix * p; }`,
      fragmentShader: 'varying float z; void main(){ gl_FragColor = vec4(z, 0., 0., 1.); }',
    });
  }

  /** Things that never appear in the photographs, such as flames and festive lanterns. */
  exclude(...objects: THREE.Object3D[]) {
    this.hidden.push(...objects);
  }

  /** Teaches a standard material to show the photograph. */
  attach(material: THREE.Material, motion: 'none' | 'cloth' | 'leaf' = 'none') {
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vPhotoPos;${motion === 'cloth' ? '\n#ifdef PHOTO_REST\nattribute vec3 rest;\n#endif' : ''}`)
        .replace(
          '#include <project_vertex>',
          `#include <project_vertex>
          vec4 photoP = vec4(${motion === 'cloth' ? '\n#ifdef PHOTO_REST\nrest\n#else\ntransformed\n#endif\n' : 'transformed'}, 1.);
          #ifdef USE_INSTANCING
            photoP = instanceMatrix * photoP;
          #endif
          vPhotoPos = (modelMatrix * photoP).xyz;`,
        );
      const sway = motion === 'leaf'
        ? 'vec2(sin(photoTime * 1.1 + vPhotoPos.x * .7 + vPhotoPos.y * .5) + .5 * sin(photoTime * 2.3 + vPhotoPos.x * 2.1), .35 * sin(photoTime * .9 + vPhotoPos.y)) * .0009'
        : 'vec2(0.)';
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${PARS_FRAGMENT}${HAZE}`)
        .replace('void main() {', `void main() {
          vec4 photo = photoAll(${sway}, ${motion === 'leaf' ? '9.' : '12.'});
          // Fully covered by the photograph: skip the live lighting altogether
          if (photo.a > .995) { gl_FragColor = vec4(photo.rgb, 1.); return; }`)
        .replace('#include <fog_fragment>', 'gl_FragColor.rgb = hazed(gl_FragColor.rgb, vPhotoPos - cameraPosition, 2.4);')
        .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, photo.rgb, photo.a);');
    };
    material.customProgramCacheKey = () => `photo-${motion}`;
  }

  /** The same, for hand-written shaders. `body` may define vec2 photoShift. */
  attachShader(material: THREE.ShaderMaterial, worldPosition: string, shift = 'vec2(0.)', reach = 3) {
    Object.assign(material.uniforms, this.uniforms);
    material.vertexShader = material.vertexShader
      .replace('void main()', 'varying vec3 vPhotoPos;\nvoid main()')
      .replace(/\}\s*$/, `  vPhotoPos = ${worldPosition};\n}`);
    material.fragmentShader = material.fragmentShader
      .replace('void main()', `${PARS_FRAGMENT}${HAZE}\nvoid main()`)
      .replace('#include <fog_fragment>', 'gl_FragColor.rgb = hazed(gl_FragColor.rgb, vPhotoPos - eye, .3) * vec3(1., .97, .92);')
      .replace(/\}\s*$/, `  { vec4 photo = photoAll(${shift}, ${reach.toFixed(1)}); gl_FragColor.rgb = mix(gl_FragColor.rgb, photo.rgb, photo.a); }\n}`);
    material.needsUpdate = true;
  }

  has(station: number) {
    return this.photos.has(station);
  }

  /** Downloads a photograph and measures the scene's depth from its camera. */
  request(station: number): Promise<void> {
    let job = this.pending.get(station);
    if (!job) {
      job = Promise.all([this.load(`${station}.webp`), this.load(`${station}-lamp.webp`)]).then(([map, lamp]) => {
        const v = this.view(station);
        const cam = this.camera;
        const n = 0.1;
        const f = 9000;
        cam.position.set(...v.pos);
        cam.up.set(0, 1, 0);
        cam.lookAt(...v.look);
        cam.updateMatrixWorld(true);
        cam.projectionMatrix.makePerspective((v.cx - v.sx / 2) * n, (v.cx + v.sx / 2) * n, (v.cy + v.sy / 2) * n, (v.cy - v.sy / 2) * n, n, f);
        cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
        const image = map.image as { width: number; height: number };
        const w = Math.min(1024, image.width);
        const depth = new THREE.WebGLRenderTarget(w, Math.round((w * image.height) / image.width), {
          type: THREE.HalfFloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
        });
        this.measure(depth);
        this.renderer.initTexture(map);
        this.renderer.initTexture(lamp);
        this.photos.set(station, { map, lamp, depth, matrix: cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse), from: cam.position.clone() });
      });
      this.pending.set(station, job);
    }
    return job;
  }

  measuring = false;

  /** Forgets every photograph, for when the window turns from wide to tall. */
  clear() {
    this.photos.forEach((p) => { p.map.dispose(); p.lamp.dispose(); p.depth.dispose(); });
    this.photos.clear();
    this.pending.clear();
    this.a.weight.value = this.b.weight.value = 0;
  }

  private measure(target: THREE.WebGLRenderTarget) {
    const { renderer, scene } = this;
    const shown = this.hidden.map((o) => o.visible);
    this.hidden.forEach((o) => { o.visible = false; });
    const clear = renderer.getClearColor(new THREE.Color());
    const alpha = renderer.getClearAlpha();
    const env = scene.background;
    const auto = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    scene.overrideMaterial = this.depthMaterial;
    scene.background = null;
    this.measuring = true;
    renderer.setRenderTarget(target);
    renderer.setClearColor(new THREE.Color(60000, 0, 0), 1);
    renderer.clear();
    renderer.render(scene, this.camera);
    renderer.setRenderTarget(null);
    this.measuring = false;
    renderer.setClearColor(clear, alpha);
    scene.overrideMaterial = null;
    scene.background = env;
    renderer.shadowMap.autoUpdate = auto;
    this.hidden.forEach((o, i) => { o.visible = shown[i]; });
  }

  /** Chooses the photographs for the current point on the journey. */
  blend(position: number, eye: THREE.Vector3) {
    const i = Math.min(4, Math.max(0, Math.floor(position)));
    const t = Math.min(1, Math.max(0, position - i));
    const step = (lo: number, hi: number) => {
      const x = Math.min(1, Math.max(0, (t - lo) / (hi - lo)));
      return x * x * (3 - 2 * x);
    };
    this.set(this.a, i, 1 - step(0.18, 0.72), eye);
    this.set(this.b, i + 1, step(0.28, 0.82), eye);
  }

  /** True at a stop, where the photograph covers the whole view and live extras can rest. */
  get covered() {
    return [this.a, this.b].some((s) => s.weight.value > 0.995 && s.move.value < 0.29);
  }

  private set(s: Slot, station: number, weight: number, eye: THREE.Vector3) {
    const p = this.photos.get(station);
    s.weight.value = p ? weight : 0;
    if (!p) return;
    s.map.value = p.map;
    s.lamp.value = p.lamp;
    s.depth.value = p.depth.texture;
    s.matrix.value = p.matrix;
    s.move.value = p.from.distanceTo(eye);
  }

  dispose() {
    this.clear();
    this.depthMaterial.dispose();
  }
}
