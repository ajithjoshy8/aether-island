import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { getTerrainHeight } from './world.js';

/**
 * Character & Vehicle Controller
 * - Builds an articulated stylized 3D explorer rig with smooth Lathe/Capsule sculpting,
 *   outfits, emotes, and an optional external GLB loader hook (`assets/character.glb`).
 * - Supports driving the Hover-Buggy & Lagoon Speedboat!
 */
export function createCharacterController(scene, camera, controls) {
  const playerRoot = new THREE.Group();
  playerRoot.position.set(0, getTerrainHeight(0, 12), 12);
  scene.add(playerRoot);

  // Dynamic Outfit Materials
  const jacketMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.62 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf3c19d, roughness: 0.48 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.72 });
  const gearMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.85,
    roughness: 0.2
  });

  // Articulated Procedural Explorer Rig
  const rigGroup = new THREE.Group();
  playerRoot.add(rigGroup);

  const bodyPivot = new THREE.Group();
  rigGroup.add(bodyPivot);

  // Sculpted Torso using LatheGeometry for natural waist/chest taper
  const torsoPoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.19, 0.02),
    new THREE.Vector2(0.17, 0.24),
    new THREE.Vector2(0.24, 0.56),
    new THREE.Vector2(0.15, 0.66),
    new THREE.Vector2(0.0, 0.66)
  ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoPoints, 16), jacketMat);
  torso.position.y = 0.64;
  torso.scale.set(1.05, 1.0, 0.78);
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Utility Belt & Glowing Core Buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.21, 0.09, 16), gearMat);
  belt.position.y = 0.66;
  belt.scale.set(1.05, 1, 0.8);
  bodyPivot.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.05), accentMat);
  buckle.position.set(0, 0.66, 0.17);
  bodyPivot.add(buckle);

  // Expedition Backpack with Glowing Reactor & Coiled Rope
  const packGroup = new THREE.Group();
  packGroup.position.set(0, 1.02, -0.22);
  bodyPivot.add(packGroup);

  const packMain = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.44, 0.2), gearMat);
  packMain.castShadow = true;
  packGroup.add(packMain);

  const packGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.22, 14), accentMat);
  packGlow.rotation.z = Math.PI / 2;
  packGlow.position.set(0, 0.1, -0.04);
  packGroup.add(packGlow);

  const rope = new THREE.Mesh(
    new THREE.TorusGeometry(0.1, 0.028, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xd6c39c, roughness: 0.85 })
  );
  rope.rotation.y = Math.PI / 2;
  rope.position.set(0.19, -0.04, 0.02);
  packGroup.add(rope);

  // Head, Hair, Braid & Goggles
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.48, 0);
  bodyPivot.add(headPivot);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.21, 20, 20), skinMat);
  headMesh.scale.set(0.95, 1.05, 0.98);
  headMesh.castShadow = true;
  headPivot.add(headMesh);

  // Expressive Eyes
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  [-0.07, 0.07].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), eyeMat);
    eye.position.set(ex, 0.01, 0.195);
    headPivot.add(eye);
  });

  // Hair Cap + Side Braid
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.225, 18, 18, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat
  );
  hairCap.rotation.x = -0.25;
  headPivot.add(hairCap);

  const braid = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.22, 6, 10), hairMat);
  braid.position.set(-0.17, -0.14, 0.06);
  braid.rotation.z = 0.26;
  headPivot.add(braid);

  // Forehead Goggles & Headset
  const goggleFrame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.11), gearMat);
  goggleFrame.position.set(0, 0.12, 0.165);
  goggleFrame.rotation.x = -0.22;
  headPivot.add(goggleFrame);

  const goggleLens = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.068, 0.12), accentMat);
  goggleLens.position.set(0, 0.12, 0.17);
  goggleLens.rotation.x = -0.22;
  headPivot.add(goggleLens);

  // Articulated Arms (Shoulder + Elbow)
  function buildArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.28, 1.24, 0);
    bodyPivot.add(shoulder);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.22, 6, 10), jacketMat);
    upper.position.y = -0.13;
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.26;
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.18, 6, 10), skinMat);
    forearm.position.y = -0.11;
    elbow.add(forearm);

    const glove = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.1), accentMat);
    glove.position.y = -0.22;
    elbow.add(glove);

    return { shoulder, elbow };
  }

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Articulated Legs (Hip + Knee + Glowing-Sole Boot)
  function buildLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.11, 0.64, 0);
    bodyPivot.add(hip);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.24, 6, 10), pantsMat);
    thigh.position.y = -0.14;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.28;
    hip.add(knee);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.22, 6, 10), pantsMat);
    shin.position.y = -0.12;
    knee.add(shin);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.14, 0.23), gearMat);
    boot.position.set(0, -0.28, 0.04);
    boot.castShadow = true;
    knee.add(boot);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.24), accentMat);
    sole.position.set(0, -0.35, 0.04);
    knee.add(sole);

    return { hip, knee };
  }

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Ground Contact Shadow
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.45, 24),
    new THREE.MeshBasicMaterial({ color: 0x020617, transparent: true, opacity: 0.35 })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.03;
  playerRoot.add(shadowDisc);

  // Optional External GLB Support (if user uploads `assets/character.glb`)
  let glbMixer = null;
  let glbActions = {};
  const loader = new GLTFLoader();
  loader.load(
    'assets/character.glb',
    (gltf) => {
      const model = gltf.scene;
      model.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });
      // Normalize height to ~1.75 units
      const box = new THREE.Box3().setFromObject(model);
      const height = box.max.y - box.min.y || 1;
      const scale = 1.75 / height;
      model.scale.setScalar(scale);
      rigGroup.visible = false;
      playerRoot.add(model);

      if (gltf.animations && gltf.animations.length > 0) {
        glbMixer = new THREE.AnimationMixer(model);
        gltf.animations.forEach((clip) => {
          glbActions[clip.name.toLowerCase()] = glbMixer.clipAction(clip);
        });
        const first = Object.values(glbActions)[0];
        if (first) first.play();
      }
    },
    undefined,
    () => {
      // No external GLB uploaded yet — keep stylized articulated rig active
    }
  );

  // ==========================================
  // VEHICLES: ISLAND HOVER-BUGGY & SPEEDBOAT
  // ==========================================
  const vehicles = [];

  function createHoverBuggy(x, z) {
    const vGroup = new THREE.Group();
    vGroup.position.set(x, getTerrainHeight(x, z), z);
    scene.add(vGroup);

    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.55, 2.7),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.3 })
    );
    chassis.position.y = 0.55;
    chassis.castShadow = true;
    vGroup.add(chassis);

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(1.76, 0.14, 2.76),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.6 })
    );
    trim.position.y = 0.45;
    vGroup.add(trim);

    const windshield = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 0.45, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 })
    );
    windshield.position.set(0, 0.98, 0.55);
    windshield.rotation.x = -0.35;
    vGroup.add(windshield);

    // 4 Hover Thruster Pods
    [[-0.95, 0.9], [0.95, 0.9], [-0.95, -0.9], [0.95, -0.9]].forEach(([wx, wz]) => {
      const pod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.36, 0.28, 14),
        new THREE.MeshStandardMaterial({ color: 0x1e293b })
      );
      pod.position.set(wx, 0.32, wz);
      vGroup.add(pod);
    });

    const data = {
      id: 'buggy',
      name: 'Aether Hover-Buggy',
      icon: '🏎️',
      group: vGroup,
      speed: 14.5,
      amphibious: false
    };
    vehicles.push(data);
    return data;
  }

  function createSpeedboat(x, z) {
    const bGroup = new THREE.Group();
    bGroup.position.set(x, 0.15, z);
    scene.add(bGroup);

    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.5, 3.4),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3 })
    );
    hull.position.y = 0.25;
    hull.castShadow = true;
    bGroup.add(hull);

    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.2, 2.8),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc })
    );
    deck.position.y = 0.52;
    bGroup.add(deck);

    const data = {
      id: 'boat',
      name: 'Lagoon Speedboat',
      icon: '🚤',
      group: bGroup,
      speed: 16.0,
      amphibious: true
    };
    vehicles.push(data);
    return data;
  }

  createHoverBuggy(-5.5, 11.5);
  createSpeedboat(3.2, 41.5);

  // ==========================================
  // MOVEMENT, VEHICLE & EMOTE CONTROLS
  // ==========================================
  const moveInput = { x: 0, y: 0 };
  const keys = {};
  let verticalVelocity = 0;
  let isGrounded = true;
  let walkCycle = 0;
  let walkModeActive = true;
  let activeVehicle = null;
  let activeEmote = null;
  let emoteTimer = 0;

  const joystickZone = document.getElementById('joystick-zone');
  const joystickBase = document.getElementById('joystick-base');
  const joystickStick = document.getElementById('joystick-stick');
  const jumpBtn = document.getElementById('jump-btn');

  let activeTouchId = null;
  const maxRadius = 38;

  function updateJoystick(clientX, clientY) {
    const rect = joystickBase.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    joystickStick.style.transform = `translate(${dx}px, ${dy}px)`;
    moveInput.x = dx / maxRadius;
    moveInput.y = dy / maxRadius;
  }

  function resetJoystick() {
    activeTouchId = null;
    joystickStick.style.transform = 'translate(0px, 0px)';
    moveInput.x = 0;
    moveInput.y = 0;
  }

  joystickZone.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (activeTouchId !== null) return;
    const t = e.changedTouches[0];
    activeTouchId = t.identifier;
    updateJoystick(t.clientX, t.clientY);
  }, { passive: false });

  joystickZone.addEventListener('touchmove', (e) => {
    e.preventDefault();
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === activeTouchId) {
        updateJoystick(e.changedTouches[i].clientX, e.changedTouches[i].clientY);
        break;
      }
    }
  }, { passive: false });

  joystickZone.addEventListener('touchend', (e) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === activeTouchId) {
        resetJoystick();
        break;
      }
    }
  });
  joystickZone.addEventListener('touchcancel', resetJoystick);

  let mouseDrag = false;
  joystickZone.addEventListener('mousedown', (e) => {
    mouseDrag = true;
    updateJoystick(e.clientX, e.clientY);
  });
  window.addEventListener('mousemove', (e) => {
    if (mouseDrag) updateJoystick(e.clientX, e.clientY);
  });
  window.addEventListener('mouseup', () => {
    if (mouseDrag) {
      mouseDrag = false;
      resetJoystick();
    }
  });

  function triggerJump() {
    if (!walkModeActive) return;
    if (activeVehicle) {
      exitVehicle();
      return;
    }
    if (isGrounded) {
      verticalVelocity = 7.5;
      isGrounded = false;
    }
  }

  jumpBtn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    triggerJump();
  }, { passive: false });
  jumpBtn.addEventListener('click', triggerJump);

  window.addEventListener('keydown', (e) => {
    if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
    keys[e.code] = true;
    if (e.code === 'Space') triggerJump();
  });
  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  function enterVehicle(v) {
    activeVehicle = v;
    activeEmote = null;
    bodyPivot.position.y = 0.38;
    jumpBtn.textContent = 'EXIT';
    document.getElementById('joystick-hint').textContent = 'DRIVE';
  }

  function exitVehicle() {
    if (!activeVehicle) return;
    const vPos = activeVehicle.group.position;
    playerRoot.position.set(vPos.x + 1.8, Math.max(0.1, getTerrainHeight(vPos.x + 1.8, vPos.z)), vPos.z);
    bodyPivot.position.y = 0;
    activeVehicle = null;
    jumpBtn.textContent = 'JUMP';
    document.getElementById('joystick-hint').textContent = 'MOVE';
  }

  function setOutfit(type) {
    if (type === 'explorer') {
      jacketMat.color.setHex(0xf8fafc);
      pantsMat.color.setHex(0x1e3a5f);
    } else if (type === 'captain') {
      jacketMat.color.setHex(0x0f172a);
      pantsMat.color.setHex(0xf8fafc);
    } else if (type === 'volcanist') {
      jacketMat.color.setHex(0x334155);
      pantsMat.color.setHex(0x1e293b);
    } else if (type === 'cyber') {
      jacketMat.color.setHex(0x1e1b4b);
      pantsMat.color.setHex(0x312e81);
    }
  }

  function setAccentColor(hex) {
    const c = new THREE.Color(hex);
    accentMat.color.copy(c);
    accentMat.emissive.copy(c);
  }

  function triggerEmote(name) {
    if (!walkModeActive || activeVehicle) return;
    activeEmote = name;
    emoteTimer = 2.2;
  }

  function teleportTo(x, z) {
    if (activeVehicle) exitVehicle();
    const y = Math.max(0.1, getTerrainHeight(x, z));
    const dx = x - playerRoot.position.x;
    const dz = z - playerRoot.position.z;
    playerRoot.position.set(x, y, z);
    controls.target.x += dx;
    controls.target.z += dz;
    camera.position.x += dx;
    camera.position.z += dz;
  }

  function setWalkMode(enabled) {
    walkModeActive = enabled;
    playerRoot.visible = enabled;
    const el = document.getElementById('walk-controls');
    if (enabled) {
      el.classList.remove('hidden');
      controls.minDistance = 3.5;
      controls.maxDistance = 26;
      controls.target.set(playerRoot.position.x, playerRoot.position.y + 1.3, playerRoot.position.z);
    } else {
      el.classList.add('hidden');
      resetJoystick();
      controls.minDistance = 8;
      controls.maxDistance = 85;
    }
  }

  function update(dt, elapsed) {
    if (glbMixer) glbMixer.update(dt);
    if (!walkModeActive) return;

    let inputX = moveInput.x;
    let inputZ = moveInput.y;
    if (keys['KeyA'] || keys['ArrowLeft']) inputX -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) inputX += 1;
    if (keys['KeyW'] || keys['ArrowUp']) inputZ -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) inputZ += 1;

    const mag = Math.hypot(inputX, inputZ);
    if (mag > 1) {
      inputX /= mag;
      inputZ /= mag;
    }

    const speed = activeVehicle ? activeVehicle.speed : 7.6;
    const isMoving = mag > 0.08;

    if (isMoving) {
      activeEmote = null;
      const forward = new THREE.Vector3();
      camera.getWorldDirection(forward);
      forward.y = 0;
      forward.normalize();

      const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
      const moveDir = new THREE.Vector3()
        .addScaledVector(right, inputX)
        .addScaledVector(forward, -inputZ)
        .normalize();

      const targetObj = activeVehicle ? activeVehicle.group : playerRoot;
      const nextX = targetObj.position.x + moveDir.x * speed * dt;
      const nextZ = targetObj.position.z + moveDir.z * speed * dt;

      const distIsland = Math.hypot(nextX, nextZ);
      const insideTower = Math.abs(nextX) < 3.4 && Math.abs(nextZ - 2) < 3.4;
      const insideLava = Math.hypot(nextX - 16, nextZ + 12) < 2.2;
      const terrainY = getTerrainHeight(nextX, nextZ);

      let canMove = false;
      if (activeVehicle && activeVehicle.amphibious) {
        // Speedboat stays on ocean water
        canMove = terrainY < 0.25 && distIsland < 130;
      } else {
        canMove = distIsland < 40 && !insideTower && !insideLava;
      }

      if (canMove) {
        targetObj.position.x = nextX;
        targetObj.position.z = nextZ;

        controls.target.x += moveDir.x * speed * dt;
        controls.target.z += moveDir.z * speed * dt;
        camera.position.x += moveDir.x * speed * dt;
        camera.position.z += moveDir.z * speed * dt;
      }

      const targetAngle = Math.atan2(moveDir.x, moveDir.z);
      let diff = targetAngle - targetObj.rotation.y;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      targetObj.rotation.y += diff * Math.min(1, dt * 12);

      if (!activeVehicle) {
        walkCycle += dt * 11.5;
        const swing = Math.sin(walkCycle) * 0.65;
        leftLeg.hip.rotation.x = swing;
        rightLeg.hip.rotation.x = -swing;
        leftLeg.knee.rotation.x = Math.max(0, -swing) * 0.65;
        rightLeg.knee.rotation.x = Math.max(0, swing) * 0.65;

        leftArm.shoulder.rotation.x = -swing * 0.75;
        rightArm.shoulder.rotation.x = swing * 0.75;
        leftArm.elbow.rotation.x = -0.25;
        rightArm.elbow.rotation.x = -0.25;
        bodyPivot.position.y = Math.abs(Math.sin(walkCycle)) * 0.04;
      }
    } else if (activeEmote && emoteTimer > 0) {
      emoteTimer -= dt;
      if (activeEmote === 'wave') {
        rightArm.shoulder.rotation.z = -2.5 + Math.sin(elapsed * 14) * 0.35;
        rightArm.elbow.rotation.z = -0.4;
      } else if (activeEmote === 'dance') {
        bodyPivot.position.y = Math.abs(Math.sin(elapsed * 10)) * 0.14;
        bodyPivot.rotation.y = Math.sin(elapsed * 5) * 0.45;
        leftArm.shoulder.rotation.z = 1.6 + Math.sin(elapsed * 10) * 0.5;
        rightArm.shoulder.rotation.z = -1.6 - Math.sin(elapsed * 10) * 0.5;
      } else if (activeEmote === 'cheer') {
        leftArm.shoulder.rotation.z = 2.6;
        rightArm.shoulder.rotation.z = -2.6;
        bodyPivot.position.y = Math.abs(Math.sin(elapsed * 12)) * 0.12;
      }
      if (emoteTimer <= 0) {
        activeEmote = null;
        bodyPivot.rotation.y = 0;
      }
    } else if (!activeVehicle) {
      leftLeg.hip.rotation.x *= 0.85;
      rightLeg.hip.rotation.x *= 0.85;
      leftLeg.knee.rotation.x *= 0.85;
      rightLeg.knee.rotation.x *= 0.85;
      leftArm.shoulder.rotation.x *= 0.85;
      leftArm.shoulder.rotation.z *= 0.85;
      rightArm.shoulder.rotation.x *= 0.85;
      rightArm.shoulder.rotation.z *= 0.85;
      rightArm.elbow.rotation.z *= 0.85;
      bodyPivot.rotation.y *= 0.85;
      bodyPivot.position.y = Math.sin(elapsed * 2.4) * 0.02;
    }

    // Vehicle vs On-Foot Vertical Grounding
    if (activeVehicle) {
      const vx = activeVehicle.group.position.x;
      const vz = activeVehicle.group.position.z;
      const vy = activeVehicle.amphibious
        ? 0.12 + Math.sin(elapsed * 3) * 0.06
        : Math.max(0.1, getTerrainHeight(vx, vz)) + 0.08 + Math.sin(elapsed * 5) * 0.04;
      activeVehicle.group.position.y = vy;

      playerRoot.position.copy(activeVehicle.group.position);
      playerRoot.rotation.copy(activeVehicle.group.rotation);
    } else {
      const groundY = Math.max(0.05, getTerrainHeight(playerRoot.position.x, playerRoot.position.z));
      verticalVelocity -= 18.5 * dt;
      playerRoot.position.y += verticalVelocity * dt;
      if (playerRoot.position.y <= groundY) {
        playerRoot.position.y = groundY;
        verticalVelocity = 0;
        isGrounded = true;
      }
    }

    const desiredTargetY = playerRoot.position.y + 1.3;
    const dy = desiredTargetY - controls.target.y;
    controls.target.y += dy * Math.min(1, dt * 10);
    camera.position.y += dy * Math.min(1, dt * 10);
  }

  return {
    playerRoot,
    vehicles,
    update,
    setWalkMode,
    isWalkMode: () => walkModeActive,
    setOutfit,
    setAccentColor,
    triggerEmote,
    teleportTo,
    enterVehicle,
    exitVehicle,
    getActiveVehicle: () => activeVehicle
  };
}
