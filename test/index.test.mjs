import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getPlace,
  findPlaces,
  nearestPlace,
  toGeoJSON,
} from '../dist/index.js';
test('counts and coordinates', () => {
  for (const [kind, count] of [
    ['prefecture', 47],
    ['municipality', 1741],
  ]) {
    const rows = findPlaces('', { kind });
    assert.equal(rows.length, count);
    assert.equal(new Set(rows.map((r) => r.code)).size, count);
    for (const row of rows) {
      assert.equal(getPlace(row.code), row);
      assert.ok(Math.abs(row.lat) <= 90 && Math.abs(row.lng) <= 180);
    }
  }
});
test('all 47 capitals are not used as centers', () => {
  for (let i = 1; i <= 47; i++) {
    const p = getPlace(String(i));
    assert.equal(p.source, 'area-center');
    assert.equal(p, getPlace(p.localCode));
    assert.ok(findPlaces('', { prefecture: i }).length > 0);
  }
});
test('homonyms and prefecture scope', () => {
  assert.deepEqual(
    findPlaces('府中市').map((p) => p.prefecture),
    ['JP-13', 'JP-34'],
  );
  assert.equal(findPlaces('フチュウシ', { prefecture: 34 })[0].code, '342084');
});
test('kana, width, combined names', () =>
  assert.equal(findPlaces('ﾎｯｶｲﾄﾞｳ ｻｯﾎﾟﾛｼ')[0].code, '011002'));
test('invalid code and limits', () => {
  assert.equal(getPlace('xx'), undefined);
  assert.deepEqual(findPlaces('府中', { limit: 0 }), []);
  assert.throws(() => findPlaces('', { limit: -1 }));
});
test('read only records', () =>
  assert.throws(() => {
    getPlace('JP-01').lat = 2;
  }));
test('nearest with filters', () => {
  const p = getPlace('011002');
  const found = nearestPlace(p.lat, p.lng, { prefecture: 1 });
  assert.equal(found.place, p);
  assert.equal(found.distanceKm, 0);
  assert.throws(() => nearestPlace(95, 0));
});
test('GeoJSON order', () => {
  const p = getPlace('JP-47');
  assert.deepEqual(toGeoJSON([p]).features[0].geometry.coordinates, [
    p.lng,
    p.lat,
  ]);
});
test('no obsolete designated city wards', () => {
  assert.deepEqual(
    findPlaces('浜松市').map((p) => p.name),
    ['浜松市'],
  );
  assert.equal(
    findPlaces('', { prefecture: 13 }).filter((p) => p.name.endsWith('区'))
      .length,
    23,
  );
});
test('no international data', () => {
  assert.equal(getPlace('JP'), undefined);
  assert.equal(findPlaces('').length, 1788);
});
test('all short local codes round trip', () => {
  for (const p of findPlaces(''))
    assert.equal(getPlace((p.localCode ?? p.code).slice(0, 5)), p);
});
