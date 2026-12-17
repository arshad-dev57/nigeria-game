import * as THREE from 'three';
import { CharacterTextureBundle } from './characterTextures';
import { CharacterId } from './types';

export type CharacterAnimState = 'idle' | 'run' | 'jump' | 'slide' | 'stumble' | 'fall';

interface CharacterSkeleton {
  root: THREE.Group;
  hips: THREE.Bone;
  spine: THREE.Bone;
  chest: THREE.Bone;
  neck: THREE.Bone;
  head: THREE.Bone;
  leftShoulder: THREE.Bone;
  leftUpperArm: THREE.Bone;
  leftForearm: THREE.Bone;
  leftHand: THREE.Bone;
  rightShoulder: THREE.Bone;
  rightUpperArm: THREE.Bone;
  rightForearm: THREE.Bone;
  rightHand: THREE.Bone;
  leftThigh: THREE.Bone;
  leftShin: THREE.Bone;
  leftFoot: THREE.Bone;
  rightThigh: THREE.Bone;
  rightShin: THREE.Bone;
  rightFoot: THREE.Bone;
  hairTail: THREE.Bone;
  sashTail: THREE.Bone;
}

interface CharacterStyleConfig {
  isFemale: boolean;
  skinColor: number;
  hairColor: number;
  hairAccent: number;
  topColor: number;
  innerShirtColor: number;
  pantsColor: number;
  shoeColor: number;
  soleColor: number;
  beltColor: number;
  metalColor: number;
  sashColor: number;
}

const STYLE_CONFIGS: Record<CharacterId, CharacterStyleConfig> = {
  kaelen: {
    isFemale: false,
    skinColor: 0xe2a984,
    hairColor: 0x4a2c18,
    hairAccent: 0xf59e0b,
    topColor: 0x0f766e,
    innerShirtColor: 0x1e293b,
    pantsColor: 0x574c3a,
    shoeColor: 0x3b2314,
    soleColor: 0xd6d3d1,
    beltColor: 0x452816,
    metalColor: 0xfbbf24,
    sashColor: 0xdc2626,
  },
  aria: {
    isFemale: true,
    skinColor: 0xf6d2be,
    hairColor: 0xdbeafe,
    hairAccent: 0x2dd4bf,
    topColor: 0x1e293b,
    innerShirtColor: 0x0f172a,
    pantsColor: 0x18181b,
    shoeColor: 0x0f172a,
    soleColor: 0x2dd4bf,
    beltColor: 0x14b8a6,
    metalColor: 0xe2e8f0,
    sashColor: 0x2dd4bf,
  },
  kenji: {
    isFemale: false,
    skinColor: 0xe9ba96,
    hairColor: 0x1c1917,
    hairAccent: 0xdc2626,
    topColor: 0x1d4ed8,
    innerShirtColor: 0xf1f5f9,
    pantsColor: 0x1e3a8a,
    shoeColor: 0x1e293b,
    soleColor: 0xf8fafc,
    beltColor: 0xb91c1c,
    metalColor: 0xfbbf24,
    sashColor: 0xdc2626,
  },
  lyra: {
    isFemale: true,
    skinColor: 0xf1c6ab,
    hairColor: 0x7c2d12,
    hairAccent: 0xf59e0b,
    topColor: 0xcbb188,
    innerShirtColor: 0xf8fafc,
    pantsColor: 0x334155,
    shoeColor: 0x451a03,
    soleColor: 0x78350f,
    beltColor: 0x5c3317,
    metalColor: 0xfbbf24,
    sashColor: 0x2563eb,
  },
  zafir: {
    isFemale: false,
    skinColor: 0xc88c65,
    hairColor: 0x18181b,
    hairAccent: 0xfbbf24,
    topColor: 0x991b1b,
    innerShirtColor: 0x27272a,
    pantsColor: 0x3f3f46,
    shoeColor: 0x422006,
    soleColor: 0xa16207,
    beltColor: 0xb45309,
    metalColor: 0xfacc15,
    sashColor: 0xf59e0b,
  },
  sora: {
    isFemale: true,
    skinColor: 0xf4d3c5,
    hairColor: 0x6d28d9,
    hairAccent: 0xf59e0b,
    topColor: 0x3b276b,
    innerShirtColor: 0x1e1b4b,
    pantsColor: 0x1e293b,
    shoeColor: 0x2e1f1b,
    soleColor: 0xf59e0b,
    beltColor: 0xf59e0b,
    metalColor: 0xfbbf24,
    sashColor: 0x7c3aed,
  },
};

function createSculptedTorsoGeometry(isFemale: boolean): THREE.LatheGeometry {
  // Profile from pelvis-waist (y=0) up to collar/neck base (y=0.52)
  const pts = isFemale
    ? [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.145, 0.02),
        new THREE.Vector2(0.12, 0.14), // slim waist
        new THREE.Vector2(0.165, 0.3), // ribcage
        new THREE.Vector2(0.19, 0.43), // shoulders
        new THREE.Vector2(0.09, 0.51),
        new THREE.Vector2(0.0, 0.52),
      ]
    : [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.175, 0.02),
        new THREE.Vector2(0.16, 0.15), // athletic waist
        new THREE.Vector2(0.215, 0.34), // chest
        new THREE.Vector2(0.235, 0.45), // broad shoulders
        new THREE.Vector2(0.1, 0.52),
        new THREE.Vector2(0.0, 0.53),
      ];
  const geo = new THREE.LatheGeometry(pts, 14);
  geo.scale(1.12, 1, 0.72);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedLimbGeometry(
  topRadius: number,
  midRadius: number,
  bottomRadius: number,
  length: number,
): THREE.LatheGeometry {
  // Origin at top joint (y = 0) extending downward to y = -length
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(topRadius * 0.92, -0.02),
    new THREE.Vector2(topRadius, -length * 0.25),
    new THREE.Vector2(midRadius, -length * 0.58),
    new THREE.Vector2(bottomRadius, -length * 0.92),
    new THREE.Vector2(bottomRadius * 0.7, -length),
    new THREE.Vector2(0.0, -length),
  ];
  const geo = new THREE.LatheGeometry(pts, 12);
  geo.computeVertexNormals();
  return geo;
}

function createPonytailGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.055, -0.04),
    new THREE.Vector2(0.095, -0.22),
    new THREE.Vector2(0.072, -0.46),
    new THREE.Vector2(0.032, -0.66),
    new THREE.Vector2(0.0, -0.76),
  ];
  const geo = new THREE.LatheGeometry(pts, 10);
  geo.computeVertexNormals();
  return geo;
}

