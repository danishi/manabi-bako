/** かたはめの形。どれも中心が原点、だいたい ±16 の大きさ */
export const SHAPES = {
  maru: { name: 'まる', accent: 0, color: '#f0503c', d: 'M0-16A16 16 0 1 1 0 16 16 16 0 1 1 0-16z', face: 1 },
  sankaku: { name: 'さんかく', accent: 1, color: '#2e7fe0', d: 'M0-17 18 14-18 14z', face: 5 },
  shikaku: { name: 'しかく', accent: 3, color: '#1f9d63', d: 'M-15-15H15V15H-15z', face: 0 },
  hoshi: { name: 'ほし', accent: 0, color: '#ff8f1f', d: 'M0-18 5.3-6.5 17.5-5.5 8.5 2.7 11 15 0 8.8-11 15-8.5 2.7-17.5-5.5-5.3-6.5z', face: 1 },
  heart: { name: 'はーと', accent: 0, color: '#ff5c9a', d: 'M0 16C-26-1-16-17-7.5-15-3-14 0-9 0-7 0-9 3-14 7.5-15 16-17 26-1 0 16z', face: -2 },
  hishi: { name: 'ひしがた', accent: 0, color: '#ffcf33', d: 'M0-19 14 0 0 19-14 0z', face: 0 },
  nagashikaku: { name: 'ながしかく', accent: 3, color: '#00a7b5', d: 'M-19-10H19V10H-19z', face: 0 },
  hanmaru: { name: 'はんまる', accent: 0, color: '#c98a1b', d: 'M-18 9A18 18 0 0 1 18 9z', face: 2 },
  gokaku: { name: 'ごかくけい', accent: 3, color: '#ff7a59', d: 'M0-17 16.2-5.3 10 13.8-10 13.8-16.2-5.300z', face: 0 },
  rokkaku: { name: 'ろっかくけい', accent: 3, color: '#3fb8af', d: 'M-8.5-15H8.500L17 0 8.5 15H-8.500L-17 0z', face: 0 },
  juuji: { name: 'じゅうじ', accent: 1, color: '#e84a8a', d: 'M-6-17H6V-6H17V6H6V17H-6V6H-17V-6H-6z', face: 0 },
  daen: { name: 'だえん', accent: 0, color: '#6aa6ff', d: 'M0-11A19 11 0 1 1 0 11 19 11 0 1 1 0-11z', face: 0 },
  mikazuki: { name: 'みかづき', accent: 0, color: '#ffd84a', d: 'M8.5-14.7A17 17 0 1 0 8.5 14.7 14.9 14.9 0 0 1 8.5-14.7z', face: 0, faceX: -10.5 },
  daikei: { name: 'だいけい', accent: 0, color: '#9a6be0', d: 'M-9-12H9L18 12H-18z', face: 1 },
} as const;
export type ShapeId = keyof typeof SHAPES;

/** 顔つきのつみき */
export function ShapeBlock({ id, happy }: { id: ShapeId; happy: boolean }) {
  const s = SHAPES[id];
  const small = id === 'mikazuki' ? 0.55 : 1;
  return (
    <>
      <path d={s.d} transform="translate(0 2.2)" fill="#2a2140" opacity=".25" stroke="#2a2140" strokeWidth="2.5" strokeLinejoin="round" />
      <path d={s.d} fill={s.color} stroke={s.color} strokeWidth="2.5" strokeLinejoin="round" />
      <g transform={`translate(${'faceX' in s ? s.faceX : 0} ${s.face}) scale(${small})`} fill="#2a2140">
        {happy ? <path d="M-6.5-1q2-3 4 0M2.5-1q2-3 4 0" fill="none" stroke="#2a2140" strokeWidth="1.5" strokeLinecap="round" /> : <><circle cx="-4.5" cy="-1.5" r="1.7" /><circle cx="4.5" cy="-1.5" r="1.7" /></>}
        <path d="M-2.5 2.5q2.5 3 5 0z" stroke="#2a2140" strokeWidth="0.8" strokeLinejoin="round" />
      </g>
    </>
  );
}
