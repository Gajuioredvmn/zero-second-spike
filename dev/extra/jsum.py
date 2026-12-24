import json,sys,collections
for f in sys.argv[1:]:
    j=json.load(open(f)); G=collections.Counter(); B=collections.Counter()
    for k,o in j['out'].items():
        g=k.split('| ')[-1] if '|' in k else 'camera'; g={'hnd':'hands','elb':'elbows','kne':'knees'}.get(g[:3],{'ftL':'feet','ftR':'feet'}.get(g,g)); G[g]+=o['n']
        if o['mx']>1.5: B[g]+=o['n']
    print(f, 'points',j['pts'],'frames',j['frames'],'| trembling joint-frames per 1000 frames:',{k:round(v*1000/j['frames']) for k,v in G.most_common()},'| strong:',{k:round(v*1000/j['frames']) for k,v in B.most_common()})
