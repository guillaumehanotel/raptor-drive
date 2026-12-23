// Checks the tuner of the radio page: node tools/test-dial.mjs
import assert from 'node:assert/strict';
import { allocate, auxPlace, BAND, nearest, place } from '../src/radio/dial.ts';

const response = await fetch('https://radio.home.guiguihub.ovh/all-stations.json');
const stations = await response.json();
const names = stations.map(({ name }) => name);
const dial = allocate(stations);
const sorted = [...dial.values()].sort((a, b) => a - b);

assert.equal(dial.size, names.length);
assert.ok(sorted[0] >= BAND.low && sorted.at(-1) <= BAND.high);
for (let i = 1; i < sorted.length; i++) assert.ok(sorted[i] - sorted[i - 1] > 0.59, `${sorted[i - 1]} and ${sorted[i]} are too close`);
assert.equal(dial.get('Emotion 98.3'), 98.3);
assert.equal(dial.get('The Chamber 106.6'), 106.6);

const extended = allocate([...stations, { name: 'New A' }, { name: 'New B' }]);
assert.equal(new Set(extended.values()).size, names.length + 2);
for (const name of names) assert.equal(extended.get(name), dial.get(name), 'a newcomer must not move the others');
assert.equal(allocate([{ name: 'Alone' }]).get('Alone'), 98);

const places = [...sorted.map(place), ...Array.from({ length: 6 }, (_, i) => auxPlace(i, 6))];
for (let i = 0; i < places.length; i++) {
  assert.ok(places[i] > 0 && places[i] < 1);
  if (i) assert.ok(places[i] > places[i - 1]);
  assert.equal(nearest(places, places[i]), i);
}
assert.equal(nearest(places, 0), 0);
assert.equal(nearest(places, 1), places.length - 1);
console.log(`${names.length} stations on the dial, all checks passed`);
