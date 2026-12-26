import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toast";
import Navbar from "@/components/navbar";
import Footer from "@/components/footer";
import Assistant from "@/components/assistant";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata = {
  title: "Bechedaw.com — Community Buy & Sell Marketplace",
  description: "Buy and sell pre-owned goods in your community. Verified sellers, moderated listings, secure checkout.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
        <Assistant />
        <Toaster />
      </body>
    </html>
  );
}
