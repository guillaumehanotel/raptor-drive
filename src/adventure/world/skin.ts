import * as THREE from 'three';
import { Mood, wallMaterial } from '../../architecture/material';
import type { Builder } from '../../architecture/mesh';
import { Model } from '../../architecture/model';

/**
 * The matter of the buildings (src/architecture/material.ts) for what moves: its stains and its grain are fixed to the thing, where those
 * of a wall are fixed to the world and would slide over a crate that rolls.
 */
export function movingSkin(mood: Mood): THREE.MeshStandardMaterial {
  const material = wallMaterial(mood), before = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    const { fragmentShader } = shader, own = fragmentShader.replace(/vec2 flatAt = [^;]+;/, 'vec3 mySide = abs(vMySide); vec2 flatAt = mySide.y > 0.6 ? vMine.xz : mySide.x > mySide.z ? vMine.zy : vMine.xy;');
    if (own === fragmentShader) return;
    shader.fragmentShader = `varying vec3 vMine;\nvarying vec3 vMySide;\n${own}`;
    shader.vertexShader = `varying vec3 vMine;\nvarying vec3 vMySide;\n${shader.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMine = position;\n vMySide = objectNormal;');
  };
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => `${key}-moving`;
  return material;
}

const skins = new WeakMap<Mood, THREE.MeshStandardMaterial>();
/** One for each mood: things that move share one program and one material. */
export const skinOf = (mood: Mood): THREE.MeshStandardMaterial => { let one = skins.get(mood); if (!one) skins.set(mood, (one = movingSkin(mood))); return one; };

let plain: Mood | null = null;
/** Out in the open, without the light of any building. */
export const openAir = (): Mood => (plain ??= new Mood().set({ uGrime: 0.3, uSandy: 0.15 }));

/** What a builder drew, for something that moves. */
export function moving(builder: Builder, mood = openAir()): THREE.Group {
  const skin = skinOf(mood), { group } = new Model(builder, mood, { wall: skin, plant: skin });
  return group;
}
export const geometryOf = (builder: Builder, mood = openAir()): THREE.BufferGeometry => (moving(builder, mood).children[0] as THREE.Mesh).geometry;
