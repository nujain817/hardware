/** Hero artwork until a real photo arrives: a warm ivory stone wall with a champagne-gold rain shower. */
export function HeroArt() {
  return (
    <svg className="absolute inset-0 w-full h-full opacity-30 md:opacity-100" viewBox="0 0 1440 760" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="hero-wall" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F3EFE7" />
          <stop offset=".55" stopColor="#E9E2D6" />
          <stop offset="1" stopColor="#DDD5C8" />
        </linearGradient>
        <radialGradient id="hero-glow" cx="0.72" cy="0.38" r="0.45">
          <stop offset="0" stopColor="#ffffff" stopOpacity=".55" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hero-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8C7448" />
          <stop offset=".45" stopColor="#EADBB8" />
          <stop offset=".6" stopColor="#C4A779" />
          <stop offset="1" stopColor="#8C7448" />
        </linearGradient>
        <linearGradient id="hero-water" gradientUnits="userSpaceOnUse" x1="0" y1="140" x2="0" y2="720">
          <stop offset="0" stopColor="#A49B8D" stopOpacity=".55" />
          <stop offset="1" stopColor="#A49B8D" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="hero-fade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#F3EFE7" stopOpacity=".97" />
          <stop offset=".55" stopColor="#F3EFE7" stopOpacity=".55" />
          <stop offset="1" stopColor="#F3EFE7" stopOpacity="0" />
        </linearGradient>
        <filter id="hero-grain">
          <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch" />
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 .95  0 0 0 0 .88  0 0 0 .07 0" />
        </filter>
        <filter id="hero-vein">
          <feTurbulence type="fractalNoise" baseFrequency=".004 .02" numOctaves="4" seed="7" />
          <feColorMatrix values="0 0 0 0 .64  0 0 0 0 .61  0 0 0 0 .55  0 0 0 -2.4 1.35" />
        </filter>
      </defs>

      <rect width="1440" height="760" fill="url(#hero-wall)" />
      <rect width="1440" height="760" filter="url(#hero-vein)" opacity=".22" />
      {/* stone slab seams */}
      <g stroke="#A49B8D" strokeOpacity=".45" strokeWidth="1.5">
        <path d="M760 0v760M1120 0v760M760 380h680" />
      </g>
      <rect width="1440" height="760" fill="url(#hero-glow)" />

      {/* ceiling arm and rain head */}
      <rect x="1004" y="0" width="12" height="118" fill="url(#hero-gold)" />
      <rect x="994" y="112" width="32" height="10" rx="3" fill="url(#hero-gold)" />
      <rect x="860" y="120" width="300" height="18" rx="9" fill="url(#hero-gold)" />
      <g className="hero-rain" stroke="url(#hero-water)" strokeWidth="1.6" strokeLinecap="round">
        {Array.from({ length: 34 }, (_, i) => {
          const x = 872 + i * 8.4;
          const len = 420 + ((i * 53) % 180);
          return <path key={i} d={`M${x} 150v${len}`} strokeDasharray={`${18 + (i % 4) * 6} ${10 + (i % 3) * 5}`} style={{ animationDelay: `${(i % 7) * -0.17}s` }} />;
        })}
      </g>
      {/* wall valve */}
      <circle cx="1010" cy="560" r="44" fill="url(#hero-gold)" />
      <circle cx="1010" cy="560" r="33" fill="none" stroke="#000" strokeOpacity=".18" />
      <path d="M1016 553l58-26 4 9-56 27z" fill="url(#hero-gold)" />
      {/* floor */}
      <rect y="700" width="1440" height="60" fill="#A49B8D" opacity=".25" />
      <rect width="1440" height="760" fill="url(#hero-fade)" />
      <rect width="1440" height="760" filter="url(#hero-grain)" />
    </svg>
  );
}
