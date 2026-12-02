// Cloudflare Pages "advanced mode" worker for the media CDN (amanuelt-media).
// scripts/deploy-media.sh copies it to .cdn/_worker.js, filling in SIZES.
//
// Pages answers Range requests with 200 and the whole file. Safari will not
// play <video> without 206 Partial Content, and seeking needs it everywhere,
// so this worker slices the static asset itself: it skips to the start in
// JavaScript and lets the runtime stream the rest, so CPU per request is small.

// File name -> byte size, generated at deploy time. The asset store streams
// files without a Content-Length, so ranges are computed from this.
const SIZES = /*SIZES*/ {};

const MEDIA_HEADERS = {
  "Cache-Control": "public, max-age=31536000, immutable",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Expose-Headers": "Content-Length, Content-Range, Accept-Ranges",
  "Cross-Origin-Resource-Policy": "cross-origin",
  "Accept-Ranges": "bytes",
};

function parseRange(header, size) {
  const m = /^bytes=(\d*)-(\d*)$/.exec((header || "").trim());
  if (!m || (m[1] === "" && m[2] === "")) return null;
  let start, end;
  if (m[1] === "") {
    // suffix range: last N bytes
    start = Math.max(0, size - Number(m[2]));
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1);
  }
  if (start > end || start >= size) return "unsatisfiable";
  return { start, end };
}

// Write bytes [start, end] of an asset body into a FixedLengthStream. Only
// the skip to `start` (and a bounded end) runs in JavaScript; an open-ended
// range is handed to the runtime's native pipe, which costs no CPU time.
async function writeRange(body, writable, start, end, size) {
  const reader = body.getReader();
  const writer = writable.getWriter();
  let pos = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    const from = pos;
    pos += value.byteLength;
    if (pos <= start) continue; // entirely before the range
    const a = Math.max(0, start - from);
    const b = Math.min(value.byteLength, end + 1 - from);
    await writer.write(a === 0 && b === value.byteLength ? value : value.subarray(a, b));
    if (pos > end) break;
    if (end === size - 1) {
      // The rest of the file is wanted as is: let the runtime stream it.
      reader.releaseLock();
      writer.releaseLock();
      return body.pipeTo(writable);
    }
  }
  await reader.cancel();
  await writer.close();
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/media/")) return env.ASSETS.fetch(request);

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: { ...MEDIA_HEADERS, "Access-Control-Allow-Headers": "Range", "Access-Control-Max-Age": "86400" },
      });
    }

    const size = SIZES[url.pathname.slice("/media/".length)];
    if (!size) return new Response("Not found", { status: 404, headers: { "Access-Control-Allow-Origin": "*" } });

    // Always ask the asset store for the whole file, then cut it here.
    const asset = await env.ASSETS.fetch(new Request(url.toString(), { method: "GET" }));
    if (!asset.ok) return asset;

    const headers = new Headers(asset.headers);
    for (const [k, v] of Object.entries(MEDIA_HEADERS)) headers.set(k, v);
    headers.delete("Content-Encoding");

    const range = parseRange(request.headers.get("Range"), size);
    if (range === "unsatisfiable") {
      asset.body?.cancel();
      headers.set("Content-Range", `bytes */${size}`);
      headers.delete("Content-Length");
      return new Response(null, { status: 416, headers });
    }
    if (!range) {
      headers.set("Content-Length", String(size));
      if (request.method === "HEAD") {
        asset.body?.cancel();
        return new Response(null, { status: 200, headers });
      }
      const { readable, writable } = new FixedLengthStream(size);
      ctx.waitUntil(asset.body.pipeTo(writable).catch(() => {}));
      return new Response(readable, { status: 200, headers });
    }

    const { start, end } = range;
    headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
    headers.set("Content-Length", String(end - start + 1));
    if (request.method === "HEAD") {
      asset.body?.cancel();
      return new Response(null, { status: 206, headers });
    }
    // FixedLengthStream makes the runtime send a real Content-Length.
    // waitUntil keeps the copy running for as long as the client is reading.
    const { readable, writable } = new FixedLengthStream(end - start + 1);
    const copy = start === 0 && end === size - 1 ? asset.body.pipeTo(writable) : writeRange(asset.body, writable, start, end, size);
    ctx.waitUntil(copy.catch(() => {}));
    return new Response(readable, { status: 206, headers });
  },
};
