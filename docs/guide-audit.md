# 機能ガイドと講座の照合方法

[親 Issue #5](https://github.com/kubohiroya/turbowarp-plus-guides-editor/issues/5) と [監査の子 Issue #6](https://github.com/kubohiroya/turbowarp-plus-guides-editor/issues/6) のための手順です。[対応表](features/feature-map/matrix-audit.md)から日英の説明、関連パッケージとテストを開けます。[JSON](features/feature-map/matrix.json) には単元からの逆引きと画像の撮影版もあります。

## 通常の変更を調べる

Node.js 26 で、このリポジトリのルートから実行します。最初の依存導入後は、次の検査にネットワーク接続は不要です。

```sh
npm ci --ignore-scripts
npm run audit:all
npm run check:talk
npm run check:dsl
```

- `audit:all` は異常系を含む監査テスト、接続先を模擬する検査、HTML のローカルリンクと画像、固定入力から再計算した対応表の順に調べます。章内の目次と本文の節の順序、日英の索引が示すリポジトリと版、配布用台本と原稿のハッシュ、紙芝居の実行プログラムの生成記録も照合します。ファイルは書き換えません。
- `matrix:generate` で対応表だけを更新します。台本や説明の参照先を変えたときは先に `npm run prepare:app` と `npm run build` を実行してください。SB3 を再生成せずに古い生成記録だけを書き換えないでください。
- `npm run matrix:generate -- --preview ../turbowarp-plus-guides-pair-programming` は専門講座の作業中の原稿と生成記録を使い、`.tmp/preview/` に比較用の表を出します。通常の表は専門講座の固定コミットを使います。
- `npm run audit:browser` は Playwright の Chromium が必要です。日英の各章を幅375ピクセルで開き、画像の大きさと代替テキスト、表の見出しと本文の列数（行を結合した表を除く）、横方向のはみ出しを確認します。章内目次では矢印だけで移動でき、Enter でリンクを開いた後も矢印で移動を続けられることを調べます。日本語の各教材は、台本の注釈が最初に参照する節に SB3 と会話のリンクが並んでいるかを照合します。
- `npm run audit:upstream` は Plus Editor、ダッシュボード、各専門講座のリモート先頭、公開中のビルド情報とカタログを比較します。差分は確認対象として出力します。取得できなかった場合は検査を失敗させます。

通常の PR では Course CI が固定入力で照合します。ガイドと監査だけの変更では教材の全再生成を省き、チェックイン済みの教材を検査します。機能ガイド、会話版の目次、単元一覧、単元の参照データ、ブラウザー検査自体を変更した PR では、章リンク検査で導入済みの Chromium を使い、ガイドのブラウザー検査も行います。Guide source audit は週次、手動、または `repository_dispatch` の `guide-sources-updated` を受けたときに上流と比較します。手動実行時にはブラウザー検査も加わります。監査が自動でコミットや Issue を更新することはありません。

## 実アカウントや実機を使わない検査

`npm run audit:hosts` で[模擬テスト](https://github.com/kubohiroya/turbowarp-plus-guides-editor/blob/main/test/guide-hosts.test.mjs)だけを実行できます。通常の PR と main の Course CI、週次・手動・更新通知の Guide source audit は `audit:all` 経由で同じ検査を行います。各テストの名前と成否、最後に成功・失敗の件数が表示されます。失敗すると終了コードは0以外になります。

- 認証とペア作業には配布パッケージを使い、Desktop の接続窓口、Web の認証サーバーの応答、作業フォルダと履歴保存先をメモリ上で再現します。確認するのは送信前の権限・送信者の選択や、接続先からの応答に対する処理です。Git 操作や GitHub への送信は行いません。
- AI エージェントは React でメニューを生成し、ボタンの操作でどの URL やアプリ ID が渡されるかを記録します。新規タブを開く処理と Desktop アプリの起動処理はテスト用に置き換えます。
- Node.js 26 の権限制限で、この検査にはリポジトリの読み取りだけを許可します。ネットワーク、子プロセス、ファイル書き込みを許可しません。依存パッケージの導入は検査の前に別途行います。
- `data/guide-sources.json` は監査時の Plus Editor の依存版を記録しています。授業機能の模擬テストでは auth（監査時 0.5.6、検証時 0.5.8）と workbench（監査時 0.106.1、検証時 0.112.10）を更新しました。pair-programming は監査時と同じ版です。検証時の版を package.json、ロックファイル、インストール先の3か所で照合します。
- 固定入力を更新したら、上記の版と `test/guide-hosts.test.mjs` の `upgrades` を見直し、監査時と検証時の版が揃った項目を削除します。依存を変更する場合は `npm install --save-dev --save-exact --ignore-scripts` に対象パッケージ名と版を指定します。
- [検証記録](https://github.com/kubohiroya/turbowarp-plus-guides-editor/blob/main/verification/guide-coverage.md)に模擬できる範囲と実環境で確認する範囲を分けて記載します。特に送信中の中断後は、GitHub が既に変更を受け取っている可能性があります。

## 固定入力を更新する

1. `data/guide-sources.json` の各リポジトリは `kubohiroya` 配下です。同じ親ディレクトリに各リポジトリ名でチェックアウトを用意します。Plus Editor、turbowarp-plus-packages、専門講座の HEAD を対象版に合わせます。Scratch GUI は Plus Editor の `site/source.json` にあるコミットを、各機能パッケージは `package-lock.json` の版の `v<version>` タグを参照できるようにします。未コミットのファイルは収集に使いません。
2. 公開版の [build-info.json](https://kubohiroya.github.io/turbowarp-plus-editor/build-info.json) と [extensions-v1.json](https://kubohiroya.github.io/turbowarp-plus-packages/extensions-v1.json) をバイト列のまま保存します。公開版と手元の固定版が異なるときは、別々に扱います。
3. 次の例では、`../checkouts` にリポジトリ、`../inputs` にダウンロードしたファイルを置いています。収集はローカルの Git オブジェクトと保存したファイルだけを読みます。

```sh
mkdir -p .tmp
npm run audit:collect -- ../checkouts ../inputs/build-info.json ../inputs/extensions-v1.json .tmp/next.json
node scripts/audit/matrix.ts --against .tmp/next.json
```

4. 表示された節、教材、画像、テストとパッケージ側の差分を照合します。未対応の公開口が利用者向けの操作か、内部の呼び出しや型などに限られるかを調べます。日英の両方で説明とアンカー、アドオンの初期値、カタログの版とリンクを更新します。必要な撮影は動作確認後に行い、`docs/features/images/capture.json` に出所と版を記録します。
5. 確認した入力を `data/guide-sources.json` に採用し、`npm run matrix:generate`、`npm run audit:all` を実行します。最後に、生成した差分と公開先を見比べます。

## 機能ガイドの図を撮り直す

エディターの画面が変わったら、`scripts/guide-captures/` のスクリプトで公開中の Plus Editor を開き、同じ構図で撮り直します。ヘッドレスの Chromium だけを使います。

```sh
npm run figures:guide -- --list
npm run figures:guide -- minimap commit
```

- 場面を省くと、日英の全場面を撮ります。`LANGS=ja` で言語を選べます。画像は `.tmp/guide-captures/out/`（英語は `en/`）に出ます。`docs/` は書き換えません。
- 公開版の配布ファイルは版ごとに `.tmp/guide-captures/cache/` に控え、変更せずに使います。撮影中に公開版が変わったときは失敗で終わります。公開 PR の読み取り結果も `.tmp/guide-captures/github-api/` に控えます。GitHub への書き込みは送りません。
- `external` と `merge` は模擬の接続を使います。`PLUS_EDITOR_ROOT` に `npm ci` 済みの Plus Editor、`EDITOR_GIT_ROOT` に turbowarp-plus-editor-git のチェックアウトを指定します。省くと、このリポジトリと同じ親ディレクトリを探します。
- `form` は `PLUS_EDITOR_ROOT` のサンプル拡張 `examples/extensions/block-editor.ts` を使います。`demo-git` と `demo-pair` は動画で、書き出しに ffmpeg が要ります。
- 出た画像を目で見比べてから `docs/features/images/` に写し、`capture.json` の版、日付、ハッシュを更新します。その後の手順は「固定入力を更新する」の5と同じです。
- 別ウィンドウや録画の図など、場面の一覧に無い図は個別に撮ります。

## 根拠の読み方

- 正本はこのリポジトリの `docs/features/` です。Plus Editor 側の旧ページは過去のリンクを維持し、同じ言語・章・節の正本を案内します。講座の題名は DSL 4 の `variables.title`、参照は各単元の `.presentation.json` から取得します。章全体への参照、旧版への参照、個別節への直接参照は分けます。
- `data/section-tests.txt` の各行は章、節ID、パッケージ略称、関連するテストのファイル名です。複数の節やファイルはカンマで区切ります。`data/implementation-map.json` は接続ファイル、公開口、シンボルを人が対応付けたものです。PR #4 の候補を現行版に照合し、二つのペア接続を第15章に対応付けています。
- `data/guide-sources.json` の `packages` は npm の直下に固定された同一所有者のパッケージです。`direct` は Plus Editor の直接依存、`listedInBuild` は公開ビルドの配布一覧への同版の掲載を表します。`exports` は公開サブパス、`imports` は site 内の静的な参照候補、`tests` は固定タグのテストファイルです。実行結果は[検証記録](https://github.com/kubohiroya/turbowarp-plus-guides-editor/blob/main/verification/guide-coverage.md)で区別します。
- `matrix.json` の `sections` から関連する単元、画像、テスト候補、接続シンボルを引けます。`units` は単元ごとの参照、`inventories` はパッケージごとの対応です。`noDirectImport` は直接参照が見つからない公開口です。内部用のAPIも含むため、利用可能な操作や説明漏れの件数には加えません。
- `indirect` は別の機能パッケージの src 内で参照が見つかった公開口、`excluded` は単独の操作と数えないCSS・SVG・JSONです。残りの `review` は `data/api-review.txt` で説明の候補節、ホスト連携、ビルド、ライブラリのいずれかに振り分けます。新しい公開口は要分類として報告します。相対パスでの内部参照や動的に組み立てたパスはこの方法では判定できません。
- `editor.buildReferences` は Plus Editor の `scripts/site` にパッケージ名や公開サブパスが文字列で現れる箇所を記録します。対応表では `review` の該当項目から固定版の行を開けます。ビルド時に挿入する参照や任意の依存の確認も含むため、実際に読み込まれるか、利用者が操作できるかは別途確認します。
- 変更したパッケージからの逆引きには、テストのある節と、公開口の説明先にだけ挙がる節を含めます。後者の節は `reviewOnly` にも出します。画像と単元は両方から拾い、別パッケージのテストは含めません。
- 日英の機能索引は、冒頭の照合元とカタログの取得日時も確認します。過去の検証記録にある同じ URL で、現在のリンク切れが隠れないようにしています。
- `images` の `matched` は公開版と撮影版および画像ハッシュの一致、`compared` は撮影版と監査の固定版の間で変更箇所または実際の表示を照合したもの、`external` はGitHubの公開PR差分の撮影記録（URL、PR先端SHA、日付）と画像ハッシュを確認したものです。外部サイトの現在の表示は自動照合しません。`review` は別版の例など要確認、`unknown` は版不明です。撮影し直していない画像は `currentImages` に含めません。
- 旧撮影版の一群について差分確認を記録するときは、画像が示す全画面への影響を調べ、`images/capture.json` の `revisionComparisons` に撮影版、比較先、日付、根拠を残します。`imagesSha256` は同じ撮影版の全対象の `[file, sha256]` をファイル名順に並べた配列を `JSON.stringify` した文字列の SHA-256 です。画像の集合や内容、比較先の版が変わると確認済み扱いを外します。
- 日英で節の順序とID、本文のガイド内リンク、画像の対応を調べます。節ごとに見出し・段落・リスト・表の行とセル・折りたたみ説明・図の説明・整形済みテキストの要素数を比べ、違いがあればタグ名と日英の件数を表示します。段落のまとめ方でも差が出るため、該当箇所の内容を読み比べます。日本語教材への導線と外部サイトは日英の同一性の比較から除きます。章ごとの教材リンクは HTML のローカルリンク検査でも調べます。件数が同じでも、操作の主体や条件、設定値、注意事項が同じ意味かは別途確認します。
- ID重複、代替テキストの引用符の閉じ忘れなどのHTML属性エラー、内部リンク切れ、参照先・テスト候補の消失、生成物と原稿のハッシュ不一致はエラーです。節に対応する教材がないこと、上流の更新、日英の参照や画像構成の違いは再確認の候補です。未確認のホストでの操作は表から推定しません。

## 公開の順序と切り戻し

第15章の公開を先に行い、次にペア講座と旧版からの案内を反映します。公開した専門講座と Plus Editor のコミットを再収集してから対応表を確定します。切り戻すときは先に新しい節を参照する教材と旧版からの案内、次に入門の台本・参照・生成物・ガイドと固定入力を組み合わせて直前の版に戻します。監査だけを戻す場合はスクリプト、テスト、ワークフロー、開発依存、固定入力と生成した対応表をまとめて戻します。
