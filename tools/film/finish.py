"""Develops a render: haze by distance, lens glow, film tone, slight grain.

  python3 finish.py <in.exr> <out.png> [lamp-mask.png]
"""
import sys
import cv2
import numpy as np
import OpenEXR


def load(path):
    out = {}
    with OpenEXR.File(path, separate_channels=True) as f:
        for part in f.parts:
            for name, ch in part.channels.items():
                out[name] = np.asarray(ch.pixels, 'f4')
    return out


def layer(ch, key):
    names = {}
    for k in ch:
        if key in k:
            names[k.split('.')[-1]] = k
    return np.dstack([ch[names[c]] for c in 'RGB'])


def agx(x, sat, contrast, lift=0.0):
    a = np.array([[0.856627153315983, 0.0951212405381588, 0.0482516061458583], [0.137318972929847, 0.761241990602591, 0.101439036467562], [0.11189821299995, 0.0767994186031903, 0.811302368396859]])
    b = np.linalg.inv(np.array([[0.899796955911611, 0.0871996192028351, 0.013003424885555], [0.11142098895748, 0.875575586156966, 0.0130034248855548], [0.11142098895748, 0.0871996192028349, 0.801379391839686]]))
    r2 = np.array([[0.6274, 0.3293, 0.0433], [0.0691, 0.9195, 0.0113], [0.0164, 0.0880, 0.8956]])
    r2i = np.linalg.inv(r2)
    x = np.maximum(x, 0) @ r2.T
    x = np.maximum(x @ a.T, 1e-10)
    x = np.clip((np.log2(x) + 12.47393) / (4.026069 + 12.47393), 0, 1)
    x2, x4 = x * x, (x * x) ** 2
    x = 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232
    x = np.maximum(x, 0) ** contrast + lift
    l = (x @ np.array([0.2126, 0.7152, 0.0722]))[..., None]
    x = l + (x - l) * sat
    x = np.maximum(x, 0) ** 2.2 @ b.T
    x = np.maximum(x @ r2i.T, 0)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * np.maximum(x, 1e-9) ** (1 / 2.4) - 0.055)


def main(src, dst, mask=None, exposure=1.0):
    ch = load(src)
    combined = layer(ch, 'Combined.') if any(k.endswith('Combined.R') for k in ch) else layer(ch, 'Combined')
    zk = [k for k in ch if k.endswith('Depth.Z') or k.endswith('Depth.V') or '.Depth.' in k or k.endswith('.Z')][0]
    z = np.minimum(ch[zk], 3000)
    img = np.nan_to_num(combined)
    H, W = z.shape

    img = img * exposure
    # Lens glow, wide and faint, only from what is really bright
    hot = np.minimum(img, 14)
    glow = np.zeros_like(img)
    for s, w in ((W / 340, 0.030), (W / 110, 0.022), (W / 32, 0.018), (W / 9, 0.014)):
        small = cv2.resize(hot, (W // 4, H // 4), interpolation=cv2.INTER_AREA)
        glow += w * cv2.resize(cv2.GaussianBlur(small, (0, 0), max(0.6, s / 4)), (W, H), interpolation=cv2.INTER_LINEAR)
    img = img * 0.93 + glow

    out = agx(img.astype('f8'), 1.2, 1.10)
    yy, xx = np.mgrid[0:H, 0:W]
    # Sharpen a touch, as a camera would, then fine grain
    out = out.astype('f4')
    out = out + 0.28 * (out - cv2.GaussianBlur(out, (0, 0), 0.9))
    rng = np.random.default_rng(1)
    g = cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype('f4'), (0, 0), 0.55)
    out += (g * 0.0085)[..., None]
    cv2.imwrite(dst, (np.clip(out, 0, 1)[..., ::-1] * 255 + 0.5).astype('u1'))

    if mask:
        lamp = np.maximum(0, layer(ch, 'Combined_lamp')) @ np.array([0.3, 0.6, 0.1])
        env = np.maximum(0, layer(ch, 'Combined_env')) @ np.array([0.3, 0.6, 0.1])
        frac = lamp / np.maximum(1e-5, lamp + env)
        frac = cv2.GaussianBlur(frac.astype('f4'), (0, 0), 3)
        cv2.imwrite(mask, (np.clip(cv2.resize(frac, (W // 4, H // 4), interpolation=cv2.INTER_AREA), 0, 1) * 255).astype('u1'))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None, float(sys.argv[4]) if len(sys.argv) > 4 else 1.0)
