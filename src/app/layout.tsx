import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CV Interview Question Generator",
  description: "Upload a resume PDF and generate likely interview questions.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
