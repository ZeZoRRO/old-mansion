import * as THREE from 'three';

export interface MansionMaterials {
  woodFloor: THREE.MeshStandardMaterial;
  tileFloor: THREE.MeshStandardMaterial;
  bathTileFloor: THREE.MeshStandardMaterial;
  stoneExterior: THREE.MeshStandardMaterial;
  wallPlaster: THREE.MeshStandardMaterial;
  wallUpper: THREE.MeshStandardMaterial;
  wallKitchen: THREE.MeshStandardMaterial;
  ceilingDark: THREE.MeshStandardMaterial;
  carpetRed: THREE.MeshStandardMaterial;
  carpetBlue: THREE.MeshStandardMaterial;
  darkWood: THREE.MeshStandardMaterial;
  lightWood: THREE.MeshStandardMaterial;
  doorWood: THREE.MeshStandardMaterial;
  tarnishedBrass: THREE.MeshStandardMaterial;
  ironMetal: THREE.MeshStandardMaterial;
  porcelain: THREE.MeshStandardMaterial;
  fabricRed: THREE.MeshStandardMaterial;
  fabricBlue: THREE.MeshStandardMaterial;
  fabricGreen: THREE.MeshStandardMaterial;
  pillowWhite: THREE.MeshStandardMaterial;
  foliageDark: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  paintings: THREE.MeshStandardMaterial[];
  cobweb: THREE.MeshStandardMaterial;
  groundNight: THREE.MeshStandardMaterial;
}

