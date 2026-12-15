import * as THREE from 'three';

export function getTerrainHeight(x, z) {
  // Base island radius ~ 38
  const distFromCenter = Math.hypot(x, z);
  let h = 0;

  if (distFromCenter < 42) {
    const t = 1 - distFromCenter / 42;
    h = Math.pow(t, 0.65) * 2.4 - 0.5;
  } else {
    h = -1.2;
  }

  // Central Tower Plaza plateau around (0, 2)
  const distPlaza = Math.hypot(x - 0, z - 2);
  if (distPlaza < 11) {
    const blend = THREE.MathUtils.smoothstep(distPlaza, 7.5, 11);
    h = THREE.MathUtils.lerp(2.1, h, blend);
  }

  // Snow Mountain peak around (-15, -13)
  const distMountain = Math.hypot(x + 15, z + 13);
  if (distMountain < 16) {
    const m = Math.cos((distMountain / 16) * (Math.PI / 2));
    h += Math.pow(m, 1.5) * 14.5;
  }

  // Volcano peak around (16, -12)
  const distVolcano = Math.hypot(x - 16, z + 12);
  if (distVolcano < 14) {
    const v = Math.cos((distVolcano / 14) * (Math.PI / 2));
    let volcanoH = Math.pow(v, 1.3) * 11.2;
    // Crater dip at summit
    if (distVolcano < 2.6) {
      volcanoH -= (2.6 - distVolcano) * 1.1;
    }
    h += volcanoH;
  }

  return h;
}

