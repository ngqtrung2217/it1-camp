import type { Metadata } from "next";
import { Orbitron, JetBrains_Mono } from "next/font/google";
import { Toaster } from "react-hot-toast";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const orbitron = Orbitron({
  variable: "--font-orbitron",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "IT1-CAMP | Game Station Control",
  description:
    "Centralized Station Management System - Midnight Black & Neon Theme",
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className="dark">
      <body
        className={`${orbitron.variable} ${jetbrainsMono.variable} antialiased bg-black text-white min-h-screen grid-background`}
      >
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: "#0a0a0a",
              color: "#ededed",
              border: "1px solid #222",
              fontFamily: "var(--font-jetbrains)",
              fontSize: "14px",
            },
            success: {
              iconTheme: {
                primary: "#39FF14",
                secondary: "#0a0a0a",
              },
              style: {
                borderColor: "#39FF14",
              },
            },
            error: {
              iconTheme: {
                primary: "#FF073A",
                secondary: "#0a0a0a",
              },
              style: {
                borderColor: "#FF073A",
              },
            },
          }}
        />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
