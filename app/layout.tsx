import type { Metadata } from "next";
import { Be_Vietnam_Pro, Inter, Noto_Sans_Arabic } from "next/font/google";
import { FeedbackButton } from "@/components/FeedbackButton";
import { Header } from "@/components/Header";
import { SiteVisit } from "@/components/SiteVisit";
import { VisitCounter } from "@/components/VisitCounter";
import "./globals.css";
import "./home-fidelity.css";

export const metadata: Metadata = {
  title: "YunChinese | Chinese Knowledge & Practice",
  description: "A Chinese learning library with clear explanations, connected knowledge, and focused practice.",
};

// Interface fonts, chosen per page language in globals.css (--font-ui):
// Vietnamese → Be Vietnam Pro, English → Inter, Arabic → Noto Sans Arabic.
// Chinese text keeps its own CJK stack. Browsers download a font only when text uses it.
const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-be-vietnam-pro",
});
const inter = Inter({
  subsets: ["latin", "vietnamese"],
  display: "swap",
  variable: "--font-inter",
});
const notoSansArabic = Noto_Sans_Arabic({
  subsets: ["arabic"],
  display: "swap",
  preload: false,
  variable: "--font-noto-sans-arabic",
});

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${beVietnamPro.variable} ${inter.variable} ${notoSansArabic.variable}`}>
      <body>
        <Header />
        {children}
        <FeedbackButton />
        <VisitCounter />
        <SiteVisit />
      </body>
    </html>
  );
}
