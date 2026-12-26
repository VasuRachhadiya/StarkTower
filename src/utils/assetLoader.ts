/**
 * Optional Blender `.glb` asset manifest & availability detector.
 * The app renders at 60 FPS with built-in procedural Three.js geometry immediately.
 * Dropping Draco-compressed `.glb` exports from `/blender_scripts/` into `/public/models/`
 * lets `probeGlbAsset()` return their URL so future custom models swap in cleanly with zero errors.
 */

export const MODEL_MANIFEST = {
  towerShell: '/models/stark_tower_shell.glb',
  starkSignage: '/models/stark_signage.glb',
  avengersEmblem: '/models/avengers_emblem.glb',
  quinjet: '/models/quinjet.glb',
  arcReactor: '/models/arc_reactor.glb',
  hallOfArmor: '/models/hall_of_armor.glb',
  dumeRobot: '/models/dume_robot.glb',
  nycLandmarks: '/models/nyc_landmarks.glb',
  furnitureKit: '/models/furniture_kit.glb',
} as const;

export type ModelAssetKey = keyof typeof MODEL_MANIFEST;

const availabilityCache = new Map<ModelAssetKey, boolean>();

export async function probeGlbAsset(key: ModelAssetKey): Promise<string | null> {
  const url = MODEL_MANIFEST[key];
  if (availabilityCache.has(key)) {
    return availabilityCache.get(key) ? url : null;
  }
  try {
    const res = await fetch(url, { method: 'HEAD' });
    const ct = res.headers.get('content-type') || '';
    const valid = res.ok && !ct.includes('text/html');
    availabilityCache.set(key, valid);
    return valid ? url : null;
  } catch {
    availabilityCache.set(key, false);
    return null;
  }
}
