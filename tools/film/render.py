"""Path-traced stills of the website's 3D world.

Reads the geometry exported from the live scene (export.py), gives every
surface a physical material and renders each camera stop with Cycles.

  python3 render.py <station 0-5> <wide|tall|sky> <samples> <scale> <out.exr>
"""
import json, math, os, random, sys
import bpy
import numpy as np
from mathutils import Matrix, Vector

STATION, SHAPE, SAMPLES, SCALE, OUT = int(sys.argv[1]), sys.argv[2], int(sys.argv[3]), float(sys.argv[4]), sys.argv[5]
D = os.environ.get('FILM_DIR', '/tmp/film')
LIB = os.environ.get('FILM_LIB', '/tmp/lib')
geo = np.load(f'{D}/geo.npz')
info = json.load(open(f'{D}/geo.json'))
SHOT = info['shots'][STATION]
PLACES = info['places']
rng = random.Random(5)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
view = bpy.context.view_layer
col = scene.collection
AXES = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))  # Y-up to Z-up
B = lambda p: Vector((p[0], -p[2], p[1]))

for g in ('lamp', 'env'):
    view.lightgroups.add(name=g)

# ------------------------------------------------------------------ nodes
class N:
    """Tiny helper so materials read like formulas."""
    def __init__(self, tree):
        self.t = tree
        self.t.nodes.clear()

    def new(self, kind, inputs=None, **props):
        n = self.t.nodes.new(kind)
        for k, v in props.items():
            setattr(n, k, v)
        for k, v in (inputs or {}).items():
            self.set(n.inputs[k], v)
        return n

    def set(self, sock, v):
        if isinstance(v, bpy.types.NodeSocket):
            self.t.links.new(v, sock)
        elif isinstance(v, (tuple, list)) and len(v) == 3 and len(getattr(sock, 'default_value', [0] * 3)) == 4:
            sock.default_value = (*v, 1)
        else:
            sock.default_value = v

    def math(self, op, a, b=0.0, c=0.0, clamp=False):
        n = self.new('ShaderNodeMath', operation=op, use_clamp=clamp)
        for i, v in enumerate((a, b, c)):
            self.set(n.inputs[i], v)
        return n.outputs[0]

    def mix(self, f, a, b, mode='MIX'):
        n = self.new('ShaderNodeMix', data_type='RGBA', blend_type=mode, clamp_factor=True)
        self.set(n.inputs[0], f)
        self.set(n.inputs[6], a if not isinstance(a, tuple) else (*a, 1))
        self.set(n.inputs[7], b if not isinstance(b, tuple) else (*b, 1))
        return n.outputs[2]

    def lerp(self, f, a, b):
        n = self.new('ShaderNodeMapRange', clamp=True)
        self.set(n.inputs[0], f)
        self.set(n.inputs[3], a)
        self.set(n.inputs[4], b)
        return n.outputs[0]

    def step(self, v, lo, hi):
        n = self.new('ShaderNodeMapRange', clamp=True, interpolation_type='SMOOTHSTEP')
        self.set(n.inputs[0], v)
        n.inputs[1].default_value = lo
        n.inputs[2].default_value = hi
        return n.outputs[0]

    def pos(self):
        return self.new('ShaderNodeNewGeometry').outputs['Position']

    def uv(self):
        return self.new('ShaderNodeTexCoord').outputs['UV']

    def island(self):
        return self.new('ShaderNodeNewGeometry').outputs['Random Per Island']

    def objrand(self):
        return self.new('ShaderNodeObjectInfo').outputs['Random']

    def scale(self, v, s, offset=(0, 0, 0)):
        n = self.new('ShaderNodeMapping')
        self.set(n.inputs['Vector'], v)
        n.inputs['Scale'].default_value = s if isinstance(s, tuple) else (s, s, s)
        self.set(n.inputs['Location'], offset)
        return n.outputs[0]

    def shift(self, v, r, amount=37.0):
        c = self.new('ShaderNodeCombineXYZ', {0: self.math('MULTIPLY', r, amount), 1: self.math('MULTIPLY', r, amount * 2.3), 2: self.math('MULTIPLY', r, amount * 5.1)})
        return self.new('ShaderNodeVectorMath', {0: v, 1: c.outputs[0]}, operation='ADD').outputs[0]

    def noise(self, v, scale, detail=5.0, rough=0.55, distort=0.0):
        detail = min(detail, 6)
        n = self.new('ShaderNodeTexNoise', {'Vector': v, 'Scale': scale, 'Detail': detail, 'Roughness': rough, 'Distortion': distort})
        return n.outputs[0]

    def voronoi(self, v, scale, feature='F1', out='Distance'):
        n = self.new('ShaderNodeTexVoronoi', {'Vector': v, 'Scale': scale}, feature=feature)
        return n.outputs[out]

    def image(self, path, v, colour=True, box=False, ext='REPEAT'):
        im = bpy.data.images.load(path, check_existing=True)
        if not colour:
            im.colorspace_settings.name = 'Non-Color'
        n = self.new('ShaderNodeTexImage', {'Vector': v}, image=im, interpolation='Cubic', extension=ext)
        if box:
            n.projection = 'BOX'
            n.projection_blend = 0.25
        return n.outputs['Color']

    def ramp(self, f, stops):
        n = self.new('ShaderNodeValToRGB', {0: f})
        e = n.color_ramp.elements
        while len(e) < len(stops):
            e.new(0.5)
        for el, (p, c) in zip(e, stops):
            el.position = p
            el.color = (*c, 1) if isinstance(c, tuple) else (c, c, c, 1)
        return n.outputs[0]

    def bump(self, h, strength, distance, normal=None):
        n = self.new('ShaderNodeBump', {'Height': h, 'Strength': strength, 'Distance': distance})
        if normal is not None:
            self.set(n.inputs['Normal'], normal)
        return n.outputs[0]

    def bevel(self, r):
        return self.new('ShaderNodeBevel', {'Radius': r}, samples=2).outputs[0]

    def z(self):
        return self.new('ShaderNodeSeparateXYZ', {0: self.pos()}).outputs[2]

    def principled(self, **kw):
        names = {'color': 'Base Color', 'metal': 'Metallic', 'rough': 'Roughness', 'normal': 'Normal', 'coat': 'Coat Weight', 'coat_rough': 'Coat Roughness',
                 'sheen': 'Sheen Weight', 'spec': 'Specular IOR Level', 'ior': 'IOR', 'aniso': 'Anisotropic', 'emit': 'Emission Color', 'power': 'Emission Strength',
                 'trans': 'Transmission Weight', 'coat_normal': 'Coat Normal', 'sss': 'Subsurface Weight', 'sss_r': 'Subsurface Radius', 'sss_s': 'Subsurface Scale'}
        n = self.new('ShaderNodeBsdfPrincipled')
        for k, v in kw.items():
            self.set(n.inputs[names[k]], v)
        return n.outputs[0]

    def horizon(self, direction):
        """Colour of the sky low down in a given direction."""
        s = self.new('ShaderNodeSeparateXYZ', {0: direction})
        flat = self.new('ShaderNodeCombineXYZ', {0: s.outputs[0], 1: s.outputs[1], 2: 0.045}).outputs[0]
        flat = self.new('ShaderNodeVectorMath', {0: flat}, operation='NORMALIZE').outputs[0]
        return self.mix(1.0, atmosphere(self, flat, False), (SKY_GAIN,) * 3, 'MULTIPLY')

    def out(self, shader, haze=True):
        if haze:
            path = self.new('ShaderNodeLightPath')
            dist = self.math('MAXIMUM', self.math('SUBTRACT', path.outputs['Ray Length'], 10.0), 0.0)
            f = self.math('SUBTRACT', 1.0, self.math('EXPONENT', self.math('MULTIPLY', dist, -HAZE)))
            f = self.math('MULTIPLY', self.math('MULTIPLY', f, 0.92), path.outputs['Is Camera Ray'])
            inc = self.new('ShaderNodeVectorMath', {0: self.new('ShaderNodeNewGeometry').outputs['Incoming'], 1: (-1, -1, -1)}, operation='MULTIPLY').outputs[0]
            air = self.new('ShaderNodeEmission', {'Color': self.horizon(inc), 'Strength': 0.72}).outputs[0]
            shader = self.new('ShaderNodeMixShader', {0: f, 1: shader, 2: air}).outputs[0]
        self.new('ShaderNodeOutputMaterial', {'Surface': shader})


