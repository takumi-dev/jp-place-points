# jp-place-points

日本の都道府県・市区町村をオフラインで検索

[English](README.en.md) · [デモ](https://takumi-dev.github.io/jp-place-points/) · [動くサンプル](example/main.ts) · [MIT](LICENSE)

## 使い方

GitHub から導入する場合は Git と npm が必要です。サンプルの実行には Node.js 22.18 以降を推奨します。実行時の外部依存はありません。

```sh
npm install github:takumi-dev/jp-place-points#v0.1.0
```

```ts
import { getPlace, findPlaces, nearestPlace, toGeoJSON } from 'jp-place-points'
import { regionAt } from 'jp-place-points/reverse'

getPlace('JP-13')                 // 東京都の概算重心
findPlaces('府中市')               // 東京都・広島県
findPlaces('ふちゅうし', { prefecture: 34 })
const result = regionAt(35.6812, 139.7671)
if (result.status === 'inside') console.log(result.prefecture?.name)
nearestPlace(35.6812, 139.7671, { kind: 'municipality' })
toGeoJSON(findPlaces('札幌市'))
```

## 何を返すか

- `getPlace` は都道府県コード（13、JP-13）、5桁の地域コード、6桁の団体コードに対応。先頭のゼロを残すため文字列で渡します。
- `findPlaces` は完全一致、前方一致、部分一致の順。かなと全半角を吸収し、同名の自治体を残します。空文字で全件。絞り込みは `kind`、`prefecture`、`limit`。
- 47都道府県の `area-center` は簡略化された境界を円筒等積図法で投影して求めた面積重心です。島を含むため海上にもなります。市区町村1,741件の `office` は庁舎等の代表点です。東京23区を含み、政令市の行政区は除きます。
- `nearestPlace` は代表点までの球面距離（km）です。所属の判定には `regionAt` を使います。入力は緯度・経度の順、GeoJSONの出力は経度・緯度です。

## 逆引きの限界と検証

境界データは `/reverse` のみが読み込みます。簡略境界までの距離が `marginKm`（既定3km）以内、または候補が複数なら `ambiguous`、領域外や未収録なら `unmatched` を返します。このとき `prefecture` は未定義です。候補は `candidates`、距離の概算は `edgeDistanceKm` で確認できます。海岸、離島、県境に誤差があり、住所・契約・行政手続の確定には使えません。

`npm run audit:regions` で自治体代表点と所属都道府県を照合できます。この標本は全国の任意地点の正答率を示すものではありません。

| 余白 | 一致 | 異なる県 | 保留 | 領域外 |
|---|---:|---:|---:|---:|
| 0 km | 1,668 | 20 | 1 | 52 |
| 3 km | 1,201 | 0 | 488 | 52 |

市区町村の区域は同梱していません。独自に用意した GeoJSON の Polygon / MultiPolygon に対しては飛び地・穴・共有境界を扱えます。

```ts
import { createLocator } from 'jp-place-points/reverse'
const locate = createLocator([{ properties: 'サンプル区域', geometry: {
  type: 'Polygon', coordinates: [[[139,35],[140,35],[139,36],[139,35]]]
}}])
locate(35.1,139.1) // [{ properties: 'サンプル区域', relation: 'inside' }]
```

## データの再生成

`node tool/generate.mjs` で [固定した公開ファイル](tool/sources.json) を取得し、Git blob ID を確認して再計算します。通常の利用時に通信はありません。[データ出典と利用条件](NOTICE.md)

## ローカルで試す

リポジトリを取得し、次のコマンドを実行します。デモは [docs/index.html](docs/index.html) を直接開いても動きます。

```sh
npm ci
npm test
npm run check:examples
node example/main.ts
```

不具合の報告には最小の再現例と期待する結果、実行環境を添えてください。公開できるデータだけを使用してください。
