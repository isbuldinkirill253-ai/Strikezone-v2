import * as THREE from 'three';

export interface MaterialPalette {
  sandstone: THREE.MeshStandardMaterial;
  sandFloor: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  woodDoor: THREE.MeshStandardMaterial;
  metal: THREE.MeshStandardMaterial;
  skyDome: THREE.MeshBasicMaterial;
  tarpWarm: THREE.MeshStandardMaterial;
  tarpCool: THREE.MeshStandardMaterial;
  siteDecalA: THREE.MeshBasicMaterial;
  siteDecalB: THREE.MeshBasicMaterial;
  signA: THREE.MeshBasicMaterial;
  signB: THREE.MeshBasicMaterial;
  wallAo: THREE.MeshBasicMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  dispose: () => void;
}

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function makeSkyDomeTexture(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(512, 512);

  // Rich daytime tactical desert sky gradient (zenith -> crisp cerulean -> warm dusty horizon)
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#2e619e');
  grad.addColorStop(0.28, '#558ec7');
  grad.addColorStop(0.46, '#9dc4e2');
  grad.addColorStop(0.54, '#e5d4b7');
  grad.addColorStop(0.62, '#d5bc96');
  grad.addColorStop(1.0, '#b59467');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Soft sunlit cirrus clouds in upper hemisphere
  for (let i = 0; i < 34; i++) {
    const cx = (i * 89 + 40) % 512;
    const cy = 90 + ((i * 37) % 120);
    const rw = 44 + ((i * 23) % 56);
    const rh = 9 + ((i * 11) % 12);
    const cloud = ctx.createRadialGradient(cx, cy, 2, cx, cy, rw);
    cloud.addColorStop(0, 'rgba(255, 249, 238, 0.42)');
    cloud.addColorStop(0.55, 'rgba(255, 245, 228, 0.16)');
    cloud.addColorStop(1, 'rgba(255, 245, 228, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, rh / rw);
    ctx.translate(-cx, -cy);
    ctx.fillStyle = cloud;
    ctx.beginPath();
    ctx.arc(cx, cy, rw, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Solar glow disc
  const sunX = 115;
  const sunY = 175;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 110);
  sunGlow.addColorStop(0, 'rgba(255, 252, 232, 0.95)');
  sunGlow.addColorStop(0.14, 'rgba(255, 234, 180, 0.65)');
  sunGlow.addColorStop(0.45, 'rgba(255, 212, 145, 0.18)');
  sunGlow.addColorStop(1, 'rgba(255, 212, 145, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function makeSandstoneTexture(maxAniso: number): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const [c, ctx] = createCanvas(512, 512);
  const [bc, bctx] = createCanvas(512, 512);
  const [rc, rctx] = createCanvas(512, 512);

  ctx.fillStyle = '#d3b384';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);
  rctx.fillStyle = '#dcdcdc';
  rctx.fillRect(0, 0, 512, 512);

  // Masonry courses with warm plaster variation
  const rows = 10;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const cols = 5;
    const colW = 512 / cols;
    const offset = (r % 2) * (colW * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * colW + offset;
      const hash = (r * 31 + col * 57 + 100) % 28;
      const baseR = 204 + hash - 14;
      const baseG = 174 + hash - 14;
      const baseB = 128 + Math.round(hash * 0.7) - 10;
      ctx.fillStyle = `rgb(${baseR}, ${baseG}, ${baseB})`;
      ctx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);

      const bumpVal = 128 + ((r * 13 + col * 29) % 24);
      bctx.fillStyle = `rgb(${bumpVal}, ${bumpVal}, ${bumpVal})`;
      bctx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);

      const roughVal = 205 + ((r * 7 + col * 19) % 32);
      rctx.fillStyle = `rgb(${roughVal}, ${roughVal}, ${roughVal})`;
      rctx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);
    }
    // Mortar line
    ctx.fillStyle = 'rgba(104, 79, 49, 0.45)';
    ctx.fillRect(0, y, 512, 3);
    bctx.fillStyle = '#383838';
    bctx.fillRect(0, y, 512, 4);
  }

  // Subtle vertical plaster weathering streaks & sun-bleached plaster overlay
  for (let i = 0; i < 48; i++) {
    const sx = (i * 47) % 512;
    const sw = 18 + (i % 24);
    const sy = (i * 83) % 420;
    const sh = 40 + (i % 70);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(246, 232, 204, 0.14)' : 'rgba(122, 92, 58, 0.1)';
    ctx.fillRect(sx, sy, sw, sh);
  }

  // Fine mineral grain
  for (let i = 0; i < 3200; i++) {
    const gx = (i * 73) % 512;
    const gy = (i * 139) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,246,225,0.08)' : 'rgba(85,62,36,0.09)';
    ctx.fillRect(gx, gy, 2, 2);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.anisotropy = maxAniso;

  const bump = new THREE.CanvasTexture(bc);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(2, 2);
  bump.anisotropy = maxAniso;

  const roughness = new THREE.CanvasTexture(rc);
  roughness.wrapS = roughness.wrapT = THREE.RepeatWrapping;
  roughness.repeat.set(2, 2);
  roughness.anisotropy = maxAniso;

  return { map, bump, roughness };
}

