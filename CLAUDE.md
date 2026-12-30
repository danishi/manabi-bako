# まなびばこ（manabi-bako）

3〜4 さいの子ども向けの学習ゲーム集。思いついた遊びを後から足していく「入れもの」として作る。スマホ・iPad での体験を最優先にする。
構成は [mushi-niwa](https://github.com/danishi/mushi-niwa) にならう。公開先: https://danishi.github.io/manabi-bako/

## コマンド

| コマンド | 内容 |
|---|---|
| `npm run dev` | 開発サーバー。`?e2e` でテスト用フック `window.__manabi`（ストアと音）・`window.__stage`（three のシーン）、`?lite` で影なしの軽い 3D |
| `npm run build` | 型チェック＋本番ビルド |
| `npm test` | Vitest（ロジックと、本物の読み上げモデルでの読みの確認） |
| `npm run e2e` | Playwright（WebKit。iPhone 16 縦と、`@wide` だけ iPad 横）。先に build が必要。`E2E_CHROME=1` で手元の Chrome を使う |
| `npm run strokes` | 書き順データを KanjiVG から作りなおす（文字を足したとき。`scripts/gen-strokes.mjs` の一覧に足す） |
| `npm run icons` | `public/favicon.svg` から PWA のアイコンを作りなおす |
| `node scripts/shots.mjs <出力先> [縦\|横\|小] [id…]` | 見た目の確認用のスクリーンショット（`vite preview --port 4174` が先。`LEVEL=4` でむずかしさ、id に `reward` でごほうび） |

変更は PR を作らず、main に直接 push する（ユーザー判断）。
完了の条件: `npm run build`・`npm test`・`npm run e2e` がすべて通ること。main への push で、テストのあと GitHub Pages に自動で公開される。

## 遊びの足しかた

1. `src/games/<id>/index.tsx` で `GameDef`（`src/games/types.ts`）を default export する。`registry.ts` が自動で集めるので、ホームのマスが 1 つ増える（ほかのファイルはさわらない）。
2. 本体は `src/games/<id>/Game.tsx` に default export し、`load: () => import('./Game')` で渡す。**1 問ぶんだけ**を書く（問題ごとに作りなおされる）。
   - 出題: `useEffect` で 1 回だけ `api.ask('…')`（読み上げ。もういちど聞くボタンと、放置したときの声かけにも使われる）
   - 正解: `api.correct({ x, y, key, say })`。演出・音・つぎの問題・ごほうびは `GameFrame` がやる。`key` を渡すと、おぼえぐあいを記録する（`pickItem` で苦手なものがよく出る）
   - ちがい: `api.miss({ say })`
   - `hint` が 2 以上なら、こたえを光らせる。`level` は 1〜`maxLevel`
3. `view` は遊びごとに選ぶ（ユーザー判断）。文字や絵を読む・はこぶ遊びは `'2d'`（DOM / SVG）、数える・積む・動きを見る遊びは `'3d'`。
   - 3D は `useScene3D(<Scene />)`（`src/three/tunnel.ts`）で常駐の Canvas に中身を送り、ボタンは DOM で手前に重ねる。部品は `src/three/kit.tsx`。
4. ルール（問題の作りかた）は純ロジックに分け、Vitest で「答えが必ず 1 つ」を確かめる。`tests/e2e/play.spec.ts` に 1 本足す。

共通の部品: `Key`（つみきのボタン）、`NumberKeys`（数をえらぶ）、`DragBoard`（はこんではめる）、`Glyph`（書き順の線で描く文字）。

## 設計方針

- **3〜4 さいがひとりで遊べる**: 文字が読めなくても、声と絵で分かるようにする。操作はタップと、かんたんなドラッグだけ。判定は甘くする（近くで吸いつく、なぞりは線から 17/109 まで）。
- **罰を与えない**: 時間切れ・減点・ゲームオーバーは作らない。まちがえても楽器は減らない。
- **飽きさせない工夫**（ユーザー要望）:
  - 音ハメ: 曲は 16 分のマス目で進む（`src/audio/song.ts`）。さわった瞬間の音はすぐ鳴らし、正解のリズムは `audio.gridTime()` で次の 8 分に置く。絵は `audio.at(時刻, …)` で同じ瞬間に出す。**音と絵を別々のタイマーで動かさない**。
  - 効果音はすべて今の調・和音の音を使う（`tap`・`scale`・`rewardHit`）。でたらめに押しても音楽になる。
  - 正解するたびに楽器の層が増える（`LAYERS`）。演出は 9 種類をふくろから出し、つづけて同じものは出ない。
  - ごほうびは、はこちゃんを 3 回たたくとシールが 1 まい。まだ持っていないものが必ず出る（はずれは作らない）。シールちょうでは、シールが楽器になる。
  - 「つぎの あそび」は、ちがう分野でいちばん遊んでいないものをすすめる。
- **遊びすぎない工夫**: 15 分（設定で変更できる）でひとやすみをすすめる。
- **読み上げ**: かな 1 文字は `「は」` と書く（`voiceText.ts` がカタカナにする。ひらがなのままだと助詞の「わ」「え」と読む）。はこちゃんも、声に渡すときは「ハコちゃん」。同じ音の「を・ぢ・づ」は聞きとりの問題に出さない。
- **指の扱い**: `isPrimary` で絞らない（端末を親指で押さえて持つと、もう片方の手のタップが無視される）。ドラッグは `pointerId` で 1 本の指だけを追う。
- **Canvas は 1 つだけ**: 3D の遊びをはじめて開いたときに作り、あとはかくすだけ（iOS で WebGL を何度も作ると落ちる）。2D の遊びだけなら three.js は読みこまない。
- **色は分野を表す**: もじ＝赤、かず＝青、かんじ＝緑、パズル＝紫（`CATEGORY_COLOR`）。
- **外部に通信しない**: 広告・解析・外部フォントなし。外部へのリンクは大人向けの設定（長押し＋漢数字）の中だけ。
- **光の点滅に注意**: 画面全体を明滅させない。`prefers-reduced-motion` では演出を小さくする。
- 言葉・漢字・絵を足すときは `src/data/`。書き順のない文字は `npm run strokes` で足す（テストが知らせる）。
