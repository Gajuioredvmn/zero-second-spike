# blender -b Xiaoyu-Kit.blend -t 2 -P dev/export07.py -- assets/court-kit.json
import bpy,bmesh,sys,math,base64,json,numpy as np
from mathutils import Vector
S=bpy.context.scene
rig=bpy.data.objects['01 • Anatomy'].parent
rig.data.pose_position='REST'
names={'Pelvis':0,'Spine':1,'Ribs':2,'Chest':3,'Neck':4,'Head':5}
for side,d in [('.L',0),('.R',1)]:
 for name,i in [('Clavicle',6),('UpperArm',7),('Forearm',8),('Twist',8),('Palm',9)]:
  names[name+side]=i+d*7
 for name,i in [('Thigh',20),('Shin',21),('Ankle',22),('Toes',23)]:
  names[name+side]=i+d*4
colors={'Warm porcelain':20,'Midnight':21,'Indigo':22,'Vermilion':23,'Porcelain white':24,'Neoprene':25,'Rubber':26,'Woven tape':27}
verts=[];faces=[];fast=[];cnt={}
def smooth(a,b,x):
 t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)
# Bones 40/41 carry the translation of the shoulder socket in the rib
# frame. Neither the cloth nor the armpit should inherit humeral twist.
def socket(x,y):
 return smooth(.067,.155,abs(x))*smooth(1.273,1.397,y)
def coords(v,group):
 X,y,z=v.co;s=1 if X>=0 else -1;x=abs(X)
 W={}
 for g in v.groups:
  b=group.get(g.group)
  if b!=None and g.weight>.001:W[b]=W.get(b,0)+g.weight
 # Rebind Blender's relaxed A-pose against the game's T-pose.
 arm=sum(w for b,w in W.items() if b in (7,8,9,14,15,16))
 h=z*1.034; p=np.array([x*1.018,h,-y*1.025])
 if arm:
  u=max(0,min(1,(1.352-z)/.257))
  l=(1.352-z)/.257
  if z<1.095:l=1+(1.095-z)/.258
  center=.167+.073*u+.044*max(0,l-1)
  cy=.003+.011*u-.064*max(0,l-1)
  px=.15636+.19564*min(l,1)+.210*max(0,l-1)
  dst=np.array([px,1.382+(x-center)*.96,-.009+.011*max(l-1,0)-(y-cy)])
  p+=arm*(dst-p)
  if l>1.75:
   b=8 if s==1 else 15
   W={b:1}
 if skin and z<.75 and x<.206:
  k=(1-.29*smooth(.634,.704,z))*(1-.053*smooth(.4,.62,z))
  p[0]=.089+(p[0]-.089)*k;p[2]*=k
 if o.name.startswith("03"):
  p[0]*=1.025;p[2]*=1.005
 if (skin and x<.205 and .55<z<.75) or o.name.startswith("03"):
  w=(1-smooth(.72,.90,z))*smooth(0,.036,x)
  W={20 if s>0 else 24:w,0:1-w}
 # Shape the shell and trim together. The shader prints the live roster.
 if arm:
  taper=smooth(.18,.28,p[0])*smooth(.555,.49,p[0])
  p[1]=1.382+(p[1]-1.382)*(1-.123*taper)
  p[2]*=1-.11*taper
 elif z>.805:
  waist=smooth(.835,1.036,z)*smooth(1.315,1.06,z)
  p[0]*=1-.076*waist
  p[2]*=1-.089*waist
  if not skin and not o.name.startswith('03'):
   # The jersey slides across the ribs. Pin the binding to the thorax,
   # independently of neck rotation. Grade the shoulder down to the deltoid.
   # Continuous weights through the ribs and waist.
   for j,(a,b) in enumerate([(.95,1.095),(1.095,1.222),(1.222,1.352)]):
    if h<=b or j==2:
     q=smooth(a,b,h)
     W={j:1-q,j+1:q}
     break
   p[1]-=smooth(1.34,1.466,h)*(.016+.023*smooth(.053,.15,x))
   p[2]*=1-.12*smooth(1.33,1.44,h)*smooth(-.03,.06,p[2])
   # Round the binding over the acromion. Both sides of the facing
   # need the same ease and weights as the top of the armhole.
   u=smooth(.070,.148,p[0])*smooth(1.316,1.407,p[1])
   p[0]-=.015*u
   p[1]+=.010*u
   # Scoop the lower armhole toward the crease instead of leaving
   # a straight band running all the way to the side seam.
   arc=smooth(.104,.153,p[0])*math.exp(-((p[1]-1.282)/.041)**2)
   p[0]-=.008*arc
   p[1]+=.022*arc
   p[2]+=.014*u*math.tanh((p[2]+.009)/.022)
   w=socket(p[0],p[1])
   if w:
    W={b:v*(1-w) for b,v in W.items()}
    W[40 if s>0 else 41]=w
   # Long shallow tension folds. Keep several rows between the tucked
   # waist and the hanging hem so the fabric cannot turn back on itself.
   roll=smooth(1.12,.85,z)
   side=smooth(.07,.15,x)
   p[1]+=(.025+.005*math.cos(X*20+1.4)+.008*side)*roll
   ripple=math.sin(41*z+16*x+X*7+math.sin(19*X))
   p[2]+=(.004+.004*ripple)*roll*np.sign(p[2])
   p[0]+=(.003*ripple-.008)*roll*side
 elif z<.63:
  f=smooth(.60,.48,z)*smooth(.04,.21,z)
  p[0]=.109+(p[0]-.109)*(1-.129*f)
  p[2]*=1-.132*f
  if z<.13:p[2]=.022+(p[2]-.022)*(1-.145*smooth(.13,.06,z))
 if o.name.startswith('03'):
  p[1]+=.032*smooth(.82,.685,z)
 p[0]*=s
 if not W:W={0:1}
 J=sorted(W,key=W.get,reverse=True)[:4];w=[W[b] for b in J]
 w=[round(a*255/sum(w)) for a in w];w[0]+=255-sum(w)
 return p,J+[0]*(4-len(J)),w+[0]*(4-len(w))