MATS = {}
HAZE = 0.0058
SKY_GAIN = 0.125
SUN = B(info['sun']).normalized()


def atmosphere(n, vector, disc):
    t = n.new('ShaderNodeTexSky', {} if disc else {'Vector': vector}, sky_type='MULTIPLE_SCATTERING', sun_disc=disc, sun_size=math.radians(0.9), sun_intensity=0.11, sun_elevation=math.asin(SUN.z),
              sun_rotation=math.atan2(SUN.x, SUN.y), altitude=5, air_density=1.5, aerosol_density=2.4, ozone_density=2.6)
    return t.outputs[0]




def material(name):
    def wrap(fn):
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        n = N(m.node_tree)
        n.out(fn(n))
        MATS[name] = m
        return fn
    return wrap


T = f'{LIB}/filament/third_party/textures'
TERRAIN = f'{LIB}/Terrain3D/project/demo/assets/textures'


def wetness(n, p):
    """Rain left on the stone: 1 where water stands."""
    big = n.noise(n.scale(p, (1, 1, 0.1)), 0.62, 4, 0.55, 0.6)
    return n.step(big, 0.505, 0.60)


@material('stone')
def _(n):
    p = n.pos()
    r = n.island()
    q = n.shift(p, r, 11)
    rock = n.image(f'{TERRAIN}/rock023_alb_ht.png', n.scale(q, 0.55), box=True)
    fine = n.noise(q, 26, 8, 0.65)
    speck = n.noise(q, 160, 3, 0.7)
    blotch = n.noise(q, 2.2, 6, 0.6)
    c = n.mix(0.55, n.mix(1.0, rock, (0.62, 0.56, 0.48), 'MULTIPLY'), n.ramp(fine, [(0.25, (0.040, 0.034, 0.028)), (0.52, (0.115, 0.098, 0.080)), (0.8, (0.23, 0.20, 0.165))]))
    tone = n.math('MULTIPLY', n.lerp(r, 0.62, 1.22), n.lerp(n.noise(q, 34, 5, 0.7), 0.45, 1.5))
    c = n.mix(1.0, c, n.new('ShaderNodeCombineColor', {0: tone, 1: n.math('MULTIPLY', tone, 0.97), 2: n.math('MULTIPLY', tone, 0.93)}).outputs[0], 'MULTIPLY')
    c = n.mix(n.math('MULTIPLY', n.step(speck, 0.54, 0.64), 0.6), c, (0.022, 0.019, 0.016))
    c = n.mix(n.math('MULTIPLY', n.step(n.noise(q, 230, 2, 0.6), 0.60, 0.68), 0.55), c, (0.34, 0.30, 0.25))
    c = n.mix(n.math('MULTIPLY', n.step(blotch, 0.55, 0.75), 0.45), c, (0.085, 0.075, 0.05))  # lichen and age
    wet = wetness(n, p)
    c = n.mix(n.math('MULTIPLY', wet, 0.62), c, (0.022, 0.019, 0.017))
    rough = n.lerp(wet, n.lerp(fine, 0.42, 0.72), 0.035)
    chisel = n.noise(n.scale(q, (1.0, 2.6, 1)), 9, 6, 0.7, 1.2)
    chips = n.step(n.voronoi(q, 13), 0.05, 0.22)
    h = n.math('ADD', n.math('MULTIPLY', fine, 0.8), n.math('ADD', n.math('MULTIPLY', speck, 0.22), n.math('ADD', n.math('MULTIPLY', blotch, 0.9), n.math('ADD', n.math('MULTIPLY', chisel, 0.8), n.math('MULTIPLY', chips, 0.16)))))
    nor = n.bump(h, n.lerp(wet, 1.0, 0.03), 0.034, n.bevel(0.008))
    return n.principled(color=c, rough=rough, normal=nor, spec=0.5)


@material('granite')
def _(n):
    p = n.pos()
    s = n.voronoi(p, 120, out='Color')
    v = n.new('ShaderNodeRGBToBW', {0: s}).outputs[0]
    c = n.ramp(v, [(0.2, (0.012, 0.012, 0.013)), (0.6, (0.05, 0.048, 0.047)), (0.9, (0.17, 0.16, 0.155))])
    return n.principled(color=c, rough=n.lerp(n.noise(p, 14), 0.08, 0.28), normal=n.bevel(0.006))


@material('laterite')
def _(n):
    p = n.pos()
    r = n.island()
    q = n.shift(p, r, 9)
    fine = n.noise(q, 22, 9, 0.68)
    pit = n.voronoi(q, 46)
    pit2 = n.voronoi(q, 17)
    holes = n.math('MULTIPLY', n.step(pit, 0.10, 0.34), n.step(n.math('ADD', pit2, n.math('MULTIPLY', fine, 0.25)), 0.16, 0.36))
    c = n.ramp(fine, [(0.25, (0.075, 0.022, 0.011)), (0.5, (0.25, 0.075, 0.032)), (0.72, (0.34, 0.155, 0.080))])
    c = n.mix(n.lerp(r, 0, 0.6), c, (0.13, 0.044, 0.026))
    c = n.mix(n.math('SUBTRACT', 1.0, holes), c, (0.02, 0.007, 0.004))
    low = n.step(n.math('ADD', n.z(), n.math('MULTIPLY', n.noise(p, 3, 5), 0.35)), 0.42, 0.12)  # algae near the water
    c = n.mix(n.math('MULTIPLY', low, 0.85), c, (0.012, 0.017, 0.007))
    h = n.math('ADD', n.math('MULTIPLY', holes, 0.8), n.math('MULTIPLY', fine, 0.55))
    return n.principled(color=c, rough=n.lerp(low, 0.9, 0.24), normal=n.bump(h, 0.9, 0.02, n.bevel(0.012)))


@material('mortar')
def _(n):
    p = n.pos()
    return n.principled(color=n.ramp(n.noise(p, 9, 8, 0.7), [(0.3, (0.012, 0.009, 0.007)), (0.7, (0.045, 0.042, 0.022))]), rough=0.95)


@material('tile')
def _(n):
    p = n.pos()
    r = n.island()
    q = n.shift(p, r, 7)
    fine = n.noise(q, 38, 7, 0.65)
    mould = n.noise(p, 1.5, 9, 0.68, 0.4)
    c = n.ramp(r, [(0.0, (0.12, 0.030, 0.013)), (0.4, (0.27, 0.075, 0.032)), (0.75, (0.37, 0.12, 0.052)), (1.0, (0.21, 0.052, 0.027))])
    c = n.mix(n.lerp(fine, 0, 0.5), c, (0.10, 0.028, 0.014))
    c = n.mix(n.math('MULTIPLY', n.step(n.math('ADD', mould, n.math('MULTIPLY', fine, 0.22)), 0.60, 0.80), 0.88), c, (0.017, 0.015, 0.012))
    c = n.mix(n.math('MULTIPLY', n.step(n.noise(p, 5.5, 6, 0.7), 0.66, 0.74), 0.6), c, (0.20, 0.21, 0.13))
    return n.principled(color=c, rough=n.lerp(fine, 0.55, 0.9), normal=n.bump(fine, 0.35, 0.006))


