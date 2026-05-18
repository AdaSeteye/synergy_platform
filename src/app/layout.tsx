import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Synergy | Smart Manufacturing & Customer Platform",
  description:
    "Stainless steel manufacturing and trading — automated quotations, inventory, orders, and 3D product design.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
