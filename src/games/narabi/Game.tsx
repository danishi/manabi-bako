import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { audio } from '../../audio/engine';
import { int, shuffle } from '../../sim/rng';
import { freshQuestion } from '../../state/fresh';
import { Num } from '../../ui/Glyph';
import { Key } from '../../ui/Key';
import { ASK, ASK_MIDDLE } from './lines';
import type { TurnProps } from '../types';
import { makePattern, patternTags } from './pattern';

const SETS = [
  ['🍎', '🍌', '🍇', '🍊'], ['🐶', '🐱', '🐰', '🐻'], ['🚗', '🚌', '🚲', '🚂'], ['⭐', '🌙', '☀️', '⛄'], ['🍓', '🍋', '🥝', '🍑'], ['🐸', '🐥', '🐷', '🐼'],
  ['🌷', '🌻', '🍀', '🍄'], ['🍩', '🍦', '🍪', '🍰'], ['⚽', '🏀', '🎾', '🎈'], ['🐙', '🐟', '🦀', '🐢'], ['🔴', '🔵', '🟡', '🟢'], ['🚀', '✈️', '🚁', '⛵'],
];
/** 種類ごとの音の高さ。ならびがメロディに聞こえるので、耳でも決まりが分かる */
const TONES = [0, 4, 7, 9];

/** 決まりを見つけて、あいているところをうめる。絵のくりかえしと、数のならび */
export default function Game({ level, hint, locked, api }: TurnProps) {
  const [q] = useState(() => {
    const { set, ...p } = freshQuestion('narabi', () => ({ ...makePattern(level), set: int(0, SETS.length - 1) }), (x) => patternTags(x, x.set));
    return { ...p, pics: shuffle(SETS[set]!) };
  });
  const [lit, setLit] = useState(-1);
  const cancels = useRef<(() => void)[]>([]);
  const tone = (v: number) => (q.kind === 'num' ? v - 1 : TONES[v]!);
  const show = (v: number) => (q.kind === 'num' ? <span className="car-num"><Num n={v} /></span> : q.pics[v]);

  /** 左から順に、拍に合わせて鳴らす（あいているところは音もあく） */
  const play = useCallback(() => {
    cancels.current.forEach((c) => c());
    const t0 = audio.gridTime(4);
    const step = audio.step16 * 2;
    cancels.current = [
      ...q.seq.map((v, i) => {
        if (i !== q.blank) audio.scale(q.kind === 'num' ? v - 1 : TONES[v]!, 'marimba', t0 + i * step);
        return audio.at(t0 + i * step, () => setLit(i));
      }),
      audio.at(t0 + q.seq.length * step, () => setLit(q.blank)),
    ];
  }, [q]);

  useEffect(() => {
    const again = () => {
      api.ask(q.blank === q.seq.length - 1 ? ASK : ASK_MIDDLE, again);
      play();
    };
    again();
    return () => cancels.current.forEach((c) => c());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const answer = q.seq[q.blank]!;
  return (
    <div className="narabi">
      <button className="train" style={{ '--n': q.seq.length > 6 ? Math.ceil(q.seq.length / 2) : q.seq.length } as CSSProperties} aria-label="ならびを もういちど きく" onPointerDown={play}>
        {q.seq.map((v, i) =>
          i === q.blank ? (
            <span key={i} className={`car car-next${locked ? ' is-filled' : ''}${lit === i ? ' is-lit' : ''}`}>{locked ? show(answer) : '？'}</span>
          ) : (
            <span key={i} className={`car${lit === i ? ' is-lit' : ''}`}>{show(v)}</span>
          ),
        )}
      </button>
      <div className={`keys n${q.choices.length}`}>
        {q.choices.map((v) => (
          <Key key={v} ok={v === answer} locked={locked} glow={hint >= 2} label={q.kind === 'num' ? String(v) : q.pics[v]} onPick={(ok, at) => {
            audio.scale(tone(v));
            if (ok) api.correct(at);
            else {
              api.miss();
              play();
            }
          }}>
            {q.kind === 'num' ? <Num n={v} /> : <span className="key-pic">{q.pics[v]}</span>}
          </Key>
        ))}
      </div>
    </div>
  );
}