function makeFloorTexture(maxAniso: number): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const [c, ctx] = createCanvas(512, 512);
  const [bc, bctx] = createCanvas(512, 512);
  const [rc, rctx] = createCanvas(512, 512);

  ctx.fillStyle = '#9c8058';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#606060';
  bctx.fillRect(0, 0, 512, 512);
  rctx.fillStyle = '#e8e8e8';
  rctx.fillRect(0, 0, 512, 512);

  // Flagstone courtyard tiles with chamfered seams & sand accumulation
  const grid = 6;
  const step = 512 / grid;
  for (let y = 0; y < grid; y++) {
    for (let x = 0; x < grid; x++) {
      const v = ((x * 29 + y * 53) % 24) - 12;
      ctx.fillStyle = `rgb(${176 + v}, ${148 + v}, ${108 + v})`;
      ctx.fillRect(x * step + 3, y * step + 3, step - 6, step - 6);

      // Highlight top-left edge, shade bottom-right edge
      ctx.fillStyle = 'rgba(255, 244, 222, 0.14)';
      ctx.fillRect(x * step + 3, y * step + 3, step - 6, 3);
      ctx.fillStyle = 'rgba(72, 54, 34, 0.18)';
      ctx.fillRect(x * step + 3, (y + 1) * step - 6, step - 6, 3);

      bctx.fillStyle = `rgb(${144 + v}, ${144 + v}, ${144 + v})`;
      bctx.fillRect(x * step + 3, y * step + 3, step - 6, step - 6);

      const rv = 210 + ((x * 13 + y * 31) % 30);
      rctx.fillStyle = `rgb(${rv}, ${rv}, ${rv})`;
      rctx.fillRect(x * step + 3, y * step + 3, step - 6, step - 6);
    }
  }

  // Wind-blown desert sand patches across flagstones
  for (let i = 0; i < 16; i++) {
    const sx = (i * 113) % 512;
    const sy = (i * 179) % 512;
    const g = ctx.createRadialGradient(sx, sy, 6, sx, sy, 64);
    g.addColorStop(0, 'rgba(224, 198, 152, 0.22)');
    g.addColorStop(1, 'rgba(224, 198, 152, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx - 64, sy - 64, 128, 128);
  }

  for (let i = 0; i < 4200; i++) {
    const px = (i * 97) % 512;
    const py = (i * 193) % 512;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(240,220,185,0.09)' : 'rgba(84,64,40,0.1)';
    ctx.fillRect(px, py, 2, 2);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(18, 18);
  map.anisotropy = maxAniso;

  const bump = new THREE.CanvasTexture(bc);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(18, 18);
  bump.anisotropy = maxAniso;

  const roughness = new THREE.CanvasTexture(rc);
  roughness.wrapS = roughness.wrapT = THREE.RepeatWrapping;
  roughness.repeat.set(18, 18);
  roughness.anisotropy = maxAniso;

  return { map, bump, roughness };
}

function makeWoodCrateTexture(maxAniso: number): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const [c, ctx] = createCanvas(512, 512);
  const [bc, bctx] = createCanvas(512, 512);

  ctx.fillStyle = '#916436';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#8a8a8a';
  bctx.fillRect(0, 0, 512, 512);

  // Horizontal planks with wood grain streaks
  const planks = 8;
  const pH = 512 / planks;
  for (let i = 0; i < planks; i++) {
    const y = i * pH;
    const shade = (i % 3) * 10 - 10;
    ctx.fillStyle = `rgb(${152 + shade}, ${108 + shade}, ${62 + Math.round(shade * 0.6)})`;
    ctx.fillRect(0, y + 3, 512, pH - 6);

    for (let g = 0; g < 14; g++) {
      ctx.fillStyle = g % 2 === 0 ? 'rgba(62, 36, 14, 0.14)' : 'rgba(220, 178, 124, 0.08)';
      ctx.fillRect(0, y + 6 + g * 4, 512, 2);
    }

    ctx.fillStyle = '#3e2712';
    ctx.fillRect(0, y, 512, 4);
    bctx.fillStyle = '#2c2c2c';
    bctx.fillRect(0, y, 512, 5);
  }

  // Reinforced outer timber frame & diagonal brace
  ctx.strokeStyle = '#6d4722';
  ctx.lineWidth = 44;
  ctx.strokeRect(22, 22, 468, 468);
  ctx.beginPath();
  ctx.moveTo(36, 476);
  ctx.lineTo(476, 36);
  ctx.lineWidth = 34;
  ctx.stroke();

  bctx.strokeStyle = '#d4d4d4';
  bctx.lineWidth = 44;
  bctx.strokeRect(22, 22, 468, 468);
  bctx.beginPath();
  bctx.moveTo(36, 476);
  bctx.lineTo(476, 36);
  bctx.lineWidth = 34;
  bctx.stroke();

  // Steel corner brackets & rivets
  const corners = [
    [0, 0],
    [452, 0],
    [0, 452],
    [452, 452],
  ];
  for (const [cx, cy] of corners) {
    ctx.fillStyle = '#30363d';
    ctx.fillRect(cx, cy, 60, 60);
    ctx.fillStyle = '#8b949e';
    ctx.fillRect(cx + 12, cy + 12, 8, 8);
    ctx.fillRect(cx + 40, cy + 12, 8, 8);
    ctx.fillRect(cx + 12, cy + 40, 8, 8);
    bctx.fillStyle = '#f0f0f0';
    bctx.fillRect(cx, cy, 60, 60);
  }

  // Military stencil band
  ctx.fillStyle = 'rgba(22, 18, 14, 0.45)';
  ctx.fillRect(110, 226, 292, 58);
  ctx.fillStyle = 'rgba(235, 220, 190, 0.72)';
  ctx.font = '700 32px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MIL-SPEC 04', 256, 256);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAniso;

  const bump = new THREE.CanvasTexture(bc);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.anisotropy = maxAniso;

  return { map, bump };
}

