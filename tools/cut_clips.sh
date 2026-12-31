#!/bin/bash
# Cuts the project clips again from the original footage: ./cut_clips.sh FOLDER_WITH_ORIGINALS [OUT]
# The originals (not kept here, 390 MB):
#   gammadron.mp4     youtube.com/watch?v=pSe6Y0viK_E   1080p, from 1:34.7, 15.3 s at double speed
#   gammavision.webm  youtube.com/watch?v=03oUUwUHBF8   1440p of a 4K film, from 1:00, 5 s
#   terrorsim.mp4     youtube.com/watch?v=rFr-ZXuDcno   1080p, from 2:32.3, 7.6 s, without the Windows task bar
#   heatseeker.mp4    own recording, all of it at four times the speed
# Darwin I and VTTC have no original any more: they are the old GIFs made larger with Real-ESRGAN (realesr-general-x4v3).
# RadiXML is recorded from the app itself. MiniSight: cut_minisight.sh.
# RadiaSight comes from the film, see cut_radiasight.sh.
set -e; S=$1; O=${2:-../public/projects}; X="-an -c:v libx264 -preset slow -profile:v high -pix_fmt yuv420p -movflags +faststart"
ffmpeg -y -v error -ss 94.7  -t 15.34 -i "$S/gammadron.mp4"    -vf "setpts=(PTS-STARTPTS)/2,fps=25,scale=1280:720:flags=lanczos" -crf 23 $X "$O/gammadron.mp4"
ffmpeg -y -v error -ss 60    -t 5     -i "$S/gammavision.webm" -vf "fps=30,scale=1280:720:flags=lanczos" -crf 24 $X "$O/gammavision.mp4"
ffmpeg -y -v error -ss 152.3 -t 7.6   -i "$S/terrorsim.mp4"    -vf "crop=1920:1028:0:0,fps=30,scale=1280:686:flags=lanczos" -crf 23 $X "$O/terrorsim.mp4"
ffmpeg -y -v error                    -i "$S/heatseeker.mp4"   -vf "setpts=PTS/4,fps=30,scale=1280:720:flags=lanczos" -crf 23 $X "$O/heatseeker.mp4"
for n in gammadron gammavision terrorsim heatseeker; do ffmpeg -y -v error -i "$O/$n.mp4" -frames:v 1 -q:v 4 "$O/$n.jpg"; done
