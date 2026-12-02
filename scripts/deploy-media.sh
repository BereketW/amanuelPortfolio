#!/bin/bash
# Upload public/media to the Cloudflare Pages media CDN (amanuelt-media).
# Stages .cdn/ with hard links (no extra disk), writes _headers and the
# range-serving _worker.js with every file's size, then deploys.
# Needs `npx wrangler login` once. Run from anywhere:
#   scripts/deploy-media.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CDN="$ROOT/.cdn"
rm -rf "$CDN" && mkdir -p "$CDN/media"
cp -al "$ROOT/public/media/." "$CDN/media/"

big=$(find "$CDN/media" -type f -size +26214400c)
[ -z "$big" ] || { echo "Over Cloudflare Pages' 25 MiB file limit:"; echo "$big"; exit 1; }

cat > "$CDN/_headers" <<'H'
/media/*
  Cache-Control: public, max-age=31536000, immutable
  Access-Control-Allow-Origin: *
  Cross-Origin-Resource-Policy: cross-origin
H
printf '<!doctype html><title>Media</title><p>Media files for amanuelt.vercel.app.</p>\n' > "$CDN/index.html"

sizes=$(cd "$CDN/media" && for f in *; do printf '"%s":%s,' "$f" "$(stat -c %s "$f")"; done)
sed "s#/\*SIZES\*/ {}#{${sizes%,}}#" "$ROOT/scripts/cdn-worker.js" > "$CDN/_worker.js"

cd "$CDN"   # run outside the app so wrangler doesn't try to auto-configure it
CI=1 npx -y wrangler pages deploy . --project-name amanuelt-media --branch main --commit-dirty=true < /dev/null
