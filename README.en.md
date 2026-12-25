# jp-place-points

Offline reference points for Japanese prefectures and municipalities

[日本語](README.md) · [Offline demo](docs/index.html) · [Example](example/main.ts) · [MIT](LICENSE)

```sh
npm install github:takumi-dev/jp-place-points#v0.1.0
```

```ts
import { getPlace, findPlaces, nearestPlace, toGeoJSON } from 'jp-place-points'
import { regionAt } from 'jp-place-points/reverse'

getPlace('JP-13')
findPlaces('府中市')
findPlaces('ふちゅうし', { prefecture: 34 })
const result = regionAt(35.6812, 139.7671)
if (result.status === 'inside') console.log(result.prefecture?.name)
nearestPlace(35.6812, 139.7671, { kind: 'municipality' })
toGeoJSON(findPlaces('札幌市'))
```

The 47 area centers are approximate equal-area centroids and may lie offshore. The 1,741 municipality points are office references, including Tokyo special wards. Keep leading zeroes in codes. Search accepts kana and retains homonyms. Coordinates are latitude first except in GeoJSON. Nearest point and polygon containment are separate.

Import `regionAt` from the optional reverse entry point. The default 3 km margin withholds near-edge results. Among 1,741 reference points, 1,201 were assigned to their expected prefecture, 488 withheld and 52 unmatched. This is a consistency check on one sample. Small islands and coasts may be missing. For municipal boundaries supply your own GeoJSON polygon features to `createLocator`. See [data terms](NOTICE.md).

Clone the repository and run `npm ci`, `npm test`, `npm run check:examples` and `node example/main.ts` with Node 22.18 or newer. No runtime dependencies. Please include a minimal redistributable fixture with bug reports.
