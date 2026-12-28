import type { Source } from '../../quarter/models';
import { baker, cage, cap, capsule, crank, dam, dede, door, flag, flying, garden, gate, hour, jam, lever, lid, mill, minute, receiver, rosa, sea, soil, sprout, train, wheel } from './moving';
import { booth, cellar, hall, loft, sorting } from './rooms';
import { pole, yard } from './yard';
import { collar, lantern, roof, tower, walls } from './shell';

/** What tools/build-quarter.mjs sculpts for the post office: `node tools/build-quarter.mjs 'stories.post.*'`. In the frame of its site; what moves, about its own origin. */
const both = (draw: Source['draw']) => () => Promise.resolve<Source>({ draw, near: true, far: true }), one = (draw: Source['draw']) => () => Promise.resolve<Source>({ draw, near: true });
export const MODELS: Record<string, () => Promise<Source>> = {
  'stories.post.walls': both(walls), 'stories.post.roof': both(roof), 'stories.post.lantern': both(lantern), 'stories.post.tower': both(tower), 'stories.post.collar': one(collar), 'stories.post.yard': both(yard), 'stories.post.pole': both(pole),
  'stories.post.hall': one(hall), 'stories.post.booth': one(booth), 'stories.post.sorting': one(sorting), 'stories.post.loft': one(loft), 'stories.post.cellar': one(cellar),
  'stories.post.cap': both(cap), 'stories.post.hour': one(hour), 'stories.post.minute': one(minute), 'stories.post.wheel': one(wheel), 'stories.post.crank': one(crank), 'stories.post.lever': one(lever), 'stories.post.gate': one(gate), 'stories.post.jam': one(jam),
  'stories.post.door': one(door), 'stories.post.lid': one(lid), 'stories.post.receiver': one(receiver), 'stories.post.cage': one(cage), 'stories.post.sprout': one(sprout), 'stories.post.garden': one(garden), 'stories.post.flying': one(flying), 'stories.post.capsule': one(capsule), 'stories.post.flag': one(flag),
  'stories.post.letter-mill': one(mill), 'stories.post.letter-rosa': one(rosa), 'stories.post.letter-baker': one(baker), 'stories.post.letter-dede': one(dede), 'stories.post.letter-train': one(train), 'stories.post.letter-sea': one(sea), 'stories.post.letter-dam': one(dam), 'stories.post.letter-soil': one(soil),
};
