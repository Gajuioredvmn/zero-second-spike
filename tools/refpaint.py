# The referee: flat clean colours by nearest palette entry, face from the original drawing
import sys,pickle,json,os; sys.path.insert(0,'/home/claude/volley/tools')
import paint as pn; from paint import *
from fixskin import load_fixed
import facemap as fm
n='referee'; g,s,i=pickle.load(open(f'/tmp/cv_{n}.pkl','rb')); P=g['P']; m=(np.asarray(g['part'])=='head')&(np.abs(np.abs(P[:,0])-.038)<.012)&(np.abs(P[:,1]-1.607)<.012); zm=float(P[m,2].max()); i['eye']=[.038,1.607,round(zm,3)]; i['mouth']=[0,1.536,round(zm-.062,3)]; pickle.dump((g,s,i),open(f'/tmp/cv_{n}.pkl','wb'),protocol=4); pn._I.clear(); print('z',zm,export(n)//1024,'KB')
smp,info=INFO(n); geo,_=load_fixed(n); tri,bc=raster(geo,1536); m=tri>=0; ti=tri[m]; w=bc[m][:,:,None]; F=geo['F']; P=(geo['P'][F[ti]]*w).sum(1); N=(geo['N'][F[ti]]*w).sum(1); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9; pt=np.asarray(geo['part'])[F[ti,0]]
q=cKDTree(np.c_[smp['SP'],smp['SN']*.012]).query(np.c_[P,N*.012],k=9,workers=-1)[1]; C=lab(np.median(smp['SC'][q],axis=1).astype(np.float32)); SK=info['skin'].astype(np.float32); W_=hexc('#fbfcfe'); NV=hexc('#2c4585'); BK=hexc('#23283a'); HR=hexc('#23242c'); GR=hexc('#84868e')
def near(cands): L=np.stack([lab(c) for c,_ in cands]); return np.stack([o for _,o in cands])[np.linalg.norm((C[:,None]-L[None])*np.array([.8,1.1,1.1]),axis=2).argmin(1)]
col=np.zeros((len(ti),3),np.float32); sk0=SK
hd=pt=='head'; col[hd]=near([(SK,SK),(SK*.8,SK),(np.array([18,18,21.]),HR),(np.array([120,120,122.]),GR),(np.array([26,40,80.]),NV),(np.array([250,250,250.]),W_)])[hd]
j=pt=='jersey'; col[j]=near([(np.array([250,250,252.]),W_),(np.array([205,208,214.]),W_),(np.array([26,42,84.]),NV),(np.array([25,25,28.]),BK)])[j]; y=P[:,1]; lowj=j&(y<1.30)&~((np.abs(P[:,0])<.07)&(N[:,2]>.2)); col[lowj]=W_
col[pt=='arm']=SK; l=(pt=='leg')|(pt=='shorts'); col[l]=NV; col[l&(y<.075)]=hexc('#f7fafc'); col[l&(y<.018)]=hexc('#b9c6d2'); belt=(y>.985)&(y<1.022)&(pt=='shorts'); col[belt]=BK; col[belt&(np.abs(P[:,0])<.022)&(N[:,2]>.3)]=hexc('#d9dfe6')
R=1536; img=np.zeros((R,R,3),np.float32); img[m]=col; idx=distance_transform_edt(~m,return_distances=False,return_indices=True); img=img[idx[0],idx[1]]; f=f'{OUT}/referee_ref.webp'; Image.fromarray(np.clip(img,0,255).astype(np.uint8)).resize((1024,1024),Image.LANCZOS).save(f,quality=84,method=5); print(os.path.getsize(f)//1024,'KB')
im,inf=fm.compose(n,'ref',None,None); f=f'{OUT}/f_referee_ref.webp'; Image.fromarray(im[:,:,::-1]).save(f,quality=88,method=5); mp=OUT+'/faces.json'; J=json.load(open(mp)); J['referee_ref']=inf; json.dump(J,open(mp,'w'),separators=(',',':')); print(inf)
