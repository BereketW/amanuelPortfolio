// Contact details, as given by Amanuel.
export const site = {
  name: "Amanuel Teferi",
  nameAmharic: "አማኑኤል ተፈሪ",
  email: "teferiamanueletana@gmail.com",
  telegram: { label: "Telegram", handle: "@AmanuelTefer", href: "https://t.me/AmanuelTefer" },
  instagram: { label: "Instagram", handle: "@amanueltefer_", href: "https://instagram.com/amanueltefer_" },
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
