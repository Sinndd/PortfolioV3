import type { Metadata, Viewport } from "next";
import { Syne, Manrope } from "next/font/google";
import "./globals.css";
import SmoothScroll from "@/components/SmoothScroll";
import Cursor from "@/components/Cursor";
import Noise from "@/components/Noise";
import Backdrop from "@/components/Backdrop";
import Navigation from "@/components/Navigation";
import ScrollProgress from "@/components/ScrollProgress";
import SectionRail from "@/components/SectionRail";
import Toaster from "@/components/Toaster";

const syne = Syne({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-syne",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Nathan Delestre — Full-stack Developer",
  description:
    "Full-stack developer crafting fast, considered products end-to-end. Selected work and contact.",
  openGraph: {
    title: "Nathan Delestre — Full-stack Developer",
    description:
      "Full-stack developer crafting fast, considered products end-to-end.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#0A0A0A",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${syne.variable} ${manrope.variable}`}>
      <body className="bg-ink-900 font-body text-ink-50 antialiased">
        <Backdrop />
        <Noise />
        <Cursor />
        <ScrollProgress />
        <SmoothScroll>
          <Navigation />
          <SectionRail />
          <main className="relative z-10">{children}</main>
        </SmoothScroll>
        <Toaster />
      </body>
    </html>
  );
}
