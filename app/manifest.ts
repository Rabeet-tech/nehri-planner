import type { MetadataRoute } from "next";

/** Installable on Android/iOS home screens: "Add to Home screen". */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "نہری پلانر · Nehri Planner",
    short_name: "نہری پلانر",
    description: "اپنی نہری واری کا بہترین استعمال — Make every canal turn count.",
    lang: "ur",
    dir: "rtl",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#FBF7EE",
    theme_color: "#FBF7EE",
    categories: ["productivity", "utilities", "weather"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "رات کی اطلاع · Tonight's alert", url: "/alert", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "بولیں · Ask by voice", url: "/voice", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "بچت · Savings", url: "/savings", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
