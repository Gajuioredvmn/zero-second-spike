import sys; from PIL import Image
pre,n,cols,out=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; W=int(sys.argv[5]) if len(sys.argv)>5 else 1000
import os
import glob
I=[Image.open(f'{pre}{i}.jpg') for i in range(n) if os.path.exists(f'{pre}{i}.jpg')] or [Image.open(f) for f in sorted(glob.glob(pre+'*.jpg'))[:n]]; w,h=I[0].size; H=int(h*W/w); o=Image.new('RGB',(W*cols,H*((len(I)+cols-1)//cols)))
for i,im in enumerate(I): o.paste(im.resize((W,H),Image.LANCZOS),((i%cols)*W,(i//cols)*H))
o.save(out,quality=90)
