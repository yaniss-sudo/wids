import type { Metadata, Viewport } from "next";
import { Montserrat, Inter } from "next/font/google";
import "./globals.css";

// Montserrat = judul (seperti referensi landing), Inter = UI & data (seperti referensi dasbor)
const montserrat = Montserrat({ variable: "--font-montserrat", subsets: ["latin"], weight: ["500", "600", "700", "800"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "AXEN WiFi",
  description: "Portal voucher Wi-Fi instan dan dashboard monitoring jaringan AXEN.",
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eef3f0" },
    { media: "(prefers-color-scheme: dark)", color: "#07110f" },
  ],
};

// Jalan sebelum React: terapkan tema tersimpan supaya tidak berkedip. Default = terang.
const THEME_SCRIPT = `try{var t=localStorage.getItem('axen-theme');document.documentElement.dataset.theme=t==='dark'?'dark':'light'}catch(e){document.documentElement.dataset.theme='light'}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" data-theme="light" suppressHydrationWarning className={`${montserrat.variable} ${inter.variable} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col font-sans selection:bg-brand-400/30">
        {children}
      </body>
    </html>
  );
}
