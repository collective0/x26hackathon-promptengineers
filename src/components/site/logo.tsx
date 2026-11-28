import { useId } from "react";

/**
 * The TurnOver mark: a pitched roof and walls with a turning arrow inside,
 * drawn as separate strokes so the intro can draw it line by line.
 */
export const MARK_PATHS = [
  "M9 31 L32 10 L55 31",
  "M15.5 26 V54 H48.5 V26",
  "M39.7 36.2 A8.2 8.2 0 1 1 32 30.8",
  "M32 30.8 L28.2 27.2",
  "M32 30.8 L28.2 34.4",
];

type MarkProps = {
  size?: number;
  className?: string;
  /** "metal" paints the strokes with the bronze gradient. */
  tone?: "metal" | "current";
  strokeWidth?: number;
  title?: string;
};

export function Mark({ size = 40, className, tone = "metal", strokeWidth = 2.6, title }: MarkProps) {
  const id = useId();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <linearGradient id={id} x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#f1dcc0" />
          <stop offset="0.45" stopColor="#c9a57c" />
          <stop offset="0.78" stopColor="#a47c52" />
          <stop offset="1" stopColor="#e3c8a4" />
        </linearGradient>
      </defs>
      {MARK_PATHS.map((d) => (
        <path
          key={d}
          d={d}
          stroke={tone === "metal" ? `url(#${id})` : "currentColor"}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}

export function Wordmark({ className, sub = true }: { className?: string; sub?: boolean }) {
  return (
    <span className={`flex flex-col leading-none ${className ?? ""}`}>
      <span className="font-display text-[1.06rem] tracking-[0.3em]">
        <span className="font-light">TURN</span>
        <span className="font-semibold">OVER</span>
      </span>
      {sub ? (
        <span className="mt-[7px] font-display text-[0.52rem] font-medium tracking-[0.34em] opacity-70">
          RENTAL INTELLIGENCE
        </span>
      ) : null}
    </span>
  );
}
