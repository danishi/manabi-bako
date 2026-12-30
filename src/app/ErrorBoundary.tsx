import { Component, type ReactNode } from 'react';
import { useUi } from '../state/ui';
import { Hako } from '../ui/Hako';

/** 遊びの読みこみに失敗しても画面を消さず、おうちにもどれるようにする */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <button
        className="boot"
        data-testid="oops"
        aria-label="おうちに もどる"
        onClick={() => {
          useUi.getState().go('home');
          this.setState({ failed: false });
        }}
      >
        <span className="boot-hako"><Hako mood="wow" /></span>
        <span className="boot-hand" aria-hidden>👆</span>
      </button>
    );
  }
}
