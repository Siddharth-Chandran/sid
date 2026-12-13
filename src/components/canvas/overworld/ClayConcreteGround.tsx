'use client';

import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { usePlaytestStore } from '@/lib/store';
import type { ResolvedQualityTier } from '@/lib/quality/adaptiveQualityManager';
import { createClayConcreteGroundMaterial } from '@/components/canvas/shaders/clayConcreteShader';
import type { OverworldRuntimeState } from '@/components/canvas/overworld/worldConfig';

interface ClayConcreteGroundProps {
  runtime: OverworldRuntimeState;
  paintMaskTexture: THREE.Texture;
  paintBounds: THREE.Vector4;
  resolvedTier: ResolvedQualityTier;
  paused: boolean;
}

/**
 * 1.0 m matte clay-concrete measurement ground plane with persistent spatial
 * paint-reveal frontier and capsule/pointer world-coordinate reticles.
 */
export function ClayConcreteGround({
  runtime,
  paintMaskTexture,
  paintBounds,
  resolvedTier,
  paused,
}: ClayConcreteGroundProps) {
  const resources = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(180, 240, 1, 1);
    const material = createClayConcreteGroundMaterial(paintMaskTexture, paintBounds);
    return { geometry, material };
  }, [paintMaskTexture, paintBounds]);

  useEffect(() => {
    return () => {
      resources.geometry.dispose();
      resources.material.dispose();
    };
  }, [resources]);

  useFrame((state) => {
    if (paused) return;
    const { motionMode } = usePlaytestStore.getState();
    const u = resources.material.uniforms;
    if (u.uTime) u.uTime.value = state.clock.elapsedTime;
    if (u.uCalmMode) u.uCalmMode.value = motionMode === 'calm' ? 1 : 0;
    if (u.uLowTier) u.uLowTier.value = resolvedTier === 'low' ? 1 : 0;
    if (u.uPointerActive) u.uPointerActive.value = runtime.pointerActive ? 1 : 0;
    if (u.uCapsulePos) {
      (u.uCapsulePos.value as THREE.Vector3).copy(runtime.capsulePosition);
    }
    if (u.uPointerPos) {
      (u.uPointerPos.value as THREE.Vector3).copy(runtime.pointerWorld);
    }
  });

  return (
    <mesh
      name="clay-concrete-grid-ground"
      geometry={resources.geometry}
      material={resources.material}
      position={[0, 0, -52]}
      rotation={[-Math.PI * 0.5, 0, 0]}
      receiveShadow
    />
  );
}
