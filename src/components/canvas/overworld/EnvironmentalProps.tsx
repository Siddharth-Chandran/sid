'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { usePlaytestStore } from '@/lib/store';
import { OVERWORLD_ZONES } from '@/components/canvas/overworld/worldConfig';

interface EnvironmentalPropsProps {
  spline: THREE.CatmullRomCurve3;
  paused: boolean;
}

const SLEEPER_COUNT = 120;
const PIPE_PIP_COUNT = 20;

/**
 * Environmental Storytelling Props placed between zones along the Overworld spline:
 * 1. Designer Spline Track Rib (continuous Catmull-Rom rail + instanced 1.0 m cross-tie sleepers)
 * 2. Rubber-Band Tether Line (elastic tether connecting oscillating lead & trailing racer pods)
 * 3. Economy Faucet-and-Sink Pipe (faucet valve -> central reservoir -> sink drain + flowing pips)
 * 4. Zone Coordinate Metric Poles
 * Zero per-frame heap allocations; halts kinetic motion in Reduced/Calm mode.
 */
export function EnvironmentalProps({ spline, paused }: EnvironmentalPropsProps) {
  const sleepersRef = useRef<THREE.InstancedMesh>(null);
  const pipePipsRef = useRef<THREE.InstancedMesh>(null);
  const leadPodRef = useRef<THREE.Mesh>(null);
  const chasePodRef = useRef<THREE.Mesh>(null);
  const tetherBeamRef = useRef<THREE.Mesh>(null);

  // Pre-allocated scratch math objects (zero allocations inside useFrame)
  const scratch = useMemo(
    () => ({
      pos: new THREE.Vector3(),
      tan: new THREE.Vector3(),
      up: new THREE.Vector3(0, 1, 0),
      quat: new THREE.Quaternion(),
      scale: new THREE.Vector3(1, 1, 1),
      mat: new THREE.Matrix4(),
      lookMat: new THREE.Matrix4(),
      target: new THREE.Vector3(),
    }),
    []
  );

  const resources = useMemo(() => {
    const trackTubeGeo = new THREE.TubeGeometry(spline, 140, 0.085, 6, false);
    const sleeperGeo = new THREE.BoxGeometry(1.7, 0.06, 0.14);
    const poleGeo = new THREE.BoxGeometry(0.08, 1.4, 0.08);
    const poleCapGeo = new THREE.BoxGeometry(0.26, 0.12, 0.26);
    const podGeo = new THREE.BoxGeometry(0.62, 0.34, 1.05);
    const tetherGeo = new THREE.CylinderGeometry(0.045, 0.045, 1.0, 6);
    tetherGeo.rotateX(Math.PI * 0.5); // align length along Z for clean scaling

    const pipeHorizontalGeo = new THREE.CylinderGeometry(0.22, 0.22, 7.6, 10);
    pipeHorizontalGeo.rotateZ(Math.PI * 0.5);
    const pipeVerticalGeo = new THREE.CylinderGeometry(0.26, 0.26, 2.2, 10);
    const reservoirGeo = new THREE.CylinderGeometry(0.75, 0.75, 1.65, 12);
    const valveGeo = new THREE.TorusGeometry(0.45, 0.08, 8, 16);
    const pipGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);

    const railMat = new THREE.MeshStandardMaterial({
      color: '#4E5463',
      roughness: 0.78,
      metalness: 0.1,
    });
    const sleeperMat = new THREE.MeshStandardMaterial({
      color: '#2A2D36',
      roughness: 0.9,
      metalness: 0.0,
    });
    const limeMat = new THREE.MeshBasicMaterial({
      color: '#C6F432',
    });
    const pipeConcreteMat = new THREE.MeshStandardMaterial({
      color: '#343946',
      roughness: 0.86,
      metalness: 0.05,
    });
    const sinkAccentMat = new THREE.MeshStandardMaterial({
      color: '#E85D3F',
      roughness: 0.75,
      metalness: 0.05,
    });
    const pipMat = new THREE.MeshBasicMaterial({
      color: '#C6F432',
    });
    const podLeadMat = new THREE.MeshStandardMaterial({
      color: '#E9E7E1',
      roughness: 0.7,
      metalness: 0.1,
    });
    const podChaseMat = new THREE.MeshStandardMaterial({
      color: '#8A8F98',
      roughness: 0.78,
      metalness: 0.1,
    });

    return {
      trackTubeGeo,
      sleeperGeo,
      poleGeo,
      poleCapGeo,
      podGeo,
      tetherGeo,
      pipeHorizontalGeo,
      pipeVerticalGeo,
      reservoirGeo,
      valveGeo,
      pipGeo,
      railMat,
      sleeperMat,
      limeMat,
      pipeConcreteMat,
      sinkAccentMat,
      pipMat,
      podLeadMat,
      podChaseMat,
    };
  }, [spline]);

  // Bake static spline track sleepers once on mount
  useEffect(() => {
    const mesh = sleepersRef.current;
    if (!mesh) return;

    const { pos, tan, up, quat, scale, mat, lookMat, target } = scratch;
    scale.set(1, 1, 1);

    for (let i = 0; i < SLEEPER_COUNT; i += 1) {
      const t = i / (SLEEPER_COUNT - 1);
      spline.getPointAt(t, pos);
      spline.getTangentAt(t, tan).normalize();
      pos.y = 0.03;
      target.copy(pos).add(tan);
      lookMat.lookAt(pos, target, up);
      quat.setFromRotationMatrix(lookMat);
      mat.compose(pos, quat, scale);
      mesh.setMatrixAt(i, mat);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [spline, scratch]);

  useEffect(() => {
    return () => {
      resources.trackTubeGeo.dispose();
      resources.sleeperGeo.dispose();
      resources.poleGeo.dispose();
      resources.poleCapGeo.dispose();
      resources.podGeo.dispose();
      resources.tetherGeo.dispose();
      resources.pipeHorizontalGeo.dispose();
      resources.pipeVerticalGeo.dispose();
      resources.reservoirGeo.dispose();
      resources.valveGeo.dispose();
      resources.pipGeo.dispose();
      resources.railMat.dispose();
      resources.sleeperMat.dispose();
      resources.limeMat.dispose();
      resources.pipeConcreteMat.dispose();
      resources.sinkAccentMat.dispose();
      resources.pipMat.dispose();
      resources.podLeadMat.dispose();
      resources.podChaseMat.dispose();
    };
  }, [resources]);

  // Animate rubber-band tether and economy faucet-to-sink resource pips
  useFrame((state) => {
    if (paused) return;
    const { motionMode } = usePlaytestStore.getState();
    const isReduced = motionMode === 'reduced' || motionMode === 'calm';
    const t = isReduced ? 0.5 : state.clock.elapsedTime;

    // 1. Rubber-Band Tether Line (between zones 01 & 02 around Z = -11)
    if (leadPodRef.current && chasePodRef.current && tetherBeamRef.current) {
      const leadZ = -2.2 + Math.sin(t * 0.95) * 2.1;
      // Trailing racer compresses/relaxes with elastic lag behind lead racer
      const chaseZ = 1.9 + Math.sin(t * 0.95 - 0.85) * 1.45;
      leadPodRef.current.position.set(-0.6, 0.36, leadZ);
      chasePodRef.current.position.set(0.6, 0.36, chaseZ);

      const midX = 0;
      const midZ = (leadZ + chaseZ) * 0.5;
      const dx = 1.2;
      const dz = chaseZ - leadZ;
      const dist = Math.hypot(dx, dz);

      tetherBeamRef.current.position.set(midX, 0.42, midZ);
      tetherBeamRef.current.rotation.y = Math.atan2(dx, dz);
      tetherBeamRef.current.scale.set(1, 1, Math.max(0.2, dist));
    }

    // 2. Economy Faucet-and-Sink flowing pips (between zones 03 & 04 around Z = -39)
    const pips = pipePipsRef.current;
    if (pips) {
      const { pos, quat, scale, mat } = scratch;
      quat.identity();
      for (let i = 0; i < PIPE_PIP_COUNT; i += 1) {
        const phase = ((i / PIPE_PIP_COUNT) + t * 0.16) % 1.0;
        const px = THREE.MathUtils.lerp(-3.5, 3.5, phase);
        // Gentle arc into central reservoir and out toward sink
        const reservoirDip = Math.exp(-px * px * 0.8) * -0.45;
        pos.set(px, 2.25 + reservoirDip, 0);
        const s = 0.72 + Math.sin(phase * Math.PI) * 0.38;
        scale.set(s, s, s);
        mat.compose(pos, quat, scale);
        pips.setMatrixAt(i, mat);
      }
      pips.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group name="overworld-environmental-props">
      {/* 1. Continuous Designer Spline Track Rib */}
      <mesh
        geometry={resources.trackTubeGeo}
        material={resources.railMat}
        position={[0, 0.08, 0]}
        receiveShadow
      />
      <instancedMesh
        ref={sleepersRef}
        args={[resources.sleeperGeo, resources.sleeperMat, SLEEPER_COUNT]}
        frustumCulled={false}
      />

      {/* 2. Rubber-Band AI Tether Rig (between Zones 01 & 02) */}
      <group position={[5.6, 0, -11]} name="prop-rubber-band-tether">
        <mesh
          ref={leadPodRef}
          geometry={resources.podGeo}
          material={resources.podLeadMat}
          position={[-0.6, 0.36, -2.0]}
          castShadow
        />
        <mesh
          ref={chasePodRef}
          geometry={resources.podGeo}
          material={resources.podChaseMat}
          position={[0.6, 0.36, 1.8]}
          castShadow
        />
        <mesh
          ref={tetherBeamRef}
          geometry={resources.tetherGeo}
          material={resources.limeMat}
          position={[0, 0.42, 0]}
        />
      </group>

      {/* 3. Economy Faucet-and-Sink Pipe Manifold (between Zones 03 & 04) */}
      <group position={[-4.5, 0, -39]} rotation={[0, 0.22, 0]} name="prop-economy-faucet-sink">
        {/* Faucet Intake Column & Valve */}
        <mesh
          geometry={resources.pipeVerticalGeo}
          material={resources.pipeConcreteMat}
          position={[-3.6, 1.1, 0]}
          castShadow
        />
        <mesh
          geometry={resources.valveGeo}
          material={resources.limeMat}
          position={[-3.6, 2.45, 0]}
          rotation={[Math.PI * 0.5, 0, 0]}
        />
        {/* Overhead Conduit Pipe */}
        <mesh
          geometry={resources.pipeHorizontalGeo}
          material={resources.pipeConcreteMat}
          position={[0, 2.25, 0]}
          castShadow
        />
        {/* Central Balance Reservoir */}
        <mesh
          geometry={resources.reservoirGeo}
          material={resources.pipeConcreteMat}
          position={[0, 1.15, 0]}
          castShadow
        />
        {/* Sink Drain Column & Accent Collar */}
        <mesh
          geometry={resources.pipeVerticalGeo}
          material={resources.pipeConcreteMat}
          position={[3.6, 1.1, 0]}
          castShadow
        />
        <mesh
          geometry={resources.valveGeo}
          material={resources.sinkAccentMat}
          position={[3.6, 0.35, 0]}
          rotation={[Math.PI * 0.5, 0, 0]}
        />
        {/* Flowing Instanced Currency Pips */}
        <instancedMesh
          ref={pipePipsRef}
          args={[resources.pipGeo, resources.pipMat, PIPE_PIP_COUNT]}
          frustumCulled={false}
        />
      </group>

      {/* 4. Metric Waypoint Poles beside each Diorama Entrance */}
      {OVERWORLD_ZONES.map((zone) => (
        <group
          key={`pole-${zone.slug}`}
          position={[
            zone.position[0] - zone.side * 4.2,
            0,
            zone.position[2] + 3.0,
          ]}
        >
          <mesh
            geometry={resources.poleGeo}
            material={resources.pipeConcreteMat}
            position={[0, 0.7, 0]}
          />
          <mesh
            geometry={resources.poleCapGeo}
            material={resources.limeMat}
            position={[0, 1.44, 0]}
          />
        </group>
      ))}
    </group>
  );
}
