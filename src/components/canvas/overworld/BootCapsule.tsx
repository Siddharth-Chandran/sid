'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { usePlaytestStore } from '@/lib/store';
import { soundEngine } from '@/lib/audio/soundEngine';
import {
  BOOT_PAD_POSITION,
  type OverworldRuntimeState,
} from '@/components/canvas/overworld/worldConfig';

interface BootCapsuleProps {
  runtime: OverworldRuntimeState;
  paused: boolean;
}

const CALIBRATION_CORNERS: ReadonlyArray<[number, number]> = [
  [-2.0, -2.0],
  [2.0, -2.0],
  [-2.0, 2.0],
  [2.0, 2.0],
];

/**
 * Boot Calibration Assembly & Player Capsule Avatar.
 * - During `bootPhase === 'boot'`: drops cleanly onto the 1.0 m matte clay-concrete
 *   grid with critically damped spring physics while corner blockout markers assemble.
 * - During Title & Overworld: rides smoothly along the spline with subtle tilt and
 *   ground contact shadow blob. Zero allocations inside `useFrame`.
 */
export function BootCapsule({ runtime, paused }: BootCapsuleProps) {
  const capsuleGroupRef = useRef<THREE.Group>(null);
  const beaconRingRef = useRef<THREE.Mesh>(null);
  const padGroupRef = useRef<THREE.Group>(null);
  const cornerRefs = useRef<Array<THREE.Mesh | null>>([null, null, null, null]);

  // Spring state for Boot drop & assembly (zero heap allocations in useFrame)
  const dropYRef = useRef(8.5);
  const dropVelRef = useRef(0);
  const assembleProgressRef = useRef(0);
  const landedSoundPlayedRef = useRef(false);

  const resources = useMemo(() => {
    const capsuleBodyGeo = new THREE.CapsuleGeometry(0.42, 0.96, 8, 16);
    const visorGeo = new THREE.BoxGeometry(0.56, 0.14, 0.24);
    const shadowGeo = new THREE.CircleGeometry(0.68, 24);
    const beaconRingGeo = new THREE.RingGeometry(0.95, 1.06, 32);
    const padSlabGeo = new THREE.BoxGeometry(4.4, 0.16, 4.4);
    const cornerPylonGeo = new THREE.BoxGeometry(0.32, 0.9, 0.32);
    const reticleCrossGeo = new THREE.BoxGeometry(3.2, 0.03, 0.05);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: '#E9E7E1',
      roughness: 0.82,
      metalness: 0.04,
    });
    const visorMat = new THREE.MeshBasicMaterial({
      color: '#C6F432',
    });
    const shadowMat = new THREE.MeshBasicMaterial({
      color: '#07080A',
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    });
    const padMat = new THREE.MeshStandardMaterial({
      color: '#23262F',
      roughness: 0.92,
      metalness: 0.0,
    });
    const cornerMat = new THREE.MeshStandardMaterial({
      color: '#3A3F4B',
      roughness: 0.88,
      metalness: 0.0,
    });
    const limeMat = new THREE.MeshBasicMaterial({
      color: '#C6F432',
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    });

    return {
      capsuleBodyGeo,
      visorGeo,
      shadowGeo,
      beaconRingGeo,
      padSlabGeo,
      cornerPylonGeo,
      reticleCrossGeo,
      bodyMat,
      visorMat,
      shadowMat,
      padMat,
      cornerMat,
      limeMat,
    };
  }, []);

  useEffect(() => {
    return () => {
      resources.capsuleBodyGeo.dispose();
      resources.visorGeo.dispose();
      resources.shadowGeo.dispose();
      resources.beaconRingGeo.dispose();
      resources.padSlabGeo.dispose();
      resources.cornerPylonGeo.dispose();
      resources.reticleCrossGeo.dispose();
      resources.bodyMat.dispose();
      resources.visorMat.dispose();
      resources.shadowMat.dispose();
      resources.padMat.dispose();
      resources.cornerMat.dispose();
      resources.limeMat.dispose();
    };
  }, [resources]);

  useFrame((state, rawDelta) => {
    if (paused) return;
    const dt = Math.min(rawDelta, 0.05);
    const { bootPhase, motionMode } = usePlaytestStore.getState();
    const isReduced = motionMode === 'reduced' || motionMode === 'calm';
    const elapsed = state.clock.elapsedTime;

    // 1. Assemble boot calibration corner blockout primitives
    const targetAssemble = 1.0;
    if (isReduced) {
      assembleProgressRef.current = 1.0;
    } else {
      assembleProgressRef.current = THREE.MathUtils.damp(
        assembleProgressRef.current,
        targetAssemble,
        4.2,
        dt
      );
    }

    const a = assembleProgressRef.current;
    for (let i = 0; i < 4; i += 1) {
      const cornerMesh = cornerRefs.current[i];
      const spec = CALIBRATION_CORNERS[i];
      if (!cornerMesh || !spec) continue;
      const offsetSpread = (1 - a) * 2.4;
      const liftY = (1 - a) * 2.2;
      cornerMesh.position.set(
        spec[0] + Math.sign(spec[0]) * offsetSpread,
        0.45 + liftY,
        spec[1] + Math.sign(spec[1]) * offsetSpread
      );
      cornerMesh.scale.setScalar(0.4 + 0.6 * a);
    }

    // 2. Player capsule drop physics onto the 1.0 m measurement grid
    const restHeight = 0.92;
    if (isReduced) {
      dropYRef.current = restHeight;
      dropVelRef.current = 0;
      runtime.bootLanded = true;
    } else if (!runtime.bootLanded) {
      // Critically damped spring drop (--spring-soft stiffness 180, damping 26)
      const displacement = dropYRef.current - restHeight;
      const accel = -180 * displacement - 26 * dropVelRef.current;
      dropVelRef.current += accel * dt;
      dropYRef.current += dropVelRef.current * dt;

      if (!landedSoundPlayedRef.current && dropYRef.current <= restHeight + 0.35) {
        landedSoundPlayedRef.current = true;
        runtime.screenShakeImpulse = Math.max(runtime.screenShakeImpulse, 0.35);
        soundEngine.playBootLanding();
      }
      if (Math.abs(displacement) < 0.015 && Math.abs(dropVelRef.current) < 0.04) {
        dropYRef.current = restHeight;
        dropVelRef.current = 0;
        runtime.bootLanded = true;
      }
    } else {
      dropYRef.current = restHeight;
    }

    // 3. Position capsule smoothly on spline + subtle pitch tilt during travel
    const capsule = capsuleGroupRef.current;
    if (capsule) {
      const idleBob =
        !isReduced && runtime.bootLanded
          ? Math.sin(elapsed * 2.4) * 0.045
          : 0;
      capsule.position.set(
        runtime.capsulePosition.x,
        dropYRef.current + idleBob,
        runtime.capsulePosition.z
      );

      // Smooth yaw toward spline tangent
      const yawDiff =
        Math.atan2(
          Math.sin(runtime.capsuleYaw - capsule.rotation.y),
          Math.cos(runtime.capsuleYaw - capsule.rotation.y)
        );
      capsule.rotation.y += yawDiff * Math.min(1, dt * 10);

      // Subtle forward velocity lean (disabled in reduced/calm mode)
      const targetPitch = isReduced
        ? 0
        : THREE.MathUtils.clamp(runtime.splineVelocity * 2.2, -0.18, 0.18);
      capsule.rotation.x = THREE.MathUtils.damp(capsule.rotation.x, targetPitch, 9, dt);
    }

    // 4. Subtle reticle rotation on ground pad during boot
    const ring = beaconRingRef.current;
    if (ring) {
      ring.position.set(runtime.capsulePosition.x, 0.04, runtime.capsulePosition.z);
      if (!isReduced && bootPhase === 'boot') {
        ring.rotation.z = elapsed * 0.45;
      }
    }
  });

  return (
    <group name="boot-and-player-capsule">
      {/* Boot Calibration Platform at (0, 0, 10) */}
      <group ref={padGroupRef} position={BOOT_PAD_POSITION} name="boot-calibration-pad">
        <mesh
          geometry={resources.padSlabGeo}
          material={resources.padMat}
          position={[0, 0.08, 0]}
          receiveShadow
        />
        {/* 1.0 m crosshairs baked onto calibration pad */}
        <mesh
          geometry={resources.reticleCrossGeo}
          material={resources.limeMat}
          position={[0, 0.17, 0]}
        />
        <mesh
          geometry={resources.reticleCrossGeo}
          material={resources.limeMat}
          position={[0, 0.17, 0]}
          rotation={[0, Math.PI * 0.5, 0]}
        />

        {/* 4 assembling corner blockout pylons */}
        {CALIBRATION_CORNERS.map((corner, i) => (
          <mesh
            key={`${corner[0]}_${corner[1]}`}
            ref={(el) => {
              cornerRefs.current[i] = el;
            }}
            geometry={resources.cornerPylonGeo}
            material={resources.cornerMat}
            position={[corner[0], 0.45, corner[1]]}
            castShadow
            receiveShadow
          />
        ))}
      </group>

      {/* Ground Reticle Ring following player capsule */}
      <mesh
        ref={beaconRingRef}
        geometry={resources.beaconRingGeo}
        material={resources.limeMat}
        position={[BOOT_PAD_POSITION[0], 0.04, BOOT_PAD_POSITION[2]]}
        rotation={[-Math.PI * 0.5, 0, 0]}
      />

      {/* Player Capsule Avatar */}
      <group
        ref={capsuleGroupRef}
        position={[BOOT_PAD_POSITION[0], 8.5, BOOT_PAD_POSITION[2]]}
        name="player-capsule"
      >
        <mesh
          geometry={resources.capsuleBodyGeo}
          material={resources.bodyMat}
          castShadow
          receiveShadow
        />
        {/* Debug Lime directional visor facing spline heading */}
        <mesh
          geometry={resources.visorGeo}
          material={resources.visorMat}
          position={[0, 0.34, 0.34]}
        />
        {/* Ground contact shadow blob (works even on Low tier without shadow maps) */}
        <mesh
          geometry={resources.shadowGeo}
          material={resources.shadowMat}
          position={[0, -0.88, 0]}
          rotation={[-Math.PI * 0.5, 0, 0]}
        />
      </group>
    </group>
  );
}