def wood(n, light, dark, coat, gloss, wear=0.35):
    r = n.island()
    uv = n.shift(n.uv(), r, 3)
    warp = n.noise(n.scale(uv, (1.4, 7, 1)), 1.0, 3, 0.5)
    along = n.new('ShaderNodeVectorMath', {0: uv, 1: n.new('ShaderNodeCombineXYZ', {1: n.math('MULTIPLY', warp, 0.09)}).outputs[0]}, operation='ADD').outputs[0]
    grain = n.noise(n.scale(along, (2.2, 60, 1)), 1.0, 9, 0.62)
    pores = n.noise(n.scale(along, (9, 420, 1)), 1.0, 3, 0.6)
    band = n.noise(n.scale(along, (0.7, 15, 1)), 1.0, 3, 0.5)
    f = n.math('ADD', n.math('MULTIPLY', grain, 0.6), n.math('MULTIPLY', band, 0.4))
    c = n.ramp(f, [(0.33, dark), (0.5, tuple((a + b) / 2 for a, b in zip(light, dark))), (0.68, light)])
    c = n.mix(n.lerp(r, 0, 0.45), c, dark)
    c = n.mix(n.math('MULTIPLY', n.step(pores, 0.56, 0.68), 0.6), c, tuple(x * 0.3 for x in dark))
    grime = n.noise(n.pos(), 5, 8, 0.68)
    c = n.mix(n.math('MULTIPLY', n.step(grime, 0.5, 0.75), wear), c, tuple(x * 0.35 for x in dark))
    h = n.math('ADD', n.math('MULTIPLY', grain, 0.5), n.math('MULTIPLY', pores, -0.4))
    return n.principled(color=c, rough=n.lerp(grime, gloss, gloss + 0.3), coat=coat, coat_rough=0.22, normal=n.bump(h, 0.35, 0.003, n.bevel(0.005)))


@material('wood')
def _(n): return wood(n, (0.30, 0.135, 0.052), (0.10, 0.036, 0.014), 0.15, 0.34)


@material('darkWood')
def _(n): return wood(n, (0.115, 0.046, 0.021), (0.030, 0.012, 0.006), 0.25, 0.28, 0.25)


@material('battens')
def _(n): return wood(n, (0.13, 0.062, 0.03), (0.045, 0.02, 0.01), 0.0, 0.6, 0.6)


@material('hull')
def _(n):
    uv = n.uv()
    planks = n.math('FRACT', n.math('MULTIPLY', n.new('ShaderNodeSeparateXYZ', {0: uv}).outputs[1], 9))
    seam = n.math('ADD', n.step(planks, 0.0, 0.07), n.step(planks, 1.0, 0.93))
    seam = n.math('MULTIPLY', n.step(planks, 0.0, 0.06), n.step(planks, 1.0, 0.94))
    grain = n.noise(n.scale(uv, (3, 140, 1)), 1.0, 8, 0.6)
    c = n.ramp(grain, [(0.3, (0.012, 0.007, 0.004)), (0.6, (0.040, 0.022, 0.012)), (0.8, (0.085, 0.048, 0.026))])
    c = n.mix(seam, (0.004, 0.003, 0.002), c)
    h = n.math('ADD', n.math('MULTIPLY', seam, 1.0), n.math('MULTIPLY', grain, 0.3))
    return n.principled(color=c, rough=n.lerp(n.noise(n.pos(), 4, 6), 0.2, 0.55), normal=n.bump(h, 0.5, 0.008), coat=0.2)


@material('wall')
def _(n):
    p = n.pos()
    m = n.noise(p, 1.6, 9, 0.62)
    f = n.noise(p, 24, 8, 0.65)
    c = n.ramp(m, [(0.3, (0.40, 0.335, 0.235)), (0.55, (0.60, 0.53, 0.41)), (0.8, (0.70, 0.64, 0.52))])
    splash = n.step(n.math('ADD', n.z(), n.math('MULTIPLY', n.noise(p, 2.6, 8, 0.7), -0.95)), 1.0, 0.42)
    c = n.mix(n.math('MULTIPLY', splash, 0.72), c, (0.13, 0.075, 0.04))
    streak = n.noise(n.scale(p, (5, 5, 0.35)), 1.0, 7, 0.65)
    c = n.mix(n.math('MULTIPLY', n.step(streak, 0.56, 0.78), 0.42), c, (0.18, 0.145, 0.095))
    return n.principled(color=c, rough=0.88, normal=n.bump(n.math('ADD', f, n.math('MULTIPLY', m, 2.0)), 0.3, 0.008, n.bevel(0.014)))


@material('oxide')
def _(n):
    p = n.pos()
    m = n.noise(p, 3, 8, 0.6)
    c = n.ramp(m, [(0.3, (0.12, 0.016, 0.010)), (0.7, (0.25, 0.038, 0.022))])
    return n.principled(color=c, rough=n.lerp(m, 0.10, 0.34), normal=n.bump(m, 0.06, 0.01))


@material('terracotta')
def _(n):
    p = n.pos()
    m = n.noise(p, 9, 8, 0.65)
    c = n.ramp(m, [(0.3, (0.20, 0.062, 0.026)), (0.6, (0.38, 0.135, 0.06)), (0.8, (0.47, 0.26, 0.16))])
    return n.principled(color=c, rough=0.82, normal=n.bump(n.noise(p, 60, 6), 0.25, 0.004))


@material('brass')
def _(n):
    p = n.pos()
    old = n.image(f'{T}/Dirty_gold_01/Dirty_gold_01_Roughness.png', n.scale(p, 1.7), False, True)
    old = n.new('ShaderNodeRGBToBW', {0: old}).outputs[0]
    cloud = n.noise(p, 4.2, 9, 0.66)
    tarnish = n.step(n.math('ADD', n.math('MULTIPLY', old, 0.55), n.math('MULTIPLY', cloud, 0.75)), 0.52, 0.84)
    c = n.mix(tarnish, (0.83, 0.52, 0.185), (0.27, 0.135, 0.045))
    turn = n.noise(n.scale(p, (0.3, 0.3, 260)), 1.0, 2, 0.5)
    fine = n.noise(p, 90, 5, 0.6)
    return n.principled(color=c, metal=1.0, rough=n.lerp(tarnish, n.lerp(fine, 0.10, 0.20), 0.46), aniso=0.35, normal=n.bump(n.math('ADD', n.math('MULTIPLY', turn, 0.5), n.math('MULTIPLY', fine, 0.35)), 0.07, 0.002))


@material('chrome')
def _(n):
    p = n.pos()
    s = n.noise(p, 26, 8, 0.7)
    return n.principled(color=(0.72, 0.72, 0.71), metal=1.0, rough=n.lerp(s, 0.03, 0.2), normal=n.bevel(0.0015))


@material('steel')
def _(n):
    p = n.pos()
    s = n.noise(p, 40, 8, 0.7)
    c = n.mix(n.math('MULTIPLY', n.step(n.noise(p, 12, 8, 0.7), 0.5, 0.75), 0.55), (0.40, 0.395, 0.385), (0.13, 0.115, 0.095))
    return n.principled(color=c, metal=1.0, rough=n.lerp(s, 0.24, 0.5), normal=n.bump(s, 0.08, 0.002, n.bevel(0.002)))


@material('black')
def _(n):
    p = n.pos()
    d = n.noise(p, 18, 8, 0.7)
    c = n.mix(n.math('MULTIPLY', n.step(d, 0.5, 0.8), 0.35), (0.014, 0.014, 0.015), (0.075, 0.065, 0.055))
    return n.principled(color=c, rough=n.lerp(d, 0.3, 0.55), normal=n.bump(n.noise(p, 900, 2), 0.05, 0.0006, n.bevel(0.0025)))


@material('rubber')
def _(n):
    p = n.pos()
    d = n.noise(p, 14, 8, 0.7)
    c = n.mix(n.math('MULTIPLY', n.step(d, 0.45, 0.8), 0.45), (0.011, 0.011, 0.011), (0.085, 0.07, 0.055))
    return n.principled(color=c, rough=n.lerp(d, 0.62, 0.92), normal=n.bump(n.noise(p, 160, 5), 0.18, 0.0015))