function makePixelCanvas(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  draw(ctx, size);
  return c;
}

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAniso: number,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = Math.min(8, maxAniso);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createWoodPlankCanvas(baseHex: [number, number, number], seed: number): HTMLCanvasElement {
  const rand = seededRand(seed);
  return makePixelCanvas(64, (ctx, s) => {
    const plankW = 16;
    for (let px = 0; px < s; px += plankW) {
      const shade = (rand() - 0.5) * 18;
      const offset = Math.floor(rand() * 32);
      for (let y = 0; y < s; y++) {
        for (let x = px; x < px + plankW; x++) {
          const isSeamX = x === px;
          const isSeamY = (y + offset) % 32 === 0;
          const grain = Math.sin((y + x * 0.4) * 0.45) * 6 + (rand() - 0.5) * 10;
          const delta = isSeamX || isSeamY ? -28 : shade + grain;
          const r = Math.max(8, Math.min(255, baseHex[0] + delta));
          const g = Math.max(8, Math.min(255, baseHex[1] + delta * 0.9));
          const b = Math.max(8, Math.min(255, baseHex[2] + delta * 0.8));
          ctx.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  });
}

function createTileCanvas(
  c1: [number, number, number],
  c2: [number, number, number],
  grout: [number, number, number],
  seed: number
): HTMLCanvasElement {
  const rand = seededRand(seed);
  return makePixelCanvas(64, (ctx, s) => {
    const tile = 16;
    for (let ty = 0; ty < 4; ty++) {
      for (let tx = 0; tx < 4; tx++) {
        const base = (tx + ty) % 2 === 0 ? c1 : c2;
        const grime = (rand() - 0.5) * 14;
        for (let y = 0; y < tile; y++) {
          for (let x = 0; x < tile; x++) {
            const isGrout = x === 0 || y === 0;
            const n = (rand() - 0.5) * 10 + grime;
            const col = isGrout
              ? grout
              : [
                  Math.max(10, Math.min(255, base[0] + n)),
                  Math.max(10, Math.min(255, base[1] + n)),
                  Math.max(10, Math.min(255, base[2] + n)),
                ];
            ctx.fillStyle = `rgb(${col[0] | 0},${col[1] | 0},${col[2] | 0})`;
            ctx.fillRect(tx * tile + x, ty * tile + y, 1, 1);
          }
        }
      }
    }
  });
}

function createStoneBrickCanvas(seed: number): HTMLCanvasElement {
  const rand = seededRand(seed);
  return makePixelCanvas(64, (ctx, s) => {
    const rowH = 16;
    const brickW = 32;
    for (let row = 0; row < s / rowH; row++) {
      const shift = (row % 2) * 16;
      for (let y = row * rowH; y < (row + 1) * rowH; y++) {
        for (let x = 0; x < s; x++) {
          const bx = (x + shift) % brickW;
          const by = y % rowH;
          const isMortar = bx === 0 || by === 0;
          const brickNoise = ((Math.floor((x + shift) / brickW) * 19 + row * 37) % 23) - 11;
          const n = (rand() - 0.5) * 12;
          const moss = rand() < 0.06 ? 14 : 0;
          if (isMortar) {
            ctx.fillStyle = `rgb(24,26,30)`;
          } else {
            const v = 56 + brickNoise + n;
            ctx.fillStyle = `rgb(${(v * 0.92) | 0},${(v + moss) | 0},${(v * 1.06) | 0})`;
          }
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  });
}

function createWallpaperCanvas(
  wallRgb: [number, number, number],
  stripeRgb: [number, number, number],
  seed: number
): HTMLCanvasElement {
  const rand = seededRand(seed);
  return makePixelCanvas(64, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      const isWainscot = y > 44;
      const isRail = y === 44 || y === 43;
      for (let x = 0; x < s; x++) {
        const noise = (rand() - 0.5) * 10;
        const damp = y < 12 || y > 54 ? -12 : 0;
        let r = wallRgb[0];
        let g = wallRgb[1];
        let b = wallRgb[2];
        if (isRail) {
          r = 40;
          g = 28;
          b = 22;
        } else if (isWainscot) {
          const panel = x % 16 === 0 ? -10 : 0;
          r = 54 + panel;
          g = 38 + panel;
          b = 30 + panel;
        } else if (x % 8 === 3 || x % 8 === 4) {
          r = stripeRgb[0];
          g = stripeRgb[1];
          b = stripeRgb[2];
        }
        ctx.fillStyle = `rgb(${Math.max(6, (r + noise + damp) | 0)},${Math.max(6, (g + noise + damp) | 0)},${Math.max(6, (b + noise + damp) | 0)})`;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
}

function createRugCanvas(primaryHex: string, borderHex: string, motifHex: string): HTMLCanvasElement {
  return makePixelCanvas(64, (ctx, s) => {
    ctx.fillStyle = primaryHex;
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, s - 8, s - 8);
    ctx.strokeStyle = motifHex;
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, s - 20, s - 20);
    ctx.fillStyle = motifHex;
    ctx.fillRect(28, 28, 8, 8);
    ctx.fillStyle = borderHex;
    ctx.fillRect(30, 30, 4, 4);
    const rand = seededRand(99);
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.05)';
      ctx.fillRect((rand() * s) | 0, (rand() * s) | 0, 1, 1);
    }
  });
}

function createPaintingTexture(variant: number, maxAniso: number): THREE.CanvasTexture {
  const c = makePixelCanvas(48, (ctx, s) => {
    ctx.fillStyle = '#18141a';
    ctx.fillRect(0, 0, s, s);
    if (variant === 0) {
      // Matsuda Family Silhouette
      ctx.fillStyle = '#2c2233';
      ctx.fillRect(4, 4, s - 8, s - 8);
      ctx.fillStyle = '#100c14';
      ctx.fillRect(10, 16, 8, 24);
      ctx.fillRect(28, 18, 8, 22);
      ctx.fillStyle = '#a855f7';
      ctx.fillRect(21, 26, 6, 12);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(22, 28, 1, 1);
      ctx.fillRect(25, 28, 1, 1);
    } else if (variant === 1) {
      // Mt. Pyre Moon
      ctx.fillStyle = '#121826';
      ctx.fillRect(4, 4, s - 8, s - 8);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(30, 8, 8, 8);
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(4, 44);
      ctx.lineTo(22, 18);
      ctx.lineTo(44, 44);
      ctx.fill();
    } else {
      // Zipper Doll Portrait
      ctx.fillStyle = '#241820';
      ctx.fillRect(4, 4, s - 8, s - 8);
      ctx.fillStyle = '#4c1d95';
      ctx.fillRect(17, 14, 14, 16);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(19, 19, 3, 2);
      ctx.fillRect(26, 19, 3, 2);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(19, 25, 10, 2);
    }
    ctx.strokeStyle = '#5c4328';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, s - 4, s - 4);
  });
  return configureTexture(c, 1, 1, maxAniso, true);
}

function createCobwebTexture(): THREE.CanvasTexture {
  const c = makePixelCanvas(32, (ctx, s) => {
    ctx.clearRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(220,225,235,0.55)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= s; i += 8) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(s, i);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(i, s);
      ctx.stroke();
    }
    for (let r = 6; r <= 28; r += 7) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI / 2);
      ctx.stroke();
    }
  });
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMansionMaterials(renderer: THREE.WebGLRenderer): MansionMaterials {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const woodTex = configureTexture(createWoodPlankCanvas([76, 52, 36], 11), 4, 4, maxAniso);
  const darkWoodTex = configureTexture(createWoodPlankCanvas([54, 34, 24], 22), 2, 2, maxAniso);
  const lightWoodTex = configureTexture(createWoodPlankCanvas([108, 76, 50], 33), 2, 2, maxAniso);
  const tileTex = configureTexture(
    createTileCanvas([118, 112, 102], [104, 98, 90], [45, 42, 40], 44),
    4,
    3,
    maxAniso
  );
  const bathTileTex = configureTexture(
    createTileCanvas([98, 128, 148], [134, 148, 158], [42, 52, 62], 55),
    3,
    3,
    maxAniso
  );
  const stoneTex = configureTexture(createStoneBrickCanvas(66), 3, 2, maxAniso);
  const wallLowerTex = configureTexture(
    createWallpaperCanvas([66, 62, 70], [54, 50, 58], 77),
    3,
    1,
    maxAniso
  );
  const wallUpperTex = configureTexture(
    createWallpaperCanvas([60, 54, 66], [48, 42, 54], 88),
    3,
    1,
    maxAniso
  );
  const wallKitchenTex = configureTexture(
    createTileCanvas([94, 98, 96], [82, 86, 84], [38, 42, 40], 99),
    3,
    2,
    maxAniso
  );
  const ceilingTex = configureTexture(createWoodPlankCanvas([36, 28, 24], 101), 4, 4, maxAniso);
  const carpetRedTex = configureTexture(
    createRugCanvas('#611a24', '#9e763a', '#3d0e14'),
    1,
    1,
    maxAniso
  );
  const carpetBlueTex = configureTexture(
    createRugCanvas('#1e2d4f', '#8f7545', '#131d36'),
    1,
    1,
    maxAniso
  );

  const groundCanvas = makePixelCanvas(64, (ctx, s) => {
    const rand = seededRand(202);
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const g = 18 + ((rand() * 14) | 0);
        ctx.fillStyle = `rgb(${(g * 0.7) | 0},${g},${(g * 0.75) | 0})`;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  const groundTex = configureTexture(groundCanvas, 20, 20, maxAniso);

  return {
    woodFloor: new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.84, metalness: 0.04 }),
    tileFloor: new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.68, metalness: 0.06 }),
    bathTileFloor: new THREE.MeshStandardMaterial({
      map: bathTileTex,
      roughness: 0.42,
      metalness: 0.1,
    }),
    stoneExterior: new THREE.MeshStandardMaterial({
      map: stoneTex,
      roughness: 0.9,
      metalness: 0.05,
    }),
    wallPlaster: new THREE.MeshStandardMaterial({
      map: wallLowerTex,
      roughness: 0.88,
      metalness: 0.02,
    }),
    wallUpper: new THREE.MeshStandardMaterial({
      map: wallUpperTex,
      roughness: 0.88,
      metalness: 0.02,
    }),
    wallKitchen: new THREE.MeshStandardMaterial({
      map: wallKitchenTex,
      roughness: 0.55,
      metalness: 0.08,
    }),
    ceilingDark: new THREE.MeshStandardMaterial({
      map: ceilingTex,
      roughness: 0.92,
      metalness: 0.02,
    }),
    carpetRed: new THREE.MeshStandardMaterial({
      map: carpetRedTex,
      roughness: 0.96,
      metalness: 0.0,
    }),
    carpetBlue: new THREE.MeshStandardMaterial({
      map: carpetBlueTex,
      roughness: 0.96,
      metalness: 0.0,
    }),
    darkWood: new THREE.MeshStandardMaterial({
      map: darkWoodTex,
      roughness: 0.72,
      metalness: 0.05,
    }),
    lightWood: new THREE.MeshStandardMaterial({
      map: lightWoodTex,
      roughness: 0.76,
      metalness: 0.04,
    }),
    doorWood: new THREE.MeshStandardMaterial({
      map: darkWoodTex,
      color: 0x9b7a62,
      roughness: 0.68,
      metalness: 0.06,
    }),
    tarnishedBrass: new THREE.MeshStandardMaterial({
      color: 0xb89548,
      roughness: 0.34,
      metalness: 0.86,
    }),
    ironMetal: new THREE.MeshStandardMaterial({
      color: 0x3b4048,
      roughness: 0.48,
      metalness: 0.8,
    }),
    porcelain: new THREE.MeshStandardMaterial({
      color: 0xc9ced4,
      roughness: 0.32,
      metalness: 0.08,
    }),
    fabricRed: new THREE.MeshStandardMaterial({ color: 0x73202a, roughness: 0.92, metalness: 0.0 }),
    fabricBlue: new THREE.MeshStandardMaterial({ color: 0x263c66, roughness: 0.92, metalness: 0.0 }),
    fabricGreen: new THREE.MeshStandardMaterial({
      color: 0x2f5e44,
      roughness: 0.92,
      metalness: 0.0,
    }),
    pillowWhite: new THREE.MeshStandardMaterial({
      color: 0xcfd3d9,
      roughness: 0.9,
      metalness: 0.0,
    }),
    foliageDark: new THREE.MeshStandardMaterial({
      color: 0x213b25,
      roughness: 0.94,
      metalness: 0.0,
    }),
    windowGlass: new THREE.MeshPhysicalMaterial({
      color: 0x5c7a99,
      roughness: 0.15,
      metalness: 0.1,
      transparent: true,
      opacity: 0.35,
      emissive: 0x112034,
      emissiveIntensity: 0.45,
    }),
    paintings: [
      new THREE.MeshStandardMaterial({
        map: createPaintingTexture(0, maxAniso),
        roughness: 0.65,
      }),
      new THREE.MeshStandardMaterial({
        map: createPaintingTexture(1, maxAniso),
        roughness: 0.65,
      }),
      new THREE.MeshStandardMaterial({
        map: createPaintingTexture(2, maxAniso),
        roughness: 0.65,
      }),
    ],
    cobweb: new THREE.MeshStandardMaterial({
      map: createCobwebTexture(),
      transparent: true,
      alphaTest: 0.15,
      side: THREE.DoubleSide,
      roughness: 0.95,
      depthWrite: false,
    }),
    groundNight: new THREE.MeshStandardMaterial({
      map: groundTex,
      roughness: 0.96,
      metalness: 0.0,
    }),
  };
}
