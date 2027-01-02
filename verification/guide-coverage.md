# 機能ガイドと講座の検証記録

## 前のパレットが写っていた図と動画の撮り直し（2027-01-02、公開版 762371c）

- 操作動画15本を日英で撮り直した：`demo-palette`、`demo-hat`、`demo-tabs`、`demo-calls`、`demo-stage`、`demo-git`、`demo-diff`、`demo-form`、`demo-pair`、`free-layout-arrange`、`free-layout-copy`、`free-layout-hat`、`free-layout-reverse`、`free-layout-sources`、`free-layout-unlock`。台本のなかった11本は、`scripts/guide-captures/demos.mjs` と `free-layout.mjs` に残した。
- 講座の図をすべて公開版で作り直し、見た目が変わった図だけを替えた。キーの表示は、どの機械で作っても Ctrl にそろえた。
- 第22単元に、「変数」を出す手順（▼の「ブロックパレットを切り替える」→「標準」）を日英で加えた。最初のパレットに「変数」がなく、そのままでは進めなかった。
- 第9単元で足したパレットの名前は「パレット 6」なので、図の説明を合わせた。

残る確認：

- `demo-ext` はデスクトップ版だけの操作なので、前のパレットのまま。`demo-lesson` には、前の上端のボタンが写っている。

## パレットの切り替え・追加画面の変更と、固定版の更新（2027-01-02、公開版）

- 固定版を Plus Editor fda0e5b にした。公開版 f4b68d3 の Workbench 0.112.3 は公開から48時間たっていないため、導入できる最も新しい版を選んだ。本文と図は公開版に合わせた。
- 6.1：初めのパレットが「Plus標準」になり、「変数」と「リスト」、追加した機能拡張が初めは出ないことを確認し、切り替え方を書いた。
- 1.3：追加が「選ぶ → 追加内容を確認 → 追加」の2段階になったことを、TurboWarp-Test と「Plus Editor 案内」を実際に追加して確認し、手順と図を直した。
- 「Plus Editor 案内」「アクターの状態」「ステージサイズ」の出し方を加えた。
- 2.13 に「GitHubから公開する」、3章にブランチ名の変更と GitHub のブランチの削除を加え、「パネル」メニューの項目の数を14に直した。
- 講座の第9・23・29・54単元の台詞を、今のパレットに合わせて日英で直した。本文の控え（editorial-baseline-glossary.json）は、この4単元だけを更新した。
- 11種類の図を日英で撮り直した。そのほかの図は、上に並ぶブロックの種類だけが違うので替えていない。
- 1.3 の「追加内容を確認」が初めは画面の下に隠れていた不具合は、security-dialog 0.20.4（公開版 91b36d3）で直った。公開版の 1440×1000 と 1280×720 でボタンが見えることを確認し、スクロールの説明を外して、図を日英で撮り直した。
- 2.14 に「離れた仲間とチャットで話す」を日英で加えた。公開版（91b36d3、チャット 0.2.0）で、部屋の作成、招待リンクの貼り付け、承認、ブロックの場所を付けた送信、相手の画面で同じブロックが選ばれること、退出を日英で確認した。500件・7日・20人・10部屋の数は、パッケージの資料による。

残る確認：

- GitHub からの公開は、画面と実装で確かめただけで、Cloudflare への公開はしていない。
- チャットと「友だちといっしょに作る」は、「パネル」の一覧に載せただけで、節はまだない。

## 「エラー・警告」と「サーバー用プログラム」（2026-12-30、ローカル）

- 2.12 と 2.13 を日英で加え、図を3枚ずつ撮った。「パネル」メニューの項目の数を12に直した。
- 「エラー・警告」：計算用に変換できないブロック（エラー）と、引数と同じ名前の変数を変えるブロック（警告）が並ぶこと、行を押すとそのブロックへ移ること、直すと一覧から消えることを確認。
- 「サーバー用プログラム」：「と言う」があると変換できないこと、「ブロックを表示」での移動、作品を変えたあとの知らせ、変換、ZIP の中身を確認。
- できた ZIP を展開し、`wrangler dev` で手元で動かすと、`GET /hello` に「こんにちは！」と返った。`deploy` は、サインインしていないと `npx wrangler login` を案内して止まることを確認。
- 図は、公開版と同じ siteRevision（3ec127d）を手元でビルドして撮った。

残る確認：

- Cloudflare への実際の公開と、`--update` での置き換えは試していない。手順は turbowarp-http-server 0.14.4 の説明と実装による。
- 速く動かすための変換に失敗したスクリプトが「エラー・警告」に並ぶことは、実装で確かめただけで、画面では再現していない。

## ブロックが出ない機能拡張と、図の撮り直し（2026-12-30、ローカル）

- 1.3 に「追加してもブロックが出ない機能拡張を使う」を日英で加え、図 `catalog-startup.png` を撮った。「ブロックを有効にした版」を選ぶとブロックが出ること、ほかの機能拡張を追加しても残ることは、4つの機能拡張について公開版で確認済み。
- 画面が変わっていた4枚（`catalog-current`、`review-dialog`、`openability-dialog`、`panel-menu`）を日英で撮り直し、代替テキストを合わせた。
- 「パネル」メニューに増えた「エラー・警告」と「サーバー用プログラム」に、1行ずつ説明を加えた。
- 図は、公開版と同じ siteRevision（3ec127d）を手元でビルドし、公開中のカタログと同じ内容を読み込ませて撮った。公開サイトそのものからは撮っていない。
- そのほかの図は、文字の描かれ方と ⌘／Ctrl の違いだけだったので替えていない。

残る確認：

- 撮り直した10枚（日英）は固定版 9275250 より新しい画面なので、対応表では「要確認」のまま残る。固定版を次に更新するときに照合する。
- `new-project-dialog` と `save-as-dialog` は、手元の画面に「Git のリモートリポジトリ」の選択肢が出ず、公開版と照合できていない。

## 講座のチャットの単元（2027-01-02、ローカル）

第52単元の次に、52-2「離れた仲間にブロックを見てもらう」を日英で加え、講座を76単元にしました。公開版（91b36d3）のエディターで日英の単元を最後まで再生し、会話に沿って、チャットを引出しで開く、部屋を作る、招待リンクをコピーする、「星を並べる」の場所を付けて送る、退出するところまで操作しました。会話、チャット、コードは、1440×900の画面で同時に見えます。参加の申し込みの図は、公開中の中継サーバーに作った試しの部屋で、2人分の画面を操作して作りました。

## 講座の新しい3単元（2026-12-30、ローカル）

講座を72単元から75単元にしました。日英の会話、図解、画面の図、英語版の作品をそろえています。

| 単元 | 内容 | 画面での確認 |
| --- | --- | --- |
| 21-2 リストに型を決めて入れ間違いを見つける | 推定した型から宣言を作り、合わない値の赤い印を見る | 公開版の日英の画面で、リストの作成から赤い印が付くまで操作しました。 |
| 41-2 操作を録画して見せる | 画面の一部をGIFアニメに録画する | 日英の設定画面を開くところまで操作しました。録画の開始から保存までは、画面共有の許可が要るため操作していません。 |
| 50-2 マージの前に2つの版を並べて試す | 競合の選び方を変えて2つの世代を作り、並べて試遊する | 日英の画面で候補を作り、採用元を選ぶところまで操作しました。日本語の画面では、2つの世代の保存と並べた試遊も操作しました。 |

赤い印は、画面では内側の影で描かれていて図に写らないので、図を作るときだけ同じ色と太さの下線に置き換えています。

## 機能索引のカタログの更新（2026-12-30、ローカル）

