// Source and CC BY attribution in assets/sketchfab/CREDITS.md.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, resample, textureCompress } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read('assets/sketchfab/zombie-hazmat-49b3b4.glb');
for (const clip of doc.getRoot().listAnimations()) {
  if (clip.getName() === 'Zombie_Skill') { clip.dispose(); continue; }
  if (clip.getName() !== 'Zombie_Walk_Root') continue;
  // Remove forward travel only. Navigation moves the actor, the hips still sway.
  const channel = clip.listChannels().find(c => c.getTargetPath() === 'translation' && c.getTargetNode().getName().includes('Hips'));
  const keys = channel.getSampler().getOutput().getArray();
  const travel = keys.at(-1) - keys[2];
  for (let i = 2; i < keys.length; i += 3) keys[i] -= travel * (i - 2) / (keys.length - 3);
}
await doc.transform(resample(), prune(), textureCompress({ encoder: sharp, resize: [512, 512] }));
// Share skin, attributes and materials across both detail levels. Only triangles change.
await MeshoptSimplifier.ready;
for (const mesh of doc.getRoot().listMeshes()) {
  const [part] = mesh.listPrimitives();
  const indices = new Uint32Array(part.getIndices().getArray());
  const [low] = MeshoptSimplifier.simplify(indices, part.getAttribute('POSITION').getArray(), 3,
    Math.floor(indices.length / 36) * 3, 0.05, ['Permissive', 'Regularize']);
  console.log(mesh.getName(), indices.length / 3, '→', low.length / 3);
  mesh.setExtras({ distant: Array.from(low) });
}
await io.write('public/models/hazmat.glb', doc);
