import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Providers } from "@/components/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Arutha — RPG Pengembangan Diri",
    template: "%s · Arutha",
  },
  description:
    "Arutha mengubah hidup nyata menjadi permainan RPG: lima dimensi kehidupan (JIWA, RAGA, HARTA, ILMU, KARMA), misi harian, level, XP, streak, dan pendamping AI pribadi.",
  applicationName: "Arutha",
  keywords: ["Arutha", "pengembangan diri", "RPG", "misi harian", "produktivitas"],
};

export const viewport: Viewport = {
  themeColor: "#0a0913",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body className="min-h-dvh antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
