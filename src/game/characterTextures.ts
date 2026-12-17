import * as THREE from 'three';
import { CharacterId } from './types';

export interface CharacterFaceSpec {
  skinHex: string;
  shadowSkinHex: string;
  eyeColorHex: string;
  browColorHex: string;
  lipColorHex: string;
  frecklesOrMark?: 'blush' | 'scar' | 'visor' | 'paint';
}

const FACE_SPECS: Record<CharacterId, CharacterFaceSpec> = {
  kaelen: {
    skinHex: '#e2a984',
    shadowSkinHex: '#c68863',
    eyeColorHex: '#2563eb',
    browColorHex: '#4a2e1b',
    lipColorHex: '#b86b58',
    frecklesOrMark: 'scar',
  },
  aria: {
    skinHex: '#f6d2be',
    shadowSkinHex: '#dfaf95',
    eyeColorHex: '#14b8a6',
    browColorHex: '#94a3b8',
    lipColorHex: '#d9777f',
    frecklesOrMark: 'blush',
  },
  kenji: {
    skinHex: '#e9ba96',
    shadowSkinHex: '#cb9872',
    eyeColorHex: '#334155',
    browColorHex: '#1e1b18',
    lipColorHex: '#b56e5c',
  },
  lyra: {
    skinHex: '#f1c6ab',
    shadowSkinHex: '#d6a082',
    eyeColorHex: '#0284c7',
    browColorHex: '#7c2d12',
    lipColorHex: '#cc6f73',
    frecklesOrMark: 'blush',
  },
  zafir: {
    skinHex: '#c88c65',
    shadowSkinHex: '#a46945',
    eyeColorHex: '#d97706',
    browColorHex: '#18181b',
    lipColorHex: '#9c5a4a',
    frecklesOrMark: 'paint',
  },
  sora: {
    skinHex: '#f4d3c5',
    shadowSkinHex: '#d8ab9a',
    eyeColorHex: '#a855f7',
    browColorHex: '#4c1d95',
    lipColorHex: '#c9687d',
    frecklesOrMark: 'blush',
  },
};

