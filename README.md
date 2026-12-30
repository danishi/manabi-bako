# まなびばこ（manabi-bako）

3〜4 さいの子ども向けの、もじ・かず・かんじ・パズルのおもちゃばこです。スマホ・iPad のブラウザで遊べます。ホーム画面に追加すると、オフラインでも遊べます。

▶ https://danishi.github.io/manabi-bako/

- 正解の音と絵は、いつも曲の拍にぴったり重なります（音ハメ）。正解するたびに楽器が 1 つずつ増えます。
- 同じ問題が続かないように出し、むずかしさは 1 問ごとに合わせます。
- まちがえても、罰はありません。2 回ちがったら、こたえが光ります。
- ごほうびのシールは楽器になります。集めるほど、鳴らせる音が増えます。
- 広告・課金・外部トラッキングはありません。記録は端末の中だけに保存します。

## ホーム画面に置く（iPad・iPhone）

1. Safari で上の URL を開く
2. 共有ボタン →「ホーム画面に追加」
3. ホーム画面のアイコンから開く（全画面で動きます）

シールなどの記録は、Safari とホーム画面のアプリで別々に保存されます。はじめからホーム画面のアプリで遊ぶのがおすすめです。

## あそび

| 分野 | あそび |
|---|---|
| もじ | ひらがな、カタカナ、なぞりがき、おなじ おと（ひらがなとカタカナのペア） |
| かんじ | かんじ へんしん（絵と漢字） |
| かず | かぞえて ぽん（3D）、つみき けいさん（3D） |
| パズル | かたはめ、えあわせ、つぎは なあに、りったい パズル（3D）、まねっこ リズム（3D） |

遊びは、フォルダを 1 つ足すだけで増やせます。手順は [CLAUDE.md](CLAUDE.md#遊びの足しかた) にあります。

## 開発

```bash
npm ci
npm run dev    # http://localhost:5173/manabi-bako/
npm test
npm run build && npm run e2e
```

`npm run e2e` は WebKit を使います（`npx playwright install webkit`）。インストールずみの Chrome で動かすときは `E2E_CHROME=1 npm run e2e` です。

## ライセンス

このリポジトリのコードは [MIT License](LICENSE) です。ただし、次の 2 つは MIT の対象外で、それぞれ元のライセンスのままです。

| もの | 出どころ | ライセンス |
|---|---|---|
| 書き順データ（`src/data/strokes/strokes.json`） | [KanjiVG](https://kanjivg.tagaini.net/) © Ulrich Apel | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| 読み上げのモデル（`public/voice/`） | [chibi-tts / chibi-yomi](https://huggingface.co/simulacra-inc) | [Apache-2.0](public/voice/LICENSE) |

音楽と効果音は Web Audio で合成しています。絵は SVG と 3D をコードで描き、ことばとシールの絵には端末の絵文字を使っています。

## 免責事項

本ソフトウェアは現状のまま無償で提供し、学習内容の正しさや効果を保証しません。小さなお子さまが遊ぶときは、保護者の方が見守ってください。くわしくは [DISCLAIMER.md](DISCLAIMER.md) をご覧ください。
