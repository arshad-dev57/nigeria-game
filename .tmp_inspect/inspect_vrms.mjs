import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';

window.__renderVrm = async (url) => {
  const w = 480, h = 680;
  let canvas = document.getElementById('c');
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.id = 'c';
    canvas.width = w;
    canvas.height = h;
    document.body.style.margin = '0';
    document.body.style.background = '#101c17';
    document.body.appendChild(canvas);
  }
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(w, h, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x162620);

  const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 50);
  camera.position.set(0.75, 1.15, 2.75);
  camera.lookAt(0, 0.88, 0);

  scene.add(new THREE.HemisphereLight(0xdff5ff, 0x3a2f22, 1.1));
  const key = new THREE.DirectionalLight(0xfff5e4, 1.8);
  key.position.set(2, 3.5, 3);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x5eead4, 0.8);
  rim.position.set(-2.5, 2, -2.5);
  scene.add(rim);

  const loader = new GLTFLoader();
  loader.register((parser) => new VRMLoaderPlugin(parser));
  const gltf = await loader.loadAsync(url);
  const vrm = gltf.userData.vrm;
  VRMUtils.rotateVRM0(vrm);
  // Relax arms down from T-pose for natural preview
  const lArm = vrm.humanoid?.getNormalizedBoneNode('leftUpperArm');
  const rArm = vrm.humanoid?.getNormalizedBoneNode('rightUpperArm');
  if (lArm) lArm.rotation.z = 1.18;
  if (rArm) rArm.rotation.z = -1.18;
  vrm.update(0.016);
  scene.add(vrm.scene);

  // Compute bounds to verify orientation & height
  const box = new THREE.Box3().setFromObject(vrm.scene);
  const size = new THREE.Vector3();
  box.getSize(size);

  renderer.render(scene, camera);
  renderer.dispose();
  return { height: Number(size.y.toFixed(2)), minY: Number(box.min.y.toFixed(2)), isVrm0: vrm.meta?.metaVersion === '0' };
};
