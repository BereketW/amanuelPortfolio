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
    client: "Street interviews",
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

// Frames on the film strip, in order; also the cell order of media/film.*
// (scripts/make-film.py builds that sheet from the posters).
export const filmOrder = [
  "showreel", "l03", "p02", "p03", "l01", "p07", "p04",
  "l02", "p05", "p08", "l04", "p01", "p06",
];

// "The whole reel": every edit, grouped by client. Descriptions say only
// what the footage itself shows; the figures are facts about the edits
// (count, runtime, format), never invented audience numbers.
export const reelProjects = [
  {
    client: "DaniinChina",
    about: "Episode edits with word-timed Amharic captions, plus the intro and subscribe card that open every video.",
    clips: ["l01", "l02"],
  },
  {
    client: "Ambar Workspace",
    about: "Two brand spots for a workspace, one carried by kinetic Amharic captions, cut for Reels and TikTok.",
    clips: ["p02", "p04"],
  },
  {
    client: "Capital Clarity",
    about: "The launch of a finance channel’s first episode: talking head, animated titles and market graphics.",
    clips: ["l04"],
  },
  {
    client: "Dagi Spa",
    about: "A gift card offer in Amharic, with the card itself cut in as the presenter talks it through.",
    clips: ["p07"],
  },
  {
    client: "Benas Dental Clinic",
    about: "A TikTok giveaway announcement, with follow, like and comment prompts timed to the presenter.",
    clips: ["p08"],
  },
  {
    client: "Ethiopian learning app",
    about: "An app launch explainer in Amharic: logo reveals, pricing on screen and a Play Store call to action.",
    clips: ["p01"],
  },
  {
    client: "Street interviews",
    about: "A channel trailer built from street interviews, with collage cut-outs and kinetic type.",
    clips: ["l03"],
  },
  {
    client: "ZIP Gym",
    about: "A gym promo cut for Reels and TikTok, moving at the pace of the workout.",
    clips: ["p03"],
  },
  {
    client: "Marketing educator",
    about: "Two explainers on marketing basics, word of mouth and the promotion mix, with animated lists and cut-outs.",
    clips: ["p05", "p06"],
  },
];

/** The three figures under a reel project: edits, total runtime, format. */
export function projectFacts(project) {
  const cs = project.clips.map((id) => clips[id]);
  const runtime = cs.reduce((t, c) => t + c.duration, 0);
  const formats = [...new Set(cs.map((c) => c.aspect))];
  // `count` is set on the figures that can count from one project to the next.
  return [
    { value: String(cs.length), count: cs.length, label: cs.length === 1 ? "Edit in this reel" : "Edits in this reel" },
    { value: formatDuration(runtime), count: Math.round(runtime), time: true, label: "Total runtime" },
    { value: formats.join(" + "), label: formats[0] === "9:16" ? "Vertical, for the feed" : "Wide, for YouTube" },
  ];
}

export { posterUrl as poster } from "@/lib/media";

export function formatDuration(seconds) {
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export const totalSeconds = Object.values(clips).reduce((sum, c) => sum + c.duration, 0);
