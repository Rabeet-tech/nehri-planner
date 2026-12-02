import React from "react";

type IconProps = {
  className?: string;
};

export function TubewellOffIcon({ className = "w-6 h-6" }: IconProps) {
  return (
    <svg
      className={`${className} icon-depth`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="4" y="9" width="10" height="9" rx="2" />
      <path d="M14 14h3a2 2 0 0 1 2 2v2" />
      <path d="M4 4l16 16" />
    </svg>
  );
}

export function TubewellOnIcon({ className = "w-6 h-6" }: IconProps) {
  return (
    <svg
      className={`${className} icon-depth`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="4" y="8" width="12" height="10" rx="2" />
      <path d="M16 13h3a2 2 0 0 1 2 2v3" />
      <path d="M8 5v3" />
      <path d="M12 5v3" />
    </svg>
  );
}

export function CanalGateIcon({ className = "w-6 h-6" }: IconProps) {
  return (
    <svg
      className={`${className} icon-depth`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 20V6" />
      <path d="M20 20V6" />
      <path d="M4 10h16" />
      <path d="M9 10v10" />
      <path d="M15 10v10" />
    </svg>
  );
}

export function SpeakerIcon({ className = "w-6 h-6" }: IconProps) {
  /* Never mirror audio/play icons in RTL */
  return (
    <svg
      className={`${className} icon-depth`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M11 5L6 9H2v6h4l5 4V5z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M18.5 5.5a9 9 0 0 1 0 13" />
    </svg>
  );
}

export function CoinIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      className={`${className} icon-depth`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v10" />
      <path d="M9 10h6" />
    </svg>
  );
}

export function CheckIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      className={`${className} icon-depth`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 6L9 17l-5-5" />
    </svg>
  );
}

export function SunIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      className={`${className} icon-depth`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
    </svg>
  );
}

export function CloudIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      className={`${className} icon-depth`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M17.5 19H7a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17 9a4.5 4.5 0 0 1 .5 10z" />
    </svg>
  );
}

export function RainIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      className={`${className} icon-depth`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M17.5 16H7a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17 6a4.5 4.5 0 0 1 .5 10z" />
      <path d="M9 19v2" />
      <path d="M13 19v2" />
    </svg>
  );
}

export function DropletIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      className={`${className} icon-depth`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 2.5C12 2.5 6 9.5 6 14a6 6 0 0 0 12 0c0-4.5-6-11.5-6-11.5z" />
    </svg>
  );
}

export function MicIcon({ className = "w-6 h-6" }: IconProps) {
  return (
    <svg
      className={`${className} icon-depth`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="9" y="2" width="6" height="11" rx="3" />
      <path d="M5 10a7 7 0 0 0 14 0" />
      <path d="M12 17v4" />
      <path d="M8 21h8" />
    </svg>
  );
}

export function HomeIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      className={`${className} icon-depth`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 10.5L12 3l9 7.5" />
      <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
    </svg>
  );
}

export function WheatIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      className={`${className} icon-depth`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 21V7" />
      <path d="M12 7c-2.5 0-4-1.5-4-4 2.5 0 4 1.5 4 4z" />
      <path d="M12 7c2.5 0 4-1.5 4-4-2.5 0-4 1.5-4 4z" />
      <path d="M12 12c-2.5 0-4-1.5-4-4 2.5 0 4 1.5 4 4z" />
      <path d="M12 12c2.5 0 4-1.5 4-4-2.5 0-4 1.5-4 4z" />
    </svg>
  );
}

