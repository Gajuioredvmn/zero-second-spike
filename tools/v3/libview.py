# draws the raw sample haircuts as styles v_<name>, to look at them
import pickle; from styles import *
L=pickle.load(open('/tmp/strands.pkl','rb'))
for n,S in L.items():
    h=Hair(1); h.cap(LINE_DOWN,.004)
    for s in S: h.strand(s['P'],s['O'],s['w'],s['h'],kids=0)
    save(h,'v_'+n,[])
