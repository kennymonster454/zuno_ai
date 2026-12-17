import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Zuno Cloud AI",
  description: "Chat with Zuno, powered by Vercel AI Gateway.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
