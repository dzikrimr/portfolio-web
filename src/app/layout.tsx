import type { Metadata, Viewport } from "next";
import { Shippori_Mincho } from "next/font/google";
import { AnalyticsTracker } from "@/components/AnalyticsTracker";
import { DynamicIslandNav } from "@/components/DynamicIslandNav";
import { getSiteSettings } from "@/app/actions";
import "./globals.css";

const fontDisplay = Shippori_Mincho({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Dzikri Murtadlo",
  description:
    "Portfolio of Dzikri Murtadlo, software engineer building backend systems, applied AI, and mobile applications.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

const themeInitScript = `
(function() {
  try {
    var stored = localStorage.getItem('dspace-theme');
    var theme = stored === 'dark' ? 'dark' : 'light';
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getSiteSettings();
  const brandName = settings
    ? `${settings.firstName} ${settings.lastName}`.trim() || "Dzikri Murtadlo"
    : "Dzikri Murtadlo";

  return (
    <html lang="en" suppressHydrationWarning className={fontDisplay.variable}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="antialiased selection:bg-[var(--ink-primary)] selection:text-[var(--surface-canvas)]">
        <AnalyticsTracker />
        <DynamicIslandNav
          brandName={brandName}
          musicPlaylistId={settings?.musicPlaylistId ?? ""}
          musicFallbackVideoId={settings?.musicFallbackVideoId ?? ""}
          musicShuffle={settings?.musicShuffle ?? false}
          musicVolume={settings?.musicVolume ?? 70}
        />
        {children}
      </body>
    </html>
  );
}
