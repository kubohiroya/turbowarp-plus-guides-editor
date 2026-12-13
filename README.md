# プラとモコのPlusエディター案内

Scratchユーザー向けに、TurboWarp Plus Editorの操作を読んで試せるガイドです。作者は Hiroya Kubo です。日英の機能ガイド14章と、プラとモコのインタラクティブ紙芝居1作品を管理します。紙芝居の7分野・56章は一つのSB3に収録しています。

会話形式の講座は `docs/talk-lessons/` に生成します。56章を「動機・機能・使い方・補足」に分け、各章に概要と、モコの意図をプラが確認する会話を用意しています。講座画面と実VMへのスプライト追加・選択は `turbowarp-plus-editor-guide` が担当し、このリポジトリは原稿と教材データを持ちます。

この変更はローカル候補です。公開には、講座対応版のGuideを公開し、Editorの依存を固定・配信した後に、この講座データと入口を配信します。既存のGuide 0.2.1では `twPlusLesson` の講座は開きません。

## 読む・試す

- [日本語の機能ガイド](docs/features/index.html) · [English feature guide](docs/features/index.en.html)
- [会話形式の56講座](docs/talk-lessons/index.html)
- [紙芝居の全56章](docs/work/plus-library-index.html) · [紙芝居のSB3](docs/work/plus-library-4.0.sb3)
- [機能索引と利用条件](docs/features/feature-map/index.html)

ガイドをブラウザーで読むには、Node.js 24以上で `npm run preview` を実行し、http://127.0.0.1:8795/features/ を開きます。配布物をそのまま読むだけなら、依存のインストールは不要です。

紙芝居を試すには、SB3をTurboWarp Plus Editorの「ファイル」→「SB3ファイルを開く…」で開きます。実行画面の引出しを表示して緑の旗を押し、分野または「はじめての8章」を選びます。文章やセリフは▼が点滅したらステージをクリックして進めます。Spaceでも進めます。各章は練習を含めて1〜3分が目安です。

[Plus Editorを開く](https://kubohiroya.github.io/turbowarp-plus-editor/editor.html?lang=ja)

## 編集・再生成

操作名、条件、画像は `docs/features/` で更新します。紙芝居の題名・セリフ・練習と対応するガイドの節は `story/plus-library-chapters.txt` にあります。 `story/plus-library.k4.yml` と背景は生成物です。

会話形式の概要・確認質問・モコの回答は `story/lesson-motivations.txt`、紙芝居から会話画面へ移した場合の手順補正は `story/lesson-overrides.json`、検索講座の詳細台本は `story/talk-lessons/keyword-search.json` にあります。`npm run build:talk` で会話、実際の `.sprite3`、索引とSHA-256付きの生成記録を作成します。`npm run check:talk` は56章の構成、参照先と教材資産を照合します。`build:talk` は再生成済みの紙芝居SB3から練習用スプライトを取り出すため、元の練習コードも変えた場合は先に `npm run build` を使います。

ローカルのEditorと教材を別サーバーで配信する場合、講座の索引に `?editor=http://127.0.0.1:8613/editor.html` を付けます。同じオリジンで配信する場合は `?editor=/editor.html` を使えます。講座本文のURLをEditorの `twPlusLesson` に渡し、実操作用の新しいレイアウトも指定します。

とびだすガイドをオンにすると、現在の作品へ練習用・案内役の実スプライトを追加します。作品を別の教材に置き換えません。オフでも練習コードと編集は保持します。会話履歴は講座画面を開いている間の記録で、SB3や永続ストレージには保存しません。

切り戻しはGuideとEditorの依存・接続を直前の対応版へ戻し、教材の原稿・生成処理・生成物を同じ版へ戻します。学習者の作品や作成した練習コードは削除しません。

```sh
npm ci --ignore-scripts
npm run prepare:app
npm run build
```

`prepare:app` は固定した公式AppベースのサイズとSHA-256を照合します。 `build` は公式App 4.0.39のbuilderを使って `docs/work/` にSB3、章の索引、生成記録を出力します。作品で使うGuideは対応Editorの組み込み機能です。

改訂版のクリック・Spaceでの進行とGuideを公開Editorで動作確認しました。[読み進め方の検証](verification/reader-pacing.json)

旧版の全56章の遷移検証と初回移管の記録は [verification/](verification/) にあります。機能ガイドには手順を説明するための小さなSB3サンプルも付属します。

素材のライセンスと由来は [NOTICE.md](NOTICE.md) を参照してください。

## 図版

各章の会話に続いて、エディターの画面例または操作の図解が出ます。画面例の矢印は操作するところを示します。作品検索を使う Guide は、Plus の新レイアウトで検索欄が表示されているときに使えます。案内を先に進めたいときは、ステージの余白をクリックして X キーを押します。

画面例の追加・更新には公開 Editor の Workbench 0.57.1 と Code Views 0.34.1 のキャプチャを使い、コードの貼り付けの説明は Script Transfer 0.3.0 を参照しています。撮影記録は [画面例の出典](story/plus-library-captures.json) にあります。
