import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export function TargetIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <circle cx="12" cy="12" r="8.2" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
      <path d="M12 1.6v3.4M12 19v3.4M1.6 12H5M19 12h3.4" />
    </svg>
  );
}

export function ClockIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <circle cx="12" cy="12" r="8.6" />
      <path d="M12 7.2V12l3.2 2" />
    </svg>
  );
}

export function LayersIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M12 3.2 3.4 7.6 12 12l8.6-4.4L12 3.2Z" />
      <path d="m3.4 12.2 8.6 4.4 8.6-4.4" />
      <path d="m3.4 16.6 8.6 4.4 8.6-4.4" />
    </svg>
  );
}

export function InfinityIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M7.3 8.1c-2.3 0-4 1.7-4 3.9s1.7 3.9 4 3.9c3.6 0 5.8-7.8 9.4-7.8 2.3 0 4 1.7 4 3.9s-1.7 3.9-4 3.9c-3.6 0-5.8-7.8-9.4-7.8Z" />
    </svg>
  );
}

export function SoundOnIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M4.5 9.6h3.2L12 6.2v11.6L7.7 14.4H4.5z" />
      <path d="M15.4 9.2a4 4 0 0 1 0 5.6M17.9 6.6a7.6 7.6 0 0 1 0 10.8" />
    </svg>
  );
}

export function SoundOffIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M4.5 9.6h3.2L12 6.2v11.6L7.7 14.4H4.5z" />
      <path d="m16 9.5 5 5M21 9.5l-5 5" />
    </svg>
  );
}

export function PauseIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M9 5.5v13M15 5.5v13" strokeWidth="2.4" />
    </svg>
  );
}

export function PlayIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M8.2 5.6a1 1 0 0 1 1.53-.85l9.1 6.4a1 1 0 0 1 0 1.7l-9.1 6.4a1 1 0 0 1-1.53-.85V5.6Z" />
    </svg>
  );
}

export function HomeIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="m3.6 10.7 8.4-7 8.4 7" />
      <path d="M5.6 9.4v9.3h12.8V9.4" />
      <path d="M10 18.7v-5h4v5" />
    </svg>
  );
}

export function RestartIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M4.2 12a7.8 7.8 0 1 0 2.4-5.6" />
      <path d="M4.3 4.4v4.2h4.2" />
    </svg>
  );
}

export function TrophyIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M7.4 4h9.2v4.3a4.6 4.6 0 0 1-9.2 0V4Z" />
      <path d="M7.4 5.4H4.6v1.3a3.2 3.2 0 0 0 3.2 3.2M16.6 5.4h2.8v1.3a3.2 3.2 0 0 1-3.2 3.2" />
      <path d="M12 12.9v4.2M8.6 20h6.8M9.8 17.1h4.4" />
    </svg>
  );
}

export function BulletIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M9 20.4V10a3 3 0 0 1 6 0v10.4" />
      <path d="M8.2 20.4h7.6" />
      <path d="M12 3.2v3" />
    </svg>
  );
}

export function HelpIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <circle cx="12" cy="12" r="8.6" />
      <path d="M9.6 9.3a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2.9-1.2 1.8" />
      <circle cx="12" cy="16.6" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function FlameIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M13.2 2.3c.4 3.1-1.4 4.6-2.8 5.9-1.6 1.5-3.2 3-3.2 5.7A5.9 5.9 0 0 0 13 19.8c3.2 0 5.7-2.4 5.7-5.6 0-2.6-1.4-4.3-2.9-6.1-.6-.7-1.3-1.5-1.8-2.4-.3-.6-.6-1.4-.8-3.4Z" />
      <path d="M11.6 12.1c.2 1.5-.7 2.3-1.4 3-.6.6-1.1 1.2-1.1 2.2a2.9 2.9 0 0 0 2.9 2.9c1.6 0 2.9-1.2 2.9-2.9 0-1.3-.7-2.2-1.5-3.1-.4-.5-.9-1-1.2-1.7-.2-.4-.4-.8-.6-.4Z" fill="#2a1405" opacity=".35" />
    </svg>
  );
}
