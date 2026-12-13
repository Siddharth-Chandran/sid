'use client';

import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { usePlaytestStore } from '@/lib/store';
import type { ResolvedQualityTier } from '@/lib/quality/adaptiveQualityManager';
import { soundEngine } from '@/lib/audio/soundEngine';
import type { PersistentSceneProps } from '@/components/canvas/PersistentCanvasHost';
import {
  createPaintBoundsVector,
  SpatialPaintMaskBuffer,
} from '@/components/canvas/shaders/paintRevealShader';
import { createPortalCompositeMaterial } from '@/components/canvas/shaders/portalTransitionShader';
import {
  createOverworldRuntimeState,
  createOverworldSpline,
  OVERWORLD_ZONES,
  type OverworldZoneConfig,
} from '@/components/canvas/overworld/worldConfig';
import { ClayConcreteGround } from '@/components/canvas/overworld/ClayConcreteGround';
import { BootCapsule } from '@/components/canvas/overworld/BootCapsule';
import { OverworldDioramas } from '@/components/canvas/overworld/OverworldDioramas';
import { EnvironmentalProps } from '@/components/canvas/overworld/EnvironmentalProps';
import { TieredGpuInstances } from '@/components/canvas/overworld/TieredGpuInstances';
import { OverworldController } from '@/components/canvas/overworld/OverworldController';

export interface PlaytestRendererInfoSnapshot {
  drawCalls: number;
  triangles: number;
  points: number;
  lines: number;
  geometries: number;
  textures: number;
  programs: number;
  resolvedTier: ResolvedQualityTier;
  resolutionScale: number;
  dprCap: number;
  pixelRatio: number;
  fps: number;
  frameMs: number;
  rendererType: 'WebGLRenderer';
  updatedAt: number;
}

declare global {
  interface Window {
    __PLAYTEST_RENDERER_INFO__?: PlaytestRendererInfoSnapshot;
  }
}

interface RendererPipelineProps {
  pathname: string;
  resolvedTier: ResolvedQualityTier;
  resolutionScale: number;
  dprCap: number;
  paused: boolean;
  onFrameDelta: (deltaMs: number) => void;
}

const PORTAL_DURATION_NORMAL_MS = 850; // --dur-portal
const PORTAL_DURATION_REDUCED_MS = 160; // reduced/calm 160ms opacity crossfade

/**
 * Single-path WebGLRenderer pipeline (ADR-004):
 * - Enforces dprCap * resolutionScale cleanly on the renderer and render targets.
 * - Executes render-target Portal Route Transition Pass on `pathname` changes
 *   (skippable via any key/click; 160ms opacity fade in reduced/calm mode).
 * - Applies subtle selective accent bloom + ACES filmic polish on High/Ultra tiers.
 * - Reports true frame delta to AdaptiveQualityManager & exposes
 *   `window.__PLAYTEST_RENDERER_INFO__` snapshot for docs/PERF.md.
 */
