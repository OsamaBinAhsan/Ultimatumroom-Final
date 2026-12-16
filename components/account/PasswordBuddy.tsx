"use client";

/** A coin snake that grows a coin for every character you type and cheers up as the password gets stronger. */
export function passwordScore(pw: string) {
  let s = 0;
  if (pw.length >= 10) s++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  if (pw.length >= 16) s++;
  return pw.length < 10 ? Math.min(s, 1) : s;
}

const MOODS = ["Feed me characters", "Too short", "Getting there", "Solid", "Strong", "Unbreakable"];

export default function PasswordBuddy({ password }: { password: string }) {
  const n = Math.min(password.length, 18);
  const score = password.length === 0 ? 0 : Math.min(5, passwordScore(password) + 1);
  const smile = [-5, -5, -1, 2, 5, 7][score];
  const col = ["#7a746c", "#f0605a", "#f2a33d", "#e3c95a", "#7fd36b", "#3fbf8a"][score];
  const gap = 15, w = 40 + 18 * gap;
  const headX = 26 + n * gap;
  return (
    <div className="pw-buddy" aria-live="polite">
      <svg viewBox={`0 0 ${w} 60`} role="img" aria-label={`Password strength: ${MOODS[score]}`}>
        {Array.from({ length: n }, (_, i) => (
          <g key={i} className="pw-coin" style={{ transform: `translate(${20 + i * gap}px, ${32 + Math.sin(i * 0.9) * 3}px)`, animationDelay: `${i * 40}ms` }}>
            <circle r="9" fill={col} opacity={0.35 + (i / Math.max(1, n)) * 0.5} />
            <circle r="5.5" fill="none" stroke="#0c0a08" strokeOpacity=".35" strokeWidth="1.5" />
          </g>
        ))}
        <g className="pw-head" style={{ transform: `translate(${headX}px, 30px)` }}>
          <circle r="16" fill={col} />
          <circle r="11" fill="none" stroke="#0c0a08" strokeOpacity=".3" strokeWidth="2" />
          <circle cx="-5" cy="-4" r="2.2" fill="#0c0a08" className="pw-eye" />
          <circle cx="5" cy="-4" r="2.2" fill="#0c0a08" className="pw-eye" />
          <path d={`M -6 5 Q 0 ${5 + smile} 6 5`} fill="none" stroke="#0c0a08" strokeWidth="2" strokeLinecap="round" />
        </g>
      </svg>
      <span className="hud" style={{ color: col, textTransform: "none", letterSpacing: 0 }}>{MOODS[score]}</span>
    </div>
  );
}
