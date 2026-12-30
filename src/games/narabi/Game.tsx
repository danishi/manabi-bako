import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { audio } from '../../audio/engine';
import { shuffle } from '../../sim/rng';
import { Key } from '../../ui/Key';
import { ASK } from './lines';
import type { TurnProps } from '../types';
import { makePattern } from './pattern';

const SETS = [['🍎', '🍌', '🍇'], ['🐶', '🐱', '🐰'], ['🚗', '🚌', '🚲'], ['⭐', '🌙', '☀️'], ['🍓', '🍋', '🥝'], ['🐸', '🐥', '🐷']];
/** 種類ごとの音の高さ。ならびがメロディに聞こえるので、耳でも決まりが分かる */
const TONES = [0, 4, 7];

export default function Game({ level, hint, locked, api }: TurnProps) {
  const [q] = useState(() => ({ ...makePattern(level), pics: shuffle(SETS[Math.floor(Math.random() * SETS.length)]!) }));
  const [lit, setLit] = useState(-1);
  const cancels = useRef<(() => void)[]>([]);

  /** 左から順に、拍に合わせて鳴らす */
  const play = useCallback(() => {
    cancels.current.forEach((c) => c());
    const t0 = audio.gridTime(4);
    const step = audio.step16 * 2;
    cancels.current = [
      ...q.shown.map((k, i) => {
        audio.scale(TONES[k]!, 'marimba', t0 + i * step);
        return audio.at(t0 + i * step, () => setLit(i));
      }),
      audio.at(t0 + q.shown.length * step, () => setLit(q.shown.length)),
    ];
  }, [q]);

  useEffect(() => {
    const again = () => {
      api.ask(ASK, again);
      play();
    };
    again();
    return () => cancels.current.forEach((c) => c());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="narabi">
      <button className="train" style={{ '--n': q.shown.length > 5 ? Math.ceil((q.shown.length + 1) / 2) : q.shown.length + 1 } as CSSProperties} aria-label="ならびを もういちど きく" onPointerDown={play}>
        {q.shown.map((k, i) => (
          <span key={i} className={`car${lit === i ? ' is-lit' : ''}`}>{q.pics[k]}</span>
        ))}
        <span className={`car car-next${locked ? ' is-filled' : ''}${lit === q.shown.length ? ' is-lit' : ''}`}>{locked ? q.pics[q.answer] : '？'}</span>
      </button>
      <div className={`keys n${q.choices.length}`}>
        {q.choices.map((k) => (
          <Key key={k} ok={k === q.answer} locked={locked} glow={hint >= 2} label={q.pics[k]} onPick={(ok, at) => {
            audio.scale(TONES[k]!);
            if (ok) api.correct(at);
            else {
              api.miss();
              play();
            }
          }}>
            <span className="key-pic">{q.pics[k]}</span>
          </Key>
        ))}
      </div>
    </div>
  );
}
