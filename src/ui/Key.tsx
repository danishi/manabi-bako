import type { CSSProperties, PointerEvent, ReactNode } from 'react';
import { useState } from 'react';
import { audio } from '../audio/engine';
import { FLAGS } from '../state/flags';

/**
 * つみきの形のえらぶボタン。指がふれた瞬間に音が鳴る（click を待つとおくれて感じる）。
 * ちがったものは、しずんでうすくなる（もう押せない）。
 */
export function Key({ ok, onPick, locked, glow, color, children, label, className = '', style }: {
  ok: boolean;
  onPick: (ok: boolean, at: { x: number; y: number }) => void;
  locked?: boolean;
  glow?: boolean;
  color?: string;
  children: ReactNode;
  label?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const [state, setState] = useState<'idle' | 'ok' | 'no'>('idle');
  const press = (el: HTMLElement) => {
    if (locked || state !== 'idle') return;
    const r = el.getBoundingClientRect();
    audio.tap();
    setState(ok ? 'ok' : 'no');
    onPick(ok, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
  };
  return (
    <button
      className={`key key-${state}${glow && ok ? ' key-glow' : ''} ${className}`}
      style={{ ...style, ...(color ? { '--key': color } as CSSProperties : {}) }}
      aria-label={label}
      disabled={state === 'no'}
      data-testid="choice"
      data-ok={FLAGS.e2e ? ok : undefined}
      // isPrimary は見ない。端末を親指で押さえて持つと、もう片方の手のタップは primary にならない
      onPointerDown={(e: PointerEvent<HTMLButtonElement>) => press(e.currentTarget)}
      onClick={(e) => {
        // キーボード・スイッチ操作（指の操作は pointerdown で処理ずみ）
        if (e.detail === 0) press(e.currentTarget);
      }}
    >
      <span className="key-face">{children}</span>
    </button>
  );
}
