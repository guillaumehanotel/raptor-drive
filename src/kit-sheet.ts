import * as THREE from 'three';
import { installGrade } from './grade';
import { hasKit, kitExtras, kitNames, kitParts, kitScene, type Level, loadKit } from './kit';

// Only for tools/shoot-kit.mjs: the game never imports it.
export async function sheet(wanted: string[], level: Level): Promise<string> {
  if (!hasKit()) await loadKit();
  const names = wanted.length ? wanted : kitNames().filter((name) => !name.includes('_wheel'));
  const [W, H, COLUMNS] = [400, 290, 4], rows = Math.ceil(names.length / COLUMNS);
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(W, H);
  installGrade(renderer); // the models as the game shows them
  renderer.shadowMap.enabled = true;
  const canvas = Object.assign(document.createElement('canvas'), { width: W * COLUMNS, height: H * rows }), ctx = canvas.getContext('2d')!;
  names.forEach((name, n) => {
    const scene = new THREE.Scene(), { box, wheels = [] } = kitExtras(name), [x0, y0, z0, x1, y1, z1] = box;
    scene.background = new THREE.Color(0xa9bccb);
    const placed = [{ name, matrix: new THREE.Matrix4() }];
    for (const [x, y, z] of wheels) placed.push({ name: `${name}_wheel`, matrix: new THREE.Matrix4().makeTranslation(x, y, z) });
    const things = kitScene(placed);
    things.traverse((o) => { if (o instanceof THREE.LOD) { o.autoUpdate = false; o.levels.forEach(({ object }, k) => { object.visible = ['near', 'mid', 'far'][k] === level; object.traverse((m) => { m.castShadow = m.receiveShadow = true; }); }); } });
    scene.add(things, new THREE.HemisphereLight(0xcfe0ff, 0xb58a5a, 1.5));
    const centre = new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), radius = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 || 1;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(radius * 9, radius * 9).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xb98a5c }));
    ground.position.set(centre.x, y0, centre.z);
    ground.receiveShadow = true;
    const sun = new THREE.DirectionalLight(0xfff0d8, 3.4);
    sun.position.copy(centre).add(new THREE.Vector3(1, 1.1, 0.7).multiplyScalar(radius * 2));
    sun.target.position.copy(centre);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.normalBias = radius * 0.004;
    Object.assign(sun.shadow.camera, { left: -radius * 1.3, right: radius * 1.3, top: radius * 1.3, bottom: -radius * 1.3, near: radius * 0.1, far: radius * 6 });
    scene.add(ground, sun, sun.target);
    const camera = new THREE.PerspectiveCamera(30, W / H, radius * 0.01, radius * 40);
    camera.position.copy(centre).add(new THREE.Vector3(1, 0.42, 1.05).normalize().multiplyScalar(radius * 3.4));
    camera.lookAt(centre);
    renderer.render(scene, camera);
    const [x, y] = [n % COLUMNS * W, Math.floor(n / COLUMNS) * H], triangles = kitParts(name, level).reduce((sum, { geometry }) => sum + geometry.index!.count / 3, 0);
    ctx.drawImage(renderer.domElement, x, y);
    ctx.fillStyle = '#fff';
    ctx.font = '13px sans-serif';
    ctx.fillText(`${name} ${(x1 - x0).toFixed(1)}×${(y1 - y0).toFixed(1)}×${(z1 - z0).toFixed(1)} ${triangles}t`, x + 5, y + 15);
  });
  return canvas.toDataURL('image/jpeg', 0.9);
}
