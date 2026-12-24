import sys,glob; from PIL import Image
f=sorted(glob.glob('/tmp/m_*.jpg')); W=int(sys.argv[1]) if len(sys.argv)>1 else 2; a=Image.open(f[0]); w=1500//W; h=round(w*a.height/a.width); r=-(-len(f)//W); s=Image.new('RGB',(w*W,h*r))
for i,x in enumerate(f): s.paste(Image.open(x).resize((w,h)),((i%W)*w,(i//W)*h))
s.save('/tmp/sheet.jpg',quality=84); print(len(f))
