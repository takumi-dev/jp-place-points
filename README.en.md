# jp-place-points

Offline reference points for Japanese prefectures and municipalities

[日本語](README.md) · [Offline demo](docs/index.html) · [Example](example/main.ts) · [MIT](LICENSE)

```sh
npm install github:takumi-dev/jp-place-points#v0.1.0
```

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
