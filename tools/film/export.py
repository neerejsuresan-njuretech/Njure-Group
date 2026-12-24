"""Copies the geometry out of the live 3D scene, for render.py.

Start the site with `npx vite --port 5199`, then run `python3 export.py`.
Files go to FILM_DIR (default /tmp/film).
"""
import base64
import json
import os
import pathlib
from collections import Counter

import numpy as np
from playwright.sync_api import sync_playwright

D = pathlib.Path(os.environ.get('FILM_DIR', '/tmp/film'))
D.mkdir(parents=True, exist_ok=True)
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
PAGE = """<canvas id=c style="width:100vw;height:100vh"></canvas><script type=module>
import { createWorld } from '/src/world/scene.ts';
await createWorld({ canvas: document.getElementById('c'), width: 320, height: 180, dpr: 1, lite: false, festive: false, still: true, start: 0, film: true });
window.ok = 1;</script>"""
JS='''async()=>{
 const b64=a=>{const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
 worldScene.updateMatrixWorld(true); const out=[]; const tex={};
 worldScene.traverse(o=>{ if(!o.isMesh||o.material.isShaderMaterial||!o.visible) return; const g=o.geometry; if(g.isInstancedBufferGeometry) return;
  const mat=o.material; const n=mat.name||mat.type+(mat.map?'_'+mat.map.image.width:'');
  if(mat.map&&mat.map.image&&mat.map.image.toDataURL&&!tex[n]) tex[n]=mat.map.image.toDataURL('image/png');
  if(mat.metalnessMap&&mat.metalnessMap.image.toDataURL) tex[n+'_metal']=mat.metalnessMap.image.toDataURL('image/png');
  const G=g.index?g.toNonIndexed():g; const e=[0,0,0]; let p=o; while(p){ if(p.parent&&p.parent.type==='Scene'){e[0]=p.position.x;e[1]=p.position.y;e[2]=p.position.z;break} p=p.parent }
  out.push({name:o.name,mat:n,m:Array.from(o.matrixWorld.elements),root:e,p:b64(new Float32Array(G.attributes.position.array)),n:b64(new Float32Array(G.attributes.normal.array)),u:G.attributes.uv?b64(new Float32Array(G.attributes.uv.array)):null,
   im:o.isInstancedMesh?b64(new Float32Array(o.instanceMatrix.array)):null, ic:o.isInstancedMesh&&o.instanceColor?b64(new Float32Array(o.instanceColor.array)):null}); });
 return {out,tex,shots:worldShots,places:worldPlaces,flames:worldFlames,sun:worldSun.toArray()} }'''
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':320,'height':180}); g.route('**/_film.html', lambda r: r.fulfill(content_type='text/html', body=PAGE)); g.goto('http://localhost:5199/_film.html'); g.wait_for_function('window.ok',timeout=200000)
    d=g.evaluate(JS)
z={}; meta=[]
f=lambda s:np.frombuffer(base64.b64decode(s),'float32')
for i,o in enumerate(d['out']):
    for k in('p','n','u','im','ic'):
        if o[k]: z[f'{i}_{k}']=f(o[k])
    meta.append({k:o[k] for k in('name','mat','m','root')}|{'inst':len(f(o['im']))//16 if o['im'] else 0,'tris':len(z[f'{i}_p'])//9})
np.savez(D / 'geo.npz',**z)
json.dump({'meta':meta,'shots':d['shots'],'places':d['places'],'flames':d['flames'],'sun':d['sun']},open(D / 'geo.json', 'w'))
for k,v in d['tex'].items(): open(D / f'tex_{k}.png', 'wb').write(base64.b64decode(v.split(',')[1]))
c=Counter()
for m in meta: c[(m['mat'],m['name'])]+=m['tris']*max(1,1)
print(len(meta),dict(c)); print(list(d['tex']))
