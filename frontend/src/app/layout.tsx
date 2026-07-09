import type { Metadata } from "next";
import { Space_Grotesk, Inter, IBM_Plex_Mono } from "next/font/google";
import { Providers } from "./providers";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ErrorBoundary, ErrorState } from "@/components/feedback/ErrorBoundary";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Spectra — Explainable Deepfake Investigation",
  description:
    "A multi-agent forensic platform for explainable deepfake detection. Every verdict comes with per-agent evidence, not just a score.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${spaceGrotesk.variable} ${inter.variable} ${plexMono.variable}`}>
      <body>
        <Providers>
          <div className="flex min-h-screen flex-col">
            <Navbar />
            <div className="flex-1">
              <ErrorBoundary
                fallback={
                  <div className="mx-auto max-w-md px-6 py-24">
                    <ErrorState message="This page hit an unexpected error." />
                    <a
                      href="/"
                      className="mt-3 block text-center font-mono text-xs uppercase tracking-wide text-spectrum-cold hover:text-spectrum-mid"
                    >
                      Return to base
                    </a>
                  </div>
                }
              >
                {children}
              </ErrorBoundary>
            </div>
            <Footer />
          </div>
        </Providers>
      </body>
    </html>
  );
}