function makeFaceCanvasTexture(spec: CharacterFaceSpec, anisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Base skin gradient (front of sphere UV sits around u = 0.25 or 0.5 depending on rotation;
  // we'll map SphereGeometry rotated so u=0.5 is dead-center front face!)
  ctx.fillStyle = spec.skinHex;
  ctx.fillRect(0, 0, w, h);

  // Subtle cheek/jaw warmth gradient
  const jawGrad = ctx.createLinearGradient(0, h * 0.45, 0, h * 0.88);
  jawGrad.addColorStop(0, 'rgba(0,0,0,0)');
  jawGrad.addColorStop(1, spec.shadowSkinHex);
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = jawGrad;
  ctx.fillRect(0, h * 0.45, w, h * 0.43);
  ctx.globalAlpha = 1;

  const cx = w * 0.5;
  const eyeY = h * 0.48;
  const eyeOffset = 46;

  // Cheek blush or subtle warrior mark
  if (spec.frecklesOrMark === 'blush') {
    for (const side of [-1, 1]) {
      const grad = ctx.createRadialGradient(
        cx + side * (eyeOffset + 8),
        eyeY + 34,
        2,
        cx + side * (eyeOffset + 8),
        eyeY + 34,
        28,
      );
      grad.addColorStop(0, 'rgba(244, 114, 128, 0.38)');
      grad.addColorStop(1, 'rgba(244, 114, 128, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx + side * (eyeOffset + 8), eyeY + 34, 28, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (spec.frecklesOrMark === 'scar') {
    ctx.strokeStyle = 'rgba(148, 76, 58, 0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx + eyeOffset + 12, eyeY - 14);
    ctx.lineTo(cx + eyeOffset + 22, eyeY + 24);
    ctx.stroke();
  } else if (spec.frecklesOrMark === 'paint') {
    ctx.fillStyle = 'rgba(185, 28, 28, 0.72)';
    for (const side of [-1, 1]) {
      ctx.fillRect(cx + side * (eyeOffset - 10) - 12, eyeY + 24, 24, 7);
    }
  }

  // Stylized Eyes (white sclera + colored iris + pupil + crisp specular highlight + upper lash)
  for (const side of [-1, 1]) {
    const ex = cx + side * eyeOffset;

    // Soft eyelid shadow
    ctx.fillStyle = spec.shadowSkinHex;
    ctx.beginPath();
    ctx.ellipse(ex, eyeY - 3, 24, 17, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sclera
    ctx.fillStyle = '#fafaf9';
    ctx.beginPath();
    ctx.ellipse(ex, eyeY, 21, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Iris
    ctx.fillStyle = spec.eyeColorHex;
    ctx.beginPath();
    ctx.arc(ex, eyeY + 1, 10.5, 0, Math.PI * 2);
    ctx.fill();

    // Pupil
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(ex, eyeY + 1.5, 5.2, 0, Math.PI * 2);
    ctx.fill();

    // Crisp specular catchlight
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 3.5, eyeY - 3, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex + 3.5, eyeY + 4, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Upper lash line
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(ex, eyeY, 22, 14, 0, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();

    // Expressive eyebrow
    ctx.strokeStyle = spec.browColorHex;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(ex - 20, eyeY - 22);
    ctx.quadraticCurveTo(ex, eyeY - 30, ex + 20, eyeY - 21);
    ctx.stroke();
  }

  // Subtle nose shadow & tip highlight
  ctx.fillStyle = spec.shadowSkinHex;
  ctx.beginPath();
  ctx.ellipse(cx, eyeY + 34, 7, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Confident mouth
  ctx.strokeStyle = spec.lipColorHex;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 17, eyeY + 56);
  ctx.quadraticCurveTo(cx, eyeY + 65, cx + 18, eyeY + 55);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function makeFabricTexture(
  baseHex: string,
  stripeHex: string,
  pattern: 'weave' | 'tech' | 'sash',
  anisotropy: number,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  if (pattern === 'weave') {
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let y = 0; y < size; y += 8) {
      ctx.fillRect(0, y, size, 2);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    for (let x = 0; x < size; x += 8) {
      ctx.fillRect(x, 0, 2, size);
    }
    // Seam stitching trim
    ctx.strokeStyle = stripeHex;
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(12, 12, size - 24, size - 24);
  } else if (pattern === 'tech') {
    ctx.strokeStyle = stripeHex;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 48);
    ctx.lineTo(size, 48);
    ctx.moveTo(0, size - 48);
    ctx.lineTo(size, size - 48);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    for (let i = 0; i < size; i += 16) {
      ctx.fillRect(i, 0, 3, size);
    }
  } else {
    // Diagonal trim border
    ctx.fillStyle = stripeHex;
    ctx.fillRect(0, size - 28, size, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let y = 0; y < size; y += 12) {
      ctx.fillRect(0, y, size, 3);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export interface CharacterTextureBundle {
  faces: Record<CharacterId, THREE.CanvasTexture>;
  fabrics: Record<CharacterId, THREE.CanvasTexture>;
  dispose: () => void;
}

export function createCharacterTextures(anisotropy: number): CharacterTextureBundle {
  const faces = {
    kaelen: makeFaceCanvasTexture(FACE_SPECS.kaelen, anisotropy),
    aria: makeFaceCanvasTexture(FACE_SPECS.aria, anisotropy),
    kenji: makeFaceCanvasTexture(FACE_SPECS.kenji, anisotropy),
    lyra: makeFaceCanvasTexture(FACE_SPECS.lyra, anisotropy),
    zafir: makeFaceCanvasTexture(FACE_SPECS.zafir, anisotropy),
    sora: makeFaceCanvasTexture(FACE_SPECS.sora, anisotropy),
  };

  const fabrics = {
    kaelen: makeFabricTexture('#0f766e', '#f59e0b', 'weave', anisotropy),
    aria: makeFabricTexture('#1e293b', '#2dd4bf', 'tech', anisotropy),
    kenji: makeFabricTexture('#1d4ed8', '#e2e8f0', 'sash', anisotropy),
    lyra: makeFabricTexture('#cbb188', '#2563eb', 'weave', anisotropy),
    zafir: makeFabricTexture('#991b1b', '#fbbf24', 'sash', anisotropy),
    sora: makeFabricTexture('#3b276b', '#f59e0b', 'tech', anisotropy),
  };

  return {
    faces,
    fabrics,
    dispose: () => {
      Object.values(faces).forEach((t) => t.dispose());
      Object.values(fabrics).forEach((t) => t.dispose());
    },
  };
}
