import cv2,numpy as np,sys
n=int(sys.argv[1]); L=[cv2.imread(f'/tmp/np_{i}.jpg') for i in range(n)]; h=600; L=[cv2.resize(a,(int(a.shape[1]*h/a.shape[0]),h),interpolation=cv2.INTER_AREA) for a in L]; k=(n+1)//2 if n>5 else n
rows=[np.hstack(L[i:i+k]) for i in range(0,n,k)]; w=max(r.shape[1] for r in rows); rows=[np.pad(r,((0,0),(0,w-r.shape[1]),(0,0))) for r in rows]; cv2.imwrite(sys.argv[2],np.vstack(rows),[1,82])