function buildRiggedCharacterModel(
  id: CharacterId,
  textures: CharacterTextureBundle,
  disposables: Array<{ dispose: () => void }>,
): CharacterSkeleton {
  const cfg = STYLE_CONFIGS[id];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  const skinMat = trackMat(new THREE.MeshStandardMaterial({ color: cfg.skinColor, roughness: 0.65, metalness: 0.0 }));
  const faceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.faces[id],
      roughness: 0.58,
      metalness: 0.02,
    }),
  );
  const hairMat = trackMat(new THREE.MeshStandardMaterial({ color: cfg.hairColor, roughness: 0.55, metalness: 0.08 }));
  const hairAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: cfg.hairAccent,
      emissive: cfg.hairAccent,
      emissiveIntensity: 0.18,
      roughness: 0.3,
      metalness: 0.5,
    }),
  );
  const topMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.fabrics[id],
      roughness: 0.66,
      metalness: 0.08,
    }),
  );
  const innerShirtMat = trackMat(
    new THREE.MeshStandardMaterial({ color: cfg.innerShirtColor, roughness: 0.78, metalness: 0.04 }),
  );
  const pantsMat = trackMat(
    new THREE.MeshStandardMaterial({ color: cfg.pantsColor, roughness: 0.82, metalness: 0.04 }),
  );
  const shoeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: cfg.shoeColor, roughness: 0.55, metalness: 0.12 }),
  );
  const soleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: cfg.soleColor, roughness: 0.42, metalness: 0.15 }),
  );
  const beltMat = trackMat(
    new THREE.MeshStandardMaterial({ color: cfg.beltColor, roughness: 0.58, metalness: 0.15 }),
  );
  const metalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: cfg.metalColor, roughness: 0.22, metalness: 0.92 }),
  );
  const sashMat = trackMat(
    new THREE.MeshStandardMaterial({ color: cfg.sashColor, roughness: 0.72, metalness: 0.05 }),
  );

  const shadowMesh = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };

  // === BONE HIERARCHY ===
  const root = new THREE.Group();
  const hips = new THREE.Bone();
  hips.position.set(0, 0.86, 0);
  root.add(hips);

  const spine = new THREE.Bone();
  spine.position.set(0, 0.06, 0);
  hips.add(spine);

  const chest = new THREE.Bone();
  chest.position.set(0, 0.24, 0);
  spine.add(chest);

  const neck = new THREE.Bone();
  neck.position.set(0, 0.26, 0);
  chest.add(neck);

  const head = new THREE.Bone();
  head.position.set(0, 0.08, 0);
  neck.add(head);

  const hairTail = new THREE.Bone();
  hairTail.position.set(0, 0.21, 0.13);
  head.add(hairTail);

  const sashTail = new THREE.Bone();
  sashTail.position.set(0.12, 0.04, 0.13);
  hips.add(sashTail);

  const shoulderX = cfg.isFemale ? 0.21 : 0.255;
  const leftShoulder = new THREE.Bone();
  leftShoulder.position.set(-shoulderX, 0.21, 0);
  chest.add(leftShoulder);
  const leftUpperArm = new THREE.Bone();
  leftShoulder.add(leftUpperArm);
  const leftForearm = new THREE.Bone();
  leftForearm.position.set(0, -0.25, 0);
  leftUpperArm.add(leftForearm);
  const leftHand = new THREE.Bone();
  leftHand.position.set(0, -0.23, 0);
  leftForearm.add(leftHand);

  const rightShoulder = new THREE.Bone();
  rightShoulder.position.set(shoulderX, 0.21, 0);
  chest.add(rightShoulder);
  const rightUpperArm = new THREE.Bone();
  rightShoulder.add(rightUpperArm);
  const rightForearm = new THREE.Bone();
  rightForearm.position.set(0, -0.25, 0);
  rightUpperArm.add(rightForearm);
  const rightHand = new THREE.Bone();
  rightHand.position.set(0, -0.23, 0);
  rightForearm.add(rightHand);

  const hipX = cfg.isFemale ? 0.105 : 0.12;
  const leftThigh = new THREE.Bone();
  leftThigh.position.set(-hipX, -0.02, 0);
  hips.add(leftThigh);
  const leftShin = new THREE.Bone();
  leftShin.position.set(0, -0.4, 0);
  leftThigh.add(leftShin);
  const leftFoot = new THREE.Bone();
  leftFoot.position.set(0, -0.39, 0);
  leftShin.add(leftFoot);

  const rightThigh = new THREE.Bone();
  rightThigh.position.set(hipX, -0.02, 0);
  hips.add(rightThigh);
  const rightShin = new THREE.Bone();
  rightShin.position.set(0, -0.4, 0);
  rightThigh.add(rightShin);
  const rightFoot = new THREE.Bone();
  rightFoot.position.set(0, -0.39, 0);
  rightShin.add(rightFoot);

  // === PELVIS & WAIST BELT / SASH ===
  const hipGeo = trackGeo(new THREE.SphereGeometry(cfg.isFemale ? 0.165 : 0.18, 12, 10));
  hipGeo.scale(1.18, 0.65, 0.85);
  hips.add(shadowMesh(hipGeo, pantsMat));

  const belt = shadowMesh(
    trackGeo(new THREE.CylinderGeometry(cfg.isFemale ? 0.15 : 0.175, cfg.isFemale ? 0.165 : 0.185, 0.085, 14)),
    beltMat,
  );
  belt.scale.set(1.14, 1, 0.8);
  belt.position.y = 0.05;
  hips.add(belt);

  const buckle = shadowMesh(trackGeo(new THREE.BoxGeometry(0.09, 0.075, 0.04)), metalMat);
  buckle.position.set(0, 0.05, -0.145);
  hips.add(buckle);

  // === TORSO & LAYERED CLOTHING ===
  const torsoMesh = shadowMesh(trackGeo(createSculptedTorsoGeometry(cfg.isFemale)), innerShirtMat);
  torsoMesh.position.y = -0.02;
  spine.add(torsoMesh);

  // Outer Jacket / Tunic / Vest layer
  const jacketGeo = trackGeo(createSculptedTorsoGeometry(cfg.isFemale));
  jacketGeo.scale(1.07, 0.94, 1.09);
  const jacketMesh = shadowMesh(jacketGeo, topMat);
  jacketMesh.position.y = id === 'aria' || id === 'sora' ? 0.09 : 0.0;
  spine.add(jacketMesh);

  // Sculpted jacket collar / lapels
  for (const side of [-1, 1]) {
    const lapel = shadowMesh(trackGeo(new THREE.BoxGeometry(0.07, 0.18, 0.12)), topMat);
    lapel.position.set(side * 0.09, 0.21, -0.08);
    lapel.rotation.set(-0.25, side * 0.2, -side * 0.35);
    chest.add(lapel);
  }

  // Character-specific torso/waist details
  if (id === 'kenji' || id === 'zafir') {
    // Wide knotted martial / desert sash + hanging cloth tail
    const sashWrap = shadowMesh(trackGeo(new THREE.TorusGeometry(0.17, 0.045, 8, 16)), sashMat);
    sashWrap.rotation.x = Math.PI / 2;
    sashWrap.scale.set(1.12, 0.85, 1);
    sashWrap.position.y = 0.06;
    hips.add(sashWrap);

    const sashEnd = shadowMesh(trackGeo(new THREE.BoxGeometry(0.09, 0.34, 0.03)), sashMat);
    sashEnd.position.set(0.03, -0.14, 0);
    sashEnd.rotation.z = 0.15;
    sashTail.add(sashEnd);
  } else if (id === 'aria') {
    // Cropped techwear chest straps & hanging utility side belt
    const strap = shadowMesh(trackGeo(new THREE.BoxGeometry(0.28, 0.045, 0.24)), hairAccentMat);
    strap.position.set(0, 0.05, 0);
    strap.rotation.z = 0.18;
    chest.add(strap);

    const sideStrap = shadowMesh(trackGeo(new THREE.BoxGeometry(0.04, 0.36, 0.03)), sashMat);
    sideStrap.position.set(0.06, -0.16, 0);
    sideStrap.rotation.z = 0.12;
    sashTail.add(sideStrap);
  } else if (id === 'kaelen') {
    // Explorer leather pack + bedroll + fluttering crimson neck scarf
    const pack = shadowMesh(trackGeo(new THREE.BoxGeometry(0.28, 0.3, 0.15)), beltMat);
    pack.position.set(0, 0.04, 0.17);
    chest.add(pack);
    const bedroll = shadowMesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.3, 10)), hairAccentMat);
    bedroll.rotation.z = Math.PI / 2;
    bedroll.position.set(0, 0.2, 0.17);
    chest.add(bedroll);

    const scarfRing = shadowMesh(trackGeo(new THREE.TorusGeometry(0.115, 0.035, 8, 14)), sashMat);
    scarfRing.rotation.x = Math.PI / 2;
    scarfRing.position.set(0, 0.01, 0);
    neck.add(scarfRing);

    const scarfEnd = shadowMesh(trackGeo(new THREE.BoxGeometry(0.09, 0.025, 0.32)), sashMat);
    scarfEnd.position.set(0.04, 0.22, 0.2);
    scarfEnd.rotation.x = -0.35;
    chest.add(scarfEnd);
  } else if (id === 'lyra') {
    // Archaeologist scroll satchel
    const satchel = shadowMesh(trackGeo(new THREE.BoxGeometry(0.24, 0.24, 0.13)), beltMat);
    satchel.position.set(0, 0.02, 0.15);
    chest.add(satchel);
    const scroll = shadowMesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.38, 10)), innerShirtMat);
    scroll.rotation.z = 0.65;
    scroll.position.set(0, 0.13, 0.21);
    chest.add(scroll);
  } else if (id === 'sora') {
    // Ceremonial cropped shoulder pauldrons & back gold crest
    for (const side of [-1, 1]) {
      const pauldron = shadowMesh(trackGeo(new THREE.SphereGeometry(0.085, 10, 8)), metalMat);
      pauldron.scale.set(1.1, 0.7, 1.0);
      pauldron.position.set(side * 0.21, 0.22, 0);
      chest.add(pauldron);
    }
    const backCrest = shadowMesh(trackGeo(new THREE.OctahedronGeometry(0.12, 0)), hairAccentMat);
    backCrest.scale.set(1, 1.3, 0.45);
    backCrest.position.set(0, 0.06, 0.17);
    chest.add(backCrest);
  }

  // === HEAD, FACE TEXTURE, EARS & SCULPTED HAIR ===
  const neckMesh = shadowMesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.068, 0.12, 10)), skinMat);
  neckMesh.position.y = 0.03;
  neck.add(neckMesh);

  // Head mesh rotated +PI/2 around Y so u=0.5 (eyes/nose/mouth) faces dead-center -Z!
  const headGeo = trackGeo(new THREE.SphereGeometry(0.155, 22, 18));
  headGeo.scale(0.92, 1.05, 0.96);
  const headMesh = shadowMesh(headGeo, faceMat);
  headMesh.rotation.y = Math.PI / 2;
  headMesh.position.y = 0.15;
  head.add(headMesh);

  // Subtle 3D nose & ears for profile depth
  const nose = shadowMesh(trackGeo(new THREE.ConeGeometry(0.022, 0.045, 6)), skinMat);
  nose.rotation.x = -Math.PI / 2;
  nose.position.set(0, 0.145, -0.152);
  head.add(nose);

  for (const side of [-1, 1]) {
    const ear = shadowMesh(trackGeo(new THREE.SphereGeometry(0.034, 8, 8)), skinMat);
    ear.scale.set(0.55, 1.1, 0.7);
    ear.position.set(side * 0.145, 0.15, 0);
    head.add(ear);
  }

  // Base hair crown cap
  const hairCap = shadowMesh(
    trackGeo(new THREE.SphereGeometry(0.168, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.62)),
    hairMat,
  );
  hairCap.scale.set(0.96, 1.04, 1.02);
  hairCap.position.set(0, 0.16, 0.015);
  hairCap.rotation.x = 0.18;
  head.add(hairCap);

  // Sculpted front bangs & side locks per character
  const addBang = (x: number, y: number, z: number, rx: number, rz: number, w = 0.045, h = 0.12) => {
    const lock = shadowMesh(trackGeo(new THREE.ConeGeometry(w, h, 6)), hairMat);
    lock.position.set(x, y, z);
    lock.rotation.set(rx, 0, rz);
    head.add(lock);
  };

  if (id === 'aria') {
    // Swept anime bangs + high silver-teal flowing ponytail
    addBang(-0.07, 0.23, -0.13, 2.5, 0.25, 0.04, 0.13);
    addBang(0.0, 0.24, -0.145, 2.6, -0.05, 0.042, 0.12);
    addBang(0.07, 0.23, -0.13, 2.5, -0.25, 0.04, 0.13);
    addBang(-0.125, 0.16, -0.08, 2.8, 0.12, 0.032, 0.16);
    addBang(0.125, 0.16, -0.08, 2.8, -0.12, 0.032, 0.16);

    const tie = shadowMesh(trackGeo(new THREE.TorusGeometry(0.05, 0.018, 6, 12)), hairAccentMat);
    tie.position.set(0, 0.02, 0.02);
    hairTail.add(tie);

    const ponyMain = shadowMesh(trackGeo(createPonytailGeometry()), hairMat);
    ponyMain.rotation.x = 0.35;
    hairTail.add(ponyMain);

    const ponySub = shadowMesh(trackGeo(createPonytailGeometry()), hairAccentMat);
    ponySub.scale.set(0.65, 0.85, 0.65);
    ponySub.position.set(0.04, -0.02, 0.02);
    ponySub.rotation.set(0.42, 0, -0.15);
    hairTail.add(ponySub);
  } else if (id === 'kenji') {
    // Swept-back warrior hair + topknot bun + red headband tie
    addBang(-0.06, 0.25, -0.11, 2.2, 0.2, 0.032, 0.09);
    addBang(0.07, 0.24, -0.1, 2.2, -0.22, 0.03, 0.09);

    const bun = shadowMesh(trackGeo(new THREE.SphereGeometry(0.065, 10, 10)), hairMat);
    bun.position.set(0, 0.32, 0.07);
    head.add(bun);

    const knotBand = shadowMesh(trackGeo(new THREE.TorusGeometry(0.05, 0.016, 6, 12)), hairAccentMat);
    knotBand.rotation.x = Math.PI / 2;
    knotBand.position.set(0, 0.29, 0.07);
    head.add(knotBand);
  } else if (id === 'lyra') {
    // Swept auburn bangs + forehead brass goggles + braided tail
    addBang(-0.08, 0.22, -0.12, 2.5, 0.3, 0.04, 0.13);
    addBang(0.06, 0.23, -0.13, 2.55, -0.2, 0.042, 0.12);

    const strap = shadowMesh(trackGeo(new THREE.CylinderGeometry(0.165, 0.165, 0.035, 16)), beltMat);
    strap.position.set(0, 0.22, 0);
    head.add(strap);

    for (const side of [-1, 1]) {
      const goggle = shadowMesh(trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.038, 10)), metalMat);
      goggle.rotation.x = Math.PI / 2;
      goggle.position.set(side * 0.06, 0.24, -0.155);
      head.add(goggle);
    }

    const braid = shadowMesh(trackGeo(createPonytailGeometry()), hairMat);
    braid.scale.set(0.75, 0.7, 0.75);
    braid.rotation.x = 0.22;
    hairTail.add(braid);
  } else if (id === 'zafir') {
    // Spiky hair + crimson-gold desert headband + trailing wrap tail
    for (let i = -2; i <= 2; i++) {
      addBang(i * 0.045, 0.29, -0.09, -0.6, -i * 0.18, 0.038, 0.12);
    }

    const band = shadowMesh(trackGeo(new THREE.TorusGeometry(0.162, 0.028, 8, 18)), sashMat);
    band.rotation.x = Math.PI / 2;
    band.position.set(0, 0.22, 0);
    head.add(band);

    const bandTail = shadowMesh(trackGeo(new THREE.BoxGeometry(0.07, 0.36, 0.02)), sashMat);
    bandTail.position.set(0.04, -0.14, 0.04);
    bandTail.rotation.x = 0.3;
    hairTail.add(bandTail);
  } else if (id === 'sora') {
    // Sleek bob cut + signature stylized ear-crest hair ornaments
    for (const side of [-1, 1]) {
      const bobSide = shadowMesh(trackGeo(new THREE.BoxGeometry(0.075, 0.2, 0.18)), hairMat);
      bobSide.position.set(side * 0.135, 0.14, -0.01);
      bobSide.rotation.z = side * 0.12;
      head.add(bobSide);

      const earCrest = shadowMesh(trackGeo(new THREE.ConeGeometry(0.05, 0.13, 5)), hairMat);
      earCrest.position.set(side * 0.105, 0.32, -0.02);
      earCrest.rotation.z = -side * 0.28;
      head.add(earCrest);

      const earInner = shadowMesh(trackGeo(new THREE.ConeGeometry(0.025, 0.08, 4)), hairAccentMat);
      earInner.position.set(side * 0.105, 0.31, -0.035);
      earInner.rotation.z = -side * 0.28;
      head.add(earInner);
    }
    addBang(0, 0.23, -0.145, 2.55, 0, 0.045, 0.11);
  } else {
    // Kaelen: swept adventure hair + explorer expedition cap/brim
    addBang(-0.07, 0.22, -0.13, 2.45, 0.25, 0.04, 0.11);
    addBang(0.07, 0.22, -0.13, 2.45, -0.25, 0.04, 0.11);

    const brim = shadowMesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.3, 0.028, 16)), beltMat);
    brim.position.set(0, 0.25, 0);
    brim.rotation.x = -0.08;
    head.add(brim);

    const crown = shadowMesh(trackGeo(new THREE.CylinderGeometry(0.135, 0.165, 0.12, 12)), beltMat);
    crown.position.set(0, 0.31, 0.01);
    crown.rotation.x = -0.08;
    head.add(crown);

    const crest = shadowMesh(trackGeo(new THREE.OctahedronGeometry(0.036, 0)), metalMat);
    crest.position.set(0, 0.28, -0.165);
    head.add(crest);
  }

  // === ARMS, SLEEVES, BRACERS & HANDS ===
  const armTopR = cfg.isFemale ? 0.048 : 0.062;
  const armMidR = cfg.isFemale ? 0.04 : 0.052;
  const forearmTopR = cfg.isFemale ? 0.038 : 0.048;
  const forearmBotR = cfg.isFemale ? 0.03 : 0.038;

  const upperArmGeo = trackGeo(createSculptedLimbGeometry(armTopR, armMidR, forearmTopR, 0.25));
  const forearmGeo = trackGeo(createSculptedLimbGeometry(forearmTopR, forearmTopR * 0.92, forearmBotR, 0.23));

  const buildArm = (upperBone: THREE.Bone, forearmBone: THREE.Bone, handBone: THREE.Bone, isLeft: boolean) => {
    const sleeve = shadowMesh(
      trackGeo(new THREE.CylinderGeometry(armTopR * 1.18, armTopR * 1.24, 0.16, 10)),
      topMat,
    );
    sleeve.position.y = -0.08;
    upperBone.add(sleeve);

    upperBone.add(shadowMesh(upperArmGeo, id === 'aria' || id === 'sora' ? topMat : skinMat));
    forearmBone.add(shadowMesh(forearmGeo, skinMat));

    // Bracer / glove cuff
    const cuff = shadowMesh(
      trackGeo(new THREE.CylinderGeometry(forearmTopR * 1.08, forearmBotR * 1.14, 0.09, 10)),
      beltMat,
    );
    cuff.position.y = -0.16;
    forearmBone.add(cuff);

    // Sculpted glove/hand + thumb
    const palm = shadowMesh(trackGeo(new THREE.BoxGeometry(0.055, 0.08, 0.065)), id === 'aria' ? beltMat : skinMat);
    palm.position.y = -0.035;
    handBone.add(palm);

    const thumb = shadowMesh(trackGeo(new THREE.BoxGeometry(0.024, 0.045, 0.024)), skinMat);
    thumb.position.set(isLeft ? 0.03 : -0.03, -0.025, -0.02);
    thumb.rotation.z = isLeft ? -0.4 : 0.4;
    handBone.add(thumb);
  };

  buildArm(leftUpperArm, leftForearm, leftHand, true);
  buildArm(rightUpperArm, rightForearm, rightHand, false);

  // === LEGS, CARGO POCKETS & HIGH-TOP SNEAKERS / BOOTS ===
  const thighTopR = cfg.isFemale ? 0.078 : 0.092;
  const thighBotR = cfg.isFemale ? 0.056 : 0.068;
  const shinBotR = cfg.isFemale ? 0.044 : 0.054;

  const thighGeo = trackGeo(createSculptedLimbGeometry(thighTopR, thighTopR * 0.92, thighBotR, 0.4));
  const shinGeo = trackGeo(createSculptedLimbGeometry(thighBotR, thighBotR * 0.96, shinBotR, 0.39));

  const buildLeg = (thighBone: THREE.Bone, shinBone: THREE.Bone, footBone: THREE.Bone, side: -1 | 1) => {
    thighBone.add(shadowMesh(thighGeo, pantsMat));

    // Side cargo pocket on explorers
    if (id === 'kaelen' || id === 'aria' || id === 'zafir') {
      const pocket = shadowMesh(trackGeo(new THREE.BoxGeometry(0.04, 0.13, 0.1)), beltMat);
      pocket.position.set(side * (thighTopR + 0.005), -0.18, 0);
      thighBone.add(pocket);
    }

    shinBone.add(shadowMesh(shinGeo, id === 'lyra' || id === 'sora' ? shoeMat : pantsMat));

    // High-top boot/sneaker cuff
    const bootShaft = shadowMesh(
      trackGeo(new THREE.CylinderGeometry(shinBotR * 1.24, shinBotR * 1.28, id === 'lyra' || id === 'sora' ? 0.22 : 0.12, 10)),
      shoeMat,
    );
    bootShaft.position.y = id === 'lyra' || id === 'sora' ? -0.28 : -0.33;
    shinBone.add(bootShaft);

    // Sculpted sneaker / boot upper + contrast rubber sole
    const shoeUpper = shadowMesh(trackGeo(new THREE.BoxGeometry(0.115, 0.07, 0.22)), shoeMat);
    shoeUpper.position.set(0, -0.02, -0.04);
    footBone.add(shoeUpper);

    const sole = shadowMesh(trackGeo(new THREE.BoxGeometry(0.125, 0.032, 0.235)), soleMat);
    sole.position.set(0, -0.06, -0.04);
    footBone.add(sole);
  };

  buildLeg(leftThigh, leftShin, leftFoot, -1);
  buildLeg(rightThigh, rightShin, rightFoot, 1);

  return {
    root,
    hips,
    spine,
    chest,
    neck,
    head,
    leftShoulder,
    leftUpperArm,
    leftForearm,
    leftHand,
    rightShoulder,
    rightUpperArm,
    rightForearm,
    rightHand,
    leftThigh,
    leftShin,
    leftFoot,
    rightThigh,
    rightShin,
    rightFoot,
    hairTail,
    sashTail,
  };
}