for o in list(S.objects):
 if o.type!='MESH' or o.hide_render or o.name.startswith(('Face','Catchlight','Pupil','Smile','Original','07 •','Gale •')):continue
 skin=o.name.startswith('01')
 for m in o.modifiers:m.show_viewport=False
 if skin or o.name.startswith('03') or 'welt' in o.name or 'binding' in o.name:
  m=o.modifiers.new('Game LOD','DECIMATE');m.ratio=.36 if skin else .43 if o.name.startswith('03') else .54
 obj=o.evaluated_get(bpy.context.evaluated_depsgraph_get())
 mesh=obj.to_mesh();mesh.calc_loop_triangles()
 if o.name.startswith('03'):
  # Fold the open trouser edge inwards to meet the thigh.
  bm=bmesh.new();bm.from_mesh(mesh)
  edges=[e for e in bm.edges if e.is_boundary and max(v.co.z for v in e.verts)<.697]
  rim=bmesh.ops.extrude_edge_only(bm,edges=edges)['geom']
  for v in rim:
   if isinstance(v,bmesh.types.BMVert):
    x=.089 if v.co.x>0 else -.089
    v.co.x=x+(v.co.x-x)*.57;v.co.y*=.57;v.co.z+=.002
  bm.to_mesh(mesh);bm.free();mesh.calc_loop_triangles()
 group={g.index:names.get(g.name) for g in o.vertex_groups}
 data=[coords(v,group) for v in mesh.vertices]
 used={}
 for t in mesh.loop_triangles:
  co=t.center;x=abs(co.x);z=co.z
  if skin:
   if x>.205 and z<.825:continue
   if x<.205 and (z<.085 or .715<z<1.30 and (x<.145 or z<1.17)):continue
   if z>1.0:continue
   if z<1.115 and x>.215 and z>.887:continue
  tag=colors[mesh.materials[t.material_index].name]
  if o.name.startswith("03"):tag=21
  if o.name.startswith("02"):tag={24:28,23:29,21:30,22:30}[tag]
  if o.name.startswith(("Neck","Armhole","Waist")):tag=30
  if o.name.startswith(("Elbow","Sleeve")):tag=31
  if o.name.startswith(("Shoe","Lace")):tag=32
  if o.name.startswith(("Foxing","Heel accent","Sock piping")):tag=33
  ids=[]
  for index in t.vertices:
   key=(index,tag)
   if key not in used:
    used[key]=len(verts)
    verts.append((*data[index],tag))
   ids.append(used[key])
  faces.append(ids)
  if not o.name.startswith(('Lace','Heel accent','Gale')):fast.append(ids)
 cnt[o.name]=len(used)
 obj.to_mesh_clear()
