// The Fiat Multipla, the Batmobile, the Impala, the DeLorean and the Nissan 200SX. Licences in assets/sketchfab/CREDITS.md;
// those of the DeLorean and the Nissan are in doubt: their sources stay in assets/private/.
// Every connected piece is sorted by its place in the source file, then given a node and a material.
// Names starting with Pneus, Phare, Feux, Vitres, Miroir and Interieur mean something to the game.
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptSimplifier } from 'meshoptimizer';
import { Box3, Matrix3, Matrix4, Vector3 } from 'three';
import sharp from 'sharp';
import { existsSync } from 'node:fs';
import { pieces } from './pieces.mjs';

await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const NORMAL_WEIGHT = [0.012, 0.012, 0.012]; // m of error for a normal that is off by 1

/** Turns about a line along `axis` through `at`, by so many degrees. */
const hinge = (axis, at, degrees) => new Matrix4().makeTranslation(...at).multiply(new Matrix4().makeRotationAxis(new Vector3(...axis), degrees * Math.PI / 180))
  .multiply(new Matrix4().makeTranslation(...at.map((x) => -x)));

const MODELS = {
  multipla: {
    file: 'assets/sketchfab/fiat-multipla-1998-3d-model-53cb07',
    // The source is 12 % too large: brought back to the real wheelbase, 2.666 m.
    base: new Matrix4().makeScale(0.895, 0.895, 0.895).multiply(new Matrix4().makeTranslation(0.0125, -0.0078, -1.485)),
    tolerance: 0.0008,
    pivots: {
      wheel_FL: [0.845, 0.354, 2.975], wheel_FR: [-0.87, 0.354, 2.975],
      wheel_RL: [0.845, 0.354, -0.005], wheel_RR: [-0.87, 0.354, -0.005],
      handwheel: [-0.465, 1.075, 2.2],
    },
    // Linear colour, metalness, roughness, opacity.
    materials: {
      Peinture: [[1, 0.505, 0], 0.18, 0.2],
      Plastique: [[0.012, 0.012, 0.013], 0, 0.68],
      Metal: [[0.8, 0.8, 0.8], 1, 0.12],
      Chassis: [[0.012, 0.012, 0.012], 0, 0.87],
      Interieur_tissu: [[0.035, 0.036, 0.04], 0, 0.9],
      Interieur_plastique: [[0.018, 0.018, 0.02], 0, 0.6],
      Vitres: [[0.24, 0.35, 0.42], 0, 0.05, 0.33],
      Miroir: [[0.8, 0.8, 0.8], 1, 0.03],
      Pneus: [[0.012, 0.012, 0.013], 0, 0.9],
      Jante: [[0.456, 0.456, 0.456], 0.7, 0.25],
      Disque: [[0.12, 0.12, 0.12], 0.9, 0.5],
      Phare_blanc: [[0.8, 0.8, 0.8], 1, 0.12],
      Phare_optique: [[0.8, 0.8, 0.8], 1, 0.12],
      Phare_verre: [[0.9, 0.95, 1], 0, 0.04, 0.16],
      Feux_blanc: [[0.8, 0.8, 0.8], 1, 0.2],
      Feux_red_light: [[0.5, 0.006, 0.006], 0, 0.1, 0.8],
      Feux_stop: [[0.5, 0.006, 0.006], 0, 0.1, 0.8],
      Feux_orange: [[1, 0.2, 0.005], 0, 0.1],
    },
    sort(node, material, c, box) {
      const wheel = /Wheel\.(Ft|Bk)\.([LR])/.exec(node);
      const group = wheel && `wheel_${wheel[1] === 'Ft' ? 'F' : 'R'}${wheel[2]}`;
      if (material === 'Car_caliper') return null; // it would spin with the wheel
      const x = Math.abs(c.x + 0.0125);
      const cabin = Math.max(Math.abs(box.min.x), Math.abs(box.max.x)) < 0.86 && box.min.y > 0.35 && box.max.y < 1.76 && box.min.z > -0.35 && box.max.z < 2.6;
      const size = box.max.x - box.min.x;
      switch (material) {
        case 'car_interior':
          if (c.x < -0.35 && c.x > -0.55 && c.z > 2.1 && c.z < 2.3 && size < 0.5) return ['handwheel', 'Interieur_plastique'];
          return [null, 'Interieur_tissu'];
        case 'Car_paint_fiat': return [null, 'Peinture'];
        case 'Car_plastic': case 'Car_plastic_rg': return [group, !group && cabin ? 'Interieur_plastique' : 'Plastique'];
        case 'Car_exterior_metal':
          if (group) return [group, 'Metal'];
          if (c.z > 3.45 && x > 0.55 && x < 0.75 && c.y > 0.65) return [null, 'Phare_blanc'];
          if ((c.z > 3.6 && x > 0.6 && c.y < 0.5) || (c.z > 2.6 && c.z < 2.8 && c.y > 1.1 && x > 0.6)) return [null, 'Phare_optique'];
          if (c.z < -0.35 && x > 0.7 && c.y > 0.85 && c.y < 0.98) return [null, 'Feux_blanc'];
          return [null, 'Metal'];
        case 'Car_headlight_glass': return [null, 'Phare_verre'];
        case 'Car_light_glass_orange': return [null, 'Feux_orange'];
        case 'Car_backlight_glass_red': return [null, x > 0.6 && c.y > 0.8 ? 'Feux_red_light' : 'Feux_stop'];
        case 'Car_mirror': case 'Mirror_car': return [null, 'Miroir'];
        case 'Car_Windows_All': return [null, 'Vitres'];
        case 'Car_rubber_wheel': return [group, 'Pneus'];
        case 'Car_rim': return [group, 'Jante'];
        case 'Car_brakedisk': return [group, 'Disque'];
        case 'CAR_mattemetal': return [null, 'Chassis'];
        default: return [group, 'Plastique'];
      }
    },
  },
  batmobile: {
    file: 'assets/sketchfab/batman-v-superman-batmobile-abea4c',
    // The source looks toward -X.
    base: new Matrix4().makeRotationY(Math.PI / 2).multiply(new Matrix4().makeTranslation(0.217, 0, 0)),
    tolerance: 0.0008,
    pivots: {
      wheel_FL: [-2.255, 0.525, 1.27], wheel_FR: [-2.255, 0.525, -1.27],
      wheel_RL: [1.825, 0.66, 1.25], wheel_RR: [1.825, 0.66, -1.25],
      // The front mudguards wrap the tyres: they steer with them.
      fender_FL: [-2.255, 0.525, 1.27], fender_FR: [-2.255, 0.525, -1.27],
      handwheel: [-0.475, 0.925, 0.285],
    },
    materials: {
      Blindage: [[0.05, 0.051, 0.055], 0.85, 0.55],
      Noir: [[0.008, 0.008, 0.009], 0.25, 0.75],
      Chrome: [[0.6, 0.6, 0.62], 1, 0.35],
      Pneus: [[0.012, 0.012, 0.013], 0, 0.85],
      Vitres: [[0.01, 0.011, 0.014], 0.4, 0.12, 0.6],
      Interieur_noir: [[0.012, 0.012, 0.013], 0, 0.85],
      Interieur_siege: [[0.059, 0.059, 0.062], 0, 0.8],
      Interieur_metal: [[0.3, 0.3, 0.32], 0.9, 0.45],
      Interieur_orange: [[1, 0.235, 0], 0, 0.6],
      Interieur_rouge: [[0.553, 0, 0], 0, 0.6],
      Phare_blanc: [[0.85, 0.85, 0.85], 0.3, 0.2],
      Feux_red_light: [[0.4, 0.005, 0.004], 0, 0.3],
      Feux_orange: [[1, 0.4, 0], 0, 0.3],
    },
    sort(node, material, c, box, triangles, face) {
      const side = c.z > 0 ? 'L' : 'R';
      if (node.includes('wheel')) return [Math.abs(face.z) > 0.78 ? `wheel_${face.x < 0 ? 'F' : 'R'}${face.z > 0 ? 'L' : 'R'}` : null, 'Pneus'];
      const cabin = node.includes('interior');
      if (cabin && material === '03_-_Default') return ['handwheel', 'Interieur_metal'];
      const group = node.includes('body') && face.x < -2.1 && Math.abs(face.z) > 0.9 ? `fender_F${side}` : null;
      const lamp = c.x < -2.5 && triangles === 54;
      switch (material) {
        case '03_-_Default': return box.min.x > 2.45 && triangles === 2 ? [null, 'Feux_red_light'] : [group, 'Blindage'];
        case '15_-_Default': return cabin ? [null, 'Interieur_metal'] : [group, lamp ? 'Phare_blanc' : 'Chrome'];
        case '11_-_Default': return [group, node.includes('body') ? 'Feux_orange' : 'Chrome'];
        case '12_-_Default': return [null, cabin ? 'Interieur_metal' : 'Chrome'];
        case '09_-_Default': case '09_-_Default_0': return [null, 'Vitres'];
        case '16_-_Default': return [null, 'Interieur_orange'];
        case '17_-_Default': return [null, 'Interieur_siege'];
        case '18_-_Default': return [null, 'Interieur_rouge'];
        default: return material.startsWith('Material') ? [null, 'Chrome'] : [group, cabin ? 'Interieur_noir' : 'Noir'];
      }
    },
  },
  impala: {
    file: 'assets/sketchfab/chevrolet-impala-1967-supernatural-cb03ce',
    // The source looks toward -X. Scaled to the real length, 5.41 m.
    base: new Matrix4().makeRotationY(Math.PI / 2).multiply(new Matrix4().makeScale(0.768, 0.768, 0.768)).multiply(new Matrix4().makeTranslation(0.351, 0.018, 0)),
    tolerance: 0,
    textured: true, // one picture for the whole car: the materials below only tint it
    pivots: {
      wheel_FL: [-2.3175, 0.42, 1.115], wheel_FR: [-2.29, 0.42, -1.115],
      wheel_RL: [1.615, 0.42, 1.11], wheel_RR: [1.615, 0.42, -1.11],
      handwheel: [-0.705, 1.21, 0.635],
    },
    // The author parked it with the front wheels turned.
    straighten: { wheel_FL: -0.264, wheel_FR: -0.264 },
    materials: {
      Carrosserie: [[1, 1, 1], 1, 1],
      Pneus: [[1, 1, 1], 1, 1],
      Interieur: [[1, 1, 1], 1, 1],
      Vitres: [[0.24, 0.35, 0.42], 0, 0.05, 0.33],
      Phare_blanc: [[1, 1, 1], 1, 1],
      Phare_verre: [[0.9, 0.95, 1], 0, 0.04, 0.16],
      Feux_red_light: [[0.45, 0.006, 0.006], 0, 0.2],
    },
    plain: ['Vitres', 'Phare_verre', 'Feux_red_light'],
    sort(node, material, c, box, triangles, face, alpha) {
      if (box.max.x - box.min.x > 7.5) return null; // a shadow painted on the ground
      const size = Math.max(box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z);
      for (const [name, [x, y, z]] of Object.entries(this.pivots)) {
        if (name.startsWith('wheel') && size < 0.9 && Math.hypot(c.x - x, c.y - y) < 0.36 && Math.abs(c.z - z) < 0.2) return [name, 'Pneus'];
      }
      if (triangles === 576) return ['handwheel', 'Interieur'];
      if (alpha < 0.9) return [null, c.x < -3.2 ? 'Phare_verre' : 'Vitres'];
      if (triangles === 588 || (triangles === 60 && c.x < -3.3 && c.y > 0.7)) return [null, 'Phare_blanc'];
      if (box.min.x > 3.44 && (triangles === 69 || triangles === 58)) return [null, 'Feux_red_light'];
      return [null, box.min.x > -1.3 && box.max.x < 1.3 && Math.abs(c.z) < 1.05 && box.min.y > 0.5 && box.max.y < 1.5 ? 'Interieur' : 'Carrosserie'];
    },
  },
  delorean: {
    file: 'assets/private/delorean',
    // The source looks toward +X, in flight, its wheels flat under the car.
    base: new Matrix4().makeRotationY(-Math.PI / 2).multiply(new Matrix4().makeScale(0.0097, 0.0097, 0.0097)).multiply(new Matrix4().makeTranslation(-99.4, -91, -2.6)),
    tolerance: 0,
    digits: 1,
    // Every face is there twice, once with the colour of its back: keep the one that says the most.
    dull: ['Material1', 'Color_008'],
    pivots: {
      wheel_FL: [223.95, 124, -82.4], wheel_FR: [223.95, 124, 87.6],
      wheel_RL: [-25.2, 124, -82.4], wheel_RR: [-25.2, 124, 87.6],
      handwheel: [126.7, 162.2, -45.1],
      struts: [99.4, 109, 2.6], // the arms that hold the wheels in flight
    },
    // Where the wheels are in the file. They are stood up: what looked down looks outward.
    flat: { wheel_FL: [223.95, 109, -90.1], wheel_FR: [223.95, 109, 95.2], wheel_RL: [-25.2, 109, -92.1], wheel_RR: [-25.2, 109, 97] },
    // The file only lights the first line of the time circuits: the two below repeat it.
    repeat: { material: '__Color_A06_1', min: [130.5, 170.5, -13], max: [131.6, 175, 18], by: [[-1.25, -6.5, 0], [-2.65, -13, 0]] },
    materials: {
      Inox: [[0.5, 0.51, 0.52], 0.85, 0.36],
      Noir: [[0.018, 0.018, 0.02], 0.1, 0.6],
      Equipement: [[0.09, 0.09, 0.095], 0.6, 0.45],
      Acier: [[0.32, 0.32, 0.34], 0.85, 0.35],
      Cable_rouge: [[0.6, 0.01, 0.01], 0, 0.45],
      Cable_jaune: [[0.75, 0.5, 0.02], 0, 0.5],
      Laiton: [[0.4, 0.298, 0.03], 0.5, 0.4],
      Plaque: [[0.9, 0.24, 0.01], 0, 0.4],
      Lueur: [[0.25, 0.5, 1], 0, 0.3, 1, [0.08, 0.32, 1]],
      Pneus: [[0.012, 0.012, 0.013], 0, 0.88],
      Jante: [[0.36, 0.36, 0.38], 0.8, 0.35],
      Vitres: [[0.1, 0.13, 0.15], 0, 0.05, 0.34],
      Interieur_gris: [[0.05, 0.05, 0.053], 0, 0.8],
      Interieur_cuir: [[0.1, 0.098, 0.095], 0, 0.6],
      Interieur_rouge: [[0.6, 0.01, 0.01], 0, 0.5, 1, [1, 0.03, 0.01]],
      Interieur_vert: [[0.02, 0.6, 0.04], 0, 0.5, 1, [0.03, 0.9, 0.06]],
      Interieur_jaune: [[0.7, 0.4, 0.01], 0, 0.5, 1, [1, 0.5, 0.01]],
      Phare_blanc: [[0.75, 0.75, 0.75], 0.2, 0.15],
      Phare_optique: [[0.8, 0.45, 0.08], 0, 0.2],
      Feux_red_light: [[0.45, 0.006, 0.006], 0, 0.25],
      Feux_orange: [[0.9, 0.22, 0.005], 0, 0.25],
      Feux_blanc: [[0.7, 0.7, 0.7], 0, 0.25],
    },
    sort(node, material, c, box, triangles, face) {
      const size = box.max.clone().sub(box.min);
      if (material === 'Wheel_Mounts1') return ['struts', 'Equipement'];
      for (const [name, [x, , z]] of Object.entries(this.flat)) {
        if (Math.abs(c.x - x) > 34 || Math.abs(c.z - z) > 34) continue;
        if (box.max.y < 124.6 && size.x < 72) return [name, material === '__Charcoal_' && (size.x > 57 || triangles <= 4) ? 'Pneus' : 'Jante'];
        if (material === '__Charcoal_' && box.min.y < 125) return ['struts', 'Noir'];
      }
      if (box.min.x > 118 && box.max.x < 136 && box.min.y > 146 && box.max.y < 178 && box.min.z > -62 && box.max.z < -28) return ['handwheel', 'Interieur_gris'];
      const side = Math.abs(c.z - 2.6), across = Math.abs(face.z - 2.6);
      const cabin = box.min.x > 5 && box.max.x < 172 && box.min.y > 112 && box.max.y < 206 && Math.max(Math.abs(box.min.z - 2.6), Math.abs(box.max.z - 2.6)) < 90;
      // The time circuits: destination, present, last departure.
      if (box.min.x > 128 && box.max.x < 131.6 && box.min.z > -13 && box.max.z < 18 && size.y < 5 && material === '__Color_A06_1') {
        return [null, c.y > 170.5 ? 'Interieur_rouge' : c.y > 164 ? 'Interieur_vert' : 'Interieur_jaune'];
      }
      if (box.min.x > -113 && box.max.x < -108.5 && box.min.y > 162 && box.max.y < 178 && size.z < 9) {
        return [null, side < 42 ? 'Feux_blanc' : side < 49 ? 'Feux_orange' : 'Feux_red_light'];
      }
      switch (material) {
        case 'Color_002': return [null, 'Inox'];
        case 'unreflective_pai1':
          if (Math.abs(face.x - 300) < 1 && face.y > 155 && face.y < 162 && across > 40 && across < 82) return [null, 'Phare_blanc'];
          if (Math.abs(face.x - 309) < 1 && face.y > 141 && face.y < 146 && across > 46) return [null, 'Phare_optique'];
          return [null, cabin ? 'Interieur_gris' : 'Noir'];
        case 'vehicle_generi1': return [null, size.x > 50 ? 'Vitres' : 'Interieur_gris'];
        case 'Fencing_Mesh_Blue':
          if (cabin) return [null, 'Interieur_gris'];
          if (face.x > 250 && (face.y < 136.5 || face.y > 149)) return [null, 'Equipement']; // the spoiler
          return [null, triangles >= 50 ? 'Lueur' : 'Acier'];
        case 'Color_B01': return [null, 'Plaque'];
        case '__Color_A06_1': return [null, 'Cable_rouge'];
        case 'Translucent_Glass_Gray': return [null, 'Cable_jaune'];
        case 'Color_D16': return [null, 'Laiton'];
        case 'Color_007': case 'Color_005': case '_03_-_Standard1': case 'bttf2parts_mesh1': return [null, 'Acier'];
        case '__Charcoal_': return [null, cabin ? 'Interieur_gris' : 'Noir'];
        case 'Material1':
          if (cabin) return [null, triangles > 450 && box.max.y < 181 && box.max.x < 115 ? 'Interieur_cuir' : 'Interieur_gris'];
          return [null, c.x > 170 ? 'Noir' : 'Acier'];
        default: return [null, cabin ? 'Interieur_gris' : 'Equipement'];
      }
    },
  },
  nissan: {
    file: 'assets/private/nissan-200sx-s13',
    // In millimetres, already looking toward +Z.
    base: new Matrix4().makeScale(0.001, 0.001, 0.001).multiply(new Matrix4().makeTranslation(0.4, -2.3, -150)),
    tolerance: 0.0007,
    digits: 1,
    doubleSided: true,
    pivots: {
      wheel_FL: [708.5, 314, 1389], wheel_FR: [-709.5, 314, 1389],
      wheel_RL: [708.5, 314, -1105], wheel_RR: [-709.5, 314, -1105],
      handwheel: [357, 735, 385.5],
      popups: [0, 684, 2058], // the headlights, raised as in the file: src/vehicle.ts lays them flat by day
    },
    extras: { popups: { folded: 55 * Math.PI / 180 } },
    // The author shows everything open. The angles are those where each panel fits the body best.
    closed: [
      [/FL doors/, hinge([0, 1, 0], [830.1, 0, 839.2], 45)],
      [/Dummy001_/, hinge([1, 0, 0], [0, 807.6, 801.5], 35)], // bonnet
      [/Dummy003_/, hinge([1, 0, 0], [0, 1237, -626.7], -35.5)], // hatch
    ],
    // The right side has four times the triangles for the same shapes: the left one is mirrored instead.
    absent: /FR doors|Dummy002_87|Cylinder0(69|70)|Object365|Box071|^engine_(?!radiator|chassis)|^gumijas|^Box070|^ground/,
    mirrored: { parts: /FL doors|Dummy002 -55/, x: -0.4 },
    // Finer on the paint: its reflections crease long before its shape does.
    coarse: { Peinture: 0.00015, Noir_brillant: 0.0003, Chassis: 0.004, Interieur_plastique: 0.0012, Interieur_tissu: 0.0015, Interieur_moquette: 0.002, Reflecteur: 0.0015 },
    materials: {
      Peinture: [[0.62, 0.47, 0.012], 0.15, 0.17],
      Plastique: [[0.011, 0.011, 0.012], 0, 0.55],
      Noir_brillant: [[0.006, 0.006, 0.007], 0.1, 0.15],
      Chassis: [[0.014, 0.014, 0.014], 0.2, 0.85],
      Chrome: [[0.72, 0.72, 0.74], 1, 0.16],
      Acier: [[0.34, 0.34, 0.35], 0.9, 0.4],
      Plaque: [[0.86, 0.86, 0.82], 0, 0.45],
      Pneus: [[0.012, 0.012, 0.013], 0, 0.9],
      Jante: [[0.5, 0.505, 0.52], 0.75, 0.3],
      Vitres: [[0.16, 0.24, 0.26], 0, 0.05, 0.34],
      Miroir: [[0.8, 0.8, 0.8], 1, 0.03],
      Interieur_plastique: [[0.017, 0.017, 0.019], 0, 0.6],
      Interieur_tissu: [[0.045, 0.047, 0.054], 0, 0.92],
      Interieur_moquette: [[0.02, 0.02, 0.022], 0, 0.95],
      Interieur_boutons: [[0.09, 0.09, 0.095], 0, 0.5],
      Interieur_metal: [[0.5, 0.5, 0.51], 0.9, 0.3],
      Interieur_cadrans: [[0.006, 0.006, 0.007], 0, 0.4],
      Reflecteur: [[0.72, 0.72, 0.74], 1, 0.2],
      Phare_blanc: [[0.82, 0.84, 0.86], 0.3, 0.12],
      Phare_verre: [[0.9, 0.95, 1], 0, 0.04, 0.2],
      Feux_red_light: [[0.42, 0.005, 0.006], 0, 0.1, 0.86],
      Feux_bandeau: [[0.2, 0.004, 0.005], 0, 0.1, 0.92],
      Feux_blanc: [[0.75, 0.75, 0.75], 0, 0.12, 0.7],
      Feux_orange: [[0.95, 0.24, 0.008], 0, 0.1, 0.9],
    },
    sort(path, material, c, box, triangles, face) {
      if (path.startsWith('engine_')) return [null, 'Chassis']; // what shows behind the grille
      const node = path.split(' ')[0], side = c.x > 0 ? 'L' : 'R', x = Math.abs(c.x + 0.4);
      if (path.startsWith('wheel_001')) {
        const end = c.z > 100 ? 'F' : 'R', wheel = `wheel_${end}${side}`, off = c.z - (end === 'F' ? 1389 : -1105);
        if (triangles > 1200 && triangles < 1300) return null; // the valve: a centimetre of rubber
        if (material === 'plastic') return Math.abs(off) > 50 ? null : [wheel, 'Acier']; // the calipers would spin
        if (/wall$/.test(material)) return [wheel, 'Pneus'];
        if (material === 'w_alloy') return [wheel, 'Jante'];
        return [wheel, material === 'chrome blurred' ? 'Chrome' : material === 'lights' ? 'Acier' : 'Plastique'];
      }
      if (path.includes('Dummy002 -55')) {
        return ['popups', { body: 'Peinture', plastic: 'Plastique', windows: 'Phare_verre', 'headlight bump': 'Phare_blanc' }[material] ?? 'Reflecteur'];
      }
      if (node.startsWith('Cylinder11')) return ['handwheel', 'Interieur_plastique'];
      const cabin = /^(int_|innt_|int$|Box|Cylinder|chassis_doors_int)/.test(node) || path.startsWith('int pedals') || path.startsWith('chassis_doors_int');
      switch (material) {
        case 'body': return [null, 'Peinture'];
        case 'windows': return cabin ? null : [null, 'Vitres']; // the glass of the dials
        case 'black gloss': return [null, 'Noir_brillant'];
        case 'numberplate': return [null, 'Plaque'];
        case 'rear badge': return null; // letters that were only in a picture
        case 'undercarriag': return Math.max(...box.max.clone().sub(box.min).toArray()) < 120 ? null : [null, 'Chassis'];
        case 'chrome':
          if (cabin) return [null, 'Interieur_metal'];
          return [null, triangles === 136 ? 'Miroir' : 'Chrome'];
        case 'chrome blurred': return [null, node.includes('lights') || path.startsWith('chassis lights') ? 'Reflecteur' : 'Acier'];
        case 'lights':
          if (c.z > 2000) return [null, 'Phare_verre'];
          if (c.z > 0) return [null, 'Feux_orange'];
          if (c.y > 720) return [null, x < 200 ? 'Feux_bandeau' : 'Feux_red_light'];
          return [null, Math.abs(face.x + 0.4) > 520 ? 'Feux_orange' : 'Feux_blanc'];
        case 'int seats': case 'int seatbelts': return [null, 'Interieur_tissu'];
        case 'Int_floor': case 'Int_floor2': return [null, 'Interieur_moquette'];
        case 'int plastic buttons': return [null, 'Interieur_boutons'];
        case 'int dash': return [null, 'Interieur_cadrans'];
        default: return [null, cabin || /^int /.test(material) ? 'Interieur_plastique' : 'Plastique'];
      }
    },
  },
};

