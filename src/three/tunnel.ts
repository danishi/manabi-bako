import { createElement, Fragment, useId, useLayoutEffect, type ReactNode } from 'react';
import { create } from 'zustand';

/**
 * 遊びの画面（DOM）から、常駐の Canvas の中へ 3D の中身を送る。
 * このファイルは three.js を読みこまない（2D の遊びだけなら、three.js はダウンロードされない）。
 */
export const useScene = create<{ node: ReactNode; owner: string | null }>()(() => ({ node: null, owner: null }));

export function useScene3D(node: ReactNode) {
  const owner = useId();
  useLayoutEffect(() => {
    // 問題ごとに key を変えて、前の問題の 3D の状態（ばねの位置など）を引きつがない
    useScene.setState({ node: createElement(Fragment, { key: owner }, node), owner });
  }, [node, owner]);
  useLayoutEffect(
    () => () => {
      // つぎの問題がもう中身を入れていたら、消さない
      if (useScene.getState().owner === owner) useScene.setState({ node: null, owner: null });
    },
    [owner],
  );
}
