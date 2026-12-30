import { useEffect, useRef, type CSSProperties } from 'react';
import { audio } from '../audio/engine';
import { STICKERS } from '../data/stickers';
import { spark } from '../fx/particles';
import { useProgress } from '../state/progress';
import { useUi } from '../state/ui';
import { speak } from '../text/speech';
import { Icon } from '../ui/Icon';
import { LINES } from './lines';

const TIMBRES = ['marimba', 'bell', 'pluck', 'toy'] as const;

/**
 * あつめたシールは楽器になる。押すと、うしろの伴奏の 16 分のマス目にそろって鳴るので、
 * でたらめに押しても音楽になる。集めるほど、鳴らせる音がふえる。
 */
export function Stickers() {
  const count = useProgress((s) => s.stickers);
  const order = useProgress((s) => s.order);
  const go = useUi((s) => s.go);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    audio.playSong('jam', 2);
    speak(useProgress.getState().stickers ? LINES.book : LINES.bookEmpty);
  }, []);

  const hit = (el: HTMLElement, n: number) => {
    const r = el.getBoundingClientRect();
    const t = audio.gridTime(1);
    // ペンタトニック（ド レ ミ ソ ラ）だけにすると、どの和音の上でもぶつからない
    const deg = [0, 1, 2, 4, 5][n % 5]! + 7 * (Math.floor(n / 5) % 2);
    audio.scale(deg, TIMBRES[Math.floor(n / 9) % TIMBRES.length], t, 0.4);
    audio.at(t, () => {
      spark(r.left + r.width / 2, r.top + r.height / 2);
      el.classList.remove('bop');
      void el.offsetWidth;
      el.classList.add('bop');
    });
  };

  return (
    <div className="book" data-testid="stickers" ref={root}>
      <header className="bar">
        <button className="round-btn" aria-label="おうちに もどる" data-testid="home" onClick={() => { audio.pop(); go('home'); }}><Icon name="home" /></button>
        <p className="book-count">{Math.min(count, STICKERS.length)}<small> / {STICKERS.length}</small></p>
        <span className="round-btn ghost" />
      </header>
      <div className="book-page">
        {order.map((id, n) => {
          const has = n < count;
          const shiny = n < count - STICKERS.length;
          return has ? (
            <button key={id} className={`sticker${shiny ? ' shiny' : ''}`} style={{ '--tilt': `${((id * 37) % 13) - 6}deg` } as CSSProperties} aria-label={`シール ${n + 1}`} data-testid="sticker" onPointerDown={(e) => hit(e.currentTarget, n)} onClick={(e) => e.detail === 0 && hit(e.currentTarget, n)}>
              {STICKERS[id]}
            </button>
          ) : (
            <span key={id} className={`sticker-slot${n === count ? ' is-next' : ''}`} />
          );
        })}
      </div>
    </div>
  );
}
