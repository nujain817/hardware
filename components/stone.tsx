/**
 * Dark charcoal stone backdrop for the page banners, matching the home page hero:
 * soft champagne glow, stone seams and a faint curtain of falling water.
 */
export function Stone({ glowX = 0.75 }: { glowX?: number }) {
  const x0 = Math.round(glowX * 1440) - 120;
  return (
    <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1440 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="st-wall" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#20211F" />
          <stop offset=".6" stopColor="#33312C" />
          <stop offset="1" stopColor="#1A1B19" />
        </linearGradient>
        <radialGradient id="st-glow" cx={glowX} cy="0.4" r="0.5">
          <stop offset="0" stopColor="#C4A779" stopOpacity=".24" />
          <stop offset="1" stopColor="#C4A779" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="st-water" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="520">
          <stop offset="0" stopColor="#F3EFE7" stopOpacity=".38" />
          <stop offset="1" stopColor="#F3EFE7" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="st-fade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#1C1D1B" stopOpacity=".9" />
          <stop offset=".55" stopColor="#1C1D1B" stopOpacity=".3" />
          <stop offset="1" stopColor="#1C1D1B" stopOpacity="0" />
        </linearGradient>
        <filter id="st-vein">
          <feTurbulence type="fractalNoise" baseFrequency=".004 .02" numOctaves="4" seed="11" />
          <feColorMatrix values="0 0 0 0 .77  0 0 0 0 .65  0 0 0 0 .47  0 0 0 -2.4 1.35" />
        </filter>
        <filter id="st-grain">
          <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch" />
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 .95  0 0 0 0 .88  0 0 0 .07 0" />
        </filter>
      </defs>
      <rect width="1440" height="520" fill="url(#st-wall)" />
      <rect width="1440" height="520" filter="url(#st-vein)" opacity=".2" />
      <g stroke="#0f100e" strokeOpacity=".6" strokeWidth="1.5">
        <path d={`M${x0 - 140} 0v520M${x0 + 380} 0v520M${x0 - 140} 260h900`} />
      </g>
      <rect width="1440" height="520" fill="url(#st-glow)" />
      <g className="hero-rain" stroke="url(#st-water)" strokeWidth="1.4" strokeLinecap="round">
        {Array.from({ length: 30 }, (_, i) => {
          const x = x0 + i * 8.4;
          const len = 300 + ((i * 53) % 160);
          return <path key={i} d={`M${x} 0v${len}`} strokeDasharray={`${16 + (i % 4) * 6} ${10 + (i % 3) * 5}`} style={{ animationDelay: `${(i % 7) * -0.17}s` }} />;
        })}
      </g>
      <rect width="1440" height="520" fill="url(#st-fade)" />
      <rect width="1440" height="520" filter="url(#st-grain)" />
    </svg>
  );
}
