import { beforeAll, describe, expect, it } from 'vitest';
import type { Speaker } from 'chibi-runtime/tts';
import { loadSpeaker } from '../../tests/voice/speaker';
import { sentencesOf, utterancesOf } from '../text/utterances';
import { voiceText } from '../text/voiceText';
import { HIRAGANA, kanaPool, toKata } from './kana';
import { COMPOUNDS, KANJI } from './kanji';
import { STROKES } from './strokes';
import { WORDS } from './words';

describe('data', () => {
  it('has strokes for every letter that can be shown', () => {
    for (const c of [...HIRAGANA, ...toKata(HIRAGANA), ...[...KANJI, ...COMPOUNDS].flatMap((k) => [...k.char]), ...'0123456789']) expect(STROKES[c], c).toBeTruthy();
  });
  it('has a word in one script, with a picture', () => {
    for (const w of WORDS) {
      expect(w.text, w.text).toMatch(/^([ぁ-んー]+|[ァ-ヶー]+)$/);
      expect(w.pic.length, w.text).toBeGreaterThan(0);
      // 「シャ」「チョ」は、はじめの音が「シ」「チ」ではない
      expect(w.text[1], w.text).not.toMatch(/[ゃゅょャュョ]/);
    }
    expect(new Set(WORDS.map((w) => w.text)).size).toBe(WORDS.length);
  });
  it('never asks by ear for letters that sound the same as another', () => {
    const pool = kanaPool('hira', 99);
    for (const c of 'をぢづ') expect(pool).not.toContain(c);
  });
});

/** 本物の読み上げモデルで、かな 1 文字が正しい音で読まれるかを確かめる（「は」が「わ」になっていた） */
describe('voice readings', () => {
  let speaker: Speaker;
  beforeAll(async () => {
    speaker = await loadSpeaker();
  });
  const phonemes = (text: string) =>
    sentencesOf(voiceText(text)).flatMap((t) => utterancesOf(speaker, t)).map((u) => u.text).join(' ').replace(/<\w+>/g, '').replace(/([a-zA-Z])[LHF]\b/g, '$1').replace(/\s+/g, '');

  it('says the kana itself, not a particle', () => {
    expect(phonemes('「は」は どれ？')).toMatch(/^hawa/);
    expect(phonemes('「へ」は どれ？')).toMatch(/^hewa/);
    expect(phonemes('それは 「は」')).toMatch(/ha$/);
  });
  it('reads every kana question differently', () => {
    const pool = kanaPool('hira', 99);
    const said = new Map(pool.map((c) => [c, phonemes(`「${c}」は どれ？`)]));
    const dup = pool.filter((c) => pool.some((d) => d !== c && said.get(d) === said.get(c)));
    expect(dup).toEqual([]);
  });
  it('says ハコちゃん, not わこちゃん', () => {
    expect(phonemes('ハコちゃんを とんとん してね！')).toMatch(/^hako/);
  });

  it('reads particles and long sounds as spoken', () => {
    expect(phonemes('やまの かんじは ど＼れ？')).toBe('yamanokaNjiwadore?');
    expect(phonemes('この かんじは やま＼。 え＼は ど＼れ？')).toMatch(/kaNjiwayama_?ewadore\?$/);
    expect(phonemes('に＼ たす さんは ご＼！')).toMatch(/^nitasUsaNwago!$/i);
  });
  it('says いぬ low-high and drops after it', () => {
    const [u] = utterancesOf(speaker, voiceText('いぬ＼は ど＼れ？'));
    expect(u!.text).toContain('iL nF uF wL aL <sp> dF oF rL eL ?');
  });
});
