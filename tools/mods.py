# index.html asks for every program file before it starts the game (so that old and new ones never mix): this writes the list of them
import os,re,sys
R=sys.argv[1] if len(sys.argv)>1 else '/home/claude/volley/game'; p=R+'/index.html'; s=open(p,encoding='utf8').read()
L=['vendor/three.module.min','main']+sorted(f[:-3] for f in os.listdir(R+'/js') if f.endswith('.js') and f!='main.js'); n=re.sub(r"const M = '[^']*'\.split\(' '\);","const M = '"+' '.join(L)+"'.split(' ');",s); assert n.count("const M = '")==1
if n!=s: open(p,'w',encoding='utf8').write(n)
print('program files',len(L),'changed' if n!=s else 'same')
