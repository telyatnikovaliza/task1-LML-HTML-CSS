import type { Metadata } from "next";
import localFont from "next/font/local";
import { MoodProvider } from "@/components/mood";
import "./globals.css";

const uncage = localFont({
  src: "./fonts/UNCAGE-VF.ttf",
  variable: "--font-uncage",
  weight: "400 700",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Хоуми",
  description: "Как прижиться в новом районе, если переехала одна",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru" className={uncage.variable}>
      <body>
        <MoodProvider>{children}</MoodProvider>
      </body>
    </html>
  );
}