function makeWoodDoorTexture(maxAniso: number): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const [c, ctx] = createCanvas(256, 512);
  const [bc, bctx] = createCanvas(256, 512);

  ctx.fillStyle = '#6b4523';
  ctx.fillRect(0, 0, 256, 512);
  bctx.fillStyle = '#888888';
  bctx.fillRect(0, 0, 256, 512);

  // Vertical heavy timber planks
  const planks = 6;
  const pw = 256 / planks;
  for (let i = 0; i < planks; i++) {
    const x = i * pw;
    const tone = i % 2 === 0 ? '#784e28' : '#6b4422';
    ctx.fillStyle = tone;
    ctx.fillRect(x + 2, 0, pw - 4, 512);
    ctx.fillStyle = '#2d1b0c';
    ctx.fillRect(x, 0, 3, 512);
    bctx.fillStyle = '#323232';
    bctx.fillRect(x, 0, 4, 512);
  }

  // Heavy oak crossbars & outer frame
  ctx.fillStyle = '#4f3117';
  ctx.fillRect(0, 88, 256, 36);
  ctx.fillRect(0, 388, 256, 36);
  ctx.strokeStyle = '#3d2510';
  ctx.lineWidth = 18;
  ctx.strokeRect(9, 9, 238, 494);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;
  const bump = new THREE.CanvasTexture(bc);
  bump.anisotropy = maxAniso;
  return { map, bump };
}

