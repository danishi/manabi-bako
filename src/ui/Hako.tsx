/** まなびばこの「はこちゃん」。ふたが拍に合わせてぱかぱかする。`open` でふたがひらく */
export function Hako({ open = false, mood = 'happy' }: { open?: boolean; mood?: 'happy' | 'wow' | 'sleep' }) {
  return (
    <svg viewBox="0 0 200 200" className={`hako${open ? ' is-open' : ''}`} aria-hidden>
      <ellipse cx="100" cy="188" rx="78" ry="8" fill="rgba(42,33,64,.18)" />
      <rect x="26" y="82" width="148" height="20" rx="6" fill="#1c2f6b" />
      <g className="hako-lid">
        <rect x="18" y="54" width="164" height="36" rx="12" fill="#f0503c" />
        <rect x="18" y="78" width="164" height="12" rx="6" fill="#c93a28" />
        <rect x="84" y="40" width="32" height="18" rx="8" fill="#fff" />
      </g>
      <path d="M26 92h148v82a12 12 0 0 1-12 12H38a12 12 0 0 1-12-12z" fill="#2e7fe0" />
      <path d="M26 164h148v10a12 12 0 0 1-12 12H38a12 12 0 0 1-12-12z" fill="#2163b8" />
      {mood === 'sleep' ? (
        <g fill="none" stroke="#2a2140" strokeWidth="6" strokeLinecap="round">
          <path d="M60 126q10 9 20 0M120 126q10 9 20 0" />
        </g>
      ) : (
        <g className="hako-eyes">
          <circle cx="70" cy="124" r="13" fill="#fff" />
          <circle cx="130" cy="124" r="13" fill="#fff" />
          <circle cx="72" cy="125" r="7.5" fill="#2a2140" />
          <circle cx="128" cy="125" r="7.5" fill="#2a2140" />
          <circle cx="75" cy="122" r="2.6" fill="#fff" />
          <circle cx="131" cy="122" r="2.6" fill="#fff" />
        </g>
      )}
      <circle cx="50" cy="146" r="8" fill="#ff9cc4" />
      <circle cx="150" cy="146" r="8" fill="#ff9cc4" />
      {mood === 'wow' ? <ellipse cx="100" cy="152" rx="11" ry="13" fill="#2a2140" /> : mood === 'sleep' ? <ellipse cx="100" cy="150" rx="6" ry="5" fill="#2a2140" /> : <path d="M80 144q20 24 40 0z" fill="#2a2140" stroke="#2a2140" strokeWidth="5" strokeLinejoin="round" />}
    </svg>
  );
}
