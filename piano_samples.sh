#!/usr/bin/env bash
# Sons de piano do curso de piano (static/piano/<midi>.mp3: Dó, Ré#, Fá# e Lá de C2 a C7).
# Gravações de piano de Nicholaus Brosowsky (tonejs-instruments), licença CC BY 3.0.
# 4 s, sem silêncio inicial, fade final, mono, 96 kbps. Corre no GitHub Actions; fica em cache.
set -euo pipefail
OUT="${1:-static/piano}"
mkdir -p "$OUT"
if [ "$(ls "$OUT"/*.mp3 2>/dev/null | wc -l)" -ge 21 ]; then echo "sons já existem (cache)"; exit 0; fi
if ! command -v ffmpeg >/dev/null; then
  sudo apt-get update -qq && sudo apt-get install -y -qq --no-install-recommends ffmpeg >/dev/null
fi
declare -A PC=([C]=0 [Ds]=3 [Fs]=6 [A]=9)
TMP=$(mktemp -d)
for o in 2 3 4 5 6 7; do for n in C Ds Fs A; do
  [ "$o" = 7 ] && [ "$n" != C ] && continue
  midi=$(( ${PC[$n]} + 12 * (o + 1) ))
  [ -s "$OUT/$midi.mp3" ] && continue
  curl -fsSL -A "Mozilla/5.0" -o "$TMP/$midi.mp3" "https://nbrosowsky.github.io/tonejs-instruments/samples/piano/$n$o.mp3"
  ffmpeg -loglevel error -y -i "$TMP/$midi.mp3" -t 4 \
    -af "silenceremove=start_periods=1:start_threshold=-50dB,afade=t=out:st=3.3:d=0.7" -ac 1 -b:a 96k "$OUT/$midi.mp3"
done; done
cat > "$OUT/CREDITOS.txt" <<'TXT'
Sons de piano acústico (ficheiros <midi>.mp3: Dó, Ré#, Fá# e Lá de C2 a C7)

Gravações de Nicholaus Brosowsky (tonejs-instruments), licença Creative Commons Attribution 3.0 (CC BY 3.0)
https://creativecommons.org/licenses/by/3.0/

Alterações: cortadas para 4 segundos, convertidas para mono e comprimidas (96 kbps).
TXT
ls "$OUT"/*.mp3 | wc -l
