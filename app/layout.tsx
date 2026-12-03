import React, { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Noto_Nastaliq_Urdu, Noto_Sans } from "next/font/google";
import { LanguageProvider } from "@/components/LanguageProvider";
import { PlanProvider } from "@/components/PlanProvider";
import { ServiceWorker } from "@/components/ServiceWorker";
import "./globals.css";

const notoUrdu = Noto_Nastaliq_Urdu({
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--font-urdu",
  display: "swap",
});

const notoSans = Noto_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "نہری پلانر | Nehri Planner",
  description:
    "Urdu-first bilingual canal turn and tubewell planner for Punjab farmers.",
  applicationName: "Nehri Planner",
  appleWebApp: { capable: true, title: "نہری پلانر", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FBF7EE",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ur"
      dir="rtl"
      className={`${notoUrdu.variable} ${notoSans.variable} antialiased`}
    >
      <body className="min-h-screen bg-field text-ink">
        <ServiceWorker />
        <Suspense fallback={null}>
          <LanguageProvider>
            <PlanProvider>{children}</PlanProvider>
          </LanguageProvider>
        </Suspense>
      </body>
    </html>
  );
}
