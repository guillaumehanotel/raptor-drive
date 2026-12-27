import * as THREE from 'three';
import { GRADE } from './grade';

const VERTEX = `
  varying vec2 vUV;
  void main() {
    vUV = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }`;

const NEIGHBOURS = `
  varying vec2 vUV;
  uniform sampler2D uScene;
  uniform vec2 uStep;
  void neighbours(out vec3 c, out vec3 lo, out vec3 hi, out vec3 mean) {
    c = texture2D(uScene, vUV).rgb;
    vec3 l = texture2D(uScene, vUV - vec2(uStep.x, 0.0)).rgb;
    vec3 r = texture2D(uScene, vUV + vec2(uStep.x, 0.0)).rgb;
    vec3 t = texture2D(uScene, vUV + vec2(0.0, uStep.y)).rgb;
    vec3 b = texture2D(uScene, vUV - vec2(0.0, uStep.y)).rgb;
    lo = min(min(l,r), min(t,b));
    hi = max(max(l,r), max(t,b));
    mean = (l+r+t+b) * 0.25;
  }`;

// Linear depth in the spare alpha channel. Reject a newly visible surface, the cockpit and
// very fast pans. Clamp the past to what the current neighbourhood could have contributed.
const TEMPORAL = NEIGHBOURS + `
  uniform mat4 uReproject;
  uniform vec2 uDepthScale;
  uniform sampler2D uDepth, uHistory;
  uniform float uKeep;
  void main() {
    vec3 c, lo, hi, mean;
    neighbours(c, lo, hi, mean);
    float z = texture2D(uDepth, vUV).r * 2.0 - 1.0;
    float depth = uDepthScale.x / (z + uDepthScale.y);
    vec4 old = uReproject * vec4(vUV * 2.0 - 1.0, z, 1.0);
    vec2 uv = old.xy / max(old.w, 0.0001) * 0.5 + 0.5;
    float keep = uKeep * smoothstep(6.0, 16.0, depth) * (1.0 - smoothstep(0.012, 0.085, length(uv - vUV)));
    if (keep > 0.0 && old.w > 0.0 && all(lessThan(abs(uv - 0.5), vec2(0.5)))) {
      vec4 last = texture2D(uHistory, uv);
      float error = abs(last.a - old.w * depth);
      keep *= 1.0 - smoothstep(0.003, 0.019, error / depth);
      vec3 delta = abs(last.rgb - c) / (0.05 + last.rgb + c);
      keep *= 1.0 - smoothstep(0.20, 0.66, max(delta.r, max(delta.g, delta.b)));
      c = mix(c, clamp(last.rgb, min(c,lo), max(c,hi)), keep);
    }
    gl_FragColor = vec4(c, depth);
  }`;

// Select in linear light before exposure. Reject ordinary sunlit sand. Downsample to
// a quarter on each axis, then gather the halo in the existing presentation pass.
const BRIGHT = `
  varying vec2 vUV;
  uniform sampler2D uScene;
  uniform vec2 uStep;
  vec3 light(vec2 offset) {
    vec3 c = texture2D(uScene, vUV + offset * uStep).rgb;
    float peak = max(c.r, max(c.g, c.b));
    return c * (smoothstep(1.25, 3.8, peak) * min(1.0, 7.0 / max(peak, 0.01)));
  }
  void main() {
    gl_FragColor = vec4(0.25 * (light(vec2(-1,-1)) + light(vec2(1,-1)) + light(vec2(-1,1)) + light(vec2(1,1))), 1.0);
  }`;

