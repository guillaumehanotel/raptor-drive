import * as THREE from 'three';
import { SKINS } from '../architecture/skins';
import { CLOUDS, CLOUD_SHADE_GLSL } from '../clouds';
import { dimSun, SUN_HOUR } from '../ground';
import { linkSky } from '../sky';
import { CONTACT, CONTACT_GLSL } from './contact';
import { AIR_GLSL, GORGE_AIR, GORGE_AIR_GLSL, RELIEF_GLSL, STRATA_GLSL, TOWN_NIGHT, TOWN_NIGHT_GLSL, type Atlas } from './ground';
import { KINDS } from './plan';
import type { Line, RoadMap } from './roads';

const PIECE = 150, SKIRT = 2.2; // points of a piece; m drawn past the edge, where the sand comes over it
/** The roads, laid on the ground: tar and its paint, ruts of the tracks, ballast of the railway. All of it stays: 20 000 triangles for the whole canton. */
export function ribbons(roads: RoadMap, sheets: Atlas): THREE.Group {
  const group = new THREE.Group(), material = tar(sheets);
  for (const road of roads.lines) for (let first = 0; first < road.count - 1; first += PIECE) {
    const mesh = new THREE.Mesh(strip(road, first, Math.min(road.count - 1, first + PIECE)), material);
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.renderOrder = road.rank;
    mesh.name = road.id;
    group.add(mesh);
  }
  return group;
}

