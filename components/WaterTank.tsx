"use client";

import React, { useEffect, useState } from "react";

interface WaterTankProps {
  percent: number;
  stressPercent: number;
  variant: "water" | "run";
  /** Tailwind size classes, e.g. "w-16 h-28" */
  sizeClass?: string;
  stressLabel: string;
}

/**
 * The "Pani Khata" vessel: soil moisture drawn as water in a tank, with a
 * dashed red line where the crop starts to suffer. Fills up on mount.
 */
export function WaterTank({
  percent,
  stressPercent,
  variant,
  sizeClass = "w-16 h-28",
  stressLabel,
}: WaterTankProps) {
  const [fill, setFill] = useState(0);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => setFill(percent));
    return () => window.cancelAnimationFrame(id);
  }, [percent]);

  const isWater = variant === "water";

  return (
    <div
      role="img"
      aria-label={`${percent}%`}
      className={`relative ${sizeClass} rounded-[14px] tank-vessel overflow-hidden flex flex-col justify-end shrink-0`}
    >
      <div
        className={`relative w-full transition-[height] duration-700 ease-out ${
          isWater ? "tank-fill-blue" : "tank-fill-run"
        }`}
        style={{ height: `${fill}%` }}
      >
        <svg
          className={`absolute -top-1.5 inset-x-0 w-[120%] h-2.5 tank-wave ${
            isWater ? "text-water" : "text-run"
          }`}
          viewBox="0 0 64 10"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0 5 Q 16 1, 32 5 T 64 5" fill="none" stroke="currentColor" strokeWidth={2} />
        </svg>
      </div>

      <div
        className="absolute inset-x-0 border-t-2 border-dashed border-alert pointer-events-none"
        style={{ bottom: `${stressPercent}%` }}
        title={stressLabel}
      />
    </div>
  );
}
