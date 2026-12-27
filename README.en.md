# jp-place-points

Find a reference point for a place name or estimate the prefecture of a coordinate. Review uncertain matches before assigning a region.

[日本語](README.md) · [Offline demo](docs/index.html) · [Example](example/main.ts) · [MIT](LICENSE)

## What you can build

- **Find the current prefecture.** Use device coordinates to preselect a region for a store search and offer alternatives near a border.
- **Center a map by place name.** Look up the municipality a user entered and center the map on its reference point.
- **Plot municipalities.** Convert search results to GeoJSON and display their reference points together.

## Example · Fill in the prefecture for a store location

Compare the result for Tokyo Station with a point in the Pacific Ocean. Leave the prefecture unset if there is no match.

Review candidate areas and approximate distances near boundaries. Select **スマホ幅の要約を見る** for a narrow preview of up to three results. Switch back for all fields.

<img src="docs/views/compact.svg" width="360" alt="地域の判定 · jp-place-points">

## Quick start

```sh
npm install jp-place-points
```

Prefill the prefecture on a store registration form only for a high-confidence match. Otherwise ask the user to select it.

```ts
import { regionAtWithConfidence } from 'jp-place-points/reverse'

const store = { lat: 35.6812, lng: 139.7671 }
const region = regionAtWithConfidence(store.lat, store.lng)
const preset = region.confidence === 'high' ? region.prefecture?.name : undefined
console.log(preset ?? '要確認') // => 東京都
```

## Plain JavaScript in a browser

Load one version-pinned, self-contained script after publication:

```html
<script src="https://cdn.jsdelivr.net/npm/jp-place-points@0.1.0/dist/browser.js"></script>
<script>
const points = JpPlacePoints.findPlaces('府中市');
const region = JpPlacePoints.regionAtWithConfidence(35.6812, 139.7671);
console.log(points.map(p => p.name), region.prefecture?.name); // Tokyo
</script>
```

Use `https://unpkg.com/jp-place-points@0.1.0/dist/browser.js` after npm registration or the versioned `https://takumi-dev.github.io/jp-place-points/v0.1.0/jp-place-points.js` after Pages deployment. The [browser example](https://takumi-dev.github.io/jp-place-points/browser.html) accepts coordinates and optionally a user's explicit geolocation permission on HTTPS/localhost. Processing stays on the device. The existing ESM entry points are unchanged. Estimates are not legally authoritative boundaries or addresses.

## Result structure

`regionAtWithConfidence()` returns one prefecture estimate. Check `status` and `confidence` first. Use `candidates` to offer alternatives when the location is uncertain.

| Property | Type | Meaning |
| --- | --- | --- |
| `status` | `string` | `inside`, `estimated` or `unmatched` |
| `prefecture` | `Place` / `undefined` | Selected prefecture, or `undefined` if unmatched |
| `confidence` | `string` | `high`, `medium`, `low` or `none` |
| `method` | `string` | `polygon`, `nearby-office` or `none` |
| `candidates` | `Place[]` | Candidate prefectures |
| `edgeDistanceKm` | `number` / `undefined` | Distance to the simplified boundary in km |
| `referenceDistanceKm` | `number` / `undefined` | Distance in km to the reference point used for office correction |

A `Place` has a `code`, `kind` (`prefecture` or `municipality`), `name`, reference coordinates `lat` and `lng`, and `source` (`area-center` or `office`). The parent prefecture code `prefecture`, `kana`, `en` and `localCode` are optional. The coordinates describe the reference point, which can differ from the store location.

This is `region` from the example. JSON omits fields whose value is `undefined`.

```json
{
  "status": "inside",
  "prefecture": {
    "kind": "prefecture",
    "name": "東京都",
    "code": "JP-13",
    "localCode": "130001",
    "en": "Tokyo",
    "kana": "とうきょうと",
    "lat": 34.991281,
    "lng": 139.598768,
    "source": "area-center"
  },
  "confidence": "high",
  "method": "polygon",
  "candidates": [
    {
      "kind": "prefecture",
      "name": "東京都",
      "code": "JP-13",
      "localCode": "130001",
      "en": "Tokyo",
      "kana": "とうきょうと",
      "lat": 34.991281,
      "lng": 139.598768,
      "source": "area-center"
    }
  ],
  "edgeDistanceKm": 3.479157820212035
}
```

`regionAt()` returns only `status`, `prefecture`, `candidates` and `edgeDistanceKm`. `getPlace()` returns a `Place` or `undefined`, `findPlaces()` returns a `Place[]`, and `nearestPlace()` returns `{ place, distanceKm }` or `undefined`. `toGeoJSON()` returns a `FeatureCollection` of `Point` features in `[longitude, latitude]` order.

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

[CDN integration example](https://takumi-dev.github.io/jp-place-points/cdn-form.html) loads the pinned npm script directly and fills editable registration-form fields. The municipality is only a nearby representative-point suggestion, not a boundary determination. Preview the resulting form JSON without submitting. The [local copy](docs/browser.html) works without npm publication or network access.
