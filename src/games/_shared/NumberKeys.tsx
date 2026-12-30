import type { CSSProperties } from 'react';
import { Num } from '../../ui/Glyph';
import { Key } from '../../ui/Key';

const COLORS = ['#f0503c', '#ff8f1f', '#1f9d63', '#2e7fe0'];

/** 数をえらぶボタン。数字の下に同じ数の点があるので、数字が読めなくても分かる */
export function NumberKeys({ choices, answer, hint, locked, show, onPick }: {
  choices: number[];
  answer: number;
  hint: number;
  locked: boolean;
  /** false のあいだは画面の下にかくれている */
  show: boolean;
  onPick: (n: number, ok: boolean, at: { x: number; y: number }) => void;
}) {
  return (
    <div className={`number-keys${show ? ' is-up' : ''}`} inert={!show}>
      {choices.map((n, i) => (
        <Key key={n} ok={n === answer} locked={locked || !show} glow={hint >= 2} color={COLORS[i]} label={String(n)} className="key-num" onPick={(ok, at) => onPick(n, ok, at)}>
          <Num n={n} />
          <span className={`dots${n > 10 ? ' many' : ''}`} style={{ '--cols': n > 6 ? 5 : n > 3 ? 3 : Math.max(1, n) } as CSSProperties} aria-hidden>{Array.from({ length: n }, (_, k) => <i key={k} />)}</span>
        </Key>
      ))}
    </div>
  );
}
