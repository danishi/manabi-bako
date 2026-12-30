import { useEffect, useState, type CSSProperties } from 'react';
import { audio } from '../../audio/engine';
import { freshQuestion } from '../../state/fresh';
import { useProgress } from '../../state/progress';
import { GlyphText } from '../../ui/GlyphText';
import { Icon } from '../../ui/Icon';
import { Key } from '../../ui/Key';
import * as lines from './lines';
import { kanjiTags, makeKanjiQuestion } from './question';
import type { TurnProps } from '../types';

/** 絵・読み・漢字をむすびつける。せいかいすると、絵が漢字に「へんしん」する。出題の形は `question.ts` */
export default function Game({ level, turn, hint, locked, api }: TurnProps) {
  const [q] = useState(() => freshQuestion('kanji', () => makeKanjiQuestion(level, turn, useProgress.getState().items), kanjiTags));
  const ask = () => api.ask(lines.ask(q));
  useEffect(() => {
    ask();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // 漢字を見せて答えさせる形では、答えるまで読みを出さない
  const showsChar = q.mode === 'pic' || q.mode === 'yomi';

  return (
    <div className="kanji" data-mode={q.mode}>
      <button className={`morph${locked ? ' is-kanji' : ''}${showsChar ? ' to-pic' : ''}${q.mode === 'ear' ? ' by-ear' : ''}`} aria-label="もういちど きく" onPointerDown={() => { audio.tap(); ask(); }}>
        <span className="morph-pic">{q.target.pic}</span>
        {q.mode === 'ear' ? <span className="morph-ear"><Icon name="speaker" /></span> : null}
        <span className="morph-char"><GlyphText key={String(locked)} text={q.target.char} width={8} draw={locked} /></span>
        {locked || q.mode === 'char' ? <span className="morph-yomi">{q.target.yomi}</span> : null}
      </button>
      <div className={`keys n${q.choices.length}${q.mode === 'yomi' ? ' keys-yomi' : ''}`}>
        {q.choices.map((k) => (
          <Key
            key={k.char}
            ok={k === q.target}
            locked={locked}
            glow={hint >= 2}
            label={k.yomi}
            onPick={(ok, at) => (ok ? api.correct({ ...at, key: k.char, say: lines.yes(k) }) : api.miss({ say: lines.itIs(k) }))}
          >
            {q.mode === 'pic' ? <span className="key-pic">{k.pic}</span> : q.mode === 'yomi' ? <span className="key-yomi" style={{ '--len': k.yomi.length } as CSSProperties}>{k.yomi}</span> : <GlyphText text={k.char} width={7.5} />}
          </Key>
        ))}
      </div>
    </div>
  );
}