export class ExplorerRig {
  public readonly root = new THREE.Group();
  public readonly bodyPivot = new THREE.Group();
  public readonly contactShadow: THREE.Mesh;

  private readonly models = {} as Record<CharacterId, CharacterSkeleton>;
  private readonly disposables: Array<{ dispose: () => void }> = [];
  private currentCharacter: CharacterId = 'kaelen';

  private runPhase = 0;
  private prevStepSign = 1;

  // Showcase idle & periodic personality choreography state
  private showcaseIdleTimer = 1.6;
  private personalityActive = false;
  private personalityElapsed = 0;
  private personalityDuration = 2.4;

  constructor(contactShadowTexture: THREE.Texture, charTextures: CharacterTextureBundle) {
    const shadowGeo = new THREE.PlaneGeometry(1.15, 1.15);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTexture,
      transparent: true,
      depthWrite: false,
      opacity: 0.52,
    });
    this.disposables.push(shadowGeo, shadowMat);

    this.contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    this.contactShadow.rotation.x = -Math.PI / 2;
    this.contactShadow.position.y = 0.025;
    this.root.add(this.contactShadow);
    this.root.add(this.bodyPivot);

    const ids: CharacterId[] = ['kaelen', 'aria', 'kenji', 'lyra', 'zafir', 'sora'];
    for (const id of ids) {
      const rig = buildRiggedCharacterModel(id, charTextures, this.disposables);
      rig.root.visible = id === 'kaelen';
      this.models[id] = rig;
      this.bodyPivot.add(rig.root);
    }
  }

  public setCharacter(id: CharacterId): void {
    if (this.currentCharacter === id) return;
    this.currentCharacter = id;
    for (const key of Object.keys(this.models) as CharacterId[]) {
      this.models[key].root.visible = key === id;
    }
    // Trigger signature personality animation shortly after switching in Character Select!
    this.triggerPersonalityPreview();
  }

  public triggerPersonalityPreview(): void {
    this.personalityActive = true;
    this.personalityElapsed = 0;
    this.showcaseIdleTimer = 3.8;
  }

  public getCharacter(): CharacterId {
    return this.currentCharacter;
  }

  public reset(): void {
    this.runPhase = 0;
    this.prevStepSign = 1;
    this.personalityActive = false;
    this.personalityElapsed = 0;
    this.showcaseIdleTimer = 2.0;
    this.root.position.set(0, 0, 0);
    this.root.rotation.set(0, 0, 0);
    this.bodyPivot.position.set(0, 0, 0);
    this.bodyPivot.rotation.set(0, 0, 0);
    this.contactShadow.visible = true;
  }

  private dampBone(
    bone: THREE.Bone,
    rx: number,
    ry: number,
    rz: number,
    lambda: number,
    dt: number,
  ): void {
    bone.rotation.x = THREE.MathUtils.damp(bone.rotation.x, rx, lambda, dt);
    bone.rotation.y = THREE.MathUtils.damp(bone.rotation.y, ry, lambda, dt);
    bone.rotation.z = THREE.MathUtils.damp(bone.rotation.z, rz, lambda, dt);
  }

  private applyPersonalityPose(skel: CharacterSkeleton, dt: number, elapsed: number): void {
    const t = this.personalityElapsed / this.personalityDuration;
    // Smooth ease-in/hold/ease-out envelope (0 -> 1 -> 0)
    const env = Math.sin(Math.min(1, Math.max(0, t)) * Math.PI);
    const id = this.currentCharacter;

    if (id === 'kenji') {
      // Karate / Kung-Fu Stance + Crisp Twin Palm Strike
      const strike = Math.sin(Math.max(0, t - 0.25) * Math.PI * 2.2);
      this.skelDampPose(skel, dt, 12, {
        hipsY: 0.72,
        hipsRot: [0.06, 0.45 * env, 0],
        spineRot: [0.12, -0.25 * env, 0],
        headRot: [-0.08, -0.2 * env, 0],
        lThigh: [0.42, 0.25, 0.22],
        lShin: [0.65, 0, 0],
        lFoot: [-0.25, 0, 0],
        rThigh: [-0.28, -0.2, -0.22],
        rShin: [0.55, 0, 0],
        rFoot: [-0.22, 0, 0],
        lArm: [-1.15 - strike * 0.45, 0.15, -0.25],
        lForearm: [-0.35 - Math.max(0, -strike) * 0.9, 0, 0],
        rArm: [-0.75 + strike * 0.55, -0.15, 0.25],
        rForearm: [-1.45 + Math.max(0, strike) * 1.1, 0, 0],
      });
    } else if (id === 'aria') {
      // Agile Side-Kick Flourish -> Confident Hands-on-Hips
      if (t < 0.52) {
        const kick = Math.sin((t / 0.52) * Math.PI);
        this.skelDampPose(skel, dt, 14, {
          hipsY: 0.88 + kick * 0.06,
          hipsRot: [-0.05, -0.55 * kick, -0.15 * kick],
          spineRot: [0.08, 0.35 * kick, 0.18 * kick],
          headRot: [-0.05, 0.2 * kick, 0],
          lThigh: [0.1, 0, 0.06],
          lShin: [0.18, 0, 0],
          lFoot: [0, 0, 0],
          rThigh: [1.35 * kick, 0, -0.45 * kick],
          rShin: [0.25 * kick, 0, 0],
          rFoot: [-0.35 * kick, 0, 0],
          lArm: [-0.6 * kick, 0, -0.55 * kick - 0.15],
          lForearm: [-0.9, 0, 0],
          rArm: [-0.8 * kick, 0, 0.65 * kick + 0.15],
          rForearm: [-0.6, 0, 0],
        });
      } else {
        this.skelDampPose(skel, dt, 11, {
          hipsY: 0.85,
          hipsRot: [0, 0.22 * env, 0.06],
          spineRot: [0.04, -0.14 * env, -0.04],
          headRot: [0.02, -0.08, 0.05],
          lThigh: [0.08, 0, 0.1],
          lShin: [0.1, 0, 0],
          lFoot: [0, 0, 0],
          rThigh: [-0.08, 0, -0.14],
          rShin: [0.12, 0, 0],
          rFoot: [0, 0, 0],
          lArm: [-0.2, 0, -0.52],
          lForearm: [-1.15, 0, 0.55],
          rArm: [-0.2, 0, 0.52],
          rForearm: [-1.15, 0, -0.55],
        });
      }
    } else if (id === 'kaelen') {
      // Friendly Wave & Confident Nod
      const wave = Math.sin(elapsed * 11) * 0.28 * env;
      this.skelDampPose(skel, dt, 11, {
        hipsY: 0.86,
        hipsRot: [0, -0.16 * env, -0.04],
        spineRot: [0.04, 0.12 * env, 0.04],
        headRot: [0.06 * Math.sin(elapsed * 4), 0.12 * env, -0.06],
        lThigh: [0.06, 0, 0.08],
        lShin: [0.08, 0, 0],
        lFoot: [0, 0, 0],
        rThigh: [-0.06, 0, -0.1],
        rShin: [0.1, 0, 0],
        rFoot: [0, 0, 0],
        lArm: [-0.15, 0, -0.32],
        lForearm: [-0.85, 0, 0.35],
        rArm: [-2.35 * env, 0, 0.55 * env + wave],
        rForearm: [-0.55 + wave * 0.6, 0, 0],
      });
    } else if (id === 'lyra') {
      // Inspect Wrist Compass + Two-Finger Salute
      this.skelDampPose(skel, dt, 11, {
        hipsY: 0.86,
        hipsRot: [0, 0.18 * env, 0],
        spineRot: [0.06, -0.1 * env, 0],
        headRot: [0.18 * env, 0.18 * env, 0],
        lThigh: [0.08, 0, 0.08],
        lShin: [0.1, 0, 0],
        lFoot: [0, 0, 0],
        rThigh: [-0.06, 0, -0.1],
        rShin: [0.08, 0, 0],
        rFoot: [0, 0, 0],
        lArm: [-0.95 * env, 0.35 * env, -0.18],
        lForearm: [-1.25 * env, 0, 0.55 * env],
        rArm: [-1.95 * env, 0, 0.25],
        rForearm: [-1.35 * env, 0, -0.25],
      });
    } else if (id === 'zafir') {
      // Sweep Arms -> Cool Cross-Arm Guardian Stance
      this.skelDampPose(skel, dt, 11, {
        hipsY: 0.85,
        hipsRot: [0, 0.25 * env, 0],
        spineRot: [-0.05 * env, -0.2 * env, 0],
        headRot: [-0.06 * env, 0.12 * env, 0],
        lThigh: [0.1, 0, 0.12],
        lShin: [0.12, 0, 0],
        lFoot: [0, 0, 0],
        rThigh: [-0.1, 0, -0.14],
        rShin: [0.14, 0, 0],
        rFoot: [0, 0, 0],
        lArm: [-0.72 * env, 0.55 * env, -0.12],
        lForearm: [-1.45 * env, 0, 0.75 * env],
        rArm: [-0.78 * env, -0.55 * env, 0.12],
        rForearm: [-1.45 * env, 0, -0.75 * env],
      });
    } else {
      // Sora: Poised Guardian Ready Stance
      this.skelDampPose(skel, dt, 12, {
        hipsY: 0.79,
        hipsRot: [0.04, 0.42 * env, 0],
        spineRot: [0.08, -0.28 * env, 0],
        headRot: [-0.05, -0.15 * env, 0],
        lThigh: [0.3, 0.15, 0.16],
        lShin: [0.42, 0, 0],
        lFoot: [-0.12, 0, 0],
        rThigh: [-0.22, -0.12, -0.18],
        rShin: [0.38, 0, 0],
        rFoot: [-0.12, 0, 0],
        lArm: [-0.55 * env, 0, -0.45 * env],
        lForearm: [-1.15 * env, 0, 0.3],
        rArm: [-1.35 * env, -0.25 * env, 0.25 * env],
        rForearm: [-0.45 * env, 0, 0],
      });
    }

    skel.hairTail.rotation.x = 0.2 + Math.sin(elapsed * 7) * 0.14 * env;
    skel.sashTail.rotation.z = 0.1 + Math.cos(elapsed * 6) * 0.15 * env;
  }

  private skelDampPose(
    skel: CharacterSkeleton,
    dt: number,
    lambda: number,
    p: {
      hipsY: number;
      hipsRot: [number, number, number];
      spineRot: [number, number, number];
      headRot: [number, number, number];
      lThigh: [number, number, number];
      lShin: [number, number, number];
      lFoot: [number, number, number];
      rThigh: [number, number, number];
      rShin: [number, number, number];
      rFoot: [number, number, number];
      lArm: [number, number, number];
      lForearm: [number, number, number];
      rArm: [number, number, number];
      rForearm: [number, number, number];
    },
  ): void {
    skel.hips.position.y = THREE.MathUtils.damp(skel.hips.position.y, p.hipsY, lambda, dt);
    this.dampBone(skel.hips, p.hipsRot[0], p.hipsRot[1], p.hipsRot[2], lambda, dt);
    this.dampBone(skel.spine, p.spineRot[0], p.spineRot[1], p.spineRot[2], lambda, dt);
    this.dampBone(skel.head, p.headRot[0], p.headRot[1], p.headRot[2], lambda, dt);
    this.dampBone(skel.leftThigh, p.lThigh[0], p.lThigh[1], p.lThigh[2], lambda, dt);
    this.dampBone(skel.leftShin, p.lShin[0], p.lShin[1], p.lShin[2], lambda, dt);
    this.dampBone(skel.leftFoot, p.lFoot[0], p.lFoot[1], p.lFoot[2], lambda, dt);
    this.dampBone(skel.rightThigh, p.rThigh[0], p.rThigh[1], p.rThigh[2], lambda, dt);
    this.dampBone(skel.rightShin, p.rShin[0], p.rShin[1], p.rShin[2], lambda, dt);
    this.dampBone(skel.rightFoot, p.rFoot[0], p.rFoot[1], p.rFoot[2], lambda, dt);
    this.dampBone(skel.leftUpperArm, p.lArm[0], p.lArm[1], p.lArm[2], lambda, dt);
    this.dampBone(skel.leftForearm, p.lForearm[0], p.lForearm[1], p.lForearm[2], lambda, dt);
    this.dampBone(skel.rightUpperArm, p.rArm[0], p.rArm[1], p.rArm[2], lambda, dt);
    this.dampBone(skel.rightForearm, p.rForearm[0], p.rForearm[1], p.rForearm[2], lambda, dt);
  }

  public update(
    dt: number,
    elapsed: number,
    state: CharacterAnimState,
    speed: number,
    altitude: number,
    laneTilt: number,
    slideProgress: number,
    isShowcaseMode = false,
  ): boolean {
    const skel = this.models[this.currentCharacter];
    let footstepFired = false;

    if (altitude < -0.25) {
      this.contactShadow.visible = false;
    } else {
      this.contactShadow.visible = true;
      const heightRatio = THREE.MathUtils.clamp(altitude / 3.2, 0, 1);
      const s = 1 - heightRatio * 0.45;
      this.contactShadow.scale.set(s, s, 1);
      (this.contactShadow.material as THREE.MeshBasicMaterial).opacity = 0.52 * (1 - heightRatio * 0.65);
    }

    // Smooth lateral banking + athletic shoulder turn during lane changes
    this.bodyPivot.rotation.z = THREE.MathUtils.damp(this.bodyPivot.rotation.z, -laneTilt * 0.3, 14, dt);
    const laneYaw = -laneTilt * 0.28;

    if (state === 'idle') {
      if (isShowcaseMode) {
        if (this.personalityActive) {
          this.personalityElapsed += dt;
          this.applyPersonalityPose(skel, dt, elapsed);
          if (this.personalityElapsed >= this.personalityDuration) {
            this.personalityActive = false;
            this.showcaseIdleTimer = 3.8;
          }
          return false;
        }
        this.showcaseIdleTimer -= dt;
        if (this.showcaseIdleTimer <= 0) {
          this.triggerPersonalityPreview();
        }
      }

      const breathe = Math.sin(elapsed * 2.6);
      const sway = Math.sin(elapsed * 1.15);
      this.skelDampPose(skel, dt, 10, {
        hipsY: 0.86 + breathe * 0.014,
        hipsRot: [0, sway * 0.07, sway * 0.025],
        spineRot: [0.04 + breathe * 0.02, -sway * 0.05, 0],
        headRot: [0.02 * breathe, Math.sin(elapsed * 0.7) * 0.12, 0],
        lThigh: [0.06, 0, 0.06],
        lShin: [0.08, 0, 0],
        lFoot: [0, 0, 0],
        rThigh: [-0.06, 0, -0.07],
        rShin: [0.06, 0, 0],
        rFoot: [0, 0, 0],
        lArm: [-0.06 + sway * 0.04, 0, -0.14],
        lForearm: [-0.28, 0, 0.08],
        rArm: [0.06 - sway * 0.04, 0, 0.14],
        rForearm: [-0.28, 0, -0.08],
      });
      skel.hairTail.rotation.x = 0.08 + Math.sin(elapsed * 3.8) * 0.06;
      skel.sashTail.rotation.z = 0.06 + Math.cos(elapsed * 3.0) * 0.06;
      return false;
    }

    this.personalityActive = false;

    if (state === 'run') {
      const cycleRate = 8.2 + (speed - 16) * 0.28;
      this.runPhase += dt * cycleRate;

      const s = Math.sin(this.runPhase);
      const c = Math.cos(this.runPhase);
      const sign = s >= 0 ? 1 : -1;
      if (sign !== this.prevStepSign) {
        this.prevStepSign = sign;
        footstepFired = true;
      }

      const strideBounce = Math.abs(c) * 0.075;
      this.skelDampPose(skel, dt, 22, {
        hipsY: 0.82 + strideBounce,
        hipsRot: [0.08, s * 0.09 + laneYaw * 0.5, c * 0.035],
        spineRot: [0.22, -s * 0.12 + laneYaw, 0],
        headRot: [-0.14, s * 0.06 + laneYaw * 0.4, 0],
        lThigh: [s * 0.92, 0, laneTilt * 0.12],
        lShin: [Math.max(0.1, -c * 0.98 + 0.34), 0, 0],
        lFoot: [-s * 0.22, 0, 0],
        rThigh: [-s * 0.92, 0, laneTilt * 0.12],
        rShin: [Math.max(0.1, c * 0.98 + 0.34), 0, 0],
        rFoot: [s * 0.22, 0, 0],
        lArm: [-s * 0.98, 0, -0.18],
        lForearm: [-1.05 + s * 0.28, 0, 0],
        rArm: [s * 0.98, 0, 0.18],
        rForearm: [-1.05 - s * 0.28, 0, 0],
      });
      skel.hairTail.rotation.x = 0.42 + Math.sin(elapsed * 18) * 0.18;
      skel.hairTail.rotation.y = Math.cos(elapsed * 14) * 0.2 + laneTilt * 0.3;
      skel.sashTail.rotation.x = 0.35 + Math.sin(elapsed * 16) * 0.16;
      return footstepFired;
    }

    if (state === 'jump') {
      this.skelDampPose(skel, dt, 15, {
        hipsY: 0.9,
        hipsRot: [-0.08, laneYaw * 0.5, 0],
        spineRot: [0.18, laneYaw, 0],
        headRot: [-0.12, laneYaw * 0.4, 0],
        lThigh: [0.78, 0, 0.06],
        lShin: [1.1, 0, 0],
        lFoot: [0.25, 0, 0],
        rThigh: [-0.38, 0, -0.06],
        rShin: [0.68, 0, 0],
        rFoot: [0.3, 0, 0],
        lArm: [-1.32, 0, -0.38],
        lForearm: [-0.65, 0, 0],
        rArm: [-0.82, 0, 0.38],
        rForearm: [-0.65, 0, 0],
      });
      skel.hairTail.rotation.x = 0.6 + Math.sin(elapsed * 20) * 0.14;
      skel.sashTail.rotation.x = 0.45;
      return false;
    }

    if (state === 'slide') {
      this.skelDampPose(skel, dt, 22, {
        hipsY: 0.34,
        hipsRot: [-0.98, 0.2 + laneYaw * 0.4, 0],
        spineRot: [-0.16, -0.1, 0],
        headRot: [0.55, 0, 0],
        lThigh: [0.46, 0, 0],
        lShin: [0.18, 0, 0],
        lFoot: [0.35, 0, 0],
        rThigh: [-0.35, 0, 0],
        rShin: [1.35, 0, 0],
        rFoot: [0.2, 0, 0],
        lArm: [0.5, 0, -0.55],
        lForearm: [-0.45, 0, 0],
        rArm: [-0.4, 0, 0.55],
        rForearm: [-0.45, 0, 0],
      });
      skel.hairTail.rotation.x = -0.2 + Math.sin(slideProgress * Math.PI) * 0.35;
      return false;
    }

    if (state === 'fall') {
      this.bodyPivot.rotation.x -= dt * 3.4;
      this.skelDampPose(skel, dt, 14, {
        hipsY: 0.82,
        hipsRot: [0, 0, 0],
        spineRot: [0, 0, 0],
        headRot: [-0.2, 0, 0],
        lThigh: [Math.sin(elapsed * 18) * 0.6, 0, 0],
        lShin: [0.4, 0, 0],
        lFoot: [0, 0, 0],
        rThigh: [-Math.sin(elapsed * 18) * 0.6, 0, 0],
        rShin: [0.4, 0, 0],
        rFoot: [0, 0, 0],
        lArm: [-2.2 + Math.sin(elapsed * 22) * 0.6, 0, -0.6],
        lForearm: [-0.3, 0, 0],
        rArm: [-2.2 - Math.sin(elapsed * 22) * 0.6, 0, 0.6],
        rForearm: [-0.3, 0, 0],
      });
      return false;
    }

    // 'stumble'
    this.skelDampPose(skel, dt, 16, {
      hipsY: 0.62,
      hipsRot: [-0.45, 0.25, 0.12],
      spineRot: [-0.32, 0, 0],
      headRot: [-0.25, 0, 0],
      lThigh: [0.45, 0, 0],
      lShin: [0.5, 0, 0],
      lFoot: [0, 0, 0],
      rThigh: [-0.35, 0, 0],
      rShin: [0.4, 0, 0],
      rFoot: [0, 0, 0],
      lArm: [-1.45, 0, -0.65],
      lForearm: [-0.4, 0, 0],
      rArm: [-1.1, 0, 0.65],
      rForearm: [-0.4, 0, 0],
    });
    return false;
  }

  public dispose(): void {
    for (const item of this.disposables) {
      item.dispose();
    }
  }
}
