// Contact details, as given by Amanuel.
export const site = {
  name: "Amanuel Teferi",
  nameAmharic: "አማኑኤል ተፈሪ",
  email: "teferiamanueletana@gmail.com",
  telegram: { label: "Telegram", handle: "@AmanuelTefer", href: "https://t.me/AmanuelTefer" },
  instagram: { label: "Instagram", handle: "@amanueltefer_", href: "https://instagram.com/amanueltefer_" },
  // The public address of the site; NEXT_PUBLIC_SITE_URL overrides it (e.g. for a custom domain).
  url: (process.env.NEXT_PUBLIC_SITE_URL || "https://amanuelt.vercel.app").replace(/\/$/, ""),
  title: "Amanuel Teferi — Video Editor for Reels, Ads & YouTube",
  description:
    "Amanuel Teferi is a video editor for brands and creators: reels, ads, YouTube episodes and long-form, with captions in Amharic and English. See the reel.",
};

export const briefMailto = () => {
  const subject = "New edit: project brief";
  const body = [
    "Hi Amanuel,",
    "",
    "Brand or channel:",
    "What the video is for:",
    "Length (short, long or both):",
    "Format (9:16, 16:9 or both):",
    "Captions (Amharic, English or both):",
    "Raw footage length:",
    "Deadline:",
    "",
    "Thanks,",
  ].join("\n");
  return `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
};
