import type React from "react";
import type { VerdictAction } from "@/i18n";
import { AlertTriangleIcon, CanalGateIcon, TubewellOffIcon, TubewellOnIcon } from "@/components/Icons";

/** One place that decides what each verdict looks like (colour + icon, never colour alone). */
export const VERDICT_THEME: Record<
  VerdictAction,
  { text: string; fill: string; solid: string; ink: string; shadow: string; dot: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  skip: { text: "text-skip", fill: "bg-skip-fill", solid: "bg-skip", ink: "text-skip-ink", shadow: "verdict-shadow-skip", dot: "bg-skip", Icon: TubewellOffIcon },
  run: { text: "text-run", fill: "bg-run-fill", solid: "bg-run", ink: "text-run-ink", shadow: "verdict-shadow-run", dot: "bg-run", Icon: TubewellOnIcon },
  turn: { text: "text-turn", fill: "bg-turn-fill", solid: "bg-turn", ink: "text-turn-ink", shadow: "verdict-shadow-turn", dot: "bg-turn", Icon: CanalGateIcon },
  alert: { text: "text-alert", fill: "bg-alert-fill", solid: "bg-alert", ink: "text-alert-ink", shadow: "verdict-shadow-alert", dot: "bg-alert", Icon: AlertTriangleIcon },
};
