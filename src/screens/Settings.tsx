import { useState } from 'react';
import { audio } from '../audio/engine';
import type { Challenge } from '../sim/learn';
import { useProgress } from '../state/progress';
import { useSettings } from '../state/settings';
import { useUi } from '../state/ui';
import { Icon } from '../ui/Icon';

/** 大人向けの設定（文章はふつうの漢字かなまじり） */
export function Settings() {
  const s = useSettings();
  const progress = useProgress();
  const close = () => useUi.getState().openSettings(false);
  const [confirm, setConfirm] = useState(false);
  const known = Object.values(progress.items).filter((i) => i.s >= 4).length;
  return (
    <div className="modal-back" data-testid="settings" onPointerDown={(e) => e.target === e.currentTarget && close()}>
      <div className="modal settings">
        <h2>設定</h2>
        <label>音楽<input type="range" min="0" max="1" step="0.05" value={s.bgmVolume} onChange={(e) => s.set({ bgmVolume: Number(e.target.value) })} /></label>
        <label>効果音<input type="range" min="0" max="1" step="0.05" value={s.sfxVolume} onChange={(e) => { s.set({ sfxVolume: Number(e.target.value) }); audio.tap(); }} /></label>
        <label>読み上げ<input type="checkbox" checked={s.speech} onChange={(e) => s.set({ speech: e.target.checked })} /></label>
        <label>
          むずかしさ
          <select value={s.challenge} onChange={(e) => s.set({ challenge: e.target.value as Challenge })}>
            <option value="easy">やさしめ</option>
            <option value="auto">自動（おすすめ）</option>
            <option value="hard">むずかしめ</option>
          </select>
        </label>
        <label>
          休憩のおすすめ
          <select value={s.breakMinutes} onChange={(e) => s.set({ breakMinutes: Number(e.target.value) })}>
            {[10, 15, 20, 30].map((m) => <option key={m} value={m}>{m}分ごと</option>)}
            <option value={0}>しない</option>
          </select>
        </label>
        <p className="settings-note">これまでに{progress.rounds}回あそび、{known}文字をおぼえました。むずかしさは、2問続けてできると上がり、つまずくと下がります。</p>
        <p className="settings-note">音が出ないときは、端末のマナーモードを解除してください。記録はこの端末の中だけに保存し、外部には送りません。</p>
        {confirm ? (
          <div className="settings-reset">
            <span>シールと記録をすべて消します。元に戻せません。</span>
            <button className="danger" data-testid="reset-yes" onClick={() => { progress.reset(); setConfirm(false); }}>消す</button>
            <button onClick={() => setConfirm(false)}>やめる</button>
          </div>
        ) : (
          <button className="text-btn" data-testid="reset" onClick={() => setConfirm(true)}>はじめからやりなおす</button>
        )}
        <p className="settings-note small">
          書き順データ：<a href="https://kanjivg.tagaini.net/" target="_blank" rel="noreferrer">KanjiVG</a>（© Ulrich Apel、<a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noreferrer">CC BY-SA 3.0</a>）／読み上げ：chibi-tts（Apache-2.0）／版：{__APP_VERSION__}
        </p>
        <button className="modal-close" aria-label="とじる" data-testid="settings-close" onClick={close}><Icon name="close" /></button>
      </div>
    </div>
  );
}
