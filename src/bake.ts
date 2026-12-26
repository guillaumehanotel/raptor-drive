import * as THREE from 'three';

/** A repeating data map, generated once on the same GPU as the live shader. `read`: filled with what was drawn. */
export function bake(renderer: THREE.WebGLRenderer, size: number, shader: string, format: THREE.PixelFormat, mipmaps = true, read?: Uint8Array): THREE.Texture {
  const target = new THREE.WebGLRenderTarget(size, size, {
    format, depthBuffer: false, generateMipmaps: mipmaps, minFilter: mipmaps ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter,
    wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `#define UV (gl_FragCoord.xy / ${size.toFixed(1)})\n${shader}`,
    depthTest: false, depthWrite: false,
  }));
  quad.frustumCulled = false;
  const previous = renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  renderer.render(quad, new THREE.Camera());
  // What was drawn, for whoever needs it outside the shaders: four bytes per point.
  if (read) renderer.readRenderTargetPixels(target, 0, 0, size, size, read);
  renderer.setRenderTarget(previous);
  quad.geometry.dispose();
  quad.material.dispose();
  return target.texture;
}
