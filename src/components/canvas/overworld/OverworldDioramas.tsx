'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { usePlaytestStore } from '@/lib/store';
import type { ResolvedQualityTier } from '@/lib/quality/adaptiveQualityManager';
import { soundEngine } from '@/lib/audio/soundEngine';
import {
  createPaintRevealMaterial,
  type SpatialPaintMaskBuffer,
} from '@/components/canvas/shaders/paintRevealShader';
import {
  OVERWORLD_ZONES,
  type OverworldRuntimeState,
  type OverworldZoneConfig,
} from '@/components/canvas/overworld/worldConfig';

const CORNER_BRACKETS: ReadonlyArray<readonly [number, number]> = [
  [-3.15, -3.15],
  [3.15, -3.15],
  [-3.15, 3.15],
  [3.15, 3.15],
];

const THUNDER_PYLONS: ReadonlyArray<readonly [number, number, number]> = [
  [-1.9, 0.95, 1.4],
  [1.9, 1.15, 1.1],
  [0.2, 1.25, -1.9],
];

const SOCCER_SQUAD: ReadonlyArray<readonly [number, number, number]> = [
  [-1.2, 0.48, -0.8],
  [-1.1, 0.48, 0.85],
  [-0.3, 0.48, 0.0],
  [0.9, 0.48, -0.95],
  [1.2, 0.48, 0.15],
  [0.7, 0.48, 1.05],
];

const ROOT_CONDUITS: ReadonlyArray<readonly [number, number, number, number]> = [
  [-0.95, 1.12, -0.4, 0.35],
  [0.0, 1.12, 0.0, -0.1],
  [1.05, 1.12, -0.5, -0.42],
];

const MOON_CRATERS: ReadonlyArray<readonly [number, number, number, number]> = [
  [-0.85, 2.2, 1.15, 0.52],
  [0.95, 1.65, 1.1, 0.44],
  [0.1, 2.85, 0.95, 0.38],
];

interface OverworldDioramasProps {
  runtime: OverworldRuntimeState;
  paintBuffer: SpatialPaintMaskBuffer;
  paintBounds: THREE.Vector4;
  resolvedTier: ResolvedQualityTier;
  paused: boolean;
  onSelectZone: (zone: OverworldZoneConfig) => void;
}

interface ZoneMaterials {
  surface: THREE.ShaderMaterial;
  primary: THREE.ShaderMaterial;
  secondary: THREE.ShaderMaterial;
  ink: THREE.ShaderMaterial;
  all: readonly [
    THREE.ShaderMaterial,
    THREE.ShaderMaterial,
    THREE.ShaderMaterial,
    THREE.ShaderMaterial,
  ];
}

/**
 * Eight distinct low-poly blockout-to-textured diorama zones positioned along
 * the Overworld spline. Every diorama opens in matte clay-concrete and floods
 * radially into its 4-color DESIGN.md palette with a Debug Lime reveal wavefront
 * whenever the player capsule or pointer approaches or selects it.
 */
