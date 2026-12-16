import * as THREE from 'three';

const STORAGE_KEY = 'aether_island_claims_v1';

const VIEW_DESCRIPTIONS = [
  'South-West Panorama — Private glass balcony overlooking the golden beach & harbor pier.',
  'South-East Suite — Direct sunrise views over the Harbor Market and glowing volcano.',
  'North-West Alpine Loft — Facing the snow-capped Frost Peak and Crystal Falls lagoon.',
  'North-East Sky Residence — Sweeping 270° ocean horizon and volcanic ridge vistas.'
];

export function buildTower(scene) {
  const towerGroup = new THREE.Group();
  towerGroup.position.set(0, 2.25, 2);
  scene.add(towerGroup);

  const flatMeshes = [];
  const claims = loadClaims();

  // Architectural Lobby & Illuminated Glass Atrium
  const lobbyMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.3 });
  const lobbyMesh = new THREE.Mesh(new THREE.BoxGeometry(5.8, 2.5, 5.8), lobbyMat);
  lobbyMesh.position.y = 1.25;
  lobbyMesh.castShadow = true;
  lobbyMesh.receiveShadow = true;
  towerGroup.add(lobbyMesh);

  // Corner Structural Columns
  [[-2.75, -2.75], [2.75, -2.75], [-2.75, 2.75], [2.75, 2.75]].forEach(([cx, cz]) => {
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.24, 13.0, 12),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.5, roughness: 0.25 })
    );
    col.position.set(cx, 6.5, cz);
    col.castShadow = true;
    towerGroup.add(col);
  });

  // Glowing Lobby Entrance Arch
  const doorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 1.9, 5.95),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.7 })
  );
  doorMesh.position.y = 0.95;
  towerGroup.add(doorMesh);

  // 6 Residential Floors x 4 Flats = 24 Claimable Apartments
  const floors = 6;
  const floorHeight = 1.7;
  const wingOffsets = [
    { dx: -1.35, dz: 1.35, label: 'South-West' },
    { dx: 1.35, dz: 1.35, label: 'South-East' },
    { dx: 1.35, dz: -1.35, label: 'North-East' },
    { dx: -1.35, dz: -1.35, label: 'North-West' }
  ];

  for (let f = 1; f <= floors; f++) {
    const floorY = 2.5 + (f - 0.5) * floorHeight;

    // Balcony Deck Slab
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(5.85, 0.16, 5.85),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45 })
    );
    slab.position.y = 2.5 + f * floorHeight;
    slab.castShadow = true;
    towerGroup.add(slab);

    wingOffsets.forEach((wing, idx) => {
      const unitNumber = `${f}0${idx + 1}`;
      const flatId = `Flat ${unitNumber}`;
      const isClaimed = Boolean(claims[flatId]);

      const unitMat = new THREE.MeshStandardMaterial({
        color: isClaimed ? 0xf59e0b : 0x38bdf8,
        emissive: isClaimed ? 0xb45309 : 0x0369a1,
        emissiveIntensity: isClaimed ? 0.5 : 0.35,
        roughness: 0.2,
        metalness: 0.2
      });

      const unitMesh = new THREE.Mesh(
        new THREE.BoxGeometry(2.45, floorHeight - 0.22, 2.45),
        unitMat
      );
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

  // Skydeck Crown & Aether Beacon
  const roofY = 2.5 + floors * floorHeight;
  const crown = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 2.8, 2.8, 8),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.45, roughness: 0.2 })
  );
  crown.position.y = roofY + 1.4;
  towerGroup.add(crown);

  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 2.2 })
  );
  beacon.position.y = roofY + 3.0;
  towerGroup.add(beacon);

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
      // Ignore private browsing storage errors
    }
  }

  function refreshFlatVisuals() {
    flatMeshes.forEach((mesh) => {
      const owner = claims[mesh.userData.flatId];
      if (owner) {
        mesh.material.color.setHex(0xf59e0b);
        mesh.material.emissive.setHex(0xb45309);
        mesh.material.emissiveIntensity = 0.52;
      } else {
        mesh.material.color.setHex(0x38bdf8);
        mesh.material.emissive.setHex(0x0369a1);
        mesh.material.emissiveIntensity = 0.35;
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
    const claimed = Object.keys(claims).length;
    return {
      total: flatMeshes.length,
      claimed,
      available: flatMeshes.length - claimed
    };
  }

  return { flatMeshes, claimFlat, releaseFlat, getOwner, getStats };
}
