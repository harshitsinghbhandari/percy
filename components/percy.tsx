import { cn } from "@/lib/utils";

export type Mood = "happy" | "sad" | "thinking" | "idle";

/**
 * Percy, the mascot: a round study-buddy with a code-bracket beak. Original artwork.
 * Mood changes the eyes, so pass/fail screens can react.
 */
export function Percy({ mood = "idle", className, title = "Percy" }: { mood?: Mood; className?: string; title?: string }) {
  const eyes =
    mood === "happy" ? (
      <>
        <path d="M70 92 q10 -12 20 0" stroke="var(--foreground)" strokeWidth="6" fill="none" strokeLinecap="round" />
        <path d="M110 92 q10 -12 20 0" stroke="var(--foreground)" strokeWidth="6" fill="none" strokeLinecap="round" />
      </>
    ) : mood === "sad" ? (
      <>
        <circle cx="80" cy="92" r="15" fill="white" />
        <circle cx="120" cy="92" r="15" fill="white" />
        <circle cx="80" cy="97" r="7" fill="#1d2230" />
        <circle cx="120" cy="97" r="7" fill="#1d2230" />
        <path d="M64 74 l26 6" stroke="var(--foreground)" strokeWidth="5" strokeLinecap="round" />
        <path d="M136 74 l-26 6" stroke="var(--foreground)" strokeWidth="5" strokeLinecap="round" />
      </>
    ) : (
      <>
        <circle cx="80" cy="92" r="15" fill="white" />
        <circle cx="120" cy="92" r="15" fill="white" />
        <circle cx={mood === "thinking" ? 85 : 82} cy={mood === "thinking" ? 86 : 93} r="7" fill="#1d2230" />
        <circle cx={mood === "thinking" ? 125 : 122} cy={mood === "thinking" ? 86 : 93} r="7" fill="#1d2230" />
      </>
    );
  return (
    <svg viewBox="0 0 200 200" role="img" aria-label={title} className={cn("select-none", className)}>
      {/* body */}
      <rect x="30" y="40" width="140" height="140" rx="60" fill="var(--primary)" />
      <rect x="30" y="40" width="140" height="140" rx="60" fill="url(#percy-shine)" />
      {/* ear tufts */}
      <path d="M58 52 L48 22 L80 44 Z" fill="var(--primary-deep)" />
      <path d="M142 52 L152 22 L120 44 Z" fill="var(--primary-deep)" />
      {/* face plate */}
      <ellipse cx="100" cy="112" rx="56" ry="50" fill="var(--card)" opacity="0.18" />
      {eyes}
      {/* beak: </> */}
      <path d="M90 118 l-9 8 l9 8" stroke="var(--tested)" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M110 118 l9 8 l-9 8" stroke="var(--tested)" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M103 116 l-6 20" stroke="var(--tested)" strokeWidth="5" strokeLinecap="round" />
      {/* feet */}
      <ellipse cx="78" cy="182" rx="14" ry="6" fill="var(--tested)" />
      <ellipse cx="122" cy="182" rx="14" ry="6" fill="var(--tested)" />
      {mood === "thinking" && <circle cx="160" cy="44" r="10" fill="var(--tested)" opacity="0.9" />}
      <defs>
        <radialGradient id="percy-shine" cx="0.3" cy="0.25" r="0.8">
          <stop offset="0" stopColor="white" stopOpacity="0.28" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  );
}
