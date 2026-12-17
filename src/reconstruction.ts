import * as THREE from 'three';

/** Optional spatial reconstruction. Sample linear HDR before the final exposure and sRGB conversion. */
export class Reconstruction {
  private readonly target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
  private readonly camera = new THREE.Camera();
  private readonly step = new THREE.Vector2();
  private readonly quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { uScene: { value: this.target.texture }, uStep: { value: this.step } },
    vertexShader: `
      varying vec2 vUV;
      void main() {
        vUV = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }`,
    fragmentShader: `
      varying vec2 vUV;
      uniform sampler2D uScene;
      uniform vec2 uStep;
      void main() {
        vec3 c = texture2D(uScene, vUV).rgb;
        vec3 l = texture2D(uScene, vUV - vec2(uStep.x, 0.0)).rgb;
        vec3 r = texture2D(uScene, vUV + vec2(uStep.x, 0.0)).rgb;
        vec3 t = texture2D(uScene, vUV + vec2(0.0, uStep.y)).rgb;
        vec3 b = texture2D(uScene, vUV - vec2(0.0, uStep.y)).rgb;
        vec3 lo = min(min(l,r), min(t,b));
        vec3 hi = max(max(l,r), max(t,b));
        // Limit halos near silhouettes, especially around the sun and the bodywork.
        vec3 strength = 0.65 * (lo + 0.01) / (hi + 0.01);
        vec3 color = c + strength * (c - (l+r+t+b) * 0.25);
        gl_FragColor = vec4(clamp(color, min(lo,c), max(hi,c)), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));

  begin(renderer: THREE.WebGLRenderer, scale: number): void {
    const { width, height } = renderer.domElement;
    this.target.setSize(Math.max(1, Math.floor(width * scale)), Math.max(1, Math.floor(height * scale)));
    this.step.set(1 / this.target.width, 1 / this.target.height);
    renderer.setRenderTarget(this.target);
  }

  present(renderer: THREE.WebGLRenderer): void {
    renderer.setRenderTarget(null);
    this.quad.frustumCulled = false;
    renderer.render(this.quad, this.camera);
  }
}
