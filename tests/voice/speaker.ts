import { readFileSync } from 'node:fs';
import { load, type Speaker } from 'chibi-runtime/tts';
import { load as loadYomi } from 'chibi-runtime/yomi';
import { expect, it } from 'vitest';
import { applyPitch, pitchPlan, unmarked } from '../../src/text/accent';
import { sentencesOf } from '../../src/text/utterances';
import { voiceText } from '../../src/text/voiceText';

/** テストの中で、本物の読み上げモデルを使う */
export async function loadSpeaker(): Promise<Speaker> {
  const gguf = (p: string) => new Uint8Array(readFileSync(`public/voice/${p}`));
  const reader = await loadYomi(gguf('chibi-yomi/chibi-runtime/chibi-yomi-int4.gguf'), { words: false });
  return load(gguf('chibi-tts/chibi-runtime/chibi-tts-int4.gguf'), { reader });
}

/** 遊びと画面の読み上げ文（`lines.ts`）を全部あつめて、文に分ける */
const files = import.meta.glob<{ all: () => string[] }>(['../../src/games/*/lines.ts', '../../src/screens/lines.ts'], { eager: true });
const sentences = () => [...new Set(Object.values(files).flatMap((m) => m.all()).flatMap((l) => sentencesOf(voiceText(l))))];

/** 文の数が多いので、`of` 個のファイルに分けて並列に確かめる */
export function checkAccents(shard: number, of: number) {
  it(`speaks every line with the accent written in it (${shard + 1}/${of})`, async () => {
    const { reader } = await loadSpeaker();
    const all = sentences();
    expect(all.length).toBeGreaterThan(800);
    const bad = all.filter((_, i) => i % of === shard).filter((t) => {
      const plan = pitchPlan(t);
      return !plan || !applyPitch(JSON.parse(reader.read_layer1(unmarked(t).trim())), plan);
    });
    expect(bad).toEqual([]);
  }, 120_000);
}
