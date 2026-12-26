import React, { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useTowerStore } from '../store/useTowerStore';

/**
 * Unified Camera Rig matching & elevating OneSoftwareOffice:
 * - Smooth 360° OrbitControls (left-drag rotate, right-drag / shift-drag pan, wheel logarithmic zoom)
 * - Smooth fly-to transitions for floor jumps, exterior hero shot, and door enter/exit clicks
 * - Toggleable WASD / Arrow Keys Walk-Through mode across any room or floor
 */
export const CameraRig: React.FC = () => {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const cameraRequest = useTowerStore((s) => s.cameraRequest);
  const cameraMode = useTowerStore((s) => s.cameraMode);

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
    if (!controls) return;
    const dt = Math.min(delta, 0.08);

    // Smooth camera fly-to (door open/enter, door close/exit, floor switch)
    if (transitioning.current) {
      const t = Math.min(1, dt * 4.8);
      camera.position.lerp(desiredPos.current, t);
      controls.target.lerp(desiredTarget.current, t);
      controls.update();
      if (
        camera.position.distanceTo(desiredPos.current) < 0.1 &&
        controls.target.distanceTo(desiredTarget.current) < 0.1
      ) {
        transitioning.current = false;
      }
      return;
    }

    // Keyboard WASD / Arrow panning & Walk-Through navigation
    const k = keys.current;
    const moveZ = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
    const moveX = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
    const moveY = (k.KeyE ? 1 : 0) - (k.KeyQ ? 1 : 0);

    if (moveX !== 0 || moveZ !== 0 || moveY !== 0) {
      const speed = cameraMode === 'walk' ? 9.5 : 42.0;
      camera.getWorldDirection(forwardVec.current);
      forwardVec.current.y = 0;
      forwardVec.current.normalize();
      rightVec.current.crossVectors(forwardVec.current, camera.up).normalize();

      const dx = (forwardVec.current.x * moveZ + rightVec.current.x * moveX) * speed * dt;
      const dz = (forwardVec.current.z * moveZ + rightVec.current.z * moveX) * speed * dt;
      const dy = moveY * speed * 0.65 * dt;

      camera.position.x += dx;
      camera.position.z += dz;
      camera.position.y += dy;
      controls.target.x += dx;
      controls.target.z += dz;
      controls.target.y += dy;
      controls.update();
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      enablePan
      screenSpacePanning
      enableZoom
      zoomSpeed={1.25}
      minDistance={1.5}
      maxDistance={640}
      minPolarAngle={0.08}
      maxPolarAngle={Math.PI * 0.9}
      mouseButtons={{
        LEFT: THREE.MOUSE.ROTATE,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.PAN,
      }}
      touches={{
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN,
      }}
      onStart={() => {
        transitioning.current = false;
      }}
    />
  );
};
