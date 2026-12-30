import { useEffect, useState } from 'react';
import { audio } from '../audio/engine';
import { speak } from '../text/speech';
import { Hako } from '../ui/Hako';
import { LINES } from './lines';

const REST_SECONDS = 20;

/** 長く遊んだら、はこちゃんもおひるね。すこし待つと、つづけられる */
export function Rest({ onDone }: { onDone: () => void }) {
  const [awake, setAwake] = useState(false);
  useEffect(() => {
    audio.stopSong();
    speak(LINES.rest);
    const id = window.setTimeout(() => setAwake(true), REST_SECONDS * 1000);
    return () => window.clearTimeout(id);
  }, []);
  return (
    <div className="rest" data-testid="rest">
      <div className="rest-hako"><Hako mood={awake ? 'happy' : 'sleep'} /></div>
      <p>ちょっと ひとやすみ</p>
      <button className="wide-btn" disabled={!awake} onClick={onDone}>おきたよ</button>
    </div>
  );
}