const PRESENT = NEIGHBOURS + `
  #ifdef GLOW
    uniform sampler2D uLight;
    vec3 halo(vec2 offset) { return texture2D(uLight, vUV + offset * uStep).rgb; }
  #endif
  void main() {
    vec3 c, lo, hi, mean;
    neighbours(c, lo, hi, mean);
    vec3 strength = 0.65 * (lo + 0.01) / (hi + 0.01);
    vec3 color = clamp(c + strength * (c - mean), min(lo,c), max(hi,c));
    #ifdef GLOW
      color += 0.019 * (halo(vec2(-3,0)) + halo(vec2(3,0)) + halo(vec2(0,-3)) + halo(vec2(0,3)))
             + 0.008 * (halo(vec2(-6,6)) + halo(vec2(6,6)) + halo(vec2(6,-6)) + halo(vec2(-6,-6)));
    #endif
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

function surface() {
  return new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
}
const OFFSETS = [[-0.125, -0.375], [0.375, -0.125], [0.125, 0.375], [-0.375, 0.125]];

/** Optional passes. The normal renderer goes straight to the screen, with no intermediate buffers. */
export class Reconstruction {
  private readonly target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
  private readonly camera = new THREE.Camera();
  private readonly quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, vertexShader: VERTEX, fragmentShader: PRESENT,
  }));
  private readonly step = new THREE.Vector2();
  private readonly previous = new THREE.Matrix4();
  private readonly projection = new THREE.Matrix4();
  private readonly reprojection = new THREE.Matrix4();
  private readonly depthScale = new THREE.Vector2();
  private readonly keep = { value: 0 };
  private readonly output = this.quad.material;
  private readonly history?: THREE.WebGLRenderTarget[];
  private readonly accumulate?: THREE.ShaderMaterial;
  private readonly light?: THREE.WebGLRenderTarget;
  private readonly extract?: THREE.ShaderMaterial;
  private frame = 0;
  private world: object | null = null;

  constructor(temporal = false, glow = false) {
    const uniforms = { uScene: { value: this.target.texture }, uStep: { value: this.step } };
    this.quad.frustumCulled = false;
    this.output.uniforms = { ...uniforms, ...GRADE };
    if (temporal) {
      this.target.depthTexture = new THREE.DepthTexture(1, 1);
      this.history = [surface(), surface()];
      this.accumulate = new THREE.ShaderMaterial({
        depthTest: false, depthWrite: false, vertexShader: VERTEX, fragmentShader: TEMPORAL,
        uniforms: { uScene: { value: this.target.texture }, uStep: uniforms.uStep, uDepth: { value: this.target.depthTexture },
          uHistory: { value: null }, uKeep: this.keep, uReproject: { value: this.reprojection }, uDepthScale: { value: this.depthScale } },
      });
    }
    if (glow) {
      this.light = surface();
      this.extract = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: VERTEX, fragmentShader: BRIGHT, uniforms });
      this.output.defines.GLOW = 1;
      this.output.uniforms.uLight = { value: this.light.texture };
    }
  }

  begin(renderer: THREE.WebGLRenderer, scale: number, view: THREE.PerspectiveCamera, world: object, cut: boolean): void {
    const w = Math.max(1, Math.floor(renderer.domElement.width * scale)), h = Math.max(1, Math.floor(renderer.domElement.height * scale));
    if (this.history && this.accumulate) {
      const reset = cut || this.world !== world || w !== this.target.width || h !== this.target.height;
      this.world = world;
      this.keep.value = reset ? 0 : 0.78;
      this.history[0].setSize(w, h);
      this.history[1].setSize(w, h);
      this.projection.copy(view.projectionMatrix);
      const e = view.projectionMatrix.elements, jitter = OFFSETS[this.frame % OFFSETS.length];
      e[8] += jitter[0] * 2 / w;
      e[9] += jitter[1] * 2 / h;
      view.projectionMatrixInverse.copy(view.projectionMatrix).invert();
      this.depthScale.set(e[14], e[10]);
    }
    this.target.setSize(w, h);
    this.light?.setSize(Math.max(1, w >> 2), Math.max(1, h >> 2));
    this.step.set(1 / w, 1 / h);
    renderer.setRenderTarget(this.target);
  }

  private pass(renderer: THREE.WebGLRenderer, material: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null): void {
    renderer.setRenderTarget(to);
    this.quad.material = material;
    renderer.render(this.quad, this.camera);
  }

  present(renderer: THREE.WebGLRenderer, view: THREE.PerspectiveCamera): void {
    if (this.history && this.accumulate) {
      // Cancel the camera translations in double precision before sending the matrix to the GPU.
      this.reprojection.copy(this.previous).multiply(view.matrixWorld).multiply(view.projectionMatrixInverse);
      this.previous.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse);
      view.projectionMatrix.copy(this.projection);
      view.projectionMatrixInverse.copy(this.projection).invert();
      const next = this.history[this.frame & 1];
      this.accumulate.uniforms.uHistory.value = this.history[(this.frame + 1) & 1].texture;
      this.pass(renderer, this.accumulate, next);
      this.output.uniforms.uScene.value = next.texture;
      this.frame++;
    }
    if (this.light && this.extract) this.pass(renderer, this.extract, this.light);
    this.pass(renderer, this.output, null);
  }

  warmUp(renderer: THREE.WebGLRenderer, view: THREE.PerspectiveCamera): void {
    this.begin(renderer, 0, view, this, true);
    renderer.clear();
    this.present(renderer, view);
    this.world = null;
  }

  dispose(): void {
    this.target.dispose();
    this.history?.forEach(t => t.dispose());
    this.light?.dispose();
    this.accumulate?.dispose();
    this.extract?.dispose();
    this.output.dispose();
    this.quad.geometry.dispose();
    this.world = null;
  }
}
