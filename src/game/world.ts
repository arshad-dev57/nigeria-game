import * as THREE from 'three';
import { GameTextureSet } from './textures';
import {
  BIOME_ORDER,
  BiomeId,
  GraphicsQuality,
  LANE_WIDTH,
  LaneIndex,
  ObstacleKind,
  PLAYER_COLLISION_HALF_WIDTH,
  SEGMENT_LENGTH,
  SEGMENT_POOL_SIZE,
  SEGMENTS_PER_BIOME,
  TRACK_HALF_WIDTH,
} from './types';

interface ActiveObstacle {
  kind: ObstacleKind;
  mesh: THREE.Group;
  lane: LaneIndex;
  z: number;
  minY: number;
  maxY: number;
  halfWidth: number;
  halfDepth: number;
  active: boolean;
  wasClose: boolean;
  nearMissChecked: boolean;
}

interface ActiveCoin {
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  phase: number;
  active: boolean;
}

interface ParticleItem {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  scale: number;
  gravity: number;
}

interface SpeedStreak {
  x: number;
  y: number;
  z: number;
  speedMul: number;
}

interface SegmentSlot {
  group: THREE.Group;
  zStart: number;
  biome: BiomeId;
  gapLanes: [boolean, boolean, boolean];
  hasGap: boolean;
  skins: Record<BiomeId, THREE.Group>;
  laneSlabs: Record<BiomeId, [THREE.Mesh, THREE.Mesh, THREE.Mesh]>;
  gapWarnLips: [THREE.Mesh, THREE.Mesh, THREE.Mesh];
  torchFlames: THREE.Mesh[];
}

export interface StepCollisionResult {
  coinsCollected: number;
  nearMisses: number;
  hitObstacle: boolean;
  fellInChasm: boolean;
  currentBiome: BiomeId;
}

const GAP_HALF_LEN = 1.7;
const GAP_CENTER_OFFSET = -SEGMENT_LENGTH * 0.5;

const _dummy = new THREE.Object3D();
const _mat4 = new THREE.Matrix4();

export class WorldManager {
  public readonly root = new THREE.Group();

  private readonly textures: GameTextureSet;
  private readonly sharedGeos: THREE.BufferGeometry[] = [];
  private readonly sharedMats: THREE.Material[] = [];

  private readonly segments: SegmentSlot[] = [];
  private readonly obstaclePool: Record<ObstacleKind, ActiveObstacle[]> = {
    lowStone: [],
    lowLog: [],
    overheadArch: [],
    overheadGate: [],
    tallMonolith: [],
  };
  private readonly coinPool: ActiveCoin[] = [];
  private readonly sparkles: ParticleItem[] = [];
  private readonly sparkleMesh: THREE.InstancedMesh;
  private readonly dustParticles: ParticleItem[] = [];
  private readonly dustMesh: THREE.InstancedMesh;

  private readonly speedStreaks: SpeedStreak[] = [];
  private readonly speedStreaksMesh: THREE.InstancedMesh;

  private readonly abyssFloor: THREE.Mesh;
  private readonly leftHorizonRidge: THREE.Mesh;
  private readonly rightHorizonRidge: THREE.Mesh;
  private readonly distantTemplePyramid: THREE.Group;

  private segmentCounter = 0;
  private nextSpawnZ = -42;
  private lastHadGap = false;
  private quality: GraphicsQuality = 'medium';

  private deckMats!: Record<BiomeId, THREE.MeshStandardMaterial>;
  private stoneAccentMat!: THREE.MeshStandardMaterial;
  private carvedBronzeMat!: THREE.MeshStandardMaterial;
  private hazardMat!: THREE.MeshStandardMaterial;
  private goldMat!: THREE.MeshStandardMaterial;
  private darkSlateMat!: THREE.MeshStandardMaterial;
  private timberMat!: THREE.MeshStandardMaterial;
  private mossMat!: THREE.MeshStandardMaterial;
  private foliageMat!: THREE.MeshStandardMaterial;
  private palmLeafMat!: THREE.MeshStandardMaterial;
  private ropeMat!: THREE.MeshStandardMaterial;
  private crystalMat!: THREE.MeshStandardMaterial;
  private flameMat!: THREE.MeshBasicMaterial;
  private gapLipMat!: THREE.MeshStandardMaterial;

