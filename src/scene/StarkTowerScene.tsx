import React from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer, Stars } from '@react-three/drei';
import { Bloom, EffectComposer, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { useTowerStore } from '../store/useTowerStore';
import { ActiveFloorStreamer } from './ActiveFloorStreamer';
import { CameraRig } from './CameraRig';
import { ExteriorShell } from './ExteriorShell';
import { LandingPadAndQuinjet } from './LandingPadAndQuinjet';
import { ManhattanSkyline } from './ManhattanSkyline';
import { TransitCore } from './TransitCore';

const LIGHTING_PRESETS = {
  day: {
    bg: '#89bce0',
    fog: '#a7cde8',
    hemiSky: '#d8eeff',
    hemiGround: '#475569',
    hemiIntensity: 1.0,
    sunColor: '#fff7e6',
    sunPos: [220, 340, 260] as [number, number, number],
    sunIntensity: 2.2,
    ambient: 0.45,
    envTop: '#e0f2fe',
    envAccent: '#fef3c7',
    envGround: '#334155',
  },
  sunset: {
    bg: '#1c1830',
    fog: '#4c2c42',
    hemiSky: '#fdba74',
    hemiGround: '#1e1b4b',
    hemiIntensity: 0.85,
    sunColor: '#ff9b54',
    sunPos: [-260, 145, 190] as [number, number, number],
    sunIntensity: 2.4,
    ambient: 0.35,
    envTop: '#fdba74',
    envAccent: '#38bdf8',
    envGround: '#1e1b4b',
  },
  night: {
    bg: '#020814',
    fog: '#051021',
    hemiSky: '#38bdf8',
    hemiGround: '#020617',
    hemiIntensity: 0.52,
    sunColor: '#93c5fd',
    sunPos: [180, 280, 240] as [number, number, number],
    sunIntensity: 0.85,
    ambient: 0.28,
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
      dpr={[1, 1.75]}
      camera={{ position: [148, 225, 290], fov: 46, near: 0.25, far: 2200 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      className="w-full h-full"
      aria-label="Interactive 3D architectural model of Velta Tower, a 93-floor skyscraper with Midtown skyline"
      role="img"
    >
      <color attach="background" args={[lockdown ? '#1a0505' : lp.bg]} />
      <fog attach="fog" args={[lockdown ? '#260808' : lp.fog, 280, 980]} />

      {/* Dynamic Atmosphere Lighting */}
      <ambientLight intensity={lp.ambient} />
      <hemisphereLight args={[lp.hemiSky, lp.hemiGround, lp.hemiIntensity]} />
      <directionalLight
        position={lp.sunPos}
        intensity={lp.sunIntensity}
        color={lp.sunColor}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-far={900}
        shadow-camera-left={-180}
        shadow-camera-right={180}
        shadow-camera-top={380}
        shadow-camera-bottom={-40}
      />
      <directionalLight position={[-180, 200, -180]} intensity={0.6} color="#38bdf8" />

      {/* Local procedural IBL Environment — ZERO external CDN network requests (GDPR-clean & offline-ready!) */}
      <Environment resolution={128} frames={1} environmentIntensity={timeOfDay === 'night' ? 0.42 : 0.68}>
        <Lightformer form="ring" intensity={1.8} position={[0, 12, 0]} rotation={[Math.PI / 2, 0, 0]} scale={22} color={lp.envTop} />
        <Lightformer form="rect" intensity={2.2} position={[-14, 6, 8]} rotation={[0, Math.PI / 3, 0]} scale={[14, 8, 1]} color={lp.envAccent} />
        <Lightformer form="rect" intensity={0.9} position={[14, 4, -8]} rotation={[0, -Math.PI / 3, 0]} scale={[14, 8, 1]} color="#7dd3fc" />
        <Lightformer form="rect" intensity={0.5} position={[0, -10, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[30, 30, 1]} color={lp.envGround} />
      </Environment>

      {timeOfDay !== 'day' && (
        <Stars radius={680} depth={80} count={2400} factor={3.2} saturation={0.4} fade speed={0.4} />
      )}

      {/* Full 360° City Skyline Backdrop */}
      <ManhattanSkyline timeOfDay={timeOfDay} />

      {/* Original 93-Story Velta Tower Exterior Shell + VELTA / Horizon Signage */}
      <ExteriorShell timeOfDay={timeOfDay} />

      {/* Floor 80 Cantilevered Landing Pad, Gantry Walkway & VTOL Interceptor */}
      <LandingPadAndQuinjet night={timeOfDay === 'night'} />

      {/* Central Vertical Transit Core (5 Lift Banks + 3 Concrete Stairwells) */}
      <TransitCore />

      {/* Dynamic Floor Streamer (activeFloor +/- 1 + linked duplexes, real doors & living NPCs) */}
      <ActiveFloorStreamer />

      {/* Unified Orbit / Zoom / Pan / Walk-Through Camera Controls */}
      <CameraRig />

      {/* Subtle Bloom for Pulse Reactor, Signage, Holograms & City Lights */}
      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur luminanceThreshold={1.08} intensity={0.42} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    </Canvas>
  );
};