@material('leather')
def _(n):
    p = n.pos()
    cells = n.voronoi(p, 210, 'DISTANCE_TO_EDGE')
    crease = n.step(cells, 0.0, 0.16)
    big = n.noise(p, 9, 7, 0.6)
    c = n.ramp(big, [(0.3, (0.045, 0.019, 0.009)), (0.7, (0.145, 0.064, 0.030))])
    return n.principled(color=c, rough=n.lerp(big, 0.30, 0.52), normal=n.bump(n.math('ADD', crease, n.math('MULTIPLY', big, 1.5)), 0.22, 0.0016), spec=0.5)


def lacquer(n, base, flake):
    p = n.pos()
    f = n.voronoi(p, 2600, out='Color')
    nor = n.new('ShaderNodeVectorMath', {0: n.new('ShaderNodeNewGeometry').outputs['Normal'], 1: n.new('ShaderNodeVectorMath', {0: n.new('ShaderNodeVectorMath', {0: f, 1: (0.5, 0.5, 0.5)}, operation='SUBTRACT').outputs[0], 1: (flake,) * 3}, operation='MULTIPLY').outputs[0]}, operation='ADD').outputs[0]
    dust = n.noise(p, 7, 9, 0.68)
    return n.principled(color=n.mix(n.math('MULTIPLY', n.step(dust, 0.55, 0.85), 0.12), base, (0.25, 0.2, 0.15)), metal=0.55, rough=0.34, normal=nor, coat=1.0, coat_rough=n.lerp(dust, 0.015, 0.10), coat_normal=n.bevel(0.002))


@material('paint')
def _(n): return lacquer(n, (0.30, 0.006, 0.009), 0.30)


@material('dozo')
def _(n):
    p = n.pos()
    s = n.noise(p, 13, 9, 0.7)
    c = n.mix(n.math('MULTIPLY', n.step(s, 0.6, 0.72), 0.4), (0.008, 0.095, 0.034), (0.035, 0.05, 0.03))
    return n.principled(color=c, rough=n.lerp(s, 0.22, 0.46), coat=0.35, normal=n.bump(n.noise(p, 70, 4), 0.06, 0.002, n.bevel(0.004)))


@material('cloth')
def _(n):
    uv = n.uv()
    colour = n.image(f'{D}/tex_cloth.png', uv)
    metal = n.new('ShaderNodeRGBToBW', {0: n.image(f'{D}/tex_cloth_metal.png', uv, False)}).outputs[0]
    sep = n.new('ShaderNodeSeparateXYZ', {0: uv})
    warp = n.math('SINE', n.math('MULTIPLY', sep.outputs[0], 2300))
    weft = n.math('SINE', n.math('MULTIPLY', sep.outputs[1], 4600))
    weave = n.math('MULTIPLY', warp, weft)
    slub = n.noise(n.scale(uv, (4, 900, 1)), 1.0, 4, 0.7)
    slub2 = n.noise(n.scale(uv, (450, 5, 1)), 1.0, 4, 0.7)
    c = n.mix(n.math('MULTIPLY', n.math('ADD', n.step(slub, 0.5, 0.8), n.step(slub2, 0.5, 0.8)), 0.16), colour, (0.42, 0.33, 0.20))
    nor = n.bump(n.math('ADD', weave, n.math('MULTIPLY', n.math('ADD', slub, slub2), 1.2)), 0.12, 0.0012)
    c = n.mix(metal, c, n.mix(1.0, c, (1.75, 1.28, 0.62), 'MULTIPLY'))
    front = n.principled(color=c, metal=n.math('MULTIPLY', metal, 0.6), rough=n.lerp(metal, 0.82, 0.34), sheen=0.12, normal=nor)
    through = n.new('ShaderNodeBsdfTranslucent', {'Color': n.mix(1.0, c, (1.0, 0.86, 0.66), 'MULTIPLY'), 'Normal': nor}).outputs[0]
    return n.new('ShaderNodeMixShader', {0: n.lerp(metal, 0.40, 0.03), 1: front, 2: through}).outputs[0]


@material('cane')
def _(n):
    c = n.image(f'{D}/tex_cane.png', n.scale(n.uv(), 6.0))
    d = n.noise(n.pos(), 3, 8, 0.7)
    c = n.mix(0.45, c, n.ramp(d, [(0.3, (0.05, 0.03, 0.015)), (0.7, (0.24, 0.155, 0.08))]))
    return n.principled(color=c, rough=0.75, normal=n.bump(n.new('ShaderNodeRGBToBW', {0: c}).outputs[0], 0.7, 0.01))


def foliage(n, a, b, dry, through):
    r = n.island()
    o = n.objrand()
    p = n.pos()
    v = n.noise(n.shift(p, o, 5), 5, 5, 0.6)
    c = n.mix(n.math('MULTIPLY', n.math('ADD', r, v), 0.5), a, b)
    c = n.mix(n.math('MULTIPLY', n.step(n.math('ADD', n.math('MULTIPLY', r, 0.6), n.math('MULTIPLY', o, 0.4)), 0.76, 0.9), 0.75), c, dry)
    s = n.principled(color=c, rough=n.lerp(v, 0.26, 0.5), spec=0.45, normal=n.bump(n.noise(p, 80, 3), 0.1, 0.003))
    t = n.new('ShaderNodeBsdfTranslucent', {'Color': n.mix(1.0, c, through, 'ADD')}).outputs[0]
    return n.new('ShaderNodeMixShader', {0: 0.38, 1: s, 2: t}).outputs[0]


@material('leaf')
def _(n): return foliage(n, (0.018, 0.045, 0.008), (0.055, 0.105, 0.018), (0.16, 0.115, 0.035), (0.09, 0.11, 0.0))


@material('bush')
def _(n): return foliage(n, (0.012, 0.035, 0.008), (0.045, 0.085, 0.016), (0.13, 0.10, 0.03), (0.06, 0.085, 0.0))


@material('banana')
def _(n): return foliage(n, (0.03, 0.075, 0.012), (0.08, 0.15, 0.022), (0.17, 0.13, 0.04), (0.14, 0.17, 0.0))


@material('blade')
def _(n): return foliage(n, (0.028, 0.060, 0.010), (0.085, 0.125, 0.022), (0.22, 0.165, 0.06), (0.08, 0.10, 0.0))


@material('dead')
def _(n):
    o = n.objrand()
    return n.principled(color=n.ramp(o, [(0.0, (0.07, 0.03, 0.012)), (0.5, (0.17, 0.085, 0.028)), (1.0, (0.24, 0.16, 0.045))]), rough=0.62)


@material('trunk')
def _(n):
    uv = n.uv()
    u = n.new('ShaderNodeSeparateXYZ', {0: uv}).outputs[0]
    p = n.new('ShaderNodeTexCoord').outputs['Object']
    w = n.math('ADD', n.math('MULTIPLY', u, 62), n.math('MULTIPLY', n.noise(p, 3, 5), 1.5))
    ring = n.math('PINGPONG', w, 1.0)
    groove = n.step(ring, 0.0, 0.3)
    bark = n.noise(n.scale(p, (9, 9, 2.4)), 1.0, 9, 0.68)
    c = n.ramp(bark, [(0.3, (0.055, 0.042, 0.03)), (0.55, (0.17, 0.14, 0.108)), (0.78, (0.30, 0.26, 0.205))])
    c = n.mix(n.lerp(groove, 0.45, 1.0), (0.045, 0.034, 0.024), c)
    c = n.mix(n.math('MULTIPLY', n.step(n.noise(p, 2.3, 8, 0.7), 0.57, 0.7), 0.55), c, (0.13, 0.16, 0.085))
    return n.principled(color=c, rough=0.86, normal=n.bump(n.math('ADD', n.math('MULTIPLY', groove, 0.32), bark), 0.75, 0.03))


