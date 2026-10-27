import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geist = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Aksara Smart Farming",
  description: "Dashboard monitoring dan kontrol greenhouse Aksara",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${geist.variable} antialiased`}>
      <body suppressHydrationWarning className="bg-[#F1F8F4] font-[family-name:var(--font-geist-sans)] text-[#29443A]">{children}</body>
    </html>
  );
}
