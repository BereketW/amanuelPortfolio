import { Archivo, Geist_Mono, Noto_Sans_Ethiopic } from "next/font/google";
import "./globals.css";
import { mediaUrl } from "@/lib/media";
import { site } from "@/lib/site";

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

const ogImage = {
  url: mediaUrl("og.jpg"),
  width: 1200,
  height: 630,
  alt: "Amanuel Teferi, video editor: frames from his reel",
};

export const metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: `%s — ${site.name}` },
  description: site.description,
  applicationName: site.name,
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  publisher: site.name,
  category: "video production",
  keywords: [
    "video editor",
    "freelance video editor",
    "Amharic video editor",
    "Ethiopian video editor",
    "Reels editor",
    "TikTok editor",
    "YouTube video editor",
    "Amharic captions",
    "brand video editing",
    site.name,
    site.nameAmharic,
  ],
  alternates: { canonical: "/" },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-video-preview": -1, "max-snippet": -1 },
  },
  openGraph: {
    type: "profile",
    url: "/",
    siteName: site.name,
    locale: "en_US",
    title: site.title,
    description: site.description,
    firstName: "Amanuel",
    lastName: "Teferi",
    images: [ogImage],
  },
  twitter: {
    card: "summary_large_image",
    title: site.title,
    description: site.description,
    images: [ogImage],
  },
  formatDetection: { email: false, address: false, telephone: false },
};

export const viewport = {
  themeColor: "#eeecea",
  colorScheme: "light",
};

// Who this site is about, for search engines: one person, a video editor,
// with the profiles and languages he works in. Only facts from the site.
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": `${site.url}/#person`,
      name: site.name,
      alternateName: site.nameAmharic,
      jobTitle: "Video Editor",
      description: site.description,
      url: site.url,
      image: mediaUrl("og.jpg"),
      email: `mailto:${site.email}`,
      sameAs: [site.instagram.href, site.telegram.href],
      knowsLanguage: ["en", "am"],
      knowsAbout: [
        "Video editing",
        "Short-form video",
        "Long-form video",
        "YouTube editing",
        "Motion graphics",
        "Colour grading",
        "Subtitling in Amharic and English",
      ],
    },
    {
      "@type": "WebSite",
      "@id": `${site.url}/#website`,
      url: site.url,
      name: site.name,
      description: site.description,
      inLanguage: "en",
      publisher: { "@id": `${site.url}/#person` },
    },
    {
      "@type": "ProfilePage",
      "@id": `${site.url}/#page`,
      url: site.url,
      name: site.title,
      isPartOf: { "@id": `${site.url}/#website` },
      mainEntity: { "@id": `${site.url}/#person` },
      primaryImageOfPage: mediaUrl("og.jpg"),
      inLanguage: "en",
    },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${archivo.variable} ${mono.variable} ${ethiopic.variable}`}>
      <body>
        <script
          type="application/ld+json"
          // static JSON from lib/site.js; "<" is escaped so it can't end the tag
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
        {children}
      </body>
    </html>
  );
}
