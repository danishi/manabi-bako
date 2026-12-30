import type { ReactNode } from 'react';

/** えあわせの絵（120×120）。ピースに分けても手がかりが残るよう、四すみまで色や物を置く */
const Wheel = ({ x, y, r = 8 }: { x: number; y: number; r?: number }) => (
  <><circle cx={x} cy={y} r={r} fill="#2a2140" /><circle cx={x} cy={y} r={r * 0.45} fill="#ffcf33" /></>
);
const Eyes = ({ x, y, d = 9, r = 3.4 }: { x: number; y: number; d?: number; r?: number }) => (
  <><circle cx={x - d} cy={y} r={r} fill="#2a2140" /><circle cx={x + d} cy={y} r={r} fill="#2a2140" /><circle cx={x - d + 1.2} cy={y - 1.2} r={r * 0.35} fill="#fff" /><circle cx={x + d + 1.2} cy={y - 1.2} r={r * 0.35} fill="#fff" /></>
);

export const PICTURES: { name: string; accent: number; art: ReactNode }[] = [
  {
    name: 'きしゃ',
    accent: 2,
    art: (
      <>
        <rect width="120" height="120" fill="#8fd6ff" />
        <circle cx="102" cy="18" r="12" fill="#ffcf33" />
        <path d="M0 78 30 46 58 78z" fill="#1f9d63" /><path d="M40 78 78 38 120 80z" fill="#2fb877" />
        <rect y="78" width="120" height="42" fill="#ffd98a" /><rect y="98" width="120" height="5" fill="#8a5a34" />
        {[6, 30, 54, 78, 102].map((x) => <rect key={x} x={x} y="103" width="9" height="8" fill="#8a5a34" />)}
        <circle cx="26" cy="24" r="9" fill="#fff" /><circle cx="40" cy="16" r="12" fill="#fff" /><circle cx="56" cy="12" r="8" fill="#fff" />
        <rect x="18" y="38" width="12" height="22" fill="#2a2140" /><rect x="12" y="56" width="58" height="32" rx="8" fill="#f0503c" />
        <rect x="62" y="40" width="40" height="48" rx="5" fill="#2e7fe0" /><rect x="70" y="48" width="24" height="17" rx="3" fill="#fff" />
        <circle cx="26" cy="70" r="4" fill="#fff" /><path d="M38 76q7 6 14 0" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
        <Wheel x={26} y={91} /><Wheel x={48} y={91} /><Wheel x={82} y={89} r={11} />
      </>
    ),
  },
  {
    name: 'くじら',
    accent: 0,
    art: (
      <>
        <rect width="120" height="120" fill="#bfeaff" /><rect y="62" width="120" height="58" fill="#2e7fe0" />
        <path d="M0 62q10-8 20 0t20 0 20 0 20 0 20 0 20 0v8H0z" fill="#5aa4f2" />
        <circle cx="18" cy="18" r="11" fill="#ff8f1f" /><path d="M84 20q8-10 18 0 10 0 10 8H78q0-8 6-8z" fill="#fff" />
        <path d="M54 34q-14-18-22-4M54 34q14-18 22-4" stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" /><path d="M54 48V32" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
        <path d="M14 76q0-32 42-32 34 0 40 26 4-12 0-20 10 2 11 12 10-6 13 2-4 16-20 18-8 24-44 24-42 0-42-30z" fill="#4b3f9e" />
        <path d="M18 88q8 18 38 18 24 0 34-10-40 4-72-8z" fill="#fff" />
        <circle cx="34" cy="74" r="5" fill="#fff" /><circle cx="33" cy="75" r="3" fill="#2a2140" /><circle cx="44" cy="84" r="4" fill="#ff7fb0" />
        <path d="M100 104q6-6 12 0-6 6-12 0zl-5-4v8z" fill="#ffcf33" /><circle cx="10" cy="110" r="3" fill="#bfeaff" /><circle cx="18" cy="102" r="2" fill="#bfeaff" />
      </>
    ),
  },
  {
    name: 'ロケット',
    accent: 2,
    art: (
      <>
        <rect width="120" height="120" fill="#2b2360" /><circle cx="20" cy="98" r="26" fill="#ff8f1f" /><ellipse cx="20" cy="98" rx="38" ry="7" fill="none" stroke="#ffcf33" strokeWidth="4" />
        <circle cx="100" cy="22" r="14" fill="#ffe89a" /><circle cx="96" cy="18" r="3" fill="#e6c65a" /><circle cx="104" cy="27" r="4" fill="#e6c65a" />
        {[[14, 16], [40, 26], [108, 60], [92, 104], [54, 108], [22, 50], [110, 88]].map(([x, y]) => <circle key={`${x}`} cx={x} cy={y} r="2.4" fill="#fff" />)}
        <g transform="rotate(28 64 60)">
          <path d="M54 92q10 26 20 0z" fill="#ffcf33" /><path d="M58 92q6 15 12 0z" fill="#f0503c" />
          <path d="M44 70 34 94 50 88zM84 70 94 94 78 88z" fill="#f0503c" />
          <path d="M64 14q22 22 18 78H46q-4-56 18-78z" fill="#fff" /><path d="M64 14q12 12 16 32H48q4-20 16-32z" fill="#f0503c" />
          <circle cx="64" cy="60" r="11" fill="#2e7fe0" /><circle cx="64" cy="60" r="7.5" fill="#bfeaff" /><rect x="47" y="80" width="34" height="6" fill="#1f9d63" />
        </g>
      </>
    ),
  },
  {
    name: 'ライオン',
    accent: 0,
    art: (
      <>
        <rect width="120" height="120" fill="#ffe07a" /><path d="M0 92h120v28H0z" fill="#5cc26a" /><path d="M0 0h34L0 34z" fill="#ff8f1f" /><path d="M120 0v26L92 0z" fill="#8fd6ff" />
        {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={60 + Math.cos((i * Math.PI) / 6) * 34} cy={56 + Math.sin((i * Math.PI) / 6) * 34} r="13" fill={i % 2 ? '#c9541c' : '#e06a24'} />)}
        <circle cx="34" cy="28" r="8" fill="#ffb84d" /><circle cx="86" cy="28" r="8" fill="#ffb84d" /><circle cx="60" cy="56" r="33" fill="#ffc65e" />
        <Eyes x={60} y={50} d={13} r={4.5} /><ellipse cx="60" cy="68" rx="15" ry="11" fill="#fff3d1" /><path d="M54 61h12l-6 7z" fill="#2a2140" /><path d="M60 68v4M52 73q8 6 16 0" stroke="#2a2140" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <circle cx="38" cy="64" r="5" fill="#ff8f6b" /><circle cx="82" cy="64" r="5" fill="#ff8f6b" />
        <circle cx="14" cy="102" r="6" fill="#f0503c" /><circle cx="14" cy="102" r="2.4" fill="#ffcf33" /><circle cx="104" cy="106" r="6" fill="#7b4fd6" /><circle cx="104" cy="106" r="2.4" fill="#ffcf33" />
      </>
    ),
  },
  {
    name: 'おうち',
    accent: 0,
    art: (
      <>
        <rect width="120" height="120" fill="#ffd0e2" /><rect y="86" width="120" height="34" fill="#4db36a" /><circle cx="18" cy="20" r="11" fill="#f0503c" />
        <path d="M86 14q6-9 15 0 9 0 9 8H80q0-7 6-8z" fill="#fff" />
        <rect x="78" y="26" width="11" height="24" fill="#8a5a34" /><path d="M60 18 104 56H16z" fill="#f0503c" /><rect x="26" y="54" width="68" height="46" fill="#fff" />
        <rect x="34" y="62" width="18" height="16" rx="2" fill="#5aa4f2" /><path d="M43 62v16M34 70h18" stroke="#fff" strokeWidth="2.4" /><path d="M62 100V72q0-8 11-8t11 8v28z" fill="#7b4fd6" /><circle cx="79" cy="84" r="2.4" fill="#ffcf33" />
        <path d="M56 120q4-14 12-20h12q8 8 10 20z" fill="#ffe0a3" /><rect x="6" y="66" width="6" height="26" fill="#8a5a34" /><circle cx="9" cy="58" r="13" fill="#1f9d63" /><circle cx="110" cy="92" r="12" fill="#1f9d63" />
        <circle cx="32" cy="110" r="4" fill="#ffcf33" /><circle cx="18" cy="108" r="4" fill="#fff" /><circle cx="60" cy="40" r="6" fill="#ffcf33" />
      </>
    ),
  },
  {
    name: 'きょうりゅう',
    accent: 0,
    art: (
      <>
        <rect width="120" height="120" fill="#ffe9b8" /><path d="M66 84 92 34 120 84z" fill="#a4603a" /><path d="M84 50 92 34l9 17-5 5-5-5-4 4z" fill="#f0503c" /><rect y="82" width="120" height="38" fill="#8bd06a" />
        <circle cx="106" cy="16" r="9" fill="#ff8f1f" /><path d="M4 12h22v7H4zM12 24h18v6H12z" fill="#fff" />
        <path d="M10 92q18 6 26-10 2-22 22-26V38q0-16 20-16 18 0 18 14 0 10-20 10v12q14 10 12 40H72V88H56v14H42l-2-9q-14 9-30-1z" fill="#1f9d63" />
        <path d="M52 40l-9 3 8 5-10 5 7 5-11 6 6 5-10 7" fill="none" stroke="#ff8f1f" strokeWidth="6" strokeLinejoin="round" />
        <circle cx="76" cy="31" r="4.5" fill="#fff" /><circle cx="77" cy="31" r="2.5" fill="#2a2140" /><path d="M80 41h14" stroke="#0d6b40" strokeWidth="2.5" strokeLinecap="round" /><path d="M60 68q12 8 14 22" stroke="#9be0a8" strokeWidth="7" fill="none" strokeLinecap="round" />
        <circle cx="14" cy="108" r="5" fill="#ff5c9a" /><circle cx="100" cy="108" r="5" fill="#ff5c9a" /><path d="M30 112q4-10 8 0zM108 98q4-10 8 0z" fill="#2f8f3f" />
      </>
    ),
  },
  {
    name: 'さかな',
    accent: 0,
    art: (
      <>
        <rect width="120" height="120" fill="#1d6fc4" /><path d="M0 0h120v16Q90 26 60 16T0 16z" fill="#7cc4ff" /><path d="M0 104q30-12 60-3t60-3v22H0z" fill="#ffd98a" />
        <path d="M12 104q-8-16 2-30 8 14 2 30zM22 106q-4-12 6-22 4 12-2 22z" fill="#1f9d63" /><path d="M104 102q-6-20 4-36 8 18 2 36z" fill="#ff5c9a" />
        <path d="M84 58 112 38q-6 20 0 40z" fill="#ffcf33" /><ellipse cx="58" cy="58" rx="36" ry="25" fill="#ff8f1f" /><path d="M50 34q10-16 26-8-2 8-8 12zM54 82q8 12 20 6-2-6-6-10z" fill="#ffcf33" />
        <path d="M56 35q10 22 0 46h11q10-22 0-44zM76 41q6 18 0 34l8-6q4-11 0-22z" fill="#fff" /><circle cx="38" cy="52" r="7" fill="#fff" /><circle cx="36" cy="53" r="4" fill="#2a2140" /><path d="M26 66q8 6 14 1" stroke="#2a2140" strokeWidth="3" fill="none" strokeLinecap="round" />
        <circle cx="16" cy="44" r="4" fill="none" stroke="#fff" strokeWidth="2" /><circle cx="10" cy="32" r="3" fill="none" stroke="#fff" strokeWidth="2" /><circle cx="90" cy="108" r="5" fill="#f0503c" />
      </>
    ),
  },
  {
    name: 'ロボット',
    accent: 1,
    art: (
      <>
        <rect width="120" height="120" fill="#ffcf33" /><path d="M0 92h120v28H0z" fill="#7b4fd6" /><path d="M0 0h30v30H0z" fill="#ff8f1f" /><path d="M90 0h30v30H90z" fill="#1f9d63" />
        <path d="M60 22V10" stroke="#2a2140" strokeWidth="4" /><circle cx="60" cy="9" r="6" fill="#f0503c" /><rect x="34" y="20" width="52" height="38" rx="9" fill="#5aa4f2" /><rect x="26" y="32" width="8" height="14" rx="3" fill="#2163b8" /><rect x="86" y="32" width="8" height="14" rx="3" fill="#2163b8" />
        <circle cx="48" cy="36" r="7" fill="#fff" /><circle cx="72" cy="36" r="7" fill="#fff" /><circle cx="49" cy="37" r="3.5" fill="#2a2140" /><circle cx="71" cy="37" r="3.5" fill="#2a2140" /><rect x="48" y="47" width="24" height="6" rx="3" fill="#fff" /><path d="M54 47v6M60 47v6M66 47v6" stroke="#2a2140" strokeWidth="1.5" />
        <rect x="30" y="61" width="60" height="38" rx="7" fill="#f0503c" /><circle cx="46" cy="76" r="6" fill="#ffcf33" /><rect x="58" y="70" width="24" height="12" rx="3" fill="#fff" /><path d="M61 78l4-5 4 4 4-6 6 7" stroke="#1f9d63" strokeWidth="2" fill="none" />
        <path d="M30 66 12 78v12M90 66l18-12V42" stroke="#2163b8" strokeWidth="8" fill="none" strokeLinecap="round" strokeLinejoin="round" /><rect x="40" y="99" width="13" height="15" fill="#2163b8" /><rect x="67" y="99" width="13" height="15" fill="#2163b8" />
      </>
    ),
  },
  {
    name: 'ゆきだるま',
    accent: 3,
    art: (
      <>
        <rect width="120" height="120" fill="#5b7fd1" /><path d="M0 92q30-12 60-4t60-4v36H0z" fill="#eef6ff" /><circle cx="100" cy="18" r="11" fill="#ffe89a" />
        <path d="M14 94 2 94 12 78H5L16 62 27 78h-7l10 16z" fill="#1f9d63" /><path d="M108 90H94l10-14h-6l10-14 10 14h-5l9 14z" fill="#178a55" />
        <circle cx="58" cy="82" r="27" fill="#fff" /><circle cx="58" cy="44" r="19" fill="#fff" /><path d="M42 28h32v5H42zM48 10h20v19H48z" fill="#2a2140" /><rect x="48" y="22" width="20" height="5" fill="#f0503c" />
        <circle cx="51" cy="41" r="3" fill="#2a2140" /><circle cx="65" cy="41" r="3" fill="#2a2140" /><path d="M58 46l-14 5 14 1z" fill="#ff8f1f" /><path d="M42 58q16 9 32 0v8q-16 8-32 0z" fill="#f0503c" /><path d="M68 62h8v20h-8z" fill="#c93a28" />
        <circle cx="58" cy="80" r="3" fill="#2a2140" /><circle cx="58" cy="92" r="3" fill="#2a2140" /><path d="M33 74 16 60M83 74l17-14" stroke="#7a4a28" strokeWidth="4" strokeLinecap="round" />
        {[[12, 14], [30, 30], [84, 40], [22, 46], [80, 8], [112, 48], [38, 6]].map(([x, y]) => <circle key={`${x}`} cx={x} cy={y} r="2.6" fill="#fff" />)}
      </>
    ),
  },
  {
    name: 'くるま',
    accent: 0,
    art: (
      <>
        <rect width="120" height="120" fill="#a9e3ff" /><circle cx="16" cy="18" r="10" fill="#ffcf33" /><rect x="70" y="18" width="20" height="52" fill="#ff9cc4" /><rect x="94" y="32" width="26" height="38" fill="#7b4fd6" /><rect x="0" y="40" width="22" height="30" fill="#ff8f1f" />
        {[[75, 26], [75, 40], [100, 42], [108, 56], [5, 48], [13, 58]].map(([x, y]) => <rect key={`${x}${y}`} x={x} y={y} width="6" height="7" fill="#fff" />)}
        <rect y="70" width="120" height="50" fill="#5d5873" /><path d="M4 104h20M40 104h20M76 104h20M108 104h12" stroke="#fff" strokeWidth="5" />
        <path d="M34 64q4-24 26-24 24 0 30 24z" fill="#1f9d63" /><path d="M42 62q3-15 17-15v15zM64 47q14 0 19 15H64z" fill="#dff5ff" /><rect x="14" y="60" width="92" height="28" rx="12" fill="#2fb877" />
        <circle cx="100" cy="72" r="5" fill="#ffcf33" /><rect x="14" y="70" width="8" height="8" rx="3" fill="#f0503c" /><path d="M62 62v24" stroke="#178a55" strokeWidth="2.5" /><rect x="66" y="68" width="9" height="3.5" rx="1.5" fill="#fff" />
        <Wheel x={36} y={90} r={12} /><Wheel x={84} y={90} r={12} />
      </>
    ),
  },
];
