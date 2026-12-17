import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gooby Cloud AI",
  description: "Chat with Gooby, powered by Vercel AI Gateway.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
