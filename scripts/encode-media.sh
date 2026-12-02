#!/bin/bash
# Quality ladder per clip, native frame rate, BT.709 tagged, Lanczos scaling.
#   {id}.mp4 / {id}.av1.mp4         muted preview loops (1080p wide, 720x1280 tall)
#   {id}-hq.mp4 / {id}-hq.av1.mp4   player with sound (up to 1440p wide, 1080x1920 tall)
#   {id}.lite.mp4                    light preview for slow connections (540p, 30 fps, ~1 Mb/s)
#   {id}.webp / {id}.avif            poster (AVIF where supported, ~25% smaller, a touch sharper)
# JOBS limits which renditions to build, e.g. JOBS="pvlite poster" scripts/encode-media.sh <dir>
# Upload afterwards: npx wrangler pages deploy .cdn --project-name amanuelt-media
# (see README), then bump MEDIA_VERSION in lib/media.js.
SRC="${1:?usage: scripts/encode-media.sh <folder of source clips>}"
OUT="$(cd "$(dirname "$0")/.." && pwd)/public/media"
mkdir -p "$OUT"
COL="-colorspace bt709 -color_primaries bt709 -color_trc bt709"
job() {
  local f="$1" n="$2" kind="$3"
  local in="$SRC/$f"
  local w=$(ffprobe -v error -select_streams v:0 -show_entries stream=width -of csv=p=0 "$in")
  local h=$(ffprobe -v error -select_streams v:0 -show_entries stream=height -of csv=p=0 "$in")
  local pv hq
  local lite
  if [ "$w" -gt "$h" ]; then lite="scale=960:-2:flags=lanczos"; else lite="scale=540:-2:flags=lanczos"; fi
  if [ "$w" -gt "$h" ]; then pv="scale=1920:-2:flags=lanczos"; [ "$w" -gt 2560 ] && hq="scale=2560:-2:flags=lanczos" || hq="scale=$w:-2:flags=lanczos";
  else pv="scale=720:-2:flags=lanczos"; hq="scale=1080:-2:flags=lanczos"; fi
  case $kind in
    pv264) ffmpeg -v error -y -i "$in" -vf "$pv,format=yuv420p" -c:v libx264 -preset slow -crf 21 -maxrate 6M -bufsize 12M -profile:v high -g 60 $COL -an -movflags +faststart "$OUT/$n.mp4" ;;
    pvlite) ffmpeg -v error -y -i "$in" -vf "$lite,fps='min(30,source_fps)',format=yuv420p" -c:v libx264 -preset slow -crf 25 -maxrate 1M -bufsize 2M -profile:v high -g 60 $COL -an -movflags +faststart "$OUT/$n.lite.mp4" ;;
    pvav1) ffmpeg -v error -y -i "$in" -vf "$pv,format=yuv420p" -c:v libsvtav1 -preset 5 -crf 32 -g 60 -svtav1-params tune=0 $COL -an -movflags +faststart "$OUT/$n.av1.mp4" ;;
    # Cloudflare Pages serves files up to 25 MiB, so the cap is the lower of
    # 14 Mb/s and what fits ~24 MiB for this clip's length (less the audio).
    hq264) d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$in")
           mr=$(echo "r=(24*8388608/$d - 192000)/1000; if (r > 14000) r=14000; scale=0; r/1" | bc)
           ffmpeg -v error -y -i "$in" -vf "$hq,format=yuv420p" -c:v libx264 -preset slow -crf 18 -maxrate ${mr}k -bufsize $((mr*5/4))k -profile:v high -g 60 $COL -c:a aac -b:a 192k -movflags +faststart "$OUT/$n-hq.mp4" ;;
    hqav1) ffmpeg -v error -y -i "$in" -vf "$hq,format=yuv420p" -c:v libsvtav1 -preset 5 -crf 26 -g 60 -svtav1-params tune=0 $COL -c:a aac -b:a 192k -movflags +faststart "$OUT/$n-hq.av1.mp4" ;;
    poster) d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$in")
            t=$(echo "$d*0.35" | bc); case $n in showreel) t=15;; p07) t=3;; p05) t=1.2;; p06) t=1.0;; esac
            ffmpeg -v error -y -ss $t -i "$in" -frames:v 1 -vf "$pv" -c:v libwebp -quality 80 "$OUT/$n.webp"
            ffmpeg -v error -y -ss $t -i "$in" -frames:v 1 -vf "$pv" -c:v libaom-av1 -still-picture 1 -crf 22 -b:v 0 -cpu-used 4 -pix_fmt yuv420p "$OUT/$n.avif" ;;
  esac
  echo "done $n $kind"
}
export -f job; export SRC OUT COL
{
for pair in "FRONT PAGE.mp4|showreel" "landscape 01 .mp4|l01" "landscape 02 (2).mp4|l02" "landscape 03.mp4|l03" "landscape 04.mp4|l04" "portrait 01.MOV|p01" "portrait 02 (2).mp4|p02" "portrait 03.mp4|p03" "portrait 04.mp4|p04" "portrait 05.mp4|p05" "portrait 06.mp4|p06" "portrait 07.mp4|p07" "portrait 08.mp4|p08"; do
  for k in ${JOBS:-poster pvlite pv264 pvav1 hq264 hqav1}; do echo "${pair%|*}|${pair#*|}|$k"; done
done
} | xargs -P 5 -I{} bash -c 'IFS="|" read -r f n k <<< "{}"; job "$f" "$n" "$k"'
du -sh "$OUT"; ls -la "$OUT" | awk '{print $5, $9}' | sort -k2
