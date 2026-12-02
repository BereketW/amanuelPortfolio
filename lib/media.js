// Which file a device gets for each clip.
//
// Every clip exists in four renditions (see README):
//   /media/{id}.mp4          muted preview loop, H.264
//   /media/{id}.av1.mp4      muted preview loop, AV1 (about half the bytes)
//   /media/{id}-hq.mp4       full quality with sound for the player, H.264
//   /media/{id}-hq.av1.mp4   full quality with sound, AV1
// AV1 is chosen only where the browser reports it can decode it smoothly and
// power-efficiently (hardware decode); everything else gets H.264.

export const MEDIA_VERSION = "3"; // bump after re-encoding so caches refresh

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
  const av1 = await av1Supported();
  return `/media/${id}${hq ? "-hq" : ""}${av1 ? ".av1" : ""}.mp4?v=${MEDIA_VERSION}`;
}

export const posterUrl = (id) => `/media/${id}.webp?v=${MEDIA_VERSION}`;

// Visitors who asked to save data, or are on a very slow link, see posters
// until they press play; nothing streams on its own.
export function saveData() {
  if (typeof navigator === "undefined") return false;
  const c = navigator.connection;
  return !!c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ""));
}

export const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
