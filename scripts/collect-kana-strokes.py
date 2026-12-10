"""Extract ordered kana paths from the official KanjiVG source zip."""

import json
import re
import sys
from pathlib import Path
from zipfile import ZipFile


root = Path(__file__).resolve().parents[1]
content = (root / "src/data/content.ts").read_text(encoding="utf-8")
rows = content.split("export const kanaRows", 1)[1].split(";", 1)[0]
glyphs = sorted(set(re.findall(r"[\u3041-\u3096\u30a1-\u30fa]", rows)))

with ZipFile(sys.argv[1]) as archive:
    sources = {name.rsplit("/", 1)[-1]: name for name in archive.namelist()
               if "/kanji/" in name and name.endswith(".svg")}
    strokes = {}
    for glyph in glyphs:
        code = f"{ord(glyph):05x}"
        svg = archive.read(sources[f"{code}.svg"]).decode("utf-8")
        paths = re.findall(rf'<path id="kvg:{code}-s(\d+)"[^>]*\bd="([^"]+)"', svg)
        if not paths or [int(index) for index, _ in paths] != list(range(1, len(paths) + 1)):
            raise ValueError(f"Missing or unordered strokes for {glyph}")
        strokes[glyph] = [path for _, path in paths]

output = root / "src/features/kana/data/kanaStrokes.json"
output.write_text(json.dumps(strokes, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
