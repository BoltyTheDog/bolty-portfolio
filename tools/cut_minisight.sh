#!/bin/bash
# MiniSight's clip from the screen recording of its ground station: ./cut_minisight.sh recording.webm out.mp4
set -e; s="fps=30,scale=1280:720:flags=lanczos,setsar=1"
ffmpeg -y -v error -ss 0.9 -t 6.6 -i "$1" -ss 10.6 -t 3.4 -i "$1" -ss 19.6 -t 4.9 -i "$1" -filter_complex "[0]crop=2346:1320:106:58,$s[a];[1]crop=2560:1440:0:58,$s[b];[2]crop=2560:1440:0:58,$s[c];[a][b][c]concat=n=3[v]" -map "[v]" -an -c:v libx264 -preset slow -profile:v high -crf 25 -pix_fmt yuv420p -movflags +faststart "$2"
ffmpeg -y -v error -ss 5.5 -i "$2" -frames:v 1 -q:v 4 "${2%.mp4}.jpg"
