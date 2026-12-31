# RadiaSight clip from the film: bash cut_radiasight.sh film.mp4 out.mp4
# from, length, speed (whole numbers only: no uneven steps)
F=$1; o=$2; L="0.10:1.65:1 5.97:1.23:1 9.40:2.80:1 17.30:2.00:1 41.00:5.60:3 65.60:2.10:1 70.33:2.50:1"; a=(); f=""; c=""; i=0; T=0
for s in $L; do IFS=: read b l v <<< "$s"; a+=(-ss $b -t $l -i "$F"); f+="[$i:v]setpts=(PTS-STARTPTS)/$v,fps=30,scale=1280:720:flags=lanczos,setsar=1[v$i];"; c+="[v$i]"; T=$(python3 -c "print($T+$l/$v)"); i=$((i+1)); done
nice -n 10 ffmpeg -y -loglevel error "${a[@]}" -filter_complex "$f${c}concat=n=$i:v=1,fade=t=in:d=0.2,fade=t=out:st=$(python3 -c "print($T-.3)"):d=0.3,format=yuv420p[o]" -map "[o]" -an -c:v libx264 -preset slow -crf 29 -threads 8 -movflags +faststart -color_primaries bt709 -color_trc bt709 -colorspace bt709 $o
