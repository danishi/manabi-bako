import { useEffect, useState } from 'react';
import { audio } from '../audio/engine';
import { STICKERS, stickerAt } from '../data/stickers';
import { celebrate } from '../fx/celebrate';
import { spark } from '../fx/particles';
import { CATEGORY_COLOR, suggestNext } from '../games/registry';
import type { GameDef } from '../games/types';
import { useProgress } from '../state/progress';
import { useSettings } from '../state/settings';
import { useUi } from '../state/ui';
import { speak } from '../text/speech';
import { Hako } from '../ui/Hako';
import { Icon } from '../ui/Icon';
import { Rest } from './Rest';
import { LINES } from './lines';

const TAPS = 3;

/** ラウンドのごほうび。はこちゃんを 3 回たたくと、シールがとびだす */
export function RewardBox({ def }: { def: GameDef }) {
  const [taps, setTaps] = useState(0);
  const [got, setGot] = useState<{ index: number; shiny: boolean } | null>(null);
  const [ready, setReady] = useState(false);
  const [resting, setResting] = useState(false);
  const { go, play } = useUi.getState();
  const next = suggestNext(def, useProgress((s) => s.played));

  useEffect(() => speak(LINES.knock), []);

  const knock = (el: HTMLElement) => {
    if (got) return;
    const n = taps + 1;
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    audio.rumble(n);
    spark(x, y);
    setTaps(n);
    if (n < TAPS) return;
    const p = useProgress.getState();
    const s = stickerAt(p.stickers, p.order);
    p.giveSticker();
    setGot(s);
    celebrate(x, y - r.height * 0.3, 6);
    window.setTimeout(() => speak(s.shiny ? LINES.shiny : LINES.sticker), 500);
    // 連打のいきおいで、つぎの画面へ進まないようにする
    window.setTimeout(() => setReady(true), 1500);
  };

  const leave = (then: () => void) => {
    audio.pop();
    const { breakMinutes } = useSettings.getState();
    if (breakMinutes && Date.now() - useUi.getState().since > breakMinutes * 60_000) setResting(true);
    else then();
  };

  if (resting) return <Rest onDone={() => { useUi.getState().rested(); go('home'); }} />;

  return (
    <div className="reward" data-testid="reward">
      <button className={`reward-box${got ? ' is-open' : ''}`} key={got ? 'open' : taps} data-testid="reward-box" aria-label="はこを たたく" onPointerDown={(e) => knock(e.currentTarget)} onClick={(e) => e.detail === 0 && knock(e.currentTarget)}>
        <Hako open={!!got} mood="wow" />
      </button>
      {got ? (
        <div className={`sticker prize${got.shiny ? ' shiny' : ''}`} data-testid="prize">{STICKERS[got.index]}</div>
      ) : (
        <div className="knock-dots" aria-hidden>{Array.from({ length: TAPS }, (_, i) => <i key={i} className={i < taps ? 'on' : ''} />)}</div>
      )}
      <div className={`reward-next${ready ? ' is-ready' : ''}`} inert={!ready}>
        <button className="round-btn big" aria-label="おうち" data-testid="reward-home" onClick={() => leave(() => go('home'))}><Icon name="home" /></button>
        <button className="round-btn big" aria-label="もういちど" data-testid="reward-again" onClick={() => leave(() => play(def.id))}><Icon name="again" /></button>
        <button className="next-game" aria-label={`つぎの あそび ${next.title}`} data-testid="reward-next" onClick={() => leave(() => play(next.id))}>
          <span className="next-pic" style={{ background: CATEGORY_COLOR[next.category] }}>{next.icon}</span>
          <Icon name="next" />
        </button>
      </div>
    </div>
  );
}
