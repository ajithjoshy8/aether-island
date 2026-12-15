import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildIsland } from './island.js';
import { buildTower } from './tower.js';
import { createAvatarController } from './avatar.js';

// 1. Scene, Camera & Renderer Setup
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8fc9e8);
scene.fog = new THREE.FogExp2(0x9bcfe3, 0.0062);

const camera = new THREE.PerspectiveCamera(
  55,
  window.innerWidth / window.innerHeight,
  0.1,
  300
);
camera.position.set(0, 7.5, 22);

const isMobile = matchMedia('(max-width: 760px), (pointer: coarse)').matches;
const renderer = new THREE.WebGLRenderer({
  antialias: !isMobile,
  powerPreference: 'high-performance',
  alpha: false
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.35 : 1.8));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.info.autoReset = true;
container.appendChild(renderer.domElement);

// 2. Lighting
const hemiLight = new THREE.HemisphereLight(0xeaf7ff, 0x34483a, 1.25);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff2d6, 3.0);
sunLight.position.set(28, 42, 24);
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = isMobile ? 1024 : 2048;
sunLight.shadow.mapSize.height = isMobile ? 1024 : 2048;
sunLight.shadow.bias = -0.00018;
sunLight.shadow.normalBias = 0.025;
sunLight.shadow.radius = isMobile ? 3 : 4;
sunLight.shadow.camera.near = 5;
sunLight.shadow.camera.far = 110;
const d = 38;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
scene.add(sunLight);

// Soft sky bounce keeps shaded areas readable without flattening sunlight.
const fillLight = new THREE.DirectionalLight(0xb8dcff, 0.55);
fillLight.position.set(-24, 18, -28);
scene.add(fillLight);

// 3. Orbit Controls
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.maxPolarAngle = Math.PI * 0.47;
controls.minDistance = 4;
controls.maxDistance = 24;
controls.target.set(0, 2.2, 12);

// 4. Build World, Residents' Tower & Avatar Controller
const island = buildIsland(scene);
const tower = buildTower(scene);
const avatar = createAvatarController(scene, camera, controls);

// 5. Camera Presets & Mode Toggle
const CAMERA_PRESETS = {
  overview: { pos: [0, 32, 46], target: [0, 4, 0] },
  tower: { pos: [12, 11, 15], target: [0, 7.5, 2] },
  volcano: { pos: [29, 16, 4], target: [16, 8, -12] },
  waterfall: { pos: [-25, 11, 8], target: [-14, 6, -5] },
  peak: { pos: [-28, 22, -26], target: [-15, 12, -13] }
};

let cameraTransition = null;

function flyToPreset(key) {
  const preset = CAMERA_PRESETS[key];
  if (!preset) return;

  if (avatar.isWalkMode()) {
    setMode(false);
  }

  cameraTransition = {
    targetPos: new THREE.Vector3(...preset.pos),
    targetLook: new THREE.Vector3(...preset.target)
  };
}

const modeToggleBtn = document.getElementById('mode-toggle-btn');
const modeIcon = document.getElementById('mode-icon');
const modeLabel = document.getElementById('mode-label');

function setMode(walkEnabled) {
  cameraTransition = null;
  avatar.setWalkMode(walkEnabled);

  if (walkEnabled) {
    modeToggleBtn.classList.add('active');
    modeIcon.textContent = '🚶';
    modeLabel.textContent = 'Walk Mode';
  } else {
    modeToggleBtn.classList.remove('active');
    modeIcon.textContent = '🚁';
    modeLabel.textContent = 'Drone View';
  }
  updateHudStats();
}

modeToggleBtn.addEventListener('click', () => {
  setMode(!avatar.isWalkMode());
});

document.querySelectorAll('.cam-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    flyToPreset(btn.dataset.preset);
  });
});

// 6. Raycasting for Tapping Flats
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let pointerDownPos = { x: 0, y: 0 };

renderer.domElement.addEventListener('pointerdown', (e) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
});

