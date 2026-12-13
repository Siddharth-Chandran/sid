import * as THREE from 'three';
import { getProjectsIndex, getWorldPalette } from '@/lib/content';
import type { WorldPaletteColors } from '@/components/canvas/shaders/paintRevealShader';

export interface OverworldZoneConfig {
  slug: string;
  order: number;
  title: string;
  track: string;
  splineT: number;
  position: [number, number, number];
  side: -1 | 1;
  paintRadius: number;
  palette: WorldPaletteColors;
}

/**
 * Spatial coordinates for the 8 project diorama zones arranged along the
 * Overworld Catmull-Rom designer spline on the 1.0 m grid, strictly matching
 * `content/en/projects/index.json` order (1..8) and `DESIGN.md` §2.2 palettes.
 */
const ZONE_LAYOUT: ReadonlyArray<{
  slug: string;
  splineT: number;
  position: [number, number, number];
  side: -1 | 1;
}> = [
  { slug: 'thunder-warrior', splineT: 0.13, position: [-8.5, 0, -4], side: -1 },
  { slug: 'soccer-super-striker', splineT: 0.25, position: [8.5, 0, -18], side: 1 },
  { slug: 'teli-x-pot', splineT: 0.37, position: [-9.0, 0, -32], side: -1 },
  { slug: 'root-in-love', splineT: 0.49, position: [9.0, 0, -46], side: 1 },
  { slug: 'bone-voyage', splineT: 0.61, position: [-8.5, 0, -60], side: -1 },
  { slug: 'press-start-to-play', splineT: 0.73, position: [8.5, 0, -74], side: 1 },
  { slug: 'top-of-tetris', splineT: 0.85, position: [-8.5, 0, -88], side: -1 },
  { slug: 'moon-is-cheese', splineT: 0.96, position: [6.5, 0, -102], side: 1 },
];

export const BOOT_PAD_POSITION: [number, number, number] = [0, 0, 10];

export function getOverworldZones(): OverworldZoneConfig[] {
  const index = getProjectsIndex();
  const bySlug = new Map(index.projects.map((p) => [p.slug, p]));

  return ZONE_LAYOUT.map((layout, idx) => {
    const project = bySlug.get(layout.slug);
    return {
      slug: layout.slug,
      order: project?.order ?? idx + 1,
      title: project?.title ?? layout.slug,
      track: project?.track ?? 'Project',
      splineT: layout.splineT,
      position: layout.position,
      side: layout.side,
      paintRadius: 7.5,
      palette: getWorldPalette(layout.slug),
    };
  });
}

export const OVERWORLD_ZONES: OverworldZoneConfig[] = getOverworldZones();

/**
 * Primary Catmull-Rom designer spline weaving from the Boot Calibration Pad (0, 0, 10)
 * between all 8 project diorama zones to Z = -106.
 */
export function createOverworldSpline(): THREE.CatmullRomCurve3 {
  const controlPoints = [
    new THREE.Vector3(0, 0, 10),
    new THREE.Vector3(-1.5, 0, 2),
    new THREE.Vector3(-3.2, 0, -6),
    new THREE.Vector3(3.2, 0, -18),
    new THREE.Vector3(-3.6, 0, -32),
    new THREE.Vector3(3.6, 0, -46),
    new THREE.Vector3(-3.2, 0, -60),
    new THREE.Vector3(3.2, 0, -74),
    new THREE.Vector3(-3.0, 0, -88),
    new THREE.Vector3(2.2, 0, -102),
    new THREE.Vector3(0, 0, -110),
  ];

  return new THREE.CatmullRomCurve3(controlPoints, false, 'catmullrom', 0.45);
}

export function findZoneForPathname(pathname: string): OverworldZoneConfig | null {
  if (!pathname.startsWith('/work/')) return null;
  const slug = pathname.replace('/work/', '').split('/')[0];
  if (!slug) return null;
  return OVERWORLD_ZONES.find((z) => z.slug === slug) ?? null;
}

/**
 * Zero-allocation mutable runtime state shared across R3F useFrame loops.
 * Never triggers React re-renders.
 */
export interface OverworldRuntimeState {
  targetT: number;
  currentT: number;
  splineVelocity: number;
  capsulePosition: THREE.Vector3;
  capsuleTangent: THREE.Vector3;
  capsuleYaw: number;
  pointerWorld: THREE.Vector3;
  pointerActive: boolean;
  hoveredZoneIndex: number; // -1 when none
  nearestZoneIndex: number; // -1 when at boot pad
  zoneRevealProgress: Float32Array; // length 8, smooth 0..1 per zone
  bootLanded: boolean;
  screenShakeImpulse: number;
}

export function createOverworldRuntimeState(): OverworldRuntimeState {
  return {
    targetT: 0,
    currentT: 0,
    splineVelocity: 0,
    capsulePosition: new THREE.Vector3(BOOT_PAD_POSITION[0], 0, BOOT_PAD_POSITION[2]),
    capsuleTangent: new THREE.Vector3(0, 0, -1),
    capsuleYaw: Math.PI,
    pointerWorld: new THREE.Vector3(0, 0, 0),
    pointerActive: false,
    hoveredZoneIndex: -1,
    nearestZoneIndex: -1,
    zoneRevealProgress: new Float32Array(OVERWORLD_ZONES.length),
    bootLanded: false,
    screenShakeImpulse: 0,
  };
}
