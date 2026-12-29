// The three first drafts of the world of the story mode, written once by hand as numbers, then kept as sheets one edits
// in the workshop (public/world/*.json). A sheet that was edited since is never written over without --force.
//   node tools/v19/draft-worlds.mjs [--force]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { bundle } from '../realm-bundle.mjs';
import { ROADS as PORT, GATES as PORT_GATES } from './port-frame.mjs';

const { writeWorld, parseWorld, emptyWorld } = await import(await bundle('src/world/index.ts'));
const force = process.argv.includes('--force');
const R = (v) => Math.round(v);
/** A point `r` metres from the middle, `deg` degrees clockwise from the north. */
const pol = (r, deg, cx = 0, cz = 0) => [R(cx + r * Math.sin((deg * Math.PI) / 180)), R(cz - r * Math.cos((deg * Math.PI) / 180))];
/** An outline round a middle: `rx` to the east, `rz` to the south, `n` points, wandering by `wobble` of its size. */
const ring = (cx, cz, rx, rz, n = 16, wobble = 0, phase = 0) => Array.from({ length: n }, (_, k) => { const a = (k / n) * Math.PI * 2, w = 1 + wobble * Math.sin(3 * a + phase) + 0.6 * wobble * Math.sin(7 * a + 2 * phase); return [R(cx + rx * w * Math.cos(a)), R(cz + rz * w * Math.sin(a))]; });
const place = (id, name, kind, x, z, radius, about, more = {}) => ({ id, name, kind, x, z, radius, about, ...more });