# Work directly in bind space at the socket. The A-pose mapping above
# is singular where a triangle straddles the armpit. Give the arm an
# overlapping rounded cap that rotates with the humerus, and the torso
# its own clavicular shelf. The distal end tucks under the elbow cuff.
def loft(rows,n,point,flip=False):
 first=len(verts)
 for i,row in enumerate(rows):
  for k in range(n):
   a=k*math.tau/n
   pos,j,b,w=point(*row,math.sin(a),math.cos(a))
   f=round(w*255)
   verts.append((np.array(pos),[j,b,0,0],[255-f,f,0,0],20))
   if not i:continue
   v=first+(i-1)*n+k;u=first+(i-1)*n+(k+1)%n
   for tri in [[v,u,u+n],[v,u+n,v+n]]:
    if flip:tri.reverse()
    faces.append(tri);fast.append(tri)
# Base of the neck stays within the V. Only the top follows the jaw.
def torso(y,rx,rz,z,s,c):
 if abs(rx*s)>.067 and y>1.273:
  j,b,q=3,40 if s>0 else 41,socket(rx*s,y)
 elif y<1.355:j,b,q=2,3,smooth(1.23,1.37,y)
 elif y<1.49:j,b,q=3,4,smooth(1.399,1.49,y)
 else:j,b,q=4,5,smooth(1.49,1.559,y)
 return (rx*s,y,z+rz*c),j,b,q
loft([(1.238,.112,.077,.001),(1.295,.139,.086,.003),
      (1.311,.147,.088,.003),(1.326,.154,.087,.001),
      (1.340,.163,.085,-.001),(1.351,.174,.081,-.003),
      (1.362,.185,.075,-.005),(1.374,.192,.070,-.007),
      (1.384,.193,.066,-.008),(1.394,.188,.063,-.009),
      (1.405,.179,.060,-.010),(1.416,.166,.054,-.011),
      (1.424,.149,.050,-.012),(1.429,.125,.049,-.012),
      (1.434,.102,.048,-.012),(1.441,.080,.047,-.012),
      (1.450,.061,.046,-.011),(1.462,.050,.045,-.010),
      (1.478,.045,.044,-.008),(1.497,.045,.046,-.005),
      (1.522,.05,.053,-.002),(1.55,.047,.05,0),
      (1.568,.032,.035,0)],48,torso)
for side,j in [(1,7),(-1,14)]:
 def upper(x,ry,rz,s,c):
  return (side*x,1.382+ry*s,-.009+rz*c),j,j+1,smooth(.313,.394,x)
 # Allow for the longitudinal arm scale in the shader. The medial
 # end stays tucked inside the axilla throughout the overhead arc.
 loft([(.120,.003,.003),(.122,.016,.017),(.127,.026,.028),
       (.134,.035,.037),(.142,.041,.043),(.151,.045,.046),
       (.160,.046,.048),(.170,.046,.048),(.181,.045,.047),
       (.194,.044,.046),(.209,.041,.044),(.227,.039,.042),(.252,.037,.040),
       (.272,.036,.039),(.294,.034,.036),(.308,.031,.033),
       (.318,.028,.03),(.333,.024,.025),(.343,.018,.019)],28,upper,side>0)
v=np.array([q[0] for q in verts])
tri=np.array(faces);a,b,c=v[tri].transpose(1,0,2)
N=np.zeros_like(v)
for k in range(3):np.add.at(N,tri[:,k],np.cross(b-a,c-a))
N/=np.maximum(np.linalg.norm(N,axis=1)[:,None],1e-9)
lo=v.min(0);s=(v.max(0)-lo).max()/65534
nv=len(v);print(nv,len(tri),cnt)
assert nv<65536
pack=lambda x: x.tobytes()+bytes(-x.nbytes%4)
stream=b''.join(map(pack,[np.c_[np.rint((v-lo)/s),np.zeros(nv)].astype('<u2'),np.c_[N*127,np.zeros(nv)].round().astype('i1'),np.zeros((nv,2),'<u2'),np.array([q[1] for q in verts],'u1'),np.array([q[2] for q in verts],'u1'),np.array([[q[3],188 if q[3]==20 else 134,0,0] for q in verts],'u1'),tri.astype('<u2'),np.array(fast,'<u2')]))
json.dump(dict(h=dict(nv=nv,nt=len(tri),nl=len(fast),lo=lo.tolist(),s=s),d=base64.b64encode(stream).decode()),open(sys.argv[-1],'w'),separators=(',',':'))
