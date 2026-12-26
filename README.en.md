# jp-place-points

Find a reference point for a place name or estimate the prefecture of a coordinate. Review uncertain matches before assigning a region.

[日本語](README.md) · [Offline demo](docs/index.html) · [Example](example/main.ts) · [MIT](LICENSE)

## Example · Fill in the prefecture for a store location

Compare the result for Tokyo Station with a point in the Pacific Ocean. Leave the prefecture unset if there is no match.

Review candidate areas and approximate distances near boundaries. Select **スマホ幅の要約を見る** for a narrow preview of up to three results. Switch back for all fields.

<img src="docs/views/compact.svg" width="360" alt="地域の判定 · jp-place-points">

## Quick start

```sh
npm install github:takumi-dev/jp-place-points#v0.1.0
```

To install from a checkout, run `npm ci` and `npm pack` in the repository. In your app, run `npm install /path/to/jp-place-points-0.1.0.tgz`.

Prefill the prefecture on a store registration form only for a high-confidence match. Otherwise ask the user to select it.

```ts
import { regionAtWithConfidence } from 'jp-place-points/reverse'

const store = { lat: 35.6812, lng: 139.7671 }
const region = regionAtWithConfidence(store.lat, store.lng)
const preset = region.confidence === 'high' ? region.prefecture?.name : undefined
console.log(preset ?? '要確認') // => 東京都
```

### Related operations

```ts
import { getPlace, findPlaces, nearestPlace, toGeoJSON } from 'jp-place-points'
import { regionAtWithConfidence } from 'jp-place-points/reverse'

getPlace('JP-13')
findPlaces('府中市')
findPlaces('ふちゅうし', { prefecture: 34 })
const result = regionAtWithConfidence(35.6812, 139.7671)
console.log(result.prefecture?.name, result.confidence, result.method)
nearestPlace(35.6812, 139.7671, { kind: 'municipality' })
toGeoJSON(findPlaces('札幌市'))
```

The 47 area centers are approximate equal-area centroids and may lie offshore. The 1,741 municipality points are office references, including Tokyo special wards. Keep leading zeroes in codes. Search accepts kana and retains homonyms. Coordinates are latitude first except in GeoJSON. Nearest point and polygon containment are separate.

Use `regionAt` for the best candidate or `regionAtWithConfidence` for its method and confidence. With defaults, confidence is high beyond 3 km from simplified boundaries, medium at 1–3 km and low within 1 km, for ties or for office estimates. This is a heuristic. No match gives `none` and an undefined prefecture. Missing polygons can be supplemented within 3 km of an office. A conflicting polygon near an edge can be overridden only within 250 m of an office. Set `{fallbackKm: 0}` to disable both. Coastal waters may match and small islands may be missing.

Of 1,741 office references, 1,669 match using polygons alone and 72 are corrected using the same references. This checks consistency only. For municipal boundaries pass GeoJSON polygon features to `createLocator`. See [data terms](NOTICE.md).

Clone the repository and run `npm ci`, `npm test`, `npm run check:examples` and `node example/main.ts` with Node 22.18 or newer. No runtime dependencies. Please include a minimal redistributable fixture with bug reports.

## Look up an office point by code

`getPlace` returns undefined for an unknown code. Otherwise the record includes `code`, `name`, `lat` and `lng`. `kana`, `en` and `localCode` are optional. `findPlaces` returns an array and accepts a `limit`.

`nearestPlace` returns `place` and `distanceKm`, or undefined if no point meets the filter. The example searches from an office's own coordinates, giving zero distance.

Check `source` for an office reference (`office`) or an approximate regional centroid (`area-center`).

Save the following block as `example.mts` in your app and run `node example.mts` with Node.js 22.18 or later. The last comment shows the expected output.

```ts
import { getPlace, nearestPlace } from 'jp-place-points'

const office = getPlace('13101')
if (!office) throw new Error('13101')
const hit = nearestPlace(office.lat, office.lng, { kind: 'municipality' })
console.log(hit?.place.name, hit?.distanceKm) // => 千代田区 0
```
