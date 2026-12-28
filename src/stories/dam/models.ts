import type { Source } from '../../quarter/models';
import { arm, bank, barrel, basin, bloom, boat, bucket, bucketWater, cage, collar, desk, fist, gallery, gate, gourds, leaf, letterbox, pebble, pipe, portal, rails, reeds, tap, tapWheel, trough, vane, wheel } from './parts';
import { BAYS } from './plan';
import { breach, brim, flume, lodge, mouths, plain, tower, weir, whole } from './wall';

/** What tools/build-quarter.mjs sculpts for the dam: `node tools/build-quarter.mjs 'stories.dam.*'`. In the frame of ./plan.ts; what moves, about its own axis. */
const both = (draw: Source['draw']) => () => Promise.resolve<Source>({ draw, near: true, far: true }), one = (draw: Source['draw']) => () => Promise.resolve<Source>({ draw, near: true });
const away = (draw: Source['draw']) => () => Promise.resolve<Source>({ draw, far: true });
const low = (draw: Source['draw']) => () => Promise.resolve<Source>({ draw, low: true });
const own: Record<string, () => Promise<Source>> = {
  breach: both(breach), lodge: both(lodge), brim: one(brim), weir: both(weir), flume: both(flume), tower: both(tower), gourds: both(gourds), gallery: both(gallery), rails: both(rails), pipe: both(pipe), basin: both(basin), portal: both(portal), desk: both(desk), barrel: one(barrel), trough: one(trough),
  mouths: both(mouths), afar: low(whole), thirst: low((b) => { gourds(b); arm(b); tap(b); }),
  arm: both(arm), tap: both(tap), fist: one(fist), 'collar-arm': one(collar(0.62)), 'collar-tap': one(collar(1.12)), bloom: one(bloom), gate: one(gate), leaf: one(leaf), cage: one(cage), vane: one(vane), wheel: one(wheel), 'tap-wheel': one(tapWheel), bucket: one(bucket), 'bucket-water': one(bucketWater), letterbox: one(letterbox), boat: one(boat), pebble: one((b) => pebble(b, 0.2, 1)), reeds: one(reeds), 'bank-reeds': away(reeds), 'bank-bush': away(bank.bush), 'bank-poplar': away(bank.poplar),
};
for (const k of BAYS) if (k !== 0 && k !== 1 && k !== 3) own[`bay${k}`] = both(plain(k));
export const MODELS: Record<string, () => Promise<Source>> = Object.fromEntries(Object.entries(own).map(([name, source]) => [`stories.dam.${name}`, source]));
