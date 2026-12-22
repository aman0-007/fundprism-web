import type { Metadata } from "next";
import { EvidenceProvider } from "@/components/evidence/EvidenceProvider";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "FundPrism: mutual fund analysis, open to everyone", template: "%s | FundPrism" },
  description:
    "Free, interactive mutual fund charts with no login. See how a fund ranks, how it behaved in bad markets and what drove its return. Sample data.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-paper focus:p-3">
          Skip to content
        </a>
        <EvidenceProvider>
          <Header />
          <main id="main">{children}</main>
          <Footer />
        </EvidenceProvider>
      </body>
    </html>
  );
}
