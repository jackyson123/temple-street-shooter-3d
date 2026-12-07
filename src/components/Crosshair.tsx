"use client";

interface CrosshairProps {
  x: number;
  y: number;
  visible: boolean;
  mark: number;
  tone: "hit" | "blocked" | "miss";
  fever: boolean;
}

export default function Crosshair({ x, y, visible, mark, tone, fever }: CrosshairProps) {
  if (!visible) return null;
  const color = tone === "blocked" ? "#ff8f74" : fever ? "#ffd166" : "#8ff4ff";
  return (
    <div
      className="pointer-events-none absolute z-20 h-16 w-16 -translate-x-1/2 -translate-y-1/2"
      style={{ left: x, top: y }}
      data-testid="crosshair"
      aria-hidden
    >
      <svg viewBox="0 0 64 64" className="h-full w-full overflow-visible">
        <g
          stroke={color}
          strokeWidth="1.6"
          strokeLinecap="round"
          style={{ filter: `drop-shadow(0 0 4px ${color})` }}
          opacity={0.95}
        >
          <path d="M32 4v12" />
          <path d="M32 48v12" />
          <path d="M4 32h12" />
          <path d="M48 32h12" />
        </g>
        <circle cx="32" cy="32" r="1.7" fill={color} style={{ filter: `drop-shadow(0 0 4px ${color})` }} />
        <circle cx="32" cy="32" r="9" fill="none" stroke={color} strokeWidth="0.8" opacity="0.22" />
      </svg>

      {mark > 0 && (
        <svg key={mark} viewBox="0 0 64 64" className="hitmark" data-on="true">
          <g stroke={tone === "blocked" ? "#ff8f74" : "#fff2c8"} strokeWidth="2.2" strokeLinecap="round">
            <path d="M16 16l7 7" />
            <path d="M48 16l-7 7" />
            <path d="M16 48l7-7" />
            <path d="M48 48l-7-7" />
          </g>
        </svg>
      )}
    </div>
  );
}
