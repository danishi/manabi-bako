import { Suspense, lazy, useEffect, useRef } from 'react';
import { audio } from '../audio/engine';
import { mountParticles } from '../fx/particles';
import { GameFrame } from '../games/GameFrame';
import { gameById } from '../games/registry';
import { Boot } from '../screens/Boot';
import { Home } from '../screens/Home';
import { Settings } from '../screens/Settings';
import { Stickers } from '../screens/Stickers';
import { reducedMotion } from '../state/flags';
import { useSettings } from '../state/settings';
import { useUi } from '../state/ui';
import { initVoice } from '../text/voice';

const Stage3D = lazy(() => import('../three/Stage3D'));

const particlesRef = (el: HTMLCanvasElement | null) => mountParticles(el, reducedMotion());

export function App() {
  const { screen, gameId, playSeq, settingsOpen } = useUi();
  const def = gameById(gameId);
  const need3d = useRef(false);
  if (def?.view === '3d') need3d.current = true;

  useEffect(() => {
    const apply = (s: { bgmVolume: number; sfxVolume: number }) => audio.setVolumes(s.bgmVolume, s.sfxVolume);
    apply(useSettings.getState());
    return useSettings.subscribe(apply);
  }, []);

  // 読み上げのモデルは、はじめの画面が出てから読みこむ
  useEffect(() => {
    const id = window.setTimeout(initVoice, 300);
    return () => window.clearTimeout(id);
  }, []);

  // 拍の強さを CSS 変数 --beat に入れる（ボタンやはこちゃんが曲に合わせてはずむ）
  useEffect(() => {
    if (reducedMotion()) return;
    let raf = 0;
    let prev = -1;
    const loop = () => {
      const v = Math.round(audio.pulse() * 25) / 25;
      if (v !== prev) document.documentElement.style.setProperty('--beat', String((prev = v)));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <>
      {screen === 'boot' ? <Boot /> : null}
      {screen === 'home' ? <Home /> : null}
      {screen === 'stickers' ? <Stickers /> : null}
      {/* Canvas は 1 つだけ。いちど作ったら、かくすだけで作りなおさない（iOS で WebGL を何度も作ると落ちるため） */}
      {need3d.current ? <Suspense fallback={null}><Stage3D active={def?.view === '3d'} /></Suspense> : null}
      {def ? <GameFrame key={playSeq} def={def} /> : null}
      <canvas className="fx" ref={particlesRef} aria-hidden />
      {settingsOpen ? <Settings /> : null}
    </>
  );
}
