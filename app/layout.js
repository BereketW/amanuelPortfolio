import { Archivo, Geist_Mono, Noto_Sans_Ethiopic } from "next/font/google";
import "./globals.css";
import { mediaUrl } from "@/lib/media";

const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
});

// Small uppercase labels in the reel only; not needed for the first paint.
const mono = Geist_Mono({
  subsets: ["latin"],
  weight: ["600"],
  variable: "--font-geist-mono",
  display: "swap",
  preload: false,
});

const ethiopic = Noto_Sans_Ethiopic({
  subsets: ["ethiopic"],
  weight: ["500", "700"],
  variable: "--font-noto-ethiopic",
  display: "swap",
  // Only a few Ge'ez words use it; don't let it compete with the first paint.
  preload: false,
});

export const metadata = {
  title: "Amanuel Teferi — Video editor",
  description:
    "Amanuel Teferi edits video of every length for brands and creators: reels, ads, YouTube episodes and long-form, captioned in Amharic and English.",
  openGraph: {
    title: "Amanuel Teferi — Video editor",
    description:
      "Short and long edits for brands and creators, captioned in Amharic and English.",
    images: [mediaUrl("og.jpg")],
  },
};

export const viewport = {
  themeColor: "#eeecea",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${archivo.variable} ${mono.variable} ${ethiopic.variable}`}>
      <body>{children}</body>
    </html>
  );
}
