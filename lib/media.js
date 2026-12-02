// Which file a device gets for each clip.
//
// Every clip exists in these renditions (see README):
//   /media/{id}.mp4          muted preview loop, H.264
//   /media/{id}.av1.mp4      muted preview loop, AV1 (about half the bytes)
//   /media/{id}.lite.mp4     muted preview loop for slow connections (540p, ~1 Mb/s)
//   /media/{id}-hq.mp4       full quality with sound for the player, H.264
//   /media/{id}-hq.av1.mp4   full quality with sound, AV1
//   /media/{id}.avif|.webp   poster
// AV1 is chosen only where the browser reports it can decode it smoothly and
// power-efficiently (hardware decode); everything else gets H.264. Slow
// connections get the lite preview; pressing play always gets full quality.

export const MEDIA_VERSION = "5"; // bump after re-encoding so caches refresh

// In production the files are served from a CDN (Cloudflare Pages); locally
// they come from public/media. NEXT_PUBLIC_MEDIA_BASE is the CDN origin,
// e.g. https://amanuelt-media.pages.dev, with no trailing slash.
const MEDIA_BASE = (process.env.NEXT_PUBLIC_MEDIA_BASE || "").replace(/\/$/, "");

/** Absolute or root-relative URL for a file in the media folder. */
export const mediaUrl = (file) => `${MEDIA_BASE}/media/${file}?v=${MEDIA_VERSION}`;

const AV1_PROBE = {
  type: "file",
  video: {
    contentType: 'video/mp4; codecs="av01.0.08M.08"',
    width: 1920,
    height: 1080,
    bitrate: 6_000_000,
    framerate: 30,
  },
};

let av1Promise;

export function av1Supported() {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (!av1Promise) {
    av1Promise = (async () => {
      try {
        const v = document.createElement("video");
        if (!v.canPlayType(AV1_PROBE.video.contentType)) return false;
        if (!navigator.mediaCapabilities?.decodingInfo) return false;
        const info = await navigator.mediaCapabilities.decodingInfo(AV1_PROBE);
        return info.supported && info.smooth && info.powerEfficient;
      } catch {
        return false;
      }
    })();
  }
  return av1Promise;
}

export async function videoUrl(id, { hq = false } = {}) {
  if (!hq && slowLink()) return mediaUrl(`${id}.lite.mp4`);
  const av1 = await av1Supported();
  return mediaUrl(`${id}${hq ? "-hq" : ""}${av1 ? ".av1" : ""}.mp4`);
}

// AVIF posters are about a quarter smaller than WebP at slightly better
// quality. Support is checked once by decoding a tiny AVIF; until that has
// answered (a few ms after load), and on the server, WebP is used.
let avifOK = false;
if (typeof window !== "undefined") {
  const probe = new Image();
  probe.onload = () => (avifOK = probe.width > 0);
  probe.src = "data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAAD5bWV0YQAAAAAAAAAvaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAFBpY3R1cmVIYW5kbGVyAAAAAA5waXRtAAAAAAABAAAAHmlsb2MAAAAARAAAAQABAAAAAQAAASEAAAAVAAAAKGlpbmYAAAAAAAEAAAAaaW5mZQIAAAAAAQAAYXYwMUNvbG9yAAAAAGppcHJwAAAAS2lwY28AAAAUaXNwZQAAAAAAAAACAAAAAgAAABBwaXhpAAAAAAMICAgAAAAMYXYxQ4EADAAAAAATY29scm5jbHgAAgACAAIAAAAAF2lwbWEAAAAAAAAAAQABBAECgwQAAAAdbWRhdAoFGAA2wCAyDByAAABYAABAA1LtBA==";
}

/** Poster for a clip. `format: "webp"` pins it, e.g. for server-rendered markup. */
export const posterUrl = (id, { format } = {}) => mediaUrl(`${id}.${format || (avifOK ? "avif" : "webp")}`);

/** An image that exists as both .avif and .webp, in the best format this browser takes. */
export const imageUrl = (name) => mediaUrl(`${name}.${avifOK ? "avif" : "webp"}`);

// A connection Chrome reports as 3G or slower than ~1.5 Mb/s: previews use
// the lite files so they start quickly. (Safari doesn't report it.)
export function slowLink() {
  if (typeof navigator === "undefined") return false;
  const c = navigator.connection;
  return !!c && (c.effectiveType === "3g" || (c.downlink > 0 && c.downlink < 1.5));
}

// Visitors who asked to save data, or are on a very slow link, see posters
// until they press play; nothing streams on its own.
export function saveData() {
  if (typeof navigator === "undefined") return false;
  const c = navigator.connection;
  return !!c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ""));
}

export const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
