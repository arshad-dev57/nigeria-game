import * as THREE from 'three';

export interface GameTextureSet {
  templeColor: THREE.CanvasTexture;
  templeBump: THREE.CanvasTexture;
  jungleColor: THREE.CanvasTexture;
  jungleBump: THREE.CanvasTexture;
  bridgeColor: THREE.CanvasTexture;
  bridgeBump: THREE.CanvasTexture;
  undergroundColor: THREE.CanvasTexture;
  undergroundBump: THREE.CanvasTexture;
  passageColor: THREE.CanvasTexture;
  passageBump: THREE.CanvasTexture;
  hazardStoneColor: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function hash2d(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function drawSandstoneFlagstones(anisotropy: number): { color: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 512;
  const [cCanvas, cCtx] = makeCanvas(size, size);
  const [bCanvas, bCtx] = makeCanvas(size, size);

  cCtx.fillStyle = '#4e4637';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#262626';
  bCtx.fillRect(0, 0, size, size);

  const rows = 4;
  const cols = 3;
  const rowH = size / rows;
  const colW = size / cols;
  const pad = 6;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset + pad;
      const y = r * rowH + pad;
      const w = colW - pad * 2;
      const h = rowH - pad * 2;
      const seed = hash2d(c + 10, r + 5);

      const tone = 172 + Math.floor(seed * 32);
      cCtx.fillStyle = `rgb(${tone}, ${Math.floor(tone * 0.87)}, ${Math.floor(tone * 0.64)})`;
      cCtx.fillRect(x, y, w, h);

      // Carved inner sun-temple border groove
      cCtx.strokeStyle = 'rgba(110, 82, 42, 0.35)';
      cCtx.lineWidth = 3;
      cCtx.strokeRect(x + 8, y + 8, w - 16, h - 16);

      cCtx.fillStyle = 'rgba(255, 240, 210, 0.2)';
      cCtx.fillRect(x, y, w, 5);
      cCtx.fillStyle = 'rgba(40, 28, 16, 0.24)';
      cCtx.fillRect(x, y + h - 5, w, 5);

      const bVal = 175 + Math.floor(seed * 55);
      bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bCtx.fillRect(x, y, w, h);

      if (seed > 0.6) {
        cCtx.fillStyle = 'rgba(67, 118, 54, 0.42)';
        cCtx.beginPath();
        cCtx.arc(x + w * (0.2 + seed * 0.4), y + h * 0.18, 16 + seed * 14, 0, Math.PI * 2);
        cCtx.fill();
      }
    }
  }

  for (const mx of [size * 0.333, size * 0.667]) {
    cCtx.fillStyle = 'rgba(235, 182, 76, 0.36)';
    cCtx.fillRect(mx - 3, 0, 6, size);
    bCtx.fillStyle = '#404040';
    bCtx.fillRect(mx - 3, 0, 6, size);
  }

  return {
    color: finalizeTexture(cCanvas, true, anisotropy, 1, 2),
    bump: finalizeTexture(bCanvas, false, anisotropy, 1, 2),
  };
}

function drawJungleCauseway(anisotropy: number): { color: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 512;
  const [cCanvas, cCtx] = makeCanvas(size, size);
  const [bCanvas, bCtx] = makeCanvas(size, size);

  cCtx.fillStyle = '#364924';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#404040';
  bCtx.fillRect(0, 0, size, size);

  const rows = 5;
  const cols = 3;
  const rowH = size / rows;
  const colW = size / cols;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const seed = hash2d(c + 22, r + 41);
      const x = c * colW + 14 + (seed - 0.5) * 8;
      const y = r * rowH + 8;
      const w = colW - 28;
      const h = rowH - 16;

      const gray = 128 + Math.floor(seed * 35);
      cCtx.fillStyle = `rgb(${gray}, ${gray - 4}, ${gray - 18})`;
      cCtx.fillRect(x, y, w, h);

      cCtx.fillStyle = 'rgba(92, 158, 60, 0.36)';
      cCtx.fillRect(x, y, w, 10);

      bCtx.fillStyle = '#d8d8d8';
      bCtx.fillRect(x, y, w, h);
    }
  }

  for (const mx of [size * 0.333, size * 0.667]) {
    cCtx.fillStyle = 'rgba(163, 230, 53, 0.25)';
    cCtx.fillRect(mx - 2, 0, 4, size);
  }

  return {
    color: finalizeTexture(cCanvas, true, anisotropy, 1, 2),
    bump: finalizeTexture(bCanvas, false, anisotropy, 1, 2),
  };
}

