"""Add missing player/team glyphs without rebuilding the custom characters.
python3 tools/club_font.py <@fontsource/dela-gothic-one/files>
"""
import glob
import json
from pathlib import Path
import subprocess
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.cu2quPen import Cu2QuPen

root = Path(__file__).resolve().parents[1]
target = root/'assets/vb.woff2'
font = TTFont(target)
# Use exactly the copy sent to the jersey canvas and standings.
roster = json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {PLAYERS,TEAMS} from './js/config.js';
console.log(JSON.stringify([...Object.values(PLAYERS),...Object.values(TEAMS)]
  .map(p => p.name + (p.sp || '') + (p.tag || '')).join('')));
"""],cwd=root))
need = set(map(ord,roster)) - set(font.getBestCmap())
for path in sorted(glob.glob(sys.argv[1]+'/*400-normal.woff2')):
    source = TTFont(path)
    upm = source['head'].unitsPerEm
    assert upm == font['head'].unitsPerEm
    cmap = source.getBestCmap()
    for code in sorted(need.intersection(cmap)):
        glyph = source.getGlyphSet()[cmap[code]]
        name = 'u%04X' % code
        pen = TTGlyphPen(None)
        glyph.draw(Cu2QuPen(pen,upm*.001))
        item = pen.glyph()
        item.recalcBounds(font['glyf'])
        font['glyf'][name] = item
        font['hmtx'][name] = (glyph.width,item.xMin)
        for table in font['cmap'].tables:
            if table.isUnicode(): table.cmap[code] = name
        need.remove(code)
if need: raise ValueError('Missing characters: '+''.join(map(chr,sorted(need))))
font.recalcTimestamp = False
font.save(target)
