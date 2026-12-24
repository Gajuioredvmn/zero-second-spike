import os,sys,json,filecmp
G='/home/claude/volley/game/'; old=sys.argv[1]; out=[]
for d,_,fs in os.walk(G):
    for f in fs:
        p=os.path.join(d,f); rel=os.path.relpath(p,G)
        if rel=='package.json' or rel.endswith('referee.bin'): continue
        q=os.path.join(old,rel)
        if not os.path.exists(q) or not filecmp.cmp(p,q,shallow=False): out.append({'as':rel,'path':p})
print(json.dumps(out)); print(len(out),file=sys.stderr)
