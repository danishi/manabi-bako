# 読み上げのモデル（chibi-tts / chibi-yomi）

まなびばこの読み上げは [chibi-runtime](https://github.com/simulacra-inc/chibi-runtime)（npm `chibi-runtime`）で、ブラウザの中だけで合成する。
外部に通信しないよう、モデルはこのリポジトリといっしょに配る（`src/text/tts.worker.ts` が `base` にこのフォルダを渡す）。

| ファイル | 出どころ | ライセンス |
|---|---|---|
| `chibi-tts/chibi-runtime/chibi-tts-int4.gguf` | [simulacra-inc/chibi-tts](https://huggingface.co/simulacra-inc/chibi-tts) revision `dbf18c4be44f3f77beb3187d861aacb60336462f` | Apache-2.0 |
| `chibi-yomi/chibi-runtime/chibi-yomi-int4.gguf` | [simulacra-inc/chibi-yomi](https://huggingface.co/simulacra-inc/chibi-yomi) revision `d76d99c3c193db5bdd3086cb1723e80fb70749fd` | Apache-2.0 |
| `chibi-yomi/words.tsv` | 同上（英単語の読みの辞書） | Apache-2.0 |

`chibi-runtime` は catalog の大きさと SHA-256 で中身を確かめるので、バージョンを上げるときは
`node_modules/chibi-runtime/js/catalog.mjs` の revision のファイルに入れかえる。ライセンス全文は `LICENSE`。
