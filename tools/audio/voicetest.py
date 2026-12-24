from say import *; import json,time
t=time.time(); R={}
for s in range(3,103):
    x=say('加油，加油！',s,1.1); R[s]=(round(f0med(x)),round(len(x)/FS,2))
print(round(time.time()-t),'s'); json.dump(R,open('/tmp/snd/kpitch.json','w'))
f=sorted([(v[0],s,v[1]) for s,v in R.items()]); print(f)
