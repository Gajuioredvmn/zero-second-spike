cd /home/claude/volley; for w in $*; do rm -f /tmp/art_*.jpg; WHO=$w OUT=art timeout 150 node dev/play.mjs /tmp/artshot.js 412 915 2>&1 | grep -v -E "agent|accounts|llow|README|If a host|Use the" | head -8; python3 - $w <<'PY'
import sys,glob; from PIL import Image
L=sorted(glob.glob('/tmp/art_*.jpg'),key=lambda f:int(f.split('_')[-1][:-4]))
if L:
    ims=[Image.open(f).resize((247,549)) for f in L]; o=Image.new('RGB',(247*len(ims),549)); [o.paste(m,(i*247,0)) for i,m in enumerate(ims)]; o.save(f'/tmp/arts_{sys.argv[1]}.jpg',quality=86); print(o.size)
PY
done
