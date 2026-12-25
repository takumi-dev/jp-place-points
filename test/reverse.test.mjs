import { regionAt, createLocator } from '../dist/reverse.js';
import { strict as assert } from 'node:assert';
import test from 'node:test';
test('Tokyo, Kyoto, Osaka, Sapporo, Fukuoka and Okinawa', () => {
  for (const [lat, lng, code] of [
    [35.6812, 139.7671, 'JP-13'],
    [35.01, 135.75, 'JP-26'],
    [34.7, 135.49, 'JP-27'],
    [43.06, 141.35, 'JP-01'],
    [33.59, 130.42, 'JP-40'],
    [26.25, 127.73, 'JP-47'],
  ]) {
    const result = regionAt(lat, lng, { marginKm: 0 });
    assert.equal(result.prefecture?.code, code, code);
  }
});
test('sea and out-of-scope locations', () => {
  for (const p of [
    [0, 0],
    [35, 150],
    [35, 120],
  ])
    assert.equal(regionAt(...p).status, 'unmatched');
  assert.throws(() => regionAt(NaN, 0));
});
test('margin withholds an uncertain result', () => {
  const r = regionAt(35.6812, 139.7671, { marginKm: 99 });
  assert.equal(r.prefecture, undefined);
  assert.equal(r.status, 'ambiguous');
  assert.throws(() => regionAt(35, 139, { marginKm: -2 }));
});
const square = (a, b) => [
  [130 + a, 30 + a],
  [130 + b, 30 + a],
  [130 + b, 30 + b],
  [130 + a, 30 + b],
  [130 + a, 30 + a],
];
const area = createLocator([
  {
    properties: 'west',
    geometry: { type: 'Polygon', coordinates: [square(0, 4), square(1, 2)] },
  },
  {
    properties: 'east',
    geometry: {
      type: 'MultiPolygon',
      coordinates: [[square(4, 6)], [square(7, 8)]],
    },
  },
]);
test('holes and islands', () => {
  assert.deepEqual(area(31.5, 131.5), []);
  assert.equal(area(37.3, 137.5)[0].properties, 'east');
  assert.equal(area(33, 131)[0].relation, 'inside');
});
test('shared vertices and invalid data', () => {
  assert.deepEqual(
    area(34, 134).map((h) => h.relation),
    ['boundary', 'boundary'],
  );
  assert.equal(area(31, 131.5)[0].relation, 'boundary');
  assert.throws(() => area(12, 181));
  assert.throws(() =>
    createLocator([
      { properties: 1, geometry: { type: 'Polygon', coordinates: [] } },
    ]),
  );
});

import { findPlaces } from '../dist/index.js';
test('published margin does not assign an office to a different prefecture', () => {
  let matched = 0;
  for (const office of findPlaces('', { kind: 'municipality' })) {
    const hit = regionAt(office.lat, office.lng);
    if (hit.status === 'inside') {
      matched++;
      assert.equal(hit.prefecture.code, office.prefecture, office.name);
    }
  }
  assert.ok(matched >= 1200);
});
