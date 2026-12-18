import * as THREE from 'three';

const STORAGE_KEY = 'raptor-drive:speed-blur';
const REACH = 0.11; // share of the way to the center covered at the edge of the picture
const FROM = 20; // m/s: none below...
const FULL = 75; // ...all of it above

/** Stretches the edges of the finished picture outward during a boost. Costs nothing the rest of the time. */
export class SpeedBlur {
  enabled: boolean;
  private picture: THREE.FramebufferTexture | null = null;
  private readonly size = new THREE.Vector2();
  private readonly camera = new THREE.Camera();
  private readonly uniforms = { uPicture: { value: null as THREE.Texture | null }, uReach: { value: 0 }, uAspect: { value: 1 } };
  private readonly quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: this.uniforms,
    vertexShader: `
      varying vec2 vUV;
      void main() {
        vUV = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }`,
    // The picture is already exposed and encoded for the screen: written back as it is.
    fragmentShader: `
      varying vec2 vUV;
      uniform sampler2D uPicture;
      uniform float uReach;
      uniform float uAspect;
      void main() {
        vec2 out_ = vUV - vec2(0.5, 0.52);
        float edge = smoothstep(0.24, 0.85, length(out_ * vec2(min(uAspect, 1.8), 1.0)));
        vec2 stride = out_ * uReach * edge / 10.0;
        // A different start for each pixel hides the steps between the samples.
        float start = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        vec3 sum = vec3(0.0);
        for (int i = 0; i < 10; i++) sum += texture2D(uPicture, vUV - stride * (float(i) + start)).rgb;
        gl_FragColor = vec4(sum / 10.0, 1.0);
      }`,
  }));

  constructor() {
    const stored = localStorage.getItem(STORAGE_KEY);
    this.enabled = stored ? stored === 'on' : !matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.quad.frustumCulled = false;
  }

  set(enabled: boolean): void {
    this.enabled = enabled;
    localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off');
  }

  /** How strong it would be now, 0..1. */
  strength(boost: number, speed: number): number {
    return this.enabled ? boost * THREE.MathUtils.smoothstep(Math.abs(speed), FROM, FULL) : 0;
  }

  /** After the scene, on the canvas. */
  render(renderer: THREE.WebGLRenderer, strength: number): void {
    const { width, height } = renderer.getDrawingBufferSize(this.size);
    if (!this.picture || this.picture.image.width !== width || this.picture.image.height !== height) {
      this.picture?.dispose();
      this.picture = new THREE.FramebufferTexture(width, height);
      this.picture.minFilter = this.picture.magFilter = THREE.LinearFilter;
      this.uniforms.uPicture.value = this.picture;
    }
    this.uniforms.uReach.value = REACH * strength;
    this.uniforms.uAspect.value = width / height;
    renderer.copyFramebufferToTexture(this.picture);
    renderer.render(this.quad, this.camera);
  }
}
