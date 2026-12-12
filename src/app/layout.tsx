import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk } from "next/font/google";
import { Providers } from "@/components/layout/Providers";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CommandPalette } from "@/components/layout/CommandPalette";
import "./globals.css";

const hanken = Hanken_Grotesk({ subsets: ["latin", "latin-ext"], variable: "--font-hanken", display: "swap" });

const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "THE WEAPON INDEX — Interactive 3D Weapons Database", template: "%s — THE WEAPON INDEX" },
  description:
    "An interactive, sourced archive of firearms and missile systems from around the world: classifications, histories, manufacturers, countries of origin and licensed 3D models.",
  applicationName: "THE WEAPON INDEX",
  openGraph: {
    type: "website",
    siteName: "THE WEAPON INDEX",
    title: "THE WEAPON INDEX — Interactive 3D Weapons Database",
    description: "The world's weapons. One interactive archive.",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={hanken.variable}
      suppressHydrationWarning
    >
      <body className="min-h-dvh overflow-x-clip">
        <a
          href="#main"
          className="pill pill-volt fixed left-4 top-4 z-[200] h-11 -translate-y-24 px-5 text-sm transition-transform focus:translate-y-0"
        >
          Skip to content
        </a>
        <Providers>
          <Navbar />
          <main id="main" tabIndex={-1} className="relative">
            {children}
          </main>
          <Footer />
          <CommandPalette />
        </Providers>
      </body>
    </html>
  );
}
