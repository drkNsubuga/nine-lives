import { CubeTexture, SRGBColorSpace } from 'three';

/**
 * A tiny night environment (six 64 px canvases): a dark sky, a hazy horizon and a row of warm street lamps.
 * Wet tarmac, mud and puddles reflect it, which reads as real wet-road sheen at almost no cost (no extra render pass).
 * Returns null without a DOM (tests).
 */
export function nightEnvMap(): CubeTexture | null {
  if (typeof document === 'undefined') return null;
  const S = 64;
  const face = (side: boolean, top: boolean, bottom: boolean, seed: number): HTMLCanvasElement => {
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d')!;
    if (top) { g.fillStyle = '#05070d'; g.fillRect(0, 0, S, S); return c; }
    if (bottom) { g.fillStyle = '#0b0c10'; g.fillRect(0, 0, S, S); return c; }
    const grd = g.createLinearGradient(0, 0, 0, S);
    grd.addColorStop(0, '#05070d');
    grd.addColorStop(0.5, '#1a2430');
    grd.addColorStop(0.58, '#2a2a2c');
    grd.addColorStop(1, '#0b0c10');
    g.fillStyle = grd;
    g.fillRect(0, 0, S, S);
    if (side) {
      // warm lamps and a cool sign glow along the horizon
      for (let i = 0; i < 4; i++) {
        const x = ((i * 17 + seed * 23) % S) + 4;
        const y = 26 + ((i * 7 + seed) % 5);
        const warm = (i + seed) % 3 !== 0;
        const r = g.createRadialGradient(x, y, 0, x, y, 7);
        r.addColorStop(0, warm ? 'rgba(255,200,120,1)' : 'rgba(150,220,210,0.9)');
        r.addColorStop(1, 'rgba(255,160,60,0)');
        g.fillStyle = r;
        g.fillRect(x - 8, y - 8, 16, 16);
      }
    }
    return c;
  };
  // +x, -x, +y, -y, +z, -z
  const tex = new CubeTexture([face(true, false, false, 1), face(true, false, false, 2), face(false, true, false, 0), face(false, false, true, 0), face(true, false, false, 3), face(true, false, false, 4)]);
  tex.colorSpace = SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