@material('nut')
def _(n):
    c = n.mix(n.noise(n.pos(), 6, 5), (0.05, 0.075, 0.012), (0.17, 0.115, 0.03))
    return n.principled(color=c, rough=0.4)


@material('grass')
def _(n):
    p = n.pos()
    a = n.image(f'{TERRAIN}/ground037_alb_ht.png', n.scale(p, 0.42), box=True)
    b = n.image(f'{T}/Moss_01/Moss_01_Color.png', n.scale(p, 0.6), box=True)
    e = n.image(f'{T}/Sandy_gravel_01/Sandy_gravel_01_Color.png', n.scale(p, 0.55), box=True)
    m = n.noise(p, 0.5, 7, 0.62)
    c = n.mix(n.step(m, 0.42, 0.6), b, a)
    c = n.mix(1.0, c, (0.62, 0.62, 0.45), 'MULTIPLY')
    shore = n.step(n.math('ADD', n.z(), n.math('MULTIPLY', n.noise(p, 1.4, 6), 0.8)), 1.05, 0.45)
    mud = n.mix(1.0, e, (0.25, 0.20, 0.16), 'MULTIPLY')
    c = n.mix(shore, c, mud)
    return n.principled(color=c, rough=n.lerp(shore, 0.95, 0.4), normal=n.bump(n.noise(p, 11, 9, 0.7), 0.9, 0.08))


@material('flower')
def _(n):
    info = n.new('ShaderNodeObjectInfo')
    c = info.outputs['Color']
    v = n.noise(n.new('ShaderNodeTexCoord').outputs['Object'], 60, 3)
    c2 = n.mix(n.lerp(v, 0.0, 0.5), c, n.mix(1.0, c, (0.45, 0.32, 0.25), 'MULTIPLY'))
    s = n.principled(color=c2, rough=0.6, sheen=0.2)
    t = n.new('ShaderNodeBsdfTranslucent', {'Color': c}).outputs[0]
    return n.new('ShaderNodeMixShader', {0: 0.3, 1: s, 2: t}).outputs[0]


def emitter(name, colour, power, tex=None):
    @material(name)
    def _(n):
        c = n.image(tex, n.uv()) if tex else colour
        return n.new('ShaderNodeEmission', {'Color': c, 'Strength': power}).outputs[0]


emitter('lampGlass', (1.0, 0.50, 0.17), 11)
emitter('greenLight', (0.01, 0.9, 0.24), 0.75)


@material('headGlass')
def _(n):
    v = n.new('ShaderNodeSeparateXYZ', {0: n.uv()})
    ribs = n.math('ADD', 0.72, n.math('MULTIPLY', n.math('SINE', n.math('MULTIPLY', n.new('ShaderNodeSeparateXYZ', {0: n.pos()}).outputs[1], 900)), 0.28))
    core = n.step(v.outputs[1], 0.70, 0.97)
    power = n.math('MULTIPLY', ribs, n.lerp(core, 0.16, 3.4))
    e = n.principled(color=(0.5, 0.48, 0.44), rough=0.05, coat=1.0, coat_rough=0.01, emit=(1.0, 0.66, 0.34), power=power)
    return e

@material('tail')
def _(n): return n.principled(color=(0.35, 0.004, 0.003), rough=0.08, coat=1.0, emit=(1.0, 0.02, 0.006), power=0.5)


@material('warmGlass')
def _(n):
    s = n.new('ShaderNodeSeparateXYZ', {0: n.uv()})
    v = n.math('ADD', s.outputs[1], n.math('MULTIPLY', n.noise(n.scale(n.uv(), (3, 2, 1)), 1.0, 3), 0.5))
    c = n.ramp(v, [(0.3, (0.16, 0.040, 0.008)), (0.8, (0.62, 0.20, 0.042)), (1.0, (1.0, 0.45, 0.13))])
    return n.new('ShaderNodeEmission', {'Color': c, 'Strength': 1.15}).outputs[0]


emitter('flame', (1.0, 0.40, 0.08), 60)
emitter('screen', None, 1.15, f'{D}/tex_MeshBasicMaterial_1024.png')


@material('sign')
def _(n):
    c = n.image(f'{D}/tex_MeshStandardMaterial_768.png', n.uv())
    s = n.noise(n.pos(), 9, 9, 0.7)
    c = n.mix(n.math('MULTIPLY', n.step(s, 0.52, 0.8), 0.3), c, (0.05, 0.05, 0.03))
    return n.principled(color=c, rough=n.lerp(s, 0.25, 0.5), coat=0.3)


@material('orange')
def _(n): return n.principled(color=(0.75, 0.12, 0.01), rough=0.4)


@material('amber')
def _(n): return n.principled(color=(0.9, 0.24, 0.01), rough=0.08, trans=0.7, ior=1.5)


@material('water')
def _(n):
    p = n.pos()
    flat = n.scale(p, (1, 1, 0))
    patch = n.step(n.noise(flat, 0.045, 5, 0.6, 0.5), 0.40, 0.66)
    swell = n.noise(n.scale(flat, (0.55, 1.5, 1)), 1.0, 3, 0.5, 0.6)
    ripple = n.noise(n.scale(flat, (2.6, 6.5, 1)), 1.0, 5, 0.55, 0.5)
    micro = n.noise(n.scale(flat, (14, 26, 1)), 1.0, 4, 0.6)
    h = n.math('ADD', n.math('MULTIPLY', swell, 0.030), n.math('MULTIPLY', n.lerp(patch, 0.18, 1.0), n.math('ADD', n.math('MULTIPLY', ripple, 0.0125), n.math('MULTIPLY', micro, 0.0011))))
    nor = n.bump(h, 1.0, 1.0)
    return n.principled(color=n.mix(n.noise(flat, 0.2), (0.006, 0.013, 0.009), (0.016, 0.022, 0.012)), rough=0.025, ior=1.333, normal=nor)


# ------------------------------------------------------------------ geometry
def mesh_from(p, nor, uv, name):
    """Weld corners so each brick or plank is one island, keep the exact normals."""
    key = np.round(p * 20000).astype(np.int64)
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    inv = inv.reshape(-1)
    v = p[first]
    tri = inv.reshape(-1, 3)
    ok = (tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])
    tri = tri[ok]
    loops = np.repeat(ok, 3)
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(v))
    me.vertices.foreach_set('co', v.astype('f4').ravel())
    me.loops.add(len(tri) * 3)
    me.loops.foreach_set('vertex_index', tri.astype('i4').ravel())
    me.polygons.add(len(tri))
    me.polygons.foreach_set('loop_start', np.arange(0, len(tri) * 3, 3, dtype='i4'))
    if uv is not None:
        layer = me.uv_layers.new(name='UVMap')
        layer.uv.foreach_set('vector', uv[loops].astype('f4').ravel())
    me.update(calc_edges=True)
    me.validate()
    if len(me.loops) == loops.sum():
        me.normals_split_custom_set(nor[loops].astype('f4').tolist())
    return me


def put(me, mat, matrix, group=None, name=None):
    o = bpy.data.objects.new(name or me.name, me)
    if not me.materials:
        me.materials.append(MATS[mat])
    o.matrix_world = matrix
    if group:
        o.lightgroup = group
    col.objects.link(o)
    return o


