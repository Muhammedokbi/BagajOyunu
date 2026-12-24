#!/bin/bash
# itch.io paketi: index.html kökte, film tek dosya.  araclar/dagitim/itch.sh <çıktı-klasörü>
# itch.io sınırları: en çok 1000 dosya, açılmış hâli 500 MB, tek dosya 200 MB, yol 240 karakter
set -e; K="$(cd "$(dirname "$0")/../.." && pwd)"; C="$1/itch-site"; rm -rf "$C"; mkdir -p "$C/video"
cd "$K"; cp -r index.html css lib src yazi ses gorsel model "$C/"; cp video/film.mp4 "$C/video/"; [ -f video/film-4k.mp4 ] && cp video/film-4k.mp4 "$C/video/"
python3 - "$C" <<'P'
import re, sys, pathlib
C = pathlib.Path(sys.argv[1]); p = C / 'index.html'; t = p.read_text(encoding='utf-8')
for d in (r'<link rel="artifact-thumbnail"[^>]*>\n', r'<meta name="claude:search"[^>]*>\n', r'\s*<claude-share></claude-share>'): t, n = re.subn(d, '' if '\\s' not in d else '', t); assert n == 1, d
assert '<html lang="tr">' in t; t = t.replace('<html lang="tr">', '<html lang="tr" class="menulu">', 1)
if (C / 'video/film-4k.mp4').exists(): t = t.replace('<meta name="viewport"', '<meta name="film-4k" content="./video/film-4k.mp4">\n<meta name="viewport"', 1)  # büyük ekranda açılış filmi 4K
t = t.replace('<meta name="viewport"', '<meta name="description" content="Bagaj: yağmurlu bir ormanda geçen birinci şahıs korku oyunu ve onu başlatan kısa film.">\n<meta name="viewport"', 1); p.write_text(t, encoding='utf-8')
k = C / 'ses/kayitlar'; k.mkdir(exist_ok=True); (k / 'liste.txt').write_text('\n'.join(sorted(f.name for f in k.iterdir() if re.search(r'\.(mp3|m4a|aac|mp4|ogg|opus|wav|webm)$', f.name, re.I))), encoding='utf-8')
P
rm -f "$1/bagaj-itch.zip"; (cd "$C" && zip -q -r -9 -X "$1/bagaj-itch.zip" .); n=$(find "$C" -type f | wc -l); b=$(du -sm "$C" | cut -f1); u=$(find "$C" -type f -printf '%P\n' | awk '{ if (length > m) m = length } END { print m }'); g=$(find "$C" -type f -printf '%s\n' | sort -rn | head -1)
echo "dosya $n/1000 · açılmış ${b} MB/500 · en büyük $((g / 1048576)) MB/200 · en uzun yol $u/240 · zip $(($(stat -c %s "$1/bagaj-itch.zip") / 1048576)) MB"
