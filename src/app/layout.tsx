import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import { AppShell } from "@/components/app-shell";
import { SyncProvider } from "@/components/cloud-sync";
import "./globals.css";

const plex = IBM_Plex_Sans({ variable: "--font-plex", subsets: ["latin"], weight: ["400", "500", "600"] });
const plexMono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  title: "Engineering Match — Le Tinder des écoles d'ingénieurs",
  description: "Découvrir, comparer et suivre ses candidatures en école d'ingénieurs après un BUT.",
  appleWebApp: { capable: true, title: "EngMatch", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#0b0d14",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${plex.variable} ${plexMono.variable} dark h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full">
        <SyncProvider>
          <AppShell>{children}</AppShell>
        </SyncProvider>
      </body>
    </html>
  );
}
