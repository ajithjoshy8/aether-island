import * as THREE from 'three';

export const LANDMARKS = {
  plaza: { name: "Residents' Tower", x: 0, z: 10, color: '#38bdf8' },
  beach: { name: 'South Lagoon', x: 0, z: 31, color: '#fde047' },
  volcano: { name: 'Caldera Rim', x: 14, z: -6, color: '#ef4444' },
  waterfall: { name: 'Crystal Falls', x: -12, z: 0, color: '#22d3ee' },
  peak: { name: 'Frost Peak', x: -13, z: -8, color: '#f8fafc' },
  shop: { name: 'Harbor Market', x: 10, z: 18, color: '#f59e0b' }
};

export function getTerrainHeight(x, z) {
  const distFromCenter = Math.hypot(x, z);
  let h = -1.4;

  if (distFromCenter < 44) {
    const t = 1 - distFromCenter / 44;
    // Multi-layered coastal shelf + rolling hills
    const ridge = Math.sin(x * 0.14) * Math.cos(z * 0.14) * 0.45;
    h = Math.pow(t, 0.62) * 2.8 - 0.55 + ridge * t;
  }

  // Central Tower Plaza plateau around (0, 2)
  const distPlaza = Math.hypot(x - 0, z - 2);
  if (distPlaza < 11.5) {
    const blend = THREE.MathUtils.smoothstep(distPlaza, 7.8, 11.5);
    h = THREE.MathUtils.lerp(2.2, h, blend);
  }

  // Harbor Market flat terrace around (10, 18)
  const distMarket = Math.hypot(x - 10, z - 18);
  if (distMarket < 7.5) {
    const blend = THREE.MathUtils.smoothstep(distMarket, 4.5, 7.5);
    h = THREE.MathUtils.lerp(1.35, h, blend);
  }

  // Snow Mountain peak around (-15, -13)
  const distMountain = Math.hypot(x + 15, z + 13);
  if (distMountain < 17) {
    const m = Math.cos((distMountain / 17) * (Math.PI / 2));
    h += Math.pow(m, 1.45) * 15.5;
  }

  // Volcano peak around (16, -12)
  const distVolcano = Math.hypot(x - 16, z + 12);
  if (distVolcano < 14.5) {
    const v = Math.cos((distVolcano / 14.5) * (Math.PI / 2));
    let volcanoH = Math.pow(v, 1.28) * 11.8;
    if (distVolcano < 2.7) {
      volcanoH -= (2.7 - distVolcano) * 1.15;
    }
    h += volcanoH;
  }

  return h;
}

