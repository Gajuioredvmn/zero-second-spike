# Writes face measurements, exports every model and paints every player's sheet
import sys,pickle,os,json; sys.path.insert(0,'/home/claude/volley/tools')
from paint import *
E=dict(ace=(.038,1.538,1.483,.161),setter=(.040,1.600,1.543,.098),quick=(.040,1.537,1.475,.099),lefty=(.040,1.603,1.543,.097),elegant=(.038,1.603,1.548,.206),tower=(.041,1.600,1.535,.108),libero=(.041,1.537,1.479,.086),wall=(.040,1.597,1.534,.104),goggle=(.042,1.610,1.548,.114),cannon=(.041,1.612,1.544,.098),spark=(.040,1.561,1.503,.116),violet=(.040,1.550,1.488,.175),wave=(.036,1.535,1.474,.133),queen=(.036,1.545,1.489,.202),shadow=(.041,1.600,1.534,.202),giant=(.040,1.570,1.510,.157))
SHEETS=[ # model, team, number, name, hair, skin, libero
 ('setter','gale',1,'林曜晴',0,0,0),('ace','gale',4,'陳颯',0,0,0),('quick','gale',7,'方小羽',0,0,0),('lefty','gale',9,'葉知夏',0,0,0),('elegant','gale',11,'蘇曼',0,0,0),('tower','gale',12,'高凝',0,0,0),('libero','gale',2,'丁鈴',0,0,1),
 ('goggle','iron',3,'白芷',0,0,0),('cannon','iron',8,'馬若晨',0,"#f2c6a4",0),('wall','iron',5,'石磊磊',0,"#f3c8a8",0),('violet','iron',15,'何沐',"#5b3a26",0,0),('wave','iron',17,'鄭穗',"#1d1a1f",0,0),('giant','iron',13,'卓玥',"#4a2b1c","#f4ccb0",0),('libero','iron',1,'游晴',"#20242e",0,1),
 ('shadow','bolt',2,'江映雪',"#2f6f6b",0,0),('wave','bolt',14,'溫如玉',0,0,0),('spark','bolt',10,'雷恩熙',0,"#f6cfb2",0),('violet','bolt',6,'凌霜',0,0,0),('cannon','bolt',9,'簡若彤',"#7a2f1c","#f0c3a2",0),('wall','bolt',12,'秦嵐',"#a88a5c","#f3cdb0",0),('libero','bolt',5,'曾小鹿',"#d7b45a",0,1),
 ('shadow','crown',16,'沈墨',0,0,0),('queen','crown',18,'趙凰',0,0,0),('giant','crown',20,'高雲朵',0,"#f6d2b8",0),('goggle','crown',7,'裴知秋',"#6a4a7c",0,0),('violet','crown',11,'封玄',"#cfd3dc",0,0),('spark','crown',4,'莫子安',"#2a2c33","#f6cfb2",0),('libero','crown',3,'宮一諾',"#3c5fa8",0,1)]
PAINT='paint' in sys.argv; only=[a for a in sys.argv[1:] if a!='paint']
for n,(ex,ey,my,zm) in ({} if PAINT else E).items(): # 'paint' redraws the sheets and leaves the finished meshes alone
    g,s,i=pickle.load(open(f'/tmp/cv_{n}.pkl','rb')); i['eye']=[ex,ey,zm]; i['mouth']=[0,my,round(zm-.062,3)]; pickle.dump((g,s,i),open(f'/tmp/cv_{n}.pkl','wb'),protocol=4)
    if not only or n in only: print(n,export(n)//1024,'KB')
for m,t,no,nm,h,sk,lib in SHEETS:
    if only and m not in only: continue
    paint(m,t,no,nm,f'{OUT}/{m}_{t}.webp',hairto=h or None,skinto=sk or None,libero=bool(lib)); print(m,t,os.path.getsize(f'{OUT}/{m}_{t}.webp')//1024,'KB',flush=True)