renderer.domElement.addEventListener('pointerup', (e) => {
  const moveDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  if (moveDist > 8) return; // Ignore camera drag gestures

  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(tower.flatMeshes, false);

  if (hits.length > 0) {
    openFlatModal(hits[0].object.userData);
  }
});

// 7. Flat Modal & Claim Logic
const flatModal = document.getElementById('flat-modal');
const closeModalBtn = document.getElementById('close-modal-btn');
const flatFloorTag = document.getElementById('flat-floor-tag');
const flatTitle = document.getElementById('flat-title');
const flatViewDesc = document.getElementById('flat-view-desc');
const flatStatusBox = document.getElementById('flat-status-box');
const flatOwnerLabel = document.getElementById('flat-owner-label');
const claimForm = document.getElementById('claim-form');
const residentNameInput = document.getElementById('resident-name');
const releaseBtn = document.getElementById('release-btn');
const statusText = document.getElementById('status-text');
const toastEl = document.getElementById('toast');

let selectedFlat = null;
let toastTimer = null;

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2600);
}

function updateHudStats() {
  const stats = tower.getStats();
  const modeStr = avatar.isWalkMode() ? 'Walk Mode' : 'Drone View';
  statusText.textContent = `${stats.available}/${stats.total} Flats Available • ${modeStr}`;
}

function openFlatModal(flatData) {
  selectedFlat = flatData;
  const owner = tower.getOwner(flatData.flatId);

  flatFloorTag.textContent = `FLOOR ${flatData.floor} • ${flatData.wing.toUpperCase()}`;
  flatTitle.textContent = flatData.flatId;
  flatViewDesc.textContent = flatData.description;

  if (owner) {
    flatStatusBox.className = 'status-box claimed';
    flatOwnerLabel.textContent = `Owned by ${owner}`;
    claimForm.classList.add('hidden');
    releaseBtn.classList.remove('hidden');
  } else {
    flatStatusBox.className = 'status-box available';
    flatOwnerLabel.textContent = 'Available to Claim';
    claimForm.classList.remove('hidden');
    releaseBtn.classList.add('hidden');
    residentNameInput.value = '';
  }

  flatModal.classList.remove('hidden');
}

function closeFlatModal() {
  flatModal.classList.add('hidden');
  selectedFlat = null;
}

closeModalBtn.addEventListener('click', closeFlatModal);
flatModal.addEventListener('click', (e) => {
  if (e.target === flatModal) closeFlatModal();
});

claimForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!selectedFlat) return;
  const name = residentNameInput.value.trim();
  if (!name) return;

  tower.claimFlat(selectedFlat.flatId, name);
  updateHudStats();
  showToast(`🎉 ${selectedFlat.flatId} claimed by ${name}!`);
  closeFlatModal();
});

releaseBtn.addEventListener('click', () => {
  if (!selectedFlat) return;
  const id = selectedFlat.flatId;
  tower.releaseFlat(id);
  updateHudStats();
  showToast(`${id} is now available again.`);
  closeFlatModal();
});

// 8. Resize & Animation Loop
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.35 : 1.8));
});

const clock = new THREE.Clock();
updateHudStats();

let animationFrame = 0;
let pageVisible = !document.hidden;
document.addEventListener('visibilitychange', () => {
  pageVisible = !document.hidden;
  if (pageVisible && !animationFrame) animate();
});

function animate() {
  if (!pageVisible) { animationFrame = 0; return; }
  animationFrame = requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  island.updateEnvironment(elapsed);
  avatar.update(dt, elapsed);

  if (cameraTransition) {
    camera.position.lerp(cameraTransition.targetPos, 0.08);
    controls.target.lerp(cameraTransition.targetLook, 0.08);
    if (camera.position.distanceTo(cameraTransition.targetPos) < 0.25) {
      cameraTransition = null;
    }
  }

  controls.update();
  renderer.render(scene, camera);
}

animate();