export function buildIsland(scene) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  // 1. Animated Ocean
  const oceanGeo = new THREE.PlaneGeometry(260, 260, 64, 64);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanMat = new THREE.MeshStandardMaterial({
    color: 0x087fa8,
    roughness: 0.18,
    metalness: 0.16,
    envMapIntensity: 1.1
  });
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.receiveShadow = true;
  worldGroup.add(oceanMesh);

  const oceanBasePositions = Float32Array.from(oceanGeo.attributes.position.array);

  // 2. Sculpted Island Terrain Mesh
  const terrainGeo = new THREE.PlaneGeometry(92, 92, 110, 110);
  terrainGeo.rotateX(-Math.PI / 2);

  const pos = terrainGeo.attributes.position;
  const colors = [];
  const color = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vz = pos.getZ(i);
    const vy = getTerrainHeight(vx, vz);
    pos.setY(i, vy);

    const distVolcano = Math.hypot(vx - 16, vz + 12);
    const distMountain = Math.hypot(vx + 15, vz + 13);

    if (vy < 0.45) {
      // Sandy beach
      color.setHex(0xfde68a);
    } else if (distVolcano < 11.5 && vy > 3.2) {
      // Dark volcanic basalt rock
      color.setHex(distVolcano < 2.7 ? 0xef4444 : 0x334155);
    } else if (distMountain < 13 && vy > 9.5) {
      // Snow cap
      color.setHex(0xf8fafc);
    } else if (distMountain < 14.5 && vy > 4.2) {
      // Alpine rock
      color.setHex(0x64748b);
    } else {
      // Lush tropical grass
      color.setHex(0x22c55e);
    }
    colors.push(color.r, color.g, color.b);
  }

  terrainGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.85,
    flatShading: false
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  terrainMesh.castShadow = true;
  worldGroup.add(terrainMesh);

  // 3. Tower Plaza Deck
  const plazaGeo = new THREE.CylinderGeometry(7.8, 8.4, 0.5, 24);
  const plazaMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });
  const plazaMesh = new THREE.Mesh(plazaGeo, plazaMat);
  plazaMesh.position.set(0, 2.0, 2);
  plazaMesh.receiveShadow = true;
  worldGroup.add(plazaMesh);

  // 4. Volcano Lava Core & Smoke Particles
  const lavaGeo = new THREE.CylinderGeometry(2.1, 1.5, 0.6, 16);
  const lavaMat = new THREE.MeshStandardMaterial({
    color: 0xff5500,
    emissive: 0xff3b00,
    emissiveIntensity: 1.8,
    roughness: 0.3
  });
  const lavaMesh = new THREE.Mesh(lavaGeo, lavaMat);
  lavaMesh.position.set(16, getTerrainHeight(16, -12) + 0.35, -12);
  worldGroup.add(lavaMesh);

  const smokeGroup = new THREE.Group();
  const smokeGeo = new THREE.DodecahedronGeometry(0.65, 0);
  const smokeMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    transparent: true,
    opacity: 0.55,
    flatShading: true
  });

  const smokePuffs = [];
  for (let i = 0; i < 10; i++) {
    const puff = new THREE.Mesh(smokeGeo, smokeMat);
    puff.userData = {
      offset: i * 0.6,
      speed: 0.8 + (i % 3) * 0.25,
      driftX: (Math.random() - 0.5) * 1.4,
      driftZ: (Math.random() - 0.5) * 1.4
    };
    smokeGroup.add(puff);
    smokePuffs.push(puff);
  }
  smokeGroup.position.set(16, lavaMesh.position.y + 0.6, -12);
  worldGroup.add(smokeGroup);

  // 5. Mountain Waterfall & Lagoon Pool
  const waterfallGroup = new THREE.Group();
  const waterDropGeo = new THREE.BoxGeometry(1.1, 0.8, 0.5);
  const waterDropMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.85
  });

  const waterfallDrops = [];
  for (let i = 0; i < 14; i++) {
    const drop = new THREE.Mesh(waterDropGeo, waterDropMat);
    drop.userData = { phase: i / 14 };
    waterfallGroup.add(drop);
    waterfallDrops.push(drop);
  }
  worldGroup.add(waterfallGroup);

  // Lagoon Pool at base of waterfall
  const poolGeo = new THREE.CylinderGeometry(3.4, 3.6, 0.25, 20);
  const poolMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.15,
    transparent: true,
    opacity: 0.88
  });
  const poolMesh = new THREE.Mesh(poolGeo, poolMat);
  poolMesh.position.set(-13.5, getTerrainHeight(-13.5, -2.5) + 0.15, -2.5);
  worldGroup.add(poolMesh);

  // 6. Stylized Palm & Pine Trees
  const treePositions = [
    [-7, 11], [8, 12], [-12, 8], [13, 8], [19, 4], [-21, 3],
    [6, -16], [-5, -18], [22, -4], [-23, -8], [11, 16], [-11, 15]
  ];

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x795238, roughness: 0.94 });
  const leafMats = [
    new THREE.MeshStandardMaterial({ color: 0x176b43, roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: 0x25834e, roughness: 0.9 }),
    new THREE.MeshStandardMaterial({ color: 0x3b9659, roughness: 0.92 })
  ];

  treePositions.forEach(([tx, tz], idx) => {
    const ty = getTerrainHeight(tx, tz);
    if (ty < 0.5) return;
    const tree = new THREE.Group();
    const palm = idx % 3 !== 0;
    const trunkHeight = palm ? 3.1 : 2.5;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(palm ? 0.13 : 0.2, palm ? 0.24 : 0.3, trunkHeight, 9),
      trunkMat
    );
    trunk.position.y = trunkHeight / 2;
    trunk.rotation.z = palm ? (idx % 2 ? 0.08 : -0.08) : 0;
    trunk.castShadow = true;
    tree.add(trunk);

    if (palm) {
      const crown = new THREE.Group();
      crown.position.y = trunkHeight;
      for (let f = 0; f < 8; f++) {
        const angle = (f / 8) * Math.PI * 2;
        const frond = new THREE.Mesh(
          new THREE.ConeGeometry(0.24, 2.5, 5),
          leafMats[f % leafMats.length]
        );
        frond.position.set(Math.cos(angle) * 0.95, -0.42, Math.sin(angle) * 0.95);
        frond.rotation.z = -Math.cos(angle) * 0.78;
        frond.rotation.x = Math.sin(angle) * 0.78;
        frond.castShadow = true;
        crown.add(frond);
      }
      const coconuts = new THREE.Mesh(new THREE.SphereGeometry(0.28, 9, 8), trunkMat);
      coconuts.position.y = -0.08;
      crown.add(coconuts);
      tree.add(crown);
    } else {
      for (let c = 0; c < 3; c++) {
        const crown = new THREE.Mesh(
          new THREE.IcosahedronGeometry(1.05 - c * 0.12, 1),
          leafMats[(idx + c) % leafMats.length]
        );
        crown.position.set((c - 1) * 0.42, 2.2 + (c % 2) * 0.35, 0);
        crown.scale.set(1.15, 0.95, 1.05);
        crown.castShadow = true;
        tree.add(crown);
      }
    }
    tree.position.set(tx, ty, tz);
    tree.rotation.y = idx * 0.71;
    worldGroup.add(tree);
  });

  // Scattered shoreline and hillside boulders add scale and break up the terrain silhouette.
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x68766e, roughness: 0.96, flatShading: true });
  for (let i = 0; i < 34; i++) {
    const angle = i * 2.399963;
    const radius = 28 + (i % 6) * 1.65;
    const rx = Math.cos(angle) * radius;
    const rz = Math.sin(angle) * radius;
    const ground = getTerrainHeight(rx, rz);
    if (ground < 0.2 || (Math.abs(rx) < 10 && rz > -8 && rz < 12)) continue;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 + (i % 4) * 0.16, 0), rockMat);
    rock.position.set(rx, ground + 0.12, rz);
    rock.rotation.set(i * 0.3, i * 0.7, i * 0.2);
    rock.scale.set(1.35, 0.7 + (i % 3) * 0.18, 1);
    rock.castShadow = true;
    rock.receiveShadow = true;
    worldGroup.add(rock);
  }

  // Per-frame environment animation updater
  function updateEnvironment(elapsed) {
    // Ocean wave ripple
    const oPos = oceanGeo.attributes.position;
    for (let i = 0; i < oPos.count; i++) {
      const bx = oceanBasePositions[i * 3];
      const bz = oceanBasePositions[i * 3 + 2];
      const wave =
        Math.sin(bx * 0.15 + elapsed * 1.6) * 0.14 +
        Math.cos(bz * 0.15 + elapsed * 1.3) * 0.14;
      oPos.setY(i, wave);
    }
    oPos.needsUpdate = true;

    // Lava glow pulse
    lavaMat.emissiveIntensity = 1.5 + Math.sin(elapsed * 3.5) * 0.45;

    // Volcano smoke rising
    smokePuffs.forEach((puff) => {
      const t = (elapsed * puff.userData.speed + puff.userData.offset) % 4;
      puff.position.set(
        puff.userData.driftX * t * 0.5,
        t * 1.6,
        puff.userData.driftZ * t * 0.5
      );
      const scale = 0.6 + t * 0.45;
      puff.scale.set(scale, scale, scale);
      puff.material.opacity = Math.max(0, 0.55 - t * 0.13);
    });

    // Waterfall cascade from mountain (-14.5, 10.5, -8.5) down to pool (-13.5, 2.2, -2.5)
    waterfallDrops.forEach((drop) => {
      const p = (elapsed * 0.65 + drop.userData.phase) % 1;
      const wx = THREE.MathUtils.lerp(-14.5, -13.5, p);
      const wy = THREE.MathUtils.lerp(10.8, 2.3, p * p);
      const wz = THREE.MathUtils.lerp(-8.2, -2.6, p);
      drop.position.set(wx, wy, wz);
      drop.scale.set(1, 0.8 + p * 0.7, 1);
    });
  }

  return {
    updateEnvironment
  };
}