C = np.array(AXES)[:3, :3]
ALIAS = {'MeshBasicMaterial_1024': 'screen', 'MeshStandardMaterial_768': 'sign', 'MeshBasicMaterial': None}
EMIT = {'headGlass', 'lampGlass', 'greenLight', 'tail', 'warmGlass', 'screen'}
cam3 = np.array(SHOT['pos'])
look3 = np.array(SHOT['look'])
flowers = bushes = None
for i, m in enumerate(info['meta']):
    name = ALIAS.get(m['mat'], m['mat'])
    if m['name'] == 'flowers':
        flowers = (i, m)
        continue
    if m['name'] == 'bushes':
        bushes = (i, m)
        continue
    if name is None:
        continue
    if name == 'warmGlass' and abs(m['root'][2] - PLACES[3][2]) < 1 and abs(m['root'][0] - PLACES[3][0]) < 1:
        continue  # the room behind it is real here
    p = geo[f'{i}_p'].reshape(-1, 3)
    nor = geo[f'{i}_n'].reshape(-1, 3)
    uv = geo[f'{i}_u'].reshape(-1, 2) if f'{i}_u' in geo else None
    W = np.array(m['m']).reshape(4, 4).T
    grp = 'lamp' if name in EMIT else None
    if m['inst']:
        me = mesh_from(p @ C.T, nor @ C.T, uv, f'{name}{i}')
        im = geo[f'{i}_im'].reshape(-1, 4, 4).transpose(0, 2, 1)
        for M in im:
            put(me, name, AXES @ Matrix((W @ M).tolist()) @ AXES.inverted(), grp)
    else:
        R3 = W[:3, :3]
        pw = p @ R3.T + W[:3, 3]
        nw = nor @ np.linalg.inv(R3)
        nw /= np.maximum(1e-9, np.linalg.norm(nw, axis=1, keepdims=True))
        me = mesh_from(pw @ C.T, nw @ C.T, uv, f'{name}{i}')
        o = put(me, name, Matrix.Identity(4), grp)
        if name == 'lampGlass':
            o.visible_shadow = False  # the light inside must get out
        if name == 'cloth' and m['tris'] > 1500:
            me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))


