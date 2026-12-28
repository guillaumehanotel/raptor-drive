import * as THREE from 'three';
import type { Stage } from '../labs/stage';

/** Bytes given to the card in one image: more, and that image waits. */
const LOAD = 900_000, ASIDE = 29;
type Drawn = THREE.Mesh | THREE.Points;
const weight = ({ geometry: g }: Drawn): number => { let sum = g.index?.array.byteLength ?? 0; for (const one of Object.values(g.attributes)) sum += (one as THREE.BufferAttribute).array.byteLength; return sum; };
/** What has a program of its own. */
const kindOf = (o: THREE.Mesh | THREE.Points): string => `${([o.material].flat()[0] as THREE.Material).uuid}/${o.type}/${'isInstancedMesh' in o}/${o.receiveShadow}/${'instanceColor' in o && !!o.instanceColor}`;
/**
 * Hands a place over to the card a little at a time, before anybody sees it: its programs first, in threads of the
 * browser, then its meshes, a few per image. Each is really drawn once, in one point of the picture.
 */
export async function warm({ renderer, camera, scene }: Stage, group: THREE.Object3D, frame: () => Promise<void>, gone: () => boolean): Promise<void> {
  const list: Drawn[] = [], kinds = new Map<string, THREE.Object3D>();
  group.traverse((o) => { if (!(o instanceof THREE.Mesh || o instanceof THREE.Points)) return; list.push(o); kinds.set(kindOf(o), o); });
  // The first draw of a program is long, even once it is compiled: one new one per image, those first.
  const news = new Set<string>(), first = new Set<THREE.Object3D>(kinds.values());
  list.sort((a, b) => Number(first.has(b)) - Number(first.has(a)));
  for (const one of kinds.values()) { const alone = one.clone(false); renderer.compile(alone, camera, scene); await frame(); if (gone()) return; }
  // (`compileAsync` only waits for the last program of each material.)
  const programs = (renderer.info.programs ?? []).slice() as unknown as { isReady(): boolean }[], start = performance.now();
  while (!programs.every((one) => one.isReady()) && performance.now() - start < 20000) { await frame(); if (gone()) return; }
  const eye = new THREE.PerspectiveCamera(), given = new Set<THREE.BufferGeometry>(), lights: THREE.Light[] = [];
  scene.traverse((o) => { if (o instanceof THREE.Light) lights.push(o); });
  for (let k = 0; k < list.length;) {
    const undo: (() => void)[] = [], some = k; let fresh = false;
    for (let sum = 0; k < list.length && (k === some || sum < LOAD); k++) {
      const kind = kindOf(list[k]);
      if (!news.has(kind)) { if (fresh || k > some) break; news.add(kind); fresh = true; }
      const one = list[k], { frustumCulled, visible, layers: { mask } } = one, count = one instanceof THREE.InstancedMesh ? one.count : 0;
      if (!given.has(one.geometry)) { given.add(one.geometry); sum += weight(one); }
      one.frustumCulled = false; one.visible = true; one.layers.set(ASIDE); if (one instanceof THREE.InstancedMesh && !count) one.count = 1;
      const many = one.geometry instanceof THREE.InstancedBufferGeometry ? one.geometry : null, people = many?.instanceCount ?? 0; if (many) many.instanceCount = Math.max(1, Math.min(4, people));
      undo.push(() => { one.frustumCulled = frustumCulled; one.visible = visible; one.layers.mask = mask; if (one instanceof THREE.InstancedMesh) one.count = count; if (many) many.instanceCount = people; });
    }
    await frame();
    if (gone()) { for (const back of undo) back(); return; }
    const scissor = renderer.getScissor(new THREE.Vector4()), cut = renderer.getScissorTest(), { autoClear, shadowMap } = renderer, moving = shadowMap.autoUpdate, masks = lights.map(({ layers }) => layers.mask), shown = group.visible;
    eye.copy(camera as THREE.PerspectiveCamera); eye.layers.set(ASIDE);
    for (const { layers } of lights) layers.enable(ASIDE);
    renderer.setScissor(0, 0, 1, 1); renderer.setScissorTest(true); renderer.autoClear = false; shadowMap.autoUpdate = false; group.visible = true;
    try { renderer.render(scene, eye); } finally {
      renderer.setScissor(scissor); renderer.setScissorTest(cut); renderer.autoClear = autoClear; shadowMap.autoUpdate = moving; group.visible = shown;
      lights.forEach(({ layers }, n) => { layers.mask = masks[n]; });
      for (const back of undo) back();
    }
  }
}

/**
 * The paints everybody shares in the canton, on one thing and on many alike: these are two programs. Who first repeated a
 * wall on the way, a rock or a wheel, held the image for more than a second. Behind the dark screen.
 */
export async function warmPaints(stage: Stage, paints: readonly THREE.Material[], frame: () => Promise<void>): Promise<void> {
  const group = new THREE.Group(), shape = new THREE.BoxGeometry(0.01, 0.01, 0.01);
  for (const paint of paints) for (const one of [new THREE.Mesh(shape, paint), new THREE.InstancedMesh(shape, paint, 1)]) { one.receiveShadow = true; group.add(one); }
  group.visible = false;
  stage.scene.add(group);
  await warm(stage, group, frame, () => false);
  group.removeFromParent();
  for (const one of group.children) if (one instanceof THREE.InstancedMesh) one.dispose();
  shape.dispose();
}
