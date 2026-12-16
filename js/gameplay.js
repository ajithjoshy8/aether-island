import * as THREE from 'three';
import { getTerrainHeight, LANDMARKS } from './world.js';

export function createGameplaySystem(scene, playerController, onStateChange) {
  const state = {
    coins: 150,
    inventory: [
      { id: 'compass', name: 'Aether Compass', icon: '🧭', qty: 1 },
      { id: 'keycard', name: 'Tower Resident Pass', icon: '🪪', qty: 1 }
    ],
    quests: [
      { id: 'q_lagoon', title: 'Visit South Lagoon', reward: 50, done: false, target: LANDMARKS.beach },
      { id: 'q_volcano', title: 'Climb to Caldera Rim', reward: 100, done: false, target: LANDMARKS.volcano },
      { id: 'q_peak', title: 'Reach Frost Peak Summit', reward: 150, done: false, target: LANDMARKS.peak }
    ]
  };

  // 1. Interactive Island NPCs
  const npcs = [
    {
      id: 'npc_kai',
      name: 'Kai — Harbor Guide',
      role: 'ISLAND GUIDE',
      x: 3.5,
      z: 9.5,
      color: 0x0ea5e9,
      dialogue: 'Welcome to Aether Island! Tap any blue unit on the Residents’ Tower to claim your apartment, or hop into the Hover-Buggy nearby to explore the volcano and snow peak.'
    },
    {
      id: 'npc_maya',
      name: 'Maya — Market Merchant',
      role: 'HARBOR SHOPKEEPER',
      x: 10,
      z: 16.2,
      color: 0xf59e0b,
      isShop: true,
      dialogue: 'Need expedition gear for the Frost Peak or Caldera? Spend your Aether Coins here!'
    },
    {
      id: 'npc_orion',
      name: 'Dr. Orion — Volcanologist',
      role: 'RESEARCHER',
      x: 13.5,
      z: -5.5,
      color: 0xef4444,
      dialogue: 'The caldera core is active today! Watch your step near the lava rim—and enjoy the panoramic view across the bay.'
    }
  ];

  const shopCatalog = [
    { id: 'jetpack_cell', name: 'Thermal Flask', icon: '🧪', price: 40 },
    { id: 'flare', name: 'Summit Signal Flare', icon: '🧨', price: 60 },
    { id: 'crown', name: 'Golden Explorer Badge', icon: '🏅', price: 120 }
  ];

  const npcMeshes = [];

  npcs.forEach((npc) => {
    const g = new THREE.Group();
    const y = getTerrainHeight(npc.x, npc.z);
    g.position.set(npc.x, y, npc.z);
    scene.add(g);

    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.24, 0.55, 6, 12),
      new THREE.MeshStandardMaterial({ color: npc.color, roughness: 0.4 })
    );
    body.position.y = 0.75;
    body.castShadow = true;
    g.add(body);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.21, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0xf3c19d })
    );
    head.position.y = 1.38;
    g.add(head);

    // Floating Marker Ring
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.03, 8, 16),
      new THREE.MeshBasicMaterial({ color: npc.color })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.85;
    g.add(ring);

    npc.group = g;
    npc.ring = ring;
    npcMeshes.push(npc);
  });

  // 2. Collectible Aether Orbs Scattered Across the Island
  const orbCoords = [
    [0, 28], [15, 12], [-16, 11], [15, -7], [-14, -10], [-13, 0], [6, 36]
  ];
  const orbs = [];

  orbCoords.forEach(([ox, oz], idx) => {
    const oy = Math.max(0.4, getTerrainHeight(ox, oz)) + 0.85;
    const mesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xeab308,
        emissiveIntensity: 0.9,
        roughness: 0.15
      })
    );
    mesh.position.set(ox, oy, oz);
    scene.add(mesh);
    orbs.push({ id: idx, mesh, collected: false });
  });

  function buyItem(item) {
    if (state.coins < item.price) {
      return { ok: false, msg: 'Not enough Aether Coins!' };
    }
    state.coins -= item.price;
    const existing = state.inventory.find((i) => i.id === item.id);
    if (existing) {
      existing.qty += 1;
    } else {
      state.inventory.push({ id: item.id, name: item.name, icon: item.icon, qty: 1 });
    }
    onStateChange(state);
    return { ok: true, msg: `Purchased ${item.name}!` };
  }

  function findNearbyInteractable() {
    const pPos = playerController.playerRoot.position;

    // Check Vehicles
    if (!playerController.getActiveVehicle()) {
      for (const v of playerController.vehicles) {
        if (pPos.distanceTo(v.group.position) < 3.4) {
          return {
            type: 'vehicle',
            icon: v.icon,
            label: `Drive ${v.name}`,
            data: v
          };
        }
      }
    }

    // Check NPCs
    for (const npc of npcMeshes) {
      if (pPos.distanceTo(npc.group.position) < 3.2) {
        return {
          type: 'npc',
          icon: npc.isShop ? '🛍️' : '💬',
          label: `Talk to ${npc.name.split('—')[0].trim()}`,
          data: npc
        };
      }
    }

    return null;
  }

  function update(elapsed, notifyToast) {
    const pPos = playerController.playerRoot.position;

    // Animate NPC markers
    npcMeshes.forEach((npc, i) => {
      npc.ring.position.y = 1.85 + Math.sin(elapsed * 3 + i) * 0.08;
      npc.ring.rotation.z = elapsed * 2;
    });

    // Check Aether Coin Orbs
    orbs.forEach((orb) => {
      if (orb.collected) return;
      orb.mesh.rotation.y = elapsed * 2.5;
      orb.mesh.position.y += Math.sin(elapsed * 3 + orb.id) * 0.004;

      if (pPos.distanceTo(orb.mesh.position) < 1.8) {
        orb.collected = true;
        orb.mesh.visible = false;
        state.coins += 25;
        onStateChange(state);
        notifyToast('🪙 +25 Aether Coins collected!');
      }
    });

    // Check Exploration Quests
    let questUpdated = false;
    state.quests.forEach((q) => {
      if (q.done) return;
      const dist = Math.hypot(pPos.x - q.target.x, pPos.z - q.target.z);
      if (dist < 6.5) {
        q.done = true;
        state.coins += q.reward;
        questUpdated = true;
        notifyToast(`🎉 Quest Complete: ${q.title} (+${q.reward} Coins)`);
      }
    });

    if (questUpdated) onStateChange(state);
  }

  return {
    state,
    shopCatalog,
    buyItem,
    findNearbyInteractable,
    update
  };
}
