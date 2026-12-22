import type { Metadata } from "next";
import { EvidenceProvider } from "@/components/evidence/EvidenceProvider";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { FundSearchProvider } from "@/components/search/FundSearch";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "FundPrism: mutual fund analysis, open to everyone", template: "%s | FundPrism" },
  description:
    "Free, interactive mutual fund charts with no login. See how a fund ranks, how it behaved in bad markets and what drove its return.",
};

/** Runs before the page is drawn, so a dark-theme visitor never sees a white flash. */
const THEME_SCRIPT = `(function(){var t;try{t=localStorage.getItem("theme")}catch(e){}if(t!=="dark"&&t!=="light")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-paper focus:p-3">
          Skip to content
        </a>
        <EvidenceProvider>
          <FundSearchProvider>
            <Header />
            <main id="main">{children}</main>
            <Footer />
          </FundSearchProvider>
        </EvidenceProvider>
      </body>
    </html>
  );
}
