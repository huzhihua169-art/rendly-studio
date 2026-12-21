import type { Metadata } from "next";
import { Caveat, Noto_Sans_SC, Poppins } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const caveat = Caveat({
  variable: "--font-hand",
  subsets: ["latin"],
  display: "swap",
});

const notoSansSc = Noto_Sans_SC({
  variable: "--font-noto-sc",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Rendly Studio — Modular Workspace Configurator",
  description:
    "Warm Architectural Studio · Design your ideal workspace, piece by piece.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${poppins.variable} ${caveat.variable} ${notoSansSc.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#EAE6DD] text-[#282A27] selection:bg-[#34483A]/15 selection:text-[#282A27]">
        {children}
      </body>
    </html>
  );
}
