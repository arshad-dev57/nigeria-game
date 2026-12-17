import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';

window.__renderPair = async (url, pose) => {
  const w = 480, h = 680;
  let canvas = document.getElementById('c');
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.id = 'c';
    canvas.width = w; canvas.height = h;
    document.body.style.margin = '0';
    document.body.appendChild(canvas);
  }
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(w, h, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x162620);

  const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 50);
  camera.position.set(0.75, 1.25, 3.25);
  camera.lookAt(0, 0.96, 0);

  scene.add(new THREE.HemisphereLight(0xdff5ff, 0x3a2f22, 1.1));
  const key = new THREE.DirectionalLight(0xfff5e4, 1.5);
  key.position.set(2, 3.5, 3);
  scene.add(key);

  const loader = new GLTFLoader();
  loader.register((parser) => new VRMLoaderPlugin(parser));
  const gltf = await loader.loadAsync(url);
  const vrm = gltf.userData.vrm;
  VRMUtils.rotateVRM0(vrm);
  if (pose === 'relaxed') {
    const lS = vrm.humanoid?.getNormalizedBoneNode('leftShoulder');
    const rS = vrm.humanoid?.getNormalizedBoneNode('rightShoulder');
    const lA = vrm.humanoid?.getNormalizedBoneNode('leftUpperArm');
    const rA = vrm.humanoid?.getNormalizedBoneNode('rightUpperArm');
    if (lS) lS.rotation.z = 0.15;
    if (rS) rS.rotation.z = -0.15;
    if (lA) lA.rotation.z = 1.05;
    if (rA) rA.rotation.z = -1.05;
  }
  vrm.update(0.016);
  scene.add(vrm.scene);
  renderer.render(scene, camera);
  renderer.dispose();
};
