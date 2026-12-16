import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildWorld, LANDMARKS } from './world.js';
import { buildTower } from './tower.js';
import { createCharacterController } from './character.js';
import { createGameplaySystem } from './gameplay.js';

// 1. Renderer, Scene & Camera
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0ea5e9);
scene.fog = new THREE.FogExp2(0x38bdf8, 0.0075);

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 340);
camera.position.set(0, 7.5, 22);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

// 2. Dynamic Lighting
const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 1.05);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.85);
sunLight.position.set(30, 46, 26);
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = 1024;
sunLight.shadow.mapSize.height = 1024;
sunLight.shadow.camera.near = 5;
sunLight.shadow.camera.far = 120;
const d = 42;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
scene.add(sunLight);

// 3. Orbit Controls
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.maxPolarAngle = Math.PI * 0.47;
controls.minDistance = 3.5;
controls.maxDistance = 26;
controls.target.set(0, 2.2, 12);

// 4. Initialize World, Tower, Character & Gameplay
const world = buildWorld(scene);
const tower = buildTower(scene);
const player = createCharacterController(scene, camera, controls);

const toastEl = document.getElementById('toast');
let toastTimer = null;

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2700);
}

const gameplay = createGameplaySystem(scene, player, renderHudAndLists);

// 5. HUD, Drawers, Inventory, Quests & Settings
const statusText = document.getElementById('status-text');
const coinCountEl = document.getElementById('coin-count');
const questCountEl = document.getElementById('quest-count');
let currentWeatherLabel = 'Clear Day';

function renderHudAndLists(state = gameplay.state) {
  const stats = tower.getStats();
  statusText.textContent = `${stats.available}/${stats.total} Flats • ${currentWeatherLabel}`;
  coinCountEl.textContent = state.coins;
  const doneCount = state.quests.filter((q) => q.done).length;
  questCountEl.textContent = `${doneCount}/${state.quests.length}`;

  // Render Inventory
  const invEl = document.getElementById('inventory-list');
  invEl.innerHTML = state.inventory
    .map(
      (item) => `
      <div class="inv-item">
        <span>${item.icon} <strong>${item.name}</strong></span>
        <span>x${item.qty}</span>
      </div>`
    )
    .join('');

  // Render Quests
  const qEl = document.getElementById('quest-list');
  qEl.innerHTML = state.quests
    .map(
      (q) => `
      <div class="quest-item ${q.done ? 'done' : ''}">
        <div>
          <strong>${q.done ? '✅' : '⬜'} ${q.title}</strong>
          <div style="font-size:11px;color:#94a3b8;">Reward: +${q.reward} Aether Coins</div>
        </div>
      </div>`
    )
    .join('');
}

// Drawer Toggle Management
const drawers = ['drawer-inventory', 'drawer-quests', 'drawer-map', 'drawer-settings'];
function toggleDrawer(id) {
  drawers.forEach((dId) => {
    const el = document.getElementById(dId);
    if (dId === id) {
      el.classList.toggle('hidden');
    } else {
      el.classList.add('hidden');
    }
  });
}

document.getElementById('btn-inventory').addEventListener('click', () => toggleDrawer('drawer-inventory'));
document.getElementById('btn-quests').addEventListener('click', () => toggleDrawer('drawer-quests'));
document.getElementById('btn-map').addEventListener('click', () => toggleDrawer('drawer-map'));
document.getElementById('minimap-wrap').addEventListener('click', () => toggleDrawer('drawer-map'));
document.getElementById('btn-settings').addEventListener('click', () => toggleDrawer('drawer-settings'));

document.querySelectorAll('.close-drawer').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.getElementById(btn.dataset.close).classList.add('hidden');
  });
});

// Walk / Drone Mode Toggle
const modeBtn = document.getElementById('btn-mode');
const modeIcon = document.getElementById('mode-icon');
const modeLabel = document.getElementById('mode-label');

function setWalkMode(enabled) {
  player.setWalkMode(enabled);
  modeBtn.classList.toggle('active', enabled);
  modeIcon.textContent = enabled ? '🚶' : '🚁';
  modeLabel.textContent = enabled ? 'Walk' : 'Drone';
}

modeBtn.addEventListener('click', () => setWalkMode(!player.isWalkMode()));

// Outfit & Color Selection
document.querySelectorAll('[data-outfit]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-outfit]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    player.setOutfit(btn.dataset.outfit);
    showToast(`Equipped ${btn.textContent.trim()}`);
  });
});

document.querySelectorAll('[data-color]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-color]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    player.setAccentColor(btn.dataset.color);
  });
});

