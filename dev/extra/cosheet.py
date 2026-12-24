import cv2,numpy as np,os,sys
ids=sys.argv[1].split(',') if len(sys.argv)>1 else ['open','d1','d2','d3','d4','d5','eve','cup','next']; C=[]
for i in ids:
    F=[f'/tmp/co_{i}_{k}.jpg' for k in range(4)]
    if not all(os.path.exists(f) for f in F): print('missing',i); continue
    C.append(cv2.copyMakeBorder(np.vstack([cv2.copyMakeBorder(cv2.imread(f),3,3,3,3,cv2.BORDER_CONSTANT,value=(92,42,27)) for f in F]),6,6,6,6,cv2.BORDER_CONSTANT,value=(255,255,255)))
for n in range(0,len(C),3): a=np.hstack(C[n:n+3]); cv2.imwrite(f'/tmp/co{n//3}.jpg',a,[1,86]); print(n//3,a.shape)
