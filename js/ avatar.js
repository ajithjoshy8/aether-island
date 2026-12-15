import * as THREE from 'three';
import { getTerrainHeight } from './island.js';

export function createAvatarController(scene, camera, controls) {
  const avatarGroup = new THREE.Group();
  avatarGroup.position.set(0, getTerrainHeight(0, 12), 12);
  scene.add(avatarGroup);

  // Materials
  const suitMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.3 });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.9,
    roughness: 0.1
  });
  const packMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });

  // Torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.45, 6, 12), suitMat);
  torso.position.y = 0.95;
  torso.castShadow = true;
  avatarGroup.add(torso);

  // Backpack
  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.52, 0.24), packMat);
  backpack.position.set(0, 1.0, -0.28);
  backpack.castShadow = true;
  avatarGroup.add(backpack);

  // Head & Visor
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), suitMat);
  head.position.y = 1.55;
  head.castShadow = true;
  avatarGroup.add(head);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.22), visorMat);
  visor.position.set(0, 1.56, 0.19);
  avatarGroup.add(visor);

  // Limbs (pivoted at shoulders & hips)
  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.38, 4, 8), accentMat);
  leftArm.position.set(-0.44, 0.95, 0);
  avatarGroup.add(leftArm);

  const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.38, 4, 8), accentMat);
  rightArm.position.set(0.44, 0.95, 0);
  avatarGroup.add(rightArm);

  const leftLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.42, 4, 8), packMat);
  leftLeg.position.set(-0.17, 0.34, 0);
  avatarGroup.add(leftLeg);

  const rightLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.42, 4, 8), packMat);
  rightLeg.position.set(0.17, 0.34, 0);
  avatarGroup.add(rightLeg);

  // Ground Contact Shadow Ring
  const shadowRing = new THREE.Mesh(
    new THREE.CircleGeometry(0.45, 20),
    new THREE.MeshBasicMaterial({ color: 0x020617, transparent: true, opacity: 0.35 })
  );
  shadowRing.rotation.x = -Math.PI / 2;
  shadowRing.position.y = 0.03;
  avatarGroup.add(shadowRing);

  // Movement & Physics State
  const moveInput = { x: 0, y: 0 };
  const keys = {};
  let verticalVelocity = 0;
  let isGrounded = true;
  let walkCycle = 0;
  let walkModeActive = true;

  // Multi-touch Joystick Setup
  const joystickZone = document.getElementById('joystick-zone');
  const joystickBase = document.getElementById('joystick-base');
  const joystickStick = document.getElementById('joystick-stick');
  const jumpBtn = document.getElementById('jump-btn');

  let activeTouchId = null;
  const maxRadius = 38;

  function updateJoystickFromTouch(clientX, clientY) {
    const rect = joystickBase.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    let dx = clientX - centerX;
    let dy = clientY - centerY;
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
    const touch = e.changedTouches[0];
    activeTouchId = touch.identifier;
    updateJoystickFromTouch(touch.clientX, touch.clientY);
  }, { passive: false });

  joystickZone.addEventListener('touchmove', (e) => {
    e.preventDefault();
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      if (touch.identifier === activeTouchId) {
        updateJoystickFromTouch(touch.clientX, touch.clientY);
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

  // Desktop Mouse Drag Support for Joystick
  let mouseDragging = false;
  joystickZone.addEventListener('mousedown', (e) => {
    mouseDragging = true;
    updateJoystickFromTouch(e.clientX, e.clientY);
  });
  window.addEventListener('mousemove', (e) => {
    if (mouseDragging) updateJoystickFromTouch(e.clientX, e.clientY);
  });
  window.addEventListener('mouseup', () => {
    if (mouseDragging) {
      mouseDragging = false;
      resetJoystick();
    }
  });

  function triggerJump() {
    if (isGrounded && walkModeActive) {
      verticalVelocity = 7.2;
      isGrounded = false;
    }
  }

  jumpBtn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    triggerJump();
  }, { passive: false });
  jumpBtn.addEventListener('click', triggerJump);

  // Keyboard Controls (WASD / Arrows / Space)
  window.addEventListener('keydown', (e) => {
    if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
    keys[e.code] = true;
    if (e.code === 'Space') triggerJump();
  });

  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  function setWalkMode(enabled) {
    walkModeActive = enabled;
    avatarGroup.visible = enabled;
    const controlsEl = document.getElementById('walk-controls');
    if (enabled) {
      controlsEl.classList.remove('hidden');
      controls.minDistance = 4;
      controls.maxDistance = 24;
      controls.target.set(
        avatarGroup.position.x,
        avatarGroup.position.y + 1.3,
        avatarGroup.position.z
      );
    } else {
      controlsEl.classList.add('hidden');
      resetJoystick();
      controls.minDistance = 8;
      controls.maxDistance = 75;
    }
  }

  function update(dt, elapsed) {
    if (!walkModeActive) return;

    // Combine touch joystick + keyboard input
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

    const moveSpeed = 7.5;
    const isMoving = mag > 0.08;

    if (isMoving) {
      // Move relative to current camera horizontal facing direction
      const forward = new THREE.Vector3();
      camera.getWorldDirection(forward);
      forward.y = 0;
      forward.normalize();

      const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

      const moveDir = new THREE.Vector3()
        .addScaledVector(right, inputX)
        .addScaledVector(forward, -inputZ)
        .normalize();

      const nextX = avatarGroup.position.x + moveDir.x * moveSpeed * dt;
      const nextZ = avatarGroup.position.z + moveDir.z * moveSpeed * dt;

      // Boundary checks: keep on island & prevent clipping into Tower or Volcano Lava
      const distIsland = Math.hypot(nextX, nextZ);
      const distTowerX = Math.abs(nextX - 0);
      const distTowerZ = Math.abs(nextZ - 2);
      const insideTower = distTowerX < 3.4 && distTowerZ < 3.4;
      const insideLava = Math.hypot(nextX - 16, nextZ + 12) < 2.2;

      if (distIsland < 38.5 && !insideTower && !insideLava) {
        avatarGroup.position.x = nextX;
        avatarGroup.position.z = nextZ;

        // Smoothly follow avatar with OrbitControls target
        controls.target.x += moveDir.x * moveSpeed * dt;
        controls.target.z += moveDir.z * moveSpeed * dt;
        camera.position.x += moveDir.x * moveSpeed * dt;
        camera.position.z += moveDir.z * moveSpeed * dt;
      }

      // Smoothly rotate avatar toward movement direction
      const targetAngle = Math.atan2(moveDir.x, moveDir.z);
      let diff = targetAngle - avatarGroup.rotation.y;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      avatarGroup.rotation.y += diff * Math.min(1, dt * 12);

      // Limb swing animation
      walkCycle += dt * 11;
      const swing = Math.sin(walkCycle) * 0.65;
      leftLeg.rotation.x = swing;
      rightLeg.rotation.x = -swing;
      leftArm.rotation.x = -swing * 0.8;
      rightArm.rotation.x = swing * 0.8;
    } else {
      // Idle breathing & reset limbs
      leftLeg.rotation.x *= 0.85;
      rightLeg.rotation.x *= 0.85;
      leftArm.rotation.x *= 0.85;
      rightArm.rotation.x *= 0.85;
      torso.position.y = 0.95 + Math.sin(elapsed * 2.5) * 0.02;
      head.position.y = 1.55 + Math.sin(elapsed * 2.5) * 0.02;
    }

    // Gravity & Ground Height Following
    const groundY = Math.max(0.05, getTerrainHeight(avatarGroup.position.x, avatarGroup.position.z));
    verticalVelocity -= 18.5 * dt;
    avatarGroup.position.y += verticalVelocity * dt;

    if (avatarGroup.position.y <= groundY) {
      avatarGroup.position.y = groundY;
      verticalVelocity = 0;
      isGrounded = true;
    }

    // Keep camera target vertically aligned with avatar
    const desiredTargetY = avatarGroup.position.y + 1.3;
    const deltaY = desiredTargetY - controls.target.y;
    controls.target.y += deltaY * Math.min(1, dt * 10);
    camera.position.y += deltaY * Math.min(1, dt * 10);
  }

  return {
    update,
    setWalkMode,
    isWalkMode: () => walkModeActive
  };
}
