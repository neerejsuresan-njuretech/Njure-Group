"""Adds the live flames to the first pictures, for visitors who see the picture before (or instead of) the 3D world.

Start the site with `npx vite --port 5199`, then run `python3 light.py`.
Reads public/world/photo/{wide,tall}-0.webp and writes {wide,tall}-0-lit.webp.
"""
import base64
import os
import pathlib

import cv2
import numpy as np
from playwright.sync_api import sync_playwright

PHOTOS = pathlib.Path(__file__).resolve().parents[2] / 'public/world/photo'
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
PAGE = """<style>body{margin:0}</style><canvas id=c style="width:100vw;height:100vh;display:block"></canvas><script type=module>
import { createWorld } from '/src/world/scene.ts';
const c = document.getElementById('c');
const w = await createWorld({ canvas: c, width: innerWidth, height: innerHeight, dpr: 1, lite: false, festive: false, still: true, start: 0 });
window.shot = (lit) => {
  worldScene.traverse((o) => { if (o.material?.isShaderMaterial && o.geometry.isInstancedBufferGeometry) o.visible = lit; });
  w.setStation(0, true);
  return c.toDataURL('image/png');
};
window.ok = 1;</script>"""

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    # The live view sits in the middle of the slightly larger picture
    for shape, (w, h) in {'wide': (1608, 904), 'tall': (722, 1182)}.items():
        g = b.new_page(viewport={'width': w, 'height': h})
        g.on('console', lambda m: print(m.text[:300]) if m.type == 'error' else None)
        g.route('**/_film.html', lambda r: r.fulfill(content_type='text/html', body=PAGE))
        g.goto('http://localhost:5199/_film.html')
        g.wait_for_function('window.ok', timeout=300000)
        read = lambda lit: cv2.imdecode(np.frombuffer(base64.b64decode(g.evaluate('(l) => shot(l)', lit).split(',')[1]), 'u1'), cv2.IMREAD_COLOR)
        flames = cv2.subtract(read(True), read(False))
        photo = cv2.imread(str(PHOTOS / f'{shape}-0.webp'))
        y, x = (photo.shape[0] - h) // 2, (photo.shape[1] - w) // 2
        photo[y:y + h, x:x + w] = cv2.add(photo[y:y + h, x:x + w], flames)
        cv2.imwrite(str(PHOTOS / f'{shape}-0-lit.webp'), photo, [cv2.IMWRITE_WEBP_QUALITY, 76])
