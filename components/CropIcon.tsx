import React from "react";
import type { CropTankData } from "@/i18n";
import { CottonIcon, RiceIcon, SugarcaneIcon, WheatIcon } from "./Icons";

/** The line icon for any of the four crops. */
export function CropIcon({ crop, className }: { crop: CropTankData["id"]; className?: string }) {
  if (crop === "rice") return <RiceIcon className={className} />;
  if (crop === "sugarcane") return <SugarcaneIcon className={className} />;
  if (crop === "cotton") return <CottonIcon className={className} />;
  return <WheatIcon className={className} />;
}
