# Builds the comic display font: only the characters the game uses, from Dela Gothic One, with five missing glyphs assembled from its own parts
import glob,re,sys
from fontTools.ttLib import TTFont
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.cu2quPen import Cu2QuPen
R='/home/claude/volley/game/'; txt=''.join(open(f,encoding='utf8').read() for f in glob.glob(R+'js/*.js')+[R+'index.html']); use=set(re.findall(r'[\u3000-\u30ff\u4e00-\u9fff\uff00-\uffef]',txt))|set('ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+!?！？：:%.,-・「」、。（） ')
src={}; upm=None
for f in sorted(glob.glob('/tmp/fonts/node_modules/@fontsource/dela-gothic-one/files/*400-normal.woff2')):
    t=TTFont(f); upm=t['head'].unitsPerEm; cm=t.getBestCmap(); gs=t.getGlyphSet()
    for c in cm:
        if chr(c) in use or chr(c) in '抛朶鋭歳闌龍口女也王月石平休刷拍扣冬': src.setdefault(chr(c),(gs,cm[c],t['hmtx'][cm[c]][0]))
    asc,desc=t['hhea'].ascent,t['hhea'].descent
def rec(ch): gs,n,w=src[ch]; p=DecomposingRecordingPen(gs); gs[n].draw(p); return p.value,w
def contours(v):
    out,cur=[],[]
    for op in v:
        cur.append(op)
        if op[0] in('closePath','endPath'): out.append(cur); cur=[]
    return out
def xs(c): return [p[0] for o,a in c for p in a if p is not None]
def part(ch,side,cut): return [c for c in contours(rec(ch)[0]) if ((max(xs(c))<cut*upm) if side=='l' else (min(xs(c))>cut*upm))]
def show(ch): print(ch,[(min(xs(c)),max(xs(c))) for c in contours(rec(ch)[0])])
def bbox(cs): X=[x for c in cs for x in xs(c)]; Y=[p[1] for c in cs for o,a in c for p in a if p is not None]; return min(X),min(Y),max(X),max(Y)
def fit(cs,x0,x1,ys=None):
    a,b,c,d=bbox(cs); s=(x1-x0)/(c-a); sy=1 if ys is None else (ys[1]-ys[0])/(d-b); ty=0 if ys is None else ys[0]-b*sy; return cs,(s,0,0,sy,x0-a*s,ty)
made={}
def make(ch,parts):
    pen=TTGlyphPen(None); q=Cu2QuPen(pen,upm*.001)
    for cs,m in parts:
        t=TransformPen(q,m)
        for c in cs:
            for op,a in c: getattr(t,op)(*a)
    made[ch]=(pen.glyph(),upm)
U=upm
ex='抛朶鋭闌龍口女也王月石平休刷拍扣'
whole=lambda c: contours(rec(c)[0])
hand=part('扣','l',.0) or whole('扣'); hand=[c for c in whole('扣') if max(xs(c))<.42*U]
def two(ch,l,r,m=.37,g=.02): make(ch,[fit(l,.02*U,m*U),fit(whole(r),(m+g)*U,.985*U)])
two('攔',hand,'闌'); two('攏',hand,'龍'); two('她',whole('女'),'也',.45,.0); two('咻',whole('口'),'休',.29); two('唰',whole('口'),'刷',.29); two('啪',whole('口'),'拍',.29); two('咚',whole('口'),'冬',.29); two('玥',whole('王'),'月',.42); two('砰',whole('石'),'平',.42)
for c,v in (('拋','抛'),('朵','朶'),('銳','鋭'),('歲','歳')): src[c]=src[v]
names,cmap,gl,met=['.notdef'],{},{},{}; e=TTGlyphPen(None); gl['.notdef']=e.glyph(); met['.notdef']=(U,0); miss=[]
for ch in sorted(use):
    n=f'u{ord(ch):04X}'
    if ch in made: g,w=made[ch]
    elif ch in src:
        v,w=rec(ch); pen=TTGlyphPen(None); q=Cu2QuPen(pen,U*.001)
        for op,a in v: getattr(q,op)(*a)
        g=pen.glyph()
    else: miss.append(ch); continue
    names.append(n); cmap[ord(ch)]=n; gl[n]=g; met[n]=(w,0)
fb=FontBuilder(U,isTTF=True); fb.setupGlyphOrder(names); fb.setupCharacterMap(cmap); fb.setupGlyf(gl); fb.setupHorizontalMetrics({k:(v[0],getattr(gl[k],'xMin',0) or 0) for k,v in met.items()}); fb.setupHorizontalHeader(ascent=asc,descent=desc); fb.setupNameTable(dict(familyName='Vb',styleName='Regular')); fb.setupOS2(sTypoAscender=asc,sTypoDescender=desc,usWinAscent=asc,usWinDescent=-desc); fb.setupPost(); f=fb.font; f.flavor='woff2'; f.save(R+'assets/vb.woff2')
n=TTFont('/home/claude/volley/node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2'); from fontTools import subset; o=subset.Options(); o.flavor='woff2'; s=subset.Subsetter(o); s.populate(text='0123456789:VS .,-/+'); s.subset(n); n.flavor='woff2'; n.save(R+'assets/vn.woff2')
import os; print('glyphs',len(names),'missing',''.join(miss),os.path.getsize(R+'assets/vb.woff2')//1024,'KB',os.path.getsize(R+'assets/vn.woff2')//1024,'KB')
