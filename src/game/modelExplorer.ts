import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { CharacterAnimState, ExplorerRig } from './character';
import { CharacterTextureBundle } from './characterTextures';
import { CharacterId } from './types';

// The six GLBs have the same named humanoid skeleton and embedded Idle/Walk/Run clips.
// Keep the original rig as a visible fallback until each downloaded asset is ready.
const MODEL_FILES: Record<CharacterId, string> = {
  kaelen: 'man-in-hoodie.glb',
  aria: 'woman-in-denim-jacket.glb',
  kenji: 'man-in-shorts-and-cap.glb',
  lyra: 'woman-in-oversized-sweater.glb',
  zafir: 'man-with-backpack.glb',
  sora: 'woman-in-puffer-jacket.glb',
};
const CHARACTER_IDS: CharacterId[] = ['kaelen', 'aria', 'kenji', 'lyra', 'zafir', 'sora'];

type LoadedModel = {
  root: THREE.Group;
  mixer: THREE.AnimationMixer;
  actions: Record<'Idle' | 'Walk' | 'Run', THREE.AnimationAction>;
  active: 'Idle' | 'Walk' | 'Run';
  bones: Record<string, THREE.Bone>;
};

export class ModelExplorer {
  private readonly fallback: ExplorerRig;
  public readonly root: THREE.Group;
  public readonly bodyPivot: THREE.Group;
  public readonly contactShadow: THREE.Mesh;
  private readonly models = new Map<CharacterId, LoadedModel>();
  private readonly loading = new Set<CharacterId>();
  private readonly loader = new GLTFLoader();
  private current: CharacterId = 'kaelen';
  private disposed = false;
  private previewTimer = 0;

  constructor(shadow: THREE.Texture, textures: CharacterTextureBundle) {
    this.fallback = new ExplorerRig(shadow, textures);
    this.root = this.fallback.root;
    this.bodyPivot = this.fallback.bodyPivot;
    this.contactShadow = this.fallback.contactShadow;
    this.loadModel('kaelen');
  }

  private loadModel(id: CharacterId): void {
    if (this.disposed || this.models.has(id) || this.loading.has(id)) return;
    this.loading.add(id);
    const file = MODEL_FILES[id];
    this.loader.loadAsync(`${import.meta.env.BASE_URL}assets/${file}`).then((gltf) => {
        if (this.disposed) return;
        const actions = {} as LoadedModel['actions'];
        const mixer = new THREE.AnimationMixer(gltf.scene);
        for (const name of ['Idle', 'Walk', 'Run'] as const) {
          const clip = THREE.AnimationClip.findByName(gltf.animations, name);
          if (!clip) throw new Error(`${file}: missing ${name} animation`);
          actions[name] = mixer.clipAction(clip);
        }
        const bones: Record<string, THREE.Bone> = {};
        gltf.scene.traverse((object) => {
          if (object instanceof THREE.Bone) bones[object.name] = object;
          if (object instanceof THREE.Mesh) {
            object.castShadow = true;
            object.frustumCulled = false; // animated bounds differ from the bind pose
          }
        });
        if (!bones.Hips || !bones.Head) throw new Error(`${file}: invalid humanoid rig`);
        gltf.scene.visible = false;
        this.bodyPivot.add(gltf.scene);
        actions.Idle.play();
      this.models.set(id, { root: gltf.scene, mixer, actions, active: 'Idle', bones });
      this.syncVisibility();
    }).catch((error) => {
      console.error(`Could not load 3D character ${file}; using procedural fallback`, error);
    }).finally(() => this.loading.delete(id));
  }

  private syncVisibility(): void {
    const loaded = this.models.has(this.current);
    // The original rig owns the first six children; the imported GLBs follow them.
    const currentIndex = CHARACTER_IDS.indexOf(this.current);
    for (const [index, child] of this.bodyPivot.children.slice(0, 6).entries()) {
      child.visible = !loaded && index === currentIndex;
    }
    for (const [id, model] of this.models) model.root.visible = id === this.current;
  }

