import React, { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { useTowerStore } from '../store/useTowerStore';
import { ActiveFloorStreamer } from './ActiveFloorStreamer';
import { CameraRig } from './CameraRig';
import { ExteriorShell } from './ExteriorShell';
import { LandingPadAndQuinjet } from './LandingPadAndQuinjet';
import { ManhattanSkyline } from './ManhattanSkyline';
import { TransitCore } from './TransitCore';

const LIGHTING_PRESETS = {
  day: {
    skyTop: '#2563a8',
    skyMid: '#7cb7e8',
    skyHorizon: '#dbeeff',
    fog: '#c9e2f6',
    hemiSky: '#f0f7ff',
    hemiGround: '#546070',
    hemiIntensity: 1.15,
    sunColor: '#fffbf2',
    sunPos: [220, 380, 260] as [number, number, number],
    sunIntensity: 2.3,
    ambient: 0.58,
    envTop: '#e0f2fe',
    envAccent: '#fef9e6',
    envGround: '#475569',
  },
  sunset: {
    skyTop: '#161b3a',
    skyMid: '#5a3a5e',
    skyHorizon: '#f4a261',
    fog: '#6a4658',
    hemiSky: '#fed7aa',
    hemiGround: '#1e1b4b',
    hemiIntensity: 0.95,
    sunColor: '#ffad66',
    sunPos: [-280, 175, 220] as [number, number, number],
    sunIntensity: 2.45,
    ambient: 0.48,
    envTop: '#fed7aa',
    envAccent: '#7dd3fc',
    envGround: '#1e293b',
  },
  night: {
    skyTop: '#020612',
    skyMid: '#07142b',
    skyHorizon: '#0f2744',
    fog: '#091a30',
    hemiSky: '#60a5fa',
    hemiGround: '#0b1220',
    hemiIntensity: 0.72,
    sunColor: '#b3d7ff',
    sunPos: [180, 300, 240] as [number, number, number],
    sunIntensity: 1.15,
    ambient: 0.44,
    envTop: '#38bdf8',
    envAccent: '#bae6fd',
    envGround: '#0f172a',
  },
};

/** Crisp local gradient sky dome (no external network requests, zero blurry flat background). */
const SkyDome: React.FC<{ top: string; mid: string; horizon: string }> = ({ top, mid, horizon }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uTop: { value: new THREE.Color(top) },
          uMid: { value: new THREE.Color(mid) },
          uHorizon: { value: new THREE.Color(horizon) },
        },
        vertexShader: `
          varying vec3 vPos;
          void main() {
            vPos = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uTop;
          uniform vec3 uMid;
          uniform vec3 uHorizon;
          varying vec3 vPos;
          void main() {
            float h = normalize(vPos).y;
            vec3 col = h > 0.0
              ? mix(uHorizon, mix(uMid, uTop, smoothstep(0.08, 0.72, h)), smoothstep(0.0, 0.28, h))
              : uHorizon * 0.45;
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    [top, mid, horizon],
  );

  return (
    <mesh material={mat} renderOrder={-1}>
      <sphereGeometry args={[1450, 32, 20]} />
    </mesh>
  );
};

/**
 * Razor-sharp R3F Canvas matching OneSoftwareOffice clarity:
 * - NO EffectComposer(multisampling={0}) — full native hardware MSAA antialiasing stays ON!
 * - Zero post-processing blur on floors, doors, staircases, or base!
 */
export const StarkTowerScene: React.FC = () => {
  const timeOfDay = useTowerStore((s) => s.timeOfDay);
  const lockdown = useTowerStore((s) => s.lockdown);
  const lp = LIGHTING_PRESETS[timeOfDay];

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [215, 315, 445], fov: 44, near: 0.1, far: 3000 }}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.06,
      }}
      className="w-full h-full"
      aria-label="Interactive 3D architectural model of Stark Tower, a 93-floor skyscraper in Midtown Manhattan"
      role="img"
    >
      <color attach="background" args={[lockdown ? '#1a0505' : lp.fog]} />
      <SkyDome
        top={lockdown ? '#2d0606' : lp.skyTop}
        mid={lockdown ? '#450a0a' : lp.skyMid}
        horizon={lockdown ? '#7f1d1d' : lp.skyHorizon}
      />
      <fog attach="fog" args={[lockdown ? '#260808' : lp.fog, 1050, 2600]} />

      <ambientLight intensity={lp.ambient} />
      <hemisphereLight args={[lp.hemiSky, lp.hemiGround, lp.hemiIntensity]} />
      <directionalLight
        position={lp.sunPos}
        intensity={lp.sunIntensity}
        color={lp.sunColor}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
        shadow-camera-far={1000}
        shadow-camera-left={-190}
        shadow-camera-right={190}
        shadow-camera-top={400}
        shadow-camera-bottom={-40}
      />
      <directionalLight position={[-190, 210, -190]} intensity={0.78} color="#8fd3ff" />

      {/* Crisp 256px local procedural IBL reflections (zero CDN network requests) */}
      <Environment resolution={256} frames={1} environmentIntensity={timeOfDay === 'night' ? 0.45 : 0.62}>
        <Lightformer form="ring" intensity={1.9} position={[0, 12, 0]} rotation={[Math.PI / 2, 0, 0]} scale={22} color={lp.envTop} />
        <Lightformer form="rect" intensity={2.5} position={[-14, 6, 8]} rotation={[0, Math.PI / 3, 0]} scale={[14, 8, 1]} color={lp.envAccent} />
        <Lightformer form="rect" intensity={1.2} position={[14, 4, -8]} rotation={[0, -Math.PI / 3, 0]} scale={[14, 8, 1]} color="#7dd3fc" />
        <Lightformer form="rect" intensity={0.6} position={[0, -10, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[30, 30, 1]} color={lp.envGround} />
      </Environment>

      {timeOfDay !== 'day' && (
        <Stars radius={850} depth={80} count={2200} factor={3.2} saturation={0.35} fade speed={0.25} />
      )}

      <ManhattanSkyline timeOfDay={timeOfDay} />
      <ExteriorShell timeOfDay={timeOfDay} />
      <LandingPadAndQuinjet night={timeOfDay === 'night'} />
      <TransitCore />
      <ActiveFloorStreamer />
      <CameraRig />
    </Canvas>
  );
};
