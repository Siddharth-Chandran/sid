'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { usePlaytestStore } from '@/lib/store';
import { soundEngine } from '@/lib/audio/soundEngine';
import type { SpatialPaintMaskBuffer } from '@/components/canvas/shaders/paintRevealShader';
import {
  findZoneForPathname,
  OVERWORLD_ZONES,
  type OverworldRuntimeState,
} from '@/components/canvas/overworld/worldConfig';

interface OverworldControllerProps {
  pathname: string;
  spline: THREE.CatmullRomCurve3;
  runtime: OverworldRuntimeState;
  paintBuffer: SpatialPaintMaskBuffer;
  paused: boolean;
}

const BASE_FOV = 48;
const MAX_FOV_KICK = 4; // DESIGN.md §5.3: subtle +4° max FOV kick on fast travel
const SPRING_STIFFNESS = 180; // --spring-soft
const SPRING_DAMPING = 26;

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

/**
 * Overworld Spline Controller & Critically Damped Camera Rig.
 * - Controls: scroll/wheel, pointer drag, WASD/Arrows, Gamepad left stick.
 * - Never breaks native keyboard scrolling or DOM reading routes (ADR-006).
 * - Syncs world coordinates (x, y, z) into Zustand cleanly throttled (~12 Hz).
 * - Drives persistent SpatialPaintMaskBuffer stamps & triggers `recordPaintedWorld(slug)`.
 * - ZERO heap allocations inside `useFrame`.
 */
