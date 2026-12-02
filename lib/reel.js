// Every edit on the site. Durations are measured from the source files;
// `field` is the average colour of each clip's poster, used as the ground
// behind it so a vertical clip on a wide screen sits on its own colour.
//
// Client names and descriptions were read off the footage itself.
// Amanuel should confirm them before launch (see README).

export const clips = {
  showreel: {
    id: "showreel",
    client: "Showreel",
    title: "Showreel",
    kind: "Showreel",
    aspect: "16:9",
    duration: 23.8,
    field: "#c9d4df",
  },
  l01: {
    id: "l01",
    client: "DaniinChina",
    title: "Episode edit with Amharic captions",
    kind: "YouTube",
    aspect: "16:9",
    duration: 16.5,
    field: "#3e4f54",
  },
  l02: {
    id: "l02",
    client: "DaniinChina",
    title: "Channel intro and subscribe card",
    kind: "Channel package",
    aspect: "16:9",
    duration: 12.4,
    field: "#8c7f5a",
  },
  l03: {
    id: "l03",
    client: "Street-interview channel",
    title: "Channel trailer",
    kind: "Trailer",
    aspect: "16:9",
    duration: 24.9,
    field: "#8f8d7a",
  },
  l04: {
    id: "l04",
    client: "Capital Clarity",
    title: "First-episode launch",
    kind: "YouTube",
    aspect: "16:9",
    duration: 23.6,
    field: "#6c655b",
  },
  p01: {
    id: "p01",
    client: "Ethiopian learning app",
    title: "App launch explainer in Amharic",
    kind: "Reel",
    aspect: "9:16",
    duration: 35.3,
    field: "#593d2d",
  },
  p02: {
    id: "p02",
    client: "Ambar Workspace",
    title: "Brand spot",
    kind: "Brand spot",
    aspect: "9:16",
    duration: 31.9,
    field: "#818f82",
  },
  p03: {
    id: "p03",
    client: "ZIP Gym",
    title: "Gym promo",
    kind: "Promo",
    aspect: "9:16",
    duration: 22.7,
    field: "#3f4a4b",
  },
  p04: {
    id: "p04",
    client: "Ambar Workspace",
    title: "Brand spot with Amharic captions",
    kind: "Brand spot",
    aspect: "9:16",
    duration: 18.7,
    field: "#536054",
  },
  p05: {
    id: "p05",
    client: "Marketing educator",
    title: "Word of mouth, explained",
    kind: "Explainer",
    aspect: "9:16",
    duration: 39.5,
    field: "#717978",
  },
  p06: {
    id: "p06",
    client: "Marketing educator",
    title: "The promotion mix, explained",
    kind: "Explainer",
    aspect: "9:16",
    duration: 21.7,
    field: "#717877",
  },
  p07: {
    id: "p07",
    client: "Dagi Spa",
    title: "Gift card offer",
    kind: "Offer reel",
    aspect: "9:16",
    duration: 16.3,
    field: "#a98059",
  },
  p08: {
    id: "p08",
    client: "Benas Dental Clinic",
    title: "TikTok giveaway announcement",
    kind: "Giveaway",
    aspect: "9:16",
    duration: 15.3,
    field: "#b8bda6",
  },
};

// Order of the clips in public/media/atlas.webp: one row of eight frames per clip.
export const atlasOrder = [
  "showreel", "l03", "p02", "p03", "l01", "p07", "p04",
  "l02", "p05", "p08", "l04", "p01", "p06",
];

export { posterUrl as poster } from "@/lib/media";

export function formatDuration(seconds) {
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export const totalSeconds = Object.values(clips).reduce((sum, c) => sum + c.duration, 0);
