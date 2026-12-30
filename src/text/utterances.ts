import type { Speaker, Utterance } from 'chibi-runtime/tts';
import { applyPitch, pitchPlan, unmarked, type Layer } from './accent';

/** chibi-runtime の型には出ていないが、読みと高さを別々に渡せる入口 */
type Frontend = { fromLayer1(symbols: string[], pitch: number[], pitchValues: number): { ids: number[]; stress: number[]; symbols: string[] } | null };
type Inner = Speaker & { frontend: Frontend; pitchValues: number };

/** 1 文を、書いてあるアクセントで読む形にする。印を当てはめられない文（漢字まじりなど）は、部品の推測で読む */
export function utterancesOf(speaker: Speaker, sentence: string): Utterance[] {
  const s = speaker as Inner;
  const plain = unmarked(sentence);
  const plan = pitchPlan(sentence);
  if (plan) {
    const layer = applyPitch(JSON.parse(s.reader.read_layer1(plain.trim())) as Layer, plan);
    const u = layer && s.frontend.fromLayer1(layer.symbols, layer.pitch, s.pitchValues);
    if (u && u.ids.length <= s.synthesizer.max_tokens() - 12) return [{ ids: u.ids, stress: u.stress, text: u.symbols.map((x, i) => x + ['', 'L', 'H', 'F'][u.stress[i]!]).join(' ') }];
  }
  return speaker.utterances(plain);
}

/** 文のおわり（。！？…）で区切る */
export function sentencesOf(text: string): string[] {
  return (text.match(/[^。．！？!?…\n]+[。．！？!?…]*/g) ?? []).map((s) => s.trim()).filter((s) => /[\p{L}\p{N}]/u.test(s));
}
