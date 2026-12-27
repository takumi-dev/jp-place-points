import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import * as points from '../dist/index.js';
import * as reverse from '../dist/reverse.js';
const source=readFileSync(new URL('../dist/browser.js',import.meta.url),'utf8');
const ctx=vm.createContext({fetch(){throw Error('Network not allowed');}});
vm.runInContext(source,ctx);
const sdk=ctx.JpPlacePoints;
test('classic script exports the same public functions as both ESM entry points',()=>{
 assert.deepEqual(Object.keys(sdk).sort(),[...Object.keys(points),...Object.keys(reverse)].sort());
 assert.ok(Object.isFrozen(sdk));
});
test('browser place lookup and reverse estimates match ESM with no network',()=>{
 for(const [actual,expected] of [
   [sdk.getPlace('JP-13'),points.getPlace('JP-13')],
   [sdk.findPlaces('府中市'),points.findPlaces('府中市')],
   [sdk.nearestPlace(35.6812,139.7671),points.nearestPlace(35.6812,139.7671)],
   [sdk.toGeoJSON(sdk.findPlaces('府中市')),points.toGeoJSON(points.findPlaces('府中市'))],
   [sdk.regionAtWithConfidence(35.6812,139.7671),reverse.regionAtWithConfidence(35.6812,139.7671)],
   [sdk.regionAt(20,150),reverse.regionAt(20,150)]
 ]) assert.equal(JSON.stringify(actual),JSON.stringify(expected));
 assert.equal(sdk.regionAtWithConfidence(35.6812,139.7671).prefecture.name,'東京都');
});
test('versioned Pages script exactly matches npm browser asset',()=>{
 const published=readFileSync(new URL('../docs/v0.1.0/jp-place-points.js',import.meta.url),'utf8');
 assert.equal(published,source);
});
