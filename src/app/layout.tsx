import type { Metadata, Viewport } from "next";
import { Playfair_Display, Inter } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/context/CartContext";
import { BottomNav } from "@/components/customer/BottomNav";
import { StickyCartBar } from "@/components/customer/StickyCartBar";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Desi Swaad — The Eatery | Digital Table Ordering",
  description: "Browse our menu and order freshly prepared Indian dishes directly from your table. Kulkarni Baug, Nashik.",
  icons: {
    icon: "/favicon.ico",
  },
};

export const viewport: Viewport = {
  themeColor: "#123326",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${playfair.variable} ${inter.variable}`}>
      <body className="font-sans antialiased text-charcoal-900 bg-cream-100 min-h-screen selection:bg-mustard-500 selection:text-forest-950 flex flex-col">
        <CartProvider>
          <div className="flex-1 pb-20">
            {children}
          </div>
          <StickyCartBar />
          <BottomNav />
        </CartProvider>
      </body>
    </html>
  );
}
