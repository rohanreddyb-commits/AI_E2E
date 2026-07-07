import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Agentic Tester — AI-Powered QA IDE",
  description: "AI-powered E2E testing, visual UI/UX audits, content spelling diagnostics, and conversation logs fix recommendations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable} light h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-bg-page text-on-surface">{children}</body>
    </html>
  );
}

