import type { Metadata, Viewport } from "next";
import "@fontsource/poppins/300.css";
import "@fontsource/poppins/400.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fontsource/poppins/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Ina TechFM · Employee portal", template: "%s · Ina TechFM" },
  description: "Employee portal for Ina TechFM and Ina SpaceWorks",
  robots: { index: false, follow: false }
};
export const viewport: Viewport = { themeColor: "#0B2A4A", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  );
}
