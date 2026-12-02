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
