import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { FloorDef } from '../../types/tower';
import { getCodeScreenTexture, getParkingStripeTexture } from '../../utils/textures';

/**
 * Corporate, Software Engineering, OS Build, Data Center & Repair builders.
 * Uses GPU Instancing for desks, monitors, chairs, server racks & vehicles to sustain 60 FPS!
 */
export const CorporateInterior: React.FC<{ floor: FloorDef }> = ({ floor }) => {
  const deskRef = useRef<THREE.InstancedMesh>(null);
  const monitorRef = useRef<THREE.InstancedMesh>(null);
  const rackRef = useRef<THREE.InstancedMesh>(null);
  const ledRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const codeTex = useMemo(() => getCodeScreenTexture(), []);
  const parkTex = useMemo(() => getParkingStripeTexture(), []);

  const deskPositions = useMemo(() => {
    const pts: Array<[number, number]> = [];
    for (let x = -17; x <= 17; x += 4.2) {
      if (Math.abs(x) < 9.5) continue;
      pts.push([x, 8.8], [x, 12.6], [x, -9.2]);
    }
    return pts;
  }, []);

  const rackPositions = useMemo(() => {
    const pts: Array<[number, number]> = [];
    for (let x = -16; x <= 16; x += 2.6) {
      if (Math.abs(x) < 9.0) continue;
      pts.push([x, 8.0], [x, 11.4], [x, -8.5], [x, -11.5]);
    }
    return pts;
  }, []);

  useEffect(() => {
    if (deskRef.current) {
      deskPositions.forEach(([x, z], i) => {
        dummy.position.set(x, 0.76, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(2.2, 0.08, 1.0);
        dummy.updateMatrix();
        deskRef.current!.setMatrixAt(i, dummy.matrix);
      });
      deskRef.current.instanceMatrix.needsUpdate = true;
    }
    if (monitorRef.current) {
      deskPositions.forEach(([x, z], i) => {
        dummy.position.set(x, 1.15, z - 0.28);
        dummy.scale.set(1.35, 0.56, 0.08);
        dummy.updateMatrix();
        monitorRef.current!.setMatrixAt(i, dummy.matrix);
      });
      monitorRef.current.instanceMatrix.needsUpdate = true;
    }
    if (rackRef.current && ledRef.current) {
      rackPositions.forEach(([x, z], i) => {
        dummy.position.set(x, 1.18, z);
        dummy.scale.set(0.95, 2.36, 1.15);
        dummy.updateMatrix();
        rackRef.current!.setMatrixAt(i, dummy.matrix);
        dummy.position.set(x, 1.18, z + 0.59);
        dummy.scale.set(0.68, 1.85, 0.05);
        dummy.updateMatrix();
        ledRef.current!.setMatrixAt(i, dummy.matrix);
      });
      rackRef.current.instanceMatrix.needsUpdate = true;
      ledRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [deskPositions, rackPositions, dummy]);

  if (floor.archetype === 'parking_deck') {
    return (
      <group>
        <mesh position={[0, 0.14, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[50, 38]} />
          <meshStandardMaterial map={parkTex} roughness={0.85} />
        </mesh>
        {[-18, -12, 12, 18].map((cx, i) => (
          <mesh key={cx} position={[cx, 0.58, 11.5]}>
            <boxGeometry args={[2.0, 1.05, 4.3]} />
            <meshStandardMaterial color={['#e2e8f0', '#0284c7', '#64748b', '#dc2626'][i]} metalness={0.78} roughness={0.28} />
          </mesh>
        ))}
        {[-16, -10, 10, 16].map((cx, i) => (
          <mesh key={`b-${cx}`} position={[cx, 0.58, -11.5]}>
            <boxGeometry args={[2.0, 1.05, 4.3]} />
            <meshStandardMaterial color={['#1e293b', '#f59e0b', '#cbd5e1', '#10b981'][i]} metalness={0.78} roughness={0.28} />
          </mesh>
        ))}
      </group>
    );
  }

  if (floor.archetype === 'store_room') {
    return (
      <group>
        {[-18, -13, 13, 18].map((sx) => (
          <group key={sx} position={[sx, 0, 10.5]}>
            <mesh position={[0, 1.35, 0]}>
              <boxGeometry args={[1.5, 2.7, 9.2]} />
              <meshStandardMaterial color="#475569" metalness={0.62} roughness={0.45} />
            </mesh>
            {[-2.8, 0, 2.8].map((cz) => (
              <mesh key={cz} position={[0, 1.65, cz]}>
                <boxGeometry args={[1.65, 0.72, 1.3]} />
                <meshStandardMaterial color="#d97706" roughness={0.7} />
              </mesh>
            ))}
          </group>
        ))}
        {[-15, 15].map((px) => (
          <mesh key={px} position={[px, 0.75, -11]}>
            <boxGeometry args={[3.4, 1.5, 2.2]} />
            <meshStandardMaterial color="#78716c" roughness={0.8} />
          </mesh>
        ))}
      </group>
    );
  }

  if (floor.archetype === 'server_datacenter') {
    return (
      <group>
        <instancedMesh ref={rackRef} args={[undefined, undefined, rackPositions.length]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#0f172a" metalness={0.82} roughness={0.3} />
        </instancedMesh>
        <instancedMesh ref={ledRef} args={[undefined, undefined, rackPositions.length]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={1.6} />
        </instancedMesh>
        {/* Overhead fiber-optic cable trays & liquid cooling pipes */}
        {[-12, 12].map((px) => (
          <mesh key={px} position={[px, 2.95, 9.5]}>
            <boxGeometry args={[8.5, 0.22, 0.65]} />
            <meshStandardMaterial color="#0ea5e9" emissive="#0284c7" emissiveIntensity={0.85} />
          </mesh>
        ))}
      </group>
    );
  }

  if (floor.archetype === 'meeting_conference') {
    return (
      <group>
        {/* Hero Executive Boardroom Table */}
        <mesh position={[0, 0.78, 10.6]} castShadow>
          <boxGeometry args={[9.5, 0.14, 3.2]} />
          <meshStandardMaterial color="#4a3525" roughness={0.38} metalness={0.18} />
        </mesh>
        <mesh position={[0, 0.39, 10.6]}>
          <boxGeometry args={[6.4, 0.76, 1.2]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.3} />
        </mesh>
        {/* Floating holographic presentation slab */}
        <mesh position={[0, 1.65, 10.6]}>
          <boxGeometry args={[3.2, 0.9, 0.08]} />
          <meshStandardMaterial map={codeTex} emissive="#38bdf8" emissiveIntensity={1.35} transparent opacity={0.88} />
        </mesh>
        {/* Chairs lining both sides */}
        {[-3.4, -1.7, 0, 1.7, 3.4].map((cx) => (
          <React.Fragment key={cx}>
            <mesh position={[cx, 0.52, 12.6]}>
              <boxGeometry args={[0.62, 0.92, 0.6]} />
              <meshStandardMaterial color="#1e293b" roughness={0.75} />
            </mesh>
            <mesh position={[cx, 0.52, 8.6]}>
              <boxGeometry args={[0.62, 0.92, 0.6]} />
              <meshStandardMaterial color="#1e293b" roughness={0.75} />
            </mesh>
          </React.Fragment>
        ))}
        {/* Presentation Wall Screen */}
        <mesh position={[0, 1.85, 15.2]}>
          <planeGeometry args={[7.8, 2.2]} />
          <meshStandardMaterial map={codeTex} emissive="#60a5fa" emissiveIntensity={0.65} />
        </mesh>
      </group>
    );
  }

  // Corporate Offices / Web Dev / OS Build / Hardware Repair (instanced multi-monitor pods!)
  const isRepair = floor.archetype === 'hardware_repair';
  const isDev = floor.archetype === 'web_dev' || floor.archetype === 'os_build';
  return (
    <group>
      <instancedMesh ref={deskRef} args={[undefined, undefined, deskPositions.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={isRepair ? '#475569' : isDev ? '#1e293b' : '#cbd5e1'} roughness={0.42} metalness={isRepair ? 0.6 : 0.15} />
      </instancedMesh>
      <instancedMesh ref={monitorRef} args={[undefined, undefined, deskPositions.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          map={codeTex}
          emissive={floor.accentColor}
          emissiveIntensity={isDev ? 1.15 : 0.55}
        />
      </instancedMesh>
      {/* Glass partition walls for executive corner & collaborative pods */}
      <mesh position={[-10.5, 1.6, 5.2]}>
        <boxGeometry args={[0.1, 3.2, 10.5]} />
        <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.22} roughness={0.08} />
      </mesh>
      <mesh position={[10.5, 1.6, 5.2]}>
        <boxGeometry args={[0.1, 3.2, 10.5]} />
        <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.22} roughness={0.08} />
      </mesh>
      {/* Potted indoor plants */}
      {[-19.5, 19.5].map((px) => (
        <group key={px} position={[px, 0, 14]}>
          <mesh position={[0, 0.4, 0]}>
            <cylinderGeometry args={[0.42, 0.34, 0.8, 10]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
          <mesh position={[0, 1.25, 0]}>
            <sphereGeometry args={[0.68, 10, 8]} />
            <meshStandardMaterial color="#15803d" roughness={0.85} />
          </mesh>
        </group>
      ))}
      {/* Repair drone cradle on Floors 50–55 */}
      {isRepair && (
        <mesh position={[-14, 1.25, 10]}>
          <torusGeometry args={[1.1, 0.14, 8, 24]} />
          <meshStandardMaterial color="#f97316" emissive="#f97316" emissiveIntensity={1.2} />
        </mesh>
      )}
    </group>
  );
};