// Emotes
document.querySelectorAll('.emote-btn').forEach((btn) => {
  btn.addEventListener('click', () => player.triggerEmote(btn.dataset.emote));
});

// Fast Travel Map Buttons
document.querySelectorAll('[data-tp]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const lm = LANDMARKS[btn.dataset.tp];
    if (!lm) return;
    if (!player.isWalkMode()) setWalkMode(true);
    player.teleportTo(lm.x, lm.z);
    document.getElementById('drawer-map').classList.add('hidden');
    showToast(`🧭 Fast-traveled to ${lm.name}`);
  });
});

// Weather & Performance Settings
const weatherDot = document.getElementById('weather-dot');
document.querySelectorAll('[data-weather]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-weather]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const mode = btn.dataset.weather;
    world.setWeatherMode(mode);

    if (mode === 'clear') {
      scene.background.setHex(0x0ea5e9);
      scene.fog.color.setHex(0x38bdf8);
      sunLight.color.setHex(0xfffbeb);
      sunLight.intensity = 1.85;
      hemiLight.intensity = 1.05;
      weatherDot.style.background = '#38bdf8';
      currentWeatherLabel = 'Clear Day';
    } else if (mode === 'sunset') {
      scene.background.setHex(0xf97316);
      scene.fog.color.setHex(0xfb923c);
      sunLight.color.setHex(0xfdba74);
      sunLight.intensity = 1.65;
      hemiLight.intensity = 0.85;
      weatherDot.style.background = '#fb923c';
      currentWeatherLabel = 'Golden Sunset';
    } else if (mode === 'rain') {
      scene.background.setHex(0x334155);
      scene.fog.color.setHex(0x475569);
      sunLight.color.setHex(0x94a3b8);
      sunLight.intensity = 0.9;
      hemiLight.intensity = 0.75;
      weatherDot.style.background = '#94a3b8';
      currentWeatherLabel = 'Tropical Rain';
    } else if (mode === 'night') {
      scene.background.setHex(0x020617);
      scene.fog.color.setHex(0x0f172a);
      sunLight.color.setHex(0x6366f1);
      sunLight.intensity = 0.65;
      hemiLight.intensity = 0.55;
      weatherDot.style.background = '#818cf8';
      currentWeatherLabel = 'Starry Night';
    }
    renderHudAndLists();
  });
});

document.querySelectorAll('[data-quality]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-quality]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const high = btn.dataset.quality === 'high';
    renderer.shadowMap.enabled = high;
    renderer.setPixelRatio(high ? Math.min(window.devicePixelRatio, 2) : 1);
    showToast(high ? '✨ High Graphics Enabled' : '⚡ Battery Saver Mode');
  });
});

// 6. Contextual Interaction (Vehicles & NPCs/Shop)
const interactPrompt = document.getElementById('interact-prompt');
const interactBtn = document.getElementById('interact-btn');
const interactIcon = document.getElementById('interact-icon');
const interactText = document.getElementById('interact-text');
let currentInteractable = null;

const npcModal = document.getElementById('npc-modal');
const shopItemsEl = document.getElementById('shop-items');

function openNpcModal(npc) {
  document.getElementById('npc-role-tag').textContent = npc.role;
  document.getElementById('npc-name').textContent = npc.name;
  document.getElementById('npc-dialogue').textContent = npc.dialogue;

  if (npc.isShop) {
    shopItemsEl.classList.remove('hidden');
    shopItemsEl.innerHTML = gameplay.shopCatalog
      .map(
        (item) => `
        <div class="shop-row">
          <span>${item.icon} <strong>${item.name}</strong></span>
          <button class="small-buy-btn" data-buy="${item.id}" type="button">🪙 ${item.price}</button>
        </div>`
      )
      .join('');

    shopItemsEl.querySelectorAll('[data-buy]').forEach((b) => {
      b.addEventListener('click', () => {
        const item = gameplay.shopCatalog.find((i) => i.id === b.dataset.buy);
        if (!item) return;
        const res = gameplay.buyItem(item);
        showToast(res.msg);
      });
    });
  } else {
    shopItemsEl.classList.add('hidden');
  }

  npcModal.classList.remove('hidden');
}

document.getElementById('close-npc-btn').addEventListener('click', () => npcModal.classList.add('hidden'));
document.getElementById('npc-action-btn').addEventListener('click', () => npcModal.classList.add('hidden'));

function triggerInteraction() {
  if (!currentInteractable) return;
  if (currentInteractable.type === 'vehicle') {
    player.enterVehicle(currentInteractable.data);
    showToast(`Driving ${currentInteractable.data.name}! Tap EXIT to dismount.`);
  } else if (currentInteractable.type === 'npc') {
    openNpcModal(currentInteractable.data);
  }
}