// ───────────────────────────────────────────────────────────── C. La Grande Rigole ──────────────────────────────────────
// High in the north-east, low in the west. One river is the spine: Les Balcons up in its canyon, La Corolle in the bowl it
// crosses, Port-à-Sec at its mouth on the old sea.
function grandeRigole() {
  const w = emptyWorld('la-grande-rigole', 'La Grande Rigole');
  w.about = 'Le pays descend du rempart du nord-est jusqu’à l’ancienne mer de l’ouest. Une seule rivière le tient : Les Balcons dans son canyon, La Corolle dans la cuvette qu’elle traverse, Port-à-Sec à son embouchure.';
  w.seed = 19;
  const SEA = [[-19500, -11500], [-14500, -11000], [-12000, -9200], [-10400, -6800], [-9700, -4200], [-9300, -2600], [-8900, -1300], [-8500, 100], [-9200, 1900], [-10100, 3900], [-9800, 6400], [-10900, 8900], [-13200, 10900], [-15800, 12100], [-19500, 12600]];
  w.relief = {
    rough: 5,
    levels: [
      // the bowl and its rim
      [1000, 800, 110, 2400], [-1500, 300, 106, 2000], [3200, 2600, 118, 2200], [600, -2800, 122, 1800], [-1200, 3800, 124, 2000], [4600, -400, 126, 1800],
      [0, 7000, 172, 2600], [4600, 7400, 186, 2600], [-4200, 7200, 168, 2400], [7000, 2200, 150, 2400], [7400, -2200, 158, 2200],
      // towards the old sea
      [-6800, -1500, 74, 1600], [-7000, 3200, 84, 2000], [-7600, 6800, 98, 2200], [-7200, -4600, 92, 1800],
      // under the steps of the north
      [0, -5600, 188, 2600], [-5200, -6400, 176, 2600], [6000, -5600, 190, 2600], [0, -11000, 196, 5000], [9000, -12000, 204, 5000], [-9000, -13500, 186, 5000],
      // the sands of the east
      [12300, -4000, 178, 1800], [13000, 1000, 204, 3600], [13600, 7000, 214, 3600], [15800, -3200, 214, 3000], [10200, 4200, 176, 2400],
      // the iron lands
      [0, 12000, 214, 3800], [6200, 13000, 238, 3800], [-4200, 13400, 224, 3200], [2000, 16500, 250, 3000], [11500, 12500, 232, 3600],
      // the red dunes
      [-10500, 13800, 150, 3600], [-15000, 15000, 140, 3600], [-6800, 10800, 150, 2400],
    ],
    plateaus: [
      { id: 'les-marches', name: 'Les Marches', rise: 76, jag: 240, wall: 0.72,
        points: [[-19500, -12100], [-14600, -11500], [-12300, -9800], [-10800, -8600], [-9800, -8200], [-7800, -6600], [-5600, -5600], [-3200, -5000], [-1200, -4700], [800, -4800], [3200, -4600], [5600, -4900], [8000, -5600], [10200, -6600], [12500, -6400], [15000, -7200], [19500, -7600], [19500, -19500], [-19500, -19500]] },
      { id: 'hautes-rigoles', name: 'Le plateau des Hautes-Rigoles', rise: 112, jag: 260, wall: 0.76,
        points: [[-19500, -13400], [-14200, -12800], [-11600, -10900], [-9600, -9600], [-7200, -8200], [-5000, -7200], [-2600, -6600], [-800, -6300], [1400, -6400], [3600, -6200], [6000, -6500], [8400, -7200], [10600, -8300], [12800, -8000], [15200, -8800], [19500, -9200], [19500, -19500], [-19500, -19500]] },
      { id: 'le-rempart', name: 'Le Rempart', rise: 235, jag: 150, wall: 0.92,
        points: [[-19500, -15800], [-13000, -15600], [-8000, -16100], [-3000, -15500], [2000, -15900], [7000, -15300], [12000, -15900], [19500, -15500], [19500, -19500], [-19500, -19500]] },
      { id: 'plateau-de-fer', name: 'Le plateau de Fer', rise: 58, jag: 200, wall: 0.6,
        points: [[-7500, 13500], [-5000, 10500], [-2000, 9600], [1500, 9900], [4500, 9200], [8000, 10200], [11000, 11500], [19500, 12500], [19500, 19500], [-7000, 19500]] },
    ],
    ridges: [
      { id: 'le-seuil', name: 'Le Seuil', half: 1100, points: [[-5300, -4300, 40], [-5050, -1700, 54], [-4700, 400, 34], [-5000, 2600, 56], [-4600, 5300, 44]] },
      { id: 'cretes-de-fer', name: 'Les crêtes de Fer', half: 900, points: [[-3000, 15500, 50], [500, 14800, 82], [4000, 15600, 60]] },
      { id: 'cretes-de-l-est', name: 'Les crêtes de l’Est', half: 1000, points: [[9000, 13500, 70], [12500, 14500, 92], [15500, 13800, 60]] },
    ],
    canyons: [
      { id: 'grande-rigole', name: 'La Grande Rigole', sheer: 1,
        points: [[12500, -15200, 345, 30], [10500, -14000, 320, 42], [8600, -12800, 292, 90], [6800, -11400, 264, 70], [5000, -10200, 238, 60], [3200, -9450, 216, 62], [1600, -8700, 200, 60], [600, -7600, 184, 70], [300, -6400, 166, 90], [200, -5300, 150, 120]] },
      { id: 'petite-rigole', name: 'La Petite Rigole', sheer: 0.9, points: [[-6500, -15300, 332, 20], [-4500, -13000, 292, 30], [-2000, -10800, 252, 35], [300, -9300, 222, 40], [1500, -8750, 201, 45]] },
      { id: 'rigole-morte', name: 'La Rigole Morte', sheer: 0.85, points: [[9800, -8900, 318, 18], [7600, -9700, 276, 28], [5100, -10150, 239, 40]] },
      { id: 'rigole-des-jardins', name: 'La Rigole des Jardins', sheer: 0.08, points: [[200, -5200, 150, 110], [300, -3900, 129, 80], [0, -2400, 116, 70], [-300, -900, 107, 70], [-900, 300, 103, 70], [-2000, 800, 100, 70], [-3400, 600, 97, 60]] },
      { id: 'le-goulet', name: 'Le Goulet', sheer: 0.7, points: [[-3400, 600, 97, 60], [-4200, 400, 92, 44], [-5400, 0, 80, 44], [-6400, -500, 68, 60]] },
      { id: 'le-delta', name: 'Le Delta', sheer: 0.05, points: [[-6400, -500, 68, 60], [-7600, -1200, 55, 120], [-8700, -1750, 46, 220]] },
    ],
    mesas: [
      { id: 'la-table', name: 'La Table', x: 6300, z: -1500, r: 520, h: 125, tiers: 2, long: 1.4, turn: 0.4 },
      { id: 'jumelle-nord', name: 'Les Jumelles', x: 2700, z: 6300, r: 260, h: 96 }, { id: 'jumelle-sud', x: 3350, z: 5900, r: 200, h: 80 },
      { id: 'ile-du-phare', name: 'L’île du Phare', x: -12500, z: -3000, r: 380, h: 66, talus: 120 },
      { id: 'ile-aux-chevres', name: 'L’île aux Chèvres', x: -11600, z: 2700, r: 520, h: 52, long: 1.5, turn: 1.1, talus: 140 },
      { id: 'soeur-1', name: 'Les Trois Sœurs', x: -14500, z: -6500, r: 300, h: 62, talus: 100 }, { id: 'soeur-2', x: -15250, z: -5800, r: 220, h: 46, talus: 90 }, { id: 'soeur-3', x: -13900, z: -5600, r: 200, h: 40, talus: 80 },
      { id: 'le-clou', name: 'Le Clou', x: 4700, z: 14600, r: 280, h: 145 },
      { id: 'l-enclume', name: 'L’Enclume', x: -1600, z: 12600, r: 600, h: 92, tiers: 2, long: 1.3, turn: 2.2 },
      { id: 'la-dent', name: 'La Dent', x: 14500, z: 1500, r: 240, h: 115 },
      { id: 'la-sentinelle', name: 'La Sentinelle', x: 5200, z: -7600, r: 300, h: 72 },
      { id: 'le-tabouret', name: 'Le Tabouret', x: -6700, z: 5200, r: 340, h: 70 },
      { id: 'la-borne', name: 'La Borne', x: 9000, z: 6800, r: 230, h: 84 },
    ],
    dunes: [
      { id: 'mer-jaune-nord', x: 12800, z: -300, r: 3600, rise: 46, lane: 190, wind: 0.5 }, { id: 'mer-jaune-sud', x: 13800, z: 5200, r: 4300, rise: 58, lane: 210, wind: 0.5 },
      { id: 'mer-jaune-ourlet', x: 11200, z: 8900, r: 2700, rise: 38, lane: 170, wind: 0.6 }, { id: 'mer-jaune-tempete', x: 16000, z: -5200, r: 3000, rise: 52, lane: 200, wind: 0.5 },
      { id: 'dunes-rouges-coeur', x: -10500, z: 13800, r: 4200, rise: 80, lane: 270, wind: 2.2 }, { id: 'dunes-rouges-ouest', x: -14600, z: 14900, r: 3600, rise: 70, lane: 250, wind: 2.2 }, { id: 'dunes-rouges-est', x: -7000, z: 15600, r: 2500, rise: 58, lane: 220, wind: 2.3 },
    ],
    basins: [
      { id: 'mer-du-sel', name: 'La mer du Sel', kind: 'sea', level: 48, floor: 4, shore: 1500, terraces: [48, 38, 28, 18], points: SEA },
      { id: 'le-miroir', name: 'Le Miroir', kind: 'pan', level: 178, floor: 176.5, shore: 220, points: ring(12300, -4000, 1000, 760, 14, 0.07, 1) },
      { id: 'le-plat', name: 'Le Plat', kind: 'pan', level: 121, floor: 120, shore: 160, points: ring(5300, 4300, 820, 620, 12, 0.08, 2) },
      { id: 'la-poele', name: 'La Poêle', kind: 'pan', level: 238, floor: 236.5, shore: 200, points: ring(7600, 15600, 1100, 800, 14, 0.06, 3) },
    ],
  };
  w.regions = [
    { id: 'hautes-rigoles', name: 'Les Hautes-Rigoles', desert: 'arizona', rough: 6, about: 'Plateaux de grès rouge, entaillés de canyons. L’eau est en bas.',
      points: [[-19500, -19500], [19500, -19500], [19500, -7000], [15000, -6600], [12500, -5800], [10200, -6000], [8000, -5000], [5600, -4300], [3200, -4000], [800, -4200], [-1200, -4100], [-3200, -4400], [-5600, -5000], [-7800, -6000], [-9600, -7600], [-10800, -8200], [-12300, -9500], [-14600, -11250], [-19500, -11800]] },
    { id: 'terres-de-midi', name: 'Les Terres de Midi', desert: 'mojave', rough: 4, about: 'La cuvette et sa plaine : le pays habité, celui des jardins et des horloges.',
      points: [[-9600, -7600], [-7800, -6000], [-5600, -5000], [-3200, -4400], [-1200, -4100], [800, -4200], [3200, -4000], [5600, -4300], [8000, -5000], [9200, -3200], [9000, 400], [8600, 4200], [7600, 7600], [5200, 8800], [1500, 9400], [-2000, 9100], [-5200, 9800], [-8200, 9000], [-9800, 6400], [-10100, 3900], [-9200, 1900], [-8500, 100], [-8900, -1300], [-9300, -2600], [-9700, -4200], [-10400, -6800]] },
    { id: 'grand-sel', name: 'Le Grand Sel', desert: 'atacama', rough: 1, about: 'Le fond de l’ancienne mer. Blanc, plat, et des coques posées dessus.', points: [...SEA] },
    { id: 'mer-jaune', name: 'La Mer Jaune', desert: 'sahara', rough: 3, about: 'Les grandes dunes de l’est, jusqu’à la Tempête immobile.',
      points: [[19500, -7000], [15000, -6600], [12500, -5800], [10200, -6000], [8000, -5000], [9200, -3200], [9000, 400], [8600, 4200], [7600, 7600], [8600, 10000], [11000, 11200], [19500, 12200]] },
    { id: 'terres-de-fer', name: 'Les Terres de Fer', desert: 'outback', rough: 7, about: 'Terre rouge, crêtes de minerai, mines qui tournent seules.',
      points: [[-5200, 9800], [-2000, 9100], [1500, 9400], [5200, 8800], [7600, 7600], [8600, 10000], [11000, 11200], [19500, 12200], [19500, 19500], [-5600, 19500], [-6200, 13000]] },
    { id: 'dunes-rouges', name: 'Les Dunes Rouges', desert: 'namib', rough: 3, about: 'Où personne ne va. Les dunes tombent dans la mer morte, et les arbres y sont noirs.',
      points: [[-19500, 12600], [-15800, 12100], [-13200, 10900], [-10900, 8900], [-8200, 9000], [-5200, 9800], [-6200, 13000], [-5600, 19500], [-19500, 19500]] },
  ];
  w.water = {
    rivers: [
      { id: 'grande-rigole', name: 'La Grande Rigole', state: 'trickle', deep: 3, about: 'La rivière du pays. Elle coulait toute l’année ; il en reste un filet au fond du canyon, que le barrage ne retient plus.',
        points: [[12500, -15200], [10500, -14000], [8600, -12800], [6800, -11400], [5000, -10200], [3200, -9450], [1600, -8700], [600, -7600], [300, -6400], [200, -5300], [300, -3900], [0, -2400], [-300, -900], [-900, 300], [-2000, 800], [-3400, 600], [-4200, 400], [-5400, 0], [-6400, -500], [-7600, -1200], [-8700, -1750]] },
      { id: 'petite-rigole', name: 'La Petite Rigole', state: 'dry', points: [[-6500, -15300], [-4500, -13000], [-2000, -10800], [300, -9300], [1500, -8750]], about: 'Affluent de l’ouest, à sec depuis que ses sources ont été captées pour l’aqueduc.' },
      { id: 'rigole-morte', name: 'La Rigole Morte', state: 'dry', points: [[9800, -8900], [7600, -9700], [5100, -10150]], about: 'Morte bien avant la Coupure : c’est elle qui a donné l’idée du barrage.' },
      { id: 'le-trop-plein', name: 'Le Trop-Plein', state: 'dry', points: [[1000, 800], [537, 718], [300, 500], [-900, 300]], about: 'Ce que La Corolle rendait à la rivière.' },
      { id: 'oued-du-fer', name: 'L’oued du Fer', state: 'dry', points: [[2000, 14500], [1300, 11500], [400, 8600], [-900, 6000], [-2300, 3200], [-2300, 1400], [-2000, 800]], about: 'Ne coulait qu’aux orages. Rouge, comme tout ce qui vient du sud.' },
    ],
    springs: [
      { id: 'les-sources', name: 'Les Sources', x: 12500, z: -15200, state: 'trickle', about: 'Au pied du Rempart, là où la pluie de la plaine du nord ressort.' },
      { id: 'source-des-pommes', name: 'La source des Pommes', x: -3100, z: -4700, state: 'trickle', about: 'Un suintement au pied des Marches : assez pour un verger.' },
      { id: 'oeil-du-miroir', name: 'L’Œil du Miroir', x: 12300, z: -4000, state: 'dry', about: 'Le bout du réseau. Le premier robinet à s’être tu.' },
      { id: 'puits-de-bis', name: 'Le puits de Bis', x: 13300, z: 2500, state: 'dry', about: 'Sous la première Bis. La seconde en a les plans.' },
    ],
    aquifers: [
      { id: 'nappe-de-la-cuvette', name: 'La nappe de la Cuvette', about: 'L’eau des plateaux, descendue sous le grès, remonte ici d’elle-même. C’est pour elle que La Corolle est là.', points: ring(600, 1200, 4600, 3900, 18, 0.06, 1) },
      { id: 'nappe-fossile', name: 'La nappe fossile', about: 'Sous la Mer Jaune, une eau qui ne se renouvelle pas. Bis en vivait.', points: ring(13200, 2600, 3400, 4800, 16, 0.08, 2) },
      { id: 'reserve-profonde', name: 'La réserve profonde', about: 'Sous les Dunes Rouges. Le Porte-Greffe y a envoyé sa plus longue racine ; c’est par là qu’il est tombé malade.', points: ring(-10800, 13800, 3800, 2800, 16, 0.08, 3) },
    ],
  };
  w.network = {
    conduits: [
      { id: 'grand-aqueduc', name: 'Le Grand Aqueduc', kind: 'aqueduct', state: 'dry', about: 'Deux cents ans. Du barrage aux Balcons, puis tout droit sur le plateau, en cascade sur les Marches, et jusqu’à l’anneau de La Corolle.',
        points: [[6700, -11150], [5200, -9950], [3550, -9150], [3200, -8200], [2850, -6900], [2500, -5700], [2200, -4400], [1700, -2800], [1250, -1300], [1050, -150]] },
      { id: 'racine-du-nord', name: 'La racine du Nord', kind: 'root', state: 'dry', points: [[1000, 800], [900, -1500], [600, -3600], [250, -5300], [600, -7600], [3200, -9450]], about: 'Remonte la Rigole jusqu’aux Balcons.' },
      { id: 'racine-de-l-ouest', name: 'La racine de l’Ouest', kind: 'root', state: 'dry', points: [[1000, 800], [-900, 500], [-3400, 700], [-5400, 100], [-7600, -1100], [-8658, -1917]], about: 'Par la vallée de la Rigole jusqu’à la fontaine du Vieux Bassin.' },
      { id: 'racine-de-l-est', name: 'La racine de l’Est', kind: 'root', state: 'dry', points: [[1000, 800], [3200, 500], [5600, -300], [8800, -2300], [11000, -4100], [12100, -4900]], about: 'Le long de la Grande Route, jusque chez Pete. La plus longue vers l’est, la première à sec.' },
      { id: 'racine-du-sud', name: 'La racine du Sud', kind: 'root', state: 'dry', points: [[1000, 800], [600, 3200], [1000, 7000], [1200, 10300], [4200, 12300]], about: 'Vers Poste 9 et les mines.' },
      { id: 'racine-noire', name: 'La racine noire', kind: 'root', state: 'broken', points: [[1000, 800], [-1800, 3400], [-4600, 6600], [-7600, 9600], [-10800, 13600]], about: 'Celle des Dunes Rouges. Elle a trouvé la réserve profonde, et quelque chose d’autre.' },
      { id: 'chenal-de-poursuite', name: 'Le chenal de poursuite', kind: 'canal', state: 'dry', points: [PORT_GATES.poursuite, [-11200, -2500], [-13400, -3200]], about: 'Dragué trois fois plus loin pour rattraper la mer. Les dragues y sont encore.' },
      { id: 'canal-des-jardins', name: 'Le canal des Jardins', kind: 'canal', state: 'dry', points: [[1000, 800], [200, 2400], [-600, 3600], [-2000, 3200]], about: 'Arrosait la plaine du sud jusqu’à Arrose-Toi.' },
    ],
    works: [
      { id: 'collecteur', name: 'Le Collecteur', kind: 'collector', x: 1000, z: 800, about: 'Le pied du Grand Porte-Greffe : tout part d’ici.' },
      { id: 'barrage', name: 'Le Barrage', kind: 'dam', x: 6800, z: -11400, about: 'Ferme la Grande Rigole. Le lac est vide ; les lignes de l’eau sont restées sur les parois.' },
      { id: 'repartiteur-des-balcons', name: 'Le Répartiteur', kind: 'gate', x: 3550, z: -9150, about: 'Sur la rive du Soir : l’aqueduc y laisse la part des Balcons.' },
      { id: 'pompe-des-trois-gouttes', name: 'La pompe des Trois-Gouttes', kind: 'pump', x: 8800, z: -2400, about: 'Celle que Pete remet en route.' },
      { id: 'bassin-de-la-vigie', name: 'Le bassin de la Vigie', kind: 'tower', x: 2850, z: -6900, about: 'En haut des Marches : l’eau y prenait son élan avant la cascade.' },
      { id: 'ecluse-du-goulet', name: 'L’écluse du Goulet', kind: 'gate', x: -4600, z: 350, about: 'Réglait ce que la Cuvette rendait à la mer.' },
      { id: 'puits-de-poste-9', name: 'Le puits de Poste 9', kind: 'well', x: 1250, z: 10350, about: 'Automatique. Il réclame l’appoint.' },
      { id: 'depot', name: 'Le Dépôt', kind: 'depot', x: 300, z: 1750, about: 'La gare de La Corolle : le courrier, le minerai, l’imprimante de Mireille.' },
    ],
  };
  w.blight = [
    { id: 'dunes-rouges', name: 'Le cœur noir', strength: 1, about: 'Là où la racine noire est descendue. Les arbres y sont noirs.', points: ring(-10800, 13800, 3000, 2300, 14, 0.1, 1) },
    { id: 'le-miroir', name: 'Le Miroir', strength: 0.5, about: 'Le bout du réseau : touché le premier, il y a onze ans.', points: ring(12300, -4000, 1700, 1300, 12, 0.1, 2) },
    { id: 'les-marches', name: 'Le pied des Marches', strength: 0.35, about: 'Le long de la racine du Nord, autour de la Porte.', points: ring(400, -4600, 1500, 900, 12, 0.1, 3) },
    { id: 'les-vases', name: 'Les Vases', strength: 0.4, about: 'Sous Port-à-Sec, dans le fond de l’ancien bassin.', points: ring(-9700, -1900, 900, 700, 12, 0.1, 4) },
  ];
  w.places = [
    place('corolle', 'La Corolle', 'capital', 1000, 800, 1150, 'La ville-fleur, dans sa cuvette, autour du Collecteur.', { role: 'Au point où la nappe remonte d’elle-même, à deux pas de la rivière : le seul endroit du pays où l’eau venait toute seule.', plan: 'corolle', state: 'blockout' }),
    place('balcons', 'Les Balcons', 'city', 3200, -9450, 650, 'La ville verticale, des deux côtés du canyon.', { role: 'Bâtie il y a deux cents ans par ceux qui ont construit l’aqueduc, là où le canyon est assez étroit pour un pont.', plan: 'balcons', state: 'blockout' }),
    place('port-a-sec', 'Port-à-Sec', 'city', -8900, -1750, 850, 'Le port sans mer : quatre lignes de quais qui descendent derrière elle.', { role: 'À l’embouchure de la Grande Rigole : la rivière apportait les barges, la mer emportait le sel et le minerai.', plan: 'port', state: 'blockout' }),
    place('garage-de-pete', 'Le garage de Pete', 'home', 12100, -5000, 120, 'Au bord du Miroir, au bout de la Grande Route.', { role: 'Dernier relais du réseau. C’est ici que l’eau s’est arrêtée d’abord.', flat: 160 }),
    place('midi-moins-cinq', 'Midi-Moins-Cinq', 'town', 4600, -350, 260, 'L’horloge s’est arrêtée, personne n’ose ouvrir avant midi.', { role: 'Bourg-marché de la cuvette, première étape de la Grande Route vers l’est.', flat: 320 }),
    place('contre-pente', 'Contre-Pente', 'town', 2350, -5650, 220, 'Construite à l’envers du canal, par erreur de plan.', { role: 'Bourg des fontainiers, sur la première Marche, du mauvais côté de l’aqueduc.', flat: 260 }),
    place('bis', 'Bis', 'town', 13200, 2600, 260, 'Refaite à l’identique à côté de l’ancienne, ensevelie.', { role: 'Oasis de la nappe fossile : la seule eau de la Mer Jaune.', flat: 300 }),
    place('tribord', 'Tribord', 'town', -12700, 1100, 200, 'Un village à bord d’un ferry couché sur le fond.', { role: 'Le ferry faisait la traversée. Il s’est posé là où la mer l’a laissé.', flat: 240 }),
    place('la-souche', 'La Souche', 'town', -10800, 13600, 220, 'Des maisons dans un arbre mort qui ne l’est pas tout à fait.', { role: 'Le bout de la racine noire.', flat: 240 }),
    place('poste-9', 'Poste 9', 'town', 1200, 10300, 240, 'Une ville née autour d’un péage automatique.', { role: 'Le péage de la route du Fer, au pied du plateau : tout le minerai passait là.', flat: 280 }),
    place('trois-gouttes', 'Les Trois-Gouttes', 'village', 8800, -2400, 160, 'Une pompe, un boulanger, une affiche « Deux heures ».', { role: 'Relais d’eau de la Grande Route.', flat: 200 }),
    place('pneu-creve', 'Pneu-Crevé', 'relay', 11000, -4150, 90, 'Le garage du Pneu, premier arrêt sous chez Pete.', { role: 'Relais mécanique.', flat: 120 }),
    place('arrose-toi', 'Arrose-Toi', 'village', -500, 3650, 170, 'Au bout du canal des Jardins.', { role: 'Village maraîcher de la plaine du sud.', flat: 220 }),
    place('village-des-pommes', 'Le village des Pommes', 'village', -3200, -3900, 170, 'Un verger, des conversations, une tarte à livrer.', { role: 'Sous la source du pied des Marches.', flat: 220 }),
    place('la-porte', 'La Porte', 'village', 330, -4850, 130, 'Là où la Rigole sort du canyon.', { role: 'Octroi et écluse : l’entrée basse des Hautes-Rigoles.', flat: 160 }),
    place('le-barrage', 'Le Barrage', 'works', 6800, -11400, 200, 'Le mur, le lac vide derrière.', { role: 'Cité des gardiens du barrage.' }),
    place('les-echelles', 'Les Échelles', 'landmark', 5200, -15250, 150, 'Au pied du Rempart : des échelles trop hautes, et la lumière de la plaine du nord par-dessus.', { role: 'Le bord nord du monde.', flat: 180 }),
    place('le-goulet', 'Le Goulet', 'village', -4600, 380, 130, 'Un village dans la gorge, entre la Cuvette et la mer.', { role: 'Éclusiers et aiguilleurs : la rivière, la voie ferrée et la piste y passent ensemble.' }),
    place('les-salines', 'Les Salines', 'village', -9550, 4300, 180, 'Des carreaux de sel, des tas blancs, des wagonnets.', { role: 'Récoltait le sel de la mer ; aujourd’hui, il n’y a qu’à se baisser.', flat: 220 }),
    place('le-phare', 'Le Phare', 'landmark', -12500, -3000, 120, 'Une île devenue colline, un phare au sommet, un embarcadère au pied.', { role: 'Marquait l’entrée du port.' }),
    place('la-digue', 'La Digue', 'ruin', -14200, -1200, 200, 'La digue de la dernière chance, en travers du fond.', { role: 'Devait retenir un dernier bassin devant le port.', flat: 0 }),
    place('l-ombre-payante', 'L’Ombre Payante', 'relay', -12000, 6400, 90, 'Un auvent au milieu du sel. L’ombre se paie à l’heure.', { role: 'Seul arrêt de la Traversée.', flat: 120 }),
    place('mine-4', 'La Mine 4', 'works', 4200, 12300, 260, 'Une fosse en gradins, des machines qui tournent seules.', { role: 'Tête de ligne de la voie du Fer.', flat: 300 }),
    place('la-douane', 'La Douane', 'landmark', 1500, 16400, 140, 'Un poste-frontière automatique. La barrière demande un formulaire.', { role: 'Le bord sud du monde.', flat: 170 }),
    place('cimetiere-des-locomotives', 'Le cimetière des locomotives', 'wreck', -6850, -480, 200, 'Trente machines en file sur une voie de garage.', { role: 'Elles attendaient un minerai qui n’est plus venu.', flat: 240 }),
    place('la-vigie', 'La Vigie', 'view', 2850, -6950, 60, 'En haut des Marches : toute la Cuvette d’un coup.', { sees: ['corolle', 'la-table', 'le-seuil'] }),
    place('les-norias', 'Les Norias', 'landmark', -1530, 650, 90, 'Trois roues à godets de vingt mètres, arrêtées au-dessus du lit à sec de la Rigole.', { role: 'Elles montaient l’eau aux jardins de l’Ouest. Le gué de la Grande Route passe à leur pied.' }),
    place('le-radiateur', 'Le Radiateur', 'relay', -3230, -200, 90, 'Le relais du pied de la côte : on y laissait refroidir les moteurs avant le Seuil.', { role: 'Dernière eau avant la montée, première ombre après la descente.', flat: 120 }),
    place('la-citerne-couchee', 'La Citerne couchée', 'wreck', -4000, -940, 60, 'Un camion de la Compagnie versé dans le dernier lacet ; sa cuve sert d’abri.', { role: 'Un des derniers convois d’eau vers le port. Personne n’est venu le relever.' }),
    place('tour-des-signaux', 'La Tour des Signaux', 'landmark', -5010, -1470, 70, 'Sur la crête du Seuil, la tour à bras qui relayait les messages entre le port et la capitale.', { role: 'Visible des deux versants : c’est elle qui annonce le col, de la Cuvette comme de la mer.' }),
    place('les-gabares', 'Les Gabares', 'wreck', -7350, -1070, 110, 'Sept péniches en file, posées sur la vase sèche là où la Rigole les a laissées.', { role: 'La rivière portait les marchandises de la capitale au port, par l’écluse du Goulet.' }),
    place('col-du-seuil', 'Le col du Seuil', 'view', -5050, -1750, 60, 'D’un côté la Cuvette, de l’autre la mer morte.', { sees: ['corolle', 'port-a-sec', 'le-phare'] }),
    place('balcon-du-nord', 'Le Balcon du Nord', 'view', -7500, -9050, 60, 'Du haut des falaises, la mer du Sel entière.', { sees: ['port-a-sec', 'le-phare', 'tribord'] }),
    place('haut-de-la-table', 'Le haut de la Table', 'secret', 6300, -1500, 60, 'On n’y monte pas par hasard.', { sees: ['corolle', 'garage-de-pete', 'bis'] }),
    place('le-pont-coupe', 'Le pont coupé', 'ruin', -1000, -10150, 120, 'Le vieux pont de la Petite Rigole : il lui manque le milieu.', { role: 'Ancienne route de la Corniche.' }),
  ];
  w.roads = [
    { id: 'grande-route-ouest', name: 'La Grande Route (ouest)', kind: 'main', state: 'kept', about: 'De la mer à la capitale par le col du Seuil.',
      beats: ['Les quais hauts de Port-à-Sec dans le rétroviseur', 'La plaine du delta, le cimetière des locomotives à droite', 'La montée du Seuil', 'Le col : la Cuvette entière, La Corolle au fond', 'La descente en longues courbes', 'Les jardins, la porte de l’Ouest'],
      level: [[...PORT_GATES.rigole, 50]], points: [PORT_GATES.rigole, [-7000, -1250], [-6250, -1500], [-5650, -1850], [-5050, -1750], [-4300, -1100], [-3300, -300], [-2200, 350], [-1100, 650], [-150, 700]] },
    { id: 'grande-route-est', name: 'La Grande Route (est)', kind: 'main', state: 'kept', about: 'De la capitale au garage de Pete : la route de la première livraison.',
      beats: ['La porte de l’Est', 'Midi-Moins-Cinq et son horloge', 'La Table grandit à gauche', 'Les Trois-Gouttes', 'La plaine se vide, le sable gagne', 'Pneu-Crevé', 'Le Miroir, le garage'],
      points: [[2150, 650], [3200, 350], [4600, -250], [5600, -450], [6700, -650], [7700, -1400], [8800, -2350], [9900, -3250], [11000, -4100], [11700, -4650], [12100, -4950]] },
    { id: 'route-de-l-aqueduc', name: 'La route de l’Aqueduc', kind: 'main', state: 'kept', about: 'La montée aux Balcons par le haut : on suit les arches, on grimpe les deux Marches en lacets.',
      beats: ['La porte du Nord, le bassin de décantation', 'Les arches à droite, de plus en plus hautes', 'Le pied des Marches', 'Premiers lacets, Contre-Pente sur son replat', 'Seconds lacets', 'La Vigie : on se retourne', 'Le plateau, tout droit', 'Le bord du canyon : la ville est dessous'],
      points: [[1100, -350], [1300, -1500], [1750, -2800], [2200, -3900], [2500, -4500], [3000, -4750], [2650, -5000], [3150, -5150], [2800, -5450], [2350, -5650], [2300, -5950], [2850, -6150], [2350, -6400], [2950, -6550], [2450, -6800], [2900, -7050], [3150, -7700], [3350, -8450], [3290, -9240]] },
    { id: 'le-grand-pont', name: 'Le Grand Pont', kind: 'main', state: 'kept', about: 'D’une rive à l’autre des Balcons, tout en haut : la route, l’aqueduc et une rue de maisons sur les mêmes arches.',
      spans: [{ kind: 'bridge', name: 'Le Grand Pont', from: [3272, -9282], to: [3128, -9618] }], points: [[3290, -9240], [3200, -9450], [3110, -9660]] },
    { id: 'le-grand-tour', name: 'Le Grand Tour', kind: 'road', state: 'kept', about: 'Le boulevard qui fait le tour de La Corolle, d’une porte à l’autre.',
      points: [[-150, 700], [-80, 1250], [260, 1700], [900, 1950], [1500, 1840], [1950, 1450], [2150, 650], [1960, 130], [1560, -210], [1100, -350], [520, -250], [80, 150], [-150, 700]] },
    // Port-à-Sec: inside the town the roads of the world are its streets (tools/v19/port-frame.mjs), held by the ground the town built.
    { id: 'rue-de-la-porte', name: 'La rue de la Porte', kind: 'road', state: 'kept', held: true, about: 'De la porte de la Rigole à la Traverse, entre le Triage et l’Arsenal.', points: PORT.porte },
    { id: 'grand-rue-des-quais', name: 'La Grand-Rue des Quais', kind: 'road', state: 'kept', held: true, about: 'Le quai du Midi, le Goulet, puis les quatre lignes de quais l’une sous l’autre jusqu’à la dernière cale.', points: PORT.quais },
    { id: 'grande-rampe', name: 'La Grande Rampe', kind: 'road', state: 'kept', held: true, about: 'De la porte du Midi au virage du Belvédère, puis six cents mètres à flanc de coteau jusqu’aux quais.', points: PORT.rampe },
    { id: 'descente-des-armateurs', name: 'La descente des Armateurs', kind: 'road', state: 'kept', held: true, about: 'De la porte de la Corniche aux quais par la paroi du nord, puis la Traverse.', points: PORT.descente },
    { id: 'rue-du-rivage', name: 'La rue du Rivage', kind: 'road', state: 'kept', about: 'Le long de l’ancienne côte, par le plateau du sud, jusqu’à la porte du Midi.', points: [[-8650, -900], PORT_GATES.midi] },
    { id: 'piste-de-la-rigole-morte', name: 'La piste de la Rigole Morte', kind: 'track', state: 'buried', about: 'La seule descente au fond du canyon pour une voiture, depuis le plateau : par le ravin de l’est.',
      points: [[3350, -8450], [5200, -8650], [7600, -8600], [9500, -8600], [9950, -8850], [9000, -9200], [7600, -9700], [6200, -9980], [5000, -10170]] },
    { id: 'route-du-fond', name: 'La route du Fond', kind: 'road', state: 'worn', about: 'L’arrivée aux Balcons par le bas : dans le lit de la Rigole, entre les parois.',
      beats: ['On quitte l’aqueduc', 'La Porte : les parois se referment', 'Le canyon, large d’abord', 'Le confluent de la Petite Rigole', 'Les parois montent, le pont apparaît tout en haut', 'Le quai du Fond'],
      points: [[1750, -2800], [950, -3900], [400, -4800], [270, -5300], [350, -6400], [650, -7570], [1630, -8660], [2500, -9120], [3017, -9369]] },
    { id: 'piste-du-lac-vide', name: 'La piste du Lac vide', kind: 'track', state: 'worn', about: 'Des Balcons au pied du barrage, par le fond.', points: [[3017, -9369], [3200, -9450], [3900, -9750], [5000, -10170], [6000, -10850], [6650, -11280]] },
    { id: 'la-corniche', name: 'La Corniche', kind: 'road', state: 'worn', about: 'Des Balcons à Port-à-Sec par le plateau et les falaises de la mer.',
      beats: ['La rive du Matin, le plateau', 'Le pont de la Petite Rigole', 'Le plateau de l’ouest, droit et vide', 'Le Balcon du Nord : la mer du Sel', 'Les lacets des falaises', 'L’ancien rivage, les anciennes plages', 'Le bord du plateau : le port d’un coup, en bas', 'La descente des Armateurs, les navires en contrebas'],
      spans: [{ kind: 'bridge', name: 'Le pont de la Petite Rigole', from: [-150, -10150], to: [-650, -9900] }],
      points: [[3110, -9660], [2700, -10050], [1900, -10350], [700, -10450], [-150, -10150], [-650, -9900], [-1600, -9700], [-3200, -9650], [-5200, -9450], [-6600, -9350], [-7500, -9050], [-7950, -8900], [-7700, -8550], [-8200, -8480], [-7980, -8150], [-8500, -8080], [-8620, -7700], [-8950, -7480], [-8700, -7150], [-9180, -7120], [-8980, -6780], [-9380, -6650], [-9350, -5700], [-9250, -4300], [-8950, -3100], [-8600, -2450], PORT_GATES.corniche] },
    { id: 'traversee-du-sel', name: 'La Traversée du Sel', kind: 'track', state: 'kept', about: 'Tout droit sur le fond de la mer, de Port-à-Sec aux Dunes Rouges.',
      beats: ['La dernière cale, le sol devient blanc', 'Plus rien : la ligne droite', 'Tribord, le ferry couché', 'L’Ombre Payante', 'La rive du sud, le sable rouge'],
      points: [PORT_GATES.sel, [-10600, -900], [-12650, 1050], [-12350, 4000], [-12000, 6350], [-11600, 9200], [-10900, 11800], [-10800, 13400]] },
    { id: 'piste-du-phare', name: 'La piste du Phare', kind: 'track', state: 'worn', points: [[-10600, -900], [-11500, -2000], [-12250, -2750]] },
    { id: 'piste-de-la-digue', name: 'La piste de la Digue', kind: 'track', state: 'buried', points: [[-12650, 1050], [-13500, -100], [-14150, -1150]] },
    { id: 'route-du-fer', name: 'La route du Fer', kind: 'road', state: 'kept', about: 'De la capitale aux mines et à la Douane.',
      beats: ['La porte du Sud, la gare', 'Les jardins, Arrose-Toi', 'La plaine monte, les Jumelles à gauche', 'La terre devient rouge', 'Poste 9 : le péage', 'Le plateau de Fer', 'La Douane'],
      points: [[900, 1950], [550, 2900], [-250, 3600], [200, 5200], [850, 7000], [1100, 8600], [1200, 10250], [1600, 11800], [1500, 14000], [1500, 16300]] },
    { id: 'route-des-mines', name: 'La route des Mines', kind: 'road', state: 'worn', points: [[1600, 11800], [3000, 12450], [4200, 12300]] },
    { id: 'piste-des-sables', name: 'La piste des Sables', kind: 'track', state: 'buried', about: 'Des Trois-Gouttes aux mines par le bord de la Mer Jaune.', points: [[8800, -2350], [9250, -800], [9800, 1500], [10300, 3900], [10300, 6500], [9500, 9200], [8200, 11200], [6000, 12350], [4200, 12300]] },
    { id: 'piste-de-bis', name: 'La piste de Bis', kind: 'track', state: 'buried', points: [[9800, 1500], [11500, 2250], [13200, 2600]] },
    { id: 'piste-du-littoral', name: 'La piste du Littoral', kind: 'track', state: 'worn', about: 'Le long de l’ancien rivage, de Port-à-Sec aux Dunes Rouges.', points: [[-8650, -900], [-8350, 500], [-9000, 2200], [-9550, 4200], [-9450, 6300], [-10300, 8500], [-11600, 9200]] },
    { id: 'piste-de-la-frange', name: 'La piste de la Frange', kind: 'track', state: 'buried', about: 'Entre les Dunes Rouges et les Terres de Fer, jusqu’à Poste 9.', points: [[-9450, 6300], [-7500, 8200], [-5000, 9500], [-2500, 10350], [1200, 10250]] },
    { id: 'piste-du-lit', name: 'La piste du Lit', kind: 'track', state: 'worn', about: 'La route basse vers la mer : dans le lit de la Rigole, par le Goulet.', points: [[-150, 700], [-900, 300], [-2000, 800], [-3400, 600], [-4200, 400], [-5400, 0], [-6400, -500], [-7400, -1080], PORT_GATES.rigole] },
    { id: 'piste-des-pommes', name: 'La piste des Pommes', kind: 'track', state: 'worn', about: 'De la Grande Route au plateau de l’ouest par le verger.', points: [[-3300, -300], [-3250, -2000], [-3200, -3850], [-3500, -4600], [-3050, -5050], [-3450, -5400], [-3000, -5750], [-3300, -6250], [-2800, -6500], [-3200, -6900], [-2900, -7400], [-3000, -8600], [-3200, -9650]] },
    { id: 'piste-des-sources', name: 'La piste des Sources', kind: 'track', state: 'worn', about: 'Du plateau au pied du Rempart.', points: [[3110, -9660], [3500, -10300], [4300, -11400], [5000, -13400], [5200, -15150]] },
    { id: 'piste-du-barrage', name: 'La piste du Barrage', kind: 'track', state: 'worn', points: [[4300, -11400], [5600, -11500], [6500, -11750]] },
    { id: 'voie-du-fer', name: 'La voie du Fer', kind: 'rail', state: 'worn', about: 'Le minerai descendait des mines à la mer, par la capitale et le Goulet.',
      points: [[4200, 12350], [3200, 11000], [2300, 9500], [2000, 7500], [1450, 5000], [700, 3000], [300, 1750], [-800, 1250], [-2000, 1050], [-3400, 780], [-4200, 430], [-5400, 30], [-6400, -470], [-7300, -900], PORT_GATES.fer] },
  ];
  w.limits = [
    { id: 'le-rempart', name: 'Le Rempart', kind: 'rampart', about: 'Une falaise de deux cent trente mètres. On voit la lumière de la plaine du nord par-dessus.', points: [[-18000, -15700], [-13000, -15500], [-8000, -16000], [-3000, -15400], [2000, -15800], [7000, -15200], [12000, -15800], [18000, -15400]] },
    { id: 'le-grand-rien', name: 'Le Grand Rien', kind: 'sink', about: 'Le sel s’amollit, le sol s’enfonce. Les traces de pneus s’arrêtent.', points: [[-16600, -11200], [-16900, -4000], [-16700, 3000], [-16900, 12200]] },
    { id: 'la-tempete-immobile', name: 'La Tempête immobile', kind: 'storm', about: 'Un mur de sable qui ne bouge pas, et qui ne laisse pas passer.', points: [[16600, -7400], [16900, -1000], [16700, 6000], [16500, 12300]] },
    { id: 'la-frontiere', name: 'La frontière du Sud', kind: 'customs', about: 'Un grillage, une barrière, un automate. Il manque toujours un tampon.', points: [[-5600, 16700], [1500, 16500], [9000, 16800], [18000, 16500]] },
    { id: 'le-coeur-noir', name: 'Les racines noires', kind: 'roots', about: 'Au-delà de la Souche, les racines ferment les dunes.', points: [[-18000, 16600], [-13000, 16900], [-8500, 16700], [-5600, 16700]] },
  ];
  return w;
}

