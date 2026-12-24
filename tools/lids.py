# Repaints the "eyes shut" strip of every face sheet: smooth skin where the open eye was, hair strands in front of it kept.
import json,sys,cv2,numpy as np,glob,os
A='/home/claude/volley/game/assets/'; J=json.load(open(A+'faces.json'))
E=dict(ace=(.038,1.538),setter=(.040,1.600),quick=(.040,1.537),lefty=(.040,1.603),elegant=(.038,1.603),tower=(.041,1.600),libero=(.041,1.537),wall=(.040,1.597),goggle=(.042,1.610),cannon=(.041,1.612),spark=(.040,1.561),violet=(.040,1.550),wave=(.036,1.535),queen=(.036,1.545),shadow=(.041,1.600),giant=(.040,1.570))
L=json.load(open('/home/claude/volley/tools/lids.json')) if os.path.exists('/home/claude/volley/tools/lids.json') else {}
def px(b,x,y): return (x-b[0])/b[2]*768,(1-(y-b[1])/b[2])*768
def work(k,debug=False):
    m=k.rsplit('_',1)[0]; im=cv2.imread(A+f'f_{k}.webp').astype(np.float32); i=J[k]; b=i['b']; por=im[:768,:768]; S=768/b[2]; rx,ry,dy=L.get(m,[.034,.026,0]); ex,ey=E[m]
    if debug:
        o=por.copy(); 
        for s in(1,-1): c=px(b,s*ex,ey+dy); cv2.ellipse(o,(int(c[0]),int(c[1])),(int(rx*S),int(ry*S)),0,0,360,(0,0,255),1,cv2.LINE_AA)
        c=px(b,0,ey); return o[int(c[1])-130:int(c[1])+110,130:638]
    return por
if __name__=='__main__':
    ks=['ace_gale','setter_gale','quick_gale','lefty_gale','elegant_gale','tower_gale','libero_gale','wall_iron','cannon_iron','spark_bolt','violet_iron','wave_iron','queen_crown','shadow_bolt','giant_iron']
    o=[work(k,True) for k in ks]; rows=[np.hstack(o[r*3:r*3+3]) for r in range(5)]; cv2.imwrite('/tmp/z1.jpg',np.vstack(rows))
