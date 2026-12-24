#!/bin/bash
# Copies the game, the build tools, the motion recordings and the test scripts into the clone of the GitHub repository.
# The repository always gets the motion file that is made of "Motion Swift" recordings only (keep/motion_swift.json = what tools/motion.py bakes).
# usage: repo/sync.sh
set -e; S=/home/claude/volley; R=/home/claude/zero-second-spike; MARK=$S/repo/.last
# somebody else works in the repository too: never copy over changes that have not been taken back into the working folder (see push.sh)
[ -f $MARK ] && [ "$(git -C $R rev-parse HEAD)" != "$(cat $MARK)" ] && { echo 'the clone has moved on: run repo/back.sh first'; exit 1; }
python3 $S/tools/mods.py
python3 - <<'PY'
import os,shutil,filecmp
S='/home/claude/volley'; R='/home/claude/zero-second-spike'
def mirror(src,dst,skip=lambda rel:False,keep=()):
    want=set()
    for d,ds,fs in os.walk(src):
        ds[:]=[x for x in ds if x not in('__pycache__','node_modules')]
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
# the game itself is the root of the repository; its motion file is put in afterwards
mirror(S+'/game',R,skip=lambda r: r in('assets/motion.json','js/looks.js'),keep=('README.md','GAPS.md','.nojekyll','.gitignore','licenses','tools','dev','meshy','assets/motion.json','js/looks.js'))
mirror(S+'/tools',R+'/tools',keep=('meshy','sync.sh'))
mirror(S+'/dev',R+'/dev',skip=lambda r: r.endswith('.vrm') or r.startswith('lab/fig_') or r.startswith('lab/vrm') or r.startswith('lab/morph'),keep=('hand','extra','README.md'))
shutil.copy2(S+'/keep/motion_swift.json',R+'/assets/motion.json')
os.makedirs(R+'/meshy/swift',exist_ok=True)
for f in sorted(os.listdir(S+'/meshy/swift')):
    if f.endswith('.bvh'): shutil.copy2(S+'/meshy/swift/'+f,R+'/meshy/swift/'+f)
shutil.copy2(S+'/meshy/tasks_swift.txt',R+'/meshy/tasks_swift.txt')
PY
# js/looks.js: only what has been changed here goes over, line by line
[ -f $S/repo/.base/looks.js ] && ! cmp -s $S/game/js/looks.js $S/repo/.base/looks.js && { git merge-file $R/js/looks.js $S/repo/.base/looks.js $S/game/js/looks.js && cp $S/game/js/looks.js $S/repo/.base/looks.js; }
mkdir -p $R/tools/meshy; cp $S/gen_swift.sh $S/gen_3d.sh $S/gen_i2i.sh $S/gen_img.sh $S/glbinfo.py $S/m.sh $R/tools/meshy/; rm -f $R/tools/meshy/gen_lib.sh $R/tools/meshy/gen_motion.sh   # those two fetch motions that this project may not use (animation library, Motion Prime)
mkdir -p $R/dev/hand $R/dev/extra
for f in pen.mjs solve.mjs solve2.mjs shapes.mjs heart2.mjs load.mjs t1.mjs feelchk.mjs seam.mjs view2.js v2.sh signs.js s.sh close.js c.sh gest.js gest2.js g.sh g2.sh lo.js aud.js poses.json solved.json solved2.json two.mjs clasp.mjs clasp2.mjs clasp_emit.mjs dump2.mjs dump3.mjs rast.py cradle.mjs note2.mjs relsolve.mjs where.mjs own.mjs small.mjs small2.mjs small3.mjs small4.mjs clasp3.json cradle.json; do [ -f /tmp/hand/$f ] && cp /tmp/hand/$f $R/dev/hand/; done
for f in titlehand.js th.sh ballhand.js jit.js jsum.py leave.js filelist.py evshot.js ev.sh mixshot.js bondshot.js sheet.sh arts.sh arts.mjs grid.sh wristview.js bodyview.js chkmix.mjs up.sh run_h.sh fingercheck.js cardshot2.js cardshot3.js jerk.js mh.js relpose.js clipview.js hands2.js dbghands.js otrace.js perf2.js jerseycheck.js jerseydbg.js armcross.js flips.js hopt.js cardshotR.js slices2.js fittrunk.py budget.js ballbody.js bodybody.js touchmeet.js digview.js sq2.js sheetn.py thru.mjs killrate.mjs sqstat.mjs voicechk.js shoutshot.js squad.mjs arrive.mjs bal60.mjs tmo.js tmobody.js fullrun.js six.js comics.js cosheet.py lgpage.js lgflow.js lgsim.mjs drill.mjs drl.js faces31.js alb.js albflow.js photos.js phsheet.py wordchk.js pgs.js flips_who.js boottest.mjs polas.js all6.sh longs.sh bodstat.sh bbstat.sh ballbody6.js ballbody7.js bodybody6.js pairtrace.js sittrace.js final61.sh nopress.js nopics.js npsheet.py drlnone.js rallystrip.js rssheet.py photosheet.js cineall.js hitstrip.js tutidle.js; do [ -f /tmp/$f ] && cp /tmp/$f $R/dev/extra/; done
cp /tmp/mv/sticks.py /tmp/mv/firsts.py $R/dev/extra/ 2>/dev/null || true
cp $S/repo/README.md $R/README.md; cp $S/repo/GAPS.md $R/GAPS.md; cp $S/repo/DEV.md $R/dev/README.md; cp $S/repo/sync.sh $R/tools/sync.sh; cp -r $S/repo/licenses/. $R/licenses/; touch $R/.nojekyll
printf '__pycache__/\n*.pyc\nnode_modules/\n/game\n/keep\n' > $R/.gitignore
cd $R; git add -A; git status --short | wc -l
