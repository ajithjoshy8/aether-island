import * as THREE from 'three';

const STORAGE_KEY = 'aether_island_claims_v1';

const VIEW_DESCRIPTIONS = [
  'Panoramic south-facing balcony overlooking the golden beach and turquoise lagoon.',
  'East-wing residence with direct views of the glowing volcano and sunrise horizon.',
  'West-wing suite facing the snow-capped peak and cascading mountain waterfall.',
  'North-wing sky loft with sweeping 270-degree island and ocean vistas.'
];

export function buildTower(scene, onFlatSelected) {
  const towerGroup = new THREE.Group();
  towerGroup.position.set(0, 2.25, 2);
  scene.add(towerGroup);

  const flatMeshes = [];
  const claims = loadClaims();

  // Lobby Base
  const lobbyGeo = new THREE.BoxGeometry(5.6, 2.4, 5.6);
  const lobbyMat = new THREE.MeshStandardMaterial({
    color: 0x263747,
    roughness: 0.32,
    metalness: 0.42
  });
  const lobbyMesh = new THREE.Mesh(lobbyGeo, lobbyMat);
  lobbyMesh.position.y = 1.2;
  lobbyMesh.castShadow = true;
  lobbyMesh.receiveShadow = true;
  towerGroup.add(lobbyMesh);

  // Lobby Entrance Arch
  const doorGeo = new THREE.BoxGeometry(1.6, 1.8, 5.75);
  const doorMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.6
  });
  const doorMesh = new THREE.Mesh(doorGeo, doorMat);
  doorMesh.position.y = 0.9;
  towerGroup.add(doorMesh);

  // 6 Residential Floors x 4 Flats = 24 Claimable Flats
  const floors = 6;
  const floorHeight = 1.65;
  const wingOffsets = [
    { dx: -1.35, dz: 1.35, label: 'South-West' },
    { dx: 1.35, dz: 1.35, label: 'South-East' },
    { dx: 1.35, dz: -1.35, label: 'North-East' },
    { dx: -1.35, dz: -1.35, label: 'North-West' }
  ];

  for (let f = 1; f <= floors; f++) {
    const floorY = 2.4 + (f - 0.5) * floorHeight;

    // Floor Slab Divider
    const slabGeo = new THREE.BoxGeometry(5.5, 0.16, 5.5);
    const slabMat = new THREE.MeshStandardMaterial({ color: 0x718293, roughness: 0.34, metalness: 0.28 });
    const slab = new THREE.Mesh(slabGeo, slabMat);
    slab.position.y = 2.4 + f * floorHeight;
    slab.castShadow = true;
    towerGroup.add(slab);

    wingOffsets.forEach((wing, idx) => {
      const unitNumber = `${f}0${idx + 1}`;
      const flatId = `Flat ${unitNumber}`;
      const isClaimed = Boolean(claims[flatId]);

      const unitGeo = new THREE.BoxGeometry(2.45, floorHeight - 0.22, 2.45);
      const unitMat = new THREE.MeshStandardMaterial({
        color: isClaimed ? 0xd99a43 : 0x9bc8d5,
        emissive: isClaimed ? 0x6f3d12 : 0x16465a,
        emissiveIntensity: isClaimed ? 0.22 : 0.12,
        roughness: 0.22,
        metalness: 0.34
      });

      const unitMesh = new THREE.Mesh(unitGeo, unitMat);
      unitMesh.position.set(wing.dx, floorY, wing.dz);
      unitMesh.castShadow = true;
      unitMesh.receiveShadow = true;

      unitMesh.userData = {
        isFlat: true,
        flatId,
        floor: f,
        wing: wing.label,
        description: VIEW_DESCRIPTIONS[idx]
      };

      towerGroup.add(unitMesh);
      flatMeshes.push(unitMesh);
    });
  }

  // Architectural facade: glass balcony panels, slim bronze mullions and floor-edge bands.
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x78c9df, metalness: 0.18, roughness: 0.12,
    transmission: 0.12, transparent: true, opacity: 0.72, clearcoat: 0.8
  });
  const railMat = new THREE.MeshStandardMaterial({ color: 0xc4a46b, metalness: 0.72, roughness: 0.28 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xd5e0e5, metalness: 0.55, roughness: 0.3 });
  for (let f = 1; f <= floors; f++) {
    const y = 2.4 + (f - 0.5) * floorHeight;
    const band = new THREE.Mesh(new THREE.BoxGeometry(5.72, 0.07, 5.72), trimMat);
    band.position.y = 2.4 + f * floorHeight - 0.06;
    band.castShadow = true;
    towerGroup.add(band);
    wingOffsets.forEach((wing) => {
      const balcony = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.1, 0.72), trimMat);
      balcony.position.set(wing.dx, y - 0.42, wing.dz + Math.sign(wing.dz) * 1.25);
      balcony.castShadow = true;
      balcony.receiveShadow = true;
      towerGroup.add(balcony);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.52, 0.055), glassMat);
      rail.position.set(balcony.position.x, y - 0.12, balcony.position.z + Math.sign(wing.dz) * 0.32);
      towerGroup.add(rail);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.045, 0.09), railMat);
      cap.position.set(rail.position.x, rail.position.y + 0.27, rail.position.z);
      towerGroup.add(cap);
    });
  }

  // Crown Spire & Beacon
  const roofY = 2.4 + floors * floorHeight;
  const crownGeo = new THREE.CylinderGeometry(0.4, 2.6, 2.6, 8);
  const crownMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    metalness: 0.4,
    roughness: 0.2
  });
  const crownMesh = new THREE.Mesh(crownGeo, crownMat);
  crownMesh.position.y = roofY + 1.3;
  towerGroup.add(crownMesh);

  const beaconGeo = new THREE.SphereGeometry(0.42, 16, 16);
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 2.0
  });
  const beaconMesh = new THREE.Mesh(beaconGeo, beaconMat);
  beaconMesh.position.y = roofY + 2.8;
  towerGroup.add(beaconMesh);

  function loadClaims() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    } catch {
      return {};
    }
  }

  function saveClaims(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors in private browsing
    }
  }

  function refreshFlatVisuals() {
    flatMeshes.forEach((mesh) => {
      const owner = claims[mesh.userData.flatId];
      if (owner) {
        mesh.material.color.setHex(0xd99a43);
        mesh.material.emissive.setHex(0x6f3d12);
        mesh.material.emissiveIntensity = 0.22;
      } else {
        mesh.material.color.setHex(0x9bc8d5);
        mesh.material.emissive.setHex(0x16465a);
        mesh.material.emissiveIntensity = 0.12;
      }
    });
  }

  function claimFlat(flatId, ownerName) {
    claims[flatId] = ownerName.trim();
    saveClaims(claims);
    refreshFlatVisuals();
  }

  function releaseFlat(flatId) {
    delete claims[flatId];
    saveClaims(claims);
    refreshFlatVisuals();
  }

  function getOwner(flatId) {
    return claims[flatId] || null;
  }

  function getStats() {
    const claimedCount = Object.keys(claims).length;
    return {
      total: flatMeshes.length,
      claimed: claimedCount,
      available: flatMeshes.length - claimedCount
    };
  }

  return {
    flatMeshes,
    claimFlat,
    releaseFlat,
    getOwner,
    getStats,
    onFlatSelected
  };
}
