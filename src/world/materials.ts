import * as THREE from 'three';
import { canvasTexture, seeded } from './kit';

function speckle(c: CanvasRenderingContext2D, w: number, h: number, base: string, tones: string[], count: number, max: number) {
  const r = seeded(7);
  c.fillStyle = base;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < count; i++) {
    c.globalAlpha = 0.12 + r() * 0.4;
    c.fillStyle = tones[Math.floor(r() * tones.length)];
    c.beginPath();
    c.ellipse(r() * w, r() * h, 0.4 + r() * max, 0.4 + r() * max * 0.7, r() * 3, 0, 7);
    c.fill();
  }
  c.globalAlpha = 1;
}

export function createMaterials(load: (name: string, colour?: boolean) => THREE.Texture) {
  const wood = load('wood.jpg', true);
  const woodBump = load('wood-bump.jpg');
  for (const t of [wood, woodBump]) t.repeat.set(0.35, 0.7);
  const brick = load('brick.jpg', true);
  const brickBump = load('brick-bump.jpg');
  for (const t of [brick, brickBump]) t.repeat.set(0.62, 0.42);
  const grass = load('grass.jpg', true);

  const stone = canvasTexture(1024, 1024, (c) => {
    speckle(c, 1024, 1024, '#7d756b', ['#4f4a45', '#a39a8c', '#c2b8a6', '#3a3633', '#8b7d6c'], 26000, 2.6);
    c.strokeStyle = 'rgba(24,20,18,.85)';
    c.lineWidth = 7;
    for (let y = 0; y <= 1024; y += 256) {
      c.beginPath(); c.moveTo(0, y); c.lineTo(1024, y); c.stroke();
      for (let x = (y / 256) % 2 ? 170 : 0; x <= 1024; x += 341) {
        c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 256); c.stroke();
      }
    }
  });
  stone.repeat.set(0.4, 0.4);

  // Overlapping terracotta roof tiles
  const tileDraw = (bump: boolean) => (c: CanvasRenderingContext2D) => {
    const r = seeded(21);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const px = x * 64;
        const py = y * 64;
        const g = c.createLinearGradient(px, 0, px + 64, 0);
        if (bump) {
          g.addColorStop(0, '#111'); g.addColorStop(0.5, '#fff'); g.addColorStop(1, '#111');
        } else {
          const l = 30 + r() * 13;
          const hue = 12 + r() * 9;
          g.addColorStop(0, `hsl(${hue} 52% ${l * 0.5}%)`);
          g.addColorStop(0.45, `hsl(${hue} 56% ${l}%)`);
          g.addColorStop(1, `hsl(${hue} 52% ${l * 0.5}%)`);
        }
        c.fillStyle = g;
        c.fillRect(px, py, 64, 64);
        const s = c.createLinearGradient(0, py, 0, py + 64);
        s.addColorStop(0, 'rgba(0,0,0,.75)'); s.addColorStop(0.22, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(255,230,200,.12)');
        c.fillStyle = s;
        c.fillRect(px, py, 64, 64);
      }
    }
  };
  const tile = canvasTexture(512, 512, tileDraw(false));
  const tileBump = canvasTexture(512, 512, tileDraw(true), false);

  // Kasavu cotton: cream weave with a woven gold border
  const clothDraw = (kind: 'colour' | 'metal' | 'bump') => (c: CanvasRenderingContext2D) => {
    c.fillStyle = kind === 'colour' ? '#efe4cb' : kind === 'metal' ? '#000' : '#888';
    c.fillRect(0, 0, 512, 1024);
    if (kind !== 'metal') {
      for (let i = 0; i < 512; i += 2) {
        c.fillStyle = `rgba(${i % 4 ? '90,70,40' : '255,255,255'},${kind === 'bump' ? 0.22 : 0.07})`;
        c.fillRect(i, 0, 1, 1024);
      }
      for (let i = 0; i < 1024; i += 2) {
        c.fillStyle = `rgba(${i % 4 ? '90,70,40' : '255,255,255'},${kind === 'bump' ? 0.22 : 0.07})`;
        c.fillRect(0, i, 512, 1);
      }
    }
    const gold = kind === 'colour' ? '#b98a2c' : kind === 'metal' ? '#fff' : '#bbb';
    const dark = kind === 'colour' ? '#7d5714' : kind === 'metal' ? '#999' : '#555';
    c.fillStyle = gold;
    c.fillRect(0, 842, 512, 118);
    c.fillRect(0, 812, 512, 9);
    c.fillRect(0, 981, 512, 12);
    c.fillRect(0, 0, 30, 1024);
    c.fillRect(482, 0, 30, 1024);
    c.fillStyle = dark;
    for (let x = 0; x < 512; x += 32) {
      c.beginPath(); c.moveTo(x, 901); c.lineTo(x + 16, 860); c.lineTo(x + 32, 901); c.lineTo(x + 16, 942); c.fill();
    }
  };
  const cloth = canvasTexture(512, 1024, clothDraw('colour'));
  const clothMetal = canvasTexture(512, 1024, clothDraw('metal'), false);
  const clothBump = canvasTexture(512, 1024, clothDraw('bump'), false);

  const cane = canvasTexture(256, 256, (c) => {
    c.fillStyle = '#6a4c26'; c.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      c.fillStyle = (x + y) % 2 ? '#a07a42' : '#87632f';
      if ((x + y) % 2) c.fillRect(x * 16, y * 16 + 2, 16, 12); else c.fillRect(x * 16 + 2, y * 16, 12, 16);
    }
  });
  cane.repeat.set(3, 3);

  // Lamplit room behind a window
  const glow = canvasTexture(256, 256, (c) => {
    const g = c.createRadialGradient(128, 70, 6, 128, 120, 190);
    g.addColorStop(0, '#ffd28a'); g.addColorStop(0.3, '#f08c2c'); g.addColorStop(0.7, '#8a3a0c'); g.addColorStop(1, '#2e1103');
    c.fillStyle = g; c.fillRect(0, 0, 256, 256);
    c.fillStyle = 'rgba(30,10,2,.6)';
    c.fillRect(0, 196, 256, 60); c.fillRect(24, 120, 60, 80); c.fillRect(180, 96, 44, 104);
  });

  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
  const phys = (o: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(o);

  return {
    wood: std({ map: wood, bumpMap: woodBump, bumpScale: 1.4, color: '#8a5a36', roughness: 0.58 }),
    darkWood: std({ map: wood, bumpMap: woodBump, bumpScale: 1.6, color: '#4a2f1e', roughness: 0.5 }),
    hull: std({ map: wood, bumpMap: woodBump, bumpScale: 1.6, color: '#35241a', roughness: 0.36, side: THREE.DoubleSide }),
    laterite: std({ map: brick, bumpMap: brickBump, bumpScale: 3, color: '#b4705a', roughness: 0.92 }),
    stone: std({ map: stone, bumpMap: stone, bumpScale: 1.6, color: '#8a7f76', roughness: 0.46 }),
    granite: std({ map: stone, color: '#3f3b39', roughness: 0.34 }),
    tile: std({ map: tile, bumpMap: tileBump, bumpScale: 5, color: '#e0a184', roughness: 0.78, side: THREE.DoubleSide }),
    wall: std({ color: '#cfc5ae', roughness: 0.92, bumpMap: stone, bumpScale: 0.25 }),
    brass: std({ color: '#d29a3c', metalness: 1, roughness: 0.24, envMapIntensity: 1.7 }),
    chrome: std({ color: '#d5d8da', metalness: 1, roughness: 0.14, envMapIntensity: 1.6 }),
    steel: std({ color: '#777b7e', metalness: 0.95, roughness: 0.38 }),
    black: std({ color: '#121314', metalness: 0.35, roughness: 0.45 }),
    rubber: std({ color: '#0d0d0e', roughness: 0.88 }),
    leather: std({ color: '#1f130d', roughness: 0.55, bumpMap: stone, bumpScale: 0.6 }),
    paint: phys({ color: '#8f0f12', metalness: 0.35, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.5 }),
    dozo: phys({ color: '#1f7a45', roughness: 0.4, clearcoat: 0.6 }),
    cloth: phys({
      map: cloth, metalnessMap: clothMetal, metalness: 0.85, bumpMap: clothBump, bumpScale: 0.6, roughness: 0.62,
      sheen: 0.4, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ffe9c4'), side: THREE.DoubleSide,
    }),
    cane: std({ map: cane, bumpMap: cane, bumpScale: 2, roughness: 0.85, side: THREE.DoubleSide }),
    grass: std({ map: grass, color: '#59643c', roughness: 1 }),
    leaf: std({ color: '#3d5a22', roughness: 0.55, side: THREE.DoubleSide, emissive: '#1d2408', emissiveIntensity: 0.55 }),
    bush: std({ color: '#33491f', roughness: 0.8, side: THREE.DoubleSide }),
    trunk: std({ color: '#6d5b48', roughness: 0.95, bumpMap: woodBump, bumpScale: 3 }),
    nut: std({ color: '#7c7a2a', roughness: 0.5 }),
    warmGlass: std({ color: '#2b1a08', emissive: '#ffffff', emissiveMap: glow, emissiveIntensity: 1.05, roughness: 0.3 }),
    greenLight: std({ color: '#04140a', emissive: '#38f08d', emissiveIntensity: 3.2 }),
    lampGlass: std({ color: '#fff2d8', emissive: '#ffd08a', emissiveIntensity: 4 }),
  };
}

export type Materials = ReturnType<typeof createMaterials>;
