import { useEffect, useMemo, useRef, useState } from 'react';
import { audio } from '../audio/engine';
import { shuffle } from '../sim/rng';
import { useUi } from '../state/ui';
import { Icon } from './Icon';

const HOLD_MS = 1800;
const KANJI = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

/** 歯車を長押し → 漢数字の順にタップ。大人だけが設定をひらける（mushi-niwa と同じ方式） */
export function SettingsGate() {
  const [progress, setProgress] = useState(0);
  const [quiz, setQuiz] = useState(false);
  const start = useRef<number | null>(null);
  const raf = useRef(0);

  const stop = () => {
    start.current = null;
    cancelAnimationFrame(raf.current);
    setProgress(0);
  };
  const tick = () => {
    if (start.current === null) return;
    const p = Math.min(1, (performance.now() - start.current) / HOLD_MS);
    setProgress(p);
    if (p >= 1) {
      stop();
      setQuiz(true);
    } else raf.current = requestAnimationFrame(tick);
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const C = 2 * Math.PI * 46;
  return (
    <>
      <button
        className="gear"
        aria-label="せってい（おとなのかたは ながおし）"
        data-testid="settings-gate"
        onPointerDown={() => {
          start.current = performance.now();
          raf.current = requestAnimationFrame(tick);
        }}
        onPointerUp={stop}
        onPointerLeave={stop}
        onPointerCancel={stop}
        onClick={(e) => e.detail === 0 && setQuiz(true)}
        onContextMenu={(e) => e.preventDefault()}
      >
        <Icon name="gear" />
        <span>おとなのかた：長押しで設定</span>
        <svg className="hold-ring" viewBox="0 0 100 100" aria-hidden><circle cx="50" cy="50" r="46" strokeDasharray={`${C * progress} ${C}`} /></svg>
      </button>
      {quiz ? <GateQuiz onClose={() => setQuiz(false)} /> : null}
    </>
  );
}

function GateQuiz({ onClose }: { onClose: () => void }) {
  const answer = useMemo(() => shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3), []);
  const [input, setInput] = useState<number[]>([]);
  const press = (n: number) => {
    if (answer[input.length] !== n) {
      audio.miss();
      setInput([]);
      return;
    }
    audio.tap();
    if (input.length + 1 === answer.length) {
      onClose();
      useUi.getState().openSettings(true);
    } else setInput([...input, n]);
  };
  return (
    <div className="modal-back" data-testid="gate-quiz" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <p className="gate-q">保護者の方へ：<strong>{answer.map((n) => KANJI[n]).join('・')}</strong>の順に数字を押してください</p>
        <div className="gate-pad">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <button key={n} className={input.includes(n) ? 'on' : ''} data-testid={`gate-${n}`} onClick={() => press(n)}>{n}</button>)}
        </div>
        <button className="modal-close" aria-label="とじる" onClick={onClose}><Icon name="close" /></button>
      </div>
    </div>
  );
}
