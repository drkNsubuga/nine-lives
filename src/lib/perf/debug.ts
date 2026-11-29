import type { WebGLRenderer } from 'three';

/** `?debug=1` overlay: fps, frame ms, draw calls, triangles, tier, scale. No analytics, no network. */
export class DebugOverlay {
  private el: HTMLPreElement;
  private acc = 0;
  private frames = 0;
  private fps = 0;

  constructor(parent: HTMLElement) {
    this.el = document.createElement('pre');
    this.el.style.cssText = 'position:fixed;left:6px;bottom:6px;margin:0;padding:6px 8px;font:11px/1.3 monospace;color:#7fe0d0;background:#0b0d14cc;border-radius:6px;z-index:50;pointer-events:none';
    parent.appendChild(this.el);
  }

  frame(ms: number, renderer: WebGLRenderer, tier: string, scale: number): void {
    this.acc += ms;
    this.frames++;
    if (this.acc < 500) return;
    this.fps = Math.round((this.frames * 1000) / this.acc);
    const i = renderer.info.render;
    this.el.textContent = `fps ${this.fps}  ${(this.acc / this.frames).toFixed(1)} ms\ncalls ${i.calls}  tris ${i.triangles}\ntier ${tier}  scale ${scale.toFixed(2)}`;
    this.acc = 0;
    this.frames = 0;
  }

  dispose(): void {
    this.el.remove();
  }
}

export function isDebug(): boolean {
  return new URLSearchParams(location.search).get('debug') === '1' || /[?&]debug=1/.test(location.hash);
}
