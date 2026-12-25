# jp-place-points

## 変更を提案するには

海岸や県境付近で代表点による推定が外れる例を、架空の代表点と境界で再現してください。境界データを追加する場合は出典・版・加工内容・再配布条件を明記してください。

修正前に現象を再現するテストを追加し、変更後に次のコマンドを実行します。プルリクエストには再現手順と期待結果、実行結果を書き、生成されたデモの差分も確認してください。

## Contributing

Test a coastal or border case using synthetic points. Record the source, version, edits and redistribution terms of any new data. Add a regression test, run the checks below and include the expected and actual results in the pull request. Review any changes to the generated demo before committing.

### Node.js 22.18+

```sh
npm ci
npm test
npm run check:examples
node example/main.ts
```
