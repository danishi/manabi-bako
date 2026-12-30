import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { audio } from '../audio/engine';
import { celebrate } from '../fx/celebrate';
import { fireworkAt } from '../fx/particles';
import { climb, levelRange } from '../sim/learn';
import { pick } from '../sim/rng';
import { PRAISE } from '../screens/lines';
import { RewardBox } from '../screens/RewardBox';
import { FLAGS } from '../state/flags';
import { useProgress } from '../state/progress';
import { useSettings } from '../state/settings';
import { useUi } from '../state/ui';
import { speak, stopSpeaking } from '../text/speech';
import { Icon } from '../ui/Icon';
import { CATEGORY_COLOR } from './registry';
import type { GameDef, TurnApi } from './types';

/** さわらないまま何秒たったら、もういちど読み上げる（2 回めからは、こたえも光る） */
const IDLE_MS = 9000;

/** どの遊びにも共通の進行: 出題 → せいかいの演出 → つぎの問題 → ファンファーレ → ごほうびの箱 */
export function GameFrame({ def }: { def: GameDef }) {
  const Game = useMemo(() => lazy(def.load), [def]);
  const go = useUi((s) => s.go);
  const [min, max] = levelRange(def.maxLevel, useSettings.getState().challenge);
  // 1 問ごとに合わせる。いま出ている問題のむずかしさは変えず、つぎの問題から使う
  const [level, setLevel] = useState(() => Math.max(min, Math.min(max, useProgress.getState().levels[def.id] ?? 1)));
  const [turn, setTurn] = useState(FLAGS.turn);
  const [locked, setLocked] = useState(false);
  const [hint, setHint] = useState(0);
  const [phase, setPhase] = useState<'play' | 'finale' | 'reward'>('play');
  const question = useRef<{ text: string; again?: () => void }>({ text: '' });
  const run = useRef({ locked: false, misses: 0, hinted: false, combo: 0, climb: { level, streak: 0 } });
  const timers = useRef<Set<number>>(new Set());

  const later = useCallback((ms: number, fn: () => void) => {
    const id = window.setTimeout(() => {
      timers.current.delete(id);
      fn();
    }, ms);
    timers.current.add(id);
  }, []);

  useEffect(() => {
    const pending = timers.current;
    audio.playSong(def.song, 0);
    return () => {
      for (const id of pending) window.clearTimeout(id);
      pending.clear();
      stopSpeaking();
    };
  }, [def]);

  // しばらくさわらなかったら、やさしくさそう
  useEffect(() => {
    if (phase !== 'play') return;
    let last = performance.now();
    const touch = () => (last = performance.now());
    window.addEventListener('pointerdown', touch, true);
    window.addEventListener('pointermove', touch, true);
    const id = window.setInterval(() => {
      if (run.current.locked || document.hidden || performance.now() - last < IDLE_MS) return;
      last = performance.now();
      setHint((h) => {
        if (h >= 1) run.current.hinted = true;
        return h + 1;
      });
      speak(question.current.text);
    }, 500);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('pointerdown', touch, true);
      window.removeEventListener('pointermove', touch, true);
    };
  }, [phase, turn]);

  const finale = useCallback(() => {
    setPhase('finale');
    audio.setEnergy(99);
    const times = audio.fanfare(audio.gridTime(4));
    times.forEach((t, i) => later((t - audio.now()) * 1000, () => fireworkAt(i, i === times.length - 1)));
    later((times.at(-1)! - audio.now()) * 1000 + 900, () => setPhase('reward'));
    useProgress.getState().finishRound(def.id);
  }, [def, later]);

  const api = useMemo<TurnApi>(
    () => ({
      ask: (text, again) => {
        question.current = { text, again };
        speak(text);
      },
      miss: (o) => {
        const r = run.current;
        if (r.locked) return;
        r.misses++;
        audio.miss();
        if (o?.say) later(180, () => speak(o.say!));
        // 2 回ちがったら、こたえを光らせる
        if (r.misses >= 2) setHint((h) => Math.max(h, 2));
      },
      correct: (o) => {
        const r = run.current;
        if (r.locked) return;
        r.locked = true;
        setLocked(true);
        const clean = r.misses === 0 && !r.hinted;
        r.climb = climb(r.climb, clean, r.misses, min, max);
        useProgress.getState().setLevel(def.id, r.climb.level);
        if (o?.key) useProgress.getState().learn(o.key, clean);
        r.combo++;
        audio.setEnergy(r.combo);
        const ms = celebrate(o?.x ?? window.innerWidth / 2, o?.y ?? window.innerHeight / 2, r.combo);
        const praise = r.combo % 3 === 0 ? ` ${pick(PRAISE)}` : '';
        const say = `${o?.say ?? ''}${praise}`.trim();
        if (say) later(ms * 0.5, () => speak(say));
        const rest = ms + (say ? 1100 + say.length * 60 : 600);
        const isLast = turn + 1 >= def.turns;
        later(rest, () => {
          if (isLast) return finale();
          // つぎの問題は拍の頭でぽんと出る
          const t = audio.gridTime(8);
          audio.fill(t - audio.step16 * 4);
          later((t - audio.now()) * 1000, () => {
            run.current = { ...run.current, locked: false, misses: 0, hinted: false };
            setHint(0);
            setLevel(run.current.climb.level);
            setLocked(false);
            setTurn((n) => n + 1);
          });
        });
      },
    }),
    [def, finale, later, turn, min, max],
  );

  const replay = () => {
    if (run.current.locked) return;
    audio.tap();
    if (question.current.again) question.current.again();
    else speak(question.current.text);
  };

  return (
    <div className={`game game-${def.view}`} style={{ '--cat': CATEGORY_COLOR[def.category] } as CSSProperties} data-testid={`game-${def.id}`}>
      <header className="bar">
        <button className="round-btn" aria-label="おうちに もどる" data-testid="home" onClick={() => { audio.pop(); go('home'); }}>
          <Icon name="home" />
        </button>
        <div className="steps" role="img" aria-label={`${def.turns}もんちゅう ${turn + 1}もんめ`}>
          {Array.from({ length: def.turns }, (_, i) => (
            <i key={i} className={i < turn + (locked || phase !== 'play' ? 1 : 0) ? 'on' : i === turn ? 'now' : ''} />
          ))}
        </div>
        <button className="round-btn" aria-label="もういちど きく" data-testid="replay" onClick={replay}>
          <Icon name="speaker" />
        </button>
      </header>
      <main className={`stage${locked ? ' is-locked' : ''}`} data-testid="stage" data-turn={turn} data-phase={phase}>
        <Suspense fallback={null}>
          <Game key={turn} level={level} turn={turn} hint={hint} locked={locked} api={api} />
        </Suspense>
      </main>
      {phase === 'reward' ? <RewardBox def={def} /> : null}
    </div>
  );
}