// ───────────────────────────────────────────────────────────── A. La Roue ───────────────────────────────────────────────
// The capital in the middle of a bowl, five lands around it like petals, a spoke to each and a ring road through them all.
function roue() {
  const w = emptyWorld('la-roue', 'La Roue');
  w.about = 'La Corolle au centre d’une grande cuvette, cinq pays autour comme des pétales, un rayon vers chacun et une rocade qui les relie.';
  w.seed = 23;
  const N = 0, E = 72, SE = 144, SW = 216, W = 288, around = (r, y, reach, skip = []) => [N, 36, E, 108, SE, 180, SW, 252, W, 324].filter((a) => !skip.includes(a)).map((a) => [...pol(r, a), y, reach]);
  const wedge = (a0, a1, r0, r1, n = 7) => [...Array.from({ length: n }, (_, k) => pol(r0, a0 + ((a1 - a0) * k) / (n - 1))), ...Array.from({ length: n }, (_, k) => pol(r1, a1 - ((a1 - a0) * k) / (n - 1)))];
  const sea = ring(...pol(11800, W), 4300, 5200, 18, 0.06, 1);
  w.relief = {
    rough: 5,
    levels: [[0, 0, 120, 3000], ...around(6500, 165, 2600, [W]), [...pol(5200, W), 100, 2400], ...around(11500, 212, 3200, [W, 252, 324]), [...pol(11500, 252), 180, 3000], [...pol(11500, 324), 190, 3000], ...around(16000, 250, 3200, [W])],
    plateaus: [
      { id: 'hautes-rigoles', name: 'Le plateau des Hautes-Rigoles', rise: 140, jag: 240, wall: 0.75, points: wedge(-34, 34, 5600, 26000) },
      { id: 'plateau-de-fer', name: 'Le plateau de Fer', rise: 60, jag: 200, wall: 0.6, points: wedge(112, 176, 9800, 26000) },
    ],
    ridges: [{ id: 'le-rempart', name: 'Le Rempart', half: 2400, points: [...Array.from({ length: 21 }, (_, k) => [...pol(17200, k * 18), k * 18 > 250 && k * 18 < 326 ? 60 : 300])] }],
    canyons: [
      { id: 'rigole-du-nord', name: 'La Rigole du Nord', sheer: 1, points: [[...pol(15500, 6), 330, 30], [...pol(12500, 3), 292, 45], [...pol(9500, 0), 250, 60], [...pol(7200, -3), 206, 70], [...pol(5400, -2), 170, 110]] },
      { id: 'rigole-basse', name: 'La Rigole basse', sheer: 0.08, points: [[...pol(5400, -2), 170, 110], [...pol(3200, -8), 138, 80], [...pol(1500, -60), 117, 70], [...pol(2600, W), 106, 70], [...pol(5200, W), 86, 60], [...pol(7300, W), 62, 120]] },
    ],
    mesas: [
      { id: 'la-table', name: 'La Table', ...xz(pol(6200, 36)), r: 500, h: 120, tiers: 2 }, { id: 'le-clou', name: 'Le Clou', ...xz(pol(13200, SE)), r: 280, h: 140 },
      { id: 'la-dent', name: 'La Dent', ...xz(pol(13500, E)), r: 240, h: 110 }, { id: 'ile-du-phare', name: 'L’île du Phare', ...xz(pol(11000, W)), r: 360, h: 60, talus: 120 },
      { id: 'les-jumelles', name: 'Les Jumelles', ...xz(pol(6800, 180)), r: 250, h: 95 },
    ],
    dunes: [{ id: 'mer-jaune', ...xz(pol(11500, E)), r: 4600, rise: 55, lane: 200, wind: 0.5 }, { id: 'mer-jaune-nord', ...xz(pol(13500, 48)), r: 3000, rise: 45, lane: 190, wind: 0.5 }, { id: 'dunes-rouges', ...xz(pol(11800, SW)), r: 4600, rise: 78, lane: 260, wind: 2.2 }],
    basins: [{ id: 'mer-du-sel', name: 'La mer du Sel', kind: 'sea', level: 60, floor: 22, shore: 1100, terraces: [60, 50, 40, 30], points: sea }, { id: 'le-miroir', name: 'Le Miroir', kind: 'pan', level: 200, floor: 198.5, shore: 200, points: ring(...pol(12300, 40), 900, 700, 12, 0.07, 1) }],
  };
  const slice = (a0, a1) => [pol(4600, a0), pol(4600, (a0 + a1) / 2), pol(4600, a1), pol(27000, a1), pol(27000, (a0 + a1) / 2), pol(27000, a0)];
  w.regions = [
    { id: 'terres-de-midi', name: 'Les Terres de Midi', desert: 'mojave', rough: 4, points: ring(0, 0, 4700, 4700, 20) },
    { id: 'hautes-rigoles', name: 'Les Hautes-Rigoles', desert: 'arizona', rough: 6, points: slice(-36, 36) }, { id: 'mer-jaune', name: 'La Mer Jaune', desert: 'sahara', rough: 3, points: slice(36, 108) },
    { id: 'terres-de-fer', name: 'Les Terres de Fer', desert: 'outback', rough: 7, points: slice(108, 180) }, { id: 'dunes-rouges', name: 'Les Dunes Rouges', desert: 'namib', rough: 3, points: slice(180, 252) },
    { id: 'grand-sel', name: 'Le Grand Sel', desert: 'atacama', rough: 1, points: slice(252, 324) },
  ];
  w.water = {
    rivers: [{ id: 'rigole-du-nord', name: 'La Rigole du Nord', state: 'trickle', points: [pol(15500, 6), pol(12500, 3), pol(9500, 0), pol(7200, -3), pol(5400, -2), pol(3200, -8), pol(1500, -60), pol(2600, W), pol(5200, W), pol(7300, W)] }],
    springs: [{ id: 'les-sources', name: 'Les Sources', ...xz(pol(15500, 6)), state: 'trickle' }],
    aquifers: [{ id: 'nappe-de-la-cuvette', name: 'La nappe de la Cuvette', points: ring(0, 0, 4200, 4200, 16) }],
  };
  w.network = {
    conduits: [N, E, SE, SW, W].map((a, k) => ({ id: `racine-${k}`, name: ['La racine du Nord', 'La racine de l’Est', 'La racine du Fer', 'La racine noire', 'La racine de l’Ouest'][k], kind: 'root', state: a === SW ? 'broken' : 'dry', points: [[0, 0], pol(5000, a), pol(10500, a)] })),
    works: [{ id: 'collecteur', name: 'Le Collecteur', kind: 'collector', x: 0, z: 0 }, { id: 'barrage', name: 'Le Barrage', kind: 'dam', ...xz(pol(12500, 3)) }],
  };
  w.blight = [{ id: 'dunes-rouges', name: 'Le cœur noir', strength: 1, points: ring(...pol(11800, SW), 2800, 2200, 12, 0.1, 1) }];
  w.places = [
    place('corolle', 'La Corolle', 'capital', 0, 0, 1150, 'La ville-fleur, au fond de la cuvette, au centre exact du pays.', { flat: 900 }),
    place('balcons', 'Les Balcons', 'city', ...pol(9500, 0), 650, 'La ville verticale, dans la Rigole du Nord.'),
    place('port-a-sec', 'Port-à-Sec', 'city', ...pol(7600, W), 850, 'Le port sans mer, sur la rive d’un grand lac salé.'),
    place('garage-de-pete', 'Le garage de Pete', 'home', ...pol(12300, 40), 120, 'Au bord du Miroir.', { flat: 160 }),
    place('bis', 'Bis', 'town', ...pol(10800, E), 260, 'Refaite à l’identique à côté de l’ancienne.', { flat: 300 }), place('poste-9', 'Poste 9', 'town', ...pol(10300, SE), 240, 'Née autour d’un péage automatique.', { flat: 280 }),
    place('la-souche', 'La Souche', 'town', ...pol(10800, SW), 220, 'Des maisons dans un arbre mort.', { flat: 240 }), place('tribord', 'Tribord', 'town', ...pol(11600, 296), 200, 'Un village à bord d’un ferry couché.', { flat: 240 }),
    place('midi-moins-cinq', 'Midi-Moins-Cinq', 'town', ...pol(3800, 74), 260, 'L’horloge s’est arrêtée.', { flat: 320 }), place('contre-pente', 'Contre-Pente', 'town', ...pol(6300, 14), 220, 'Construite à l’envers du canal.', { flat: 260 }),
    place('trois-gouttes', 'Les Trois-Gouttes', 'village', ...pol(7200, 40), 160, 'Une pompe, un boulanger.', { flat: 200 }), place('la-porte', 'La Porte', 'village', ...pol(5300, -2), 130, 'Là où la Rigole sort du canyon.', { flat: 160 }),
    place('mine-4', 'La Mine 4', 'works', ...pol(13200, 150), 260, 'Une fosse en gradins.', { flat: 300 }),
  ];
  const spoke = (id, name, a, to, kind = 'main', from = 1200) => ({ id, name, kind, state: 'kept', points: [pol(from, a), pol((from + to) / 2, a + 3), pol(to, a)] });
  const rocade = [0, 20, 40, 56, E, 90, 108, 126, SE, 162, 180, 198, SW, 234, 252, 270].map((a) => pol(a === 0 ? 9900 : a < 30 || a > 300 ? 10400 : 10500, a));
  w.roads = [
    { id: 'le-grand-tour', name: 'Le Grand Tour', kind: 'road', state: 'kept', points: [0, 20, 40, 56, E, 90, 108, 126, SE, 162, 180, 198, SW, 234, 252, 270, W, 306, 324, 342, 360].map((a) => pol(1200, a)) },
    { id: 'rayon-du-nord', name: 'Le rayon du Nord', kind: 'main', state: 'kept', points: [pol(1200, 0), pol(3200, 4), pol(5000, 8), pol(5600, 12), pol(5900, 8), pol(6300, 12), pol(6700, 7), pol(8000, 4), pol(9900, 1)] },
    spoke('rayon-de-l-est', 'Le rayon de l’Est', E, 10500), spoke('rayon-du-fer', 'Le rayon du Fer', SE, 10300), spoke('rayon-des-dunes', 'Le rayon des Dunes', SW, 10500, 'road'),
    { id: 'rayon-de-la-mer', name: 'Le rayon de la Mer', kind: 'main', state: 'kept', points: [pol(1200, W), pol(4000, 291), pol(7000, 289)] },
    { id: 'rayon-de-pete', name: 'La Grande Route', kind: 'main', state: 'kept', points: [pol(1200, 40), pol(6500, 43), pol(10500, 40), pol(12100, 41)] },
    { id: 'la-rocade', name: 'La Rocade', kind: 'road', state: 'worn', points: [...rocade, pol(8200, 276), pol(7000, 289)] },
    { id: 'rocade-du-nord-ouest', name: 'La Rocade (falaises)', kind: 'road', state: 'worn', points: [pol(7000, 289), pol(8800, 306), pol(10000, 324), pol(10300, 342), pol(9900, 0)] },
    { id: 'route-du-fond', name: 'La route du Fond', kind: 'road', state: 'worn', points: [pol(3200, 4), pol(5350, -1), pol(7200, -2.6), pol(9350, 0)] },
    { id: 'traversee-du-sel', name: 'La Traversée du Sel', kind: 'track', state: 'kept', points: [pol(7000, 289), pol(8600, 292), pol(11600, 296), pol(15000, 290)] },
    { id: 'route-des-mines', name: 'La route des Mines', kind: 'road', state: 'worn', points: [pol(10300, SE), pol(13200, 150)] },
  ];
  w.limits = [{ id: 'le-rempart', name: 'Le Rempart', kind: 'rampart', points: Array.from({ length: 21 }, (_, k) => pol(16200, -100 + k * 17.5)) }, { id: 'le-grand-rien', name: 'Le Grand Rien', kind: 'sink', points: [pol(16400, 262), pol(16800, W), pol(16400, 314)] }];
  return w;
}
function xz([x, z]) { return { x, z }; }