const boxOf = (points) => {
  const box = { min: new Vector3(1e9, 1e9, 1e9), max: new Vector3(-1e9, -1e9, -1e9) };
  for (const p of points) { box.min.min(p); box.max.max(p); }
  return box;
};

/** Drops the second copy of every face, whichever way it looks, and keeps the most telling material. */
function single(parts, dull) {
  const rank = (material) => dull.indexOf(material) + 1 || dull.length + 1;
  const faces = new Map();
  for (const { path, material, points } of parts) for (let i = 0; i < points.length; i += 3) {
    const triangle = points.slice(i, i + 3);
    const key = triangle.map(({ position }) => position.toArray().map((x) => Math.round(x * 20)).join()).sort().join(';');
    const known = faces.get(key);
    if (!known || rank(material) > rank(known.material)) faces.set(key, { path, material, triangle });
  }
  const merged = new Map();
  for (const { path, material, triangle } of faces.values()) {
    if (!merged.has(material)) merged.set(material, { path, material, points: [] });
    merged.get(material).points.push(...triangle);
  }
  return [...merged.values()];
}

const only = process.argv.slice(2);
for (const [id, spec] of Object.entries(MODELS)) {
  if (only.length && !only.includes(id)) continue;
  if (!existsSync(`${spec.file}.glb`)) continue;
  const source = await io.read(`${spec.file}.glb`);
  let picture; // its opacity tells the windows from the rest
  if (spec.textured) {
    const image = source.getRoot().listMaterials()[0].getBaseColorTexture().getImage();
    picture = await sharp(image).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  }
  let parts = []; // triangles one after the other, in the axes of the source
  for (const node of source.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const world = new Matrix4().fromArray(node.getWorldMatrix()), turn = new Matrix3().getNormalMatrix(world);
    // The names that matter are those of the parents.
    let path = '';
    for (let n = node; n; n = n.getParentNode()) path += n.getName() + ' ';
    if (spec.absent?.test(path)) continue;
    for (const primitive of mesh.listPrimitives()) {
      if (primitive.getMode() !== 4) continue; // the outlines of the drawing
      const read = (name) => { const a = primitive.getAttribute(name); return a && Array.from({ length: a.getCount() }, (_, i) => a.getElement(i, [])); };
      const position = read('POSITION').map((v) => new Vector3(...v).applyMatrix4(world)), normal = read('NORMAL')?.map((v) => new Vector3(...v).applyMatrix3(turn).normalize());
      const uv = spec.textured && read('TEXCOORD_0');
      const index = primitive.getIndices()?.getArray() ?? position.map((_, i) => i);
      const points = Array.from(index, (i) => ({ position: position[i], normal: normal?.[i], uv: uv?.[i] }));
      if (!normal) for (let i = 0; i < points.length; i += 3) {
        const [a, b, c] = points.slice(i, i + 3).map((p) => p.position);
        const flat = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
        for (let k = i; k < i + 3; k++) points[k].normal = flat;
      }
      if (spec.closed && world.determinant() < 0) for (let i = 0; i < points.length; i += 3) [points[i + 1], points[i + 2]] = [points[i + 2], points[i + 1]];
      parts.push({ path, material: primitive.getMaterial().getName(), points });
    }
  }
  for (const part of parts) for (const [name, move] of spec.closed ?? []) if (name.test(part.path)) {
    const turn = new Matrix3().getNormalMatrix(move);
    part.points = part.points.map((p) => ({ ...p, position: p.position.clone().applyMatrix4(move), normal: p.normal.clone().applyMatrix3(turn).normalize() }));
  }
  if (spec.mirrored) for (const part of parts.filter(({ path }) => spec.mirrored.parts.test(path))) {
    const across = ({ x, y, z }, middle) => new Vector3(2 * middle - x, y, z);
    const points = part.points.map((p) => ({ ...p, position: across(p.position, spec.mirrored.x), normal: across(p.normal, 0) }));
    for (let i = 0; i < points.length; i += 3) [points[i + 1], points[i + 2]] = [points[i + 2], points[i + 1]];
    parts.push({ ...part, points });
  }
  if (spec.dull) parts = single(parts, spec.dull);
  if (spec.repeat) {
    const { material, min, max, by } = spec.repeat;
    const zone = new Box3(new Vector3(...min), new Vector3(...max));
    const part = parts.find((p) => p.material === material), copied = [];
    for (let i = 0; i < part.points.length; i += 3) {
      const triangle = part.points.slice(i, i + 3);
      if (triangle.every((p) => zone.containsPoint(p.position))) copied.push(...triangle);
    }
    for (const shift of by) part.points.push(...copied.map((p) => ({ ...p, position: p.position.clone().add(new Vector3(...shift)) })));
  }

  const bins = new Map(); // "node|material" → vertices
  for (const { path, material, points } of parts) {
    const position = points.map((p) => p.position);
    for (const triangles of pieces(position, position.map((_, i) => i), spec.digits ?? 4)) {
      const box = boxOf(triangles.flat().map((i) => position[i]));
      const center = box.min.clone().add(box.max).multiplyScalar(0.5);
      // Kept copies may be inside out.
      let volume = 0;
      if (spec.dull) for (const [a, b, c] of triangles) volume += position[a].clone().sub(center).dot(position[b].clone().sub(center).cross(position[c].clone().sub(center)));
      for (const triangle of triangles) {
        const face = new Vector3();
        for (const i of triangle) face.addScaledVector(position[i], 1 / 3);
        let alpha = 1;
        if (picture) {
          const { data, info } = picture;
          const at = (k, size) => { const x = triangle.reduce((sum, i) => sum + points[i].uv[k] / 3, 0); return Math.min(size - 1, Math.floor((x - Math.floor(x)) * size)); };
          alpha = data[(at(1, info.height) * info.width + at(0, info.width)) * 4 + 3] / 255;
        }
        const place = spec.sort(path, material, center, box, triangles.length, face, alpha);
        if (!place) continue;
        const key = `${place[0] ?? ''}|${place[1]}`;
        if (!bins.has(key)) bins.set(key, []);
        const order = volume < 0 ? [triangle[0], triangle[2], triangle[1]] : triangle;
        // The normal always goes with the side the triangle shows.
        const shown = position[order[1]].clone().sub(position[order[0]]).cross(position[order[2]].clone().sub(position[order[0]]));
        for (const i of order) bins.get(key).push({ ...points[i], normal: spec.dull && points[i].normal.dot(shown) < 0 ? points[i].normal.clone().negate() : points[i].normal });
      }
    }
  }

  const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene(id);
  const materials = new Map(), nodes = new Map();
  for (const [name, at] of Object.entries(spec.pivots)) {
    const origin = new Vector3(...at).applyMatrix4(spec.base);
    const node = doc.createNode(name).setTranslation(origin.toArray());
    if (spec.extras?.[name]) node.setExtras(spec.extras[name]);
    scene.addChild(node);
    nodes.set(name, { node, origin });
  }
  const textures = {};
  if (spec.textured) {
    const from = source.getRoot().listMaterials()[0];
    for (const name of ['BaseColor', 'Normal', 'MetallicRoughness']) {
      const texture = from[`get${name}Texture`]();
      // Without its opacity: the windows are apart.
      const image = name === 'BaseColor' ? await sharp(texture.getImage()).removeAlpha().png().toBuffer() : texture.getImage();
      textures[name] = doc.createTexture(name).setImage(image).setMimeType(texture.getMimeType());
    }
  }
  const baseTurn = new Matrix3().getNormalMatrix(spec.base);
  let before = 0, after = 0;
  for (const [key, vertices] of bins) {
    const [group, name] = key.split('|');
    if (!materials.has(name)) {
      const [color, metallic, roughness, opacity = 1, glow] = spec.materials[name];
      const material = doc.createMaterial(name).setBaseColorFactor([...color, opacity]).setMetallicFactor(metallic).setRoughnessFactor(roughness)
        .setAlphaMode(opacity < 1 ? 'BLEND' : 'OPAQUE').setDoubleSided(!!spec.dull || !!spec.textured || !!spec.doubleSided);
      if (glow) material.setEmissiveFactor(glow);
      if (spec.textured && !spec.plain.includes(name)) for (const [slot, texture] of Object.entries(textures)) material[`set${slot}Texture`](texture);
      materials.set(name, material);
    }
    const { node: parent, origin } = nodes.get(group) ?? { node: scene, origin: new Vector3() };
    // Some wheels are not where, or how, they roll.
    const adjust = new Matrix4();
    const pivot = spec.pivots[group];
    if (spec.straighten?.[group]) {
      adjust.makeTranslation(...pivot).multiply(new Matrix4().makeRotationY(spec.straighten[group])).multiply(new Matrix4().makeTranslation(...pivot.map((x) => -x)));
    } else if (spec.flat?.[group]) {
      const from = spec.flat[group];
      adjust.makeTranslation(...pivot).multiply(new Matrix4().makeRotationX(from[2] < 0 ? Math.PI / 2 : -Math.PI / 2)).multiply(new Matrix4().makeTranslation(...from.map((x) => -x)));
    }
    const place = spec.base.clone().multiply(adjust), turn = baseTurn.clone().multiply(new Matrix3().getNormalMatrix(adjust));
    const seen = new Map(), p = [], n = [], t = [], index = [];
    for (const { position, normal, uv } of vertices) {
      const a = position.clone().applyMatrix4(place).sub(origin).toArray(), b = normal.clone().applyMatrix3(turn).normalize().toArray();
      const same = [...a.map((x) => x.toFixed(5)), ...b.map((x) => x.toFixed(2)), ...(uv ?? []).map((x) => x.toFixed(5))].join();
      if (!seen.has(same)) { seen.set(same, seen.size); p.push(...a); n.push(...b); if (uv) t.push(...uv); }
      index.push(seen.get(same));
    }
    const positions = new Float32Array(p), normals = new Float32Array(n);
    let simple = new Uint32Array(index);
    // Down to what the eye can see: the tolerance is in metres.
    const tolerance = spec.coarse?.[name] ?? spec.tolerance;
    if (tolerance) [simple] = MeshoptSimplifier.simplifyWithAttributes(simple, positions, 3, normals, 3, NORMAL_WEIGHT, null, 0, tolerance, ['ErrorAbsolute']);
    if (process.env.COUNT) console.log(String(index.length / 3).padStart(7), '→', String(simple.length / 3).padStart(6), key);
    before += index.length / 3;
    after += simple.length / 3;
    const [remap, count] = MeshoptSimplifier.compactMesh(simple);
    const compact = (array, size) => {
      const out = new Float32Array(count * size);
      remap.forEach((to, from) => { if (to < count) out.set(array.subarray(from * size, from * size + size), to * size); });
      return out;
    };
    const accessor = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
    const primitive = doc.createPrimitive()
      .setAttribute('POSITION', accessor('VEC3', compact(positions, 3))).setAttribute('NORMAL', accessor('VEC3', compact(normals, 3)))
      .setIndices(accessor('SCALAR', simple)).setMaterial(materials.get(name));
    if (t.length && !spec.plain.includes(name)) primitive.setAttribute('TEXCOORD_0', accessor('VEC2', compact(new Float32Array(t), 2)));
    parent.addChild(doc.createNode().setMesh(doc.createMesh().addPrimitive(primitive)));
  }
  for (const name of nodes.keys()) if (![...bins.keys()].some((key) => key.startsWith(name + '|'))) throw new Error(`${id}: ${name} is empty`);
  for (const name of Object.keys(spec.materials)) if (!materials.has(name)) console.warn(`${id}: nothing is made of ${name}`);
  console.log(id, before, '→', after, 'triangles,', bins.size, 'meshes');
  await io.write(`public/models/${id}.glb`, doc);
}