function makeFabricTexture(baseHex: string, stripeHex: string, maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = stripeHex;
  for (let x = 0; x < 256; x += 32) {
    ctx.fillRect(x, 0, 12, 256);
  }
  for (let y = 0; y < 256; y += 6) {
    ctx.fillStyle = 'rgba(0,0,0,0.06)';
    ctx.fillRect(0, y, 256, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.anisotropy = maxAniso;
  return tex;
}

function makeConcreteTexture(maxAniso: number): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const [c, ctx] = createCanvas(512, 512);
  const [bc, bctx] = createCanvas(512, 512);

  ctx.fillStyle = '#737b84';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  // Subtle formwork panels & tie holes
  ctx.strokeStyle = 'rgba(40, 44, 52, 0.22)';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, 248, 248);
  ctx.strokeRect(260, 4, 248, 248);
  ctx.strokeRect(4, 260, 248, 248);
  ctx.strokeRect(260, 260, 248, 248);

  // Concrete aggregate speckle
  for (let i = 0; i < 4500; i++) {
    const x = (i * 59) % 512;
    const y = (i * 113) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(20,24,30,0.09)';
    ctx.fillRect(x, y, 3, 3);
    bctx.fillStyle = i % 2 === 0 ? 'rgba(210,210,210,0.14)' : 'rgba(60,60,60,0.14)';
    bctx.fillRect(x, y, 3, 3);
  }

  // Subtle bottom weather band
  const grime = ctx.createLinearGradient(0, 380, 0, 512);
  grime.addColorStop(0, 'rgba(45, 40, 32, 0)');
  grime.addColorStop(1, 'rgba(45, 40, 32, 0.25)');
  ctx.fillStyle = grime;
  ctx.fillRect(0, 380, 512, 132);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAniso;

  const bump = new THREE.CanvasTexture(bc);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.anisotropy = maxAniso;

  return { map, bump };
}

function makeMetalContainerTexture(maxAniso: number): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const [c, ctx] = createCanvas(512, 512);
  const [bc, bctx] = createCanvas(512, 512);

  ctx.fillStyle = '#324d61';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, 512, 512);

  // Corrugated steel ribs
  for (let x = 0; x < 512; x += 24) {
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.fillRect(x, 0, 9, 512);
    ctx.fillStyle = 'rgba(10,16,22,0.28)';
    ctx.fillRect(x + 12, 0, 8, 512);

    bctx.fillStyle = '#dcdcdc';
    bctx.fillRect(x, 0, 9, 512);
    bctx.fillStyle = '#383838';
    bctx.fillRect(x + 12, 0, 8, 512);
  }

  // Top & bottom frame rails + hazard stripes
  ctx.fillStyle = '#223645';
  ctx.fillRect(0, 0, 512, 26);
  ctx.fillRect(0, 486, 512, 26);

  // Painted container code
  ctx.fillStyle = 'rgba(245, 248, 252, 0.72)';
  ctx.font = '700 34px "JetBrains Mono", monospace';
  ctx.fillText('STRK-402', 42, 92);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAniso;

  const bump = new THREE.CanvasTexture(bc);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.anisotropy = maxAniso;
  return { map, bump };
}

