import { useEffect, useState } from 'react';
import { audio } from '../../audio/engine';
import { confusable, kanjiPool, type Kanji } from '../../data/kanji';
import { pickItem } from '../../sim/learn';
import { shuffle } from '../../sim/rng';
import { useProgress } from '../../state/progress';
import { Glyph } from '../../ui/Glyph';
import { Key } from '../../ui/Key';
import type { TurnProps } from '../types';

const recent: string[] = [];
const say = (k: Kanji) => (k.yomi.length === 1 ? `「${k.yomi}」` : k.yomi);

/** 絵と漢字をむすびつける。せいかいすると、絵が漢字に「へんしん」する */
export default function Game({ level, turn, hint, locked, api }: TurnProps) {
  const [q] = useState(() => {
    const pool = kanjiPool(level);
    const target = pickItem(pool, (k) => k.char, useProgress.getState().items, recent);
    recent.push(target.char);
    if (recent.length > 3) recent.shift();
    const others = shuffle(pool.filter((k) => k.char !== target.char && !confusable(k, target))).slice(0, level <= 2 ? 2 : 3);
    // 漢字をえらぶ問題と、絵をえらぶ問題を交互に
    return { target, choices: shuffle([target, ...others]), toPic: turn % 2 === 1 };
  });
  const ask = () => api.ask(q.toPic ? `この かんじは ${say(q.target)}。 えは どれ？` : `${say(q.target)} の かんじは どれ？`);
  useEffect(() => {
    ask();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="kanji">
      <button className={`morph${locked ? ' is-kanji' : ''}${q.toPic ? ' to-pic' : ''}`} aria-label={q.target.yomi} onPointerDown={() => { audio.tap(); ask(); }}>
        <span className="morph-pic">{q.target.pic}</span>
        <span className="morph-char"><Glyph key={String(locked)} char={q.target.char} width={8} draw={locked} /></span>
        <span className="morph-yomi">{q.target.yomi}</span>
      </button>
      <div className={`keys n${q.choices.length}`}>
        {q.choices.map((k) => (
          <Key
            key={k.char}
            ok={k === q.target}
            locked={locked}
            glow={hint >= 2}
            label={k.yomi}
            onPick={(ok, at) => (ok ? api.correct({ ...at, key: k.char, say: `${say(k)}！` }) : api.miss({ say: `それは ${say(k)}` }))}
          >
            {q.toPic ? <span className="key-pic">{k.pic}</span> : <Glyph char={k.char} width={7.5} />}
          </Key>
        ))}
      </div>
    </div>
  );
}
