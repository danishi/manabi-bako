import { useEffect, useState } from 'react';

/** 横長の画面か（盤面の置きかたを変える） */
export function useWide(): boolean {
  const [wide, set] = useState(() => window.innerWidth > window.innerHeight);
  useEffect(() => {
    const on = () => set(window.innerWidth > window.innerHeight);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return wide;
}
