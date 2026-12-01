import { AdditiveBlending, Color, MeshPhongMaterial, type IUniform } from 'three';

/**
 * Ghost skin: see-through body with a bright rim (fresnel), faint drifting scan bands and a flicker, so the figures
 * read as real people who are not quite there. Works on skinned (animated) meshes because it patches a built-in
 * material instead of replacing its shader. `uTime` and `uFade` are shared by every ghost.
 */
export function ghostMaterial(): { mat: MeshPhongMaterial; time: IUniform<number>; fade: IUniform<number> } {
  const time: IUniform<number> = { value: 0 };
  const fade: IUniform<number> = { value: 1 };
  const mat = new MeshPhongMaterial({
    color: new Color(0x6fd6c8), emissive: new Color(0x0d3a36), specular: 0x000000, shininess: 0,
    transparent: true, opacity: 0.35, depthWrite: false, blending: AdditiveBlending,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.uniforms.uFade = fade;
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform float uTime;\nuniform float uFade;\nvoid main() {')
      .replace(
        '#include <dithering_fragment>',
        `#include <dithering_fragment>
        vec3 vdir = normalize(vViewPosition);
        float rim = pow(1.0 - abs(dot(vdir, normalize(vNormal))), 2.2);
        float band = 0.75 + 0.25 * sin(gl_FragCoord.y * 0.35 + uTime * 6.0);
        float flicker = 0.85 + 0.15 * sin(uTime * 23.0) * sin(uTime * 7.3);
        gl_FragColor.rgb += vec3(0.55, 1.0, 0.92) * rim * 0.9;
        gl_FragColor.a = clamp((0.18 + rim * 0.85) * band * flicker * uFade, 0.0, 1.0);`,
      );
  };
  mat.customProgramCacheKey = () => 'nine-lives-ghost';
  return { mat, time, fade };
}