  public setCharacter(id: CharacterId): void {
    this.current = id;
    this.fallback.setCharacter(id);
    this.syncVisibility();
    this.loadModel(id);
    this.triggerPersonalityPreview();
  }

  public getCharacter(): CharacterId { return this.current; }

  public triggerPersonalityPreview(): void {
    this.previewTimer = 1.1;
    this.fallback.triggerPersonalityPreview();
  }

  public reset(): void {
    this.fallback.reset();
    this.previewTimer = 0;
    for (const model of this.models.values()) {
      model.root.position.set(0, 0, 0);
      model.root.rotation.set(0, 0, 0);
      model.root.scale.setScalar(1);
    }
    this.syncVisibility();
  }

  public update(
    dt: number, elapsed: number, state: CharacterAnimState, speed: number,
    altitude: number, laneTilt: number, slideProgress: number, isShowcaseMode = false,
  ): boolean {
    const fallbackStep = this.fallback.update(dt, elapsed, state, speed, altitude, laneTilt, slideProgress, isShowcaseMode);
    const model = this.models.get(this.current);
    if (!model) return fallbackStep;
    this.syncVisibility(); // fallback animations can toggle their own child visibility

    const next: LoadedModel['active'] = state === 'run' ? 'Run' : 'Idle';
    if (model.active !== next) {
      model.actions[next].reset().play();
      model.actions[next].crossFadeFrom(model.actions[model.active], 0.18, false);
      model.active = next;
    }
    model.actions.Run.timeScale = THREE.MathUtils.clamp(speed / 17, 0.8, 1.8);
    model.mixer.update(dt);

    const pitch = state === 'slide' ? 0.58 : state === 'stumble' ? 0.42 : state === 'jump' ? -0.1 : 0;
    model.root.rotation.x = THREE.MathUtils.damp(model.root.rotation.x, pitch, 13, dt);
    const height = state === 'slide' ? 0.61 : 1;
    model.root.scale.y = THREE.MathUtils.damp(model.root.scale.y, height, 17, dt);
    model.root.rotation.z = THREE.MathUtils.damp(model.root.rotation.z, -laneTilt * 0.08, 12, dt);

    // Add short poses on top of the skeleton clips. The mixer restores the keyed bones
    // on the next frame, so transitions back to Idle/Run stay smooth.
    const bend = (name: string, x: number, z = 0) => {
      const bone = model.bones[name];
      if (bone) { bone.rotation.x += x; bone.rotation.z += z; }
    };
    if (state === 'jump') {
      bend('UpperLeg_L', 0.48); bend('LowerLeg_L', -0.45);
      bend('UpperLeg_R', -0.28); bend('UpperArm_L', -0.45); bend('UpperArm_R', -0.55);
    } else if (state === 'slide') {
      bend('UpperLeg_L', 0.65); bend('UpperLeg_R', 0.65);
      bend('LowerLeg_L', -0.8); bend('LowerLeg_R', -0.8);
      bend('UpperArm_L', 0.4); bend('UpperArm_R', 0.4);
    } else if (state === 'stumble' || state === 'fall') {
      bend('UpperArm_L', -0.95, -0.3); bend('UpperArm_R', -0.95, 0.3);
    } else if (isShowcaseMode && state === 'idle') {
      this.previewTimer -= dt;
      if (this.previewTimer < -3.8) this.previewTimer = 1.1;
      if (this.previewTimer > 0) {
        const envelope = Math.sin((1 - this.previewTimer / 1.1) * Math.PI);
        bend('UpperArm_R', -1.15 * envelope, 0.15 * envelope);
        bend('LowerArm_R', -0.45 * envelope);
        bend('Head', 0, 0.06 * envelope);
      }
    }
    return fallbackStep;
  }

  public dispose(): void {
    this.disposed = true;
    this.fallback.dispose();
    for (const model of this.models.values()) {
      model.mixer.stopAllAction();
      model.root.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        object.geometry.dispose();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of materials) {
          if (material instanceof THREE.MeshStandardMaterial) {
            for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap'] as const) material[key]?.dispose();
          }
          material.dispose();
        }
      });
    }
    this.models.clear();
  }
}
