import {
  regionAtWithConfidence,
  regionAt,
  createLocator,
} from '../dist/reverse.js';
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
test('a larger margin lowers confidence without dropping the result', () => {
  const r = regionAtWithConfidence(35.6812, 139.7671, { marginKm: 99 });
  assert.equal(r.prefecture.name, '東京都');
  assert.ok(['low', 'medium'].includes(r.confidence));
  assert.equal(
    regionAt(35.6812, 139.7671, { marginKm: 99 }).prefecture,
    r.prefecture,
  );
  assert.equal(regionAtWithConfidence(35, 150).confidence, 'none');
  for (const bad of [-1, Infinity, NaN]) {
    assert.throws(() => regionAt(35, 139, { marginKm: bad }));
    assert.throws(() => regionAt(35, 139, { fallbackKm: bad }));
  }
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
test('each office resolves to its recorded prefecture, including islands', () => {
  const offices = findPlaces('', { kind: 'municipality' });
  assert.equal(offices.length, 1741);
  const grades = new Set();
  for (const o of offices) {
    const hit = regionAtWithConfidence(o.lat, o.lng);
    assert.equal(hit.prefecture?.code, o.prefecture, o.name);
    assert.equal(hit.candidates[0], hit.prefecture);
    grades.add(hit.confidence);
  }
  assert.deepEqual(grades, new Set(['low', 'medium', 'high']));
});
test('island estimate is explicit and can be disabled', () => {
  const p = findPlaces('座間味村')[0];
  const r = regionAtWithConfidence(p.lat + 0.001, p.lng);
  assert.equal(r.method, 'nearby-office');
  assert.equal(r.status, 'estimated');
  assert.ok(r.referenceDistanceKm < 0.2);
  assert.equal(r.confidence, 'low');
  assert.equal(r.prefecture.code, 'JP-47');
  assert.equal(regionAt(p.lat, p.lng, { fallbackKm: 0 }).status, 'unmatched');
});

test('coastal and cross-border probes independent of the office centroids', () => {
  // Approximate neighborhood probes on either side of the Tama, Edo and Kanmon crossings.
  const probes = [
    [35.5625,139.716,'13'], [35.531,139.697,'14'],
    [35.636,139.883,'12'], [35.663,139.872,'13'],
    [35.103,139.077,'22'], [35.147,139.102,'14'],
    [43.197,140.994,'01'], [26.206,127.65,'47'],
    [33.95,130.923,'35'], [33.944,130.961,'40'],
  ];
  for (const [lat,lng,code] of probes) {
    const r = regionAtWithConfidence(lat,lng,{fallbackKm:0});
    assert.equal(r.prefecture?.code, 'JP-'+code);
    assert.equal(r.method,'polygon');
    assert.ok(['medium','low'].includes(r.confidence));
  }
});
test('offshore probes have no inferred administrative area', () => {
  for (const [lat,lng] of [[35.5,139.85],[34.4,139.55],[33.6,135.0]]) {
    const r = regionAtWithConfidence(lat,lng);
    assert.equal(r.status,'unmatched');
    assert.equal(r.confidence,'none');
    assert.deepEqual(r.candidates,[]);
  }
});