function drawTimberPlanks(anisotropy: number): { color: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 512;
  const [cCanvas, cCtx] = makeCanvas(size, size);
  const [bCanvas, bCtx] = makeCanvas(size, size);

  cCtx.fillStyle = '#28180f';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#181818';
  bCtx.fillRect(0, 0, size, size);

  const planks = 8;
  const plankH = size / planks;
  for (let i = 0; i < planks; i++) {
    const y = i * plankH + 4;
    const h = plankH - 8;
    const seed = hash2d(i, 19);

    const r = 122 + Math.floor(seed * 36);
    const g = 78 + Math.floor(seed * 24);
    const b = 44 + Math.floor(seed * 16);

    cCtx.fillStyle = `rgb(${r},${g},${b})`;
    cCtx.fillRect(0, y, size, h);

    const bVal = 170 + Math.floor(seed * 55);
    bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    bCtx.fillRect(0, y, size, h);

    for (let s = 0; s < 12; s++) {
      const sy = y + 4 + hash2d(i, s + 30) * (h - 8);
      cCtx.fillStyle = s % 2 === 0 ? 'rgba(42, 22, 10, 0.28)' : 'rgba(182, 128, 78, 0.16)';
      cCtx.fillRect(0, sy, size, 2);
    }

    for (const bx of [48, size * 0.333, size * 0.667, size - 48]) {
      cCtx.fillStyle = '#3b3733';
      cCtx.beginPath();
      cCtx.arc(bx, y + h * 0.5, 5, 0, Math.PI * 2);
      cCtx.fill();
    }
  }

  // Subtle rope/stringer lane guides for crisp mobile visibility
  for (const mx of [size * 0.333, size * 0.667]) {
    cCtx.fillStyle = 'rgba(251, 191, 36, 0.26)';
    cCtx.fillRect(mx - 3, 0, 6, size);
  }

  return {
    color: finalizeTexture(cCanvas, true, anisotropy, 1, 2),
    bump: finalizeTexture(bCanvas, false, anisotropy, 1, 2),
  };
}

function drawUndergroundCobbles(anisotropy: number): { color: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 512;
  const [cCanvas, cCtx] = makeCanvas(size, size);
  const [bCanvas, bCtx] = makeCanvas(size, size);

  cCtx.fillStyle = '#141d24';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#1a1a1a';
  bCtx.fillRect(0, 0, size, size);

  const rows = 6;
  const cols = 4;
  const rowH = size / rows;
  const colW = size / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.45);
    for (let c = -1; c <= cols; c++) {
      const seed = hash2d(c + 4, r + 9);
      const x = c * colW + offset + 5;
      const y = r * rowH + 5;
      const w = colW - 10;
      const h = rowH - 10;

      const base = 70 + Math.floor(seed * 34);
      cCtx.fillStyle = `rgb(${base - 8}, ${base + 8}, ${base + 18})`;
      cCtx.fillRect(x, y, w, h);

      cCtx.fillStyle = 'rgba(94, 234, 212, 0.16)';
      cCtx.fillRect(x, y, w, 4);

      const bv = 165 + Math.floor(seed * 65);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, y, w, h);
    }
  }

  for (const mx of [size * 0.333, size * 0.667]) {
    cCtx.fillStyle = 'rgba(45, 212, 191, 0.35)';
    cCtx.fillRect(mx - 3, 0, 6, size);
  }

  return {
    color: finalizeTexture(cCanvas, true, anisotropy, 1, 2),
    bump: finalizeTexture(bCanvas, false, anisotropy, 1, 2),
  };
}

