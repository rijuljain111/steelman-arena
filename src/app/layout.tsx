import type { Metadata } from "next";
import "./globals.css";
import { ByokKeyBar } from "@/components/ByokKeyBar";

export const metadata: Metadata = {
  title: "Steelman Arena | Adversarial AI Debate & Pitch Sparring",
  description:
    "Test your startup pitch, thesis, or debate stance against a Skeptical VC, Strict Professor, or Devil's Advocate Judge with live argument scoring.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased selection:bg-amber-500/30 selection:text-amber-200">
        {children}
        <ByokKeyBar />
      </body>
    </html>
  );
}
