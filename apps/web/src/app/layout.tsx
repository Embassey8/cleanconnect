import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { SlashSearch } from "@/components/shell/SlashSearch";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: "CleanConnect — cleaning, laundry and car wash in Nigeria",
  description: "Book verified cleaners, laundry shops and managed car wash across Nigeria. Pay from your wallet and track every order.",
  openGraph: { title: "CleanConnect", description: "Verified cleaning, laundry and car wash, booked in minutes.", type: "website", locale: "en_NG" },
};

export const viewport: Viewport = { themeColor: "#0B6B57", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${jakarta.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col"><SlashSearch />{children}</body>
    </html>
  );
}
