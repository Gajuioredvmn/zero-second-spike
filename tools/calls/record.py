"""Render the 31 players locally. Run in a scratch folder containing
vits-zh-aishell3/ from k2-fsa/sherpa-onnx tts-models. Requires Node 20,
opencc-python-reimplemented, numpy, soundfile and onnxruntime.
"""
import hashlib
import json
import os
import re
import subprocess
from pathlib import Path
from opencc import OpenCC
from multiprocessing import Pool

root=Path(__file__).resolve().parents[2]
cc=OpenCC('t2s')
cast=dict(ace=3,setter=2,quick=14,lefty=7,elegant=1,tower=9,libero=8,xia=22,han=6,tang=17,
          i_goggle=16,i_cannon=28,i_wall=13,i_violet=26,i_wave=11,i_giant=18,i_libero=39,
          b_shadow=20,b_wave=24,b_spark=42,b_violet=27,b_cannon=31,b_wall=37,b_libero=5,
          c_shadow=0,c_queen=41,c_giant=30,c_goggle=34,c_violet=43,c_spark=33,c_libero=44)
# A missed contact isn't necessarily a fault by the speaking player.
regret=dict(
 ace='我的錯 下一球我扛 沒關係再來',setter='沒配好 我沒跟上 再喊我一次',quick='慢半拍 哎呀差一點 下次早點喊',
 lefty='可惜 換個方向吧 再試一次',elegant='只差一點 別急著追 下球再調整',tower='我晚了 還差一步 肩膀鬆一下',
 libero='就差這麼點 我還追得上 下次給我救',xia='別在意 腳再快一點 我記住了',han='沒跟到 下次補上 我知道了',
 tang='哎唷好險 差一點點啦 等我一下嘛',
 i_goggle='我看錯了 換個站位 往裡半步',i_cannon='這分怪我 唉太急了 再給我來一次',i_wall='時間早了 手別急 我來調整',
 i_violet='失算了 這次沒跟好 有點急',i_wave='差一拍呢 好啦繼續 慢慢追',i_giant='我沒趕上 站近一點吧 讓我緩一緩',i_libero='來不及啦 我再靠前點 怎麼這麼快',
 b_shadow='是我沒看清 再近一點 再等一下',b_wave='剛好擦過了 手慢了點 好險哪',b_spark='哇好快喔 噢沒追上 這也能進',
 b_violet='可惜了 別掉節奏 我調一下',b_cannon='我太用力了 下回我來 這球好重',
 b_wall='先把腳站穩 差個手掌 重新來過',b_libero='晚了一點啦 有摸到耶 我再跑快點',
 c_shadow='差半步呢 我會注意 打亂她們',c_queen='這球我的責任 下球拉回來 別低頭',c_giant='我反應慢了 差一點碰到 再跨一步',
 c_goggle='我判斷錯了 位置偏了點 她換方向了',c_violet='這球漏了 下次我會到 先跟緊她',c_spark='急了急了 下一球跟我 怪我太急啦',
 c_libero='手慢了半拍 下回我補 再靠過來點')
# CourtVoice.captain uses the same order for all three teams.
tactics = {
    'i_cannon': '又是快攻看中間 注意左邊 注意右邊 小心後排 小心吊球 她們都打同一邊 後排退一步 多吊幾球 打空檔 發球找她',
    'b_wave': '中間快球喔 左邊來囉 右邊來囉 後排會上來 留意她放短喔 又走那一邊了 稍微往後站喔 試試小吊球 找沒人的地方 發給她接吧',
    'c_queen': '盯快攻 左邊併攔 右邊併攔 注意後排進攻 往前防吊 守住那一側 後排再退半步 吊她們前面 攻空位 對準她發',
}


def script():
    js="""import {CUES} from './js/remarks.js';
    import {ASIDE} from './js/aside.js';
    console.log(JSON.stringify([CUES,ASIDE]));"""
    out,aside=json.loads(subprocess.check_output(['node','--input-type=module','-e',js],cwd=root))
    for key,d in out.items():
        if key in tactics:
            d['tactics']=tactics[key].split()
        d['regret']=regret[key].split()
        if key in aside:
            d['rest']=aside[key][:3]
            d['party']=aside[key][3:]
    return out
def tasks(scripts):
    for key,d in scripts.items():
        for kind,lines in d.items():
            for i,t in enumerate(lines):
                text=re.sub(r'[^一-鿿]','',cc.convert(t.replace('妳','你').replace('拚','拼')))
                speed=(1.30 if kind in ('mine','ask','block','cover','hit','tip','reach','out') else 1.17)+(cast[key]%5-2)*.018
                name=Path('raw')/key/(hashlib.md5(str((cast[key],text,speed)).encode()).hexdigest()[:13]+'.wav')
                yield key,kind,i,t,text,cast[key],speed,name
def render(job):
    import speak
    import soundfile as sf
    key,k,i,t,text,sid,spd,path=job
    x=speak.utter(text,sid,spd)
    path.parent.mkdir(exist_ok=True,parents=True)
    sf.write(str(path)+'.tmp',x,8000,format='WAV')
    os.replace(str(path)+'.tmp',path)
if __name__=='__main__':
    import sys
    assert len(set(cast.values()))==len(cast)==31
    todo=[job for job in tasks(script()) if not job[-1].exists() and
          ('--extras' not in sys.argv or job[1] in ('regret','rest','party'))]
    print('Rendering',len(todo),flush=True)
    with Pool(int(os.environ.get('JOBS','3'))) as pool:
        for _ in pool.imap_unordered(render,todo): pass
