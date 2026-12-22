import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// State
const state = {
  power: true,
  brightness: 85,
  tempK: 3200,
  env: 'dark',
  autoRotate: false,
};

// DOM Elements
const canvas = document.getElementById('lamp-canvas');
const loaderEl = document.getElementById('loader');
const loaderText = document.getElementById('loader-text');
const statusEl = document.getElementById('lamp-status');
const powerBtn = document.getElementById('power-btn');
const powerLabel = document.getElementById('power-label');
const brightnessSlider = document.getElementById('brightness-slider');
const brightnessValue = document.getElementById('brightness-value');
const tempSlider = document.getElementById('temp-slider');
const tempValue = document.getElementById('temp-value');
const tempPills = document.querySelectorAll('[data-temp]');
const envPills = document.querySelectorAll('[data-env]');
const rotateBtn = document.getElementById('toggle-rotate');

// Scene, Camera, Renderer
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0c0e);

const camera = new THREE.PerspectiveCamera(
  40,
  window.innerWidth / window.innerHeight,
  0.05,
  100
);
camera.position.set(1.6, 1.2, 2.2);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

// Controls
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 0.8;
controls.maxDistance = 6.0;
controls.maxPolarAngle = Math.PI / 2 - 0.03;
controls.target.set(0, 0.55, 0);

// Studio Lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 0.35);
scene.add(ambientLight);

const keyLight = new THREE.DirectionalLight(0xffffff, 1.2);
keyLight.position.set(2.5, 4, 2.5);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.bias = -0.0005;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0xbcd4ff, 0.45);
rimLight.position.set(-2.5, 2.5, -2);
scene.add(rimLight);

// Lamp's own functional light
const lampPointLight = new THREE.PointLight(0xffcf87, 3.5, 8, 1.6);
lampPointLight.castShadow = true;
lampPointLight.shadow.bias = -0.001;
scene.add(lampPointLight);

const lampSpotLight = new THREE.SpotLight(0xffcf87, 4.0, 8, Math.PI / 3.2, 0.65, 1.4);
lampSpotLight.castShadow = true;
lampSpotLight.shadow.mapSize.set(1024, 1024);
lampSpotLight.shadow.bias = -0.0005;
scene.add(lampSpotLight);
scene.add(lampSpotLight.target);

// Studio Floor
const floorGeo = new THREE.CircleGeometry(6, 64);
const floorMat = new THREE.MeshStandardMaterial({
  color: 0x111317,
  roughness: 0.85,
  metalness: 0.1,
});
const floor = new THREE.Mesh(floorGeo, floorMat);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

// Track diffuser/emissive materials inside the GLB
const diffuserMaterials = [];
let defaultCamPos = new THREE.Vector3(1.6, 1.2, 2.2);
let defaultTarget = new THREE.Vector3(0, 0.55, 0);

// Convert Kelvin (2700K - 6500K) to THREE.Color
function kelvinToColor(kelvin) {
  const t = (kelvin - 2700) / (6500 - 2700);
  const warm = new THREE.Color(0xffa94d);
  const neutral = new THREE.Color(0xfff1dc);
  const cool = new THREE.Color(0xd6e8ff);

  if (t < 0.5) {
    return warm.clone().lerp(neutral, t * 2);
  }
  return neutral.clone().lerp(cool, (t - 0.5) * 2);
}

// Load Lumina X1 GLB
const gltfLoader = new GLTFLoader();
gltfLoader.load(
  './assets/lumina_x1.glb',
  (gltf) => {
    const model = gltf.scene;

    // Normalize scale & center on floor
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);
    const scale = 1.15 / maxDim;
    model.scale.setScalar(scale);

    // Recompute bounds after scaling
    const scaledBox = new THREE.Box3().setFromObject(model);
    const center = scaledBox.getCenter(new THREE.Vector3());
    model.position.x -= center.x;
    model.position.z -= center.z;
    model.position.y -= scaledBox.min.y;

    const finalBox = new THREE.Box3().setFromObject(model);
    const finalSize = finalBox.getSize(new THREE.Vector3());

    // Position lamp lights near upper shade/diffuser
    const lightY = finalSize.y * 0.78;
    lampPointLight.position.set(0, lightY, 0.12);
    lampSpotLight.position.set(0, lightY, 0.12);
    lampSpotLight.target.position.set(0, 0, 0.25);

    // Update camera target to center of lamp
    defaultTarget.set(0, finalSize.y * 0.48, 0);
    controls.target.copy(defaultTarget);
    camera.position.copy(defaultCamPos);
    controls.update();

    model.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;

        const mat = child.material;
        const name = (child.name + ' ' + (mat?.name || '')).toLowerCase();
        if (
          name.includes('diffuser') ||
          name.includes('emit') ||
          name.includes('led') ||
          name.includes('glow') ||
          name.includes('light') ||
          (mat && mat.emissive && mat.emissive.getHex() > 0)
        ) {
          diffuserMaterials.push(mat);
        }
      }
    });

    scene.add(model);
    applyLightingState();
    loaderEl.classList.add('is-hidden');
  },
  (progress) => {
    if (progress.total > 0) {
      const pct = Math.round((progress.loaded / progress.total) * 100);
      loaderText.textContent = `Loading Lumina X1… ${pct}%`;
    }
  },
  (err) => {
    console.error('Failed to load lumina_x1.glb:', err);
    loaderText.textContent = 'Could not load 3D model.';
  }
);

