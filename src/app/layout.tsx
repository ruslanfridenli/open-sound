import type { Metadata } from "next";
import { AudioPlayerProvider } from "@/components/audio-player-context";
import "./globals.css";

export const metadata: Metadata = {
  title: "open sound — find music that's free to use",
  description: "search and download openly licensed music from jamendo and the internet archive.",
  applicationName: "open sound"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body><AudioPlayerProvider>{children}</AudioPlayerProvider></body>
    </html>
  );
}
