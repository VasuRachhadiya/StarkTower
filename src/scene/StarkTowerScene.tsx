import React from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer, Stars } from '@react-three/drei';
import { Bloom, EffectComposer, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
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
    bg: '#86bde3',
    fog: '#b2d4ec',
    hemiSky: '#e8f4ff',
    hemiGround: '#475569',
    hemiIntensity: 1.05,
    sunColor: '#fff9ed',
    sunPos: [220, 360, 260] as [number, number, number],
    sunIntensity: 2.35,
    ambient: 0.48,
    envTop: '#e0f2fe',
    envAccent: '#fef3c7',
    envGround: '#334155',
  },
  sunset: {
    bg: '#242038',
    fog: '#5e3c52',
    hemiSky: '#fdba74',
    hemiGround: '#1e1b4b',
    hemiIntensity: 0.9,
    sunColor: '#ffa866',
    sunPos: [-260, 185, 220] as [number, number, number],
    sunIntensity: 2.5,
    ambient: 0.38,
    envTop: '#fdba74',
    envAccent: '#38bdf8',
    envGround: '#1e1b4b',
  },
  night: {
    bg: '#040c1a',
    fog: '#071426',
    hemiSky: '#38bdf8',
    hemiGround: '#020617',
    hemiIntensity: 0.62,
    sunColor: '#a5d4ff',
    sunPos: [180, 280, 240] as [number, number, number],
    sunIntensity: 1.0,
    ambient: 0.34,
    envTop: '#0ea5e9',
    envAccent: '#38bdf8',
    envGround: '#020617',
  },
};

export const StarkTowerScene: React.FC = () => {
  const timeOfDay = useTowerStore((s) => s.timeOfDay);
  const lockdown = useTowerStore((s) => s.lockdown);
  const lp = LIGHTING_PRESETS[timeOfDay];

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [148, 225, 310], fov: 44, near: 0.4, far: 2400 }}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.04,
      }}
      className="w-full h-full"
      aria-label="Interactive 3D architectural model of Stark Tower, a 93-floor skyscraper in Midtown Manhattan"
      role="img"
    >
      <color attach="background" args={[lockdown ? '#1a0505' : lp.bg]} />
      {/* Distant crisp fog so Stark Tower and Grand Central base remain razor sharp */}
      <fog attach="fog" args={[lockdown ? '#260808' : lp.fog, 540, 1650]} />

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
        shadow-camera-far={950}
        shadow-camera-left={-180}
        shadow-camera-right={180}
        shadow-camera-top={390}
        shadow-camera-bottom={-40}
      />
      <directionalLight position={[-180, 210, -180]} intensity={0.72} color="#7dd3fc" />

      {/* Local procedural IBL reflections — zero external CDN requests */}
      <Environment resolution={128} frames={1} environmentIntensity={timeOfDay === 'night' ? 0.48 : 0.72}>
        <Lightformer form="ring" intensity={1.8} position={[0, 12, 0]} rotation={[Math.PI / 2, 0, 0]} scale={22} color={lp.envTop} />
        <Lightformer form="rect" intensity={2.4} position={[-14, 6, 8]} rotation={[0, Math.PI / 3, 0]} scale={[14, 8, 1]} color={lp.envAccent} />
        <Lightformer form="rect" intensity={1.0} position={[14, 4, -8]} rotation={[0, -Math.PI / 3, 0]} scale={[14, 8, 1]} color="#7dd3fc" />
        <Lightformer form="rect" intensity={0.55} position={[0, -10, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[30, 30, 1]} color={lp.envGround} />
      </Environment>

      {timeOfDay !== 'day' && (
        <Stars radius={780} depth={80} count={2400} factor={3.2} saturation={0.4} fade speed={0.35} />
      )}

      <ManhattanSkyline timeOfDay={timeOfDay} />
      <ExteriorShell timeOfDay={timeOfDay} />
      <LandingPadAndQuinjet night={timeOfDay === 'night'} />
      <TransitCore />
      <ActiveFloorStreamer />
      <CameraRig />

      {/* High-threshold subtle bloom: only Arc Reactor, STARK letters, & beacons glow — base stays razor sharp! */}
      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur luminanceThreshold={1.38} intensity={0.28} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    </Canvas>
  );
};
