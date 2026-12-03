import "material-symbols/outlined.css";
import type { Metadata, Viewport } from "next";
import "./globals.css";
import { TumbuhKuProvider } from "@/context/TumbuhKuContext";

export const metadata: Metadata = {
  title: "SiPenting — Sistem Informasi Pemantauan Stunting",
  description:
    "SiPenting (Sistem Informasi Pemantauan Stunting) untuk pemantauan pertumbuhan balita dan deteksi dini stunting bagi kader Posyandu dan orang tua.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#00652c",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className="h-full antialiased scroll-smooth overflow-x-hidden" suppressHydrationWarning>
      <body className="min-h-dvh flex flex-col font-sans bg-surface text-on-surface overflow-x-hidden" suppressHydrationWarning>
        <TumbuhKuProvider>{children}</TumbuhKuProvider>
      </body>
    </html>
  );
}
