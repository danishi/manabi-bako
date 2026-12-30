import { useEffect, useRef, useState } from 'react';
import { audio } from '../../audio/engine';
import type { Script } from '../../data/kana';
import { spark } from '../../fx/particles';
import { FLAGS } from '../../state/flags';
import { freshQuestion } from '../../state/fresh';
import { useProgress } from '../../state/progress';
import { Glyph } from '../../ui/Glyph';
import { Icon } from '../../ui/Icon';
import { Key } from '../../ui/Key';
import { kanaTags, makeKanaQuestion, type KanaQuestion } from './kanaQuestion';
import { kanaLines } from './lines';
import type { TurnProps } from '../types';

const KEY_COLORS = ['#f0503c', '#2e7fe0', '#1f9d63', '#ff8f1f', '#7b4fd6', '#ff5c9a'];

/** 絵・声・文字をむすびつける。出題の形は `kanaQuestion.ts` */
export function KanaGame({ script, level, turn, hint, locked, api }: TurnProps & { script: Script }) {
  const [q] = useState(() => freshQuestion(script, () => makeKanaQuestion(script, level, turn, useProgress.getState().items), kanaTags));
  const ask = () => api.ask(kanaLines.ask(q));
  useEffect(() => {
    ask();
    // 問題は 1 回だけ読む
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const again = () => {
    audio.tap();
    ask();
  };

  return (
    <div className={`kana kana-${q.mode}`} data-mode={q.mode}>
      {q.mode === 'read' ? <ReadPrompt q={q} onAgain={again} /> : q.mode === 'spell' ? null : <WordPrompt q={q} locked={locked} onAgain={again} />}
      {q.mode === 'spell' ? (
        <Spell q={q} hint={hint} locked={locked} api={api} onAgain={again} />
      ) : q.mode === 'read' ? (
        <div className="keys n4">
          {q.words.map((w) => (
            <Key key={w.text} ok={w === q.word} locked={locked} glow={hint >= 2} label={w.text} onPick={(ok, at) => (ok ? api.correct({ ...at, say: kanaLines.word(w) }) : api.miss({ say: kanaLines.itIsWord(w) }))}>
              <span className="key-pic">{w.pic}</span>
            </Key>
          ))}
        </div>
      ) : (
        <div className={`balloons n${q.letters.length}`}>
          {q.letters.map((c, i) => (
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
                  api.correct({ ...at, key: c, say: kanaLines.yes(q) });
                } else api.miss({ say: kanaLines.itIs(c) });
              }}
            >
              <Glyph char={c} />
            </Key>
          ))}
        </div>
      )}
    </div>
  );
}

function WordPrompt({ q, locked, onAgain }: { q: KanaQuestion; locked: boolean; onAgain: () => void }) {
  if (!q.word)
    return (
      <div className="kana-prompt">
        <button className="pic pic-ear" aria-label="もういちど きく" onPointerDown={onAgain}><Icon name="speaker" /></button>
      </div>
    );
  return (
    <div className="kana-prompt">
      <button className="pic" aria-label={q.word.text} onPointerDown={onAgain}>{q.word.pic}</button>
      <p className="kana-word" aria-hidden>
        {[...q.word.text].map((c, i) => (i === q.blank ? <span key={i} className={`kana-blank${locked ? ' is-filled' : ''}`}>{locked ? <Glyph char={c} width={10} /> : '？'}</span> : <span key={i}>{c}</span>))}
      </p>
    </div>
  );
}

/** 書いてあることばだけを見せる（声は答えを言わない） */
function ReadPrompt({ q, onAgain }: { q: KanaQuestion; onAgain: () => void }) {
  return (
    <button className="read-card" aria-label={q.target} onPointerDown={onAgain}>
      {[...q.target].map((c, i) => <Glyph key={i} char={c} />)}
    </button>
  );
}

/** 文字をじゅんばんにさわって、ことばを作る。1 文字入るごとに音が上がる */
function Spell({ q, hint, locked, api, onAgain }: Pick<TurnProps, 'hint' | 'locked' | 'api'> & { q: KanaQuestion; onAgain: () => void }) {
  const chars = [...q.target];
  const [used, setUsed] = useState<number[]>([]);
  const [bad, setBad] = useState(-1);
  const done = useRef<number[]>([]);
  const next = chars[used.length];
  const glowAt = hint >= 2 ? q.letters.findIndex((c, i) => c === next && !used.includes(i)) : -1;

  const press = (i: number, el: HTMLElement) => {
    if (locked || done.current.includes(i) || done.current.length === chars.length) return;
    if (q.letters[i] !== chars[done.current.length]) {
      audio.tap();
      setBad(i);
      window.setTimeout(() => setBad(-1), 400);
      api.miss(q.letters[i] === 'ー' || /[っゃゅょッャュョ]/.test(q.letters[i]!) ? undefined : { say: kanaLines.itIs(q.letters[i]!) });
      return;
    }
    done.current = [...done.current, i];
    setUsed(done.current);
    audio.scale([0, 2, 4, 5, 7, 9, 11][done.current.length - 1] ?? 7);
    const r = el.getBoundingClientRect();
    const at = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    spark(at.x, at.y);
    if (done.current.length === chars.length) api.correct({ ...at, say: kanaLines.word(q.word!) });
  };

  return (
    <>
      <div className="kana-prompt">
        <button className="pic" aria-label={q.target} onPointerDown={onAgain}>{q.word!.pic}</button>
        <div className="spell-slots">
          {chars.map((c, i) => <span key={i} className={i < used.length ? 'on' : i === used.length ? 'now' : ''}>{i < used.length ? <Glyph char={c} width={10} /> : null}</span>)}
        </div>
      </div>
      <div className={`tiles n${q.letters.length}`} data-testid="tiles">
        {q.letters.map((c, i) => (
          <button
            key={i}
            className={`tile${used.includes(i) ? ' is-used' : ''}${bad === i ? ' is-bad' : ''}${glowAt === i ? ' key-glow' : ''}`}
            aria-label={c}
            data-testid="tile"
            data-ok={FLAGS.e2e ? c === next && !used.includes(i) : undefined}
            style={{ background: KEY_COLORS[i % KEY_COLORS.length] }}
            onPointerDown={(e) => press(i, e.currentTarget)}
            onClick={(e) => e.detail === 0 && press(i, e.currentTarget)}
          >
            <Glyph char={c} />
          </button>
        ))}
      </div>
    </>
  );
}