export function buildWorld(scene) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  // 1. Realistic Multi-Wave Ocean
  const oceanGeo = new THREE.PlaneGeometry(320, 320, 72, 72);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.16,
    metalness: 0.25,
    flatShading: true
  });
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.receiveShadow = true;
  worldGroup.add(oceanMesh);

  const oceanBase = Float32Array.from(oceanGeo.attributes.position.array);

  // 2. High-Resolution Sculpted Terrain with Biome Vertex Coloring
  const terrainGeo = new THREE.PlaneGeometry(96, 96, 136, 136);
  terrainGeo.rotateX(-Math.PI / 2);

  const pos = terrainGeo.attributes.position;
  const colors = [];
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vz = pos.getZ(i);
    const vy = getTerrainHeight(vx, vz);
    pos.setY(i, vy);

    const distVolcano = Math.hypot(vx - 16, vz + 12);
    const distMountain = Math.hypot(vx + 15, vz + 13);

    if (vy < 0.15) {
      c.setHex(0xeab308); // Wet shoreline sand
    } else if (vy < 0.72) {
      c.setHex(0xfef08a); // Warm golden beach
    } else if (distVolcano < 11.8 && vy > 3.2) {
      c.setHex(distVolcano < 2.8 ? 0xdc2626 : 0x1e293b); // Obsidian basalt & crater rim
    } else if (distMountain < 13.5 && vy > 9.6) {
      c.setHex(0xf8fafc); // Alpine snow
    } else if (distMountain < 15.2 && vy > 4.4) {
      c.setHex(0x64748b); // Granite cliff rock
    } else {
      c.setHex(vy > 2.2 ? 0x16a34a : 0x22c55e); // Lush island foliage
    }
    colors.push(c.r, c.g, c.b);
  }

  terrainGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.84,
    flatShading: true
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  terrainMesh.castShadow = true;
  worldGroup.add(terrainMesh);

  // 3. Tower Plaza & Wooden Harbor Pier
  const plaza = new THREE.Mesh(
    new THREE.CylinderGeometry(8.2, 8.8, 0.45, 32),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55 })
  );
  plaza.position.set(0, 2.05, 2);
  plaza.receiveShadow = true;
  worldGroup.add(plaza);

  const pier = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.3, 11),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 })
  );
  pier.position.set(0, 0.45, 37);
  pier.castShadow = true;
  pier.receiveShadow = true;
  worldGroup.add(pier);

  // 4. Harbor Market Stall (Interactive Shop)
  const marketGroup = new THREE.Group();
  marketGroup.position.set(10, getTerrainHeight(10, 18), 18);
  worldGroup.add(marketGroup);

  const stallBase = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 1.1, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 })
  );
  stallBase.position.y = 0.55;
  stallBase.castShadow = true;
  marketGroup.add(stallBase);

  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(4.0, 0.25, 2.8),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.4 })
  );
  canopy.position.y = 2.55;
  canopy.castShadow = true;
  marketGroup.add(canopy);

  [[-1.7, -1.0], [1.7, -1.0], [-1.7, 1.0], [1.7, 1.0]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 2.5, 8),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc })
    );
    post.position.set(px, 1.25, pz);
    marketGroup.add(post);
  });

  // 5. Volcano Lava & Smoke Plume
  const lavaMat = new THREE.MeshStandardMaterial({
    color: 0xff5500,
    emissive: 0xff3b00,
    emissiveIntensity: 1.9,
    roughness: 0.3
  });
  const lavaMesh = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 1.6, 0.6, 18), lavaMat);
  lavaMesh.position.set(16, getTerrainHeight(16, -12) + 0.35, -12);
  worldGroup.add(lavaMesh);

  const smokeGroup = new THREE.Group();
  smokeGroup.position.set(16, lavaMesh.position.y + 0.6, -12);
  worldGroup.add(smokeGroup);

  const smokePuffs = [];
  for (let i = 0; i < 12; i++) {
    const puff = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.68, 0),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.5, flatShading: true })
    );
    puff.userData = {
      offset: i * 0.5,
      speed: 0.75 + (i % 3) * 0.25,
      dx: (Math.random() - 0.5) * 1.5,
      dz: (Math.random() - 0.5) * 1.5
    };
    smokeGroup.add(puff);
    smokePuffs.push(puff);
  }

  // 6. Mountain Waterfall & Lagoon Pool
  const waterfallDrops = [];
  const dropGeo = new THREE.BoxGeometry(1.15, 0.85, 0.55);
  const dropMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x0284c7,
    emissiveIntensity: 0.4,
    transparent: true,
    opacity: 0.85
  });
  for (let i = 0; i < 16; i++) {
    const drop = new THREE.Mesh(dropGeo, dropMat);
    drop.userData = { phase: i / 16 };
    worldGroup.add(drop);
    waterfallDrops.push(drop);
  }

  const poolMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(3.6, 3.8, 0.25, 24),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.12, transparent: true, opacity: 0.88 })
  );
  poolMesh.position.set(-13.5, getTerrainHeight(-13.5, -2.5) + 0.15, -2.5);
  worldGroup.add(poolMesh);

  // 7. Tropical Palm Trees & Alpine Pines
  const treeCoords = [
    [-8, 12], [7, 13], [-13, 9], [14, 9], [20, 4], [-22, 3],
    [6, -17], [-5, -19], [23, -4], [-24, -8], [13, 25], [-12, 24],
    [-19, 14], [19, 15], [-6, 28], [6, 29]
  ];
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
  const palmMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, flatShading: true });
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x14532d, flatShading: true });

  treeCoords.forEach(([tx, tz], idx) => {
    const ty = getTerrainHeight(tx, tz);
    if (ty < 0.35) return;

    const tree = new THREE.Group();
    tree.position.set(tx, ty, tz);

    if (ty < 1.35) {
      // Curved Coastal Palm Tree
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 3.2, 7), trunkMat);
      trunk.position.y = 1.6;
      trunk.rotation.z = (idx % 2 === 0 ? 1 : -1) * 0.12;
      trunk.castShadow = true;
      tree.add(trunk);

      for (let f = 0; f < 5; f++) {
        const frond = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.9, 5), palmMat);
        frond.position.set(0, 3.1, 0);
        frond.rotation.y = (f / 5) * Math.PI * 2;
        frond.rotation.x = 1.05;
        frond.translateY(0.85);
        tree.add(frond);
      }
    } else {
      // Layered Alpine Pine
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 2.2, 6), trunkMat);
      trunk.position.y = 1.1;
      trunk.castShadow = true;
      tree.add(trunk);

      for (let c = 0; c < 3; c++) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(1.4 - c * 0.28, 1.5, 7), pineMat);
        cone.position.y = 2.2 + c * 0.85;
        cone.castShadow = true;
        tree.add(cone);
      }
    }
    worldGroup.add(tree);
  });

  // 8. Dynamic Weather Particle System (Rain / Snow / Ash)
  const rainCount = 450;
  const rainGeo = new THREE.BufferGeometry();
  const rainPositions = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPositions[i * 3] = (Math.random() - 0.5) * 90;
    rainPositions[i * 3 + 1] = Math.random() * 35;
    rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 90;
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.PointsMaterial({
    color: 0xbae6fd,
    size: 0.28,
    transparent: true,
    opacity: 0.75
  });
  const rainPoints = new THREE.Points(rainGeo, rainMat);
  rainPoints.visible = false;
  worldGroup.add(rainPoints);

  function setWeatherMode(mode) {
    rainPoints.visible = mode === 'rain';
    if (mode === 'clear') {
      oceanMat.color.setHex(0x0284c7);
    } else if (mode === 'sunset') {
      oceanMat.color.setHex(0x0369a1);
    } else if (mode === 'rain') {
      oceanMat.color.setHex(0x1e3a5f);
    } else if (mode === 'night') {
      oceanMat.color.setHex(0x0f172a);
    }
  }

  function update(dt, elapsed) {
    // Ocean wave motion
    const oPos = oceanGeo.attributes.position;
    for (let i = 0; i < oPos.count; i++) {
      const bx = oceanBase[i * 3];
      const bz = oceanBase[i * 3 + 2];
      const wave =
        Math.sin(bx * 0.14 + elapsed * 1.7) * 0.16 +
        Math.cos(bz * 0.14 + elapsed * 1.4) * 0.16;
      oPos.setY(i, wave);
    }
    oPos.needsUpdate = true;

    lavaMat.emissiveIntensity = 1.6 + Math.sin(elapsed * 3.5) * 0.5;

    smokePuffs.forEach((puff) => {
      const t = (elapsed * puff.userData.speed + puff.userData.offset) % 4;
      puff.position.set(puff.userData.dx * t * 0.5, t * 1.6, puff.userData.dz * t * 0.5);
      const s = 0.6 + t * 0.45;
      puff.scale.set(s, s, s);
      puff.material.opacity = Math.max(0, 0.52 - t * 0.12);
    });

    waterfallDrops.forEach((drop) => {
      const p = (elapsed * 0.68 + drop.userData.phase) % 1;
      drop.position.set(
        THREE.MathUtils.lerp(-14.5, -13.5, p),
        THREE.MathUtils.lerp(11.2, 2.35, p * p),
        THREE.MathUtils.lerp(-8.2, -2.6, p)
      );
      drop.scale.set(1, 0.8 + p * 0.7, 1);
    });

    if (rainPoints.visible) {
      const rPos = rainGeo.attributes.position;
      for (let i = 0; i < rainCount; i++) {
        let y = rPos.getY(i) - 26 * dt;
        if (y < 0) y = 35;
        rPos.setY(i, y);
      }
      rPos.needsUpdate = true;
    }
  }

  return { update, setWeatherMode };
}
