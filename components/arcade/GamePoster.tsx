/** Real in-game captures where we have them (public/assets/img), else lightweight vector key art. */
const CAPTURE: Record<string, string> = {
  "neon-asteroid-blitz": "asteroids",
  "cyber-slicer-2099": "slicer-lanes",
  "dungeon-loot-dash": "dungeon",
};

export default function GamePoster({ slug, accent, className = "" }: { slug: string; accent: string; className?: string }) {
  const cap = CAPTURE[slug];
  if (cap) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img className={`poster poster--photo ${className}`} src={`/assets/img/${cap}-640.jpg`} srcSet={`/assets/img/${cap}-640.jpg 640w, /assets/img/${cap}-1280.jpg 1280w`} sizes="(max-width: 640px) 100vw, 360px" alt="" width={640} height={360} loading="lazy" />
    );
  }
  return (
    <svg className={`poster ${className}`} viewBox="0 0 320 180" role="img" aria-hidden preserveAspectRatio="xMidYMid slice">
      <defs>
        <pattern id={`g-${slug}`} width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke={accent} strokeOpacity=".12" /></pattern>
        <radialGradient id={`r-${slug}`} cx="50%" cy="60%" r="60%"><stop offset="0" stopColor={accent} stopOpacity=".28" /><stop offset="1" stopColor="#05060a" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="320" height="180" fill="#07080d" />
      <rect width="320" height="180" fill={`url(#g-${slug})`} />
      <rect width="320" height="180" fill={`url(#r-${slug})`} />
      <g fill="none" stroke={accent} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">{ART[slug] ?? null}</g>
    </svg>
  );
}

const ART: Record<string, React.ReactNode> = {
  "neon-asteroid-blitz": (<>
    <path d="M160 70 L176 110 L160 101 L144 110 Z" />
    <path d="M60 40 l18 -6 l14 10 l-4 18 l-20 4 l-12 -12 Z" stroke="#c9d2e3" />
    <path d="M232 120 l26 -8 l20 14 l-6 26 l-28 6 l-18 -18 Z" stroke="#c9d2e3" />
    <path d="M250 40 l10 -3 l8 6 l-2 10 l-11 2 l-7 -7 Z" stroke="#c9d2e3" />
    <path d="M160 62 V40 M160 30 V22" stroke="#ff0077" />
  </>),
  "cyber-slicer-2099": (<>
    <path d="M140 40 L60 180 M180 40 L260 180 M153 40 L127 180 M167 40 L193 180" strokeOpacity=".6" />
    <path d="M80 150 h40 M120 150 h40 M160 150 h40 M200 150 h40" stroke="#ff0077" />
    <path d="M150 90 l10 -8 l10 8 l-10 5 Z M120 130 l16 -12 l16 12 l-16 8 Z" fill={undefined} />
    <circle cx="160" cy="40" r="22" stroke="#ff0077" />
  </>),
  "dungeon-loot-dash": (<>
    <path d="M0 140 H120 M170 140 H320" />
    <rect x="70" y="112" width="18" height="28" fill="none" />
    <path d="M200 140 l6 -14 l6 14 l6 -14 l6 14" stroke="#ff3b5c" />
    <circle cx="140" cy="96" r="6" stroke="#eab308" /><circle cx="158" cy="84" r="6" stroke="#eab308" /><circle cx="176" cy="96" r="6" stroke="#eab308" />
    <path d="M40 30 a40 40 0 0 1 80 0 M200 30 a40 40 0 0 1 80 0" strokeOpacity=".4" />
  </>),
  "pixel-kitchen-rush": (<>
    <rect x="40" y="40" width="240" height="110" strokeOpacity=".5" />
    <circle cx="110" cy="100" r="14" /><path d="M98 80 h24 v-10 a12 12 0 0 0 -24 0 Z" stroke="#f5f5f5" />
    <circle cx="210" cy="100" r="14" stroke="#ff0077" /><path d="M198 80 h24 v-10 a12 12 0 0 0 -24 0 Z" stroke="#f5f5f5" />
    <path d="M150 128 q10 -22 20 0" stroke="#ff7a1a" />
    <ellipse cx="160" cy="62" rx="22" ry="8" stroke="#e8ecf4" />
  </>),
  "the-architect-and-the-rat": (<>
    <path d="M40 30 H280 V150 H40 Z M100 30 V110 M160 70 V150 M220 30 V110" strokeOpacity=".7" />
    <rect x="252" y="84" width="20" height="20" stroke="#eab308" />
    <ellipse cx="70" cy="128" rx="10" ry="7" stroke="#2bd980" /><path d="M60 128 q-12 -10 -16 4" stroke="#2bd980" />
    <path d="M190 128 l5 -10 l5 10 l5 -10 l5 10" stroke="#ff3b5c" />
  </>),
  "sabotage-circuit": (<>
    {[0, 1, 2].map((c) => [0, 1].map((r) => <rect key={`${c}${r}`} x={70 + c * 64} y={44 + r * 52} width="52" height="40" strokeOpacity={c === 1 && r === 0 ? 1 : 0.55} stroke={c === 1 && r === 0 ? "#ff3b5c" : undefined} />))}
    <path d="M70 160 H250" strokeOpacity=".4" /><path d="M70 160 H190" />
  </>),
  "hyper-chess": (<>
    {Array.from({ length: 16 }).map((_, i) => <rect key={i} x={112 + (i % 4) * 24} y={42 + Math.floor(i / 4) * 24} width="24" height="24" strokeOpacity=".35" fill={(i + Math.floor(i / 4)) % 2 ? "rgba(167,139,250,.12)" : "none"} />)}
    <path d="M150 120 v-20 l-6 -10 h32 l-6 10 v20 Z" transform="translate(-4 -40)" />
    <circle cx="160" cy="90" r="40" strokeOpacity=".3" strokeDasharray="4 6" />
  </>),
};
