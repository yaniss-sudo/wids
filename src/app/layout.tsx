import type { Metadata } from "next";
import { Montserrat, Inter } from "next/font/google";
import "./globals.css";

// Montserrat = judul (seperti referensi landing), Inter = UI & data (seperti referensi dasbor)
const montserrat = Montserrat({ variable: "--font-montserrat", subsets: ["latin"], weight: ["500", "600", "700", "800"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "AXEN WiFi",
  description: "Portal voucher Wi-Fi instan dan dashboard monitoring jaringan AXEN.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${montserrat.variable} ${inter.variable} h-full antialiased dark`}>
      <body className="min-h-full flex flex-col bg-[#07110f] font-sans text-slate-100 selection:bg-brand-400/30 selection:text-brand-100">
        {children}
      </body>
    </html>
  );
}
