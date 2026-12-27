import type { RoundPlan } from '../../adventure/rounds/round';
import { along, STOPS, type Sample, type Spot, type StopId } from './land';

/** A way from one stop to the next: pieces of roads and tracks, end to end. */
type Way = [line: string, from: Spot, to: Spot][];
interface Leg { to: StopId; safe: Way; risky?: Way }
export interface Course extends RoundPlan { legs: Leg[] }

const S = STOPS, FORK = { x: 60, z: 1100 }, MOUTH = { x: 1880, z: 1340 }, BEND = { x: 1480, z: 690 };
const course = (id: string, name: string, heading: number, par: number, legs: Leg[]): Course => ({ id, name, par, legs, start: { x: S.depot.x, z: S.depot.z, heading }, stops: legs.map(({ to }) => S[to]) });

/** `par`: what the driver of tools/check-driving-lab.mjs does on the roads with a Land Cruiser and the sober tank, a little rounded. */
export const COURSES: Course[] = [
  course('canyon', 'Le courrier du canyon', 0.17, 260, [
    { to: 'lookout', safe: [['north', S.depot, S.lookout]] },
    { to: 'farm', safe: [['north', S.lookout, FORK], ['bridge', FORK, S.farm]], risky: [['leap', S.lookout, S.farm]] },
    { to: 'well', safe: [['east', S.farm, MOUTH], ['canyon', MOUTH, S.well]] },
    { to: 'halt', safe: [['canyon', S.well, S.halt]] },
  ]),
  course('dunes', 'Du pain sur les dunes', 1.25, 220, [
    { to: 'hut', safe: [['east', S.depot, S.hut]] },
    { to: 'mill', safe: [['east', S.hut, BEND], ['dunes', BEND, S.mill]], risky: [['crests', S.hut, S.mill]] },
    { to: 'camp', safe: [['dunes', S.mill, S.camp]], risky: [['slip', S.mill, S.camp]] },
    { to: 'depot', safe: [['hills', S.camp, S.depot]], risky: [['scrub', S.camp, S.depot]] },
  ]),
  course('salt', 'La tournée du sel', -1.85, 260, [
    { to: 'saltworks', safe: [['salt', S.depot, S.saltworks]] },
    { to: 'mast', safe: [['salt', S.saltworks, S.mast]], risky: [['brine', S.saltworks, S.mast]] },
    { to: 'pier', safe: [['salt', S.mast, S.pier]], risky: [['flats', S.mast, S.pier]] },
    { to: 'saltworks', safe: [['salt', S.pier, S.saltworks]], risky: [['rush', S.pier, S.saltworks]] },
    { to: 'depot', safe: [['salt', S.saltworks, S.depot]] },
  ]),
];

export const lineOf = (way: Way): Sample[] => way.flatMap(([id, from, to]) => along(id, from, to));
/** From the start to the last stop, by the roads or by the shortcuts. */
export const wayOf = ({ legs }: Course, risky: boolean): Sample[] => legs.flatMap((leg) => lineOf(risky && leg.risky ? leg.risky : leg.safe));
