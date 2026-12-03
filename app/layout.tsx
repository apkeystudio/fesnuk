import React, { Suspense } from "react";
import type { Metadata } from "next";
import FesnukAppShell from "@/components/FesnukAppShell";
import FesnukLoadingSkeleton from "@/components/FesnukLoadingSkeleton";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fesnuk – Log In or Sign Up",
  description: "Fesnuk helps you connect and share with the people in your life.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased" data-scroll-behavior="smooth">
      <body className="min-h-full bg-[#e9ebee] text-[#1d2129]">
        <Suspense fallback={<FesnukLoadingSkeleton />}>
          <FesnukAppShell>{children}</FesnukAppShell>
        </Suspense>
      </body>
    </html>
  );
}
