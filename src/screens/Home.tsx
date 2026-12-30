import { useEffect, type CSSProperties } from 'react';
import { audio } from '../audio/engine';
import { STICKERS } from '../data/stickers';
import { CATEGORY_COLOR, GAMES } from '../games/registry';
import { useProgress } from '../state/progress';
import { useUi } from '../state/ui';
import { Updated } from '../ui/Updated';
import { SettingsGate } from '../ui/ParentalGate';

/** おもちゃの仕切り箱。1 マスに 1 つの遊びが入っている */
export function Home() {
  const { play, go } = useUi.getState();
  const stickers = useProgress((s) => s.stickers);
  const order = useProgress((s) => s.order);
  useEffect(() => audio.playSong('home', 1), []);

  return (
    <div className="home" data-testid="home-screen">
      <div className="tray">
        {GAMES.map((g, i) => (
          <button
            key={g.id}
            className="cell"
            style={{ '--cat': CATEGORY_COLOR[g.category], '--i': i } as CSSProperties}
            data-testid={`open-${g.id}`}
            onPointerDown={() => audio.tap()}
            onClick={() => play(g.id)}
          >
            <span className="cell-pic">{g.icon}</span>
            <span className="cell-name">{g.title}</span>
          </button>
        ))}
        <button
          className="cell cell-book"
          style={{ '--cat': 'var(--pink)', '--i': GAMES.length } as CSSProperties}
          data-testid="open-stickers"
          onPointerDown={() => audio.tap()}
          onClick={() => go('stickers')}
        >
          <span className="cell-pic cell-stickers">
            {stickers ? order.slice(Math.max(0, Math.min(stickers, STICKERS.length) - 3), Math.min(stickers, STICKERS.length)).map((i) => <span key={i} className="sticker">{STICKERS[i]}</span>) : <span className="sticker sticker-empty">?</span>}
          </span>
          <span className="cell-name">シールちょう</span>
        </button>
      </div>
      <footer className="home-foot">
        <Updated />
        <SettingsGate />
      </footer>
    </div>
  );
}
