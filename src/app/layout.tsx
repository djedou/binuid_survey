import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Investor Interest Survey",
  description: "Early-stage investor interest survey",
  robots: "noindex, nofollow",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