function RendererPipeline({
  pathname,
  resolvedTier,
  resolutionScale,
  dprCap,
  paused,
  onFrameDelta,
}: RendererPipelineProps) {
  const { gl, scene, camera, size } = useThree();

  const lastFrameTimeRef = useRef<number>(
    typeof performance !== 'undefined' ? performance.now() : 0
  );
  const frameCounterRef = useRef(0);
  const prevPathnameRef = useRef(pathname);
  const hadLastRttFrameRef = useRef(false);

  // Portal transition state (mutable ref -> zero React re-renders during transition)
  const portalRef = useRef({
    active: false,
    startedAtMs: 0,
    durationMs: PORTAL_DURATION_NORMAL_MS,
    reducedMotion: false,
    needsPrevCapture: false,
  });

  // Pre-allocated renderer info snapshot mutated in place (zero allocations)
  const infoSnapshotRef = useRef<PlaytestRendererInfoSnapshot>({
    drawCalls: 0,
    triangles: 0,
    points: 0,
    lines: 0,
    geometries: 0,
    textures: 0,
    programs: 0,
    resolvedTier,
    resolutionScale,
    dprCap,
    pixelRatio: 1,
    fps: 60,
    frameMs: 16.67,
    rendererType: 'WebGLRenderer',
    updatedAt: 0,
  });

  // Offscreen render targets & fullscreen composite quad (created once, resized cleanly)
  const postResources = useMemo(() => {
    const rtOptions: THREE.RenderTargetOptions = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      depthBuffer: true,
      stencilBuffer: false,
    };

    const rtA = new THREE.WebGLRenderTarget(1, 1, rtOptions);
    const rtB = new THREE.WebGLRenderTarget(1, 1, rtOptions);
    const quadGeo = new THREE.PlaneGeometry(2, 2);
    const compositeMat = createPortalCompositeMaterial(rtA.texture, rtB.texture);
    const postScene = new THREE.Scene();
    const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quadMesh = new THREE.Mesh(quadGeo, compositeMat);
    quadMesh.frustumCulled = false;
    postScene.add(quadMesh);

    return {
      rtA,
      rtB,
      currTarget: rtA,
      prevTarget: rtB,
      quadGeo,
      compositeMat,
      postScene,
      postCamera,
    };
  }, []);

  // Strict GPU resource cleanup on unmount
  useEffect(() => {
    return () => {
      postResources.rtA.dispose();
      postResources.rtB.dispose();
      postResources.quadGeo.dispose();
      postResources.compositeMat.dispose();
      if (typeof window !== 'undefined' && window.__PLAYTEST_RENDERER_INFO__) {
        delete window.__PLAYTEST_RENDERER_INFO__;
      }
    };
  }, [postResources]);

  // Enforce DPR cap + resolution scaling and resize render targets cleanly
  useEffect(() => {
    const nativeDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const effectivePixelRatio = Math.max(
      0.5,
      Math.min(nativeDpr, dprCap) * Math.max(0.5, resolutionScale)
    );
    gl.setPixelRatio(effectivePixelRatio);

    const rtW = Math.max(1, Math.floor(size.width * effectivePixelRatio));
    const rtH = Math.max(1, Math.floor(size.height * effectivePixelRatio));
    postResources.rtA.setSize(rtW, rtH);
    postResources.rtB.setSize(rtW, rtH);

    const resUniform = postResources.compositeMat.uniforms.uResolution;
    if (resUniform) {
      (resUniform.value as THREE.Vector2).set(rtW, rtH);
    }
  }, [gl, size.width, size.height, dprCap, resolutionScale, postResources]);

  // Trigger Portal Route Transition Pass whenever `pathname` changes
  useEffect(() => {
    if (prevPathnameRef.current === pathname) return;
    prevPathnameRef.current = pathname;

    const { motionMode } = usePlaytestStore.getState();
    const reduced = motionMode === 'reduced' || motionMode === 'calm';

    // Swap targets if we already rendered into currTarget last frame; otherwise capture first
    if (hadLastRttFrameRef.current) {
      const oldCurr = postResources.currTarget;
      postResources.currTarget = postResources.prevTarget;
      postResources.prevTarget = oldCurr;
      portalRef.current.needsPrevCapture = false;
    } else {
      portalRef.current.needsPrevCapture = true;
    }

    portalRef.current.active = true;
    portalRef.current.startedAtMs =
      typeof performance !== 'undefined' ? performance.now() : Date.now();
    portalRef.current.durationMs = reduced
      ? PORTAL_DURATION_REDUCED_MS
      : PORTAL_DURATION_NORMAL_MS;
    portalRef.current.reducedMotion = reduced;

    soundEngine.playPortalWarp();
  }, [pathname, postResources]);

  // Any keydown or click immediately skips an active Portal transition (§8 rule)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const skipPortal = () => {
      if (portalRef.current.active) {
        portalRef.current.active = false;
      }
    };
    window.addEventListener('keydown', skipPortal, { passive: true });
    window.addEventListener('pointerdown', skipPortal, { passive: true });
    return () => {
      window.removeEventListener('keydown', skipPortal);
      window.removeEventListener('pointerdown', skipPortal);
    };
  }, []);

  // Priority 1 render loop: owns gl.render so RTT portal & selective bloom execute cleanly
  useFrame((state) => {
    if (paused) return;

    const now = performance.now();
    const rawDeltaMs = now - lastFrameTimeRef.current;
    lastFrameTimeRef.current = now;
    const clampedMs = rawDeltaMs < 1 ? 16.67 : rawDeltaMs > 250 ? 250 : rawDeltaMs;
    onFrameDelta(clampedMs);

    const portal = portalRef.current;
    let portalProgress = 1.0;

    if (portal.active) {
      if (portal.needsPrevCapture) {
        gl.setRenderTarget(postResources.prevTarget);
        gl.render(scene, camera);
        portal.needsPrevCapture = false;
      }
      const elapsed = now - portal.startedAtMs;
      portalProgress = Math.min(1, elapsed / Math.max(1, portal.durationMs));
      if (portalProgress >= 1) {
        portal.active = false;
      }
    }

    const useSelectiveBloom =
      resolvedTier === 'ultra' || resolvedTier === 'high';
    const useCompositePass = portal.active || useSelectiveBloom;

    if (useCompositePass) {
      // 1. Render main 3D scene into current offscreen target
      gl.setRenderTarget(postResources.currTarget);
      gl.render(scene, camera);
      hadLastRttFrameRef.current = true;

      // 2. Update composite uniforms (zero allocations)
      const u = postResources.compositeMat.uniforms;
      if (u.uCurrTex) u.uCurrTex.value = postResources.currTarget.texture;
      if (u.uPrevTex) u.uPrevTex.value = postResources.prevTarget.texture;
      if (u.uPortalActive) u.uPortalActive.value = portal.active ? 1 : 0;
      if (u.uPortalProgress) u.uPortalProgress.value = portalProgress;
      if (u.uReducedMotion) u.uReducedMotion.value = portal.reducedMotion ? 1 : 0;
      if (u.uBloomStrength) {
        u.uBloomStrength.value =
          resolvedTier === 'ultra' ? 0.24 : resolvedTier === 'high' ? 0.11 : 0;
      }
      if (u.uTime) u.uTime.value = state.clock.elapsedTime;

      // 3. Composite to default framebuffer
      gl.setRenderTarget(null);
      gl.render(postResources.postScene, postResources.postCamera);
    } else {
      // Fast direct path on Low / Medium when no portal transition is active
      hadLastRttFrameRef.current = false;
      gl.setRenderTarget(null);
      gl.render(scene, camera);
    }

    // Expose live renderer telemetry snapshot for docs/PERF.md every 15 frames
    frameCounterRef.current += 1;
    if (frameCounterRef.current % 15 === 0 && typeof window !== 'undefined') {
      const storeFps = usePlaytestStore.getState().fps;
      const snap = infoSnapshotRef.current;
      snap.drawCalls = gl.info.render.calls;
      snap.triangles = gl.info.render.triangles;
      snap.points = gl.info.render.points;
      snap.lines = gl.info.render.lines;
      snap.geometries = gl.info.memory.geometries;
      snap.textures = gl.info.memory.textures;
      snap.programs = gl.info.programs ? gl.info.programs.length : 0;
      snap.resolvedTier = resolvedTier;
      snap.resolutionScale = resolutionScale;
      snap.dprCap = dprCap;
      snap.pixelRatio = Number(gl.getPixelRatio().toFixed(2));
      snap.fps = storeFps;
      snap.frameMs = Number(clampedMs.toFixed(2));
      snap.updatedAt = Date.now();
      window.__PLAYTEST_RENDERER_INFO__ = snap;
    }
  }, 1);

  return null;
}

