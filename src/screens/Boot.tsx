import { audio } from '../audio/engine';
import { useUi } from '../state/ui';
import { speak } from '../text/speech';
import { Updated } from '../ui/Updated';
import { Hako } from '../ui/Hako';
import { LINES } from './lines';

const TITLE = ['ま', 'な', 'び', 'ば', 'こ'];
const TITLE_COLORS = ['var(--red)', 'var(--blue)', 'var(--green)', 'var(--purple)', 'var(--orange)'];

export function Title() {
  return (
    <h1 className="title" aria-label="まなびばこ">
      {TITLE.map((c, i) => (
        <span key={i} className="title-block" style={{ background: TITLE_COLORS[i], animationDelay: `${0.1 + i * 0.09}s` }}>{c}</span>
      ))}
    </h1>
  );
}

/** はじめの画面。タップで音のロックがとける（iOS） */
export function Boot() {
  const open = () => {
    audio.unlock();
    audio.playSong('home');
    audio.pop();
    speak(LINES.hello);
    useUi.getState().go('home');
  };
  return (
    <button className="boot" data-testid="boot" onClick={open} aria-label="まなびばこを あける">
      <Title />
      <span className="boot-hako"><Hako /></span>
      <span className="boot-hand" aria-hidden>👆</span>
      <Updated />
    </button>
  );
}
