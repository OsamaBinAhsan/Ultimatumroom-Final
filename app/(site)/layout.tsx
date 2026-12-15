import type { Metadata, Viewport } from "next";
import { Sora, Figtree, Martian_Mono } from "next/font/google";
import "./globals.css";
import SiteHeader from "@/components/layout/SiteHeader";
import SiteFooter from "@/components/layout/SiteFooter";
import { siteUrl } from "@/lib/site";

const display = Sora({ subsets: ["latin"], variable: "--ff-display", weight: ["400", "500", "600", "700"] });
const body = Figtree({ subsets: ["latin"], variable: "--ff-body", weight: ["400", "500", "600"] });
const mono = Martian_Mono({ subsets: ["latin"], variable: "--ff-mono", weight: ["400", "500"] });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "UltimatumRoom: Arcade, Reviews, Recipes, Style & News", template: "%s · UltimatumRoom" },
  description: "Instant browser games with weekly coin tournaments, plus hands-on reviews, recipes, style and culture writing.",
  openGraph: { siteName: "UltimatumRoom", type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#0c0a08", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        <SiteHeader />
        <main id="main">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
