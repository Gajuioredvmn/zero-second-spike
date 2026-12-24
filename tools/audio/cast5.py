# The last batch of lines: more advice in a time-out, practice, league; and what the announcer says about changes, breaks and the final.
LN=[]
def add(k,who,start,*T):
    for i,t in enumerate(T): LN.append((f'{k}_{who}_{start+i}',k,who,t))
add('time','coach',6,'她們在等左邊，托給右邊！','她們在等右邊，托給左邊！','後排被看穿了，拉到網前打！','吊球吊太多了，用力打！')
add('prac','coach',4,'新紀錄！','看準標靶，發過去！','一球都不能掉！','跟著拍子，托給她！')
add('lg','coach',0,'贏得漂亮，回去好好休息！','沒關係，下一場贏回來！','打進冠軍戰了！','都打到這裡了，把冠軍帶回家！')
MOOD={'她們在等左邊，托給右邊！':'S','贏得漂亮，回去好好休息！':'J','沒關係，下一場贏回來！':'W','打進冠軍戰了！':'J','新紀錄！':'J'}
mood=lambda a: MOOD.get(a[3],'S')
PA=dict(nm_xia='八號，夏以安！',nm_han='十五號，韓青！',nm_tang='十號，唐果！',nm_libero='二號，丁鈴！',sub='選手替換！',to_gale='港灣颶風，請求暫停！',to_iron='鐵壁鋼構，請求暫停！',to_bolt='閃電宅配，請求暫停！',to_crown='王座電機，請求暫停！',final='冠軍戰，即將開始！',champ_gale='恭喜港灣颶風，奪下總冠軍！',champ_iron='恭喜鐵壁鋼構，奪下總冠軍！',champ_bolt='恭喜閃電宅配，奪下總冠軍！',champ_crown='恭喜王座電機，奪下總冠軍！',mvp='本季最有價值球員！')
