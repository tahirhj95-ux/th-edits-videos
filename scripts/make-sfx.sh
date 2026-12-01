#!/usr/bin/env bash
# Generates the royalty-free SFX pack (synthesised, no licences needed) into public/sfx
set -e
D="$(dirname "$0")/../public/sfx"; mkdir -p "$D"
ff() { ffmpeg -loglevel error -y "$@"; }
# deep sub boom
ff -f lavfi -i "sine=f=55:d=1.2" -af "volume=4,afade=t=out:st=0.05:d=1.15,lowpass=f=200" "$D/boom.wav"
# whoosh: filtered noise swell
ff -f lavfi -i "anoisesrc=d=0.45:c=pink:a=0.9" -af "highpass=f=600,lowpass=f=6000,afade=t=in:d=0.25,afade=t=out:st=0.25:d=0.2,volume=1.6" "$D/whoosh.wav"
# hit: short punch
ff -f lavfi -i "sine=f=90:d=0.35" -f lavfi -i "anoisesrc=d=0.08:c=white:a=0.6" -filter_complex "[0]volume=3,afade=t=out:d=0.35[a];[1]highpass=f=2000[b];[a][b]amix=inputs=2,volume=2" "$D/hit.wav"
# clock tick
ff -f lavfi -i "sine=f=2400:d=0.03" -af "volume=2,apad=pad_dur=0.47" "$D/tick1.wav"
ff -stream_loop 5 -i "$D/tick1.wav" -c copy "$D/tick.wav"; rm "$D/tick1.wav"
# riser
ff -f lavfi -i "aevalsrc=0.5*sin(2*PI*(200+600*t*t)*t):d=1.6" -af "afade=t=in:d=1.4,volume=0.8" "$D/riser.wav"
echo "SFX ready in $D"
