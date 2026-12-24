# Builds the brush font (Yuji Boku, SIL Open Font License): only the characters that are written large on the page
import glob,os
from fontTools.ttLib import TTFont
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.cu2quPen import Cu2QuPen
use=''.join(dict.fromkeys('一球入魂命牆神秒身速鐵零高捨救壁看穿守靜躍破發撲托接轟飛斬決勝心'+'破牆重砲零秒快攻左手魔彈月弧斜殺銀色高牆二次強襲貼地飛燕怒濤重擊鋼鐵天幕隨風斜擊落雷快攻紫電一閃女王的裁決雲端高牆無影托球合擊海風飄球斷崖甜蜜騙局港灣颶鐵壁鋼構閃電宅配王座電機勝敗')); src={}
for f in glob.glob('/tmp/fonts/node_modules/@fontsource/yuji-boku/files/*400-normal.woff2'):
    t=TTFont(f); U=t['head'].unitsPerEm; cm=t.getBestCmap(); gs=t.getGlyphSet(); asc,desc=t['hhea'].ascent,t['hhea'].descent
    for c in cm:
        if chr(c) in use: src.setdefault(chr(c),(gs,cm[c],t['hmtx'][cm[c]][0]))
names,cmap,gl,met=['.notdef'],{},{},{}; e=TTGlyphPen(None); gl['.notdef']=e.glyph(); met['.notdef']=(U,0)
for ch in sorted(src):
    gs,n,w=src[ch]; pen=TTGlyphPen(None); gs[n].draw(Cu2QuPen(pen,U*.0008,reverse_direction=False)) if 'glyf' not in dir(gs) else gs[n].draw(pen); k=f'u{ord(ch):04X}'; names.append(k); cmap[ord(ch)]=k; gl[k]=pen.glyph(); met[k]=(w,0)
fb=FontBuilder(U,isTTF=True); fb.setupGlyphOrder(names); fb.setupCharacterMap(cmap); fb.setupGlyf(gl); fb.setupHorizontalMetrics({k:(v[0],getattr(gl[k],'xMin',0) or 0) for k,v in met.items()}); fb.setupHorizontalHeader(ascent=asc,descent=desc); fb.setupNameTable(dict(familyName='Yuji Boku',styleName='Regular',copyright='Copyright 2021 The Yuji Project Authors (https://github.com/Kinutafontfactory/Yuji)',licenseDescription='SIL Open Font License 1.1')); fb.setupOS2(sTypoAscender=asc,sTypoDescender=desc,usWinAscent=asc,usWinDescent=-desc); fb.setupPost(); fb.font.flavor='woff2'
out='/home/claude/volley/game/assets/vk3.woff2'; fb.save(out); print('glyphs',len(names)-1,'missing',''.join(c for c in use if c not in src),os.path.getsize(out)//1024,'KB')