function drawPassageFloor(anisotropy: number): { color: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 512;
  const [cCanvas, cCtx] = makeCanvas(size, size);
  const [bCanvas, bCtx] = makeCanvas(size, size);

  cCtx.fillStyle = '#241a15';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#222222';
  bCtx.fillRect(0, 0, size, size);

  const rows = 4;
  const cols = 3;
  const rowH = size / rows;
  const colW = size / cols;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const seed = hash2d(c + 31, r + 17);
      const x = c * colW + 8;
      const y = r * rowH + 8;
      const w = colW - 16;
      const h = rowH - 16;

      const base = 92 + Math.floor(seed * 26);
      cCtx.fillStyle = `rgb(${base + 14}, ${base}, ${base - 12})`;
      cCtx.fillRect(x, y, w, h);

      // Ornate carved bronze diamond motif in tile center
      cCtx.strokeStyle = 'rgba(245, 158, 11, 0.32)';
      cCtx.lineWidth = 3;
      cCtx.beginPath();
      cCtx.moveTo(x + w / 2, y + 14);
      cCtx.lineTo(x + w - 18, y + h / 2);
      cCtx.lineTo(x + w / 2, y + h - 14);
      cCtx.lineTo(x + 18, y + h / 2);
      cCtx.closePath();
      cCtx.stroke();

      const bv = 175 + Math.floor(seed * 50);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, y, w, h);
    }
  }

  for (const mx of [size * 0.333, size * 0.667]) {
    cCtx.fillStyle = 'rgba(251, 146, 60, 0.42)';
    cCtx.fillRect(mx - 3, 0, 6, size);
  }

  return {
    color: finalizeTexture(cCanvas, true, anisotropy, 1, 2),
    bump: finalizeTexture(bCanvas, false, anisotropy, 1, 2),
  };
}

function drawHazardStone(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);

  ctx.fillStyle = '#5e4c3d';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#f59e0b';
  for (let x = -size; x < size * 2; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 24, 0);
    ctx.lineTo(x + 24 - 64, size);
    ctx.lineTo(x - 64, size);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(26, 20, 16, 0.72)';
  ctx.fillRect(0, 0, size, 32);
  ctx.fillRect(0, size - 32, size, 32);

  return finalizeTexture(canvas, true, anisotropy, 1, 1);
}

function drawContactShadow(): THREE.CanvasTexture {
  const size = 128;
  const [canvas, ctx] = makeCanvas(size, size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(6, 10, 8, 0.72)');
  grad.addColorStop(0.55, 'rgba(6, 10, 8, 0.32)');
  grad.addColorStop(1, 'rgba(6, 10, 8, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createGameTextures(anisotropy: number): GameTextureSet {
  const temple = drawSandstoneFlagstones(anisotropy);
  const jungle = drawJungleCauseway(anisotropy);
  const bridge = drawTimberPlanks(anisotropy);
  const underground = drawUndergroundCobbles(anisotropy);
  const passage = drawPassageFloor(anisotropy);
  const hazardStoneColor = drawHazardStone(anisotropy);
  const contactShadow = drawContactShadow();

  return {
    templeColor: temple.color,
    templeBump: temple.bump,
    jungleColor: jungle.color,
    jungleBump: jungle.bump,
    bridgeColor: bridge.color,
    bridgeBump: bridge.bump,
    undergroundColor: underground.color,
    undergroundBump: underground.bump,
    passageColor: passage.color,
    passageBump: passage.bump,
    hazardStoneColor,
    contactShadow,
    dispose: () => {
      temple.color.dispose();
      temple.bump.dispose();
      jungle.color.dispose();
      jungle.bump.dispose();
      bridge.color.dispose();
      bridge.bump.dispose();
      underground.color.dispose();
      underground.bump.dispose();
      passage.color.dispose();
      passage.bump.dispose();
      hazardStoneColor.dispose();
      contactShadow.dispose();
    },
  };
}