interactBtn.addEventListener('click', triggerInteraction);
window.addEventListener('keydown', (e) => {
  if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
  if (e.code === 'KeyE') triggerInteraction();
  if (e.code === 'KeyM') toggleDrawer('drawer-map');
  if (e.code === 'KeyI') toggleDrawer('drawer-inventory');
  if (e.code === 'KeyQ') toggleDrawer('drawer-quests');
});

// 7. Residents' Tower Raycasting & Claim Modal (All 24 Flats Preserved)
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = { x: 0, y: 0 };

renderer.domElement.addEventListener('pointerdown', (e) => {
  downPos = { x: e.clientX, y: e.clientY };
});

renderer.domElement.addEventListener('pointerup', (e) => {
  if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 8) return;

  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  const hits = raycaster.intersectObjects(tower.flatMeshes, false);
  if (hits.length > 0) {
    openFlatModal(hits[0].object.userData);
  }
});

const flatModal = document.getElementById('flat-modal');
const flatFloorTag = document.getElementById('flat-floor-tag');
const flatTitle = document.getElementById('flat-title');
const flatViewDesc = document.getElementById('flat-view-desc');
const flatStatusBox = document.getElementById('flat-status-box');
const flatOwnerLabel = document.getElementById('flat-owner-label');
const claimForm = document.getElementById('claim-form');
const residentNameInput = document.getElementById('resident-name');
const releaseBtn = document.getElementById('release-btn');
let selectedFlat = null;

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

document.getElementById('close-modal-btn').addEventListener('click', () => flatModal.classList.add('hidden'));
flatModal.addEventListener('click', (e) => {
  if (e.target === flatModal) flatModal.classList.add('hidden');
});

claimForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!selectedFlat) return;
  const name = residentNameInput.value.trim();
  if (!name) return;

  tower.claimFlat(selectedFlat.flatId, name);
  renderHudAndLists();
  showToast(`🎉 ${selectedFlat.flatId} claimed by ${name}!`);
  flatModal.classList.add('hidden');
});

releaseBtn.addEventListener('click', () => {
  if (!selectedFlat) return;
  const id = selectedFlat.flatId;
  tower.releaseFlat(id);
  renderHudAndLists();
  showToast(`${id} is now available again.`);
  flatModal.classList.add('hidden');
});

// 8. Live Radar Mini-Map Renderer
const minimapCanvas = document.getElementById('minimap-canvas');
const mCtx = minimapCanvas.getContext('2d');

function drawMinimap() {
  const w = minimapCanvas.width;
  const h = minimapCanvas.height;
  const cx = w / 2;
  const cy = h / 2;
  const scale = 1.15;

  mCtx.clearRect(0, 0, w, h);

  // Ocean & Island Disc
  mCtx.fillStyle = '#0369a1';
  mCtx.fillRect(0, 0, w, h);

  mCtx.beginPath();
  mCtx.arc(cx, cy, 44 * scale, 0, Math.PI * 2);
  mCtx.fillStyle = '#22c55e';
  mCtx.fill();

  // Landmarks
  Object.values(LANDMARKS).forEach((lm) => {
    mCtx.beginPath();
    mCtx.arc(cx + lm.x * scale, cy + lm.z * scale, 3.2, 0, Math.PI * 2);
    mCtx.fillStyle = lm.color;
    mCtx.fill();
  });

  // Player Dot
  const px = cx + player.playerRoot.position.x * scale;
  const pz = cy + player.playerRoot.position.z * scale;
  mCtx.beginPath();
  mCtx.arc(px, pz, 4.2, 0, Math.PI * 2);
  mCtx.fillStyle = '#ffffff';
  mCtx.fill();
  mCtx.strokeStyle = '#0284c7';
  mCtx.lineWidth = 1.5;
  mCtx.stroke();
}

// 9. Resize & Main Loop
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
renderHudAndLists();

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  world.update(dt, elapsed);
  player.update(dt, elapsed);
  gameplay.update(elapsed, showToast);

  // Update Contextual Prompt
  currentInteractable = player.isWalkMode() ? gameplay.findNearbyInteractable() : null;
  if (currentInteractable) {
    interactIcon.textContent = currentInteractable.icon;
    interactText.textContent = currentInteractable.label;
    interactPrompt.classList.remove('hidden');
  } else {
    interactPrompt.classList.add('hidden');
  }

  drawMinimap();
  controls.update();
  renderer.render(scene, camera);
}

animate();
