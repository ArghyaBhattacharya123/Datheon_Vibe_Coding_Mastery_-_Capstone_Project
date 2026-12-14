import type { Metadata } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import { Navbar } from "@/components/landing/Navbar";
import { SkyBackground } from "@/components/theme/SkyBackground";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { BRAND_NAME } from "@/lib/site";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: `${BRAND_NAME} — Coffee Discovery & AI Barista`,
  description:
    "An interactive digital coffeehouse that helps you find a drink that suits your mood and taste.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${plusJakartaSans.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full bg-transparent text-fg font-sans flex flex-col">
        <ThemeProvider>
          <SkyBackground />
          <Navbar />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
