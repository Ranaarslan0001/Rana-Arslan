import * as THREE from 'three';

export interface GaliTextures {
  roadAlbedo: THREE.CanvasTexture;
  roadBump: THREE.CanvasTexture;
  facadeWarm: THREE.CanvasTexture;
  facadeMint: THREE.CanvasTexture;
  facadeSky: THREE.CanvasTexture;
  awningStripe: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function configureColorTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createRoadTextures(maxAnisotropy: number) {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Sunlit neighborhood asphalt base
  ctx.fillStyle = '#3b4252';
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, size, size);

  // Subtle aggregate grain & cobblestone side strips
  for (let i = 0; i < 2400; i++) {
    const x = (i * 73) % size;
    const y = (i * 137) % size;
    const r = 1 + (i % 3);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(15,23,42,0.08)';
    ctx.fillRect(x, y, r, r);

    bCtx.fillStyle = i % 2 === 0 ? '#888888' : '#585858';
    bCtx.fillRect(x, y, r, r);
  }

  // Sidewalk brick curbs on left & right 11%
  const curbW = Math.floor(size * 0.11);
  ctx.fillStyle = '#d97757';
  ctx.fillRect(0, 0, curbW, size);
  ctx.fillRect(size - curbW, 0, curbW, size);

  // Curb edge highlight
  ctx.fillStyle = '#f3e5d0';
  ctx.fillRect(curbW - 8, 0, 8, size);
  ctx.fillRect(size - curbW, 0, 8, size);

  // Brick joints on curbs
  ctx.fillStyle = 'rgba(70,30,20,0.28)';
  bCtx.fillStyle = '#404040';
  for (let y = 0; y < size; y += 32) {
    ctx.fillRect(0, y, curbW - 8, 3);
    ctx.fillRect(size - curbW + 8, y, curbW - 8, 3);
    bCtx.fillRect(0, y, curbW, 3);
    bCtx.fillRect(size - curbW, y, curbW, 3);
  }

  // Painted lane dividers (2 dashed white/marigold lines separating 3 lanes)
  const lane1X = Math.floor(size * 0.37);
  const lane2X = Math.floor(size * 0.63);
  ctx.fillStyle = '#f8fafc';
  for (let y = 18; y < size; y += 64) {
    ctx.fillRect(lane1X - 4, y, 8, 34);
    ctx.fillRect(lane2X - 4, y, 8, 34);
  }

  const roadAlbedo = configureColorTexture(colorCanvas, 1, 6, maxAnisotropy);
  const roadBump = new THREE.CanvasTexture(bumpCanvas);
  roadBump.wrapS = THREE.RepeatWrapping;
  roadBump.wrapT = THREE.RepeatWrapping;
  roadBump.repeat.set(1, 6);
  roadBump.anisotropy = maxAnisotropy;
  roadBump.needsUpdate = true;

  return { roadAlbedo, roadBump };
}

function createFacadeTexture(baseHex: string, trimHex: string, maxAnisotropy: number) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle plaster variation
  for (let i = 0; i < 420; i++) {
    const x = (i * 53) % size;
    const y = (i * 97) % size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect(x, y, 6, 4);
  }

  // Horizontal decorative cornice band
  ctx.fillStyle = trimHex;
  ctx.fillRect(0, 0, size, 16);
  ctx.fillRect(0, 122, size, 12);

  // Warm recessed arched/wooden windows (2x2 grid)
  const cols = [36, 152];
  const rows = [34, 154];
  for (const ry of rows) {
    for (const cx of cols) {
      // Frame
      ctx.fillStyle = '#fff7ed';
      ctx.fillRect(cx - 5, ry - 5, 78, 76);
      // Dark interior glass
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(cx + 4, ry + 4, 60, 58);
      // Warm interior glow reflection
      ctx.fillStyle = 'rgba(255, 210, 63, 0.25)';
      ctx.fillRect(cx + 8, ry + 8, 22, 48);
      // Wooden shutter strips
      ctx.fillStyle = '#9a3412';
      ctx.fillRect(cx - 10, ry, 10, 66);
      ctx.fillRect(cx + 68, ry, 10, 66);
    }
  }

  return configureColorTexture(canvas, 1, 1, maxAnisotropy);
}

function createAwningTexture(maxAnisotropy: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const stripes = ['#ff5a36', '#fff7ed', '#0ea5e9', '#fff7ed'];
  const stripeW = canvas.width / 8;
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = stripes[i % stripes.length];
    ctx.fillRect(i * stripeW, 0, stripeW, canvas.height);
  }
  // Scallop shadow along bottom edge
  ctx.fillStyle = 'rgba(20, 30, 60, 0.16)';
  ctx.fillRect(0, canvas.height - 14, canvas.width, 14);

  return configureColorTexture(canvas, 1, 1, maxAnisotropy);
}

function createContactShadowTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 8, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.58)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.25)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createGaliTextures(renderer: THREE.WebGLRenderer): GaliTextures {
  const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const { roadAlbedo, roadBump } = createRoadTextures(maxAnisotropy);
  const facadeWarm = createFacadeTexture('#f4c095', '#e07a5f', maxAnisotropy);
  const facadeMint = createFacadeTexture('#b8e0d2', '#4ea8de', maxAnisotropy);
  const facadeSky = createFacadeTexture('#fde2a7', '#e76f51', maxAnisotropy);
  const awningStripe = createAwningTexture(maxAnisotropy);
  const contactShadow = createContactShadowTexture();

  return {
    roadAlbedo,
    roadBump,
    facadeWarm,
    facadeMint,
    facadeSky,
    awningStripe,
    contactShadow,
    dispose: () => {
      roadAlbedo.dispose();
      roadBump.dispose();
      facadeWarm.dispose();
      facadeMint.dispose();
      facadeSky.dispose();
      awningStripe.dispose();
      contactShadow.dispose();
    },
  };
}
