import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { ErrorBoundary } from './app/ErrorBoundary';
import { registerPwa } from './app/pwa';
import { audio } from './audio/engine';
import { FLAGS } from './state/flags';
import { useProgress } from './state/progress';
import { useSettings } from './state/settings';
import { useUi } from './state/ui';
import { voiceStatus } from './text/voice';
import './styles.css';

// iOS Safari のピンチ・ダブルタップによるページズームを止める
for (const ev of ['gesturestart', 'dblclick']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);

registerPwa();

// E2E テスト用のフック（?e2e のときだけ）
if (FLAGS.e2e) (window as unknown as Record<string, unknown>).__manabi = { ui: useUi, progress: useProgress, settings: useSettings, audio, voice: voiceStatus };