// Apply lighting & UI state
function applyLightingState() {
  const color = kelvinToColor(state.tempK);
  const intensityFactor = state.power ? state.brightness / 100 : 0;

  lampPointLight.color.copy(color);
  lampSpotLight.color.copy(color);
  lampPointLight.intensity = 3.2 * intensityFactor;
  lampSpotLight.intensity = 4.5 * intensityFactor;

  for (const mat of diffuserMaterials) {
    if (mat.emissive) {
      mat.emissive.copy(color);
      mat.emissiveIntensity = state.power ? 1.8 * intensityFactor : 0;
    }
  }

  // Update status readout
  statusEl.textContent = state.power
    ? `ON · ${state.brightness}% · ${state.tempK}K`
    : 'OFF';

  // Update power button
  powerBtn.classList.toggle('is-on', state.power);
  powerBtn.setAttribute('aria-pressed', String(state.power));
  powerLabel.textContent = state.power ? 'Power On' : 'Power Off';

  // Update sliders
  brightnessValue.textContent = `${state.brightness}%`;
  tempValue.textContent = `${state.tempK}K`;
}

function applyEnvironment(env) {
  state.env = env;
  document.body.setAttribute('data-theme', env);

  if (env === 'dark') {
    scene.background.setHex(0x0b0c0e);
    floorMat.color.setHex(0x111317);
    ambientLight.intensity = 0.35;
    keyLight.intensity = 1.1;
  } else if (env === 'warm') {
    scene.background.setHex(0x171310);
    floorMat.color.setHex(0x1f1914);
    ambientLight.intensity = 0.4;
    keyLight.intensity = 1.0;
  } else {
    scene.background.setHex(0xeceef2);
    floorMat.color.setHex(0xdde1e7);
    ambientLight.intensity = 0.75;
    keyLight.intensity = 1.4;
  }

  envPills.forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.env === env);
  });
}

// Event Listeners
powerBtn.addEventListener('click', () => {
  state.power = !state.power;
  applyLightingState();
});

brightnessSlider.addEventListener('input', (e) => {
  state.brightness = Number(e.target.value);
  if (!state.power) state.power = true;
  applyLightingState();
});

tempSlider.addEventListener('input', (e) => {
  state.tempK = Number(e.target.value);
  if (!state.power) state.power = true;
  tempPills.forEach((btn) => {
    btn.classList.toggle('is-active', Number(btn.dataset.temp) === state.tempK);
  });
  applyLightingState();
});

tempPills.forEach((btn) => {
  btn.addEventListener('click', () => {
    state.tempK = Number(btn.dataset.temp);
    tempSlider.value = String(state.tempK);
    if (!state.power) state.power = true;
    tempPills.forEach((b) => b.classList.toggle('is-active', b === btn));
    applyLightingState();
  });
});

envPills.forEach((btn) => {
  btn.addEventListener('click', () => {
    applyEnvironment(btn.dataset.env);
  });
});

// Camera Presets
function setCameraView(x, y, z) {
  camera.position.set(x, y, z);
  controls.target.copy(defaultTarget);
  controls.update();
}

document.getElementById('cam-reset').addEventListener('click', () => {
  setCameraView(defaultCamPos.x, defaultCamPos.y, defaultCamPos.z);
});
document.getElementById('cam-front').addEventListener('click', () => {
  setCameraView(0, defaultTarget.y + 0.15, 2.3);
});
document.getElementById('cam-side').addEventListener('click', () => {
  setCameraView(2.3, defaultTarget.y + 0.15, 0);
});
document.getElementById('cam-top').addEventListener('click', () => {
  setCameraView(0, 2.6, 0.4);
});

rotateBtn.addEventListener('click', () => {
  state.autoRotate = !state.autoRotate;
  controls.autoRotate = state.autoRotate;
  controls.autoRotateSpeed = 1.4;
  rotateBtn.setAttribute('aria-pressed', String(state.autoRotate));
});

// Resize
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Render Loop
function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
animate();
