import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fesnuk – Log In or Sign Up",
  description: "Fesnuk helps you connect and share with the people in your life.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[#e9ebee] text-[#1d2129]">{children}</body>
    </html>
  );
}