  constructor(textures: GameTextureSet) {
    this.textures = textures;
    this.initMaterials();

    // Distant jungle / canyon abyss floor
    const abyssGeo = this.trackGeo(new THREE.PlaneGeometry(260, 340));
    const abyssMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0b1c17,
        roughness: 0.95,
        metalness: 0.0,
      }),
    );
    this.abyssFloor = new THREE.Mesh(abyssGeo, abyssMat);
    this.abyssFloor.rotation.x = -Math.PI / 2;
    this.abyssFloor.position.set(0, -14, -90);
    this.root.add(this.abyssFloor);

    // Distant canyon & jungle horizon ridges
    const ridgeGeo = this.trackGeo(new THREE.BoxGeometry(18, 28, 320));
    const ridgeMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x132a20,
        roughness: 0.95,
        metalness: 0.0,
      }),
    );
    this.leftHorizonRidge = new THREE.Mesh(ridgeGeo, ridgeMat);
    this.leftHorizonRidge.position.set(-40, -2, -100);
    this.root.add(this.leftHorizonRidge);

    this.rightHorizonRidge = new THREE.Mesh(ridgeGeo, ridgeMat);
    this.rightHorizonRidge.position.set(40, -2, -100);
    this.root.add(this.rightHorizonRidge);

    // Distant iconic ziggurat silhouette on the horizon for classic adventure scale
    this.distantTemplePyramid = new THREE.Group();
    for (let tier = 0; tier < 4; tier++) {
      const size = 28 - tier * 5.5;
      const stepMesh = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(size, 4.5, size)),
        this.stoneAccentMat,
      );
      stepMesh.position.y = tier * 4.2;
      this.distantTemplePyramid.add(stepMesh);
    }
    const summitShrine = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(6, 5, 6)),
      this.goldMat,
    );
    summitShrine.position.y = 17.5;
    this.distantTemplePyramid.add(summitShrine);
    this.distantTemplePyramid.position.set(22, -4, -145);
    this.root.add(this.distantTemplePyramid);

    // Pooled segments
    for (let i = 0; i < SEGMENT_POOL_SIZE; i++) {
      const slot = this.createSegmentSlot();
      this.segments.push(slot);
      this.root.add(slot.group);
    }

    // Pooled multi-part obstacles
    const kinds: ObstacleKind[] = ['lowStone', 'lowLog', 'overheadArch', 'overheadGate', 'tallMonolith'];
    for (const kind of kinds) {
      for (let i = 0; i < 12; i++) {
        const obs = this.createObstacle(kind);
        obs.mesh.visible = false;
        this.obstaclePool[kind].push(obs);
        this.root.add(obs.mesh);
      }
    }

    // Pooled Sunstone Coins
    const coinDiscGeo = this.trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 16));
    const coinRingGeo = this.trackGeo(new THREE.TorusGeometry(0.28, 0.045, 7, 16));
    const coinCenterGeo = this.trackGeo(new THREE.OctahedronGeometry(0.11, 0));
    const coinRimMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xb45309,
        emissiveIntensity: 0.35,
        roughness: 0.18,
        metalness: 0.94,
      }),
    );
    const coinGemMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2dd4bf,
        emissive: 0x0f766e,
        emissiveIntensity: 0.45,
        roughness: 0.2,
        metalness: 0.4,
      }),
    );

    for (let i = 0; i < 160; i++) {
      const g = new THREE.Group();
      const disc = new THREE.Mesh(coinDiscGeo, this.goldMat);
      disc.rotation.x = Math.PI / 2;
      disc.castShadow = true;
      g.add(disc);

      const ring = new THREE.Mesh(coinRingGeo, coinRimMat);
      ring.position.z = 0.05;
      g.add(ring);

      const ringBack = new THREE.Mesh(coinRingGeo, coinRimMat);
      ringBack.position.z = -0.05;
      g.add(ringBack);

      const gem = new THREE.Mesh(coinCenterGeo, coinGemMat);
      gem.scale.set(1, 1, 0.65);
      g.add(gem);

      g.visible = false;
      this.root.add(g);
      this.coinPool.push({
        mesh: g,
        x: 0,
        y: 1,
        z: 0,
        phase: (i * 0.45) % (Math.PI * 2),
        active: false,
      });
    }

    // Pooled sparkle particles (96 instances)
    const sparkGeo = this.trackGeo(new THREE.OctahedronGeometry(0.11, 0));
    const sparkMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0xfde047 }));
    this.sparkleMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, 96);
    this.sparkleMesh.frustumCulled = false;
    for (let i = 0; i < 96; i++) {
      this.sparkles.push({
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.4,
        scale: 0,
        gravity: 14,
      });
      _mat4.makeScale(0, 0, 0);
      this.sparkleMesh.setMatrixAt(i, _mat4);
    }
    this.sparkleMesh.instanceMatrix.needsUpdate = true;
    this.root.add(this.sparkleMesh);

    // Pooled dust puff particles (48 instances) for jump takeoff/landing
    const dustGeo = this.trackGeo(new THREE.DodecahedronGeometry(0.14, 0));
    const dustMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xd6c7a9,
        transparent: true,
        opacity: 0.55,
      }),
    );
    this.dustMesh = new THREE.InstancedMesh(dustGeo, dustMat, 48);
    this.dustMesh.frustumCulled = false;
    for (let i = 0; i < 48; i++) {
      this.dustParticles.push({
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.35,
        scale: 0,
        gravity: 3,
      });
      _mat4.makeScale(0, 0, 0);
      this.dustMesh.setMatrixAt(i, _mat4);
    }
    this.dustMesh.instanceMatrix.needsUpdate = true;
    this.root.add(this.dustMesh);

    // Pooled speed wind streaks (24 instances) along peripheral track edges
    const streakGeo = this.trackGeo(new THREE.BoxGeometry(0.035, 0.035, 3.2));
    const streakMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfef3c7,
        transparent: true,
        opacity: 0.32,
      }),
    );
    this.speedStreaksMesh = new THREE.InstancedMesh(streakGeo, streakMat, 24);
    this.speedStreaksMesh.frustumCulled = false;
    for (let i = 0; i < 24; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      this.speedStreaks.push({
        x: side * (3.8 + (i % 5) * 0.7),
        y: 0.8 + (i % 4) * 0.9,
        z: -i * 2.5,
        speedMul: 1.4 + (i % 3) * 0.25,
      });
    }
    this.root.add(this.speedStreaksMesh);

    this.reset(16.2);
  }

  public setQuality(quality: GraphicsQuality): void {
    this.quality = quality;
    this.speedStreaksMesh.visible = quality !== 'low';
  }

  private trackGeo<T extends THREE.BufferGeometry>(geo: T): T {
    this.sharedGeos.push(geo);
    return geo;
  }

  private trackMat<T extends THREE.Material>(mat: T): T {
    this.sharedMats.push(mat);
    return mat;
  }

  private initMaterials(): void {
    this.deckMats = {
      temple: this.trackMat(
        new THREE.MeshStandardMaterial({
          map: this.textures.templeColor,
          bumpMap: this.textures.templeBump,
          bumpScale: 0.04,
          roughness: 0.82,
          metalness: 0.04,
        }),
      ),
      jungle: this.trackMat(
        new THREE.MeshStandardMaterial({
          map: this.textures.jungleColor,
          bumpMap: this.textures.jungleBump,
          bumpScale: 0.045,
          roughness: 0.88,
          metalness: 0.02,
        }),
      ),
      bridge: this.trackMat(
        new THREE.MeshStandardMaterial({
          map: this.textures.bridgeColor,
          bumpMap: this.textures.bridgeBump,
          bumpScale: 0.05,
          roughness: 0.86,
          metalness: 0.05,
        }),
      ),
      underground: this.trackMat(
        new THREE.MeshStandardMaterial({
          map: this.textures.undergroundColor,
          bumpMap: this.textures.undergroundBump,
          bumpScale: 0.05,
          roughness: 0.62,
          metalness: 0.12,
        }),
      ),
      passage: this.trackMat(
        new THREE.MeshStandardMaterial({
          map: this.textures.passageColor,
          bumpMap: this.textures.passageBump,
          bumpScale: 0.045,
          roughness: 0.72,
          metalness: 0.1,
        }),
      ),
    };

    this.stoneAccentMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x9c8b6e,
        roughness: 0.8,
        metalness: 0.05,
      }),
    );

    this.carvedBronzeMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x8a5a36,
        roughness: 0.42,
        metalness: 0.65,
      }),
    );

    this.hazardMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: this.textures.hazardStoneColor,
        roughness: 0.52,
        metalness: 0.16,
      }),
    );

    this.goldMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0x92400e,
        emissiveIntensity: 0.25,
        roughness: 0.2,
        metalness: 0.92,
      }),
    );

    this.darkSlateMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x26313a,
        roughness: 0.72,
        metalness: 0.16,
      }),
    );

    this.timberMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x6b4226,
        roughness: 0.86,
        metalness: 0.03,
      }),
    );

    this.mossMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b6e35,
        roughness: 0.9,
        metalness: 0.0,
      }),
    );

    this.foliageMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2f7d32,
        roughness: 0.76,
        metalness: 0.02,
      }),
    );

    this.palmLeafMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x4ca644,
        roughness: 0.7,
        metalness: 0.02,
      }),
    );

    this.ropeMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xc29b61,
        roughness: 0.92,
        metalness: 0.0,
      }),
    );

    this.crystalMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2dd4bf,
        emissive: 0x14b8a6,
        emissiveIntensity: 0.85,
        roughness: 0.18,
        metalness: 0.25,
      }),
    );

    this.flameMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0xff9b26 }));

    this.gapLipMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.55,
        roughness: 0.35,
        metalness: 0.35,
      }),
    );
  }

  private createSegmentSlot(): SegmentSlot {
    const group = new THREE.Group();
    const torchFlames: THREE.Mesh[] = [];

    const fullWidth = TRACK_HALF_WIDTH * 2;
    const endLen = (SEGMENT_LENGTH - GAP_HALF_LEN * 2) * 0.5;
    const frontGeo = this.trackGeo(new THREE.BoxGeometry(fullWidth, 0.7, endLen));
    const slabW = fullWidth / 3;
    const slabGeo = this.trackGeo(new THREE.BoxGeometry(slabW, 0.7, GAP_HALF_LEN * 2));
    const warnGeo = this.trackGeo(new THREE.BoxGeometry(slabW - 0.16, 0.1, 0.2));

    const skins = {} as Record<BiomeId, THREE.Group>;
    const laneSlabs = {} as Record<BiomeId, [THREE.Mesh, THREE.Mesh, THREE.Mesh]>;

    const buildBaseDeck = (biome: BiomeId, skinGroup: THREE.Group): [THREE.Mesh, THREE.Mesh, THREE.Mesh] => {
      const mat = this.deckMats[biome];

      const front = new THREE.Mesh(frontGeo, mat);
      front.position.set(0, -0.35, -endLen * 0.5);
      front.receiveShadow = true;
      skinGroup.add(front);

      const back = new THREE.Mesh(frontGeo, mat);
      back.position.set(0, -0.35, -SEGMENT_LENGTH + endLen * 0.5);
      back.receiveShadow = true;
      skinGroup.add(back);

      const slabs: THREE.Mesh[] = [];
      for (let i = 0; i < 3; i++) {
        const laneX = (i - 1) * LANE_WIDTH;
        const slab = new THREE.Mesh(slabGeo, mat);
        slab.position.set(laneX, -0.35, GAP_CENTER_OFFSET);
        slab.receiveShadow = true;
        skinGroup.add(slab);
        slabs.push(slab);
      }
      return slabs as [THREE.Mesh, THREE.Mesh, THREE.Mesh];
    };

    const addTorch = (parent: THREE.Group, x: number, y: number, z: number) => {
      const stand = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.11, 0.16, 1.35, 7)),
        this.darkSlateMat,
      );
      stand.position.set(x, y + 0.675, z);
      stand.castShadow = true;
      parent.add(stand);

      const bowl = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.24, 0.13, 0.22, 8)),
        this.goldMat,
      );
      bowl.position.set(x, y + 1.4, z);
      parent.add(bowl);

      const flame = new THREE.Mesh(
        this.trackGeo(new THREE.ConeGeometry(0.15, 0.44, 6)),
        this.flameMat,
      );
      flame.position.set(x, y + 1.66, z);
      parent.add(flame);
      torchFlames.push(flame);
    };

    const addPalmTree = (parent: THREE.Group, x: number, z: number, heightScale = 1) => {
      const tree = new THREE.Group();
      tree.position.set(x, -1.2, z);

      const trunk = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.18, 0.34, 5.8 * heightScale, 7)),
        this.timberMat,
      );
      trunk.position.y = 2.9 * heightScale;
      trunk.rotation.z = x < 0 ? -0.14 : 0.14;
      trunk.castShadow = true;
      tree.add(trunk);

      const crownX = x < 0 ? 0.35 : -0.35;
      const crownY = 5.7 * heightScale;
      for (let f = 0; f < 5; f++) {
        const angle = (f / 5) * Math.PI * 2;
        const frond = new THREE.Mesh(
          this.trackGeo(new THREE.ConeGeometry(0.45, 2.5, 5)),
          this.palmLeafMat,
        );
        frond.position.set(crownX + Math.cos(angle) * 0.9, crownY, Math.sin(angle) * 0.9);
        frond.rotation.z = -Math.cos(angle) * 1.15;
        frond.rotation.x = Math.sin(angle) * 1.15;
        tree.add(frond);
      }
      parent.add(tree);
    };

    // 1. ANCIENT STONE TEMPLE
    {
      const g = new THREE.Group();
      laneSlabs.temple = buildBaseDeck('temple', g);

      const curbGeo = this.trackGeo(new THREE.BoxGeometry(0.55, 0.72, SEGMENT_LENGTH));
      for (const side of [-1, 1]) {
        const curb = new THREE.Mesh(curbGeo, this.stoneAccentMat);
        curb.position.set(side * (TRACK_HALF_WIDTH + 0.25), 0.18, -SEGMENT_LENGTH * 0.5);
        curb.receiveShadow = true;
        curb.castShadow = true;
        g.add(curb);

        // Stepped carved sandstone colonnade pillar with golden capital
        const pillar = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(0.95, 3.6, 0.95)),
          this.stoneAccentMat,
        );
        pillar.position.set(side * (TRACK_HALF_WIDTH + 0.75), 1.6, -3.5);
        pillar.castShadow = true;
        pillar.receiveShadow = true;
        g.add(pillar);

        const reliefBand = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(1.02, 0.45, 1.02)),
          this.carvedBronzeMat,
        );
        reliefBand.position.set(side * (TRACK_HALF_WIDTH + 0.75), 2.1, -3.5);
        g.add(reliefBand);

        const cap = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(1.2, 0.35, 1.2)),
          this.goldMat,
        );
        cap.position.set(side * (TRACK_HALF_WIDTH + 0.75), 3.55, -3.5);
        g.add(cap);

        addTorch(g, side * (TRACK_HALF_WIDTH + 0.28), 0.54, -11.5);
      }

      // Grand carved overhead temple lintel spanning high above track (pure scenery, high clearance y = 5.4m)
      const templeCrossbeam = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(10.6, 0.85, 1.05)),
        this.stoneAccentMat,
      );
      templeCrossbeam.position.set(0, 5.2, -3.5);
      g.add(templeCrossbeam);

      const sunCrest = new THREE.Mesh(
        this.trackGeo(new THREE.OctahedronGeometry(0.55, 0)),
        this.goldMat,
      );
      sunCrest.position.set(0, 5.2, -2.9);
      g.add(sunCrest);

      addPalmTree(g, -7.4, -7.0, 1.05);
      addPalmTree(g, 7.6, -12.5, 0.95);

      skins.temple = g;
      group.add(g);
    }

    // 2. DENSE JUNGLE
    {
      const g = new THREE.Group();
      laneSlabs.jungle = buildBaseDeck('jungle', g);

      const shoulderGeo = this.trackGeo(new THREE.BoxGeometry(4.8, 0.85, SEGMENT_LENGTH));
      for (const side of [-1, 1]) {
        const shoulder = new THREE.Mesh(shoulderGeo, this.mossMat);
        shoulder.position.set(side * (TRACK_HALF_WIDTH + 2.35), -0.25, -SEGMENT_LENGTH * 0.5);
        shoulder.receiveShadow = true;
        g.add(shoulder);
      }

      const buildJungleTree = (x: number, z: number, scale: number) => {
        const tree = new THREE.Group();
        tree.position.set(x, 0, z);
        const trunk = new THREE.Mesh(
          this.trackGeo(new THREE.CylinderGeometry(0.28 * scale, 0.44 * scale, 5.4 * scale, 7)),
          this.timberMat,
        );
        trunk.position.y = 2.7 * scale;
        trunk.castShadow = true;
        tree.add(trunk);

        const canopyA = new THREE.Mesh(
          this.trackGeo(new THREE.DodecahedronGeometry(1.75 * scale, 1)),
          this.foliageMat,
        );
        canopyA.position.set(0, 5.6 * scale, 0);
        canopyA.scale.set(1.25, 0.78, 1.25);
        canopyA.castShadow = true;
        tree.add(canopyA);

        const canopyB = new THREE.Mesh(
          this.trackGeo(new THREE.DodecahedronGeometry(1.3 * scale, 1)),
          this.palmLeafMat,
        );
        canopyB.position.set(x < 0 ? 0.8 * scale : -0.8 * scale, 4.8 * scale, 0.4);
        canopyB.scale.set(1.15, 0.72, 1.15);
        tree.add(canopyB);
        g.add(tree);
      };

      buildJungleTree(-6.2, -3.2, 1.1);
      buildJungleTree(6.4, -7.8, 1.15);
      buildJungleTree(-6.6, -12.8, 0.95);
      buildJungleTree(6.1, -14.2, 0.92);

      // Swaying overhanging liana vine arch (high clearance y = 5.5m)
      const vineArch = new THREE.Mesh(
        this.trackGeo(new THREE.TorusGeometry(5.5, 0.14, 6, 14, Math.PI)),
        this.foliageMat,
      );
      vineArch.position.set(0, 2.2, -8.0);
      g.add(vineArch);

      addTorch(g, -TRACK_HALF_WIDTH - 0.35, 0.15, -8.0);
      addTorch(g, TRACK_HALF_WIDTH + 0.35, 0.15, -8.0);

      skins.jungle = g;
      group.add(g);
    }

    // 3. BROKEN BRIDGE
    {
      const g = new THREE.Group();
      laneSlabs.bridge = buildBaseDeck('bridge', g);

      const railGeo = this.trackGeo(new THREE.CylinderGeometry(0.055, 0.055, SEGMENT_LENGTH, 6));
      const postGeo = this.trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 1.65, 7));
      const pilingGeo = this.trackGeo(new THREE.CylinderGeometry(0.22, 0.16, 14, 7));

      for (const side of [-1, 1]) {
        const railX = side * (TRACK_HALF_WIDTH + 0.12);
        for (const ry of [0.65, 1.15]) {
          const rail = new THREE.Mesh(railGeo, this.ropeMat);
          rail.rotation.x = Math.PI / 2;
          rail.position.set(railX, ry, -SEGMENT_LENGTH * 0.5);
          g.add(rail);
        }

        for (const pz of [-2.5, -8.0, -13.5]) {
          const post = new THREE.Mesh(postGeo, this.timberMat);
          post.position.set(railX, 0.72, pz);
          post.castShadow = true;
          g.add(post);
        }

        for (const pz of [-3.0, -13.0]) {
          const piling = new THREE.Mesh(pilingGeo, this.timberMat);
          piling.position.set(side * (TRACK_HALF_WIDTH - 0.3), -7.2, pz);
          g.add(piling);
        }

        const lanternPost = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(0.16, 2.6, 0.16)),
          this.timberMat,
        );
        lanternPost.position.set(side * (TRACK_HALF_WIDTH + 0.25), 1.2, -5.2);
        g.add(lanternPost);

        const lanternGlow = new THREE.Mesh(
          this.trackGeo(new THREE.OctahedronGeometry(0.2, 0)),
          this.flameMat,
        );
        lanternGlow.position.set(side * (TRACK_HALF_WIDTH - 0.02), 2.25, -5.2);
        g.add(lanternGlow);
        torchFlames.push(lanternGlow);
      }

      const spireGeo = this.trackGeo(new THREE.ConeGeometry(2.6, 15, 6));
      const spireL = new THREE.Mesh(spireGeo, this.darkSlateMat);
      spireL.position.set(-11.5, -3.5, -9);
      g.add(spireL);
      const spireR = new THREE.Mesh(spireGeo, this.darkSlateMat);
      spireR.position.set(12.2, -4.5, -4);
      g.add(spireR);

      skins.bridge = g;
      group.add(g);
    }

    // 4. UNDERGROUND RUINS
    {
      const g = new THREE.Group();
      laneSlabs.underground = buildBaseDeck('underground', g);

      const wallGeo = this.trackGeo(new THREE.BoxGeometry(1.8, 7.2, SEGMENT_LENGTH));
      const ribGeo = this.trackGeo(new THREE.TorusGeometry(5.2, 0.48, 7, 16, Math.PI));

      for (const side of [-1, 1]) {
        const wall = new THREE.Mesh(wallGeo, this.darkSlateMat);
        wall.position.set(side * (TRACK_HALF_WIDTH + 1.05), 3.1, -SEGMENT_LENGTH * 0.5);
        wall.receiveShadow = true;
        g.add(wall);

        // Broken ruined stone column stumps
        const stump = new THREE.Mesh(
          this.trackGeo(new THREE.CylinderGeometry(0.45, 0.52, 2.2, 8)),
          this.stoneAccentMat,
        );
        stump.position.set(side * (TRACK_HALF_WIDTH + 0.15), 1.1, -11.5);
        stump.rotation.z = side * 0.08;
        g.add(stump);

        // Glowing teal crystal clusters
        for (let c = 0; c < 3; c++) {
          const crystal = new THREE.Mesh(
            this.trackGeo(new THREE.ConeGeometry(0.2, 1.0 + c * 0.25, 5)),
            this.crystalMat,
          );
          crystal.position.set(side * (TRACK_HALF_WIDTH + 0.05), 0.7 + c * 0.24, -6.4 - c * 0.45);
          crystal.rotation.z = side * 0.55;
          crystal.rotation.x = (c - 1) * 0.22;
          g.add(crystal);
        }
      }

      for (const rz of [-3.5, -11.5]) {
        const rib = new THREE.Mesh(ribGeo, this.stoneAccentMat);
        rib.position.set(0, 1.8, rz);
        g.add(rib);
      }

      const ceiling = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(11.6, 0.8, SEGMENT_LENGTH)),
        this.darkSlateMat,
      );
      ceiling.position.set(0, 7.2, -SEGMENT_LENGTH * 0.5);
      g.add(ceiling);

      skins.underground = g;
      group.add(g);
    }

    // 5. TORCH-LIT PASSAGE
    {
      const g = new THREE.Group();
      laneSlabs.passage = buildBaseDeck('passage', g);

      const wallGeo = this.trackGeo(new THREE.BoxGeometry(1.4, 6.2, SEGMENT_LENGTH));
      const pilasterGeo = this.trackGeo(new THREE.BoxGeometry(0.75, 5.8, 0.85));

      for (const side of [-1, 1]) {
        const wall = new THREE.Mesh(wallGeo, this.carvedBronzeMat);
        wall.position.set(side * (TRACK_HALF_WIDTH + 0.85), 2.75, -SEGMENT_LENGTH * 0.5);
        wall.receiveShadow = true;
        g.add(wall);

        for (const pz of [-2.8, -8.0, -13.2]) {
          const pilaster = new THREE.Mesh(pilasterGeo, this.stoneAccentMat);
          pilaster.position.set(side * (TRACK_HALF_WIDTH + 0.25), 2.6, pz);
          g.add(pilaster);

          const goldTrim = new THREE.Mesh(
            this.trackGeo(new THREE.BoxGeometry(0.82, 0.24, 0.92)),
            this.goldMat,
          );
          goldTrim.position.set(side * (TRACK_HALF_WIDTH + 0.25), 3.6, pz);
          g.add(goldTrim);

          addTorch(g, side * (TRACK_HALF_WIDTH - 0.14), 1.35, pz);
        }
      }

      // Dramatic vaulted bronze-and-stone ceiling beams
      for (const bz of [-2.8, -10.5]) {
        const archBeam = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(9.6, 0.72, 0.95)),
          this.stoneAccentMat,
        );
        archBeam.position.set(0, 5.7, bz);
        g.add(archBeam);
      }

      const roof = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(10.8, 0.65, SEGMENT_LENGTH)),
        this.darkSlateMat,
      );
      roof.position.set(0, 6.2, -SEGMENT_LENGTH * 0.5);
      g.add(roof);

      skins.passage = g;
      group.add(g);
    }

    // Gap edge warning lips
    const gapWarnLips: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const lip = new THREE.Mesh(warnGeo, this.gapLipMat);
      lip.position.set((i - 1) * LANE_WIDTH, 0.04, GAP_CENTER_OFFSET + GAP_HALF_LEN + 0.1);
      lip.visible = false;
      group.add(lip);
      gapWarnLips.push(lip);
    }

    return {
      group,
      zStart: 0,
      biome: 'temple',
      gapLanes: [false, false, false],
      hasGap: false,
      skins,
      laneSlabs,
      gapWarnLips: gapWarnLips as [THREE.Mesh, THREE.Mesh, THREE.Mesh],
      torchFlames,
    };
  }

  private createObstacle(kind: ObstacleKind): ActiveObstacle {
    const mesh = new THREE.Group();
    let minY = 0;
    let maxY = 1.05;
    let halfWidth = 0.85;
    let halfDepth = 0.42;

    if (kind === 'lowStone') {
      const base = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(1.92, 0.88, 0.56)),
        this.stoneAccentMat,
      );
      base.position.y = 0.44;
      base.castShadow = true;
      base.receiveShadow = true;
      mesh.add(base);

      const stripe = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(1.96, 0.28, 0.6)),
        this.hazardMat,
      );
      stripe.position.y = 0.72;
      mesh.add(stripe);

      for (const side of [-1, 1]) {
        const bollard = new THREE.Mesh(
          this.trackGeo(new THREE.CylinderGeometry(0.16, 0.2, 1.05, 8)),
          this.goldMat,
        );
        bollard.position.set(side * 0.96, 0.525, 0);
        bollard.castShadow = true;
        mesh.add(bollard);
      }

      minY = 0;
      maxY = 0.98;
      halfWidth = 0.92;
      halfDepth = 0.34;
    } else if (kind === 'lowLog') {
      const log = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.36, 0.4, 2.05, 10)),
        this.timberMat,
      );
      log.rotation.z = Math.PI / 2;
      log.position.y = 0.56;
      log.castShadow = true;
      log.receiveShadow = true;
      mesh.add(log);

      const mossCap = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(1.5, 0.16, 0.44)),
        this.mossMat,
      );
      mossCap.position.y = 0.88;
      mesh.add(mossCap);

      for (const side of [-1, 1]) {
        const cradle = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(0.28, 0.42, 0.62)),
          this.stoneAccentMat,
        );
        cradle.position.set(side * 0.82, 0.21, 0);
        cradle.castShadow = true;
        mesh.add(cradle);

        const spike = new THREE.Mesh(
          this.trackGeo(new THREE.ConeGeometry(0.12, 0.35, 6)),
          this.hazardMat,
        );
        spike.position.set(side * 0.48, 1.02, 0);
        mesh.add(spike);
      }

      minY = 0;
      maxY = 0.96;
      halfWidth = 0.94;
      halfDepth = 0.36;
    } else if (kind === 'overheadArch') {
      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(0.28, 2.55, 0.45)),
          this.stoneAccentMat,
        );
        post.position.set(side * 1.02, 1.275, 0);
        post.castShadow = true;
        mesh.add(post);
      }

      const beam = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(2.28, 1.22, 0.64)),
        this.stoneAccentMat,
      );
      beam.position.y = 1.72;
      beam.castShadow = true;
      mesh.add(beam);

      const hazardTrim = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(2.24, 0.24, 0.68)),
        this.hazardMat,
      );
      hazardTrim.position.y = 1.2;
      mesh.add(hazardTrim);

      const topOrnament = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(1.4, 0.35, 0.5)),
        this.goldMat,
      );
      topOrnament.position.y = 2.48;
      mesh.add(topOrnament);

      minY = 1.08;
      maxY = 2.75;
      halfWidth = 0.88;
      halfDepth = 0.36;
    } else if (kind === 'overheadGate') {
      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(
          this.trackGeo(new THREE.CylinderGeometry(0.14, 0.17, 2.55, 8)),
          this.timberMat,
        );
        post.position.set(side * 1.02, 1.275, 0);
        post.castShadow = true;
        mesh.add(post);
      }

      const crossbar = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 2.34, 10)),
        this.timberMat,
      );
      crossbar.rotation.z = Math.PI / 2;
      crossbar.position.y = 1.48;
      crossbar.castShadow = true;
      mesh.add(crossbar);

      const shieldPanel = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(1.85, 0.88, 0.42)),
        this.hazardMat,
      );
      shieldPanel.position.y = 1.56;
      shieldPanel.castShadow = true;
      mesh.add(shieldPanel);

      const crest = new THREE.Mesh(
        this.trackGeo(new THREE.OctahedronGeometry(0.28, 0)),
        this.goldMat,
      );
      crest.position.y = 2.15;
      mesh.add(crest);

      minY = 1.08;
      maxY = 2.6;
      halfWidth = 0.88;
      halfDepth = 0.34;
    } else {
      const plinth = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(1.65, 0.45, 1.2)),
        this.stoneAccentMat,
      );
      plinth.position.y = 0.225;
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      mesh.add(plinth);

      const shaft = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(1.32, 2.85, 0.92)),
        this.darkSlateMat,
      );
      shaft.position.y = 1.85;
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      mesh.add(shaft);

      const runeBand = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(1.38, 0.32, 0.96)),
        this.crystalMat,
      );
      runeBand.position.y = 1.65;
      mesh.add(runeBand);

      const crown = new THREE.Mesh(
        this.trackGeo(new THREE.ConeGeometry(0.86, 0.85, 4)),
        this.goldMat,
      );
      crown.rotation.y = Math.PI / 4;
      crown.position.y = 3.65;
      crown.castShadow = true;
      mesh.add(crown);

      minY = 0;
      maxY = 3.8;
      halfWidth = 0.72;
      halfDepth = 0.48;
    }

    return {
      kind,
      mesh,
      lane: 0,
      z: 0,
      minY,
      maxY,
      halfWidth,
      halfDepth,
      active: false,
      wasClose: false,
      nearMissChecked: false,
    };
  }

  private acquireObstacle(kind: ObstacleKind): ActiveObstacle | null {
    const pool = this.obstaclePool[kind];
    for (const item of pool) {
      if (!item.active) {
        item.active = true;
        item.wasClose = false;
        item.nearMissChecked = false;
        item.mesh.visible = true;
        return item;
      }
    }
    return null;
  }

  private spawnCoin(x: number, y: number, z: number): void {
    for (const coin of this.coinPool) {
      if (!coin.active) {
        coin.active = true;
        coin.x = x;
        coin.y = y;
        coin.z = z;
        coin.mesh.position.set(x, y, z);
        coin.mesh.visible = true;
        return;
      }
    }
  }

  private spawnCoinLine(lane: LaneIndex, zStart: number, count: number, spacing = 1.9, y = 0.95): void {
    const x = lane * LANE_WIDTH;
    for (let i = 0; i < count; i++) {
      this.spawnCoin(x, y, zStart - i * spacing);
    }
  }

  private spawnCoinArc(lane: LaneIndex, zCenter: number, count = 5, peakY = 2.35): void {
    const x = lane * LANE_WIDTH;
    const span = 5.4;
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const z = zCenter + (0.5 - t) * span;
      const arch = Math.sin(t * Math.PI);
      const y = 0.9 + arch * (peakY - 0.9);
      this.spawnCoin(x, y, z);
    }
  }

  public emitSparkleBurst(x: number, y: number, z: number, count = 10): void {
    const targetCount = this.quality === 'low' ? Math.min(4, count) : count;
    let spawned = 0;
    for (const s of this.sparkles) {
      if (!s.active) {
        s.active = true;
        s.pos.set(x, y, z);
        const angle = Math.random() * Math.PI * 2;
        const speed = 2.4 + Math.random() * 4.2;
        s.vel.set(Math.cos(angle) * speed, 2.5 + Math.random() * 4.0, Math.sin(angle) * speed);
        s.life = 0;
        s.maxLife = 0.34 + Math.random() * 0.2;
        s.scale = 0.8 + Math.random() * 0.7;
        spawned++;
        if (spawned >= targetCount) break;
      }
    }
  }

  public emitDustBurst(x: number, y: number, z: number, count = 7): void {
    const targetCount = this.quality === 'low' ? 3 : count;
    let spawned = 0;
    for (const d of this.dustParticles) {
      if (!d.active) {
        d.active = true;
        d.pos.set(x + (Math.random() - 0.5) * 0.4, y + 0.08, z + (Math.random() - 0.5) * 0.3);
        const angle = Math.random() * Math.PI * 2;
        const spd = 1.4 + Math.random() * 2.2;
        d.vel.set(Math.cos(angle) * spd, 0.8 + Math.random() * 1.4, Math.sin(angle) * spd);
        d.life = 0;
        d.maxLife = 0.28 + Math.random() * 0.14;
        d.scale = 0.75 + Math.random() * 0.65;
        spawned++;
        if (spawned >= targetCount) break;
      }
    }
  }

  private configureSegment(slot: SegmentSlot, zStart: number, allowGap: boolean): void {
    slot.zStart = zStart;
    slot.group.position.set(0, 0, zStart);

    const biomeIdx = Math.floor(this.segmentCounter / SEGMENTS_PER_BIOME) % BIOME_ORDER.length;
    const biome = BIOME_ORDER[biomeIdx];
    slot.biome = biome;
    this.segmentCounter++;

    for (const b of BIOME_ORDER) {
      slot.skins[b].visible = b === biome;
    }

    const gapLanes: [boolean, boolean, boolean] = [false, false, false];
    let hasGap = false;
    // Gaps appear primarily in bridge, temple, and underground sections (not back-to-back)
    const gapChance = biome === 'bridge' ? 0.34 : biome === 'temple' || biome === 'underground' ? 0.2 : 0;
    if (allowGap && !this.lastHadGap && gapChance > 0 && Math.random() < gapChance) {
      hasGap = true;
      const roll = Math.random();
      if (roll < 0.4) {
        gapLanes[0] = true;
        gapLanes[1] = true;
        gapLanes[2] = true;
      } else if (roll < 0.74) {
        const safe = Math.floor(Math.random() * 3);
        gapLanes[0] = safe !== 0;
        gapLanes[1] = safe !== 1;
        gapLanes[2] = safe !== 2;
      } else {
        const broken = Math.floor(Math.random() * 3);
        gapLanes[broken] = true;
      }
    }

    slot.gapLanes = gapLanes;
    slot.hasGap = hasGap;
    this.lastHadGap = hasGap;

    const slabs = slot.laneSlabs[biome];
    for (let i = 0; i < 3; i++) {
      slabs[i].visible = !gapLanes[i];
      slot.gapWarnLips[i].visible = gapLanes[i];
    }

    const gapWorldZ = zStart + GAP_CENTER_OFFSET;
    if (hasGap) {
      if (gapLanes[0] && gapLanes[1] && gapLanes[2]) {
        const arcLane = ([-1, 0, 1] as LaneIndex[])[Math.floor(Math.random() * 3)];
        this.spawnCoinArc(arcLane, gapWorldZ, 5, 2.45);
      } else {
        const safeLanes: LaneIndex[] = [];
        if (!gapLanes[0]) safeLanes.push(-1);
        if (!gapLanes[1]) safeLanes.push(0);
        if (!gapLanes[2]) safeLanes.push(1);
        const chosen = safeLanes[Math.floor(Math.random() * safeLanes.length)];
        this.spawnCoinLine(chosen, gapWorldZ + 2.5, 4, 1.8, 0.95);
      }
    }
  }

  private spawnObstaclePattern(z: number, difficulty: number): void {
    for (const seg of this.segments) {
      if (seg.hasGap) {
        const gapZ = seg.zStart + GAP_CENTER_OFFSET;
        if (Math.abs(z - gapZ) < 9.5) {
          return;
        }
      }
    }

    const lanes: LaneIndex[] = [-1, 0, 1];
    const randLane = (): LaneIndex => lanes[Math.floor(Math.random() * 3)];

    const placeObs = (kind: ObstacleKind, lane: LaneIndex, zPos: number) => {
      const obs = this.acquireObstacle(kind);
      if (!obs) return;
      obs.lane = lane;
      obs.z = zPos;
      obs.mesh.position.set(lane * LANE_WIDTH, 0, zPos);
    };

    const patternRoll = Math.random();

    if (difficulty < 0.22) {
      const lane = randLane();
      if (patternRoll < 0.35) {
        const kind: ObstacleKind = Math.random() < 0.5 ? 'lowStone' : 'lowLog';
        placeObs(kind, lane, z);
        this.spawnCoinArc(lane, z, 5, 2.3);
      } else if (patternRoll < 0.65) {
        const kind: ObstacleKind = Math.random() < 0.5 ? 'overheadArch' : 'overheadGate';
        placeObs(kind, lane, z);
        this.spawnCoinLine(lane, z + 2.8, 4, 1.8, 0.55);
      } else {
        placeObs('tallMonolith', lane, z);
        const safeLanes = lanes.filter((l) => l !== lane);
        this.spawnCoinLine(safeLanes[Math.floor(Math.random() * safeLanes.length)], z + 3.0, 4, 1.8, 0.95);
      }
      return;
    }

    if (patternRoll < 0.24) {
      const useAllThree = difficulty > 0.45 && Math.random() < 0.55;
      const kind: ObstacleKind = Math.random() < 0.5 ? 'lowStone' : 'lowLog';
      if (useAllThree) {
        for (const l of lanes) placeObs(kind, l, z);
        this.spawnCoinArc(randLane(), z, 5, 2.35);
      } else {
        const open = randLane();
        for (const l of lanes) {
          if (l !== open) placeObs(kind, l, z);
        }
        this.spawnCoinLine(open, z + 2.5, 4, 1.8, 0.95);
      }
    } else if (patternRoll < 0.46) {
      const useAllThree = difficulty > 0.4 && Math.random() < 0.5;
      const kind: ObstacleKind = Math.random() < 0.5 ? 'overheadArch' : 'overheadGate';
      if (useAllThree) {
        for (const l of lanes) placeObs(kind, l, z);
        this.spawnCoinLine(randLane(), z + 2.6, 4, 1.75, 0.52);
      } else {
        const open = randLane();
        for (const l of lanes) {
          if (l !== open) placeObs(kind, l, z);
        }
        this.spawnCoinLine(open, z + 2.5, 4, 1.8, 0.95);
      }
    } else if (patternRoll < 0.72) {
      const safe = randLane();
      for (const l of lanes) {
        if (l !== safe) placeObs('tallMonolith', l, z);
      }
      this.spawnCoinLine(safe, z + 3.2, 5, 1.7, 0.95);
    } else {
      const shuffled = [...lanes].sort(() => Math.random() - 0.5);
      placeObs('tallMonolith', shuffled[0], z);
      const secondKind: ObstacleKind = Math.random() < 0.5 ? 'lowStone' : 'overheadGate';
      placeObs(secondKind, shuffled[1], z);
      this.spawnCoinLine(shuffled[2], z + 2.8, 4, 1.8, 0.95);
    }
  }

  public reset(initialSpeed: number, extraSafeSegments = 3): void {
    this.segmentCounter = 0;
    this.lastHadGap = false;
    this.nextSpawnZ = -(extraSafeSegments * SEGMENT_LENGTH + 6);

    for (const kind of Object.keys(this.obstaclePool) as ObstacleKind[]) {
      for (const obs of this.obstaclePool[kind]) {
        obs.active = false;
        obs.wasClose = false;
        obs.nearMissChecked = false;
        obs.mesh.visible = false;
      }
    }
    for (const coin of this.coinPool) {
      coin.active = false;
      coin.mesh.visible = false;
    }
    for (let i = 0; i < this.sparkles.length; i++) {
      this.sparkles[i].active = false;
      _mat4.makeScale(0, 0, 0);
      this.sparkleMesh.setMatrixAt(i, _mat4);
    }
    this.sparkleMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < this.dustParticles.length; i++) {
      this.dustParticles[i].active = false;
      _mat4.makeScale(0, 0, 0);
      this.dustMesh.setMatrixAt(i, _mat4);
    }
    this.dustMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < this.segments.length; i++) {
      const zStart = SEGMENT_LENGTH - i * SEGMENT_LENGTH;
      this.configureSegment(this.segments[i], zStart, i >= extraSafeSegments);
    }

    this.spawnCoinLine(0, -14, 5, 2.2, 0.95);
    this.spawnCoinLine(1, -28, 4, 2.2, 0.95);
    this.populateAhead(-180, initialSpeed);
  }

  private populateAhead(furthestZ: number, speed: number): void {
    const difficulty = THREE.MathUtils.clamp((speed - 16.2) / (36 - 16.2), 0, 1);
    const minSpacing = Math.max(14.5, speed * 0.72);
    while (this.nextSpawnZ > furthestZ) {
      this.spawnObstaclePattern(this.nextSpawnZ, difficulty);
      this.nextSpawnZ -= minSpacing + Math.random() * 5.5;
    }
  }

  public getBiomeAtZ(z: number): BiomeId {
    for (const seg of this.segments) {
      if (z <= seg.zStart && z >= seg.zStart - SEGMENT_LENGTH) {
        return seg.biome;
      }
    }
    return 'temple';
  }

  private updateParticles(dt: number, list: ParticleItem[], mesh: THREE.InstancedMesh): void {
    let dirty = false;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (!p.active) continue;
      dirty = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _mat4.makeScale(0, 0, 0);
        mesh.setMatrixAt(i, _mat4);
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.pos.addScaledVector(p.vel, dt);
      const t = 1 - p.life / p.maxLife;
      _dummy.position.copy(p.pos);
      _dummy.rotation.set(p.life * 8, p.life * 6, 0);
      _dummy.scale.setScalar(p.scale * t);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    if (dirty) {
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  public update(
    dt: number,
    elapsed: number,
    playerX: number,
    playerY: number,
    playerZ: number,
    playerHeight: number,
    speed: number,
    checkCollisions: boolean,
  ): StepCollisionResult {
    this.abyssFloor.position.z = playerZ - 90;
    this.leftHorizonRidge.position.z = playerZ - 90;
    this.rightHorizonRidge.position.z = playerZ - 90;
    this.distantTemplePyramid.position.z = playerZ - 145;

    let minZStart = Infinity;
    for (const seg of this.segments) {
      if (seg.zStart < minZStart) minZStart = seg.zStart;
    }

    for (const seg of this.segments) {
      if (seg.zStart - SEGMENT_LENGTH > playerZ + 20) {
        const newZStart = minZStart - SEGMENT_LENGTH;
        minZStart = newZStart;
        this.configureSegment(seg, newZStart, true);
      }

      for (let f = 0; f < seg.torchFlames.length; f++) {
        const flame = seg.torchFlames[f];
        const flicker = 0.85 + Math.sin(elapsed * 16 + f * 2.1 + seg.zStart) * 0.25;
        flame.scale.set(0.95, flicker, 0.95);
      }
    }

    this.populateAhead(minZStart + 6, speed);

    // Update speed wind streaks when running fast
    if (this.quality !== 'low') {
      const speedNorm = THREE.MathUtils.clamp((speed - 19) / 14, 0, 1);
      const activeStreakScale = speedNorm > 0.05 ? speedNorm : 0;
      for (let i = 0; i < this.speedStreaks.length; i++) {
        const st = this.speedStreaks[i];
        st.z += speed * st.speedMul * dt;
        if (st.z > playerZ + 10) {
          st.z = playerZ - 35 - Math.random() * 25;
        }
        _dummy.position.set(st.x, st.y, st.z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, activeStreakScale);
        _dummy.updateMatrix();
        this.speedStreaksMesh.setMatrixAt(i, _dummy.matrix);
      }
      this.speedStreaksMesh.instanceMatrix.needsUpdate = true;
    }

    // Update coins & collect
    let coinsCollected = 0;
    const playerCenterY = playerY + playerHeight * 0.5;
    for (const coin of this.coinPool) {
      if (!coin.active) continue;
      if (coin.z > playerZ + 14) {
        coin.active = false;
        coin.mesh.visible = false;
        continue;
      }

      coin.mesh.rotation.y = elapsed * 3.4 + coin.phase;
      coin.mesh.position.y = coin.y + Math.sin(elapsed * 4.2 + coin.phase) * 0.1;

      if (checkCollisions) {
        const dx = Math.abs(playerX - coin.x);
        const dz = Math.abs(playerZ - coin.z);
        const dy = Math.abs(playerCenterY - coin.y);
        if (dx < 0.95 && dz < 1.05 && dy < 1.08) {
          coin.active = false;
          coin.mesh.visible = false;
          coinsCollected++;
          this.emitSparkleBurst(coin.x, coin.y, coin.z, 9);
        }
      }
    }

    this.updateParticles(dt, this.sparkles, this.sparkleMesh);
    this.updateParticles(dt, this.dustParticles, this.dustMesh);

    // Obstacle collisions & near-miss tracking
    let hitObstacle = false;
    let nearMisses = 0;
    const playerMinY = playerY;
    const playerMaxY = playerY + playerHeight;

    for (const kind of Object.keys(this.obstaclePool) as ObstacleKind[]) {
      for (const obs of this.obstaclePool[kind]) {
        if (!obs.active) continue;
        if (obs.z > playerZ + 14) {
          obs.active = false;
          obs.mesh.visible = false;
          continue;
        }

        if (checkCollisions) {
          const obsX = obs.lane * LANE_WIDTH;
          const dx = Math.abs(playerX - obsX);
          const dz = Math.abs(playerZ - obs.z);
          const overlapX = dx < obs.halfWidth + PLAYER_COLLISION_HALF_WIDTH - 0.14;
          const overlapZ = dz < obs.halfDepth + 0.28;
          const overlapY = playerMaxY > obs.minY + 0.06 && playerMinY < obs.maxY - 0.06;

          if (!hitObstacle && overlapX && overlapZ && overlapY) {
            hitObstacle = true;
          } else if (dz < obs.halfDepth + 0.55) {
            // Check tight clearance vertically (jumped/slid cleanly) or tight lateral dodge
            const closeVertical =
              overlapX &&
              ((playerMinY >= obs.maxY - 0.06 && playerMinY - obs.maxY < 0.52) ||
                (playerMaxY <= obs.minY + 0.06 && obs.minY - playerMaxY < 0.36));
            const closeLateral = overlapY && dx >= obs.halfWidth + PLAYER_COLLISION_HALF_WIDTH - 0.14 && dx < obs.halfWidth + PLAYER_COLLISION_HALF_WIDTH + 0.55;
            if (closeVertical || closeLateral) {
              obs.wasClose = true;
            }
          } else if (!obs.nearMissChecked && obs.z > playerZ + obs.halfDepth + 0.45) {
            obs.nearMissChecked = true;
            if (obs.wasClose && !hitObstacle) {
              nearMisses++;
              this.emitSparkleBurst(playerX, playerY + 1.0, playerZ - 0.4, 6);
            }
          }
        }
      }
    }

    let fellInChasm = false;
    if (checkCollisions && playerY <= 0.06) {
      const laneIdx = THREE.MathUtils.clamp(Math.round(playerX / LANE_WIDTH) + 1, 0, 2);
      for (const seg of this.segments) {
        if (!seg.hasGap) continue;
        const gapZ = seg.zStart + GAP_CENTER_OFFSET;
        if (playerZ < gapZ + GAP_HALF_LEN - 0.28 && playerZ > gapZ - GAP_HALF_LEN + 0.28) {
          if (seg.gapLanes[laneIdx]) {
            fellInChasm = true;
          }
          break;
        }
      }
    }

    return {
      coinsCollected,
      nearMisses,
      hitObstacle,
      fellInChasm,
      currentBiome: this.getBiomeAtZ(playerZ),
    };
  }

  public dispose(): void {
    for (const geo of this.sharedGeos) {
      geo.dispose();
    }
    for (const mat of this.sharedMats) {
      mat.dispose();
    }
    this.sparkleMesh.dispose();
    this.dustMesh.dispose();
    this.speedStreaksMesh.dispose();
  }
}