def leaf_mesh(name, rows, mat):
    """rows: list of (centre, side vector) ribbons."""
    vs, fs = [], []
    for ribbon in rows:
        base = len(vs)
        for c, s, dip in ribbon:
            vs += [tuple(c - s), tuple(c - Vector((0, 0, dip))), tuple(c + s)]
        for j in range(len(ribbon) - 1):
            a = base + j * 3
            fs += [(a, a + 1, a + 4, a + 3), (a + 1, a + 2, a + 5, a + 4)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(vs, [], fs)
    me.polygons.foreach_set('use_smooth', [True] * len(fs))
    me.materials.append(MATS[mat])
    me.update()
    return me


def ribbon(origin, direction, length, width, droop, segs, peak=0.35, twist=0.0):
    d = Vector(direction).normalized()
    side = d.cross(Vector((0, 0, 1)))
    side = side.normalized() if side.length > 1e-4 else Vector((1, 0, 0))
    out = []
    for j in range(segs + 1):
        t = j / segs
        c = Vector(origin) + d * (length * t) + Vector((0, 0, -droop * length * t * t))
        prof = (t / peak) ** 0.6 if t < peak else (max(0.0, 1 - (t - peak) / (1 - peak))) ** 0.75
        w = width * max(0.02, prof)
        out.append((c, side * w + Vector((0, 0, twist * w)), w * 0.25))
    return out


# Shrubs, banana plants and grass, in several variants each
def shrub(seed, n, size, lw):
    r = random.Random(seed)
    rows = []
    stems = [(r.uniform(-0.45, 0.45), r.uniform(-0.45, 0.45), r.uniform(0.5, 1.0)) for _ in range(16)]
    for i in range(n):
        sx, sy, sh = stems[i % len(stems)]
        h = sh * (0.15 + 0.85 * r.random())
        spread = 0.25 + 0.55 * (1 - abs(h - 0.5))
        a = r.uniform(0, 6.283)
        rad = spread * math.sqrt(r.random()) * 0.8
        o = Vector((sx + math.cos(a) * rad, sy + math.sin(a) * rad, h))
        d = Vector((math.cos(a + r.uniform(-0.8, 0.8)), math.sin(a + r.uniform(-0.8, 0.8)), r.uniform(-0.35, 0.7)))
        l = size * r.uniform(0.6, 1.35)
        rows.append(ribbon(o, d, l, l * lw, r.uniform(0.1, 0.7), 3, 0.42, r.uniform(-0.6, 0.6)))
    return leaf_mesh(f'shrub{seed}', rows, 'bush')


def banana(seed):
    r = random.Random(seed)
    rows = []
    for i in range(9):
        a = i * 2.4 + r.uniform(-0.3, 0.3)
        up = r.uniform(0.7, 1.9)
        l = r.uniform(1.3, 2.1)
        base = Vector((0, 0, 1.2 + r.uniform(-0.2, 0.3)))
        main = ribbon(base, (math.cos(a), math.sin(a), up), l, 0.24, r.uniform(0.35, 0.8), 14, 0.45)
        # Wind-torn: split the blade into strips that hang on their own
        for j in range(len(main) - 1):
            (c0, s0, d0), (c1, s1, d1) = main[j], main[j + 1]
            for sg in (-1, 1):
                sag = Vector((0, 0, -r.uniform(0.02, 0.16)))
                e0, e1 = c0 + s0 * sg + sag, c1 + s1 * sg * 0.98 + sag
                mid = (c0 + c1) / 2
                tip = (e0 + e1) / 2
                rows.append([(mid, (c1 - c0) * 0.5, 0), ((mid + tip) / 2 + Vector((0, 0, 0.015)), (c1 - c0) * 0.48, 0), (tip, (e1 - e0) * 0.44, 0)])
    me = leaf_mesh(f'banana{seed}', rows, 'banana')
    return me


def tuft(seed, n, h, spread, w):
    r = random.Random(seed)
    rows = []
    for _ in range(n):
        a = r.uniform(0, 6.283)
        rad = spread * math.sqrt(r.random())
        lean = r.uniform(0.08, 0.75)
        rows.append(ribbon((math.cos(a) * rad, math.sin(a) * rad, -0.03), (math.cos(a) * lean, math.sin(a) * lean, 1), h * r.uniform(0.45, 1.2), w * r.uniform(0.6, 1.3), r.uniform(0.15, 0.7), 4, 0.25))
    return leaf_mesh(f'tuft{seed}', rows, 'blade')


SHRUBS = [shrub(1, 1500, 0.22, 0.24), shrub(2, 1100, 0.30, 0.17), shrub(3, 1900, 0.15, 0.36), shrub(4, 900, 0.42, 0.10)]
BANANAS = [banana(1), banana(2), banana(3)]
TUFTS = [tuft(1, 90, 0.42, 0.28, 0.006), tuft(2, 70, 0.28, 0.24, 0.0055), tuft(3, 60, 0.75, 0.22, 0.009)]


def at(x, y, z, s, r):
    return Matrix.Translation((x, y, z)) @ Matrix.Rotation(r, 4, 'Z') @ Matrix.Scale(s, 4)


i, m = bushes
im = geo[f'{i}_im'].reshape(-1, 4, 4).transpose(0, 2, 1)
cz = cam3[2]
for q, M in enumerate(im):
    x, y, z = M[:3, 3]
    if z > cz + 6:
        continue
    s = np.linalg.norm(M[:3, 1])
    put(SHRUBS[q % 4], 'bush', at(x, -z, y - 0.35 * s, s * 1.5, q * 1.7))
    if q % 3 == 0 and z > -240:
        put(BANANAS[q % 3 if q % 2 else (q // 3) % 3], 'banana', at(x + 1.5, -z + 1, y - 0.3, 1.1 + (q % 5) * 0.16, q * 2.1))


def shore(side, z):
    wob = math.sin(z * 0.07 + side) * 2.6 + math.sin(z * 0.19 + side * 3) * 1.1
    # invert the bank profile used on the site
    return wob


for side in (1, -1):
    for q in range(900):
        z = cz + 4 - rng.random() ** 1.4 * 130
        zz = z + 105
        wob = math.sin(zz * 0.07 + side) * 2.6 + math.sin(zz * 0.19 + side * 3) * 1.1
        e = 0.25 + rng.random() ** 2 * 7
        x = side * (27 + 4 + wob + e)
        y = min(1.5, e * 0.55) + e * 0.035
        put(TUFTS[rng.randrange(3)], 'blade', at(x, -z, y - 0.02, rng.uniform(0.8, 2.0), rng.uniform(0, 6.28)))
        if q % 14 == 0:
            put(SHRUBS[rng.randrange(4)], 'bush', at(x + side * 0.8, -z, y - 0.2, rng.uniform(0.7, 1.7), rng.uniform(0, 6.28)))

ISLETS = [(6.2, -6.6, 2.6), (11.2, -35.6, 1.7), (-13.5, -66.6, 1.8), (24.4, -99.6, 1.9), (10.4, -100, 1.6), (1.6, -133, 1.6), (-8.4, -10, 1.7), (-11.6, -132, 1.8)]
for x0, z0, s0 in ISLETS:
    if abs(z0 - cz) > 60:
        continue
    for q in range(150):
        a = rng.uniform(0, 6.283)
        rr = math.sqrt(rng.random()) * 0.97
        x = x0 + math.cos(a) * rr * s0
        z = z0 + math.sin(a) * rr * s0 * 0.8
        y = -0.12 + 0.42 * math.sqrt(max(0, 1 - rr * rr))
        put(TUFTS[rng.randrange(3)], 'blade', at(x, -z, y - 0.02, rng.uniform(0.5, 1.15), rng.uniform(0, 6.28)))
    for q in range(3):
        a = rng.uniform(0, 6.283)
        put(SHRUBS[rng.randrange(4)], 'bush', at(x0 + math.cos(a) * s0 * 0.5, -(z0 + math.sin(a) * s0 * 0.4), 0.05, rng.uniform(0.35, 0.7), a))

# Water hyacinth drifting in rafts
pad_rows = []
rp = random.Random(4)
for q in range(26):
    a = q * 2.4
    rr = 0.03 + 0.16 * math.sqrt(rp.random())
    pad_rows.append(ribbon((math.cos(a) * rr * 0.4, math.sin(a) * rr * 0.4, 0.0), (math.cos(a), math.sin(a), rp.uniform(0.25, 1.1)), rp.uniform(0.09, 0.17), 0.045, 0.35, 5, 0.6))
HYACINTH = leaf_mesh('hyacinth', pad_rows, 'banana')
RAFTS = [(-4.7, 2.2, 1.0, 60), (9, -13, 2.2, 150), (12.0, -18, 1.8, 110), (3.0, -29, 1.7, 100), (24.5, -26, 2.0, 130), (-15, -52, 2.1, 140), (-1.0, -57, 1.4, 80), (7.5, -84, 1.9, 120), (24, -88, 1.6, 90), (4.5, -116, 1.8, 120), (-13, -118, 2, 120), (8, -150, 2.6, 200), (-7, -156, 2.0, 130)]
for x0, z0, s0, cnt in RAFTS:
    if z0 > cz + 3 or z0 < cz - 70:
        continue
    for q in range(cnt):
        a = rng.uniform(0, 6.283)
        rr = math.sqrt(rng.random()) * s0 * (0.75 + 0.25 * math.sin(a * 3))
        put(HYACINTH, 'banana', at(x0 + math.cos(a) * rr * 1.5, -(z0 + math.sin(a) * rr), 0.0, rng.uniform(0.7, 1.35), a * 3))

# Marigolds, one object per flower head
fr = random.Random(9)
petals = []
for ring in range(6):
    k = 13 - ring
    for j in range(k):
        a = j / k * 6.283 + ring * 0.4 + fr.uniform(-0.1, 0.1)
        up = 0.15 + ring * 0.34
        petals.append(ribbon((math.cos(a) * 0.006, math.sin(a) * 0.006, ring * 0.0022), (math.cos(a), math.sin(a), up), 0.036 - ring * 0.0032, 0.0115 - ring * 0.0008, 0.35, 2, 0.75, fr.uniform(-0.5, 0.5)))
MARIGOLD = leaf_mesh('marigold', petals, 'flower')
if flowers and abs(PLACES[0][2] - cz) < 40:
    i, m = flowers
    im = geo[f'{i}_im'].reshape(-1, 4, 4).transpose(0, 2, 1)
    ic = geo[f'{i}_ic'].reshape(-1, 3)
    for M, c in zip(im, ic):
        x, y, z = M[:3, 3]
        o = put(MARIGOLD, 'flower', at(x, -z, y - 0.012, rng.uniform(0.85, 1.15), rng.uniform(0, 6.28)) @ Matrix.Rotation(rng.uniform(-0.45, 0.45), 4, 'X') @ Matrix.Rotation(rng.uniform(-0.45, 0.45), 4, 'Y'))
        o.color = (*np.minimum(1, c * 1.15), 1)
    # A few that rolled away
    for q in range(46):
        a = rng.uniform(0, 6.283)
        rr = 2.0 + abs(rng.gauss(0, 0.35))
        o = put(MARIGOLD, 'flower', at(math.cos(a) * rr, -math.sin(a) * rr, 0.583, rng.uniform(0.5, 1.0), a * 5) @ Matrix.Rotation(rng.uniform(-1.2, 1.2), 4, 'X'))
        o.color = (*rng.choice([(0.95, 0.33, 0.0), (0.92, 0.12, 0.01), (0.95, 0.5, 0.01)]), 1)

# Fallen leaves on the paving
DEAD = [leaf_mesh(f'dead{q}', [ribbon((-0.06, 0, 0.004), (1, 0, 0.25 - q * 0.1), 0.13, 0.03, 0.4 + q * 0.2, 5, 0.45, 0.5 - q * 0.4)], 'dead') for q in range(3)]
if STATION < 5:
    px, _, pz = PLACES[STATION]
    for q in range(34):
        x, z = rng.uniform(-4.2, 4.2), rng.uniform(-3, 3.2)
        if STATION == 0 and math.hypot(x, z) < 2.1:
            continue
        put(DEAD[q % 3], 'dead', at(px + x, -(pz + z), 0.584, rng.uniform(0.5, 1.25), rng.uniform(0, 6.28)))

# Water
bpy.ops.mesh.primitive_plane_add(size=9000, location=(0, 0, 0))
w = bpy.context.object
w.data.materials.append(MATS['water'])

# ------------------------------------------------------------------ light
def point(p, colour, watts, radius, group='lamp'):
    l = bpy.data.lights.new('p', 'POINT')
    l.color = colour
    l.energy = watts
    l.shadow_soft_size = radius
    o = bpy.data.objects.new('p', l)
    o.location = B(p)
    o.lightgroup = group
    col.objects.link(o)
    return o


flame_me = bpy.data.meshes.new('flame')
fv, ff = [], []
for j in range(8):
    t = j / 7
    r = 0.17 * (t + 0.03) ** 0.5 * (1.0001 - t) ** 0.65 * 1.9
    for q in range(10):
        fv.append((math.cos(q * 0.6283) * r, math.sin(q * 0.6283) * r, t))
for j in range(7):
    for q in range(10):
        ff.append((j * 10 + q, j * 10 + (q + 1) % 10, j * 10 + 10 + (q + 1) % 10, j * 10 + 10 + q))
flame_me.from_pydata(fv, [], ff)
flame_me.materials.append(MATS['flame'])
for f in info['flames']:
    p, s = f['pos'], f['size']
    if abs(p[2] - cz) > 30:
        continue
    o = bpy.data.objects.new('flame', flame_me)
    o.location = B(p)
    o.scale = (s, s, s * 1.05)
    o.visible_camera = False
    o.visible_diffuse = False
    o.visible_shadow = False
    o.lightgroup = 'lamp'
    col.objects.link(o)
    point((p[0], p[1] + s * 0.55, p[2]), (1.0, 0.43, 0.13), 15.0 * (s / 0.2) ** 1.4, s * 0.2)

BULBS = {1: [(-0.35, 2.73, 0.45, 210)], 2: [(-2.75, 2.78, 0.5, 200)], 3: [(0.5, 2.83, 0.2, 170), (0.2, 3.0, -1.7, 105)], 4: [(-3.02, 3.08, -1.6, 190), (3.02, 3.08, -1.6, 190)]}
for st, bl in BULBS.items():
    for x, y, z, e in bl:
        if PLACES[st][2] < cz + 8:
            point((PLACES[st][0] + x, y, PLACES[st][2] + z), (1.0, 0.50, 0.20), e, 0.045)
# Houseboat rooms
for x, z in ((-14, -34), (6, -176)):
    point((x, 1.9, z), (1.0, 0.45, 0.15), 30, 0.2)
if STATION == 4:  # headlamp
    c, s = math.cos(-0.42), math.sin(-0.42)
    point((PLACES[4][0] + 0.9 * c, 0.68 + 0.93 * 1.5, PLACES[4][2] - 0.9 * s), (1.0, 0.74, 0.46), 12, 0.09)

# A large soft bounce from the open sky behind the camera, as a film crew would add
if STATION < 5:
    a = bpy.data.lights.new('fill', 'AREA')
    a.shape = 'RECTANGLE'
    a.size, a.size_y = 7, 4
    a.energy = {0: 85, 1: 520, 2: 480, 3: 600, 4: 560}[STATION]
    a.color = (1.0, 0.66, 0.42)
    fo = bpy.data.objects.new('fill', a)
    fo.location = B(SHOT['light']) + Vector((0, 0, 0.5))
    fo.rotation_euler = (B((PLACES[STATION][0], 1.1, PLACES[STATION][2])) - fo.location).to_track_quat('-Z', 'Y').to_euler()
    fo.visible_glossy = STATION == 4
    fo.lightgroup = 'env'
    col.objects.link(fo)

# Sky: physical atmosphere with the sun just above the horizon, plus two cloud layers
world = bpy.data.worlds.new('dusk')
scene.world = world
world.lightgroup = 'env'
world.use_nodes = True
n = N(world.node_tree)
d = n.new('ShaderNodeTexCoord').outputs['Generated']
s = n.new('ShaderNodeSeparateXYZ', {0: d})
up = n.math('MAXIMUM', s.outputs[2], 0.0)
inv = n.math('DIVIDE', 1.0, n.math('ADD', up, 0.075))
plane = n.new('ShaderNodeCombineXYZ', {0: n.math('MULTIPLY', s.outputs[0], inv), 1: n.math('MULTIPLY', s.outputs[1], inv), 2: 0.0}).outputs[0]
dot = n.new('ShaderNodeVectorMath', {0: d, 1: tuple(SUN)}, operation='DOT_PRODUCT').outputs['Value']
near = n.step(dot, 0.55, 1.0)
c1 = n.noise(n.scale(plane, (0.62, 0.95, 1), (3.1, 1.7, 0)), 1.0, 11, 0.60, 0.35)
c1b = n.noise(n.scale(plane, (0.62, 0.95, 1), (3.04, 1.61, 0)), 1.0, 11, 0.60, 0.35)  # offset toward the sun, for shading
c2 = n.noise(n.scale(plane, (0.28, 1.9, 1), (0.4, 5.2, 0)), 1.0, 10, 0.66, 0.8)
a1 = n.math('MULTIPLY', n.step(c1, 0.50, 0.70), n.step(up, 0.02, 0.11))
a2 = n.math('MULTIPLY', n.step(c2, 0.48, 0.80), n.math('MULTIPLY', n.step(up, 0.05, 0.25), 0.6))
edge = n.step(n.math('SUBTRACT', c1, c1b), -0.030, 0.045)
base = atmosphere(n, d, True)
glow = n.mix(near, (0.155, 0.060, 0.058), (1.00, 0.29, 0.075))
shade = n.mix(near, (0.024, 0.021, 0.036), (0.13, 0.046, 0.034))
cloud = n.mix(edge, shade, glow)
cirrus = n.mix(near, (0.095, 0.044, 0.056), (0.66, 0.20, 0.070))
b0 = n.mix(1.0, base, (SKY_GAIN,) * 3, 'MULTIPLY')
c = n.mix(a2, b0, cirrus)
c = n.mix(n.math('MULTIPLY', a1, 0.9), c, cloud)
n.new('ShaderNodeOutputWorld', {'Surface': n.new('ShaderNodeBackground', {'Color': c, 'Strength': 1.0}).outputs[0]})

# ------------------------------------------------------------------ camera
pos = np.array(SHOT['pos'], float)
look = np.array(SHOT['look'], float)
if SHAPE == 'tall':
    h = pos - look
    h[1] = 0
    pos += h / np.linalg.norm(h) * 1.6
    tan = math.tan(math.radians(25))
    cx, cy = 0.0, -0.42 * tan * (0 if STATION == 5 else 1)
    sx, sy = 0.60, 2 * tan * 1.07
    res = (760, round(760 * sy / sx))
else:
    tan = math.tan(math.radians(19))
    cx, cy = -SHOT['side'] * 0.41 * tan * 16 / 9, 0.0
    sx, sy = 2 * tan * 16 / 9 * 1.07, 2 * tan * 1.09
    res = (1720, round(1720 * sy / sx))
cam = bpy.data.cameras.new('cam')
cam.sensor_fit = 'HORIZONTAL'
cam.sensor_width = 36
cam.lens = 36 / sx
cam.shift_x = cx / sx
cam.shift_y = cy / sx
cam.clip_end = 3000
cam.dof.use_dof = STATION < 5
cam.dof.focus_distance = float(np.linalg.norm(pos - np.array([look[0], look[1], look[2]]))) - (0.35 if STATION else 0)
cam.dof.aperture_fstop = 2.0
co = bpy.data.objects.new('cam', cam)
co.location = B(pos)
co.rotation_euler = (B(look) - B(pos)).to_track_quat('-Z', 'Y').to_euler()
col.objects.link(co)
scene.camera = co

if SHAPE == 'sky':  # the bare sky, all the way round
    for o in list(bpy.data.objects):
        if o is not co:
            bpy.data.objects.remove(o)
    cam.type = 'PANO'
    cam.panorama_type = 'EQUIRECTANGULAR'
    cam.dof.use_dof = False
    co.location = (0, 0, 1.6)
    co.rotation_euler = (math.radians(90), 0, 0)
    res = (2048, 1024)

# ------------------------------------------------------------------ render
r = scene.render
r.engine = 'CYCLES'
r.resolution_x, r.resolution_y = res
r.resolution_percentage = round(100 * SCALE)
r.image_settings.media_type = 'MULTI_LAYER_IMAGE'
r.image_settings.file_format = 'OPEN_EXR_MULTILAYER'
r.image_settings.color_depth = '16'
r.filepath = OUT
cy_ = scene.cycles
cy_.device = 'CPU'
cy_.samples = SAMPLES
cy_.use_adaptive_sampling = True
cy_.adaptive_threshold = 0.03
cy_.adaptive_min_samples = 10
cy_.use_denoising = True
cy_.denoiser = 'OPENIMAGEDENOISE'
cy_.denoising_prefilter = 'ACCURATE'
cy_.max_bounces = 7
cy_.diffuse_bounces = 3
cy_.glossy_bounces = 4
cy_.transmission_bounces = 4
cy_.transparent_max_bounces = 6
cy_.caustics_reflective = False
cy_.caustics_refractive = False
cy_.sample_clamp_indirect = 6
cy_.use_light_tree = True
view.use_pass_z = True
view.use_pass_mist = False
if os.environ.get('CROP'):
    x0, x1, y0, y1 = map(float, os.environ['CROP'].split(','))
    r.use_border = r.use_crop_to_border = True
    r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = x0, x1, y0, y1
print('objects', len(bpy.data.objects), 'res', r.resolution_x, r.resolution_y, flush=True)
bpy.ops.render.render(write_still=True)
