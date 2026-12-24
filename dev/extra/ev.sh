# EV=.. OUT=.. bash /tmp/ev.sh  -> /tmp/<OUT>.jpg
cd /home/claude/volley; O=${OUT:-ev}; rm -f /tmp/${O}_[0-9]*.jpg; OUT=$O timeout 200 node dev/play.mjs /tmp/evshot.js ${W:-412} ${H:-915} 2>&1 | grep -v -E "agent|accounts|llow|README|If a host|Use the" | head -8; python3 - $O <<'PY'
import sys,glob,re; from PIL import Image
o=sys.argv[1]; L=sorted([f for f in glob.glob(f'/tmp/{o}_*.jpg') if re.search(r'_\d+\.jpg$',f)],key=lambda f:int(f.split('_')[-1][:-4]))
if L:
    a=Image.open(L[0]); h=549 if a.height>a.width else 300; w=round(a.width*h/a.height); ims=[Image.open(f).resize((w,h)) for f in L]; n=len(ims); c=n if a.height>a.width else 3; r=-(-n//c); s=Image.new('RGB',(w*c,h*r)); [s.paste(m,(i%c*w,i//c*h)) for i,m in enumerate(ims)]; s.save(f'/tmp/{o}.jpg',quality=86); print(s.size)
PY
