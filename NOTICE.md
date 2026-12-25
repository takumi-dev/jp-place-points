# データの利用条件 / Data notices

本ライブラリのコードは MIT です。配布データの出典と適用条件は次の通りです。ソースの Git blob ID は [tool/sources.json](tool/sources.json) に固定しました。

- 自治体名・よみ・コード・市区町村の代表点は [Code for FUKUI, localgovjp](https://github.com/code4fukui/localgovjp) の localgovjp.json と prefjp.json から必要項目のみ抽出しました。配布元の表示は [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/deed.ja) です。配布元の原典欄には[国土地理院の地理院地図](https://github.com/gsi-cyberjapan/gsimaps)と[地方公共団体情報システム機構の全国自治体マップ検索](https://www.j-lis.go.jp/spd/map-search/cms_1069.html)が挙げられています。特別区は含め、政令市の行政区は除外しています。
- 都道府県の概算重心と逆引き用の境界は [Chizu の出典表示](https://github.com/johnmorrisdotca/chizu/blob/main/NOTICE.md) に従い、Natural Earth 5.1.2 admin-1 の日本の簡略境界のみを取り出して、投影・集計、座標差分への変換を行いました。[Natural Earth 利用条件](https://www.naturalearthdata.com/about/terms-of-use/) によればパブリックドメインです。Made with Natural Earth.
- 国土数値情報の行政区域データ、商用地図、住所検索 API の応答は収録していません。

Software is MIT licensed. Municipal records are a subset of localgovjp (CC0 1.0). Prefecture centroids and encoded rings derive from public-domain Natural Earth boundaries via Chizu. Boundaries are approximate.
