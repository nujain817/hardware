/** Dark veined-stone backdrop with a soft gold glow, shared by the page banners. */
export function Stone({ glowX = 0.75 }: { glowX?: number }) {
  return (
    <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1440 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="st-wall" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#262724" />
          <stop offset=".6" stopColor="#3a3a36" />
          <stop offset="1" stopColor="#1a1b19" />
        </linearGradient>
        <radialGradient id="st-glow" cx={glowX} cy="0.45" r="0.5">
          <stop offset="0" stopColor="#c4a779" stopOpacity=".24" />
          <stop offset="1" stopColor="#c4a779" stopOpacity="0" />
        </radialGradient>
        <filter id="st-vein">
          <feTurbulence type="fractalNoise" baseFrequency=".004 .02" numOctaves="4" seed="11" />
          <feColorMatrix values="0 0 0 0 .89  0 0 0 0 .80  0 0 0 0 .64  0 0 0 -2.4 1.35" />
        </filter>
        <filter id="st-grain">
          <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch" />
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 .95  0 0 0 0 .88  0 0 0 .07 0" />
        </filter>
      </defs>
      <rect width="1440" height="520" fill="url(#st-wall)" />
      <rect width="1440" height="520" filter="url(#st-vein)" opacity=".2" />
      <rect width="1440" height="520" fill="url(#st-glow)" />
      <rect width="1440" height="520" filter="url(#st-grain)" />
    </svg>
  );
}
