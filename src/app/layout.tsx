import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { AppShell } from "@/components/app-shell";
import { SyncProvider } from "@/components/cloud-sync";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Engineering Match — Le Tinder des écoles d'ingénieurs",
  description: "Découvrir, comparer et suivre ses candidatures en école d'ingénieurs après un BUT.",
  appleWebApp: { capable: true, title: "EngMatch", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#070b16",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${inter.variable} dark h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full">
        <SyncProvider>
          <AppShell>{children}</AppShell>
        </SyncProvider>
      </body>
    </html>
  );
}