export function OverworldController({
  pathname,
  spline,
  runtime,
  paintBuffer,
  paused,
}: OverworldControllerProps) {
  const { camera, gl } = useThree();

  // Key press state flags (no allocations)
  const keysRef = useRef({
    forward: false,
    backward: false,
    left: false,
    right: false,
  });

  // Pointer drag + lateral look state
  const pointerStateRef = useRef({
    dragging: false,
    lastX: 0,
    lastY: 0,
    ndcX: 0,
    ndcY: 0,
    hasPointer: false,
    lateralOffset: 0,
    targetLateralOffset: 0,
  });

  // Camera critically damped spring position & velocity (zero allocations)
  const camSpringRef = useRef({
    initialized: false,
    pos: new THREE.Vector3(0, 6.2, 20.5),
    vel: new THREE.Vector3(0, 0, 0),
    lookAt: new THREE.Vector3(0, 1.1, 10),
    lookVel: new THREE.Vector3(0, 0, 0),
    currentFov: BASE_FOV,
    lastCoordSyncMs: 0,
    lastSyncedX: 999,
    lastSyncedY: 999,
    lastSyncedZ: 999,
    lastStampX: 999,
    lastStampZ: 999,
    lastPtrStampX: 999,
    lastPtrStampZ: 999,
    lastAmbientSlug: '' as string | null,
    lastReadingDampen: false,
  });

  // Pre-allocated scratch math objects for `useFrame`
  const scratch = useMemo(
    () => ({
      splinePoint: new THREE.Vector3(),
      splineTangent: new THREE.Vector3(),
      rightVec: new THREE.Vector3(),
      upVec: new THREE.Vector3(0, 1, 0),
      targetCamPos: new THREE.Vector3(),
      targetLookAt: new THREE.Vector3(),
      disp: new THREE.Vector3(),
      accel: new THREE.Vector3(),
      raycaster: new THREE.Raycaster(),
      groundPlane: new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
      ndc: new THREE.Vector2(),
      hitPoint: new THREE.Vector3(),
      shakeVec: new THREE.Vector3(),
    }),
    []
  );

  const routeZone = useMemo(() => findZoneForPathname(pathname), [pathname]);

  // Sync camera target automatically when entering a specific /work/[slug] route
  useEffect(() => {
    if (routeZone) {
      runtime.targetT = routeZone.splineT;
      paintBuffer.stampWorld(
        routeZone.position[0],
        routeZone.position[2],
        routeZone.paintRadius + 1.5,
        1.0
      );
      usePlaytestStore.getState().recordPaintedWorld(routeZone.slug);
    }
  }, [routeZone, runtime, paintBuffer]);

  // Attach non-hijacking Overworld input listeners (wheel, pointer drag, WASD/Arrows)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const domElement = gl.domElement;

    const isOverworldRoute = () => pathname === '/';
    const isModalOpen = () => Boolean(document.querySelector('dialog[open]'));

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOverworldRoute() || isModalOpen() || isEditableTarget(e.target)) return;
      const key = e.key.toLowerCase();
      if (key === 'w' || e.key === 'ArrowUp') keysRef.current.forward = true;
      if (key === 's' || e.key === 'ArrowDown') keysRef.current.backward = true;
      if (key === 'a' || e.key === 'ArrowLeft') keysRef.current.left = true;
      if (key === 'd' || e.key === 'ArrowRight') keysRef.current.right = true;
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === 'w' || e.key === 'ArrowUp') keysRef.current.forward = false;
      if (key === 's' || e.key === 'ArrowDown') keysRef.current.backward = false;
      if (key === 'a' || e.key === 'ArrowLeft') keysRef.current.left = false;
      if (key === 'd' || e.key === 'ArrowRight') keysRef.current.right = false;
    };

    const handleBlur = () => {
      keysRef.current.forward = false;
      keysRef.current.backward = false;
      keysRef.current.left = false;
      keysRef.current.right = false;
      pointerStateRef.current.dragging = false;
    };

    // Passive wheel listener: smoothly advances spline on `/` without ever scroll-jacking
    const handleWheel = (e: WheelEvent) => {
      if (!isOverworldRoute() || isModalOpen()) return;
      const delta = e.deltaY * 0.00018;
      runtime.targetT = THREE.MathUtils.clamp(runtime.targetT + delta, 0, 1);
    };

    // Keep native DOM page scroll cleanly synchronized on `/`
    const handleScroll = () => {
      if (!isOverworldRoute()) return;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      if (maxScroll > 120) {
        const ratio = THREE.MathUtils.clamp(window.scrollY / maxScroll, 0, 1);
        runtime.targetT = ratio;
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (!isOverworldRoute() || isModalOpen()) return;
      // Only start canvas drag when interacting directly with the canvas element
      if (e.target === domElement) {
        pointerStateRef.current.dragging = true;
        pointerStateRef.current.lastX = e.clientX;
        pointerStateRef.current.lastY = e.clientY;
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      pointerStateRef.current.ndcX = (e.clientX / w) * 2 - 1;
      pointerStateRef.current.ndcY = -(e.clientY / h) * 2 + 1;
      pointerStateRef.current.hasPointer = true;

      if (pointerStateRef.current.dragging && isOverworldRoute()) {
        const dx = e.clientX - pointerStateRef.current.lastX;
        const dy = e.clientY - pointerStateRef.current.lastY;
        pointerStateRef.current.lastX = e.clientX;
        pointerStateRef.current.lastY = e.clientY;

        runtime.targetT = THREE.MathUtils.clamp(
          runtime.targetT - dy * 0.00075,
          0,
          1
        );
        pointerStateRef.current.targetLateralOffset = THREE.MathUtils.clamp(
          pointerStateRef.current.targetLateralOffset + dx * 0.008,
          -2.4,
          2.4
        );
      }
    };

    const handlePointerUp = () => {
      pointerStateRef.current.dragging = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('wheel', handleWheel, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [gl.domElement, pathname, runtime]);

  useFrame((state, rawDelta) => {
    if (paused) return;
    const dt = Math.min(rawDelta, 0.05);
    const store = usePlaytestStore.getState();
    const isReduced = store.motionMode === 'reduced' || store.motionMode === 'calm';
    const isOverworld = pathname === '/';

    // 1. Poll WASD/Arrows & Gamepad left stick along spline on `/`
    if (isOverworld && !store.pauseOpen && !store.fastTravelOpen) {
      let forwardInput = 0;
      let strafeInput = 0;
      const keys = keysRef.current;
      if (keys.forward) forwardInput += 1;
      if (keys.backward) forwardInput -= 1;
      if (keys.right) strafeInput += 1;
      if (keys.left) strafeInput -= 1;

      // Gamepad left stick polling (zero allocation)
      if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
        const pads = navigator.getGamepads();
        for (let i = 0; i < pads.length; i += 1) {
          const pad = pads[i];
          if (!pad) continue;
          const ax = pad.axes[0] ?? 0;
          const ay = pad.axes[1] ?? 0;
          if (Math.abs(ay) > 0.18) {
            forwardInput -= ay; // pushing stick up (-1) advances forward
          }
          if (Math.abs(ax) > 0.18) {
            strafeInput += ax;
          }
        }
      }

      if (Math.abs(forwardInput) > 0.01) {
        runtime.targetT = THREE.MathUtils.clamp(
          runtime.targetT + forwardInput * dt * 0.11,
          0,
          1
        );
      }
      if (Math.abs(strafeInput) > 0.01) {
        pointerStateRef.current.targetLateralOffset = THREE.MathUtils.clamp(
          pointerStateRef.current.targetLateralOffset + strafeInput * dt * 3.2,
          -2.4,
          2.4
        );
      } else if (!pointerStateRef.current.dragging) {
        // Gently spring lateral glance back toward center
        pointerStateRef.current.targetLateralOffset = THREE.MathUtils.damp(
          pointerStateRef.current.targetLateralOffset,
          0,
          2.2,
          dt
        );
      }
    }

    // 2. Advance spline progress smoothly (critically damped feel)
    const prevT = runtime.currentT;
    if (isReduced) {
      runtime.currentT = THREE.MathUtils.lerp(runtime.currentT, runtime.targetT, Math.min(1, dt * 10));
    } else {
      runtime.currentT = THREE.MathUtils.damp(runtime.currentT, runtime.targetT, 5.2, dt);
    }
    runtime.splineVelocity = (runtime.currentT - prevT) / Math.max(dt, 0.001);

    // 3. Evaluate player capsule position & tangent along Catmull-Rom curve
    spline.getPointAt(runtime.currentT, scratch.splinePoint);
    spline.getTangentAt(runtime.currentT, scratch.splineTangent).normalize();
    runtime.capsulePosition.copy(scratch.splinePoint);
    runtime.capsuleTangent.copy(scratch.splineTangent);
    runtime.capsuleYaw = Math.atan2(scratch.splineTangent.x, scratch.splineTangent.z);

    // 4. Raycast pointer onto y=0 measurement ground plane for cursor spatial paint reveal
    if (isOverworld && pointerStateRef.current.hasPointer) {
      scratch.ndc.set(pointerStateRef.current.ndcX, pointerStateRef.current.ndcY);
      scratch.raycaster.setFromCamera(scratch.ndc, camera);
      const hit = scratch.raycaster.ray.intersectPlane(
        scratch.groundPlane,
        scratch.hitPoint
      );
      if (hit) {
        runtime.pointerWorld.copy(scratch.hitPoint);
        runtime.pointerActive = true;
      } else {
        runtime.pointerActive = false;
      }
    } else {
      runtime.pointerActive = false;
    }

    // 5. Stamp persistent SpatialPaintMaskBuffer when capsule or pointer moves
    const camState = camSpringRef.current;
    const capMoveSq =
      (runtime.capsulePosition.x - camState.lastStampX) ** 2 +
      (runtime.capsulePosition.z - camState.lastStampZ) ** 2;
    if (capMoveSq > 0.14) {
      paintBuffer.stampWorld(
        runtime.capsulePosition.x,
        runtime.capsulePosition.z,
        5.5,
        0.94
      );
      camState.lastStampX = runtime.capsulePosition.x;
      camState.lastStampZ = runtime.capsulePosition.z;
    }

    if (runtime.pointerActive) {
      const ptrMoveSq =
        (runtime.pointerWorld.x - camState.lastPtrStampX) ** 2 +
        (runtime.pointerWorld.z - camState.lastPtrStampZ) ** 2;
      if (ptrMoveSq > 0.25) {
        paintBuffer.stampWorld(
          runtime.pointerWorld.x,
          runtime.pointerWorld.z,
          4.2,
          0.85
        );
        camState.lastPtrStampX = runtime.pointerWorld.x;
        camState.lastPtrStampZ = runtime.pointerWorld.z;
      }
    }

    // 6. Proximity detection against the 8 Project Diorama zones
    let nearestIdx = -1;
    let nearestDistSq = Infinity;
    for (let i = 0; i < OVERWORLD_ZONES.length; i += 1) {
      const zone = OVERWORLD_ZONES[i]!;
      const dxC = runtime.capsulePosition.x - zone.position[0];
      const dzC = runtime.capsulePosition.z - zone.position[2];
      const dSqCapsule = dxC * dxC + dzC * dzC;

      if (dSqCapsule < nearestDistSq) {
        nearestDistSq = dSqCapsule;
        nearestIdx = i;
      }

      const paintRadSq = zone.paintRadius * zone.paintRadius;
      let touched = dSqCapsule < paintRadSq * 1.45;

      if (!touched && runtime.pointerActive) {
        const dxP = runtime.pointerWorld.x - zone.position[0];
        const dzP = runtime.pointerWorld.z - zone.position[2];
        if (dxP * dxP + dzP * dzP < paintRadSq * 0.72) {
          touched = true;
        }
      }

      if (touched) {
        paintBuffer.stampWorld(zone.position[0], zone.position[2], zone.paintRadius, 1.0);
        if (!store.telemetry.paintedWorlds.includes(zone.slug)) {
          store.recordPaintedWorld(zone.slug);
        }
      }
    }

    runtime.nearestZoneIndex = nearestDistSq < 210 ? nearestIdx : -1;

    // Crossfade subtle per-world ambient hum bed
    const ambientSlug = routeZone
      ? routeZone.slug
      : runtime.nearestZoneIndex >= 0
        ? (OVERWORLD_ZONES[runtime.nearestZoneIndex]?.slug ?? null)
        : null;
    const readingDampen = !isOverworld;
    if (
      ambientSlug !== camState.lastAmbientSlug ||
      readingDampen !== camState.lastReadingDampen
    ) {
      camState.lastAmbientSlug = ambientSlug;
      camState.lastReadingDampen = readingDampen;
      soundEngine.setAmbientWorld(ambientSlug, readingDampen);
    }

    // 7. Compute desired camera position & lookAt framing
    pointerStateRef.current.lateralOffset = THREE.MathUtils.damp(
      pointerStateRef.current.lateralOffset,
      pointerStateRef.current.targetLateralOffset,
      6,
      dt
    );

    if (routeZone) {
      // Dedicated elevated diorama backdrop framing for /work/[slug]
      scratch.targetCamPos.set(
        routeZone.position[0] - routeZone.side * 5.2,
        6.4,
        routeZone.position[2] + 9.2
      );
      scratch.targetLookAt.set(
        routeZone.position[0],
        1.4,
        routeZone.position[2]
      );
    } else if (isOverworld && store.bootPhase === 'boot') {
      // Boot Calibration hero framing over the 1.0 m grid pad
      scratch.targetCamPos.set(4.8, 5.8, 19.6);
      scratch.targetLookAt.set(0, 1.1, 8.6);
    } else if (isOverworld && store.bootPhase === 'title') {
      // PRESS START framing looking down the spline into the gray-box horizon
      scratch.targetCamPos.set(-3.2, 6.6, 20.8);
      scratch.targetLookAt.set(0, 1.2, -4.0);
    } else {
      // Overworld & secondary routes: third-person designer spline chase framing
      scratch.rightVec
        .crossVectors(scratch.splineTangent, scratch.upVec)
        .normalize();

      const lat = pointerStateRef.current.lateralOffset;
      scratch.targetCamPos
        .copy(runtime.capsulePosition)
        .addScaledVector(scratch.splineTangent, -10.8)
        .addScaledVector(scratch.rightVec, lat);
      scratch.targetCamPos.y = 6.2;

      scratch.targetLookAt
        .copy(runtime.capsulePosition)
        .addScaledVector(scratch.splineTangent, 7.5)
        .addScaledVector(scratch.rightVec, lat * 0.35);
      scratch.targetLookAt.y = 1.15;
    }

    // 8. Critically damped spring camera follow (--spring-soft stiffness 180, damping 26)
    if (!camState.initialized || isReduced) {
      camState.initialized = true;
      camState.pos.lerp(scratch.targetCamPos, isReduced ? Math.min(1, dt * 8) : 1);
      camState.lookAt.lerp(scratch.targetLookAt, isReduced ? Math.min(1, dt * 8) : 1);
      camState.vel.set(0, 0, 0);
      camState.lookVel.set(0, 0, 0);
    } else {
      // Position spring
      scratch.disp.subVectors(camState.pos, scratch.targetCamPos);
      scratch.accel
        .copy(scratch.disp)
        .multiplyScalar(-SPRING_STIFFNESS)
        .addScaledVector(camState.vel, -SPRING_DAMPING);
      camState.vel.addScaledVector(scratch.accel, dt);
      camState.pos.addScaledVector(camState.vel, dt);

      // LookAt spring
      scratch.disp.subVectors(camState.lookAt, scratch.targetLookAt);
      scratch.accel
        .copy(scratch.disp)
        .multiplyScalar(-SPRING_STIFFNESS)
        .addScaledVector(camState.lookVel, -SPRING_DAMPING);
      camState.lookVel.addScaledVector(scratch.accel, dt);
      camState.lookAt.addScaledVector(camState.lookVel, dt);
    }

    // Optional subtle screen-shake honoring `screenShake` & `motionMode`
    scratch.shakeVec.set(0, 0, 0);
    if (runtime.screenShakeImpulse > 0.001) {
      runtime.screenShakeImpulse = THREE.MathUtils.damp(
        runtime.screenShakeImpulse,
        0,
        9.5,
        dt
      );
      if (store.screenShake && store.motionMode === 'normal') {
        const t = state.clock.elapsedTime;
        const amp = runtime.screenShakeImpulse * 0.18;
        scratch.shakeVec.set(
          Math.sin(t * 42) * amp,
          Math.cos(t * 51) * amp * 0.8,
          0
        );
      }
    }

    camera.position.copy(camState.pos).add(scratch.shakeVec);
    camera.lookAt(camState.lookAt);

    // Subtle +4° max FOV kick on fast travel (disabled in reduced/calm mode)
    if (camera instanceof THREE.PerspectiveCamera) {
      const speedMag = Math.min(1, Math.abs(runtime.splineVelocity) * 4.5);
      const targetFov = isReduced ? BASE_FOV : BASE_FOV + speedMag * MAX_FOV_KICK;
      if (Math.abs(targetFov - camState.currentFov) > 0.01) {
        camState.currentFov = THREE.MathUtils.damp(camState.currentFov, targetFov, 7, dt);
        camera.fov = camState.currentFov;
        camera.updateProjectionMatrix();
      }
    }

    // 9. Throttled world coordinates sync to HUD (~12 Hz, zero re-render storms)
    const nowMs = performance.now();
    if (nowMs - camState.lastCoordSyncMs >= 85) {
      const wx = runtime.pointerActive ? runtime.pointerWorld.x : runtime.capsulePosition.x;
      const wy = runtime.capsulePosition.y;
      const wz = runtime.pointerActive ? runtime.pointerWorld.z : runtime.capsulePosition.z;
      const changed =
        Math.abs(wx - camState.lastSyncedX) > 0.08 ||
        Math.abs(wy - camState.lastSyncedY) > 0.08 ||
        Math.abs(wz - camState.lastSyncedZ) > 0.08;
      if (changed) {
        camState.lastCoordSyncMs = nowMs;
        camState.lastSyncedX = wx;
        camState.lastSyncedY = wy;
        camState.lastSyncedZ = wz;
        store.setWorldCoords({ x: wx, y: wy, z: wz });
      }
    }
  });

  return null;
}
