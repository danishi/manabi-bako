import { useEffect, useRef, useState } from 'react';
import { audio } from '../../audio/engine';
import { kanaPool, toKata } from '../../data/kana';
import { spark } from '../../fx/particles';
import { shuffle } from '../../sim/rng';
import { FLAGS } from '../../state/flags';
import { Glyph } from '../../ui/Glyph';
import { kanaLines } from '../_shared/lines';
import * as lines from './lines';
import type { TurnProps } from '../types';

const COLORS = ['#f0503c', '#2e7fe0', '#1f9d63', '#ff8f1f'];

/** ひらがなとカタカナの、おなじ音どうしをくっつける */
export default function Game({ level, hint, locked, api }: TurnProps) {
  const [q] = useState(() => {
    // へ と ヘ は形が同じなので出さない
    const set = shuffle(kanaPool('hira', level).filter((c) => c !== 'へ')).slice(0, level <= 2 ? 2 : level <= 5 ? 3 : 4);
    return { hira: set, kata: shuffle(set) };
  });
  const [sel, setSel] = useState<string | null>(null);
  const [done, setDone] = useState<string[]>([]);
  const [bad, setBad] = useState('');
  const lock = useRef(false);

  useEffect(() => {
    api.ask(lines.ASK);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const press = (c: string, kata: boolean, el: HTMLElement) => {
    if (locked || lock.current || done.includes(c)) return;
    const id = kata ? toKata(c) : c;
    audio.tap();
    setBad('');
    const other = sel && [...sel][0]!;
    const selKata = sel ? sel !== toHira(sel) : false;
    if (!sel || selKata === kata) {
      setSel(id);
      api.ask(lines.askPair(c));
      return;
    }
    if (toHira(other!) !== c) {
      setBad(id);
      api.miss({ say: kanaLines.itIs(c) });
      return;
    }
    const r = el.getBoundingClientRect();
    const at = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    const next = [...done, c];
    setDone(next);
    setSel(null);
    if (next.length === q.hira.length) {
      lock.current = true;
      api.correct({ ...at, say: lines.DONE });
    } else {
      audio.snap();
      spark(at.x, at.y);
      api.ask(lines.joined(c));
    }
  };

  const card = (c: string, kata: boolean) => {
    const id = kata ? toKata(c) : c;
    const i = done.indexOf(c);
    const want = sel !== null && (sel !== toHira(sel)) !== kata && toHira(sel) === c;
    return (
      <button
        key={id}
        className={`card${sel === id ? ' is-sel' : ''}${i >= 0 ? ' is-done' : ''}${bad === id ? ' is-bad' : ''}${hint >= 2 && want ? ' key-glow' : ''}`}
        style={i >= 0 ? { background: COLORS[q.hira.indexOf(c)] } : undefined}
        aria-label={id}
        data-testid={kata ? 'kata' : 'hira'}
        data-pair={FLAGS.e2e ? c : undefined}
        onPointerDown={(e) => press(c, kata, e.currentTarget)}
        onClick={(e) => e.detail === 0 && press(c, kata, e.currentTarget)}
      >
        <Glyph char={id} />
      </button>
    );
  };

  return (
    <div className="pairs">
      <div className="pair-row">{q.hira.map((c) => card(c, false))}</div>
      <div className="pair-mid" aria-hidden>♪</div>
      <div className="pair-row">{q.kata.map((c) => card(c, true))}</div>
    </div>
  );
}

const toHira = (s: string) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCodePoint(c.codePointAt(0)! - 0x60));