function makeSiteDecalTexture(letter: 'A' | 'B', maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(218, 58, 38, 0.88)';
  ctx.lineWidth = 14;
  ctx.setLineDash([28, 12]);
  ctx.beginPath();
  ctx.arc(128, 128, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(218, 58, 38, 0.88)';
  ctx.font = '800 132px "Barlow Condensed", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, 128, 134);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeWallSignTexture(text: string, maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256, 128);
  ctx.fillStyle = 'rgba(18, 22, 28, 0.82)';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 244, 116);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 68px "Barlow Condensed", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 68);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeWallAoTexture(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(64, 128);
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, 'rgba(22, 16, 10, 0.48)');
  grad.addColorStop(0.35, 'rgba(22, 16, 10, 0.2)');
  grad.addColorStop(1, 'rgba(22, 16, 10, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 128);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeContactShadowTexture(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(10, 12, 16, 0.58)');
  grad.addColorStop(0.65, 'rgba(10, 12, 16, 0.22)');
  grad.addColorStop(1, 'rgba(10, 12, 16, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

import { WEAPON_SKINS } from '../game/skins';

const skinTextureCache = new Map<string, THREE.CanvasTexture>();
let cachedCtClothTex: THREE.CanvasTexture | null = null;
let cachedTClothTex: THREE.CanvasTexture | null = null;
let cachedKevlarBumpTex: THREE.CanvasTexture | null = null;
let cachedWatchDialTex: THREE.CanvasTexture | null = null;

export function getTacticalUniformTexture(team: 'CT' | 'T'): THREE.CanvasTexture {
  if (team === 'CT' && cachedCtClothTex) return cachedCtClothTex;
  if (team === 'T' && cachedTClothTex) return cachedTClothTex;

  const [c, ctx] = createCanvas(256, 256);
  ctx.fillStyle = team === 'CT' ? '#23384e' : '#655139';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle digital/splinter tactical camo blotches
  const patches = team === 'CT'
    ? ['#1b2b3d', '#2e4964', '#162331']
    : ['#4d3c28', '#7a6244', '#3f3426'];
  for (let i = 0; i < 64; i++) {
    ctx.fillStyle = patches[i % patches.length];
    const x = (i * 71) % 240;
    const y = (i * 113) % 240;
    const w = 22 + ((i * 17) % 36);
    const h = 14 + ((i * 23) % 28);
    ctx.fillRect(x, y, w, h);
  }

  // Ripstop grid weave
  ctx.strokeStyle = 'rgba(255,255,255,0.045)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 256; i += 8) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  if (team === 'CT') cachedCtClothTex = tex;
  else cachedTClothTex = tex;
  return tex;
}

export function getKevlarBumpTexture(): THREE.CanvasTexture {
  if (cachedKevlarBumpTex) return cachedKevlarBumpTex;
  const [c, ctx] = createCanvas(128, 128);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 6) {
    for (let x = 0; x < 128; x += 6) {
      ctx.fillStyle = ((x + y) / 6) % 2 === 0 ? '#a8a8a8' : '#565656';
      ctx.fillRect(x, y, 5, 5);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  cachedKevlarBumpTex = tex;
  return tex;
}

export function getWatchDialTexture(): THREE.CanvasTexture {
  if (cachedWatchDialTex) return cachedWatchDialTex;
  const [c, ctx] = createCanvas(128, 128);
  ctx.fillStyle = '#090d14';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('14:02', 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedWatchDialTex = tex;
  return tex;
}

export function getWeaponSkinTexture(skinId: string): THREE.CanvasTexture | null {
  const spec = WEAPON_SKINS[skinId];
  if (!spec) return null;
  const cached = skinTextureCache.get(skinId);
  if (cached) return cached;

  const [c, ctx] = createCanvas(512, 256);
  ctx.fillStyle = spec.primaryHex;
  ctx.fillRect(0, 0, 512, 256);

  if (spec.pattern === 'asiimov') {
    // Crisp white/graphite/orange angular geometry
    ctx.fillStyle = spec.secondaryHex;
    ctx.beginPath();
    ctx.moveTo(0, 175);
    ctx.lineTo(260, 140);
    ctx.lineTo(340, 256);
    ctx.lineTo(0, 256);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = spec.accentHex;
    ctx.beginPath();
    ctx.moveTo(70, 0);
    ctx.lineTo(150, 0);
    ctx.lineTo(255, 256);
    ctx.lineTo(185, 256);
    ctx.closePath();
    ctx.fill();

    ctx.fillRect(310, 28, 140, 24);
    ctx.fillRect(350, 66, 90, 12);
    ctx.fillStyle = spec.secondaryHex;
    ctx.fillRect(310, 56, 170, 8);
  } else if (spec.pattern === 'redline') {
    // Carbon fiber weave + sharp crimson racing pinstripes
    for (let y = 0; y < 256; y += 8) {
      for (let x = 0; x < 512; x += 8) {
        ctx.fillStyle = ((x + y) / 8) % 2 === 0 ? '#18181d' : '#26262e';
        ctx.fillRect(x, y, 7, 7);
      }
    }
    ctx.fillStyle = spec.accentHex;
    ctx.fillRect(0, 108, 512, 10);
    ctx.fillRect(0, 124, 512, 4);
    ctx.beginPath();
    ctx.moveTo(310, 0);
    ctx.lineTo(352, 0);
    ctx.lineTo(250, 256);
    ctx.lineTo(212, 256);
    ctx.closePath();
    ctx.fill();
  } else if (spec.pattern === 'vulcan') {
    ctx.fillStyle = spec.secondaryHex;
    ctx.fillRect(0, 140, 512, 116);
    ctx.fillStyle = spec.accentHex;
    for (let x = 20; x < 500; x += 90) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 48, 0);
      ctx.lineTo(x + 18, 150);
      ctx.lineTo(x - 16, 150);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 134, 512, 8);
  } else if (spec.pattern === 'fade' || spec.pattern === 'doppler') {
    const grad = ctx.createLinearGradient(0, 0, 512, 256);
    grad.addColorStop(0, spec.primaryHex);
    grad.addColorStop(0.52, spec.secondaryHex);
    grad.addColorStop(1, spec.accentHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);
    if (spec.pattern === 'doppler') {
      for (let i = 0; i < 14; i++) {
        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(i * 46, 128 + Math.sin(i) * 48, 68, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  } else if (spec.pattern === 'dragon_lore') {
    const gold = ctx.createLinearGradient(0, 0, 512, 0);
    gold.addColorStop(0, '#78350f');
    gold.addColorStop(0.35, '#eab308');
    gold.addColorStop(0.7, '#ca8a04');
    gold.addColorStop(1, '#451a03');
    ctx.fillStyle = gold;
    ctx.fillRect(0, 0, 512, 256);
    // Stylized dragon flame & Celtic border filigree
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 6;
    for (let x = 24; x < 488; x += 48) {
      ctx.strokeRect(x, 16, 32, 224);
    }
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.moveTo(110, 160);
    ctx.bezierCurveTo(180, 40, 290, 210, 420, 95);
    ctx.lineTo(395, 165);
    ctx.bezierCurveTo(270, 240, 175, 110, 110, 160);
    ctx.closePath();
    ctx.fill();
  } else if (spec.pattern === 'hyper_beast' || spec.pattern === 'neon_rider') {
    const grad = ctx.createLinearGradient(0, 0, 512, 256);
    grad.addColorStop(0, spec.primaryHex);
    grad.addColorStop(0.6, spec.secondaryHex);
    grad.addColorStop(1, spec.accentHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = i % 2 === 0 ? spec.accentHex : spec.secondaryHex;
      ctx.beginPath();
      ctx.moveTo((i * 41) % 512, 0);
      ctx.lineTo(((i * 41 + 65) % 512), 128);
      ctx.lineTo(((i * 41 + 18) % 512), 256);
      ctx.closePath();
      ctx.fill();
    }
  } else if (spec.pattern === 'printstream') {
    // Clean pearl white + matte black blocks + subtle holographic bar & X marks
    ctx.fillStyle = spec.secondaryHex;
    ctx.fillRect(0, 168, 512, 88);
    ctx.fillRect(360, 0, 152, 90);
    const holo = ctx.createLinearGradient(40, 0, 320, 120);
    holo.addColorStop(0, 'rgba(56,189,248,0.28)');
    holo.addColorStop(0.5, 'rgba(236,72,153,0.28)');
    holo.addColorStop(1, 'rgba(168,85,247,0.28)');
    ctx.fillStyle = holo;
    ctx.fillRect(40, 74, 280, 34);
    ctx.strokeStyle = spec.secondaryHex;
    ctx.lineWidth = 7;
    for (const xx of [80, 195, 290]) {
      ctx.beginPath();
      ctx.moveTo(xx - 12, 34);
      ctx.lineTo(xx + 12, 58);
      ctx.moveTo(xx + 12, 34);
      ctx.lineTo(xx - 12, 58);
      ctx.stroke();
    }
  } else if (spec.pattern === 'crimson_web') {
    const bg = ctx.createRadialGradient(256, 128, 20, 256, 128, 260);
    bg.addColorStop(0, '#dc2626');
    bg.addColorStop(1, '#450a0a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 3;
    for (let r = 36; r <= 220; r += 36) {
      ctx.beginPath();
      ctx.arc(220, 128, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let a = 0; a < 10; a++) {
      const ang = (a / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(220, 128);
      ctx.lineTo(220 + Math.cos(ang) * 260, 128 + Math.sin(ang) * 260);
      ctx.stroke();
    }
  } else if (spec.pattern === 'blaze') {
    ctx.fillStyle = spec.primaryHex;
    ctx.fillRect(0, 0, 512, 256);
    const fire = ctx.createLinearGradient(320, 0, 512, 256);
    fire.addColorStop(0, 'rgba(249,115,22,0)');
    fire.addColorStop(0.45, spec.secondaryHex);
    fire.addColorStop(1, spec.accentHex);
    ctx.fillStyle = fire;
    ctx.fillRect(260, 0, 252, 256);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  skinTextureCache.set(skinId, tex);
  return tex;
}

export function createMaterialPalette(renderer: THREE.WebGLRenderer): MaterialPalette {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const skyTex = makeSkyDomeTexture();
  const sandTex = makeSandstoneTexture(maxAniso);
  const floorTex = makeFloorTexture(maxAniso);
  const woodTex = makeWoodCrateTexture(maxAniso);
  const woodDoorTex = makeWoodDoorTexture(maxAniso);
  const concreteTex = makeConcreteTexture(maxAniso);
  const metalTex = makeMetalContainerTexture(maxAniso);
  const tarpWarmTex = makeFabricTexture('#9e3c2b', '#c78b59', maxAniso);
  const tarpCoolTex = makeFabricTexture('#35566e', '#d6c4a5', maxAniso);
  const decalATex = makeSiteDecalTexture('A', maxAniso);
  const decalBTex = makeSiteDecalTexture('B', maxAniso);
  const signATex = makeWallSignTexture('A  →', maxAniso);
  const signBTex = makeWallSignTexture('←  B', maxAniso);
  const wallAoTex = makeWallAoTexture();
  const shadowTex = makeContactShadowTexture();

  const sandstone = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: sandTex.map,
    bumpMap: sandTex.bump,
    bumpScale: 0.055,
    roughnessMap: sandTex.roughness,
    roughness: 0.9,
    metalness: 0.02,
  });

  const sandFloor = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: floorTex.map,
    bumpMap: floorTex.bump,
    bumpScale: 0.04,
    roughnessMap: floorTex.roughness,
    roughness: 0.92,
    metalness: 0.0,
  });

  const concrete = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: concreteTex.map,
    bumpMap: concreteTex.bump,
    bumpScale: 0.035,
    roughness: 0.85,
    metalness: 0.06,
  });

  const wood = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: woodTex.map,
    bumpMap: woodTex.bump,
    bumpScale: 0.06,
    roughness: 0.76,
    metalness: 0.05,
  });

  const woodDoor = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: woodDoorTex.map,
    bumpMap: woodDoorTex.bump,
    bumpScale: 0.06,
    roughness: 0.8,
    metalness: 0.04,
  });

  const metal = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: metalTex.map,
    bumpMap: metalTex.bump,
    bumpScale: 0.055,
    roughness: 0.4,
    metalness: 0.68,
  });

  const skyDome = new THREE.MeshBasicMaterial({
    map: skyTex,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });

  const tarpWarm = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tarpWarmTex,
    roughness: 0.88,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const tarpCool = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tarpCoolTex,
    roughness: 0.88,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const siteDecalA = new THREE.MeshBasicMaterial({
    map: decalATex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const siteDecalB = new THREE.MeshBasicMaterial({
    map: decalBTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const signA = new THREE.MeshBasicMaterial({
    map: signATex,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const signB = new THREE.MeshBasicMaterial({
    map: signBTex,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const wallAo = new THREE.MeshBasicMaterial({
    map: wallAoTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const contactShadow = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
  });

  const allMaterials = [
    sandstone,
    sandFloor,
    concrete,
    wood,
    woodDoor,
    metal,
    skyDome,
    tarpWarm,
    tarpCool,
    siteDecalA,
    siteDecalB,
    signA,
    signB,
    wallAo,
    contactShadow,
  ];
  const allTextures = [
    skyTex,
    sandTex.map,
    sandTex.bump,
    sandTex.roughness,
    floorTex.map,
    floorTex.bump,
    floorTex.roughness,
    woodTex.map,
    woodTex.bump,
    woodDoorTex.map,
    woodDoorTex.bump,
    concreteTex.map,
    concreteTex.bump,
    metalTex.map,
    metalTex.bump,
    tarpWarmTex,
    tarpCoolTex,
    decalATex,
    decalBTex,
    signATex,
    signBTex,
    wallAoTex,
    shadowTex,
  ];

  return {
    sandstone,
    sandFloor,
    concrete,
    wood,
    woodDoor,
    metal,
    skyDome,
    tarpWarm,
    tarpCool,
    siteDecalA,
    siteDecalB,
    signA,
    signB,
    wallAo,
    contactShadow,
    dispose: () => {
      allMaterials.forEach((m) => m.dispose());
      allTextures.forEach((t) => t.dispose());
    },
  };
}
