# jp-place-points

都道府県や市区町村の名前から地図に表示する代表点を探せます。座標から都道府県を推定し、判定が難しい場所では候補を確認できます。都道府県と市区町村のデータを同梱し、オフラインで検索できます。

[English](README.en.md) · [デモ](https://takumi-dev.github.io/jp-place-points/) · [動くサンプル](example/main.ts) · [MIT](LICENSE)

## こんな使い方ができます

- **現在地の都道府県を調べる**　スマートフォンの座標から都道府県を推定し、店舗検索のエリアを自動で選択できます。境界付近では候補を表示できます。
- **地名で地図を移動する**　入力した市区町村名から代表点を取得し、その地域を地図の中心に表示できます。
- **自治体を地図に並べる**　検索した自治体の代表点をGeoJSONに変換し、地図上にまとめて表示できます。

## 使用例　店舗の位置から都道府県を補う

東京駅の近くにある店舗を登録する場面です。「東京駅」と「太平洋」で判定結果を比較できます。地名検索に切り替えて「府中市」と入力すると、東京と広島の候補が表示されます。手元の [docs/index.html](docs/index.html) をブラウザで開くと試せます。

境界付近では候補と概算距離を一緒に確かめます。「スマホ幅の要約を見る」で、表示中の結果を最大3件まで確認できます。全項目を見るには通常表示に戻してください。

<img src="docs/views/compact.svg" width="360" alt="地域の判定 · jp-place-points">

## 使い方

サンプルの実行には Node.js 22.18 以降を推奨します。実行時の外部依存はありません。

```sh
npm install jp-place-points
```

店舗の登録画面で、判定の確度が高い場合だけ都道府県を入力しておく例です。ほかの場合は利用者に選んでもらいます。

```ts
import { regionAtWithConfidence } from 'jp-place-points/reverse'

const store = { lat: 35.6812, lng: 139.7671 }
const region = regionAtWithConfidence(store.lat, store.lng)
const preset = region.confidence === 'high' ? region.prefecture?.name : undefined
console.log(preset ?? '要確認') // => 東京都
```

## CDNから素のJavaScriptで使う

バンドラーもnpmも不要です。公開後は、バージョン固定の以下のURLから、全データ入りの単一スクリプトを読み込めます。

```html
<script src="https://cdn.jsdelivr.net/npm/jp-place-points@0.1.0/dist/browser.js"></script>
<script>
const points = JpPlacePoints.findPlaces('府中市');
const region = JpPlacePoints.regionAtWithConfidence(35.6812, 139.7671);
console.log(points.map(p => p.name), region.prefecture?.name); // 東京都
</script>
```

- npm公開後の代替CDN: `https://unpkg.com/jp-place-points@0.1.0/dist/browser.js`
- npm公開前でも使えるGitHub Pages版（Pages公開後）: `https://takumi-dev.github.io/jp-place-points/v0.1.0/jp-place-points.js`
- [ブラウザで試す](https://takumi-dev.github.io/jp-place-points/browser.html): 座標入力またはボタンで許可を得て現在地を利用できます。計算は端末内で行い、位置情報をサーバーへ送信しません。現在地取得にはHTTPS等の安全なコンテキストとユーザー許可が必要です。
- npmのESM版（`jp-place-points`、`jp-place-points/reverse`）も従来通りです。データは概略的な代表点・境界で、法的な行政区域や住所を確定する用途には使えません。

## 結果のデータ構造

`regionAtWithConfidence()` は都道府県の推定結果を1件返します。まず `status` と `confidence` を確認し、判定が難しい場合は `candidates` を表示できます。

| プロパティ | 型 | 内容 |
| --- | --- | --- |
| `status` | `string` | `inside`（区域内）、`estimated`（推定）、`unmatched`（該当なし） |
| `prefecture` | `Place` / `undefined` | 選ばれた都道府県。該当なしなら `undefined` |
| `confidence` | `string` | 確度は `high`、`medium`、`low`、`none` の4段階 |
| `method` | `string` | 判定方法は `polygon`、`nearby-office`、`none` のいずれか |
| `candidates` | `Place[]` | 候補の都道府県一覧 |
| `edgeDistanceKm` | `number` / `undefined` | 簡略化した境界までの距離（km） |
| `referenceDistanceKm` | `number` / `undefined` | 庁舎で補正したときの参照地点までの距離（km） |

`Place` は `code`（コード）、`kind`（`prefecture` または `municipality`）、`name`（名称）、`lat`・`lng`（代表点の緯度・経度）、`source`（`area-center` または `office`）を持ちます。`prefecture`（所属都道府県コード）、`kana`、`en`、`localCode` は任意です。代表点は入力した店舗の位置とは異なります。

上の例の `region` をJSONにした結果です。`undefined` の項目は省略されます。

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

`regionAt()` は `status`、`prefecture`、`candidates`、`edgeDistanceKm` の4項目を返します。`getPlace()` は `Place` または `undefined`、`findPlaces()` は `Place[]`、`nearestPlace()` は `{ place, distanceKm }` または `undefined` を返します。`toGeoJSON()` は代表点を `[経度, 緯度]` 順の `Point` にした `FeatureCollection` を返します。

### 関連する操作

```ts
import { getPlace, findPlaces, nearestPlace, toGeoJSON } from 'jp-place-points'
import { regionAtWithConfidence } from 'jp-place-points/reverse'

getPlace('JP-13')                 // 東京都の概算重心
findPlaces('府中市')               // 東京都・広島県
findPlaces('ふちゅうし', { prefecture: 34 })
const result = regionAtWithConfidence(35.6812, 139.7671)
console.log(result.prefecture?.name, result.confidence, result.method)
nearestPlace(35.6812, 139.7671, { kind: 'municipality' })
toGeoJSON(findPlaces('札幌市'))
```

## 自治体コードから地図上の点を取得する

`getPlace` は該当なしなら `undefined`、該当すれば `code`、`name`、`lat`（緯度）、`lng`（経度）などを返します。`kana`、`en`、`localCode` はデータがある場合だけ使えます。`findPlaces` の結果は配列で、`limit` で件数を指定できます。

`nearestPlace` は条件に合う代表点があれば `place` と距離 `distanceKm` を返し、なければ `undefined` になります。次の例では庁舎自体の座標を使うので距離は0です。

代表点の種類は `source` で確認できます。`office` は庁舎、`area-center` は区域の概算重心を示します。

次の例をアプリのフォルダに `example.mts` として保存し、Node.js 22.18以降で `node example.mts` を実行すると、末尾のコメントと同じ結果になります。

```ts
import { getPlace, nearestPlace } from 'jp-place-points'

const office = getPlace('13101')
if (!office) throw new Error('13101')
const hit = nearestPlace(office.lat, office.lng, { kind: 'municipality' })
console.log(hit?.place.name, hit?.distanceKm) // => 千代田区 0
```

## 何を返すか

- `getPlace` は都道府県コード（13、JP-13）、5桁の地域コード、6桁の団体コードに対応。先頭のゼロを残すため文字列で渡します。
- `findPlaces` は完全一致、前方一致、部分一致の順。かなと全半角を吸収し、同名の自治体を残します。空文字で全件。絞り込みは `kind`、`prefecture`、`limit`。
- 47都道府県の `area-center` は簡略化された境界を円筒等積図法で投影して求めた面積重心です。島を含むため海上にもなります。市区町村1,741件の `office` は庁舎等の代表点です。東京23区を含み、政令市の行政区は除きます。
- `nearestPlace` は代表点までの球面距離（km）です。所属の判定には `regionAt` を使います。入力は緯度・経度の順、GeoJSONの出力は経度・緯度です。

## 逆引きの限界と検証

境界データは `/reverse` から読み込みます。`regionAt` は県境付近でも最有力の都道府県を返します。`regionAtWithConfidence` は同じ結果に判定方法と確度を追加します。確度は距離に基づく目安で、正答率を示すものではありません。

| confidence | 既定の条件 |
|---|---|
| high | 一つの区域に入り、簡略境界から3km超 |
| medium | 境界から1km超、3km以内 |
| low | 1km以内、境界共有、複数候補、または自治体代表点で補完 |
| none | 候補なし。遠洋や未収録地域など |

- `status` は簡略境界内なら `inside`、代表点による補完なら `estimated`、範囲外なら `unmatched`。最後の場合だけ `prefecture` は未定義です。`method` は順に `polygon`、`nearby-office`、`none` です。
- `candidates` は採用した候補が先頭です。共有境界で決め手がない場合は都道府県コード順です。`edgeDistanceKm` は選んだ県の簡略境界までの概算、`referenceDistanceKm` は補完した代表点までの距離です。
- 第3引数の `marginKm` は確度を下げる範囲（既定3km）です。低確度の距離はそのうち最大1kmです。`fallbackKm` は区域外で代表点を探す距離（既定3km）です。県境から3km以内などで別の県の代表点と競合した場合の補正は最大250mです。`{ fallbackKm: 0 }` で補完を無効にできます。
- 海岸近くの海上が陸地と推定される場合があり、離島には未収録地域があります。契約や行政手続の住所確定には使えません。

`npm run audit:regions` で代表点1,741件の整合性を検査できます。簡略境界だけでは一致1,669件、別の県20件、範囲外52件。既定設定では72件を代表点で補い、1,741件が一致します。判定に同じ代表点を使うため独立した精度検証にはなりません。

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

[店舗登録フォームのCDN実例](https://takumi-dev.github.io/jp-place-points/cdn-form.html) はjsDelivrの固定バージョンを直接読み込み、緯度・経度から都道府県欄と最寄り自治体代表点の候補を入力します。フォームを手動編集して登録内容のJSONを確認できます（送信なし）。市区町村の候補は所在地の確定ではありません。npm未公開/オフライン時は同じ配布物の [ローカル版](docs/browser.html) を使用してください。