[機能索引](../docs/features/feature-map/index.html#catalog)の日英を、2026-12-29T23:24:20.184Z 時点の公開カタログ（50件）に合わせました。Plus Editor の固定版は 9275250 のままです。

- OpenAI Realtime API 0.7.6 と Voice Chat 0.6.5 が掲載されたので、表に戻し、掲載されていないという説明を消しました。
- Named Functions 0.27.0、Named Values 0.4.1、Document Data 0.10.3、HTTP Server 0.14.3、紙芝居の2項目 4.0.140 に版を直しました。
- Named Functions 0.27.0 で[無名関数](../docs/features/sprites/index.html#anonymous-functions)が外側の引数を読めるようになったので、日英の説明を直しました。根拠は配布元の README とソースで、画面では操作していません。

## 使えないブロックの印と検索（2026-12-30、ローカル）

[使えないブロックに印を付けて探す](../docs/features/save/index.html#environment-marks)を日英で加え、[この作品を開ける環境を確かめる](../docs/features/save/index.html#openability)に「開けないことがある」と表示される場合を加えました。固定版（9275250）より新しい Plus Editor [92f455c](https://github.com/kubohiroya/turbowarp-plus-editor/commit/92f455cf36c3203da84b0ec1cc0c20022f204720)（Workbench 0.101.0、Code Views 0.52.0、Project Model 0.4.3）の機能です。

npm の公開版を組み込んで手元でビルドした日本語の画面で、Named Values を使う作品について、2つの環境の印と理由、一覧からの移動、印の消去、別の作品を読み込んだときに消えることを確かめました。URLで参照した機能拡張がサンドボックスに入り、作品を開けないことは、手元でビルドした標準の TurboWarp（1d25ab0）で確かめました。保存後に印が付け直されること、計算用の印とまとまることは、各パッケージの自動テストで確かめています。

**残っているもの**

- 図は加えていません。`openability-dialog` の図には「使えないブロックを探す」のボタンがないので、固定版を更新するときに撮り直します。
- 英語の画面と実物のスマートフォンでは操作していません。

## 公開中の案内と動画への入口・固定版の更新（2026-12-30、ローカル）

プラとモコの案内10本と、トップページの動画6本への入口を、日英のガイドに加えました。あわせて、固定版を edf8704 から公開版 [9275250](https://github.com/kubohiroya/turbowarp-plus-editor/commit/927525026f0904457ae9e3f3e45872e9aaef82fc) に更新しました（[差分](https://github.com/kubohiroya/turbowarp-plus-editor/compare/edf8704660319061e0a55d07958463c34e9f111b...927525026f0904457ae9e3f3e45872e9aaef82fc)）。

| 変更 | ガイドへの反映 |
| --- | --- |
| 公開中の案内 | [公開中の案内を見る](../docs/features/editor-guide/index.html#published-tours)に10本の一覧を加え、対応する機能の節に「動画を見る」「案内を開く」を置きました。 |
| Variable Table 0.7.1 表の下に「項目の持ち方」が加わり、「型の宣言」が開閉式になった | 説明は反映済みでした。表が写る図5種（日英10枚）を撮り直しました。 |
| Workbench 0.100.0、Document Editor 0.4.16、Document Data 0.10.3、Workspace Hub 0.2.8、scratch-gui 5b864781 | 説明の変更はありません。 |

**確認した範囲**

- 撮影の場面がある図は、公開版で日英とも撮り、今の図と画素で比べました。撮り直した10枚のほかは一致しました（時刻などの違いを除く）。照合は 146307d で行い、その後に公開された 9275250 では、撮り直した10枚と `data-inspector`、`screen-recording` を撮りました。
- 撮影の場面がない図は、今の図を目で見て判断しました。画像ごとの根拠は[撮影記録](../docs/features/images/capture.json)の `revisionComparisons` にあります。

**残っているもの**

- 操作の動画（`demo-*`、`free-layout-*`）は撮り直していません。
- チャット（Chat 0.2.0）は固定版に入っていますが、中継先が設定されておらず画面に出ないため、説明を加えていません。
- 機能索引のカタログは 2026-12-29T19:20:50.985Z 時点のままです。その後の公開カタログからは、Named Functions の版の範囲が合わない HTTP Server 0.14.1 が外れています。HTTP Server の対応版が出てから更新します。

## リストの持ち方の切り替え（2026-12-30、ローカル）

[オブジェクトや配列の持ち方を選ぶ](../docs/features/sprites/index.html#list-storage)を日英で加えました。固定版より新しい Plus Editor の公開版 [eff18b3](https://github.com/kubohiroya/turbowarp-plus-editor/commit/eff18b328114798dd88c9665dbb945638dd4facc)（Variable Table 0.7.0）と、公開中のカタログの Named Values 0.4.0 の機能です。

公開版の2つのパッケージを組み込んで手元でビルドした画面で、次のことを確かめました。

- 切り替え、元に戻す、やり直す、逆向きの切り替え、保存、開き直し
- 標準の TurboWarp（手元でビルドした 1d25ab0）と、パッケージした作品での実行。URLで参照した機能拡張はサンドボックスに入るため、標準の TurboWarp では開けませんでした。
- 作品フォルダの往復、Git の差分と統合の処理では、値の形が変わらないこと
- アクターの状態の処理では、値がJSONの文字列に変わること（パッケージの関数で確認）

**残っているもの**

- 同じ作品を2つのタブで開くと、Named Values 0.4.0 と Variable Table 0.7.0 では、もう一方のタブで値が `[object Object]` として扱われ、持ち方のブロックの選択の変更も届きません。直した版が公開されるまで残ります。
- 図は加えていません。表の下に「項目の持ち方」の行が増えたので、`list-table` などの図は、固定版を更新するときに撮り直します。
- 公開サイトと実物のスマートフォンでは操作していません。

## 固定版の更新と引数の自動表示（2026-12-30、ローカル）

固定版を 549876d から公開版 [edf8704](https://github.com/kubohiroya/turbowarp-plus-editor/commit/edf8704660319061e0a55d07958463c34e9f111b) に更新し、[差分](https://github.com/kubohiroya/turbowarp-plus-editor/compare/549876d2cf065d8290420521b6b407c2d0ea48a3...edf8704660319061e0a55d07958463c34e9f111b)に合わせて日英のガイドを直しました。

| 変更 | ガイドへの反映 |
| --- | --- |
| Code Views 0.51.1 重なった引数を、既定で右に出す | [引数を右につなぐ](../docs/features/blocks/index.html#argument-layout)の説明を、既定の「自動」に合わせて直し、以前の作品でスクリプトが重なるときの整え方を加えました。形が変わる図14種（日英24枚）を撮り直しました。 |
| カタログ | 索引の Test 0.1.3、Named Functions 0.24.2、YAML JSON 0.14.0、HTML 0.8.0、WebRTC 0.9.3、HTTP Server 0.14.1 を直しました。 |

- 案内の作例 [editor-guide.sb3](../docs/features/samples/editor-guide.sb3) は、新しい表示でスクリプトが重なるため、間隔を広げました。
- 日本語版の「このブロックにブレークポイントを設定」「このブロックのブレークポイントを外す」を、画面の表記にそろえました。

**確認した範囲**

- 撮影スクリプトの全場面（ペア作業の動画 `demo-pair` を除く）を公開版で日英とも撮り、今の図と画素で比べました。入門の図34枚は一致しました。
- 撮影の場面がない図と動画は、写っているブロックを目で見て判断しました。形が変わるデバッガーの図は、場面 `debugger` を加えて撮り直しました。動画は数か所のコマだけを見ました。画像ごとの根拠は[撮影記録](../docs/features/images/capture.json)の `revisionComparisons` にあります。

**残っているもの**

- チャット（Chat 0.1.2）は固定版に入っていますが、中継先が設定されておらず画面に出ないため、ガイドに説明を加えていません。
- 講座の SB3 で、新しい表示によりスクリプトが重なるものがないかは調べていません。
- 縦向きのスマートフォンでの引出しの変更（Workbench 0.99）は、実物の端末で確かめていません。

## 計算用に変換できないブロックの印・狭い画面でのリストの表（2026-12-29、ローカル）

前回「残っているもの」に挙げた2つの機能の説明を、日英のガイドに加えました。

- [計算用に変換できないブロックの印を見る](../docs/features/sprites/index.html#compute-marks)：公開版 549876d とカタログの Named Functions 0.23.0・Compute 0.5.0 で、乱数のブロックに印が付き、「計算を開始」のブロックを置く前は付かず、乱数を外すと消えることを確かめました。
- [狭い画面で編集する](../docs/features/sprites/index.html#list-table-phone)：幅390ピクセルのスマートフォンを模した画面（タッチ操作）で、メニューから「変数一覧」を開き、表が画面いっぱいに開いて「閉じる」で戻ることを確かめました。
- 図2種（日英4枚）は、撮影スクリプトの場面 `compute-mark` と `list-phone` で撮れます。

**残っているもの**

- 実物のスマートフォンでは確かめていません。
- 変換できるブロックの一覧は Compute の README に基づきます。印を確かめたのは乱数だけです。

## 固定版の更新と図の照合（2026-12-29、ローカル）

固定版を 0914741 から公開版 [549876d](https://github.com/kubohiroya/turbowarp-plus-editor/commit/549876d2cf065d8290420521b6b407c2d0ea48a3) に更新し、[差分](https://github.com/kubohiroya/turbowarp-plus-editor/compare/091474190992d8cc065d47d196e212fab07e29c0...549876d2cf065d8290420521b6b407c2d0ea48a3)に合わせて日英のガイドを直しました。対応表の197枚は「要確認」が0枚になりました。

| 変更 | ガイドへの反映 |
| --- | --- |
| Git 0.49.0〜0.51.2 ブランチの表示と、必要なときのログイン | Git のパネルが写る図20種（日英40枚）と動画2本（日英4本）を撮り直し。[push](../docs/features/github/index.html#push)、[PRの作成](../docs/features/github/index.html#pull-request)、[リリース](../docs/features/github/index.html#release)、[ローカルGit](../docs/features/git/index.html#local-git)に、接続前でも操作を始められ、ログイン後に続くことを書きました。 |
| Code Views 0.50.1 引数の表示 | [引数を右につなぐ](../docs/features/blocks/index.html#argument-layout)のメニューの図、項目の順番、適用する範囲（このブロックだけ・中のすべて）を直しました。 |
| Data Editor 0.13.7 エラー文 | フォームの図2種（日英4枚）を撮り直しました。 |
| Workbench 0.96.0 この作品を開ける環境 | 手元のビルドで撮っていた図（日英2枚）を、公開版で撮り直しました。 |
| カタログ | 索引を48項目に更新し、Named Values 0.3.0 と Compute 0.5.0 を加えました。 |

**確認した範囲**

- 撮影スクリプトの全場面（ペア作業の動画 `demo-pair` を除く）を公開版で日英とも撮り、今の図と画素で比べました。変わった48枚を差し替え、一致した図は残しました。入門の図34枚も一致しました。
- 監査の模擬環境の Workbench 0.97.2・Auth 0.5.5・Pair Programming 0.2.1 を固定版にそろえました。
- 撮影の場面がない図は、パッケージの差分で判断し、撮り比べていません。画像ごとの根拠は[撮影記録](../docs/features/images/capture.json)の `revisionComparisons` にあります。
- GitHub に接続せずに「GitHubへ送る（push）」と「GitHub にログインして続ける」を押すと、ログイン画面が開くことを、公開版で日英とも確かめました。通信は止め、実際のログインと、その後の送信は試していません。続きはパッケージの説明に基づきます。

**残っているもの**

- 計算用に変換できないブロックに出る印（Code Views 0.50.0）と、狭い画面でリストの表が画面いっぱいに開くこと（Workbench 0.97.0）は、ガイドに説明がありません。

## 関数の再帰（2026-12-29、ローカル）

日英の第3章に「[関数の中で自分自身を呼び出す（再帰）](../docs/features/sprites/index.html#recursion)」を加え、図2枚を公開版 [549876d](https://github.com/kubohiroya/turbowarp-plus-editor/commit/549876d2cf065d8290420521b6b407c2d0ea48a3) と Named Functions 0.23.0 で撮影しました。撮影の場面 `recursion` は `figures:guide` に加えました。

固定版は 0914741 のままで、別の公開版で撮ったため、2枚とも対応表で「要確認」になります。

**確認した範囲**（日英とも、場面 `recursion` の中で検査）

- 5を渡すと 15 になること。127を渡すと（呼び出しの重なりは128段）画面の更新1回で終わり、200では約200回かかること。
- 200を渡したときの約7秒は、ヘッドレスのブラウザーでの測定です（128を渡すと約4秒）。
- -1 を渡すと呼び出しが続き、実行画面の停止ボタンで止まること。
- 標準の TurboWarp での動作と速さは、配布元の説明に基づきます。標準の TurboWarp では試していません。

### 深い再帰の説明の更新（2026-12-30、ローカル）

Named Functions 0.24.2 で、128段より深い呼び出しも続けて計算するようになったため、日英の説明を直しました。上の「200では約200回」「約7秒」は 0.23.0 での結果です。

- 公開版 [07c0012](https://github.com/kubohiroya/turbowarp-plus-editor/commit/07c00120d6a0557b2a26767f90b58289d54c20ff) と、カタログの 0.24.2 で、場面 `recursion` を日英とも実行しました。1000を渡すと画面の更新9回、約0.3秒で正しい答えになります。-1 は停止ボタンで止まります。
- 図2枚は 549876d で撮ったままです。07c0012 では、入れ子の引数が右側に並ぶため、ブロックの形が図と違います。固定版を更新するときに撮り直します。

## 表からの型の宣言（2026-12-29、ローカル）

[リストの項目の型を宣言する](../docs/features/sprites/index.html#list-schema)に、表から宣言を作る方法を日英で加えました。

Variable Table 0.4.0 を組み込んでビルドした Plus Editor で、拡張のない作品から宣言を作り、元に戻せることを、日英の画面で確かめました。カタログは公開中の Named Values 0.3.0 の項目を手元で再現しました。スマートフォンの幅では確かめていません。図は加えていません。

## この作品を開ける環境（2026-12-29、ローカル）

[この作品を開ける環境を確かめる](../docs/features/save/index.html#openability)を日英の 10.5 に加え、図 `openability-dialog`（日英）を加えました。[turbowarp-plus-editor#1360](https://github.com/kubohiroya/turbowarp-plus-editor/issues/1360) の保存時の案内の説明です。リストの型の宣言の注意書きからも、この節を参照します。

固定版は 0914741 のままです。この機能は固定版にない Workbench 0.96.0 で動くため、図2枚は対応表で「要確認」になります。固定版を更新すると解消します。

**確認した範囲**

- 公開版 [70760fd](https://github.com/kubohiroya/turbowarp-plus-editor/commit/70760fd237d4ec69af19d226d9e2fa7097e26dde) と同じ内容を手元でビルドし、保存後の知らせ、2回目の保存で出ないこと、格納方式を変えて保存すると標準の TurboWarp が「開ける」に変わることを確かめました。図もこのビルドで撮影しました。
- 公開サイトでは、第1単元の作品でメニューからこの画面を開き、文言が図と同じことを日本語で確かめました。保存後の知らせは公開サイトでは試していません。
- 本家の Scratch（公開サイト）で、機能拡張のブロックがある作品が読み込み中のまま進まないことを確かめました。
- 標準の TurboWarp の公開サイトでは試していません。許可が必要という説明は、TurboWarp のコードの確認によります。
- 追加済みの機能拡張の格納方式を変える手順は、ボタンの名前が今の画面と違っていたため直しました。

## フォームの操作動画の撮り直し（2026-12-29、ローカル）

日英の動画 `demo-form` を、公開版 [2f4b09f](https://github.com/kubohiroya/turbowarp-plus-editor/commit/2f4b09f448cc6a1f95372de97b1b91bbb1df4e1f) の画面で撮り直しました。

- 日本語版は、見出しが今の表記（「登場人物の設定」を編集）になりました。英語版は、日本語のままだった「設定」が「Settings」になりました。どちらにも、直す問題の件数の案内が写ります。
- 撮影の場面 `demo-form` を `figures:guide` に加えました。範囲外の 20 では保存できないこと、8 に直すと保存できること、保存後のブロックの JSON が入力と一致することを、場面の中で検査します。
- 気分の選択肢は、OS が描くメニューが撮影に写らないため、値の変化だけを写しています。
- 範囲外の値のエラー文が日本語になった（Data Editor 0.13.7）ため、日本語版だけを公開版 [3c4381c](https://github.com/kubohiroya/turbowarp-plus-editor/commit/3c4381c2df696a83baf47b58da8665125674e69e) でもう一度撮り直しました。英語版の画面は変わっていません。

## 型の宣言をJSONで書く方法とScratchの制約（2026-12-29、ローカル）

[リストの項目の型を宣言する](../docs/features/sprites/index.html#list-schema)に、SchemaをJSONで書く方法と、Scratchで開けない制約を日英で加えました。用語「JSON」の説明の場所にも、この節を加えました。

Variable Table 0.3.1 を組み込んでビルドした Plus Editor で、日本語の画面を確かめました。JSONで書いた宣言は、Named Functions のない作品でも印が付きました。英語の画面は確かめていません。Scratchで開けないことは、機能拡張の仕組みによる制約で、実際には試していません。図は撮り直していません。

## 名前のない関数と、選択肢（2026-12-29、ローカル）

日英の第3章に「[名前のない関数をその場に書く](../docs/features/sprites/index.html#anonymous-functions)」「[セルの値を選択肢から選ぶ](../docs/features/sprites/index.html#list-choices)」「[選択肢に名前を付け、ブロックで選ぶ](../docs/features/sprites/index.html#choices)」の3節を加え、図6枚を公開版 [617787a](https://github.com/kubohiroya/turbowarp-plus-editor/commit/617787a3a9981d9adf5e55ff06315451c35553ca) で撮影しました。

固定版は 0914741 のままです。`list-choices` は固定版にない Variable Table 0.3.0 の機能で、ほかの図も同じ公開版で撮ったため、6枚とも対応表で「要確認」になります。

**確認した範囲**

- 無名関数：`map` に差し込み、結果が [2,4,6] になること、実行するとメニューバーに⚠が出て、結果は正しく返ることを確かめました。
- 表の選択肢：メニューの中身、開いて閉じただけでは値が変わらないこと、選んだ値がリストに入り、印が消えることを日英で確かめました。
- 名前付きの選択肢：メニューで選んだ値が変数に入り、「のどれか」が真になることを日英で確かめました。
- 保存後に変数の無名関数が使えなくなること、外側の引数を読めないこと、「キーなし」と「ほかの値を入力…」の動作、選択肢の名前を変えたときの動作は、配布元の説明とテストに基づきます。

## リストの項目の型の宣言（2026-12-29、ローカル）

[リストの項目の型を宣言する](../docs/features/sprites/index.html#list-schema)を日英で加え、図を `list-schema`（日英）として公開版 [68fd12c](https://github.com/kubohiroya/turbowarp-plus-editor/commit/68fd12c5e6c4b76a2f7e4d90110942a3a26e7935) で撮影しました。用語「型」の説明の場所にも、この節を加えました。

固定版は 0914741 のままです。この機能は固定版にない Variable Table 0.2.0 と、カタログの Named Functions 0.20.0・Named Values 0.3.0 で動くため、図2枚は対応表で「要確認」になります。固定版を更新すると解消します。

**確認した範囲**

- 公開版とカタログの拡張で、範囲外、種類違い、必須キーの欠け、宣言にないキーの4つに印と理由が出ることを、表で確かめました。ツリーでは、合わない値を含む3項目に印が出ました。宣言していないプロパティを許可すると、そのキーの印は消えました。
- 空のリストの列、「行を追加」、見つからない Schema、保存と再読込は、公開前に同じ依存の版でビルドした画面で確かめました。
- 既存の図 `list-table` と `list-tree`（日英）を同じ公開版で撮り直し、4枚とも元の画像とバイト単位で一致しました。
- Schema の名前を変えたときの動作は、配布元の説明に基づきます。

## 配列の繰り返し・関数の値・配列の機能（2026-12-29、ローカル）

カタログの Named Functions 0.17.0〜0.19.0 で加わった機能を、日英の第3章に3つの節で加えました。固定版は 0914741 のままで、図は公開版 [b005f7c](https://github.com/kubohiroya/turbowarp-plus-editor/commit/b005f7cf4271fca2acedf735612f370b275a8347) で撮影しました。

| 節 | 内容 |
| --- | --- |
| [配列の項目ごとにブロックを繰り返す](../docs/features/sprites/index.html#for-each-item) | 囲む形の for each、「現在の項目」「現在の番号」。図は `for-each`（日英）。 |
| [関数を変数に入れて渡す](../docs/features/sprites/index.html#function-values) | 「関数 ( )」の値と、sort への受け渡し。図は `function-value`（日英）。 |
| [配列を並べ替える・探す・取り出す](../docs/features/sprites/index.html#array-methods) | よく使う12の機能と、元の配列が変わらないこと、数の並べ替え。残りは配布元の README に案内。 |

**確認した範囲**

- 2つの図のスクリプトを公開版で実行し、結果が [8,10] と [4,30,100] になることを、撮影の場面の中で日英とも確かめました。
- 表の例のうち length、at（-1）、slice、join、includes、indexOf（ないとき）、find、some、every、reverse と、関数を選ばない sort を公開版で実行しました。push は図のスクリプトで確かめました。
- 2,500件の配列で、囲む形の繰り返しが最後まで進むことと、length の結果を確かめました。
- 入れ子の繰り返し、呼び出した関数の中での「現在の項目」、「このスプライトのみ」の関数をほかのスプライトに渡したときのエラー、名前を変えたあとの値、find で見つからないときの結果は、配布元の説明に基づきます。
- 関数の型（`x-function`）は説明していません。

## 引数の表示と配列の関数の図6枚の照合（2026-12-29、ローカル）

対応表で要確認だった `argument-layout`、`argument-layout-menu`、`array-functions`（日英）を、公開版 [25de6bf](https://github.com/kubohiroya/turbowarp-plus-editor/commit/25de6bf9ee619e3bf8034aa690e7e494d9db864e) で同じ場面から撮り直しました。6枚とも元の画像とバイト単位で一致したため、画像は差し替えず、照合の記録だけを加えました。固定版は 0914741 のままです。

Named Functions 0.18.0 で配列の件数の上限がなくなったため、[配列の全項目に関数を使う](../docs/features/sprites/index.html#array-functions)の「1000件まで」を日英で直しました。上限がないことは配布元の README と変更内容で確かめ、大きな配列は実行していません。0.17.0 から 0.19.0 で加わった、関数を値として渡すブロック、囲む形の for each、そのほかの配列メソッドは、ガイドではまだ説明していません。

## リストの表・ツリーと、引数の表（2026-12-29、ローカル）

前の節で残していた2つの説明を日英で加えました。固定版は 0914741 のままです。撮影した公開版 1b49644 との差は、Plus Editor のリポジトリの文書だけです。

| 機能 | ガイドへの反映 |
| --- | --- |
| Variable Table 0.1.0 | [リストを表やツリーで編集する](../docs/features/sprites/index.html#list-table)を追加し、図を2点撮影。「変数一覧」の「値を見るだけ」という説明に、リストを表のタブで変えられることを加えました。 |
| Data Editor 0.13.5・0.13.6 | [引数のある名前付き関数](../docs/features/sprites/index.html#named-functions)の引数の決め方を「基本」から「表」に変え、図を1点撮影。 |

**確認した範囲**

- 公開版を日本語で操作し、値の編集、種類の変更、元に戻す、並べ替え、絞り込み、行と列の追加、行の移動と削除を確かめました。並べ替えたあとも、リストの順番は同じでした。
- 編集中に項目の値を外から変え、上書きするか残すかの選択が出ることと、「今の値を残す」を確かめました。「入力した値で上書き」は操作していません。
- 引数の表で、行の追加、空の名前と同じ名前の指摘、保存を押せないこと、保存、改名、削除を確かめました。呼び出しに入れた値は、改名のあとも残りました。
- 英語は、図の撮影で開いた画面の文言を確かめました。ツリーでの追加と削除、クローンのリスト、別ウィンドウは操作していません。
- 型の宣言は、エディターではまだ使えないため、ガイドでは説明していません。

## 作品の変更の破棄・畳まれた Git パネルと固定版の更新（2026-12-29、ローカル）

固定版を ea4d2fa から公開版 [0914741](https://github.com/kubohiroya/turbowarp-plus-editor/commit/091474190992d8cc065d47d196e212fab07e29c0) に更新し、[差分](https://github.com/kubohiroya/turbowarp-plus-editor/compare/ea4d2fa36a440506a30cb03ae9c7cf34d1abc22b...091474190992d8cc065d47d196e212fab07e29c0)のうち Git に関わるものを日英のガイドに反映しました。監査の模擬環境の Workbench も 0.93.4 にそろえました。

| 変更 | ガイドへの反映 |
| --- | --- |
| Git 0.48.0 作品の変更の破棄 | [コミットしていない変更を破棄する](../docs/features/github/index.html#discard-changes)を、項目ごと・作品全体・破棄する前の状態に戻す・そのほかのファイルに分けて書き直し、図を2点追加。「作品のデータは戻せない」という以前の説明を外しました。 |
| Git 0.47.0 畳まれたパネル | [11.3](../docs/features/git/index.html#local-git)に「履歴」と▶の説明を追加し、fetch・pull、連動表示、Amend、マージプランの操作の場所を直しました。Git のパネルが写る図18種と動画2本を日英で撮り直しました。 |

**確認した範囲**

- 公開版をヘッドレスの Chromium で開き、日英で、ネコの「コード」だけを破棄してほかの変更が残ること、「破棄する前の状態に戻す…」と「作品を再読込」が表示されることを確かめました。
- 同じく日本語で、作品全体を直前のコミットに戻し、続けて「破棄する前の状態に戻す…」と「作品を再読込」を実行しました。歩数が 20 → 10 → 20 と変わり、ほかのファイルの変更は残りました。
- 使っている定義や機能拡張が一緒に戻ること、開けない作品になる選び方を断ること、コミットや保存のあとは復元できなくなることは、公開版では操作していません。パッケージのテストに基づきます。
- 撮影スクリプトの場面を、ペア作業の動画（`demo-pair`）を除いて日英で撮り、今の図と比べました。根拠は[撮影記録](../docs/features/images/capture.json)の `revisionComparisons` にあります。
- `figures:guide` に場面 `discard` と `demo-diff` を加え、別ウィンドウの図を `pr` の場面で撮れるようにしました。
- Variable Table 0.1.0 は `v0.1.0` タグが未作成のため、npm の `gitHead`（6e06206）を固定コミットとしました。

**残っているもの**

- Sprite Panes 0.19.12 で、パネルの名前が「プロパティ」に変わりました。この変更の文と図は別の作業で直します。それまで `properties-variables`（日英）と `variable-panel` は今の画面と違い、同じ版で撮った64枚も対応表では要確認になります。
- Code Views 0.48.0 の「引数の表示」は [#188](https://github.com/kubohiroya/turbowarp-plus-guides-editor/pull/188) で説明します。
- リストを表やツリーのタブで編集する機能（Variable Table 0.1.0）と、関数の引数を表で編集する機能（Data Editor 0.13.5）は、ガイドに説明がありません。

## 並べて試遊・項目ごとのコミットと固定版の更新（2026-12-28、ローカル）

固定版を 344483c から公開版 [ea4d2fa](https://github.com/kubohiroya/turbowarp-plus-editor/commit/ea4d2fa36a440506a30cb03ae9c7cf34d1abc22b) に更新し、[差分](https://github.com/kubohiroya/turbowarp-plus-editor/compare/344483c51a59e61f5027b8e93ac76de873b6e3fb...ea4d2fa36a440506a30cb03ae9c7cf34d1abc22b)のうち利用者の操作に関わるものを日英のガイドに反映しました。監査の模擬環境の Workbench も 0.91.9 にそろえました。

| 変更 | ガイドへの反映 |
| --- | --- |
| Git 0.46.0 並べて試遊 | [2つの世代を並べて試遊する](../docs/features/git/index.html#playtest-pair)を追加。図を日英で新しく撮影し、マージプランの図も撮り直しました。 |
| Git 0.45.0 項目ごとのコミット | [作品の変更の一部だけをコミットする](../docs/features/github/index.html#partial-commit)を追加し、「同じファイルのコードと設定はまとめて選ばれる」という以前の説明を外しました。 |
| Git 0.45.0 音の聞き比べ | [11.4](../docs/features/git/index.html#block-diff)に「再生」の説明を追加。 |
| Workbench 0.91.9 | 名前付き関数の追加で「コスチューム画像」が開く不具合が直ったため、回避方法の説明を外しました。 |

Git 0.44.1（アクターの状態の文書の復元）、Data Editor 0.13.4（関数の定義フォームの題名）、Windows 0.3.15、カタログの Named Functions 0.13.1 は、ガイドの操作の説明を変えません。

**確認した範囲**

- 公開版をヘッドレスの Chromium で開き、日英で次を操作しました。競合する2つのブランチから世代を作り、並べて試遊し、左の旗で両方が動くこと。コード・音・位置・変数の値を変えた作品で「コード」だけをコミットし、Git の記録に歩数の変更だけが入り、ほかが未コミットのまま残ること。音の「再生」。
- キーとマウスの転送、競合の直前での一時停止、「音を出す画面」、足りない選び方を断る動きは、パッケージの説明とテストで確かめ、公開版では操作していません。
- 撮影スクリプトの場面を、ペア作業の動画（`demo-pair`）を除いて日英で撮り、今の図と比べました。根拠は[撮影記録](../docs/features/images/capture.json)の `revisionComparisons` にあります。
- マージプランと並べて試遊の図を `figures:guide` の場面 `merge-plan` に加えました。

## 名前付き関数の説明と固定版の更新（2026-12-28、ローカル）

固定版を 6ea3698 から公開版 [344483c](https://github.com/kubohiroya/turbowarp-plus-editor/commit/344483c51a59e61f5027b8e93ac76de873b6e3fb) に更新し、[差分](https://github.com/kubohiroya/turbowarp-plus-editor/compare/6ea36989e2a6b98518986ca50b00e81596163a88...344483c51a59e61f5027b8e93ac76de873b6e3fb)のうち利用者の操作に関わるものを日英のガイドに反映しました。監査の模擬環境の Workbench も 0.91.7 にそろえました。

| 変更 | ガイドへの反映 |
| --- | --- |
| Named Functions 0.13.0、Code Views 0.47.1、Sprite Panes 0.19.11、Workbench 0.91.5 | [引数のある名前付き関数を作って呼び出す](../docs/features/sprites/index.html#named-functions)を追加。図を日英で新しく撮影しました。 |
| Data Editor 0.13.3、Structured Data 0.17.1 | [8.1](../docs/features/documents/index.html#forms)に、JSONの欄の「名前」「基本」「詳細」と、「失敗したとき」の選び方を追加。 |
| Windows 0.3.14 | [5.4](../docs/features/workspace/index.html#panel-popout)に、未保存の確認で閉じるのをやめたときの別ウィンドウと、入力途中の文字の保存を追加。 |
| Git 0.44.0 | 説明は [#180](https://github.com/kubohiroya/turbowarp-plus-guides-editor/pull/180) で追加済み。3つの節をテストに対応付け、操作動画 `demo-git` を日英で撮り直しました。 |
| カタログ 48件 → 46件 | [機能索引](../docs/features/feature-map/index.html#catalog)を更新。OpenAI Realtime API 0.7.3 と Voice Chat 0.6.2 は Named Functions `^0.6.2` を必要とし、カタログの 0.13.0 と合わないため、カタログの生成時に外されています。 |

Extension Loader、Document Editor、Document Data、Project Model、YAML/JSON の変更は、内部の処理、速度、個々の拡張のブロックの動作で、ガイドの操作の説明は変わりません。専門17講座の変更は英語版の追加と作り直しで、単元の構成は同じです。

**確認した範囲**

- 公開版をヘッドレスの Chromium で開き、関数の定義、フォームでの名前の変更、引数の取り出し、呼び出し、引数名の変更と「元に戻す」を日本語で操作しました。別のスプライトの呼び出しがそろうこと、なくなった引数のブロックが残ること、「画面を更新しながら」の動き、「失敗したとき」、別ウィンドウを閉じるときの確認は、パッケージの説明とテストで確かめ、公開版では操作していません。
- 撮影スクリプトの全場面を日英で撮り、今の図と画素を比べました。違いは撮影時刻と経過時間だけでした。スクリプトにない図は差分で判断しています。根拠は[撮影記録](../docs/features/images/capture.json)の `revisionComparisons` にあります。
- フォーム、名前付き関数、Git の動画を `figures:guide` の場面 `form`、`named-function`、`demo-git` に加えました。

**残っているもの**

- 名前付き関数を追加したときに機能拡張を初めて読み込むと、右側にコードではなく「コスチューム画像」が開きます。ガイドには、一覧で関数の名前を押す方法を書きました。
- 動画 `demo-form` の日本語版は、見出しが「」の付かない前の表記です（2026-12-29 に撮り直しました）。

## 古いメニューバーが写る図の撮り直しと固定版の更新（2026-12-28、ローカル）

Workbench 0.88〜0.90 で、メニューバーの🎬は🎥のメニューに移り、「実行画面を開く」に緑の旗が付きました。脇に古いメニューバーが写っていた図を、公開版 [0f5e0ea](https://github.com/kubohiroya/turbowarp-plus-editor/commit/0f5e0ea2ae8d3171352225a4c30fbb691f931525) の画面で撮り直しました。画像の加工はしていません。撮影の前後で公開版が変わっていないことを確かめました。

- 機能ガイドの74枚（日本語39、英語35）を同じ構図で差し替えました。条件とハッシュは[撮影記録](../docs/features/images/capture.json)にあります。`messages-sprite.png` は代替テキストどおりボールのパネルを写しました。
- 教材の `editor-screen-annotated.svg` は背景の画面を差し替え、引き出し線の位置を合わせました。第5・36単元の操作後の図は `npm run figures:screens` で作り直しました。`figure_chapter_03.svg` は画面写真ではない模式図なので変更していません。
- 固定版を cfeda118 から 0f5e0ea に更新し、監査の模擬環境の Workbench も 0.90.4 にそろえました。対応表の157枚は、一致74枚、照合済み82枚、外部サイト1枚で、要確認は0枚です。照合済みの根拠は撮影記録の `revisionComparisons` に書きました。同じ操作で撮り比べたものと、差分だけで判断したものを分けています。
- カタログ48件のうち4件の版が変わりました（Document Data 0.10.1、Structured Data 0.15.1、紙芝居の実行用と編集用 4.0.136）。教材の紙芝居は 4.0.135 のままです。
- Media Editor 0.1.0 は `v0.1.0` タグが未作成のため、npm の `gitHead`（73faa88）を固定コミットとしました。

**残っているもの**

- Project Folder 0.28 で加わった、フォルダ内の画像・SVG・音の編集、ファイルの作成・コピー・書き出し、テキストの検索と置換・整形は、ガイドに説明がありません。対応表の「節未対応 turbowarp-plus-editor-media-editor」はこのことを示します。
- 機能紹介の動画（`demo-*`、`free-layout-*`）とそのポスター、Ball Demo の手順の図には古いメニューバーが残っています。どの本文からも参照されていない `top-*` などの図も更新していません。

## 要確認の画面例3件の再撮影（2026-12-27、ローカル）

[Issue #164](https://github.com/kubohiroya/turbowarp-plus-guides-editor/issues/164) で、前回要確認とした3件を撮り直し、日英の代替テキストと説明を更新しました。既存画像のURLを維持し、分割ペインの英語版を1枚追加しました。撮影条件とSHA-256は[撮影記録](../docs/features/images/capture.json)にあります。

- [素材プレビュー](../docs/features/documents/#asset-preview)では、教材と同じ紙芝居4.0.135の公式ベースと `author-block-dsl` で編集用SB3を作りました。外部画像のURLにはブラウザー内で初期スプライトのSVGを返し、素材ブロックから開いたプレビューに寸法、バイト数、保持形態が出ることを確認しました。英語版でもこの部分は日本語で、両言語の画像は同一です。外部サーバーからの配信やキャッシュ動作は検証対象外です。
- [分割ペイン](../docs/features/sprites/#media-panes)では、右で音を開いてから左のコスチュームをクリックしました。左の描画道具と右の波形を見比べられる画面に差し替えました。開発版のプレビューの高さに関する注記を外しました。
- [GitHubの差分](../docs/features/github/#merge)では、ログアウト状態で[公開PR #219](https://github.com/kubohiroya/turbowarp-kamishibai-app/pull/219/files)の9ファイルと「Checks」を確認しました。従来の画像との違いは上部のリポジトリのナビゲーション部分に限られます。監査では撮影元URL、PR先端SHA、日付と画像ハッシュを確認し、外部サイトとして別に集計します。GitHubの表示変更は再撮影時に確認します。

エディターは各撮影の前後で[配信版 d5e3e0fe](https://github.com/kubohiroya/turbowarp-plus-editor/commit/d5e3e0feafcb098f6f3dfcca20c3f098c80627a4)を確認し、[教材固定版 cfeda118 のCI成果物](https://github.com/kubohiroya/turbowarp-plus-editor/actions/runs/52112465974)でも同じ操作を行いました。素材プレビューは完全に一致しました。分割ペインは日英とも1920 × 1000画素のうち左下の追加ボタン付近の35画素に差があり、編集道具と波形は一致しました。教材の固定版は変更していません。

- 対応表の155枚は固定版と撮影版・ハッシュの一致6枚、照合済み148枚、外部サイト1枚。要確認と版不明は各0枚、構造上の警告は0件です。
- `npm run build:talk` と `npm run matrix:generate` で再生成し、`audit:all`、`audit:browser`、`check:talk`、`check:glossary` を実行しました。日英6ページを幅375pxと1440pxで開き、対象画像の読み込み、寸法、表示幅、拡大先のPNGを確認しました。
- 切り戻す場合は、今回の画像、日英本文、撮影記録、監査処理・テストと生成物をまとめて変更前に戻し、対応表とリンクを再検査します。

## Guide 0.19.5 導入後の配信更新とGitHub活用講座（2026-12-27、ローカル）

[Issue #162](https://github.com/kubohiroya/turbowarp-plus-guides-editor/issues/162) で、[Plus Editor の 1cc60fec から cfeda118 までの差分](https://github.com/kubohiroya/turbowarp-plus-editor/compare/1cc60fec14211e7dddde69f867aaff67bc21a0f3...cfeda118ae755ae56ef50904a793f1931a222805) を調べました。Guide は 0.19.5 のままです。#159 で切り分けた7パッケージに加え、調査開始時の配信版には Test 0.6.5 も含まれていました。

### 操作と教材への影響

| パッケージ | 調査結果と対応 |
| --- | --- |
| [Git 0.40.2 → 0.41.0](https://github.com/kubohiroya/turbowarp-plus-editor-git/pull/159) | [ファイルメニュー](../docs/features/screen/index.html#file-menu)と[GitHubのページ一覧](../docs/features/git/index.html#github-links)に、未接続時の表示、権限、追跡ブランチ、ライセンスの有無で変わる選択肢を記載。第48単元から新しい説明を直接開けます。 |
| [Project Folder 0.25.1 → 0.27.0](https://github.com/kubohiroya/turbowarp-plus-editor-project-folder/compare/v0.25.1...v0.27.0) | [11.2](../docs/features/git/index.html#folder-files)で対応Desktop版とブラウザー版の起動経路を区別し、YAMLのスキーマ指定の優先順と読み込めない場合を説明。第44単元で、VS Codeでの保存、タブへの取り込み、元のファイルの保存を区別しました。 |
| [Document Editor 0.4.9 → 0.4.10](https://github.com/kubohiroya/turbowarp-plus-editor-document-editor/pull/49) | [第8章](../docs/features/documents/)と第32単元に、再生中でも台本の表示を切り替えられることを反映。元の台本自体が変わった場合には下書きを控えて開き直します。外部編集をDesktop限定とする動画説明も修正しました。 |
| [Data Editor 0.11.9 → 0.11.11](https://github.com/kubohiroya/turbowarp-extension-data-editor/compare/v0.11.9...v0.11.11) | フォームの英語表示と日本語の閉じるボタンの読み上げ名を修正した版です。[入力と検証エラーの例](../docs/features/documents/index.html#forms)を日英で再撮影。第31単元の操作順は同じです。 |
| [Code Views 0.45.1 → 0.45.3](https://github.com/kubohiroya/turbowarp-plus-editor-code-views/compare/v0.45.1...v0.45.3) | 暗い配色での追加ボタンの視認性と自作パレットへの追加が改善されました。[第6章の追加手順](../docs/features/blocks/index.html#palette-add-extension)に、追加先は表示中のパレットであることを明記しました。 |
| [Test 0.6.4 → 0.6.5](https://github.com/kubohiroya/turbowarp-plus-editor-test/pull/28) | 起動時にメニューが先に描かれても項目が消えず、準備前の選択は接続後に反映されます。[13.2](../docs/features/testing/index.html#run)に追記。第36単元の開き方と実行手順は変わりません。 |
| [Security Dialog 0.17.4 → 0.18.0](https://github.com/kubohiroya/turbowarp-extension-security-dialog/compare/v0.17.4...v0.18.0) | 言語切り替え後の実行方法の適用を修正し、権限確認の処理を移設。第29・30単元の選択手順は維持し、関連検査を対応表に追加しました。 |
| [Workbench 0.87.7 → 0.87.10](https://github.com/kubohiroya/turbowarp-plus-editor-workbench/compare/v0.87.7...v0.87.10) | ステージ、ファイル読み込み、コード領域、メニューバーの処理を移設。監査の模擬環境も配信版と同じ 0.87.10 に固定しました。 |

### 講座一覧と配信情報

- [講座一覧の更新](https://github.com/kubohiroya/turbowarp-plus-packages/pull/412)に合わせ、[GitHub活用講座](https://kubohiroya.github.io/turbowarp-plus-guides-github/talk-lessons/#chapter-01)の10単元を追加。専門17講座161単元です。新講座の教材から機能ガイドへの直接参照は第5単元から「リリースして配る」への1件です。
- 公開ビルドと固定版の本体・GUIが一致し、アドオン81件のIDと既定値に差分はありません。拡張カタログ48件中、紙芝居の実行用と編集用の2件が 4.0.133 から 4.0.134 になりました。講座生成用の紙芝居Appは[講座 #161](https://github.com/kubohiroya/turbowarp-plus-guides-editor/pull/161)で採用された 4.0.135 を使いました。
- 上流照合では変更0件、取得不能0件でした。配信情報は照合時点のものです。

### 確認した範囲

- 公開Web版で、GitHubに接続せずにページ一覧を開き、日英で2点撮影しました。日本語の「使い方」が第1・9・10単元を指し、英語の同じ3項目がGitHub Docsを指すことを確認しました。公開講座の10個の単元アンカーを確認し、Gitのリンク生成テスト5件、YAMLスキーマのテスト4件が成功しました。
- 同じ公開版で、公式サンプルの設定見出し、閉じるボタンのアクセシブルネーム、必須欄が空のときの保存不可を日英で確認。テスト実行画面を開き、空の作品での案内も確認しました。起動直後の内部処理はソースで照合しました。Desktop実機、外部のVS Code、認証付きGitHubへの送信は試していません。
- 日英ガイド30ページ、教材72組、幅390px・1280pxでの新しいメニューリンクと画像、各72単元の見出し位置を確認しました。会話版・配布台本・SB3で第32・44・48単元の5発話が一致しました。台本の変更はプラの発話本文だけで、操作待ちや移動先を維持したことを確認して比較値を更新しました。
- 監査と模擬環境は各14件、DSLは21件、索引は3件成功。リンク4,694件のエラーと[対応表](../docs/features/feature-map/matrix-audit.md)の構造上の警告は0件です。画像154件のうち6件は今回撮影し、145件は変更箇所と照合、従来の別版・外部画面の例3件は引き続き要確認です。

切り戻す場合は、#161 の紙芝居Appを維持し、今回更新した固定入力、監査用依存、ガイド、画像、台本、比較値と生成物を一緒に戻して再検査します。

## Guide 0.19.5 と Git教室の練習（2026-12-27、ローカル）

[Issue #159](https://github.com/kubohiroya/turbowarp-plus-guides-editor/issues/159) で、練習結果を受け取った後の操作を日英の機能ガイド 14.7・11.5 と入門第1・49単元に反映しました。

### 画面ごとの違い

- [Guide #59](https://github.com/kubohiroya/turbowarp-plus-editor-guide/pull/59) で、SB3版でも「会話を続ける →」を押すと振り返りが閉じ、右矢印キーに相当する操作がステージに1回届きます。単元が破棄されたときは操作を送りません。会話ガイドには既に続きへ進む処理がありました。練習の達成だけでは進まず、エディターの操作待ちも解除しません。
- 公開エディターで [Git教室第1単元](https://kubohiroya.github.io/turbowarp-plus-guides-git/talk-lessons/local.html#chapter-01) の会話ガイドとSB3版をそれぞれ起動しました。「練習 ↗」からコピーを保存して履歴を開き、1件と答えても結果が届かず、0件と答えると振り返りが届くことを確認しました。「会話を続ける →」で会話ガイドは `want` から `clarify`、SB3版は1/43から2/43に進み、どちらもプラの「そういうときはGit」で止まりました。別の試行で「閉じる」を選ぶと両方とも元のせりふにとどまりました。
- 公開中の [Git教室第12単元](https://kubohiroya.github.io/turbowarp-plus-guides-git/talk-lessons/github.html#chapter-12) の教材ページから練習を開きました。モコが fetch すると `origin/main` は C、作業中の `main` は B で星の間隔は60のままです。pull 後に間隔は50になりました。分岐後の相談まで進めると元のページに問いが届き、「会話の続きを読む ↓」で次の見出し「使い方」にフォーカスが移りました。

### テストの範囲と固定入力

- [Git教室 #144](https://github.com/kubohiroya/turbowarp-plus-guides-git/pull/144) はテストのみの変更です。達成通知を直接送る代わりに、全25単元で教材ページから別タブを開き、シミュレーターの操作で課題を達成します。[#145](https://github.com/kubohiroya/turbowarp-plus-guides-git/pull/145) の参考文献追加まで含む `8527c7d2` で `node test/linked-practice.browser.mjs` が成功しました。各単元の問い、確認問題のリンク、続きの見出し、実習欄が空のままであることを検査します。過去の達成、第1単元の誤答、第2単元から別の課題に移った場合の通知も区別します。全25単元のID・題名・ガイド参照先に変更はありません。エディターでの全25単元の再生や実アカウントでの同期は検証範囲外です。
- [Plus Editor #1237](https://github.com/kubohiroya/turbowarp-plus-editor/pull/1237) の [CI成果物](https://github.com/kubohiroya/turbowarp-plus-editor/actions/runs/52075478831) にある `build-info.json` を使い、Guide だけが 0.19.4 から 0.19.5 に変わった `1cc60fec` を比較基準にしました。Guide `4375e157` の `node --test test/host.browser.ts test/lesson-help.browser.ts` は10件成功しました。既存の掲載図の表示や配置はこの変更の影響を受けません。
- 調査開始時に取得した公開エディターのビルド情報は `4556b5ed` で、Guide は同じ 0.19.5 でした。最後の上流照合ではエディター本体（`0d3c70c5`、Guide以外の7パッケージなど）、講座一覧（[GitHub活用講座の追加](https://github.com/kubohiroya/turbowarp-plus-packages/pull/412)）、配信ビルド情報、拡張カタログの4項目に差分があり、取得不能は0件でした。これらの後続更新は今回の固定入力に含めていません。

### 教材とガイドの検査

第1・49単元でそれぞれプラの1発話だけを変更し、操作待ちや移動先などが同じことを確認して比較値を更新しました。会話データと閲覧用台本、各SB3と第1単元を収録する通し版で文言を確認しました。ガイドを画面別の箇条書きにした後の生成記録の不一致は `npm run build:talk` で解消しました。

- `check:talk` は72単元、`check:dsl` は21件、`check:glossary` は3件成功しました。
- `audit:all` は監査14件、模擬環境14件、リンク4,671件を確認し、固定版の対応表の構造上の警告は0件でした。従来の別版の例など画像3件は引き続き要確認です。
- `audit:browser` は日英30ページと教材72組、`check:chapter-scroll` は幅390px・1280pxの各72単元で成功しました。

切り戻す場合は、ガイド、台本、比較値、固定入力、撮影比較記録と生成物を変更前の組み合わせに戻し、教材と対応表を再検査します。

## Guide 0.19.4 の練習と振り返り（2026-12-27、ローカル）

[Issue #154](https://github.com/kubohiroya/turbowarp-plus-guides-editor/issues/154) の調査です。公開中の [Plus Editor 01ed0625](https://github.com/kubohiroya/turbowarp-plus-editor/pull/1236) と [Git講座 c91ed93e](https://github.com/kubohiroya/turbowarp-plus-guides-git/pull/143) を使いました。エディター講座の変更は公開前です。

### 変更と影響範囲

- [0.19.3](https://github.com/kubohiroya/turbowarp-plus-editor-guide/pull/57) では、リンクから再生する操作案内で、ブロックを作業領域の中央に寄せても窓の外にある場合にページをスクロールします。日英14.8と入門第53単元に反映しました。通常の会話で常に画面が動くわけではありません。
- [0.19.4](https://github.com/kubohiroya/turbowarp-plus-editor-guide/pull/58) では、会話の「練習 ↗」から開いたGit教室の模擬練習で、その回の結果を元のタブに返します。日英14.7と入門第1単元に反映しました。エディター側の連携条件は、同じオリジンのGit講座、タブ間の通知機能（BroadcastChannel）、試行ごとの識別子を作る機能（crypto.randomUUID）です。別の単元や再度開く前の試行の完了は受け付けません。
- 更新前の対応表から抽出した候補は第14章の8節、入門第1・53・54単元、画像2点、テスト12ファイルです。第54単元の案内ブロックの結果と次の教材への移動条件は変わりません。検索欄と作業領域の画像は練習中の表示、達成画面、狭い窓の移動を示すものではないため、撮影版を維持しました。
- Git講座の25単元のID・題名・ガイド参照先は変わりません。第11章から直接開く実験室には会話への通知先がないため、日英11.5と入門第49単元に[第12単元の会話](https://kubohiroya.github.io/turbowarp-plus-guides-git/talk-lessons/github.html#chapter-12)から練習する手順を追加しました。入門第48単元は一人二役の自由練習を紹介しており、会話への通知を前提にしていないため維持しました。
- 台本は第1・49・53単元で各1発話のみ変更し、操作待ちや移動の指定が同一であることを確認して比較値を更新しました。会話版と各SB3、最初の単元を収録する通し版を再生成し、作品内の台詞を照合しました。

### 公開中のGit講座を使った確認

| 入口 | 確認した結果 |
| --- | --- |
| [第1単元](https://kubohiroya.github.io/turbowarp-plus-guides-git/talk-lessons/local.html#chapter-01)の「今の作品で会話ガイドを開く」 | Gitを有効にしたコピーを開き、履歴を確認。誤答の時点では通知がなく、正答で振り返りが届きました。達成表示だけでは発話は変わらず、「会話を続ける →」で次の発話に進みました。 |
| 第1単元のSB3と教材ページ | SB3では振り返りが表示され、ボタンで閉じられました。教材ページでは振り返りに「会話の続きを読む ↓」と確認問題へのリンクが表示されました。 |
| 第12単元の教材ページ | モコの星の間隔はfetch後に60、pull後に50。分岐後に強制上書きせず相談する選択をすると、元の会話に取得済みの履歴と作業中の履歴を比べる問いが届きました。 |
| タブ間の通知を無効にした第1単元 | 練習を別タブで開き、元の会話の「次」で手動で進めました。 |

GitHubへの認証・送信は行っていません。公開25単元で教材ページの練習先とエディターが読む会話データの練習先を照合しました。実際に最後まで模擬操作したのは第1・12単元です。

### 検査結果

- Guide 0.19.4 の `lesson-help.browser.ts` と `tour.browser.ts` は31件成功。幅500ピクセルの画面外にあるブロックの表示と、別の練習への通知を無視する検査を含みます。
- エディター講座の監査・模擬検査28件、教材21件、用語索引3件が成功。会話版72単元、ローカル参照4,607件でエラー0件。対応表153節の警告、上流差分、取得失敗はいずれも0件でした。
- 日英30ページ、教材72組、画面幅390・1280での単元移動を確認。日英から追加した外部リンク計6本は公開先の該当箇所を開きました。
- 切り戻す場合は、固定入力、照合元と画像の比較記録、対応表、日英本文、用語索引、台本・比較値と生成物を #153 の状態にまとめて戻します。

## 上流更新とGitの模擬練習（2026-12-27、ローカル）

[Issue #152](https://github.com/kubohiroya/turbowarp-plus-guides-editor/issues/152) の起点から、次の差分を確認しました。

- [Plus Editor b87b84a6 → 6b547d19](https://github.com/kubohiroya/turbowarp-plus-editor/compare/b87b84a6...6b547d19)。調査中に公開版も 8136fac2 から 6b547d19 に切り替わり、再取得したビルド情報と固定版の36パッケージが一致しました。[GUI 6063aea1 → c8ab0319](https://github.com/kubohiroya/scratch-gui/compare/6063aea1...c8ab0319)、[VM f6af9b4c → 5b2d7dbf](https://github.com/kubohiroya/scratch-vm/compare/f6af9b4c...5b2d7dbf) を含みます。
- [Git講座 948f5557 → 6c7d884f](https://github.com/kubohiroya/turbowarp-plus-guides-git/compare/948f5557...6c7d884f)。当初の da46965b 以降にリモートGitの予想問題と再生が加わりました。全25単元のID、題名、機能ガイドの参照先は同一です。共有する用語索引スクリプト2本のハッシュも同一のため、スクリプトの固定は維持しました。
- 変更前の対応表で版の変わった5パッケージから逆引きした候補は100節・128単元・画像122点・テスト108件。Fonts 0.1.4 の接続方法の変更を含めると101節・128単元・画像122点・テスト109件です。件数は重複を除いた調査候補で、上流でのテスト実行数とは異なります。

### ガイドと教材の判断

| 変更 | 利用者への影響と対応 |
| --- | --- |
| Code Views 0.45.1、GUI の素材編集 | 編集中に別の音を選ぶと、遅れて完了した編集が破棄される場合があります。日英3.4に、取り消し・やり直し後の波形と試聴の確認を追加しました。コスチューム・音のタブとフォントの操作は変わらず、既存の実習手順を維持しました。 |
| Git 0.40.2 | 日英11.5にDesktopでの承認待ちと画面の再表示、12.7にWebの自動表示と手動リンクの使い分けを記載しました。Webで毎回リンクを押す説明を修正しました。 |
| Git講座 | 日英11.3と11.5から履歴の予想、リモートの予想、一人二役に案内。専門講座一覧では実際の共同制作と一人でできる模擬練習の条件を分けました。記録の移行・レポートはGit講座内の機能で、エディターの保存・同期の手順に変更はありません。 |
| 入門の第48・49単元 | 第48単元でデバイスコードの意味と注意、認証しない練習を説明。第49単元でフェッチ前後を比べ、ボタン名を「作品を再読込」に修正しました。台本の変更は各2発話のみ。比較用の記録と用語索引、会話版、SB3を更新し、両作品の project.json に新しい台詞が含まれることを確認しました。 |
| Extension Loader 0.19.9、Script Transfer 0.4.8、Workbench 0.87.7 | 検証済み作品の読み込み、拡張の実行、ブロック転送結果、保存・圧縮、描画の処理が移りました。利用者の許可・転送・保存手順は維持。関連テストの参照と模擬検査のWorkbenchを更新しました。追加の公開API 3件はエディターの接続コードで使用しています。 |

[日英の索引](../docs/features/feature-map/index.html)の照合元を更新しました。アドオン81件と初期値、カタログ48件に変更はありません。認証待ちやコードを再表示する画面は掲載図に含まれず、素材編集・転送等の操作部に図を差し替える変更はありません。149点は撮影版からの差分を照合し、別版の例など3点は区別したままです。再撮影は行っていません。

### 確認結果

- 固定入力を再収集して対応表を再生成。上流差分・取得失敗とも0件。監査14件・模擬検査14件が成功し、ローカル参照4,598件にエラーなし。全153節で監査警告0件です。
- 台本の変更検査で旧本文との差を検出し、4発話以外に変更がないことを照合してから、第48・49単元の比較値を更新しました。教材の検査21件、用語索引3件、会話版72単元が成功しました。変数一覧を持つ実習はこの講座にないため、その検査は対象外です。
- Chromiumで日英30ページと教材72組を検査し、単元展開後の位置を画面幅390・1280で確認しました。日英それぞれのガイドから[履歴の予想](https://kubohiroya.github.io/turbowarp-plus-guides-git/workshop.html#predict)、[リモートの予想](https://kubohiroya.github.io/turbowarp-plus-guides-git/remote.html#predict)、[一人二役](https://kubohiroya.github.io/turbowarp-plus-guides-git/remote.html#pair)を開き、公開先の選択状態と問題文を確認しました。
- この変更のCIと公開後の照合は未実施です。実アカウントや実機の検証は #150・#151 に残ります。切り戻す場合は、固定入力と依存、対応表、日英本文、台本・比較値・用語索引と生成物をまとめて更新前の版に戻します。

## 接続先を模擬した監査（2026-12-27、ローカル）

[Issue #5](https://github.com/kubohiroya/turbowarp-plus-guides-editor/issues/5) と [Issue #6](https://github.com/kubohiroya/turbowarp-plus-guides-editor/issues/6) の確認です。従来のペア作業単体の検証に加え、Auth 0.5.4 と Pair Programming 0.1.6 を組み合わせ、Workbench 0.87.5 の AI メニューも検査します。[テスト](../test/guide-hosts.test.mjs)・[実行と更新手順](../docs/guide-audit.md)

| ガイドの箇所 | 今回自動で確認したこと | 実環境で確認が必要なこと |
|---|---|---|
| [15.2 アカウント選択](../docs/features/pair/#accounts)・[15.3 本人確認](../docs/features/pair/#identity) | 2名で参加。同名の別IDを拒否し、改名後も同じIDで再接続。Webで期限切れの応答を受けると再認証が必要になる | GitHubの認証画面、2名の認可と再接続、Desktopでの認証情報の保管と復元 |
| [15.7 共同コミット](../docs/features/pair/#commit)・[15.8 送信](../docs/features/pair/#push) | 閲覧・書き込み・レビュー・別リポジトリの権限を区別。確認中のブランチ変更で中止。代表者の離脱後に別人の書き込み権限を自動使用しない。送信担当が変わっても記録した作者は維持 | 実際のリポジトリの権限、通信、送信の受理、送信後のGit履歴 |
| [15.10 個人情報](../docs/features/pair/#privacy)・[15.11 サインアウト](../docs/features/pair/#signout) | 個別・全員の切断、他の参加者と履歴の保持、送信中断。模擬の認証情報が履歴や切断記録に残らないこと。通信失敗、失効保留、未確認、トークン失効、認可取り消し、再試行を区別 | サーバーでの失効、GitHubや別端末での認可状態、共有端末のブラウザーからのサインアウト |
| [AI エージェント](../docs/features/screen/#ai-agents) | 有効なHTTPSの項目だけを表示。Webの起動先と新規タブの指定、DesktopのアプリID、起動失敗時に明示操作でのみ有効な代替サイトを開くこと | OSでのアプリの起動、フォルダのアクセス権、外部サービスへのログインと応答、実際のファイル編集 |

`npm ci --ignore-scripts --offline` で再導入後、`npm run audit:all` で既存14件と追加14件（版の一致1件、Desktopの模擬接続とペア作業6件、Web認証4件、AIメニュー3件）が成功しました。ローカル参照4,595件でエラー0件、153節の監査警告0件。`npm run check:talk` で72単元を確認しました。外部への認証・送信、実アプリの起動は行っていません。

ブランチは `test/audit/mock-hosts` です。切り戻し時は検査ファイル、実行設定、開発用依存とロックファイル、手順と記録を一緒に戻します。教材・配布物の変更はありません。

## 日英ガイドの本文照合（2026-12-27、ローカル）

[Issue #5](https://github.com/kubohiroya/turbowarp-plus-guides-editor/issues/5) と [Issue #6](https://github.com/kubohiroya/turbowarp-plus-guides-editor/issues/6) の作業です。基準は [PR #147](https://github.com/kubohiroya/turbowarp-plus-guides-editor/pull/147) のマージ後です。

15章153節をIDで対応させ、本文の構成、数値、コード表記、操作名、権限・保存・実行条件を比較しました。差があった箇所を中心に原文と英訳を読み比べ、英語版12章53節を修正しました。画面上の文言は [固定版一覧](../data/guide-sources.json) にあるパッケージの該当箇所とも照合しました。

| 確認箇所 | 修正内容 |
|---|---|
| [起動時の画面](../docs/features/open/index.en.html#startup-playback) | ステージが隠れている場合の自動表示と、利用者がURLに指定する内容を区別。エンコード例を追加 |
| [関数とハット](../docs/features/sprites/index.en.html#functions)、[変数一覧](../docs/features/sprites/index.en.html#variable-panel) | 定義・呼び出し・処理開始の関係と、一時変数が使える期間や保存の有無を補足 |
| [GitHubとの同期](../docs/features/git/index.en.html#github-sync)、[レビュー](../docs/features/git/index.en.html#send-review) | 日英とも接続なしの列見出しが表の外に出る不具合を修正。英語版でpushの書き込み権限、確認済みの印とレビュー送信の違い、運用者向け設定を明記。Git 0.40.1を参照 |
| [テスト](../docs/features/testing/index.en.html#prepare)、[デバッガー](../docs/features/screen/index.en.html#debugger)、[ペア作業](../docs/features/pair/index.en.html#push) | Test 0.6.4 の “before each test” と “Open the test run view”、Workbench 0.87.5 のブレークポイント操作、Pair Programming 0.1.6 の “Connect for push” を反映 |
| 画像の代替テキスト | 英語版のスプライト検索、読み込み診断、Git履歴の3点で引用符の誤りを修正。画像自体は変更なし |

### 確認結果と範囲

- 新しい本文検査を修正前の日英に適用すると13節で16件の構成差を検出し、修正後は0件。段落をまとめた箇所や折りたたみ見出しの差も含みます。件数からすべての訳の正しさは判断できません。
- `npm run audit:all` は14テスト成功、ローカルのリンクと画像参照4,595件でエラー0件、対応表の警告0件。HTML属性の破損も検査します。
- `npm run audit:browser` は日英30ページと72単元の導線で成功。幅375ピクセルの表示、画像、目次移動に加え、表の見出しと本文の列数を照合しました。`npm run check:talk` も72単元で成功しました。
- 実機でのDesktop固有操作、実アカウントを使う認証・送信・失効、外部AIサービスへの送信は未実施です。公開先の確認は反映後に行います。
- 切り戻し時は本文・検査・検証記録を一緒に戻します。日本語のGit章を戻すときは、対応する会話教材の生成記録も同時に戻します。

## 2026-12-27 の再照合

[Issue #5](https://github.com/kubohiroya/turbowarp-plus-guides-editor/issues/5) と [Issue #6](https://github.com/kubohiroya/turbowarp-plus-guides-editor/issues/6) の確認記録です。下記はローカルでの検証結果です。[PR #146](https://github.com/kubohiroya/turbowarp-plus-guides-editor/pull/146) までの公開結果と区別します。

### 監査の範囲

| 項目 | 確認したこと | 残る確認 |
|---|---|---|
| 固定版と上流 | [Editor b87b84a6](https://github.com/kubohiroya/turbowarp-plus-editor/tree/b87b84a6b630238179ffb352c95c9225ffd8d2d8) と配布時のビルド情報、GUI 6063aea1、36パッケージを照合。変更は Git 0.40.0 → 0.40.1。上流の再検査で差分と取得失敗はともに0件 | 今回のガイドのPR・CIと公開照合 |
| 索引と教材 | GUIの81アドオン、既定で有効な21件、カタログの48項目を日英で照合。専門16講座151単元のうち15講座の固定先を更新。単元IDと題名は同じ。バイブコーディング講座の15単元の参照を現行ガイドへ変更 | 次回の講座更新時に固定先と配布物を再照合する |
| 公開APIとテスト | 332の公開口のうち直接参照146、別パッケージ経由63、対象外の素材等24、個別に分類した候補99。全153節にテスト候補と教材からの参照。入門から144節、残る9節は関数・ペア講座から参照 | 99件の分類は実際の利用可否やテスト成功を保証しない。各ホストでの操作と翻訳の意味は個別に確認する |
| 日英の本文と図版 | 30ページと入門72単元のブラウザー検査、リンク・画像検査、73作品の生成記録の検査が成功 | 開発版の高さ比較、紙芝居拡張4.0.13、GitHub画面の3点は別版の例として維持 |
| 監査の自動化 | 固定入力での検査と上流照合を分離。週次・手動・更新通知に加え、ガイドや参照を変更したPRでブラウザー検査を実行する設定を追加 | GitHub上の今回のPRで検査が動くことを確認する |

### 説明と根拠

- [Git 0.40.1 の変更](https://github.com/kubohiroya/turbowarp-plus-editor-git/compare/v0.40.0...v0.40.1)は「保存してコミット」の完了後に開くPRフォームに限定されます。[12章](../docs/features/github/#save-and-commit)にブラウザー承認の再開とDesktopのキュー登録の違いを追記しました。12.8の画像は「ローカル Git」の別画面です。[エディター本体の変更](https://github.com/kubohiroya/turbowarp-plus-editor/compare/f2ffd90266264467be3e2f7cb514c75ff03fe8b7...b87b84a6b630238179ffb352c95c9225ffd8d2d8)も確認し、前回撮影した149点は画像を変更せず、差分確認として記録しました。今回の版での再撮影は0点です。
- [第5章](../docs/features/workspace/#multi-edit-view)のDesktop開発版の説明を、[対象切り替えと同名変数・リストのテスト](https://github.com/kubohiroya/turbowarp-plus-editor/blob/b87b84a6b630238179ffb352c95c9225ffd8d2d8/test/stage3/check-desktop.ts)と照合しました。Web版と区別し、前面ウィンドウでの選択とスコープ表示を追記しました。Desktop実機での再実行はしていません。
- [第3章の素材編集](../docs/features/sprites/#media-panes)は、[エディターの接続](https://github.com/kubohiroya/turbowarp-plus-editor/blob/b87b84a6b630238179ffb352c95c9225ffd8d2d8/scripts/site/connect-asset-edits.cts)と[素材編集の処理](https://github.com/kubohiroya/turbowarp-plus-editor-code-views/blob/e7e74706f814f31d74a782d1c1b23a3bffe518c7/src/asset-edit-session.ts)を確認しました。手元で2体の模擬スプライトを使い、編集中の切り替え、前の変換結果の破棄、録音元の保持と削除、取り消し履歴の確定を検査しました。パッケージに同名の自動テストがないため、変更時の照合候補として残しました。
- [Web起動設定のテスト](https://github.com/kubohiroya/turbowarp-plus-editor/blob/b87b84a6b630238179ffb352c95c9225ffd8d2d8/test/extension-loader.test.ts#L130)ではGit復元が既定で有効です。旧計画の「既定OFF」は現行版には適用しません。外部変更と未保存編集の扱い、テスト用VMと拡張の外部通信、JUnit出力APIの区別も説明済みです。実アカウント2件の送信・失効と外部AIサービスは未実施です。

### 講座間の依存と切り戻し

[バイブコーディング講座 #68](https://github.com/kubohiroya/turbowarp-plus-guides-vibe-coding/issues/68) の修正は、15単元と関連資料の38か所から5種類の公開先に直接到達できることを確認しました。テスト31件、Web表示、15単元の見出し位置が成功し、生成した講座を `--preview` で読み込むと旧参照0単元、監査警告0件です。[PR #69](https://github.com/kubohiroya/turbowarp-plus-guides-vibe-coding/pull/69) の[マージコミット](https://github.com/kubohiroya/turbowarp-plus-guides-vibe-coding/commit/f714c9f745028faac324ca3a8a897bdf9c1c4cde)から参照先を再収集し、固定版の表でも旧参照0単元を確認しました。切り戻すときは先にエディター講座の固定版・ガイド・対応表・検査を一緒に戻し、必要なら専門講座の参照を元に戻して再生成します。

---

## 旧版の検証記録

[親 Issue #5](https://github.com/kubohiroya/turbowarp-plus-guides-intro/issues/5) と [子 Issue #6](https://github.com/kubohiroya/turbowarp-plus-guides-intro/issues/6) に関する検証結果です。手順は[監査ガイド](../docs/guide-audit.md)、各節の根拠は[対応表](../docs/features/feature-map/matrix-audit.md)にあります。

## 何を照合したか

| 対象 | 検証した範囲 |
|---|---|
| [Plus Editor 固定版](https://github.com/kubohiroya/turbowarp-plus-editor/tree/83029e5735c53a6d55008cc2daed8663aa1338cb) | 公開先の build-info.json と固定コミットが一致。Workbench 0.69.0、Guide 0.8.0、ペア 0.1.6、Git 0.38.1。固定版の web 起動設定ではローカル Git と版の復元がともに既定で有効 |
| 依存と接続 | 直接依存29件と間接依存4件、公開サブパス315件、site の読み込み候補202件、テストファイル候補574件。旧 PR #4 の27件の接続候補を公開口・ファイル・シンボルと照合 |
| 固定した GUI とカタログ | GUI の81件のマニフェストで初期値の記載11件を修正。公開カタログ46件の版とリポジトリを照合。環境判定や個人設定後の状態は変わり得る |
| 日英のページ | 15章130節のIDと順序、ガイド内参照、画像構成が一致。HTML 37ページのローカル参照2,509件に欠落なし |
| 画面 | 幅375ピクセル、日英30章分で横のはみ出し、画像の読み込みと代替テキストを検査。第15章のリンク、右矢印、Home、Endを確認。旧版の日英26ページで Enter による移動と言語・節の維持を確認 |
| 画像の来歴 | 本編135ファイルのうち、ペアの開始画面と作品検索を公開版で日英各1枚再撮影し、4枚とも掲載画像とSHA-256が一致。残る131枚は過去版や開発版での撮影。開発版の比較画像 local-media-panes.png は、[当時の撮影記録](https://github.com/kubohiroya/turbowarp-plus-editor/blob/aa8dd82767819607d2917f30952f979236459669/docs/features/images/capture.json#L115-L132)と同時に追加された画像とハッシュが一致。撮影版は f27a349 |
| 公開済み教材の基準 | 入門56単元と専門12講座90単元の公開一覧、単元別146作品と通し版13作品の生成記録を照合。全159作品を実行したという意味ではない |
| バイブコーディング | 生成元、単元一覧、SB3生成記録が一致。ローカルで再生成した画像のハッシュは異なったため、公開先のGIF60本とPNG180枚を取得し、公開先の記録と全件一致を確認。旧版を参照する15単元は旧版経由として別集計 |

公開サブパス315件のうち、136件は Plus Editor の site から参照され、62件は別のパッケージに参照がありました。画像・スタイル・JSONの24件は単独の操作としては対象外です。残る93件の確認先を、ガイドの節57件、ホスト連携17件、ライブラリ12件、ビルド7件に振り分けました。接続の確認候補は[対応表の一覧](../docs/features/feature-map/matrix-audit.md#接続の要確認リスト)にあります。

## どの教材を修正したか

[入門の改訂](https://github.com/kubohiroya/turbowarp-plus-guides-intro/pull/32)で第1、3、16、32、46、55単元を、[ペア講座の改訂](https://github.com/kubohiroya/turbowarp-plus-guides-pair-programming/pull/15)で全6単元を更新し、それぞれの通し版も作り直しました。入門からは122節に直接リンクしています。残る8節は[ペア講座の公開版](https://github.com/kubohiroya/turbowarp-plus-guides-pair-programming/tree/5a329c2856561e1f4f29f12ce473fd19f99b3b08)から参照できます。

旧調査の未参照14節は、現行台本に以下の直接参照がありました。対応済みの箇所に重複リンクを足していません。

| 章 | 参照先の節と入門単元 |
|---|---|
| 画面 | debugger → 34 |
| スプライト | call-graph → 19 |
| ブロック | palette-add-extension → 29、copy-palette-groups → 12 |
| 文書 | vscode → 32 |
| Git | external-changes → 44・55、folder-files → 44、connection-methods → 48、send-review → 50 |
| GitHub | starter → 43、agent → 55、commit-author → 46、push-without-connection → 49、check-project → 50 |

現行版で参照が欠けていた起動時再生とペア作業に加え、旧ガイドに残っていたコードメニュー、重複コード検索、アクターの状態を日英で揃えました。改名とマージ後の再読み込みは、入門にある同じIDの節へ補足をまとめました。

## 実行結果

| 領域 | 検証したこと |
|---|---|
| オフライン検査 | 依存導入から独立したコピーで監査テスト7件、内部リンク、対応表、入門の会話とDSL検査が成功。専門講座のローカル版を指定した照合も成功 |
| 紙芝居 App 4.0.108 | 入門とペアを再生成。DSL検査は各9件、会話検査は入門619ステップ、ペア147ステップ。会話の参照とSB3のハッシュを検査 |
| 公開版とローカル教材の組み合わせ | 公開済み Plus Editor に、変更したSB3だけをテスト用URLから供給。14作品で会話開始と右矢印による進行を確認。ペア6単元でステージに切り替え、黄色いブロックから実行。最初の3単元は5個、後半は6個。第5単元は比較実験のため、最初は6個目が右端からはみ出す |
| 入門55の変更実習 | sb3-toolchain 0.35.3 で展開し、不正なJSONを検査が拒否することを確認。関数呼び出しの個数だけを5から6に変更して検査・再構築。他のブロックや素材が変わらないことを比較。実行すると星のX座標は −160、−100、−40、20、80 に140が加わり、最後は全て消えた |
| ペア 0.1.6 | controller と model の40件、ヘッドレスブラウザー6件。模擬アカウントを使い、フォルダ未接続の案内、アカウントの切替と再接続、本人照合、交代・休憩・再開、代表者、共同作者、送信中の固定とサインアウト、タイムライン、IndexedDBの復元と破損記録の保持を検査 |
| 作品フォルダ 0.24.5 | 選択した37件。スクリプトと素材の変更、書き込み途中、未保存時の比較と破棄、全体の再読み込み、ブラウザー内の保存と復元を検査 |
| Git 0.38.1 | 選択した29件。ブランチ、ローカル履歴、マージ計画、保存とコミット、名義を検査 |
| 共同コミットの実例 | リモートのない検証用 Git リポジトリで、ペアの作業区間から本文を生成。個数と間隔の2ファイルのうち個数だけを記録。Git CLI で作者・コミッターが Moko、共同作者が Pura、両役割に2名、間隔は未記録、Git設定に変更なしと確認。第15章の例に反映 |
| 拡張ローダー 0.19.2 | 選択した25件。実行承認、カタログの信頼、キャッシュの扱い、読み出し時の検証、配布への引き渡しを検査 |
| テスト機能 0.6.4 | 51件。テストの検出、実行準備、ホストと別フレームの境界、JUnit形式の出力を検査 |

## 確認中に見つかったこと

- 第15章を追加する前に教材のリンク検査が新しい参照先の欠落を検出した。章を追加し、両講座の内部リンクを再検査した。
- 会話の再生中はGキーが会話送りに使われる場合があった。会話の「ステージ」を押し、黄色いブロックをクリックする手順に直し、変更前後で確認した。
- 検証中に公開版が d594d54 から e67b00e に変わった。差分検出で Workbench 0.68.0 から 0.69.0 への変更を特定。検索結果の呼び出し・定義、アイコンとサムネイルを確認し、日英の図版を更新した。

## 公開版の検証

- [入門のCI](https://github.com/kubohiroya/turbowarp-plus-guides-intro/actions/runs/50544341568)と[ペア講座のCI](https://github.com/kubohiroya/turbowarp-plus-guides-pair-programming/actions/runs/50544677604)に合格。Pagesから取得した入門64件とペア講座25件の配布ファイルがマージ済みの内容と一致した。
- [日英の機能ガイド](https://kubohiroya.github.io/turbowarp-plus-guides-intro/features/)の15章、計30ページで、幅375ピクセルの表示、画像の読み込み、キーボードによる移動を確認した。[ペア講座](https://kubohiroya.github.io/turbowarp-plus-guides-pair-programming/)の6単元から第15章の12節すべてに参照があり、日英の該当する節を確認できた。
- [Plus EditorのCI](https://github.com/kubohiroya/turbowarp-plus-editor/actions/runs/50544815224)と[Pagesの配信](https://github.com/kubohiroya/turbowarp-plus-editor/actions/runs/50545036897)が成功。[旧ガイド](https://kubohiroya.github.io/turbowarp-plus-editor/features/)の変更ファイル27件が一致し、日英26ページからEnterで同じ言語と節の現行ガイドへ移動できた。
- 公開された入門7作品とペア講座7作品のSB3を取得し、生成記録とハッシュが一致することを確認してから、公開版のPlus Editorで開いた。全14作品で会話の自動開始と右矢印による進行を確認した。入門第55単元とペア講座6単元では練習用ブロックを実行し、星の個数・位置・消える動作も確認した。
- 公開結果に合わせて対応表の固定先を更新した。上流との差分、取得失敗、対応表の構造上の警告はいずれも0件。全130節に教材の直接参照とテストの参照先がある。個々のテストが節の全操作を保証するかは別途確認が必要。

## 残る確認

- 実際のGitHubアカウント2件を使った認証、再接続、書き込み権限、テスト用リポジトリへの送信と失効は、模擬接続の検査と区別する。Desktopのネイティブ画面や外部AIサービスにも今回は接続していない。
- 過去の図版の内容、残る公開口の利用者向け説明の要否、既存英訳の意味は、対応表の候補ごとに確認する。
