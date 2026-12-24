import cv2,numpy as np,glob,sys
o=sys.argv[1]; n=int(sys.argv[2]) if len(sys.argv)>2 else 5; W=int(sys.argv[3]) if len(sys.argv)>3 else 300; fs=sorted(glob.glob(o+'_[0-9][0-9].jpg')); h=[(lambda i:cv2.resize(i,(W,int(W*i.shape[0]/i.shape[1])),interpolation=cv2.INTER_AREA))(cv2.imread(f)) for f in fs]
rows=[np.hstack(h[i:i+n]+[np.full_like(h[0],255)]*(n-len(h[i:i+n]))) for i in range(0,len(h),n)]; cv2.imwrite(o+'_sheet.jpg',np.vstack(rows),[1,84]); print(len(h))
