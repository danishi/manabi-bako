import { useEffect, useState } from 'react';
import { audio } from '../../audio/engine';
import { choiceCount, kanaPool, type Script } from '../../data/kana';
import { wordsFor, type Word } from '../../data/words';
import { pickItem } from '../../sim/learn';
import { pick, shuffle } from '../../sim/rng';
import { useProgress } from '../../state/progress';
import { Glyph } from '../../ui/Glyph';
import { Icon } from '../../ui/Icon';
import { Key } from '../../ui/Key';
import type { TurnProps } from '../types';

const KEY_COLORS = ['#f0503c', '#2e7fe0', '#1f9d63', '#ff8f1f', '#7b4fd6', '#ff5c9a'];

interface Question {
  target: string;
  choices: string[];
  /** 絵のヒント。ないときは音だけで答える */
  word: Word | null;
}

const recent: string[] = [];

export function makeKanaQuestion(script: Script, level: number): Question {
  const pool = kanaPool(script, level);
  const target = pickItem(pool, (c) => c, useProgress.getState().items, recent);
  recent.push(target);
  if (recent.length > 3) recent.shift();
  const choices = shuffle([target, ...shuffle(pool.filter((c) => c !== target)).slice(0, choiceCount(level) - 1)]);
  const words = wordsFor(target);
  return { target, choices, word: words.length ? pick(words) : null };
}

/** 絵と声を手がかりに、はじめの文字のふうせんをわる */
export function KanaGame({ script, level, hint, locked, api }: TurnProps & { script: Script }) {
  const [q] = useState(() => makeKanaQuestion(script, level));
  useEffect(() => {
    api.ask(q.word ? `${q.word.text} の 「${q.target}」は どれ？` : `「${q.target}」は どれ？`);
    // 問題は 1 回だけ読む
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="kana">
      <div className="kana-prompt">
        {q.word ? (
          <>
            <button className="pic" aria-label={q.word.text} onPointerDown={() => { audio.tap(); api.ask(`${q.word!.text} の 「${q.target}」は どれ？`); }}>{q.word.pic}</button>
            <p className="kana-word" aria-hidden>
              <span className={`kana-blank${locked ? ' is-filled' : ''}`}>{locked ? <Glyph char={q.target} width={10} /> : '？'}</span>
              {[...q.word.text].slice(1).map((c, i) => <span key={i}>{c}</span>)}
            </p>
          </>
        ) : (
          <button className="pic pic-ear" aria-label="もういちど きく" onPointerDown={() => { audio.tap(); api.ask(`「${q.target}」は どれ？`); }}><Icon name="speaker" /></button>
        )}
      </div>
      <div className={`balloons n${q.choices.length}`}>
        {q.choices.map((c, i) => (
          <Key
            key={c}
            className="balloon"
            color={KEY_COLORS[i % KEY_COLORS.length]}
            style={{ animationDelay: `${i * -0.7}s` }}
            ok={c === q.target}
            locked={locked}
            glow={hint >= 2}
            label={c}
            onPick={(ok, at) => {
              if (ok) {
                audio.pop(0.4);
                api.correct({ ...at, key: c, say: q.word ? `${q.word.text} の 「${c}」！` : `「${c}」！` });
              } else api.miss({ say: `それは 「${c}」` });
            }}
          >
            <Glyph char={c} />
          </Key>
        ))}
      </div>
    </div>
  );
}
