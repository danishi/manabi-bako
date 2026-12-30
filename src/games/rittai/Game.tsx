import { useCallback, useEffect, useRef, useState } from 'react';
import { audio } from '../../audio/engine';
import { spark } from '../../fx/particles';
import { freshQuestion } from '../../state/fresh';
import { useScene3D } from '../../three/tunnel';
import { Key } from '../../ui/Key';
import { NumberKeys } from '../_shared/NumberKeys';
import type { TurnProps } from '../types';
import * as lines from './lines';
import { makeSolid, solidTags } from './question';
import { FLIGHT, SolidScene, type Placed, type Tried } from './scene';
import { shapeKey, turnY, type Cell } from './solid';

/** 立体パズル。つみきをえらんで（まわして）はめると、家や車ができあがる。出題の形は `question.ts` */
export default function Game({ level, turn, hint, locked, api }: TurnProps) {
  const [q] = useState(() => freshQuestion('rittai', () => makeSolid(level, turn), solidTags));
  const [placed, setPlaced] = useState<Placed[]>([]);
  const [spins, setSpins] = useState(0);
  const now = useRef({ step: 0, spins: 0 });
  const cancels = useRef<(() => void)[]>([]);
  const goals = q.mode === 'same' ? 1 : q.slots.length;

  useEffect(() => {
    api.ask(lines.ask(q.mode));
    const list = cancels.current;
    return () => list.forEach((c) => c());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** つみきをはめてみる。はまったら true（つみきが飛んでいって、着いた瞬間に音と絵がそろう） */
  const attempt = useCallback(
    (i: number, tried: Tried): boolean => {
      const { step } = now.current;
      if (step >= goals) return false;
      const piece = q.trays[step]![i]!;
      const ok = q.mode === 'turn' ? shapeKey(turnY(piece.cells, now.current.spins)) === shapeKey(q.slots[step]!) : piece.ok;
      if (!ok) {
        api.miss({ say: q.mode === 'turn' ? lines.TURN_IT : lines.LOOK_AGAIN });
        return false;
      }
      now.current = { step: step + 1, spins: 0 };
      setSpins(0);
      const last = step + 1 === goals;
      if (q.mode === 'same') {
        api.correct({ x: tried.x, y: tried.y, say: lines.SAME });
        return true;
      }
      const time = audio.now() + FLIGHT;
      setPlaced((p) => [...p, { from: tried.from, size: tried.size, time }]);
      audio.whoosh();
      cancels.current.push(
        audio.at(time, () => {
          const { x, y } = tried.goal();
          audio.snap();
          if (last) api.correct({ x, y, say: lines.built(q.model!) });
          else spark(x, y);
        }),
      );
      return true;
    },
    [api, q, goals],
  );
  const rotate = useCallback(() => {
    now.current.spins++;
    setSpins(now.current.spins);
    audio.scale([0, 2, 4, 7][now.current.spins % 4]!, 'marimba');
  }, []);

  useScene3D(<SolidScene q={q} placed={placed} spins={spins} hint={hint} locked={locked} attempt={attempt} rotate={rotate} />);
  return (
    <>
      <div className="solid-dots" data-testid="solid" data-mode={q.mode} data-step={placed.length} aria-hidden>
        {q.slots.map((_, i) => <i key={i} className={i < placed.length ? 'on' : ''} />)}
      </div>
      {q.mode === 'count' ? (
        <NumberKeys choices={q.numbers} answer={q.shown.length} hint={hint} locked={locked} show onPick={(n, ok, at) => (ok ? api.correct({ ...at, say: lines.count(n) }) : api.miss({ say: lines.itIs(n) }))} />
      ) : null}
      {q.mode === 'view' ? (
        <div className={`keys solid-views n${q.views.length}`}>
          {q.views.map((v, i) => (
            <Key key={i} ok={v.ok} locked={locked} glow={hint >= 2} onPick={(ok, at) => (ok ? api.correct({ ...at, say: lines.SAME }) : api.miss({ say: lines.LOOK_AGAIN }))}>
              <TopView cells={v.cells} />
            </Key>
          ))}
        </div>
      ) : null}
    </>
  );
}

/** 上から見た形（手前が下） */
function TopView({ cells }: { cells: readonly Cell[] }) {
  const w = Math.max(...cells.map((c) => c[0])) + 1;
  const h = Math.max(...cells.map((c) => c[2])) + 1;
  // どの形も、1 マスの大きさをそろえる
  return (
    <svg viewBox={`${w / 2 - 1.6} ${h / 2 - 1.6} 3.2 3.2`} className="top-view">
      {cells.map((c) => (
        <g key={c.join()}>
          <rect x={c[0] + 0.03} y={c[2] + 0.03} width="0.94" height="0.94" rx="0.14" fill="#2163b8" />
          <rect x={c[0] + 0.1} y={c[2] + 0.1} width="0.8" height="0.8" rx="0.1" fill="#4b9bf0" />
        </g>
      ))}
    </svg>
  );
}