export function AlertTriangleIcon({ className = "w-6 h-6" }: IconProps) {
  return (
    <svg
      className={`${className} icon-depth`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Extended set — same 24px grid, 1.75 stroke, rounded joins.          */
/* ------------------------------------------------------------------ */

function LineIcon({
  className,
  children,
  depth = true,
}: {
  className: string;
  children: React.ReactNode;
  depth?: boolean;
}) {
  return (
    <svg
      className={`${className}${depth ? " icon-depth" : ""}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function SugarcaneIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <LineIcon className={className}>
      <path d="M9 21V3" />
      <path d="M9 8h0M9 13h0" />
      <path d="M7.5 8h3M7.5 13h3M7.5 18h3" />
      <path d="M9 6c2.5-2 5-2.5 8-2-1 2.5-3.5 4-8 4" />
      <path d="M9 11c-2.2-1.6-4.2-1.8-6.5-1.2 1 2 3.2 3 6.5 2.7" />
    </LineIcon>
  );
}

export function RiceIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <LineIcon className={className}>
      <path d="M12 21c0-6 1-10 5-15" />
      <path d="M14.5 9.5c1.5-.3 2.8.2 3.6 1.3-1.4.5-2.7.4-3.6-.4" />
      <path d="M13.2 13c1.6-.2 2.9.4 3.6 1.6-1.5.4-2.8.2-3.6-.7" />
      <path d="M15.8 6.6c1.4-.6 2.8-.4 3.8.5-1.3.8-2.6.9-3.8.2" />
      <path d="M12 21c0-4-1.5-7-5-9" />
    </LineIcon>
  );
}

export function CottonIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <LineIcon className={className}>
      <circle cx="12" cy="8.5" r="3" />
      <circle cx="8.5" cy="11.5" r="2.6" />
      <circle cx="15.5" cy="11.5" r="2.6" />
      <path d="M12 14.5V21" />
      <path d="M9 16.5l3 2 3-2" />
    </LineIcon>
  );
}

/** Points "forward" in reading direction; flips automatically in RTL. */
export function ChevronIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <LineIcon className={`${className} rtl:-scale-x-100`} depth={false}>
      <path d="M9 6l6 6-6 6" />
    </LineIcon>
  );
}

/** Points "back" in reading direction; flips automatically in RTL. */
export function BackIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <LineIcon className={`${className} rtl:-scale-x-100`} depth={false}>
      <path d="M15 6l-6 6 6 6" />
    </LineIcon>
  );
}

export function ClockIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <LineIcon className={className}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </LineIcon>
  );
}

export function BellIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <LineIcon className={className}>
      <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z" />
      <path d="M10 20.5a2 2 0 0 0 4 0" />
    </LineIcon>
  );
}

export function ShareIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <LineIcon className={className}>
      <path d="M12 3v12" />
      <path d="M8 7l4-4 4 4" />
      <path d="M5 12v6.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V12" />
    </LineIcon>
  );
}

export function PhoneIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <LineIcon className={className}>
      <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
      <path d="M11 18.5h2" />
    </LineIcon>
  );
}

export function SolarIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <LineIcon className={className}>
      <path d="M4 14h16l-2.5 6h-11z" />
      <path d="M12 14v6M8.5 14l-1 6M15.5 14l1 6" />
      <circle cx="12" cy="6.5" r="2.2" />
      <path d="M12 2v.8M16.5 6.5h.8M7.5 6.5h-.8M15.2 3.3l-.6.6M8.8 3.3l.6.6" />
    </LineIcon>
  );
}

export function BoltIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <LineIcon className={className}>
      <path d="M13 2.5L5.5 13.5H12l-1 8 7.5-11H12z" />
    </LineIcon>
  );
}

export function FuelIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <LineIcon className={className}>
      <path d="M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16" />
      <path d="M3.5 21h13" />
      <path d="M7.5 7.5h5" />
      <path d="M15 10h2a1.5 1.5 0 0 1 1.5 1.5v4.5a1.5 1.5 0 0 0 3 0V8.5L19 6" />
    </LineIcon>
  );
}

export function PlusIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <LineIcon className={className} depth={false}>
      <path d="M12 5v14M5 12h14" />
    </LineIcon>
  );
}

export function MinusIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <LineIcon className={className} depth={false}>
      <path d="M5 12h14" />
    </LineIcon>
  );
}

/** Replay arrow — a media control, never mirrored. */
export function ReplayIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <LineIcon className={className} depth={false}>
      <path d="M4 12a8 8 0 1 0 2.4-5.7" />
      <path d="M4 4v4.5h4.5" />
    </LineIcon>
  );
}

export function CodeIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <LineIcon className={className} depth={false}>
      <path d="M8 8l-4 4 4 4M16 8l4 4-4 4" />
    </LineIcon>
  );
}

export function SparkIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <LineIcon className={className}>
      <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
    </LineIcon>
  );
}
