'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { usePlaytestStore } from '@/lib/store';
import type { ResolvedQualityTier } from '@/lib/quality/adaptiveQualityManager';
import {
  BOOT_PAD_POSITION,
  OVERWORLD_ZONES,
  type OverworldRuntimeState,
} from '@/components/canvas/overworld/worldConfig';

interface TieredGpuInstancesProps {
  resolvedTier: ResolvedQualityTier;
  runtime: OverworldRuntimeState;
  paintMaskTexture: THREE.Texture;
  paintBounds: THREE.Vector4;
  paused: boolean;
}

interface TierBudget {
  tileInstances: number;
  particleCount: number;
}

/**
 * Tier-aware GPU scaling budgets (§9.3):
 * - low:    <= 2k instanced tiles, 0 ambient particles
 * - medium: 10k instanced tiles, 16k GPU particles
 * - high:   25k instanced tiles, 65k GPU particles (tuned for 60fps)
 * - ultra:  50k instanced tiles, 131k+ GPU particles
 */
const TIER_GPU_BUDGETS: Record<ResolvedQualityTier, TierBudget> = {
  off: { tileInstances: 0, particleCount: 0 },
  low: { tileInstances: 1600, particleCount: 0 },
  medium: { tileInstances: 10000, particleCount: 16384 },
  high: { tileInstances: 25000, particleCount: 65536 },
  ultra: { tileInstances: 50000, particleCount: 131072 },
};

// Deterministic PRNG so the architectural tile field is identical every visit
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Minimal 10-triangle open-bottom blockout tile geometry (top + 4 sides, skips unseen underside).
 */
