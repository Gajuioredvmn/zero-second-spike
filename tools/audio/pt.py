import tag, json; from opt2 import *
GY=hall(1.9,.012,5800,9); X='/tmp/snd/ext/soundfx/soundfx.d/'; 
def mp3(f): 
    import subprocess; w=f'/tmp/snd/ext/{f}.wav'; subprocess.run(['ffmpeg','-loglevel','error','-y','-i',X+f+'.mp3','-ar','44100','-ac','2',w]); return w
O=json.load(open('/tmp/snd/opt_ball.json'))
def test(n,f):
    b=buf(3.6); [put(b,f(i),t,.8) for i,t in enumerate((.25,1.3,2.45))]; x=rev(b,GY,.3); print(n,[(a,p) for a,p in tag.tag(x,44100,'ced',7)],flush=True)
P={k:nm(load(mp3(k))) for k in ('punch1','punch2','punch3')}
for k,v in P.items(): print(k,round(len(v)/SR,2)); test(k,lambda i:v)
BH=lambda kind,i: (lambda p: ballhit(p['f']*(1+.05*(i-1)),p['k'],p['tc'],p['sl'],p['sf'],p['sd'],p['cl'],p['cs'],p['lo'],p['g'],p['wood'] if kind=='floor' else 0,i))(O[kind])
def mixs(i,pk,pg,bg,semi=0): b=buf(1.); put(b,repitch(P[pk],semi+(i-1)*.7),0,pg); put(b,BH('spike',i),0,bg); return drive(nm(b),1.8)
for pk in P:
    for semi in (0,3,-3): test(f'{pk} {semi} + ball',lambda i:mixs(i,pk,.8,.7,semi))
test('ball only',lambda i:BH('spike',i))