function strip(road: Line, first: number, last: number): THREE.BufferGeometry {
  const rows = last - first + 1, position = new Float32Array(rows * 6), normal = new Float32Array(rows * 6), lane = new Float32Array(rows * 8), index: number[] = [], wide = road.half + SKIRT, kind = KINDS.indexOf(road.kind);
  for (let r = 0; r < rows; r++) {
    const k = first + r, a = Math.max(0, k - 1), b = Math.min(road.count - 1, k + 1), dx = road.x[b] - road.x[a], dz = road.z[b] - road.z[a], long = Math.hypot(dx, dz) || 1, sx = -dz / long, sz = dx / long, rise = (road.y[b] - road.y[a]) / long, up = 1 / Math.hypot(1, rise);
    // (The share of its tar that is gone travels with the kind.)
    const { sand = -Infinity, sandFirst = -Infinity } = road.plan, lost = Math.min(1, Math.max(0, 1 - (road.s[road.count - 1] - road.s[k] - sand) / 34, 1 - (road.s[k] - sandFirst) / 34));
    for (const side of [0, 1]) {
      const off = side ? wide : -wide, v = r * 2 + side;
      position.set([road.x[k] + sx * off, road.y[k], road.z[k] + sz * off], v * 3);
      normal.set([(-dx / long) * rise * up, up, (-dz / long) * rise * up], v * 3);
      lane.set([road.s[k], off, kind + 0.45 * lost, road.half], v * 4);
    }
    if (r) { const v = r * 2; index.push(v - 2, v - 1, v, v, v - 1, v + 1); }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  geometry.setAttribute('lane', new THREE.BufferAttribute(lane, 4));
  geometry.setIndex(index);
  geometry.computeBoundingSphere();
  return geometry;
}

function tar({ light }: Atlas): THREE.MeshLambertMaterial {
  const material = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
  material.onBeforeCompile = (shader) => {
    linkSky(shader);
    Object.assign(shader.uniforms, CLOUDS, { uSunHour: SUN_HOUR, uRelief: { value: light }, uTone: SKINS.uTone, uForm: SKINS.uForm }, GORGE_AIR, TOWN_NIGHT, CONTACT);
    shader.vertexShader = `attribute vec4 lane;\nvarying vec4 vLane;\nvarying vec3 vAt;\nvarying float vCloud;\n${CLOUD_SHADE_GLSL}\n${shader.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      vLane = lane;
      vAt = position;
      vCloud = cloudShade(vAt.xz);`).replace('#include <project_vertex>', `#include <project_vertex>
      // Drawn a little nearer than it is, along the same ray: the ground under it is only as fine as the eye needs.
      mvPosition.xyz *= 1.0 - min(0.02, (0.035 + 0.0035 * length(mvPosition.xyz)) / length(mvPosition.xyz));
      gl_Position = projectionMatrix * mvPosition;`);
    shader.fragmentShader = dimSun(`varying vec4 vLane;\nvarying vec3 vAt;\nvarying float vCloud;
      uniform highp sampler2DArray uTone, uForm;
      uniform vec3 uTownFill, uTown;
      float lit;
      ${STRATA_GLSL}\n${RELIEF_GLSL}\n${CONTACT_GLSL}\n${GORGE_AIR_GLSL}
      // Distance to the closest seam between plates, 0 on it.
      float seams(vec2 p) {
        vec2 id = floor(p), f = fract(p);
        float first = 9.0, second = 9.0;
        for (int n = 0; n < 9; n++) { vec2 o = vec2(float(n % 3) - 1.0, float(n / 3) - 1.0), h = o + 0.1 + 0.8 * vec2(cHash(id + o), cHash(id + o + 31.0)) - f; float d = length(h); if (d < first) { second = first; first = d; } else if (d < second) second = d; }
        return second - first;
      }
      ${shader.fragmentShader}`.replace('#include <color_fragment>', `
      float away = length(vViewPosition), s = vLane.x, off = vLane.y, kind = floor(vLane.z + 0.5), gone = (vLane.z - kind) / 0.45, halfWide = vLane.w, side = abs(off);
      vec4 relief = reliefAt(vAt.xz);
      lit = vCloud * mix(1.0, sunlit(4.0 + 16.0 * relief.xy), smoothstep(30.0, 90.0, away) * 0.92 + 0.08);
      float broad = cNoise(vAt.xz * 0.021), middle = cNoise(vAt.xz * 0.17), small = cNoise(vAt.xz * 1.3), pixel = fwidth(off), close = 1.0 - smoothstep(25.0, 110.0, away);
      vec3 dx = dFdx(vAt), dy = dFdy(vAt), lean = vec3(0.0), color;
      vec4 earth = textureGrad(uTone, vec3(vAt.zx / 3.4, 10.0), dx.zx / 3.4, dy.zx / 3.4);
      vec2 way = textureGrad(uForm, vec3(vAt.zx / 3.4, 10.0), dx.zx / 3.4, dy.zx / 3.4).yx * 2.0 - 1.0;
      float alpha;
      if (kind < 1.5) {
        // Tar: greyed by the sun, darker where it was mended, polished by the wheels.
        float wheel = smoothstep(0.75, 0.2, abs(side - halfWide * 0.42)), old = kind < 0.5 ? 0.0 : 0.35;
        color = mix(vec3(0.115, 0.1, 0.098), vec3(0.2, 0.17, 0.155), 0.55 * broad + 0.3 * middle + old * 0.4);
        color *= 0.9 + 0.2 * small * close + 0.5 * (earth.r - 0.5) * close + 0.1 * wheel;
        vec2 patchAt = floor(vec2(s / 23.0, (off + halfWide) / halfWide));
        if (cHash(patchAt) > 0.86) { vec2 in_ = abs(fract(vec2(s / 23.0, (off + halfWide) / halfWide)) - 0.5); float mend = smoothstep(0.3, 0.29, in_.x) * smoothstep(0.42, 0.4, in_.y); color = mix(color, vec3(0.075, 0.07, 0.072), 0.75 * mend); }
        lean.xz = way * 0.22 * close;
        if (close > 0.0) {
          // Cracks: long wandering ones, and nets of them where the ground gave way.
          vec2 bent = vAt.xz + 1.5 * vec2(cNoise(vAt.xz * 0.7), cNoise(vAt.zx * 0.7 + 9.0)) + 0.35 * vec2(small, cNoise(vAt.zx * 1.9));
          float wide = smoothstep(0.008 + 0.014 * small, 0.0, seams(bent * 0.16)) * smoothstep(0.42, 0.62, middle + 0.25 * broad), net = smoothstep(0.045, 0.0, seams(bent * 0.85)) * smoothstep(0.6 - old * 0.3, 0.78, cNoise(vAt.xz * 0.11 + 70.0));
          color *= 1.0 - 0.58 * max(wide, 0.75 * net) * close;
        }
        // Paint, worn by what drives on it.
        float worn = smoothstep(0.28, 0.62, 0.6 * cNoise(vAt.xz * 2.4) + 0.4 * middle + 0.22 - old * 0.3), soft = max(0.012, 0.7 * pixel);
        if (kind < 0.5) {
          float dash = step(fract(s / 12.0), 0.5), left = smoothstep(0.075 + soft, 0.075 - soft, abs(off + 0.17)), right = smoothstep(0.075 + soft, 0.075 - soft, abs(off - 0.17));
          float solid = step(0.62, cNoise(vec2(s / 260.0, 5.0)));
          color = mix(color, vec3(0.86, 0.5, 0.075), min(1.0, left * max(dash, solid) + right * max(dash, 1.0 - solid)) * worn * 0.95);
          color = mix(color, vec3(0.78, 0.72, 0.62), smoothstep(0.08 + soft, 0.08 - soft, abs(side - halfWide + 0.42)) * worn * 0.92);
        } else color = mix(color, vec3(0.8, 0.52, 0.16), smoothstep(0.08 + soft, 0.08 - soft, side) * step(fract(s / 9.0), 0.4) * worn * 0.8);
        // The edge crumbles, and the sand comes over it.
        float edge = halfWide - 0.12 - 0.28 * small - 0.5 * smoothstep(0.55, 0.9, middle), drift = smoothstep(0.62, 0.9, cNoise(vec2(s * 0.045, sign(off) * 3.0))) * 1.7;
        alpha = smoothstep(edge + 0.1 + pixel, edge - 0.1 - pixel, side);
        float sand = smoothstep(edge - 0.5 - drift, edge + 0.1, side + 0.5 * (small - 0.5)) * 0.85 + 0.32 * smoothstep(0.6, 0.85, broad) * smoothstep(0.35, 0.7, middle);
        alpha *= 1.0 - 0.8 * clamp(sand, 0.0, 1.0) * (0.75 + 0.5 * (earth.b - 0.5));
        // Where it ends: first in patches, then nothing.
        alpha *= smoothstep(gone - 0.12, gone + 0.12, 0.12 + 0.76 * (0.55 * middle + 0.3 * small + 0.3 * smoothstep(halfWide, 0.0, side)));
        if (gone > 0.0) alpha *= smoothstep(1.0, 0.85, gone);
        // Loose stones and packed earth of the shoulder.
        float shoulder = smoothstep(halfWide + 1.9, halfWide + 0.2, side + 1.1 * (middle - 0.5)) * 0.62 * smoothstep(1.0, 0.6, gone);
        color = mix(vec3(0.42, 0.235, 0.14) * (0.8 + 0.8 * (earth.r - 0.5) * close + 0.2 * middle), color, alpha / max(0.001, alpha + (1.0 - alpha) * shoulder));
        lean.xz = mix(way * 0.9 * close, lean.xz, alpha);
        alpha = alpha + (1.0 - alpha) * shoulder;
      } else if (kind < 2.5) {
        // Two ruts, a ridge of grass and stones between them.
        float wander = 0.35 * (cNoise(vec2(s * 0.06, 2.0)) - 0.5), rut = smoothstep(0.62, 0.12, abs(side - 0.92 + wander)), body = smoothstep(halfWide + 0.9, halfWide - 1.2, side + 1.4 * (middle - 0.5) + 0.5 * (small - 0.5));
        color = mix(vec3(0.44, 0.24, 0.135), vec3(0.62, 0.38, 0.215), rut * 0.8 + 0.2 * broad) * (0.82 + 0.75 * (earth.r - 0.5) * close + 0.24 * middle);
        lean.xz = way * (0.75 - 0.5 * rut) * close;
        vec2 across = normalize(vec2(dFdx(off) * dy.z - dFdy(off) * dx.z, dFdy(off) * dx.x - dFdx(off) * dy.x) + 1e-6);
        lean.xz += across * sign(off) * 0.35 * close * (smoothstep(0.7, 0.35, abs(side - 0.42)) - smoothstep(0.7, 0.35, abs(side - 1.42)));
        alpha = body * (0.5 + 0.42 * rut);
      } else {
        color = mix(vec3(0.27, 0.19, 0.15), vec3(0.42, 0.32, 0.26), earth.b) * (0.85 + 0.3 * small);
        lean.xz = way * 1.1 * close;
        alpha = smoothstep(halfWide + 1.3, halfWide + 0.4, side + 0.8 * (small - 0.5)) * 0.95;
      }
      color *= mix(vec3(0.5, 0.53, 0.62), vec3(1.0), smoothstep(0.25, 0.95, relief.z));
      if (away < 40.0) color *= contactAt(vAt);
      diffuseColor = vec4(color, alpha);
      vec3 leaning = normalize(vec3(0.0, 1.0, 0.0) - lean);`).replace('#include <normal_fragment_maps>', `
      normal = normalize(normal * faceDirection + (viewMatrix * vec4(leaning - vec3(0.0, 1.0, 0.0), 0.0)).xyz);`).replace('#include <lights_fragment_end>', TOWN_NIGHT_GLSL).replace('#include <opaque_fragment>', AIR_GLSL), 'lit');
  };
  return material;
}