function createOpenBottomTileGeometry(): THREE.BufferGeometry {
  const hw = 0.38;
  const h = 0.14;
  const positions = new Float32Array([
    // Top face (y = h)
    -hw, h, -hw,   -hw, h, hw,   hw, h, hw,
    -hw, h, -hw,    hw, h, hw,   hw, h, -hw,
    // Front (+Z)
    -hw, 0, hw,     hw, 0, hw,   hw, h, hw,
    -hw, 0, hw,     hw, h, hw,  -hw, h, hw,
    // Back (-Z)
     hw, 0, -hw,   -hw, 0, -hw, -hw, h, -hw,
     hw, 0, -hw,   -hw, h, -hw,  hw, h, -hw,
    // Right (+X)
     hw, 0, hw,     hw, 0, -hw,  hw, h, -hw,
     hw, 0, hw,     hw, h, -hw,  hw, h, hw,
    // Left (-X)
    -hw, 0, -hw,   -hw, 0, hw,  -hw, h, hw,
    -hw, 0, -hw,   -hw, h, hw,  -hw, h, -hw,
  ]);

  const normals = new Float32Array([
    // Top
    0, 1, 0,  0, 1, 0,  0, 1, 0,  0, 1, 0,  0, 1, 0,  0, 1, 0,
    // Front
    0, 0, 1,  0, 0, 1,  0, 0, 1,  0, 0, 1,  0, 0, 1,  0, 0, 1,
    // Back
    0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1,
    // Right
    1, 0, 0,  1, 0, 0,  1, 0, 0,  1, 0, 0,  1, 0, 0,  1, 0, 0,
    // Left
    -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0,
  ]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.computeBoundingSphere();
  return geo;
}

const INSTANCED_TILE_VERTEX = /* glsl */ `
  uniform sampler2D uPaintMask;
  uniform vec4 uPaintBounds;
  uniform float uLowTier;
  uniform float uCalmMode;

  varying vec3 vNormalW;
  varying float vPaint;
  varying float vViewDist;

  void main() {
    vec4 localPos = vec4(position, 1.0);
    #ifdef USE_INSTANCING
      vec4 worldPos = modelMatrix * instanceMatrix * localPos;
      vNormalW = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
    #else
      vec4 worldPos = modelMatrix * localPos;
      vNormalW = normalize(mat3(modelMatrix) * normal);
    #endif

    float paint = 0.0;
    if (uLowTier < 0.5) {
      vec2 paintUv = vec2(
        (worldPos.x - uPaintBounds.x) * uPaintBounds.z,
        (worldPos.z - uPaintBounds.y) * uPaintBounds.w
      );
      float inBounds =
        step(0.0, paintUv.x) * step(paintUv.x, 1.0) *
        step(0.0, paintUv.y) * step(paintUv.y, 1.0);
      paint = texture2D(uPaintMask, clamp(paintUv, 0.001, 0.999)).r * inBounds;
    }
    vPaint = paint;

    // Subtle spatial architectural rise when tiles enter painted state
    if (uCalmMode < 0.5) {
      worldPos.y += smoothstep(0.2, 0.85, paint) * 0.14;
    }

    vec4 mvPos = viewMatrix * worldPos;
    vViewDist = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const INSTANCED_TILE_FRAGMENT = /* glsl */ `
  precision highp float;

  uniform vec3 uBaseColor;
  uniform vec3 uPaintedColor;
  uniform vec3 uAccentColor;
  uniform vec3 uFogColor;
  uniform float uFogNear;
  uniform float uFogFar;
  uniform float uCalmMode;

  varying vec3 vNormalW;
  varying float vPaint;
  varying float vViewDist;

  void main() {
    vec3 N = normalize(vNormalW);
    float ndl = max(dot(N, normalize(vec3(0.45, 0.82, 0.35))), 0.0);
    float shade = 0.46 + 0.54 * ndl;

    vec3 col = mix(uBaseColor, uPaintedColor, smoothstep(0.35, 0.65, vPaint)) * shade;

    // Crisp Debug Lime frontier wave on painted blockout tiles
    if (uCalmMode < 0.5) {
      float wave = smoothstep(0.18, 0.4, vPaint) * (1.0 - smoothstep(0.45, 0.72, vPaint));
      col = mix(col, uAccentColor, wave * 0.72);
    }

    float fogFactor = smoothstep(uFogNear, uFogFar, vViewDist);
    col = mix(col, uFogColor, fogFactor);
    gl_FragColor = vec4(col, 1.0);
  }
`;

const PARTICLE_DUST_VERTEX = /* glsl */ `
  attribute float aPhase;
  attribute float aAccent;

  uniform float uTime;
  uniform float uDriftSpeed;
  uniform float uPixelRatio;
  uniform vec3 uCapsulePos;

  varying float vAccent;
  varying float vAlpha;

  void main() {
    vec3 pos = position;

    // 100% GPU ambient grid-dust drift (completely frozen when uDriftSpeed == 0)
    float t = uTime * uDriftSpeed;
    pos.y += mod(t * (0.12 + aPhase * 0.08) + aPhase * 7.5, 9.0) - 4.5;
    pos.x += sin(t * 0.45 + aPhase * 6.28318) * 0.35;
    pos.z += cos(t * 0.38 + aPhase * 6.28318) * 0.35;

    // Gentle radial wake around the player capsule
    vec3 toCap = pos - uCapsulePos;
    float distSq = dot(toCap, toCap);
    if (distSq < 9.0 && distSq > 0.001) {
      float push = (1.0 - sqrt(distSq) / 3.0) * 0.45;
      pos += normalize(toCap) * push;
    }

    vec4 mvPos = viewMatrix * modelMatrix * vec4(pos, 1.0);
    float dist = max(-mvPos.z, 1.0);

    vAccent = aAccent;
    // Fade near camera and far fog horizon cleanly
    float nearFade = smoothstep(1.5, 5.0, dist);
    float farFade = 1.0 - smoothstep(28.0, 74.0, dist);
    vAlpha = nearFade * farFade * (aAccent > 0.5 ? 0.62 : 0.28);

    float baseSize = aAccent > 0.5 ? 2.4 : 1.5;
    gl_PointSize = clamp(baseSize * uPixelRatio * (14.0 / dist), 1.0, 4.5);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const PARTICLE_DUST_FRAGMENT = /* glsl */ `
  precision mediump float;

  uniform vec3 uDustColor;
  uniform vec3 uAccentColor;

  varying float vAccent;
  varying float vAlpha;

  void main() {
    // Crisp square drafting mote (no fuzzy round blobs)
    vec2 p = abs(gl_PointCoord - 0.5);
    if (max(p.x, p.y) > 0.42 || vAlpha < 0.01) discard;

    vec3 col = mix(uDustColor, uAccentColor, vAccent);
    gl_FragColor = vec4(col, vAlpha);
  }
`;

/**
 * Tier-aware GPU Showcase layer:
 * - Single-draw-call GPU Instanced blockout tile field (1.6k / 10k / 25k / 50k)
 * - Single-draw-call GPU vertex-shader ambient dust particles (0 / 16k / 65k / 131k)
 * - Zero CPU loops or object allocations inside `useFrame`
 * - Strict `.dispose()` cleanup on tier change or unmount
 */
export function TieredGpuInstances({
  resolvedTier,
  runtime,
  paintMaskTexture,
  paintBounds,
  paused,
}: TieredGpuInstancesProps) {
  const { gl } = useThree();
  const tilesMeshRef = useRef<THREE.InstancedMesh>(null);

  const budget = TIER_GPU_BUDGETS[resolvedTier] ?? TIER_GPU_BUDGETS.low;

  // Shared blockout tile geometry & shader material
  const tileResources = useMemo(() => {
    const geometry = createOpenBottomTileGeometry();
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uPaintMask: { value: paintMaskTexture },
        uPaintBounds: { value: paintBounds.clone() },
        uLowTier: { value: 0 },
        uCalmMode: { value: 0 },
        uBaseColor: { value: new THREE.Color('#22252E') },
        uPaintedColor: { value: new THREE.Color('#343A48') },
        uAccentColor: { value: new THREE.Color('#C6F432') },
        uFogColor: { value: new THREE.Color('#0C0D10') },
        uFogNear: { value: 26 },
        uFogFar: { value: 92 },
      },
      vertexShader: INSTANCED_TILE_VERTEX,
      fragmentShader: INSTANCED_TILE_FRAGMENT,
    });
    return { geometry, material };
  }, [paintMaskTexture, paintBounds]);

  useEffect(() => {
    return () => {
      tileResources.geometry.dispose();
      tileResources.material.dispose();
    };
  }, [tileResources]);

  // Populate static tile instance matrices once whenever budget.tileInstances changes
  useEffect(() => {
    const mesh = tilesMeshRef.current;
    if (!mesh || budget.tileInstances <= 0) return;

    const rng = mulberry32(0x51a7e001);
    const dummyPos = new THREE.Vector3();
    const dummyQuat = new THREE.Quaternion();
    const dummyScale = new THREE.Vector3();
    const dummyMat = new THREE.Matrix4();

    const count = budget.tileInstances;
    let placed = 0;
    let attempts = 0;
    const maxAttempts = count * 3;

    while (placed < count && attempts < maxAttempts) {
      attempts += 1;
      // Architectural terrace field flanking the Overworld spline
      const x = (rng() - 0.5) * 62;
      const z = 18 - rng() * 138;

      // Keep Boot Calibration Pad clear
      const dxBoot = x - BOOT_PAD_POSITION[0];
      const dzBoot = z - BOOT_PAD_POSITION[2];
      if (dxBoot * dxBoot + dzBoot * dzBoot < 16) continue;

      // Keep central spline ribbon lane readable
      if (Math.abs(x) < 2.2) continue;

      // Keep the 8 Diorama plinth pads unobstructed
      let insideDiorama = false;
      for (let zi = 0; zi < OVERWORLD_ZONES.length; zi += 1) {
        const zone = OVERWORLD_ZONES[zi]!;
        const dx = x - zone.position[0];
        const dz = z - zone.position[2];
        if (dx * dx + dz * dz < 22) {
          insideDiorama = true;
          break;
        }
      }
      if (insideDiorama) continue;

      // Snap cleanly to 1.0 m grid coordinates with subtle terraced elevation step further out
      const gx = Math.round(x);
      const gz = Math.round(z);
      const lateralFactor = Math.max(0, (Math.abs(gx) - 11) / 18);
      const heightScale = 0.65 + lateralFactor * (1.2 + rng() * 5.2);

      dummyPos.set(gx, 0, gz);
      dummyScale.set(0.92, heightScale, 0.92);
      dummyMat.compose(dummyPos, dummyQuat, dummyScale);
      mesh.setMatrixAt(placed, dummyMat);
      placed += 1;
    }

    // Zero-scale any remaining slots if maxAttempts hit
    dummyScale.set(0, 0, 0);
    dummyMat.compose(dummyPos, dummyQuat, dummyScale);
    for (let i = placed; i < count; i += 1) {
      mesh.setMatrixAt(i, dummyMat);
    }

    mesh.instanceMatrix.needsUpdate = true;
  }, [budget.tileInstances]);

  // GPU ambient dust particle geometry & material (rebuilt cleanly on tier change)
  const particleResources = useMemo(() => {
    const count = budget.particleCount;
    if (count <= 0) return null;

    const rng = mulberry32(0x9e3779b9 + count);
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const accents = new Float32Array(count);

    for (let i = 0; i < count; i += 1) {
      const i3 = i * 3;
      positions[i3] = (rng() - 0.5) * 60;
      positions[i3 + 1] = 0.4 + rng() * 9.0;
      positions[i3 + 2] = 18 - rng() * 136;
      phases[i] = rng();
      accents[i] = rng() > 0.92 ? 1.0 : 0.0; // 8% Debug Lime measurement motes
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geometry.setAttribute('aAccent', new THREE.BufferAttribute(accents, 1));
    geometry.computeBoundingSphere();

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uDriftSpeed: { value: 1.0 },
        uPixelRatio: { value: 1.0 },
        uCapsulePos: { value: new THREE.Vector3(0, 0, 10) },
        uDustColor: { value: new THREE.Color('#8A8F98') },
        uAccentColor: { value: new THREE.Color('#C6F432') },
      },
      vertexShader: PARTICLE_DUST_VERTEX,
      fragmentShader: PARTICLE_DUST_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    return { geometry, material };
  }, [budget.particleCount]);

  useEffect(() => {
    return () => {
      if (particleResources) {
        particleResources.geometry.dispose();
        particleResources.material.dispose();
      }
    };
  }, [particleResources]);

  useFrame((state) => {
    if (paused) return;
    const { motionMode } = usePlaytestStore.getState();
    const isCalm = motionMode === 'calm';
    const isReduced = motionMode === 'reduced' || isCalm;

    const tileU = tileResources.material.uniforms;
    if (tileU.uLowTier) tileU.uLowTier.value = resolvedTier === 'low' ? 1 : 0;
    if (tileU.uCalmMode) tileU.uCalmMode.value = isCalm ? 1 : 0;

    if (particleResources) {
      const pU = particleResources.material.uniforms;
      if (pU.uTime) pU.uTime.value = state.clock.elapsedTime;
      // Ambient drift halts completely under Reduced Motion & Calm Mode (§8)
      if (pU.uDriftSpeed) pU.uDriftSpeed.value = isReduced ? 0 : 1.0;
      if (pU.uPixelRatio) pU.uPixelRatio.value = gl.getPixelRatio();
      if (pU.uCapsulePos) {
        (pU.uCapsulePos.value as THREE.Vector3).copy(runtime.capsulePosition);
      }
    }
  });

  if (resolvedTier === 'off') return null;

  return (
    <group name="tiered-gpu-showcase">
      {budget.tileInstances > 0 && (
        <instancedMesh
          key={`tiles-${budget.tileInstances}`}
          ref={tilesMeshRef}
          args={[tileResources.geometry, tileResources.material, budget.tileInstances]}
          frustumCulled={false}
        />
      )}

      {particleResources && (
        <points
          key={`particles-${budget.particleCount}`}
          geometry={particleResources.geometry}
          material={particleResources.material}
          frustumCulled={false}
        />
      )}
    </group>
  );
}
