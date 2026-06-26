import type { Metadata } from "next";
import "./globals.css";
import { CartProvider } from "@/context/CartContext";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: {
    template: "%s | Antigravity Boutique",
    default: "Antigravity | Luxury Literature & Outdoor Exploration",
  },
  description: "Exquisite rare books and high-end outdoor equipment crafted for the elite explorer.",
  keywords: ["luxury books", "outdoor boutique", "survival literature", "trail reading", "fine books"],
  authors: [{ name: "Antigravity Team" }],
};

export default function RootLayout({
  children,
  }: Readonly<{
    children: React.ReactNode;
  }>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#050B14] text-cream">
        <CartProvider>
          <Header />
          <main className="flex-grow flex flex-col">
            {children}
          </main>
          <Footer />
        </CartProvider>
      </body>
    </html>
  );
}
