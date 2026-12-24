#!/bin/bash
# Copies the game, the build tools and the test scripts into the clone of the GitHub repository.
# usage: repo/sync.sh [nomotion]   (nomotion: leave assets/motion.json out)
set -e; S=/home/claude/volley; R=/home/claude/zero-second-spike
EX=""; [ "$1" = nomotion ] && EX="--exclude=assets/motion.json"
python3 - "$1" <<'PY'
import os,shutil,sys,filecmp
S='/home/claude/volley'; R='/home/claude/zero-second-spike'; nomotion=len(sys.argv)>1 and sys.argv[1]=='nomotion'
def mirror(src,dst,skip=lambda rel:False,keep=()):
    want=set()
    for d,ds,fs in os.walk(src):
        ds[:]=[x for x in ds if x not in('__pycache__','lab','node_modules')]
        for f in fs:
            rel=os.path.relpath(os.path.join(d,f),src)
            if f.endswith('.pyc') or skip(rel): continue
            want.add(rel); q=os.path.join(dst,rel); os.makedirs(os.path.dirname(q),exist_ok=True)
            if not os.path.exists(q) or not filecmp.cmp(os.path.join(src,rel),q,shallow=False): shutil.copy2(os.path.join(src,rel),q)
    for d,ds,fs in os.walk(dst):
        relD=os.path.relpath(d,dst)
        ds[:]=[x for x in ds if os.path.normpath(os.path.join(relD,x)) not in keep and x!='.git']
        for f in fs:
            rel=os.path.normpath(os.path.join(relD,f))
            if rel not in want and rel not in keep: os.remove(os.path.join(dst,rel))
# the game itself is the root of the repository
mirror(S+'/game',R,skip=lambda r: nomotion and r=='assets/motion.json',keep=('README.md','.nojekyll','.gitignore','licenses','tools','dev'))
mirror(S+'/tools',R+'/tools',keep=('meshy','sync.sh'))
mirror(S+'/dev',R+'/dev',keep=('hand','extra','README.md'))
PY
mkdir -p $R/tools/meshy; cp $S/gen_*.sh $S/m.sh $S/glbinfo.py $R/tools/meshy/
mkdir -p $R/dev/hand $R/dev/extra
for f in pen.mjs solve.mjs solve2.mjs shapes.mjs heart2.mjs load.mjs t1.mjs feelchk.mjs seam.mjs view2.js v2.sh signs.js s.sh close.js c.sh gest.js gest2.js g.sh g2.sh lo.js aud.js poses.json solved.json solved2.json; do [ -f /tmp/hand/$f ] && cp /tmp/hand/$f $R/dev/hand/; done
for f in titlehand.js th.sh ballhand.js jit.js jsum.py leave.js filelist.py evshot.js ev.sh mixshot.js bondshot.js sheet.sh arts.sh arts.mjs grid.sh wristview.js bodyview.js chkmix.mjs up.sh; do [ -f /tmp/$f ] && cp /tmp/$f $R/dev/extra/; done
cp $S/repo/README.md $R/README.md; [ "$1" = nomotion ] && printf '\n> 目前這個儲存庫還沒有動作檔 `assets/motion.json`（正在改用 Motion Swift 重做），所以暫時還不能直接執行；重做完成後會補上。\n' >> $R/README.md; cp $S/repo/DEV.md $R/dev/README.md; cp $S/repo/sync.sh $R/tools/sync.sh; rm -rf $R/licenses; cp -r $S/repo/licenses $R/licenses; touch $R/.nojekyll
printf '__pycache__/\n*.pyc\nnode_modules/\n/game\n' > $R/.gitignore
cd $R; git add -A; git status --short | wc -l
