// KanjiVG（https://kanjivg.tagaini.net/ CC BY-SA 3.0, © Ulrich Apel）から、つかう 文字の 書き順だけを 取りだして
// src/data/strokes/strokes.json を 作る。文字を 足した ときに `npm run strokes` で 作りなおす（ネットが いる）。
import { mkdirSync, writeFileSync } from 'node:fs';

const KVG_REV = 'master';
const HIRA = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをんがぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽ';
const KATA = [...HIRA].map((c) => String.fromCodePoint(c.codePointAt(0) + 0x60)).join('');
// 小さい字と のばす音（ことばを つづる問題で使う）
const SMALL = 'っゃゅょッャュョー';
const KANJI = '山川月日木火水田口目手耳足人犬虫魚鳥花雨車石竹貝一二三上下大小中空星雪馬牛雲本米糸肉羊電風船飛行機話時計地球自転形紙野';
const chars = [...new Set([...HIRA, ...KATA, ...SMALL, ...KANJI, ...'0123456789'])];

const out = {};
const queue = [...chars];
async function work() {
  for (let c = queue.shift(); c; c = queue.shift()) {
    const code = c.codePointAt(0).toString(16).padStart(5, '0');
    const res = await fetch(`https://raw.githubusercontent.com/KanjiVG/kanjivg/${KVG_REV}/kanji/${code}.svg`);
    if (!res.ok) throw new Error(`${c} ${code}: ${res.status}`);
    const svg = await res.text();
    const d = [...svg.matchAll(/<path [^>]*\bd="([^"]+)"/g)].map((m) => m[1]);
    if (!d.length) throw new Error(`${c}: no strokes`);
    out[c] = d;
  }
}
await Promise.all(Array.from({ length: 12 }, work));
mkdirSync('src/data/strokes', { recursive: true });
writeFileSync('src/data/strokes/strokes.json', `{\n${chars.map((c) => `${JSON.stringify(c)}: ${JSON.stringify(out[c])}`).join(',\n')}\n}\n`);
console.log(chars.length, 'chars');
