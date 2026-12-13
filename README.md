# プラとモコのPlusエディター案内

56単元すべてを、既存の紙芝居DSL 4で記述しています。[講座一覧](docs/talk-lessons/index.html)から単元を選ぶと、Plus Editorに編集できる台本が表示され、会話が始まります。▼が点滅したらステージをクリックするかSpaceキーで進めます。プラとモコは同じ位置に並び、台本の隣にあるスプライトのタブで練習できます。台本やコードを編集中は、ステージのクリックで会話を進めてください。実操作が必要な場面は、Spaceや矢印キーでは先へ進みません。

[機能ガイド](docs/features/)と[専門11講座](docs/talk-lessons/specialists.html)も参照できます。

## 台本を編集する

正本は [story/lessons/](story/lessons/) の各 `.k4.yml` です。例は [lessons/chapter_01.k4.yml](story/lessons/chapter_01.k4.yml) です。`variables.title`、`variables.summary`、4場面の `Pura.say` / `Moko.say` を編集します。会話は「動機 → 機能 → 使い方 → 補足」の順です。セリフの追加は台本だけで行えます。各セリフに重複しない `stableId` を付け、`waitFor: advance` を指定します。

同名の `.presentation.json` は、会話画面用の配置・スタンプ・参照先と実操作待ちの接続情報です。セリフや会話の順序は持ちません。[story/course.json](story/course.json) は単元の一覧と順序を持ちます。以前の `story/lesson.ts`、`story/talk-lessons.json`、章一覧テキスト等は移行前の比較資料で、現在のビルドは読みません。

作品内でも台本を直接編集・検証・適用できます。ファイルメニューからSB3を保存すると編集した台本が作品内に保存され、再び開いたときも台本から表示します。作品内の変更がリポジトリへ自動反映されることはありません。

## 生成物と依存

- `docs/work/<単元ID>-4.0.sb3`：単元ごとの台本・プラ・モコ・実際の練習コードを同梱。
- `docs/work/plus-library-4.0.sb3`：従来のURLを保つ通し再生版。全単元の会話を一つの編集可能な台本にまとめています。
- `docs/talk-lessons/*.json`：同じDSLから生成する会話ガイド。スクロール履歴と「とびだすガイド」はEditor Guideの共通UIを使います。
- `docs/work/dsl-build-manifest.json`：台本・Appランタイム・SB3のSHA-256と、発話数・実操作待ちを記録。

会話用のLibrarySlot・選択ボタン・▼専用スプライトは使いません。作品のステージに残るメッセージ受信処理は、実際のEditor操作を待つための接続です。練習用スプライトのイベント・変数・関数は教材として保持しています。通し版では各練習のメッセージを分離します。通し版で練習する際は、対象スプライトのコードのかたまりをクリックして個別に実行してください。キーを押すと同じキーを使う複数単元の練習が動くため、単元ごとの作品を使う方法も選べます。

```sh
npm ci --ignore-scripts
npm run prepare:app
npm run build:talk
npm run check:talk
npm run build:dsl
npm run check:dsl
```

公式Appベースは `app-release.json` で固定し、公開成果物のサイズとSHA-256を照合します。依存するnpmパッケージも同じ版に固定します。自動開始と標準▼には `direct-story-start-v1` を持つAppランタイムを使用します。生成済みSB3はランタイムと編集可能な台本を内蔵しているため、ローカルAppソースを参照せず再生できます。

`npm run build` は会話データと全SB3を順に生成します。会話文や表示の実装をEditor本体へ追加していません。講座はこのリポジトリ、台本の実行・自動開始・▼は既存のKamishibai App、実操作の案内は既存のEditor Guideが所有します。

## 検証と切り戻し

`check:talk` は各単元の4区分、実際の練習コード、画像と参照先を検査します。`check:dsl` は編集・発話の追加、場面の接続、実操作待ち、保存された台本、起動設定、全SB3の構造とハッシュを検査します。ブラウザー検証はヘッドレスで行います。会話を進める操作は、練習の成功や実操作の完了を意味しません。実操作待ちを中断した場合は紙芝居も停止します。

切り戻しは、このリポジトリの台本・生成処理・生成物を移行前の同じコミットへ戻します。保存済みの学習者の作品は変更しません。自動開始だけを解除する場合は、SB3のApp設定 `application.startup: story` を外すと従来のタイトル画面から開始します。

作業範囲は [Intro #5](https://github.com/kubohiroya/turbowarp-plus-guides-intro/issues/5) の講座整備に対応します。[素材とライセンス](NOTICE.md)も参照してください。

[DSL移行の検証記録](verification/dsl-20261213.json)と[画面構成に合わせた文言変更](verification/dsl-wording-changes-20261213.json)を参照できます。
