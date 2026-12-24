# sheet2.py out.jpg prefix cols width [n]
import sys,glob,re; from PIL import Image
out,pre,cols,w=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); F=sorted(glob.glob(f'/tmp/{pre}_*.jpg'),key=lambda f:[int(x) for x in re.findall(r'_(\d+)',f)])
I=[Image.open(f).convert('RGB') for f in F]; h=int(I[0].height*w/I[0].width); o=Image.new('RGB',(w*cols,h*((len(I)+cols-1)//cols)))
for i,a in enumerate(I): o.paste(a.resize((w,h),3),((i%cols)*w,(i//cols)*h))
o.save(out,quality=87); print(o.size)
