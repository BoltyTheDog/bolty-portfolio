#!/bin/sh
# Lighter copies of the clips and pictures, made from public/projects/NAME.mp4 and NAME.jpg: sh tools/shrink.sh [NAME ...]
#   NAME.s.mp4  the clip for phones    NAME.webp  the picture that stands there until the clip runs
cd "$(dirname "$0")/../public/projects" || exit 1
one(){ n=$1
  ffmpeg -y -v error -i "$n.mp4" -an -vf scale=854:-2:flags=lanczos -c:v libx264 -preset slow -crf 27 -maxrate 1100k -bufsize 2200k -threads 4 -pix_fmt yuv420p -movflags +faststart "$n.s.mp4"
  ffmpeg -y -v error -i "$n.jpg" -vf scale=960:-2:flags=lanczos -c:v libwebp -quality 70 -compression_level 6 "$n.webp"; }
[ $# -gt 0 ] || set -- $(ls *.jpg | sed 's/\.jpg$//')
for n in "$@"; do one "$n" & done; wait
[ -f website.png ] && ffmpeg -y -v error -i website.png -c:v libwebp -quality 80 -compression_level 6 website.webp