interface SceneGraphProps extends PersistentSceneProps {}

function OverworldSceneGraph({
  pathname,
  resolvedTier,
  resolutionScale,
  dprCap,
  paused,
  onFrameDelta,
}: SceneGraphProps) {
  const spline = useMemo(() => createOverworldSpline(), []);
  const runtime = useMemo(() => createOverworldRuntimeState(), []);
  const paintBounds = useMemo(() => createPaintBoundsVector(), []);

  // Tier-scaled persistent paint-mask DataTexture (disposed cleanly on tier change/unmount)
  const paintBufferSize =
    resolvedTier === 'ultra'
      ? 512
      : resolvedTier === 'high'
        ? 512
        : resolvedTier === 'medium'
          ? 256
          : 128;

  const paintBuffer = useMemo(
    () => new SpatialPaintMaskBuffer(paintBufferSize),
    [paintBufferSize]
  );

  // Re-stamp already-painted worlds if paintBuffer is recreated on tier change
  useEffect(() => {
    const painted = usePlaytestStore.getState().telemetry.paintedWorlds;
    // Always stamp initial boot pad circle lightly
    paintBuffer.stampWorld(0, 10, 3.8, 0.75);
    if (painted.length > 0) {
      for (const zone of OVERWORLD_ZONES) {
        if (painted.includes(zone.slug)) {
          paintBuffer.stampWorld(
            zone.position[0],
            zone.position[2],
            zone.paintRadius,
            1.0
          );
        }
      }
    }
    return () => {
      paintBuffer.dispose();
    };
  }, [paintBuffer]);

  const handleSelectZone = useCallback(
    (zone: OverworldZoneConfig) => {
      runtime.targetT = zone.splineT;
    },
    [runtime]
  );

  const shadowMapSize =
    resolvedTier === 'ultra'
      ? 4096
      : resolvedTier === 'high'
        ? 2048
        : resolvedTier === 'medium'
          ? 1024
          : 512;
  const castShadows = resolvedTier !== 'low' && resolvedTier !== 'off';

  return (
    <>
      <color attach="background" args={['#0C0D10']} />

      {/* Architectural studio three-point matte lighting */}
      <ambientLight intensity={0.48} color="#D8DCE6" />
      <hemisphereLight args={['#E9E7E1', '#14161B', 0.45]} />
      <directionalLight
        position={[24, 42, 22]}
        intensity={1.45}
        color="#F7F5EE"
        castShadow={castShadows}
        shadow-mapSize-width={shadowMapSize}
        shadow-mapSize-height={shadowMapSize}
        shadow-camera-near={4}
        shadow-camera-far={165}
        shadow-camera-left={-36}
        shadow-camera-right={36}
        shadow-camera-top={36}
        shadow-camera-bottom={-120}
        shadow-bias={-0.0005}
      />
      <directionalLight
        position={[-18, 16, -32]}
        intensity={0.42}
        color="#8A8F98"
      />

      {/* 1.0 m Matte Clay-Concrete Measurement Ground */}
      <ClayConcreteGround
        runtime={runtime}
        paintMaskTexture={paintBuffer.texture}
        paintBounds={paintBounds}
        resolvedTier={resolvedTier}
        paused={paused}
      />

      {/* Boot Calibration Platform & Player Capsule */}
      <BootCapsule runtime={runtime} paused={paused} />

      {/* 8 Project World Dioramas along the Catmull-Rom Spline */}
      <OverworldDioramas
        runtime={runtime}
        paintBuffer={paintBuffer}
        paintBounds={paintBounds}
        resolvedTier={resolvedTier}
        paused={paused}
        onSelectZone={handleSelectZone}
      />

      {/* Environmental Storytelling Props (Spline Track, Rubber-Band Tether, Economy Pipe) */}
      <EnvironmentalProps spline={spline} paused={paused} />

      {/* Tier-Aware GPU Showcase (Instanced Blockout Tiles + GPU Ambient Dust) */}
      <TieredGpuInstances
        resolvedTier={resolvedTier}
        runtime={runtime}
        paintMaskTexture={paintBuffer.texture}
        paintBounds={paintBounds}
        paused={paused}
      />

      {/* Controls, Critically Damped Camera Follow & Spatial Paint Stamping */}
      <OverworldController
        pathname={pathname}
        spline={spline}
        runtime={runtime}
        paintBuffer={paintBuffer}
        paused={paused}
      />

      {/* Single-path WebGLRenderer Pipeline + Portal Route Transition Pass + Telemetry */}
      <RendererPipeline
        pathname={pathname}
        resolvedTier={resolvedTier}
        resolutionScale={resolutionScale}
        dprCap={dprCap}
        paused={paused}
        onFrameDelta={onFrameDelta}
      />
    </>
  );
}

/**
 * Primary Phase 4 WebGL Scene dynamically loaded by PersistentCanvasHost
 * ONLY when `mode !== 'recruiter' && resolvedTier !== 'off'`.
 */
export function PlaytestScene(props: PersistentSceneProps) {
  const { resolvedTier, dprCap, resolutionScale, paused } = props;

  if (resolvedTier === 'off') {
    return null;
  }

  const effectiveDpr = Math.max(
    0.5,
    Math.min(2, dprCap) * Math.max(0.5, resolutionScale)
  );
  const enableShadows = resolvedTier !== 'low';

  return (
    <Canvas
      style={{ width: '100%', height: '100%', display: 'block' }}
      dpr={[0.5, effectiveDpr]}
      shadows={enableShadows ? 'percentage' : false}
      frameloop={paused ? 'never' : 'always'}
      camera={{ position: [4.8, 5.8, 19.6], fov: 48, near: 0.25, far: 180 }}
      gl={{
        antialias: resolvedTier === 'high' || resolvedTier === 'ultra',
        powerPreference: resolvedTier === 'low' ? 'low-power' : 'high-performance',
        alpha: false,
        stencil: false,
        depth: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.0,
      }}
    >
      <OverworldSceneGraph {...props} />
    </Canvas>
  );
}