// ───────────────────────────────────────────────────────────── B. Le Bassin ─────────────────────────────────────────────
// The dead sea in the middle; the towns stand on its old shores and look at one another across the salt.
function bassin() {
  const w = emptyWorld('le-bassin', 'Le Bassin');
  w.about = 'La mer morte occupe le centre. Les villes se tiennent sur ses anciennes rives et se regardent par-dessus le sel ; une corniche en fait le tour, des pistes la traversent tout droit.';
  w.seed = 29;
  const sea = ring(-1000, 600, 8200, 6400, 22, 0.05, 2), shore = (deg, more = 0) => { const a = ((deg - 90) * Math.PI) / 180; return [R(-1000 + (8200 + more) * Math.cos(a)), R(600 + (6400 + more) * Math.sin(a))]; };
  w.relief = {
    rough: 5,
    levels: [[-1000, 600, 30, 6000], ...[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) => [...shore(a, 1800), a > 20 && a < 130 ? 118 : 108, 2600]), ...[0, 45, 90, 135, 180, 225, 270, 315].map((a) => [...shore(a, 6500), a > 150 && a < 250 ? 215 : 190, 3600]), [11000, -1500, 150, 2400]],
    plateaus: [
      { id: 'hautes-rigoles', name: 'Le plateau des Hautes-Rigoles', rise: 165, jag: 260, wall: 0.76, points: [[-19500, -9800], [-13000, -9200], [-7000, -8400], [-2500, -8000], [1500, -8100], [6000, -8600], [11000, -9000], [19500, -9400], [19500, -19500], [-19500, -19500]] },
      { id: 'le-rempart', name: 'Le Rempart', rise: 235, jag: 150, wall: 0.92, points: [[-19500, -15800], [-8000, -16100], [2000, -15700], [12000, -15900], [19500, -15500], [19500, -19500], [-19500, -19500]] },
      { id: 'plateau-de-fer', name: 'Le plateau de Fer', rise: 60, jag: 200, wall: 0.6, points: [[-6000, 11200], [-1000, 10400], [4000, 10600], [9000, 11400], [19500, 12500], [19500, 19500], [-7000, 19500]] },
    ],
    ridges: [],
    canyons: [
      { id: 'grande-rigole', name: 'La Grande Rigole', sheer: 1, points: [[1500, -15400, 345, 30], [200, -13800, 310, 45], [-700, -12200, 276, 60], [-900, -10800, 246, 62], [-700, -9400, 214, 70], [-600, -8100, 180, 110]] },
      { id: 'le-delta', name: 'Le Delta', sheer: 0.06, points: [[-600, -8100, 180, 110], [-800, -7000, 120, 100], [-900, -6100, 66, 160], [-950, -5500, 58, 240]] },
    ],
    mesas: [
      { id: 'ile-du-phare', name: 'L’île du Phare', x: -1200, z: 300, r: 480, h: 90, talus: 160 }, { id: 'ile-aux-chevres', name: 'L’île aux Chèvres', x: 2800, z: 2600, r: 420, h: 50, talus: 120 }, { id: 'les-soeurs', name: 'Les Sœurs', x: -5200, z: -1800, r: 300, h: 60, talus: 100 },
      { id: 'la-table', name: 'La Table', x: 11800, z: 2800, r: 520, h: 120, tiers: 2 }, { id: 'le-clou', name: 'Le Clou', x: 3500, z: 14200, r: 280, h: 140 }, { id: 'la-dent', name: 'La Dent', x: 15000, z: -4500, r: 240, h: 110 },
    ],
    dunes: [{ id: 'mer-jaune', x: 14500, z: 1500, r: 4200, rise: 55, lane: 200, wind: 0.5 }, { id: 'mer-jaune-sud', x: 13500, z: 7500, r: 3600, rise: 50, lane: 200, wind: 0.5 }, { id: 'dunes-rouges', x: -12500, z: 3500, r: 4400, rise: 80, lane: 270, wind: 2.2 }, { id: 'dunes-rouges-sud', x: -11500, z: 9800, r: 3600, rise: 70, lane: 250, wind: 2.2 }],
    basins: [{ id: 'mer-du-sel', name: 'La mer du Sel', kind: 'sea', level: 60, floor: 6, shore: 1600, terraces: [60, 48, 36, 24], points: sea }, { id: 'le-miroir', name: 'Le Miroir', kind: 'pan', level: 196, floor: 194.5, shore: 200, points: ring(14800, -2600, 900, 700, 12, 0.07, 1) }],
  };
  w.regions = [
    { id: 'grand-sel', name: 'Le Grand Sel', desert: 'atacama', rough: 1, points: [...sea] },
    { id: 'hautes-rigoles', name: 'Les Hautes-Rigoles', desert: 'arizona', rough: 6, points: [[-19500, -19500], [19500, -19500], [19500, -8600], [11000, -8200], [6000, -7800], [1500, -7300], [-2500, -7200], [-7000, -7600], [-13000, -8400], [-19500, -9000]] },
    { id: 'terres-de-midi', name: 'Les Terres de Midi', desert: 'mojave', rough: 4, points: [[1500, -7300], [6000, -7800], [11000, -8200], [12800, -4000], [12600, 1500], [11500, 6500], [8500, 8200], [...shore(125)], [...shore(100)], [...shore(75)], [...shore(50)], [...shore(25)], [...shore(5)]] },
    { id: 'mer-jaune', name: 'La Mer Jaune', desert: 'sahara', rough: 3, points: [[19500, -8600], [11000, -8200], [12800, -4000], [12600, 1500], [11500, 6500], [8500, 8200], [9500, 11000], [19500, 12200]] },
    { id: 'terres-de-fer', name: 'Les Terres de Fer', desert: 'outback', rough: 7, points: [[8500, 8200], [...shore(125)], [...shore(150)], [...shore(180)], [...shore(210)], [-7500, 9500], [-8500, 19500], [19500, 19500], [19500, 12200], [9500, 11000]] },
    { id: 'dunes-rouges', name: 'Les Dunes Rouges', desert: 'namib', rough: 3, points: [[-19500, -9000], [-13000, -8400], [-7000, -7600], [...shore(325)], [...shore(300)], [...shore(270)], [...shore(240)], [...shore(210)], [-7500, 9500], [-8500, 19500], [-19500, 19500]] },
  ];
  w.water = { rivers: [{ id: 'grande-rigole', name: 'La Grande Rigole', state: 'trickle', points: [[1500, -15400], [200, -13800], [-700, -12200], [-900, -10800], [-700, -9400], [-600, -8100], [-800, -7000], [-950, -5500]] }], springs: [{ id: 'les-sources', name: 'Les Sources', x: 1500, z: -15400, state: 'trickle' }], aquifers: [{ id: 'nappe-de-l-est', name: 'La nappe de l’Est', points: ring(10200, -800, 2600, 3600, 14, 0.06, 1) }] };
  w.network = { conduits: [{ id: 'racine-de-ceinture', name: 'La racine de Ceinture', kind: 'root', state: 'dry', points: [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330, 360].map((a) => shore(a, 900)) }], works: [{ id: 'collecteur', name: 'Le Collecteur', kind: 'collector', x: 9600, z: -900 }, { id: 'barrage', name: 'Le Barrage', kind: 'dam', x: 200, z: -13800 }] };
  w.blight = [{ id: 'dunes-rouges', name: 'Le cœur noir', strength: 1, points: ring(-12500, 4500, 2600, 3000, 12, 0.1, 1) }];
  w.places = [
    place('corolle', 'La Corolle', 'capital', 9600, -900, 1150, 'La ville-fleur, sur la haute terrasse de la rive est.', { flat: 900 }),
    place('balcons', 'Les Balcons', 'city', -900, -10800, 650, 'La ville verticale, dans le canyon qui débouche sur la mer.'),
    place('port-a-sec', 'Port-à-Sec', 'city', -950, -5700, 850, 'Le port sans mer, au milieu de la rive nord.'),
    place('garage-de-pete', 'Le garage de Pete', 'home', 14700, -3300, 120, 'Au bord du Miroir.', { flat: 160 }),
    place('tribord', 'Tribord', 'town', -1500, 1700, 200, 'Un village à bord d’un ferry couché, au milieu de la mer.', { flat: 240 }), place('poste-9', 'Poste 9', 'town', ...shore(180, 1500), 240, 'Née autour d’un péage automatique, sur la rive sud.', { flat: 280 }),
    place('la-souche', 'La Souche', 'town', -11800, 3200, 220, 'Des maisons dans un arbre mort.', { flat: 240 }), place('bis', 'Bis', 'town', 14200, 2600, 260, 'Refaite à l’identique à côté de l’ancienne.', { flat: 300 }),
    place('midi-moins-cinq', 'Midi-Moins-Cinq', 'town', ...shore(120, 1200), 260, 'L’horloge s’est arrêtée.', { flat: 320 }), place('contre-pente', 'Contre-Pente', 'town', 500, -9300, 220, 'Construite à l’envers du canal.', { flat: 260 }),
    place('trois-gouttes', 'Les Trois-Gouttes', 'village', 12200, -2200, 160, 'Une pompe, un boulanger.', { flat: 200 }), place('mine-4', 'La Mine 4', 'works', 3000, 12600, 260, 'Une fosse en gradins.', { flat: 300 }),
    place('le-phare', 'Le Phare', 'landmark', -1200, 300, 120, 'L’île du milieu : on la voit de toutes les rives.'),
  ];
  const corniche = [5, 25, 50, 75, 100, 125, 150, 180, 210, 240, 270, 300, 325, 345].map((a) => shore(a, 900));
  w.roads = [
    { id: 'la-corniche', name: 'La Corniche', kind: 'main', state: 'kept', points: [...corniche, shore(5, 900)] },
    { id: 'route-du-canyon', name: 'La route du Canyon', kind: 'main', state: 'kept', points: [shore(5, 900), [-200, -7300], [300, -8000], [900, -8500], [300, -8900], [200, -9900], [-300, -10500]] },
    { id: 'route-du-fond', name: 'La route du Fond', kind: 'road', state: 'worn', points: [shore(5, 900), [-820, -7000], [-620, -8100], [-720, -9400], [-880, -10600]] },
    { id: 'route-de-la-corolle', name: 'La montée de La Corolle', kind: 'main', state: 'kept', points: [shore(75, 900), [8600, -1200]] },
    { id: 'le-grand-tour', name: 'Le Grand Tour', kind: 'road', state: 'kept', points: [[8600, -1200], [9000, -1900], [9700, -2050], [10400, -1700], [10700, -1100], [10500, -200], [9700, 250], [8900, -200], [8600, -1200]] },
    { id: 'grande-route', name: 'La Grande Route', kind: 'main', state: 'kept', points: [[10700, -1100], [12200, -2150], [13600, -2900], [14650, -3250]] },
    { id: 'traversee-nord-sud', name: 'La Traversée (nord-sud)', kind: 'track', state: 'kept', points: [[-950, -4900], [-1150, -300], [-1300, 3600], shore(180, 900)] },
    { id: 'traversee-est-ouest', name: 'La Traversée (est-ouest)', kind: 'track', state: 'kept', points: [shore(88, 900), [3000, 500], [-1150, -300], [-5500, 1400], shore(262, 900)] },
    { id: 'route-du-fer', name: 'La route du Fer', kind: 'road', state: 'kept', points: [shore(180, 900), shore(180, 1500), [-600, 10800], [1200, 11800], [3000, 12600]] },
    { id: 'piste-de-bis', name: 'La piste de Bis', kind: 'track', state: 'buried', points: [[12200, -2150], [13400, 500], [14200, 2600]] },
    { id: 'piste-de-la-souche', name: 'La piste de la Souche', kind: 'track', state: 'buried', points: [shore(262, 900), [-11800, 3200]] },
  ];
  w.limits = [{ id: 'le-rempart', name: 'Le Rempart', kind: 'rampart', points: [[-18000, -15700], [-8000, -16000], [2000, -15600], [12000, -15800], [18000, -15400]] }, { id: 'la-tempete-immobile', name: 'La Tempête immobile', kind: 'storm', points: [[16800, -9000], [17000, 1000], [16700, 12000]] }, { id: 'la-frontiere', name: 'La frontière du Sud', kind: 'customs', points: [[-8000, 16600], [3000, 16500], [18000, 16500]] }, { id: 'les-racines-noires', name: 'Les racines noires', kind: 'roots', points: [[-16500, -9000], [-16900, 3000], [-16400, 16000]] }];
  return w;
}

const canon = 'la-grande-rigole';
for (const world of [grandeRigole(), roue(), bassin()]) {
  const file = `public/world/${world.id}.json`, text = writeWorld(parseWorld(world));
  parseWorld(text);
  const kept = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
  if (kept?.edited && !force) { console.log(`${file} : retouchée dans l’atelier le ${kept.edited}, gardée telle quelle (--force pour l’écraser)`); continue; }
  writeFileSync(file, text);
  console.log(`${file} : ${(text.length / 1024).toFixed(0)} ko, ${world.places.length} lieux, ${world.roads.length} routes`);
}
writeFileSync('public/world/index.json', `${JSON.stringify({ canon, worlds: [{ id: 'la-grande-rigole', name: 'La Grande Rigole', note: 'Carte canonique' }, { id: 'la-roue', name: 'La Roue', note: 'Proposition écartée : radiale' }, { id: 'le-bassin', name: 'Le Bassin', note: 'Proposition écartée : autour de la mer' }] }, null, 1)}\n`);
