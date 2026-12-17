import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { SoundEngine } from './audio';
import { CharacterAnimState } from './character';
import { ModelExplorer } from './modelExplorer';
import { CharacterTextureBundle, createCharacterTextures } from './characterTextures';
import { loadProgress, saveProgress } from './storage';
import { createGameTextures, GameTextureSet } from './textures';
import {
  BiomeId,
  CHARACTERS,
  CharacterId,
  GamePhase,
  GameSettings,
  GRAVITY,
  HudSnapshot,
  JUMP_VELOCITY,
  LANE_WIDTH,
  LaneIndex,
  MAX_SPEED,
  PLAYER_SLIDE_HEIGHT,
  PLAYER_STAND_HEIGHT,
  SLIDE_DURATION,
  SPEED_ACCEL_PER_SEC,
  START_SPEED,
  TutorialStep,
} from './types';
import { WorldManager } from './world';

const _skyColor = new THREE.Color();
const _targetSkyColor = new THREE.Color();

const BIOME_SKY_COLORS: Record<BiomeId, number> = {
  temple: 0x264436,
  jungle: 0x1b3b24,
  bridge: 0x213b46,
  underground: 0x0e1820,
  passage: 0x241712,
};

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class RunnerEngine {
  private readonly host: HTMLElement;
  private readonly onHudUpdate: (snapshot: HudSnapshot) => void;
  private readonly onContextLostChange?: (lost: boolean) => void;

  private readonly isSoftwareGl: boolean;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly envTexture: THREE.Texture;

  private readonly keyLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly torchLight: THREE.PointLight;
  private readonly showcaseLight: THREE.DirectionalLight;

  private readonly textures: GameTextureSet;
  private readonly charTextures: CharacterTextureBundle;
  private readonly explorer: ModelExplorer;
  private readonly world: WorldManager;
  private readonly sound: SoundEngine;
  private readonly showcaseStage: THREE.Group;
  private readonly showcasePlinth: THREE.Group;
  private readonly showcaseDisposables: Array<{ dispose: () => void }> = [];

  // Persisted progression & settings
  private bestScore = 0;
  private coinBalance = 0;
  private totalCoinsEarned = 0;
  private unlockedCharacters: CharacterId[] = ['kaelen'];
  private selectedCharacter: CharacterId = 'kaelen';
  private previewCharacter: CharacterId = 'kaelen';
  private tutorialCompleted = false;
  private settings: GameSettings;

  // Runtime run state
  private phase: GamePhase = 'menu';
  private lane: LaneIndex = 0;
  private playerX = 0;
  private playerY = 0;
  private playerZ = 0;
  private velocityY = 0;
  private speed = START_SPEED;

  private isSliding = false;
  private slideTimer = 0;
  private jumpBufferTimer = 0;
  private slideQueuedOnLand = false;
  private coyoteTimer = 0;

  private distance = 0;
  private coins = 0;
  private score = 0;
  private nearMisses = 0;
  private nearMissBannerId = 0;
  private nextMilestone = 500;
  private isNewBest = false;
  private currentBiome: BiomeId = 'temple';
  private deathReason: 'obstacle' | 'chasm' | null = null;
  private tutorialStep: TutorialStep = null;
  private tutorialDoneTimer = 0;

  private stumbleTimer = 0;
  private cameraShake = 0;
  private cameraRoll = 0;
  private elapsed = 0;
  private lastTimestamp = 0;
  private lastHudPush = 0;

  private frameId = 0;
  private disposed = false;
  private contextLost = false;

  // Pointer/touch swipe & showcase drag tracking
  private swipeActive = false;
  private swipeStartX = 0;
  private swipeStartY = 0;
  private swipeHandled = false;

  private characterReturnPhase: 'menu' | 'paused' = 'menu';
  private previewYaw = 0.32;
  private previewYawVel = 0;
  private dragRotateActive = false;
  private dragLastX = 0;

  constructor(
    host: HTMLElement,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    onContextLostChange?: (lost: boolean) => void,
  ) {
    this.host = host;
    this.onHudUpdate = onHudUpdate;
    this.onContextLostChange = onContextLostChange;

    const saved = loadProgress();
    this.bestScore = saved.bestScore;
    this.coinBalance = saved.coinBalance;
    this.totalCoinsEarned = saved.totalCoinsEarned;
    this.unlockedCharacters = saved.unlockedCharacters;
    this.selectedCharacter = saved.selectedCharacter;
    this.previewCharacter = saved.selectedCharacter;
    this.tutorialCompleted = saved.tutorialCompleted;
    this.settings = saved.settings;

    this.sound = new SoundEngine(this.settings);
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';

    this.host.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    _skyColor.setHex(BIOME_SKY_COLORS.temple);
    this.scene.background = _skyColor.clone();
    this.scene.fog = new THREE.FogExp2(BIOME_SKY_COLORS.temple, 0.014);

    const width = Math.max(1, this.host.clientWidth);
    const height = Math.max(1, this.host.clientHeight);
    this.camera = new THREE.PerspectiveCamera(58, width / height, 0.15, 220);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTexture;
    pmrem.dispose();

    this.hemiLight = new THREE.HemisphereLight(0x9be7d8, 0x2c2214, 0.88);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffe6b3, 1.85);
    this.keyLight.position.set(16, 26, 14);
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 75;
    this.keyLight.shadow.camera.left = -16;
    this.keyLight.shadow.camera.right = 16;
    this.keyLight.shadow.camera.top = 24;
    this.keyLight.shadow.camera.bottom = -18;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0x5eead4, 0.55);
    this.rimLight.position.set(-14, 10, -24);
    this.scene.add(this.rimLight);
    this.scene.add(this.rimLight.target);

    this.torchLight = new THREE.PointLight(0xff9f43, 1.35, 18, 1.6);
    this.torchLight.position.set(0, 2.4, -2);
    this.scene.add(this.torchLight);

    this.showcaseLight = new THREE.DirectionalLight(0xfff4e0, 1.85);
    this.showcaseLight.position.set(2.4, 3.2, 4.2);
    this.showcaseLight.target.position.set(0, 1.0, 0);
    this.showcaseLight.visible = false;
    this.scene.add(this.showcaseLight);
    this.scene.add(this.showcaseLight.target);

    const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createGameTextures(maxAnisotropy);
    this.charTextures = createCharacterTextures(maxAnisotropy);
    this.explorer = new ModelExplorer(this.textures.contactShadow, this.charTextures);
    this.explorer.setCharacter(this.selectedCharacter);
    this.world = new WorldManager(this.textures);

    const stage = this.buildShowcaseStage();
    this.showcaseStage = stage.root;
    this.showcasePlinth = stage.plinth;
    this.showcaseStage.visible = false;

    this.scene.add(this.world.root);
    this.scene.add(this.showcaseStage);
    this.scene.add(this.explorer.root);

    this.applyGraphicsQuality(this.settings.graphicsQuality);
    this.handleResize();
    this.positionCameraMenu(1);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.pushHud(true);

    this.lastTimestamp = performance.now();
    this.scheduleNextFrame();
  }

  private buildShowcaseStage(): { root: THREE.Group; plinth: THREE.Group } {
    const root = new THREE.Group();
    const plinth = new THREE.Group();
    root.add(plinth);

    const track = <T extends { dispose: () => void }>(obj: T): T => {
      this.showcaseDisposables.push(obj);
      return obj;
    };

    const stoneMat = track(
      new THREE.MeshStandardMaterial({
        map: this.textures.templeColor,
        bumpMap: this.textures.templeBump,
        bumpScale: 0.04,
        color: 0x6b7280,
        roughness: 0.78,
        metalness: 0.08,
      }),
    );
    const darkStoneMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x1e2923,
        roughness: 0.88,
        metalness: 0.08,
      }),
    );
    const goldMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xeab308,
        roughness: 0.32,
        metalness: 0.78,
      }),
    );
    const runeMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x2dd4bf,
        emissive: 0x14b8a6,
        emissiveIntensity: 0.9,
        roughness: 0.35,
      }),
    );

    // Wide ancient stone backdrop floor so turntable sits in an atmospheric chamber
    const floorGeo = track(new THREE.CircleGeometry(7.2, 32));
    const floorMesh = new THREE.Mesh(floorGeo, darkStoneMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -0.34;
    floorMesh.receiveShadow = true;
    root.add(floorMesh);

    // Stepped octagonal pedestal (top surface flush at y = 0)
    const lowerBaseGeo = track(new THREE.CylinderGeometry(1.18, 1.32, 0.14, 8));
    const lowerBase = new THREE.Mesh(lowerBaseGeo, darkStoneMat);
    lowerBase.position.y = -0.26;
    lowerBase.receiveShadow = true;
    plinth.add(lowerBase);

    const upperBaseGeo = track(new THREE.CylinderGeometry(0.92, 1.05, 0.19, 8));
    const upperBase = new THREE.Mesh(upperBaseGeo, stoneMat);
    upperBase.position.y = -0.095;
    upperBase.receiveShadow = true;
    upperBase.castShadow = true;
    plinth.add(upperBase);

    const rimGeo = track(new THREE.CylinderGeometry(0.95, 0.95, 0.035, 32));
    const rimMesh = new THREE.Mesh(rimGeo, goldMat);
    rimMesh.position.y = -0.017;
    plinth.add(rimMesh);

    const inlayGeo = track(new THREE.RingGeometry(0.56, 0.65, 32));
    const inlayMesh = new THREE.Mesh(inlayGeo, runeMat);
    inlayMesh.rotation.x = -Math.PI / 2;
    inlayMesh.position.y = 0.004;
    plinth.add(inlayMesh);

    // 4 carved corner stones around pedestal rim to accentuate rotation feedback
    const studGeo = track(new THREE.BoxGeometry(0.14, 0.1, 0.14));
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const stud = new THREE.Mesh(studGeo, goldMat);
      stud.position.set(Math.cos(a) * 0.94, 0.02, Math.sin(a) * 0.94);
      stud.rotation.y = a;
      plinth.add(stud);
    }

    // Two subtle temple pillars framing the showcase background behind the character (-Z)
    const pillarGeo = track(new THREE.CylinderGeometry(0.28, 0.34, 4.4, 8));
    const leftPillar = new THREE.Mesh(pillarGeo, stoneMat);
    leftPillar.position.set(-2.6, 1.85, -2.4);
    root.add(leftPillar);
    const rightPillar = new THREE.Mesh(pillarGeo, stoneMat);
    rightPillar.position.set(2.6, 1.85, -2.4);
    root.add(rightPillar);

    return { root, plinth };
  }

  private persistAll(): void {
    saveProgress({
      bestScore: this.bestScore,
      coinBalance: this.coinBalance,
      totalCoinsEarned: this.totalCoinsEarned,
      unlockedCharacters: this.unlockedCharacters,
      selectedCharacter: this.selectedCharacter,
      tutorialCompleted: this.tutorialCompleted,
      settings: this.settings,
    });
  }

  private applyGraphicsQuality(quality: GameSettings['graphicsQuality']): void {
    const dprCap = quality === 'low' ? 1 : quality === 'medium' ? 1.5 : 2;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, dprCap));

    const enableShadows = !this.isSoftwareGl && quality !== 'low';
    this.renderer.shadowMap.enabled = enableShadows;
    this.keyLight.castShadow = enableShadows;
    this.torchLight.intensity = quality === 'low' ? 0 : 1.35;
    this.world.setQuality(quality);
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('blur', this.handleWindowBlur);

    this.host.addEventListener('pointerdown', this.handlePointerDown);
    this.host.addEventListener('pointermove', this.handlePointerMove);
    this.host.addEventListener('pointerup', this.handlePointerUp);
    this.host.addEventListener('pointercancel', this.handlePointerUp);
    this.host.addEventListener('touchmove', this.handleTouchMove, { passive: false });

    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private unbindEvents(): void {
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('blur', this.handleWindowBlur);

    this.host.removeEventListener('pointerdown', this.handlePointerDown);
    this.host.removeEventListener('pointermove', this.handlePointerMove);
    this.host.removeEventListener('pointerup', this.handlePointerUp);
    this.host.removeEventListener('pointercancel', this.handlePointerUp);
    this.host.removeEventListener('touchmove', this.handleTouchMove);

    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private handleTouchMove = (e: TouchEvent): void => {
    if (this.phase === 'playing' || (this.phase === 'characters' && this.dragRotateActive)) {
      e.preventDefault();
    }
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.sound.setMusicMode('paused');
      this.pushHud(true);
    }
    this.onContextLostChange?.(true);
  };

  private handleContextRestored = (): void => {
    this.contextLost = false;
    this.onContextLostChange?.(false);
    this.handleResize();
  };

  private handleWindowBlur = (): void => {
    if (this.phase === 'playing') {
      this.pause();
    }
  };

  public handleResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(1, this.host.clientWidth);
    const height = Math.max(1, this.host.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    const dprCap =
      this.settings.graphicsQuality === 'low' ? 1 : this.settings.graphicsQuality === 'medium' ? 1.5 : 2;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, dprCap));
    this.renderer.setSize(width, height, false);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.repeat) return;
    this.sound.unlock();

    if (e.code === 'KeyM') {
      this.toggleMute();
      return;
    }

    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (this.phase === 'playing') {
        this.pause();
      } else if (this.phase === 'paused') {
        this.resume();
      }
      return;
    }

    if (this.phase === 'menu' || this.phase === 'gameover') {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        this.startRun();
      }
      return;
    }

    if (this.phase !== 'playing') return;

    switch (e.code) {
      case 'ArrowLeft':
      case 'KeyA':
        e.preventDefault();
        this.steerLane(-1);
        break;
      case 'ArrowRight':
      case 'KeyD':
        e.preventDefault();
        this.steerLane(1);
        break;
      case 'ArrowUp':
      case 'KeyW':
      case 'Space':
        e.preventDefault();
        this.triggerJump();
        break;
      case 'ArrowDown':
      case 'KeyS':
        e.preventDefault();
        this.triggerSlide();
        break;
    }
  };

  private getSwipeThreshold(): number {
    // 1 = Low sensitivity (36px), 2 = Normal (24px), 3 = High sensitivity (15px)
    if (this.settings.swipeSensitivity === 1) return 36;
    if (this.settings.swipeSensitivity === 3) return 15;
    return 24;
  }

  private handlePointerDown = (e: PointerEvent): void => {
    const target = e.target as HTMLElement | null;
    if (this.phase === 'characters') {
      if (target?.closest('button, [data-ui-panel]')) return;
      this.sound.unlock();
      this.dragRotateActive = true;
      this.dragLastX = e.clientX;
      this.previewYawVel = 0;
      return;
    }

    if (this.phase !== 'playing') return;
    if (target?.closest('button')) return;
    this.sound.unlock();
    this.swipeActive = true;
    this.swipeHandled = false;
    this.swipeStartX = e.clientX;
    this.swipeStartY = e.clientY;
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.phase === 'characters' && this.dragRotateActive) {
      const dx = e.clientX - this.dragLastX;
      this.dragLastX = e.clientX;
      const deltaYaw = dx * 0.0115;
      this.previewYaw += deltaYaw;
      this.previewYawVel = deltaYaw * 36;
      return;
    }

    if (!this.swipeActive || this.swipeHandled || this.phase !== 'playing') return;
    const dx = e.clientX - this.swipeStartX;
    const dy = e.clientY - this.swipeStartY;
    const threshold = this.getSwipeThreshold();

    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

    this.swipeHandled = true;
    if (Math.abs(dx) > Math.abs(dy)) {
      this.steerLane(dx > 0 ? 1 : -1);
    } else if (dy < 0) {
      this.triggerJump();
    } else {
      this.triggerSlide();
    }
  };

  private handlePointerUp = (): void => {
    this.dragRotateActive = false;
    this.swipeActive = false;
    this.swipeHandled = false;
  };

  private advanceTutorial(action: 'lanes' | 'jump' | 'slide'): void {
    if (this.tutorialStep === action) {
      if (action === 'lanes') {
        this.tutorialStep = 'jump';
      } else if (action === 'jump') {
        this.tutorialStep = 'slide';
      } else if (action === 'slide') {
        this.tutorialStep = 'done';
        this.tutorialDoneTimer = 2.0;
        this.tutorialCompleted = true;
        this.persistAll();
      }
      this.pushHud(true);
    }
  }

  public steerLane(delta: -1 | 1): void {
    if (this.phase !== 'playing') return;
    const next = THREE.MathUtils.clamp(this.lane + delta, -1, 1) as LaneIndex;
    if (next !== this.lane) {
      this.lane = next;
      this.sound.playLaneShift();
      this.advanceTutorial('lanes');
    }
  }

  public triggerJump(): void {
    if (this.phase !== 'playing') return;
    const canJumpNow = this.playerY <= 0.08 || this.coyoteTimer > 0;
    if (canJumpNow) {
      this.executeJump();
    } else {
      this.jumpBufferTimer = 0.16;
    }
    this.advanceTutorial('jump');
  }

  private executeJump(): void {
    this.playerY = Math.max(0, this.playerY);
    this.velocityY = JUMP_VELOCITY;
    this.isSliding = false;
    this.slideTimer = 0;
    this.slideQueuedOnLand = false;
    this.jumpBufferTimer = 0;
    this.coyoteTimer = 0;
    this.world.emitDustBurst(this.playerX, 0, this.playerZ, 7);
    this.sound.playJump();
  }

  public triggerSlide(): void {
    if (this.phase !== 'playing') return;
    this.advanceTutorial('slide');
    if (this.playerY > 0.12) {
      this.velocityY = Math.min(this.velocityY, -26);
      this.slideQueuedOnLand = true;
      return;
    }
    if (!this.isSliding) {
      this.isSliding = true;
      this.slideTimer = SLIDE_DURATION;
      this.sound.playSlide();
    } else {
      this.slideTimer = Math.max(this.slideTimer, SLIDE_DURATION * 0.65);
    }
  }

  public startRun(forceTutorial = false): void {
    this.sound.unlock();
    this.sound.playUiClick();
    this.sound.setMusicMode('run');

    if (forceTutorial) {
      this.tutorialCompleted = false;
    }

    this.lane = 0;
    this.playerX = 0;
    this.playerY = 0;
    this.playerZ = 0;
    this.velocityY = 0;
    this.speed = START_SPEED;

    this.isSliding = false;
    this.slideTimer = 0;
    this.jumpBufferTimer = 0;
    this.slideQueuedOnLand = false;
    this.coyoteTimer = 0;

    this.distance = 0;
    this.coins = 0;
    this.score = 0;
    this.nearMisses = 0;
    this.nextMilestone = 500;
    this.isNewBest = false;
    this.deathReason = null;
    this.currentBiome = 'temple';
    this.cameraShake = 0;
    this.cameraRoll = 0;

    this.tutorialStep = this.tutorialCompleted ? null : 'lanes';
    this.tutorialDoneTimer = 0;

    this.characterReturnPhase = 'menu';
    this.dragRotateActive = false;
    this.showcaseStage.visible = false;
    this.showcaseLight.visible = false;
    this.world.root.visible = true;

    this.explorer.reset();
    this.explorer.setCharacter(this.selectedCharacter);
    this.previewCharacter = this.selectedCharacter;
    this.world.reset(START_SPEED, this.tutorialCompleted ? 3 : 5);
    this.phase = 'playing';
    this.pushHud(true);
  }

  public pause(): void {
    if (this.phase !== 'playing') return;
    this.sound.playUiClick();
    this.sound.setMusicMode('paused');
    this.phase = 'paused';
    this.pushHud(true);
  }

  public resume(): void {
    if (this.phase !== 'paused') return;
    this.sound.unlock();
    this.sound.playUiClick();
    this.sound.setMusicMode('run');
    this.lastTimestamp = performance.now();
    this.phase = 'playing';
    this.pushHud(true);
  }

  public openCharacterSelect(fromPhase?: 'menu' | 'paused'): void {
    const sourcePhase: 'menu' | 'paused' =
      fromPhase ?? (this.phase === 'paused' ? 'paused' : 'menu');
    this.characterReturnPhase = sourcePhase;
    this.sound.unlock();
    this.sound.playUiClick();
    if (sourcePhase === 'menu') {
      this.sound.setMusicMode('menu');
    }

    this.dragRotateActive = false;
    this.previewYaw = 0.32;
    this.previewYawVel = 0;

    this.world.root.visible = false;
    this.showcaseStage.visible = true;
    this.showcaseLight.visible = true;

    this.explorer.root.position.set(0, 0, 0);
    this.explorer.root.rotation.set(0, this.previewYaw, 0);
    this.explorer.bodyPivot.position.set(0, 0, 0);
    this.explorer.bodyPivot.rotation.set(0, 0, 0);
    this.showcasePlinth.rotation.y = this.previewYaw;

    this.previewCharacter = this.selectedCharacter;
    this.explorer.setCharacter(this.previewCharacter);
    this.explorer.triggerPersonalityPreview();
    this.explorer.update(0.08, this.elapsed, 'idle', 0, 0, 0, 0, true);
    this.phase = 'characters';
    this.positionCameraCharacterPreview(1, true);
    this.updateLightingAndSky(1, true);
    this.pushHud(true);
  }

  public closeCharacterSelect(): void {
    if (this.phase !== 'characters') return;
    this.sound.playUiClick();
    this.dragRotateActive = false;
    this.showcaseStage.visible = false;
    this.showcaseLight.visible = false;
    this.world.root.visible = true;

    this.previewCharacter = this.selectedCharacter;
    this.explorer.setCharacter(this.selectedCharacter);

    if (this.characterReturnPhase === 'paused') {
      this.explorer.root.position.set(this.playerX, this.playerY, this.playerZ);
      this.explorer.root.rotation.set(0, 0, 0);
      this.explorer.bodyPivot.rotation.set(0, 0, 0);
      const animState: CharacterAnimState =
        this.playerY > 0.08 ? 'jump' : this.isSliding ? 'slide' : 'run';
      this.explorer.update(0.12, this.elapsed, animState, this.speed, this.playerY, 0, 0, false);
      this.syncChaseCamera(1, 0);
      this.updateLightingAndSky(1, false);
      this.phase = 'paused';
      this.sound.setMusicMode('paused');
    } else {
      this.lane = 0;
      this.playerX = 0;
      this.playerY = 0;
      this.playerZ = 0;
      this.explorer.reset();
      this.positionCameraMenu(1);
      this.updateLightingAndSky(1, true);
      this.phase = 'menu';
      this.sound.setMusicMode('menu');
    }
    this.pushHud(true);
  }

  public setPreviewCharacter(id: CharacterId): void {
    this.sound.unlock();
    this.sound.playUiClick();
    this.previewCharacter = id;
    this.explorer.setCharacter(id);
    if (this.unlockedCharacters.includes(id)) {
      this.selectedCharacter = id;
      this.persistAll();
    }
    this.pushHud(true);
  }

  public unlockOrSelectCharacter(id: CharacterId): boolean {
    this.sound.unlock();
    const def = CHARACTERS.find((c) => c.id === id);
    if (!def) return false;

    if (this.unlockedCharacters.includes(id)) {
      this.sound.playUiClick();
      this.selectedCharacter = id;
      this.previewCharacter = id;
      this.explorer.setCharacter(id);
      this.explorer.triggerPersonalityPreview();
      this.persistAll();
      this.pushHud(true);
      return true;
    }

    if (this.coinBalance < def.cost) {
      return false;
    }

    this.coinBalance -= def.cost;
    this.unlockedCharacters = [...this.unlockedCharacters, id];
    this.selectedCharacter = id;
    this.previewCharacter = id;
    this.explorer.setCharacter(id);
    this.explorer.triggerPersonalityPreview();
    this.sound.playUnlock();
    this.persistAll();
    this.pushHud(true);
    return true;
  }

  public returnToMenu(): void {
    this.sound.playUiClick();
    this.sound.setMusicMode('menu');
    this.characterReturnPhase = 'menu';
    this.dragRotateActive = false;
    this.showcaseStage.visible = false;
    this.showcaseLight.visible = false;
    this.world.root.visible = true;

    this.lane = 0;
    this.playerX = 0;
    this.playerY = 0;
    this.playerZ = 0;
    this.velocityY = 0;
    this.speed = START_SPEED;
    this.isSliding = false;
    this.deathReason = null;
    this.currentBiome = 'temple';
    this.tutorialStep = null;
    this.explorer.reset();
    this.previewCharacter = this.selectedCharacter;
    this.explorer.setCharacter(this.selectedCharacter);
    this.world.reset(START_SPEED, 3);
    this.phase = 'menu';
    this.pushHud(true);
  }

  public updateSettings(partial: Partial<GameSettings>): void {
    this.sound.unlock();
    const prevQuality = this.settings.graphicsQuality;
    this.settings = { ...this.settings, ...partial };
    this.sound.applySettings(this.settings);
    if (partial.graphicsQuality && partial.graphicsQuality !== prevQuality) {
      this.applyGraphicsQuality(partial.graphicsQuality);
    }
    this.persistAll();
    this.pushHud(true);
  }

  public toggleMute(): void {
    this.updateSettings({ muted: !this.settings.muted });
    if (!this.settings.muted) {
      this.sound.playUiClick();
    }
  }

  public playUiSound(): void {
    this.sound.unlock();
    this.sound.playUiClick();
  }

  private triggerCrash(reason: 'obstacle' | 'chasm'): void {
    this.phase = 'stumbling';
    this.deathReason = reason;
    this.stumbleTimer = reason === 'chasm' ? 0.68 : 0.62;
    this.cameraShake = reason === 'chasm' ? 0.35 : 0.58;
    this.isSliding = false;
    this.tutorialStep = null;
    this.sound.setMusicMode('paused');

    if (reason === 'obstacle') {
      this.world.emitSparkleBurst(this.playerX, this.playerY + 0.9, this.playerZ, 14);
    }

    this.sound.playCrash(reason === 'chasm');

    const finalScore = Math.floor(this.score);
    if (finalScore > this.bestScore) {
      this.bestScore = finalScore;
      this.isNewBest = true;
    }
    this.coinBalance += this.coins;
    this.totalCoinsEarned += this.coins;
    this.persistAll();
    this.pushHud(true);
  }

  private positionCameraMenu(dt: number): void {
    const isPortrait = this.camera.aspect < 0.85;
    const camX = Math.sin(this.elapsed * 0.45) * 0.85;
    const camY = isPortrait ? 3.5 : 3.15;
    const camZ = isPortrait ? 6.4 : 5.4;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, camX, 4, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camY, 4, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, camZ, 4, dt);
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, isPortrait ? 60 : 54, 4, dt);
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(0, 1.4, -8);
  }

  private positionCameraCharacterPreview(dt: number, snap = false): void {
    const isSideDock = this.host.clientWidth >= 768 && this.camera.aspect >= 1.05;
    // Portrait: frame whole model + pedestal cleanly in upper ~69% above bottom card.
    // Landscape/desktop: place character tall on the left-center beside the right-side card.
    const targetCamX = isSideDock ? 0.68 : 0;
    const targetCamY = isSideDock ? 1.08 : 1.15;
    const targetCamZ = isSideDock ? 3.45 : 4.75;
    const targetFov = isSideDock ? 40 : 38;
    const lookX = isSideDock ? 0.68 : 0;
    const lookY = isSideDock ? 0.88 : 0.42;

    if (snap) {
      this.camera.position.set(targetCamX, targetCamY, targetCamZ);
      this.camera.fov = targetFov;
    } else {
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetCamX, 10, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetCamY, 10, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetCamZ, 10, dt);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 10, dt);
    }
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(lookX, lookY, 0);
  }

  private updateLightingAndSky(dt: number, useOrigin = false): void {
    if (this.phase === 'characters') {
      // Flattering 3-point showcase lighting around the +Z camera
      this.showcaseLight.position.set(2.4, 3.2, 4.2);
      this.showcaseLight.target.position.set(0, 1.0, 0);
      this.showcaseLight.intensity = 1.85;

      this.keyLight.position.set(-2.8, 2.3, 3.8);
      this.keyLight.target.position.set(0, 0.95, 0);
      this.keyLight.intensity = 0.95;

      this.rimLight.position.set(-2.0, 3.1, -3.6);
      this.rimLight.target.position.set(0, 1.0, 0);
      this.rimLight.color.setHex(0x6ee7b7);
      this.rimLight.intensity = 1.6;

      this.hemiLight.intensity = 1.05;
      this.torchLight.position.set(-1.8, 1.3, 2.6);
    } else {
      const focusX = useOrigin ? 0 : this.playerX;
      const focusZ = useOrigin ? 0 : this.playerZ;
      this.keyLight.position.set(focusX + 14, 26, focusZ + 12);
      this.keyLight.target.position.set(focusX, 0, focusZ - 14);
      this.keyLight.intensity = 1.85;

      this.rimLight.position.set(-14, 10, -24);
      this.rimLight.target.position.set(0, 0, 0);
      this.rimLight.color.setHex(0x5eead4);
      this.rimLight.intensity = 0.55;

      this.hemiLight.intensity = 0.88;
      this.torchLight.position.set(focusX, 2.5, focusZ - 2.5);
    }

    _targetSkyColor.setHex(useOrigin && this.phase === 'characters' ? 0x162620 : BIOME_SKY_COLORS[this.currentBiome]);
    _skyColor.lerp(_targetSkyColor, 1 - Math.exp(-2.2 * dt));
    (this.scene.background as THREE.Color).copy(_skyColor);
    (this.scene.fog as THREE.FogExp2).color.copy(_skyColor);

    const targetFog =
      this.phase === 'characters'
        ? 0.018
        : this.currentBiome === 'underground' || this.currentBiome === 'passage'
          ? 0.017
          : 0.013;
    const fog = this.scene.fog as THREE.FogExp2;
    fog.density = THREE.MathUtils.damp(fog.density, targetFog, 2.5, dt);
  }

  private stepSimulation(dt: number): void {
    this.elapsed += dt;

    if (this.phase === 'menu') {
      this.explorer.root.position.set(0, 0, 0);
      this.explorer.root.rotation.y = THREE.MathUtils.damp(this.explorer.root.rotation.y, 0, 8, dt);
      this.explorer.update(dt, this.elapsed, 'idle', 0, 0, 0, 0, false);
      this.world.update(dt, this.elapsed, 0, 0, 0, PLAYER_STAND_HEIGHT, START_SPEED, false);
      this.positionCameraMenu(dt);
      this.updateLightingAndSky(dt, true);
      return;
    }

    if (this.phase === 'characters') {
      if (!this.dragRotateActive) {
        this.previewYaw += this.previewYawVel * dt;
        this.previewYawVel = THREE.MathUtils.damp(this.previewYawVel, 0, 6.5, dt);
      }
      this.explorer.root.position.set(0, 0, 0);
      this.explorer.root.rotation.y = this.previewYaw;
      this.showcasePlinth.rotation.y = this.previewYaw;
      this.explorer.update(dt, this.elapsed, 'idle', 0, 0, 0, 0, true);
      this.positionCameraCharacterPreview(dt);
      this.updateLightingAndSky(dt, true);
      return;
    }

    if (this.phase === 'paused') {
      return;
    }

    if (this.phase === 'stumbling') {
      this.stumbleTimer -= dt;
      if (this.deathReason === 'chasm') {
        this.velocityY -= GRAVITY * 0.9 * dt;
        this.playerY += this.velocityY * dt;
        this.playerZ -= Math.max(4, this.speed * 0.35) * dt;
      } else {
        this.playerZ += 3.5 * dt;
      }

      this.explorer.root.position.set(this.playerX, this.playerY, this.playerZ);
      this.explorer.update(
        dt,
        this.elapsed,
        this.deathReason === 'chasm' ? 'fall' : 'stumble',
        0,
        this.playerY,
        0,
        0,
      );
      this.world.update(dt, this.elapsed, this.playerX, this.playerY, this.playerZ, PLAYER_STAND_HEIGHT, this.speed, false);

      this.cameraShake = Math.max(0, this.cameraShake - dt * 1.4);
      const shakeX = (Math.random() - 0.5) * this.cameraShake;
      const shakeY = (Math.random() - 0.5) * this.cameraShake;
      this.camera.position.set(
        THREE.MathUtils.damp(this.camera.position.x, this.playerX * 0.65, 8, dt) + shakeX,
        THREE.MathUtils.damp(this.camera.position.y, Math.max(1.8, this.playerY + 4.4), 8, dt) + shakeY,
        this.playerZ + 6.8,
      );
      this.camera.lookAt(this.playerX * 0.5, Math.max(-2, this.playerY + 1.1), this.playerZ - 6);
      this.updateLightingAndSky(dt);

      if (this.stumbleTimer <= 0) {
        this.phase = 'gameover';
        this.pushHud(true);
      }
      return;
    }

    if (this.phase === 'gameover') {
      this.world.update(dt, this.elapsed, this.playerX, this.playerY, this.playerZ, PLAYER_STAND_HEIGHT, 0, false);
      this.updateLightingAndSky(dt);
      return;
    }

    // === ACTIVE GAMEPLAY ('playing') ===
    this.explorer.root.rotation.y = THREE.MathUtils.damp(this.explorer.root.rotation.y, 0, 14, dt);

    if (this.tutorialStep === 'done') {
      this.tutorialDoneTimer -= dt;
      if (this.tutorialDoneTimer <= 0) {
        this.tutorialStep = null;
        this.pushHud(true);
      }
    }

    this.speed = Math.min(MAX_SPEED, this.speed + SPEED_ACCEL_PER_SEC * dt);

    const forwardStep = this.speed * dt;
    this.playerZ -= forwardStep;
    this.distance += forwardStep;
    this.score += forwardStep * 10;

    if (this.distance >= this.nextMilestone) {
      this.nextMilestone += 500;
      this.sound.playMilestone();
    }

    const targetX = this.lane * LANE_WIDTH;
    const prevX = this.playerX;
    this.playerX = THREE.MathUtils.damp(this.playerX, targetX, 16, dt);
    const lateralVel = (this.playerX - prevX) / Math.max(0.0001, dt);
    const laneTilt = THREE.MathUtils.clamp(lateralVel / 12, -1, 1);

    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer -= dt;
    }
    if (this.playerY <= 0.02 && this.velocityY <= 0) {
      this.coyoteTimer = 0.085;
    } else if (this.coyoteTimer > 0) {
      this.coyoteTimer -= dt;
    }

    if (this.playerY > 0 || this.velocityY > 0) {
      this.playerY += this.velocityY * dt;
      this.velocityY -= GRAVITY * dt;
      if (this.playerY <= 0) {
        this.playerY = 0;
        this.velocityY = 0;
        this.world.emitDustBurst(this.playerX, 0, this.playerZ, 6);
        if (this.jumpBufferTimer > 0) {
          this.executeJump();
        } else if (this.slideQueuedOnLand) {
          this.slideQueuedOnLand = false;
          this.isSliding = true;
          this.slideTimer = SLIDE_DURATION;
          this.sound.playSlide();
        }
      }
    }

    let slideProgress = 0;
    if (this.isSliding) {
      this.slideTimer -= dt;
      slideProgress = 1 - Math.max(0, this.slideTimer) / SLIDE_DURATION;
      if (this.slideTimer <= 0) {
        this.isSliding = false;
        this.slideTimer = 0;
      }
    }

    const playerHeight = this.isSliding ? PLAYER_SLIDE_HEIGHT : PLAYER_STAND_HEIGHT;
    const animState: CharacterAnimState =
      this.playerY > 0.08 ? 'jump' : this.isSliding ? 'slide' : 'run';

    this.explorer.root.position.set(this.playerX, this.playerY, this.playerZ);
    const stepped = this.explorer.update(
      dt,
      this.elapsed,
      animState,
      this.speed,
      this.playerY,
      laneTilt,
      slideProgress,
    );
    if (stepped) {
      this.sound.playFootstep(this.currentBiome);
    }

    const res = this.world.update(
      dt,
      this.elapsed,
      this.playerX,
      this.playerY,
      this.playerZ,
      playerHeight,
      this.speed,
      true,
    );

    if (res.coinsCollected > 0) {
      this.coins += res.coinsCollected;
      this.score += res.coinsCollected * 50;
      this.sound.playCoin();
    }

    if (res.nearMisses > 0) {
      this.nearMisses += res.nearMisses;
      this.nearMissBannerId++;
      this.score += res.nearMisses * 75;
      this.sound.playNearMiss();
      this.pushHud(true);
    }

    if (res.currentBiome !== this.currentBiome) {
      this.currentBiome = res.currentBiome;
      this.pushHud(true);
    }

    if (res.fellInChasm) {
      this.triggerCrash('chasm');
      return;
    }
    if (res.hitObstacle) {
      this.triggerCrash('obstacle');
      return;
    }

    this.syncChaseCamera(dt, laneTilt);
    this.updateLightingAndSky(dt);

    if (this.elapsed - this.lastHudPush >= 0.065) {
      this.pushHud(false);
    }
  }

  private syncChaseCamera(dt: number, laneTilt: number): void {
    // Portrait-aware third-person chase camera
    const isPortrait = this.camera.aspect < 0.85;
    const speedRatio = (this.speed - START_SPEED) / (MAX_SPEED - START_SPEED);
    const baseFov = isPortrait ? 63 : 58;
    const targetFov = baseFov + speedRatio * 9;
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 4, dt);
    this.camera.updateProjectionMatrix();

    const targetCamX = this.playerX * (isPortrait ? 0.5 : 0.56);
    const targetCamY = (isPortrait ? 4.25 : 3.75) + this.playerY * 0.48;
    const targetCamZ = this.playerZ + (isPortrait ? 7.15 : 6.35);

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetCamX, 11, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetCamY, 10, dt);
    this.camera.position.z = targetCamZ;

    this.camera.lookAt(
      this.playerX * 0.42,
      (isPortrait ? 1.15 : 1.35) + this.playerY * 0.35,
      this.playerZ - 11.5,
    );
    this.cameraRoll = THREE.MathUtils.damp(this.cameraRoll, -laneTilt * 0.032, 10, dt);
    this.camera.rotation.z += this.cameraRoll;
  }

  private pushHud(force: boolean): void {
    if (!force && this.elapsed - this.lastHudPush < 0.06) return;
    this.lastHudPush = this.elapsed;
    this.onHudUpdate({
      phase: this.phase,
      score: Math.floor(this.score),
      distance: Math.floor(this.distance),
      coins: this.coins,
      nearMisses: this.nearMisses,
      nearMissBannerId: this.nearMissBannerId,
      speed: Number(this.speed.toFixed(1)),
      biome: this.currentBiome,
      bestScore: Math.max(this.bestScore, Math.floor(this.score)),
      coinBalance: this.coinBalance,
      isNewBest: this.isNewBest,
      deathReason: this.deathReason,
      tutorialStep: this.tutorialStep,
      tutorialCompleted: this.tutorialCompleted,
      selectedCharacter: this.selectedCharacter,
      previewCharacter: this.previewCharacter,
      unlockedCharacters: this.unlockedCharacters,
      characterFromPaused: this.characterReturnPhase === 'paused',
      settings: this.settings,
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
    if (!sync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        gl.deleteSync(sync);
        return;
      }
      const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = (now - this.lastTimestamp) / 1000;
    this.lastTimestamp = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    if (!this.contextLost) {
      this.stepSimulation(dt);
      this.renderer.render(this.scene, this.camera);
    }

    this.scheduleNextFrame();
  };

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    this.unbindEvents();
    this.explorer.dispose();
    this.world.dispose();
    for (const d of this.showcaseDisposables) {
      d.dispose();
    }
    this.charTextures.dispose();
    this.textures.dispose();
    this.envTexture.dispose();
    this.sound.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.host) {
      this.host.removeChild(this.renderer.domElement);
    }
  }
}