export function OverworldDioramas({
  runtime,
  paintBuffer,
  paintBounds,
  resolvedTier,
  paused,
  onSelectZone,
}: OverworldDioramasProps) {
  // Animated prop refs across the 8 dioramas (zero allocations in useFrame)
  const thunderRingRef = useRef<THREE.Mesh>(null);
  const thunderBossRef = useRef<THREE.Mesh>(null);
  const teliProjectileRef = useRef<THREE.Mesh>(null);
  const rootBloomRefs = useRef<Array<THREE.Mesh | null>>([null, null, null]);
  const moonKeyRef = useRef<THREE.Mesh>(null);
  const tetrisFloatRef = useRef<THREE.Group>(null);

  // Shared procedural low-poly geometries (disposed strictly on unmount)
  const geometries = useMemo(() => {
    return {
      plinthBase: new THREE.BoxGeometry(6.8, 0.36, 6.8),
      plinthStep: new THREE.BoxGeometry(5.6, 0.22, 5.6),
      bracketBar: new THREE.BoxGeometry(0.95, 0.08, 0.14),
      boxUnit: new THREE.BoxGeometry(1, 1, 1),
      cylinderUnit: new THREE.CylinderGeometry(0.5, 0.5, 1, 12),
      coneUnit: new THREE.ConeGeometry(0.45, 1.0, 8),
      octaUnit: new THREE.OctahedronGeometry(0.75, 0),
      sphereLow: new THREE.IcosahedronGeometry(0.5, 1),
      moonSphere: new THREE.IcosahedronGeometry(1.75, 2),
      torusRing: new THREE.TorusGeometry(1.7, 0.09, 8, 28),
      portalMouth: new THREE.TorusGeometry(0.95, 0.24, 10, 18),
      archBeam: new THREE.BoxGeometry(3.2, 0.42, 0.6),
    };
  }, []);

  // Per-zone 4-role Spatial Paint-Reveal ShaderMaterials
  const zoneMaterials = useMemo<ZoneMaterials[]>(() => {
    return OVERWORLD_ZONES.map((zone) => {
      const center = new THREE.Vector3(
        zone.position[0],
        zone.position[1],
        zone.position[2]
      );
      const surface = createPaintRevealMaterial({
        palette: zone.palette,
        role: 'surface',
        paintMaskTexture: paintBuffer.texture,
        paintBounds,
        zoneCenter: center,
        emissiveBoost: 0,
      });
      const primary = createPaintRevealMaterial({
        palette: zone.palette,
        role: 'primary',
        paintMaskTexture: paintBuffer.texture,
        paintBounds,
        zoneCenter: center,
        emissiveBoost: 0.16,
      });
      const secondary = createPaintRevealMaterial({
        palette: zone.palette,
        role: 'secondary',
        paintMaskTexture: paintBuffer.texture,
        paintBounds,
        zoneCenter: center,
        emissiveBoost: 0.09,
      });
      const ink = createPaintRevealMaterial({
        palette: zone.palette,
        role: 'ink',
        paintMaskTexture: paintBuffer.texture,
        paintBounds,
        zoneCenter: center,
        emissiveBoost: 0.04,
      });
      return {
        surface,
        primary,
        secondary,
        ink,
        all: [surface, primary, secondary, ink] as const,
      };
    });
  }, [paintBuffer, paintBounds]);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
      zoneMaterials.forEach((mats) => {
        mats.surface.dispose();
        mats.primary.dispose();
        mats.secondary.dispose();
        mats.ink.dispose();
      });
    };
  }, [geometries, zoneMaterials]);

  useFrame((state, rawDelta) => {
    if (paused) return;
    const dt = Math.min(rawDelta, 0.05);
    const elapsed = state.clock.elapsedTime;
    const storeState = usePlaytestStore.getState();
    const paintedWorlds = storeState.telemetry.paintedWorlds;
    const isCalm = storeState.motionMode === 'calm';
    const isReduced = storeState.motionMode === 'reduced' || isCalm;
    const isLow = resolvedTier === 'low' ? 1 : 0;
    const calmUniform = isCalm ? 1 : 0;

    // Update shader uniforms across all 8 zones with zero allocations
    for (let i = 0; i < OVERWORLD_ZONES.length; i += 1) {
      const zone = OVERWORLD_ZONES[i]!;
      const mats = zoneMaterials[i]!;
      const isPainted = paintedWorlds.includes(zone.slug);
      const targetReveal = isPainted ? 1.0 : 0.0;
      const prevReveal = runtime.zoneRevealProgress[i] ?? 0;

      const nextReveal = isCalm
        ? targetReveal
        : THREE.MathUtils.damp(prevReveal, targetReveal, 3.4, dt);
      runtime.zoneRevealProgress[i] = nextReveal;

      const hovered = runtime.hoveredZoneIndex === i ? 1.0 : 0.0;

      const roleList = mats.all;
      for (let r = 0; r < 4; r += 1) {
        const m = roleList[r]!;
        const u = m.uniforms;
        if (u.uTime) u.uTime.value = elapsed;
        if (u.uZoneReveal) u.uZoneReveal.value = nextReveal;
        if (u.uHovered) u.uHovered.value = hovered;
        if (u.uCalmMode) u.uCalmMode.value = calmUniform;
        if (u.uLowTier) u.uLowTier.value = isLow;
        if (u.uCapsulePos) {
          (u.uCapsulePos.value as THREE.Vector3).copy(runtime.capsulePosition);
        }
      }
    }

    // Restrained kinetic landmarks inside dioramas (frozen in Reduced/Calm mode)
    if (!isReduced) {
      if (thunderRingRef.current) {
        thunderRingRef.current.rotation.z = elapsed * 0.65;
        thunderRingRef.current.rotation.x = Math.PI * 0.36 + Math.sin(elapsed * 0.9) * 0.12;
      }
      if (thunderBossRef.current) {
        thunderBossRef.current.position.y = 2.65 + Math.sin(elapsed * 1.9) * 0.18;
        thunderBossRef.current.rotation.y = elapsed * 0.85;
      }
      if (teliProjectileRef.current) {
        // Projectile loops from Mouth A (-1.75) to Mouth B (+1.75) on an arc
        const cycle = (elapsed * 0.55) % 1.0;
        const x = THREE.MathUtils.lerp(-1.65, 1.65, cycle);
        const y = 1.65 + Math.sin(cycle * Math.PI) * 1.05;
        teliProjectileRef.current.position.set(x, y, 0);
        const s = 0.28 + Math.sin(cycle * Math.PI) * 0.12;
        teliProjectileRef.current.scale.setScalar(s);
      }
      if (moonKeyRef.current) {
        moonKeyRef.current.rotation.y = elapsed * 1.25;
        moonKeyRef.current.position.y = 1.95 + Math.sin(elapsed * 2.2) * 0.14;
      }
      if (tetrisFloatRef.current) {
        tetrisFloatRef.current.position.y = 2.6 + Math.sin(elapsed * 1.6) * 0.16;
      }
    }

    // Root In Love bloom scale responds to spatial paint reveal
    const rootReveal = runtime.zoneRevealProgress[3] ?? 0;
    for (let b = 0; b < 3; b += 1) {
      const bud = rootBloomRefs.current[b];
      if (!bud) continue;
      const scale = 0.45 + rootReveal * 0.65;
      bud.scale.set(scale, scale, scale);
    }
  });

  const handleZonePointerOver = (index: number, zone: OverworldZoneConfig) => (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    runtime.hoveredZoneIndex = index;
    paintBuffer.stampWorld(zone.position[0], zone.position[2], zone.paintRadius, 1.0);
    usePlaytestStore.getState().recordPaintedWorld(zone.slug);
    soundEngine.playUiTick('hover');
  };

  const handleZonePointerOut = (index: number) => () => {
    if (runtime.hoveredZoneIndex === index) {
      runtime.hoveredZoneIndex = -1;
    }
  };

  const handleZoneClick = (zone: OverworldZoneConfig) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    paintBuffer.stampWorld(zone.position[0], zone.position[2], zone.paintRadius + 1.5, 1.0);
    usePlaytestStore.getState().recordPaintedWorld(zone.slug);
    soundEngine.playUiTick('snap');
    onSelectZone(zone);
  };

  return (
    <group name="overworld-dioramas">
      {OVERWORLD_ZONES.map((zone, idx) => {
        const mats = zoneMaterials[idx]!;
        return (
          <group
            key={zone.slug}
            position={zone.position}
            name={`diorama-${zone.slug}`}
            onPointerOver={handleZonePointerOver(idx, zone)}
            onPointerOut={handleZonePointerOut(idx)}
            onClick={handleZoneClick(zone)}
          >
            {/* Stepped 1.0 m Architectural Plinth */}
            <mesh
              geometry={geometries.plinthBase}
              material={mats.surface}
              position={[0, 0.18, 0]}
              receiveShadow
              castShadow
            />
            <mesh
              geometry={geometries.plinthStep}
              material={mats.surface}
              position={[0, 0.46, 0]}
              receiveShadow
              castShadow
            />

            {/* Corner Measurement Brackets */}
            {CORNER_BRACKETS.map(([bx, bz], bi) => (
              <mesh
                key={bi}
                geometry={geometries.bracketBar}
                material={mats.ink}
                position={[bx * 0.9, 0.41, bz * 0.9]}
                rotation={[0, bi % 2 === 0 ? 0 : Math.PI * 0.5, 0]}
              />
            ))}

            {/* 01 — THUNDER WARRIOR: Storm Basalt Monolith, Ricochet Pylons & Multi-Phase Boss Prism */}
            {zone.slug === 'thunder-warrior' && (
              <group position={[0, 0.56, 0]}>
                <mesh
                  geometry={geometries.cylinderUnit}
                  material={mats.surface}
                  position={[0, 0.9, 0]}
                  scale={[1.4, 1.8, 1.4]}
                  castShadow
                />
                {/* 3 Ricochet target pylons */}
                {THUNDER_PYLONS.map(([px, py, pz], pIdx) => (
                  <mesh
                    key={pIdx}
                    geometry={geometries.boxUnit}
                    material={mats.secondary}
                    position={[px, py, pz]}
                    scale={[0.55, py * 2, 0.55]}
                    rotation={[0, pIdx * 0.6, 0]}
                    castShadow
                  />
                ))}
                {/* Orbiting Arc Ring */}
                <mesh
                  ref={thunderRingRef}
                  geometry={geometries.torusRing}
                  material={mats.primary}
                  position={[0, 2.35, 0]}
                  rotation={[Math.PI * 0.36, 0, 0]}
                />
                {/* Multi-Phase Boss Prism */}
                <mesh
                  ref={thunderBossRef}
                  geometry={geometries.octaUnit}
                  material={mats.primary}
                  position={[0, 2.65, 0]}
                  castShadow
                />
              </group>
            )}

            {/* 02 — SOCCER SUPER STRIKER: Pitch Slab, Goalframes, Squad Cones & Star Markers */}
            {zone.slug === 'soccer-super-striker' && (
              <group position={[0, 0.58, 0]}>
                {/* Pitch turf deck */}
                <mesh
                  geometry={geometries.boxUnit}
                  material={mats.primary}
                  position={[0, 0.08, 0]}
                  scale={[4.8, 0.16, 3.6]}
                  receiveShadow
                />
                {/* Chalk midfield line */}
                <mesh
                  geometry={geometries.boxUnit}
                  material={mats.ink}
                  position={[0, 0.18, 0]}
                  scale={[0.08, 0.04, 3.5]}
                />
                {/* Twin low-poly goalframes */}
                {[-2.25, 2.25].map((gx, gi) => (
                  <group key={gi} position={[gx, 0.65, 0]}>
                    <mesh
                      geometry={geometries.boxUnit}
                      material={mats.ink}
                      position={[0, 0.45, 0]}
                      scale={[0.12, 0.12, 1.65]}
                    />
                    <mesh
                      geometry={geometries.boxUnit}
                      material={mats.ink}
                      position={[0, 0, -0.78]}
                      scale={[0.12, 0.95, 0.12]}
                    />
                    <mesh
                      geometry={geometries.boxUnit}
                      material={mats.ink}
                      position={[0, 0, 0.78]}
                      scale={[0.12, 0.95, 0.12]}
                    />
                  </group>
                ))}
                {/* Formation squad markers */}
                {SOCCER_SQUAD.map(([sx, sy, sz], si) => (
                  <mesh
                    key={si}
                    geometry={geometries.coneUnit}
                    material={si < 3 ? mats.secondary : mats.ink}
                    position={[sx, sy, sz]}
                    scale={[0.45, 0.62, 0.45]}
                    castShadow
                  />
                ))}
                {/* Elevated Star Challenge Prism */}
                <mesh
                  geometry={geometries.octaUnit}
                  material={mats.secondary}
                  position={[0, 2.1, 0]}
                  scale={[0.52, 0.52, 0.52]}
                />
              </group>
            )}

            {/* 03 — TELI X POT: Twin Ceramic Kiln Portal Mouths + Arcing Projectile */}
            {zone.slug === 'teli-x-pot' && (
              <group position={[0, 0.58, 0]}>
                {/* P1 Vermilion Mouth */}
                <group position={[-1.75, 1.35, 0]} rotation={[0, Math.PI * 0.5, 0]}>
                  <mesh
                    geometry={geometries.portalMouth}
                    material={mats.primary}
                    castShadow
                  />
                  <mesh
                    geometry={geometries.cylinderUnit}
                    material={mats.surface}
                    position={[0, -0.95, 0]}
                    scale={[0.9, 0.85, 0.9]}
                  />
                </group>
                {/* P2 Glaze Teal Mouth */}
                <group position={[1.75, 1.35, 0]} rotation={[0, Math.PI * 0.5, 0]}>
                  <mesh
                    geometry={geometries.portalMouth}
                    material={mats.secondary}
                    castShadow
                  />
                  <mesh
                    geometry={geometries.cylinderUnit}
                    material={mats.surface}
                    position={[0, -0.95, 0]}
                    scale={[0.9, 0.85, 0.9]}
                  />
                </group>
                {/* Arcing Mutating Projectile */}
                <mesh
                  ref={teliProjectileRef}
                  geometry={geometries.sphereLow}
                  material={mats.ink}
                  position={[0, 2.2, 0]}
                  scale={[0.35, 0.35, 0.35]}
                />
              </group>
            )}

            {/* 04 — ROOT IN LOVE: Loam Soil Cross-Section, Growing Roots & Blooming Buds */}
            {zone.slug === 'root-in-love' && (
              <group position={[0, 0.58, 0]}>
                {/* Layered soil plinth */}
                <mesh
                  geometry={geometries.boxUnit}
                  material={mats.surface}
                  position={[0, 0.5, 0]}
                  scale={[4.4, 1.0, 4.4]}
                  castShadow
                />
                {/* Water table reservoir crystal */}
                <mesh
                  geometry={geometries.boxUnit}
                  material={mats.secondary}
                  position={[0, 0.42, 1.3]}
                  scale={[2.2, 0.55, 0.9]}
                />
                {/* Branching root conduits */}
                {ROOT_CONDUITS.map(([rx, ry, rz, rot], ri) => (
                  <group key={ri} position={[rx, ry, rz]} rotation={[0, rot, 0]}>
                    <mesh
                      geometry={geometries.cylinderUnit}
                      material={mats.primary}
                      scale={[0.24, 1.25, 0.24]}
                      position={[0, 0.55, 0]}
                      castShadow
                    />
                    <mesh
                      ref={(el) => {
                        rootBloomRefs.current[ri] = el;
                      }}
                      geometry={geometries.octaUnit}
                      material={ri === 1 ? mats.ink : mats.primary}
                      position={[0, 1.45, 0]}
                      scale={[0.65, 0.65, 0.65]}
                    />
                  </group>
                ))}
              </group>
            )}

            {/* 05 — BONE VOYAGE: Comic Furnace Arch, Modular Skeleton Blocks & Step Ledges */}
            {zone.slug === 'bone-voyage' && (
              <group position={[0, 0.58, 0]}>
                {/* Furnace Arch */}
                <mesh
                  geometry={geometries.boxUnit}
                  material={mats.primary}
                  position={[-1.4, 1.3, -1.1]}
                  scale={[0.55, 2.6, 0.65]}
                  castShadow
                />
                <mesh
                  geometry={geometries.boxUnit}
                  material={mats.primary}
                  position={[1.4, 1.3, -1.1]}
                  scale={[0.55, 2.6, 0.65]}
                  castShadow
                />
                <mesh
                  geometry={geometries.archBeam}
                  material={mats.secondary}
                  position={[0, 2.65, -1.1]}
                  castShadow
                />
                {/* Modular Bone Assembler Stack */}
                <mesh
                  geometry={geometries.boxUnit}
                  material={mats.ink}
                  position={[0, 0.55, 0.4]}
                  scale={[0.7, 0.9, 0.55]}
                  castShadow
                />
                <mesh
                  geometry={geometries.boxUnit}
                  material={mats.ink}
                  position={[0, 1.4, 0.4]}
                  scale={[0.95, 0.65, 0.62]}
                  castShadow
                />
                <mesh
                  geometry={geometries.boxUnit}
                  material={mats.ink}
                  position={[0, 2.15, 0.4]}
                  scale={[0.65, 0.65, 0.65]}
                  castShadow
                />
                {/* 2.5D Platforming Step Ledges */}
                <mesh
                  geometry={geometries.boxUnit}
                  material={mats.secondary}
                  position={[-1.7, 0.45, 1.35]}
                  scale={[1.1, 0.9, 0.9]}
                />
                <mesh
                  geometry={geometries.boxUnit}
                  material={mats.primary}
                  position={[1.65, 0.8, 1.25]}
                  scale={[1.1, 1.6, 0.9]}
                />
              </group>
            )}

            {/* 06 — PRESS START TO PLAY: Arcade Cabinet Monolith + Tactile START Plinth */}
            {zone.slug === 'press-start-to-play' && (
              <group position={[0, 0.58, 0]}>
                {/* Arcade Cabinet Silhouette */}
                <mesh
                  geometry={geometries.boxUnit}
                  material={mats.surface}
                  position={[-0.7, 1.55, -0.6]}
                  scale={[1.9, 3.1, 1.3]}
                  castShadow
                />
                {/* Glowing Screen Frame */}
                <mesh
                  geometry={geometries.boxUnit}
                  material={mats.primary}
                  position={[-0.7, 2.15, 0.08]}
                  scale={[1.45, 1.05, 0.14]}
                />
                {/* Oversized PRESS START Plinth Button */}
                <mesh
                  geometry={geometries.cylinderUnit}
                  material={mats.primary}
                  position={[1.35, 0.55, 0.9]}
                  scale={[1.45, 0.42, 1.45]}
                  castShadow
                />
                {/* Subversion Decoy Tilted Tile */}
                <mesh
                  geometry={geometries.boxUnit}
                  material={mats.secondary}
                  position={[1.45, 1.15, -0.95]}
                  scale={[0.95, 0.35, 0.95]}
                  rotation={[0.28, 0.45, -0.22]}
                  castShadow
                />
              </group>
            )}

            {/* 07 — TOP OF TETRIS: Cavern Ledges + Interlocking Tetromino Bridge */}
            {zone.slug === 'top-of-tetris' && (
              <group position={[0, 0.58, 0]}>
                {/* Left & Right Cavern Ledges */}
                <mesh
                  geometry={geometries.boxUnit}
                  material={mats.surface}
                  position={[-1.95, 0.7, 0]}
                  scale={[1.3, 1.4, 3.2]}
                  castShadow
                />
                <mesh
                  geometry={geometries.boxUnit}
                  material={mats.surface}
                  position={[1.95, 0.7, 0]}
                  scale={[1.3, 1.4, 3.2]}
                  castShadow
                />
                {/* I-Piece Cyan Bridge spanning gap */}
                <mesh
                  geometry={geometries.boxUnit}
                  material={mats.primary}
                  position={[0, 1.2, 0.35]}
                  scale={[2.6, 0.48, 0.58]}
                  castShadow
                />
                {/* L-Piece Ochre Support */}
                <mesh
                  geometry={geometries.boxUnit}
                  material={mats.secondary}
                  position={[-0.55, 0.6, -0.6]}
                  scale={[1.4, 0.5, 0.58]}
                />
                <mesh
                  geometry={geometries.boxUnit}
                  material={mats.secondary}
                  position={[-1.0, 1.1, -0.6]}
                  scale={[0.52, 0.95, 0.58]}
                />
                {/* Hovering Descending T-Tetromino */}
                <group ref={tetrisFloatRef} position={[0.45, 2.6, -0.2]}>
                  <mesh
                    geometry={geometries.boxUnit}
                    material={mats.primary}
                    scale={[1.55, 0.46, 0.46]}
                  />
                  <mesh
                    geometry={geometries.boxUnit}
                    material={mats.primary}
                    position={[0, -0.46, 0]}
                    scale={[0.5, 0.46, 0.46]}
                  />
                </group>
                {/* Exit Beacon Flag */}
                <mesh
                  geometry={geometries.boxUnit}
                  material={mats.ink}
                  position={[2.0, 2.05, 0.6]}
                  scale={[0.1, 1.35, 0.1]}
                />
                <mesh
                  geometry={geometries.boxUnit}
                  material={mats.secondary}
                  position={[2.3, 2.48, 0.6]}
                  scale={[0.62, 0.36, 0.08]}
                />
              </group>
            )}

            {/* 08 — MOON IS CHEESE: Holed Cheese Moon Sphere + Key Pedestal + Crater Gate */}
            {zone.slug === 'moon-is-cheese' && (
              <group position={[0, 0.58, 0]}>
                {/* Low-poly Cheddar Moon */}
                <mesh
                  geometry={geometries.moonSphere}
                  material={mats.primary}
                  position={[0, 1.85, -0.35]}
                  castShadow
                />
                {/* Recessed Rind Crater Dimples */}
                {MOON_CRATERS.map(([cx, cy, cz, cs], ci) => (
                  <mesh
                    key={ci}
                    geometry={geometries.cylinderUnit}
                    material={mats.secondary}
                    position={[cx, cy, cz]}
                    rotation={[Math.PI * 0.42, 0, ci * 0.4]}
                    scale={[cs, 0.18, cs]}
                  />
                ))}
                {/* Floating Key in Crater A */}
                <mesh
                  ref={moonKeyRef}
                  geometry={geometries.octaUnit}
                  material={mats.ink}
                  position={[-1.95, 1.95, 1.35]}
                  scale={[0.42, 0.68, 0.42]}
                />
                {/* Locked Backtracking Gate in Crater B */}
                <mesh
                  geometry={geometries.portalMouth}
                  material={mats.secondary}
                  position={[1.95, 1.15, 1.25]}
                  scale={[0.68, 0.68, 0.68]}
                />
              </group>
            )}
          </group>
        );
      })}
    </group>
  );
}
