/**
 * Which model set a device gets. 'hq' = detailed, textured (PBR) hero models, about 6 MB more to download and roughly
 * 150 MB of GPU memory; 'lite' = the small low-poly set. Decided once per ride from what the browser reports.
 */
export type AssetTier = 'hq' | 'lite';

export interface DeviceInfo {
  /** navigator.deviceMemory in GB (Chrome, Edge, Android). Undefined on Safari and Firefox. */
  memoryGB?: number;
  cores?: number;
  mobile: boolean;
  maxTextureSize: number;
  saveData: boolean;
}

/** Pure decision, so it can be tested: the player's setting wins, otherwise memory, cores and GPU limits decide. */
export function chooseAssetTier(d: DeviceInfo, quality: 'auto' | 'low' | 'medium' | 'high', dataLight: boolean): AssetTier {
  if (dataLight || d.saveData || quality === 'low') return 'lite';
  if (d.maxTextureSize < 4096) return 'lite';
  const mem = d.memoryGB ?? (d.mobile ? 3 : 8); // unknown: assume a typical phone or a typical laptop
  if (quality === 'high') return mem >= 4 ? 'hq' : 'lite';
  if (mem < 6) return 'lite';
  return (d.cores ?? 4) >= (d.mobile ? 6 : 4) ? 'hq' : 'lite';
}

/** Reads the live browser values (safe without a DOM). */
export function readDevice(): DeviceInfo {
  if (typeof navigator === 'undefined') return { mobile: false, maxTextureSize: 0, saveData: false };
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  let max = 0;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    max = gl ? (gl.getParameter(gl.MAX_TEXTURE_SIZE) as number) : 0;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch { /* no WebGL */ }
  return {
    memoryGB: nav.deviceMemory,
    cores: nav.hardwareConcurrency,
    mobile: /Android|iPhone|iPad|Mobile/i.test(nav.userAgent),
    maxTextureSize: max,
    saveData: !!nav.connection?.saveData,
  };
}
