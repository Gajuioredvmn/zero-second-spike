import json,base64,cv2,numpy as np,sys
L=json.load(open('/tmp/photos.json')); n=int(sys.argv[1]) if len(sys.argv)>1 else 7; w=int(sys.argv[2]) if len(sys.argv)>2 else 270; R=[]
import unicodedata
from PIL import Image,ImageDraw,ImageFont
F=ImageFont.truetype(__import__('glob').glob('/usr/share/fonts/**/NotoSansCJK*Bold*',recursive=True)[0],15) if __import__('glob').glob('/usr/share/fonts/**/NotoSansCJK*Bold*',recursive=True) else ImageFont.load_default()
for q in L:
    if not q.get('u'): continue
    im=cv2.imdecode(np.frombuffer(base64.b64decode(q['u'].split(',')[1]),np.uint8),1); h=int(im.shape[0]*w/im.shape[1]); im=cv2.resize(im,(w,h)); P=Image.fromarray(im[:,:,::-1]); d=ImageDraw.Draw(P); d.rectangle((0,0,w,20),fill=(255,255,255)); d.text((3,0),f"{q['q']:.1f} {q['c']} {q.get('sh','')}",font=F,fill=(0,0,0)); R.append(np.array(P)[:,:,::-1])
print(len(R),'kB each',[len(q['u'])//1024 for q in L if q.get('u')][:12])
while len(R)%n: R.append(np.full_like(R[0],255))
cv2.imwrite('/tmp/photos.jpg',np.vstack([np.hstack(R[i:i+n]) for i in range(0,len(R),n)]),[1,80])
