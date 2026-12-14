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

const SITE_TITLE = `${BRAND_NAME} — Mood & Taste Coffee Discovery`;
const SITE_DESCRIPTION =
  "An interactive digital coffeehouse that helps everyday drinkers discover espresso, filter, and café classics by mood and flavor.";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  ),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    type: "website",
    siteName: BRAND_NAME,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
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
