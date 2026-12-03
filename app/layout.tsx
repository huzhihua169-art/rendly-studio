import type { Metadata } from "next";
import { Caveat, Inter, Noto_Sans_SC, Playfair_Display } from "next/font/google";
import "./globals.css";

const playfair = Playfair_Display({
  variable: "--font-serif",
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
});

const caveat = Caveat({
  variable: "--font-hand",
  subsets: ["latin"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const notoSansSc = Noto_Sans_SC({
  variable: "--font-noto-sc",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Rendly — AI Modular Desk Design Studio",
  description:
    "Editorial Furniture Moodboard & Modular Desk Studio · Design → Build → Live",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="zh-CN"
      className={`${playfair.variable} ${caveat.variable} ${inter.variable} ${notoSansSc.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F6F1E7] text-[#24211E] selection:bg-[#C7A47C]/30 selection:text-[#24211E]">
        {children}
      </body>
    </html>
  );
}
