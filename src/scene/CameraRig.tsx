import React, { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useTowerStore } from '../store/useTowerStore';

/**
 * Exact OneSoftwareOffice smooth camera movement feel adapted for a 93-floor skyscraper:
 * - Toggleable `panMode`: when ON, left-drag moves freely right/left/up/down in ANY direction!
 * - When `panMode` is OFF: left-drag smoothly orbits 360°, right-drag (or Shift+drag) pans freely!
 * - Damping 0.08, smooth logarithmic scroll zoom, stops accidental underground flipping unless on basement floors.
 */
export const CameraRig: React.FC = () => {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const cameraRequest = useTowerStore((s) => s.cameraRequest);
  const cameraMode = useTowerStore((s) => s.cameraMode);
  const panMode = useTowerStore((s) => s.panMode);
  const activeFloor = useTowerStore((s) => s.activeFloor);
  const ridingLift = useTowerStore((s) => s.ridingLift);

  const desiredPos = useRef(new THREE.Vector3(...cameraRequest.position));
  const desiredTarget = useRef(new THREE.Vector3(...cameraRequest.target));
  const transitioning = useRef(false);
  const keys = useRef<Record<string, boolean>>({});
  const forwardVec = useRef(new THREE.Vector3());
  const rightVec = useRef(new THREE.Vector3());

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      keys.current[e.code] = true;
    };
    const up = (e: KeyboardEvent) => {
      keys.current[e.code] = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  useEffect(() => {
    desiredPos.current.set(...cameraRequest.position);
    desiredTarget.current.set(...cameraRequest.target);
    if (cameraRequest.instant && controlsRef.current) {
      camera.position.copy(desiredPos.current);
      controlsRef.current.target.copy(desiredTarget.current);
      controlsRef.current.update();
      transitioning.current = false;
    } else {
      transitioning.current = true;
    }
  }, [camera, cameraRequest]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls || ridingLift) return;
    const dt = Math.min(delta, 0.08);

    if (transitioning.current) {
      const t = Math.min(1, dt * 4.5);
      camera.position.lerp(desiredPos.current, t);
      controls.target.lerp(desiredTarget.current, t);
      controls.update();
      if (
        camera.position.distanceTo(desiredPos.current) < 0.08 &&
        controls.target.distanceTo(desiredTarget.current) < 0.08
      ) {
        transitioning.current = false;
      }
      return;
    }

    const k = keys.current;
    const moveZ = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
    const moveX = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
    const moveY = (k.KeyE ? 1 : 0) - (k.KeyQ ? 1 : 0);

    if (moveX !== 0 || moveZ !== 0 || moveY !== 0) {
      const speed = cameraMode === 'walk' ? 10.5 : 46.0;
      camera.getWorldDirection(forwardVec.current);
      forwardVec.current.y = 0;
      forwardVec.current.normalize();
      rightVec.current.crossVectors(forwardVec.current, camera.up).normalize();

      const dx = (forwardVec.current.x * moveZ + rightVec.current.x * moveX) * speed * dt;
      const dz = (forwardVec.current.z * moveZ + rightVec.current.z * moveX) * speed * dt;
      const dy = moveY * speed * 0.72 * dt;

      camera.position.x += dx;
      camera.position.z += dz;
      camera.position.y += dy;
      controls.target.x += dx;
      controls.target.z += dz;
      controls.target.y += dy;
      controls.update();
    }
  });

  // Match OneSoftwareOffice exact feel: prevent flipping underground unless inspecting basement B3–B1
  const maxPolar = activeFloor < 1 ? Math.PI * 0.88 : Math.PI * 0.488;

  // Update OrbitControls target gently after finishing a lift ride so orbit resumes right outside the cabin!
  const prevRidingRef = useRef(ridingLift);
  useEffect(() => {
    if (prevRidingRef.current && !ridingLift && controlsRef.current) {
      const fwd = new THREE.Vector3();
      camera.getWorldDirection(fwd);
      controlsRef.current.target.copy(camera.position).addScaledVector(fwd, 8);
      controlsRef.current.update();
    }
    prevRidingRef.current = ridingLift;
  }, [ridingLift, camera]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={!ridingLift}
      enableDamping
      dampingFactor={0.08}
      enablePan
      screenSpacePanning
      enableZoom
      zoomSpeed={1.2}
      panSpeed={1.15}
      minDistance={1.2}
      maxDistance={920}
      minPolarAngle={0.14}
      maxPolarAngle={maxPolar}
      mouseButtons={{
        LEFT: panMode ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.PAN,
      }}
      touches={{
        ONE: panMode ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN,
      }}
      onStart={() => {
        transitioning.current = false;
      }}
    />
  );
};
