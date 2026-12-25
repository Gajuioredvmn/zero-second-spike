"""From repo root run node tools/v3/athlete.mjs > /tmp/athlete.json
then blender -b -t 2 -P tools/v3/athlete.py. Units are metres.
The game keeps face morphs, finger articulation and cloth physics live.
"""
import bpy, json, math, base64, os
from mathutils import Vector
from pathlib import Path

bpy.ops.wm.read_factory_settings(use_empty=True)
d=json.load(open('/tmp/athlete.json'))
J=d['j']
profile=dict(head=.86, upper=1.145, fore=1.095, neck=.018)
def smooth(a,b,x):
    t=max(0,min(1,(x-a)/(b-a)))
    return t*t*(3-2*t)
def sculpt(p):
    x,y,z=p
    a=abs(x)
    # Blend deltoid into clavicle, keeping the neck seam, elbow and wrist fixed.
    cap=smooth(1.16,1.38,y)*smooth(.055,.156,a)*(1-smooth(.20,.352,a))
    dx=.014*cap
    dy=-.006*cap
    # Give the forearm a taper at the wrist, with volume near the elbow.
    muscle=smooth(.245,.349,a)*(1-smooth(.38,.52,a))*smooth(1.20,1.3,y)
    dy+=(y-1.382)*.055*muscle
    dz=(z+.005)*.06*muscle
    # Shape the quad and calf separately, fading before kneepads and shoes.
    quad=smooth(.60,.72,y)*(1-smooth(.78,.885,y))
    calf=smooth(.17,.35,y)*(1-smooth(.36,.46,y))
    dx+=(a-.089)*(.055*quad+.042*calf)
    dz+=.005*quad*smooth(.005,.06,z)-.004*calf*smooth(.015,.07,-z)
    return (x+math.copysign(1,x)*dx,y+dy,z+dz)
def xyz(p):
    return Vector((p[0],-p[2],p[1]))
def triples(a):
    return [a[i:i+3] for i in range(0,len(a),3)]
P=triples(d['body']['p'])
n=d['count']
if d.get('court'):
    profile=d['profile']
    bind=triples(d['bind'])
else:
    basis=[xyz(p) for p in P[:n]]
    m=bpy.data.meshes.new('Rest surface')
    m.from_pydata(basis,[],[])
    tmp=bpy.data.objects.new('Fit',m)
    bpy.context.collection.objects.link(tmp)
    tmp.shape_key_add(name='Rest')
    fit=tmp.shape_key_add(name='Athlete')
    for i,v in enumerate(fit.data):
        v.co=xyz(sculpt(P[i]))
    # One signed tenth of a millimetre per step would overflow at the shoulder.
    # Store 0.125 mm steps. Coincident UV and outline copies stay coincident.
    delta=[]
    for i,v in enumerate(fit.data):
        a=v.co-basis[i]
        delta.extend(round(q*8000) for q in (a.x,a.z,-a.y))
    assert max(map(abs,delta))<128
    for i in range(n):
        P[i]=[x+delta[i*3+k]/8000 for k,x in enumerate(P[i])]
    bpy.data.objects.remove(tmp,do_unlink=True)
    bpy.data.meshes.remove(m)
    profile['delta']=base64.b64encode(bytes(q%256 for q in delta)).decode()
    profile['shoulder']=sculpt(J[7])
    Path('assets/athlete.json').write_text(json.dumps(profile,separators=(',',':'))+'\n')
# Build the editable rig in its fitted rest pose. Fold runtime half-angle
# joints into the adjacent bones for the Blender preview.
names=d['names']+[f'lock{i}' for i in range(8)]+[f'hem{i}' for i in range(4)]
half=[7,14,8,15,20,24,21,25,8,15]
def bone(b):
    return half[b-40] if b>=40 else b
def scale(b):
    if b==5 or 28<=b<36:return Vector((profile['head'],)*3)
    return Vector((profile['upper'] if b in (7,14) else profile['fore'] if b in (8,15) else 1,1,1))
rest=[xyz(p) for p in J]
new=[]
for b,p in enumerate(rest):
    parent=d['par'][b]
    q=p.copy() if parent<0 else new[parent]+(p-rest[parent])*scale(parent)
    if not d.get("court") and b in (7,14):q=xyz(sculpt(J[b]))
    if b==5:q.z+=profile['neck']
    new.append(q)
arm=bpy.data.armatures.new('Athlete')
rig=bpy.data.objects.new('07 • Fang Xiaoyu',arm)
bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig
bpy.ops.object.mode_set(mode='EDIT')
bones=[]
for i,p in enumerate(new):
    b=arm.edit_bones.new(names[i])
    b.head=p
    child=next((k for k,j in enumerate(d['par']) if j==i and k<28),None)
    b.tail=new[child] if child else p+Vector((0,0,.035))
    if d['par'][i]>=0:b.parent=bones[d['par'][i]]
    bones.append(b)
# Auxiliary translations are evaluated in the chest frame. The web
# rig uses uSupport instead of growing the fixed skinning palette.
support_names=('Support.L','Support.R')
for side,name in zip((1,-1),support_names):
    b=arm.edit_bones.new(name)
    b.parent=bones[2]
    b.head=xyz((side*.068,1.32,.038))
    b.tail=xyz((side*.068,1.265,.117))
bpy.ops.object.mode_set(mode='OBJECT')
for name in support_names:
    b=rig.pose.bones[name]
    b['travel_m']=.020
    b['stiffness']=550.
    b['damping']=18.
    b['shear_stiffness']=720.
    b['shear_damping']=34.
    b['lateral_travel_m']=.011
    b['lateral_stiffness']=610.
    b['lateral_damping']=24.
arm.display_type='STICK'
colors=[(.95,.61,.46,1),(.94,.96,1,1),(.03,.04,.13,1),(.018,.018,.04,1),(.92,.93,.96,1),(.94,.17,.07,1),(.06,.1,.23,1),(.26,.11,.04,1)]
def build(name,g,points,faces,col):
    idx=sorted(set(i for f in faces for i in f))
    local={i:k for k,i in enumerate(idx)}
    verts=[];weights=[]
    for i in idx:
        w={}
        for k in range(4):
            b=bone(g['j'][i*4+k])
            v=g['w'][i*4+k]
            if v:w[b]=w.get(b,0)+v
        total=sum(w.values())
        assert total
        p=xyz(points[i])
        verts.append(sum(((new[b]+(p-rest[b])*scale(b))*(v/total) for b,v in w.items()),Vector()))
        weights.append(w)
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],[[local[i] for i in f] for f in faces])
    mesh.validate()
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    mat=bpy.data.materials.new(name);mat.diffuse_color=colors[col]
    mesh.materials.append(mat)
    for f in mesh.polygons:f.use_smooth=True
    groups=[obj.vertex_groups.new(name=s) for s in names]
    aux = [obj.vertex_groups.new(name=s) for s in support_names] if name in ('Jersey','Jersey back','Trim','Torso form') else []
    for i,w in enumerate(weights):
        mask=0
        if aux:
            x,y,z=(bind if points is P and d.get("court") else points)[idx[i]]
            mask=(1-smooth(.075,.154,abs(x)))*smooth(.035,.101,z)
            mask*=smooth(1.066,1.219,y)*(1-smooth(1.286,1.40,y))
            blend=smooth(-.062,.062,x)
            for group,f in zip(aux,(blend,1-blend)):
                if mask*f>0:group.add([i],mask*f,'REPLACE')
        for b,v in w.items():
            if mask<1:groups[b].add([i],(1-mask)*v/sum(w.values()),'REPLACE')
    if aux and name in ('Jersey','Torso form'):
        for v in mesh.vertices:
            assert abs(sum(g.weight for g in v.groups)-1)<1e-5
        for group in aux:
            peak=max((g.weight for v in mesh.vertices for g in v.groups if g.group==group.index),default=0)
            assert peak>.42, (name,group.name,peak)
    obj.modifiers.new('Skeleton','ARMATURE').object=rig
    obj.parent=rig
parts={}
for f in triples(d['body']['ix']):
    part=d['body']['x'][4*f[0]]
    parts.setdefault(part,[]).append(f)
for k,fs in parts.items():
    layers={20:('Skin',0),21:('Shorts',2),22:('Pads',3),23:('Straps',3),
            24:('Shoes',4),25:('Shoe panels',5),26:('Soles',6),27:('Laces',4),
            28:('Jersey',1),29:('Jersey back',1),30:('Trim',2),31:('Sleeves',2),
            32:('Knee pads',3),33:('Pad front',5)}
    if k in layers:name,colour=layers[k]
    else:
        name=['Skin','Jersey','Shorts','Pads','Socks','Shoes','Soles','Hair','Accessory','Trim','Facing','Collar','Nails'][k]
        colour=k if k<8 else 0 if k==12 else 2
    build(name,d['body'],P,fs,colour)
build('Face',d['face'],triples(d['face']['p']),triples(d['face']['ix']),0)
# Separate fitting form under the uniform. The mobile renderer omits this
# covered surface, using the torso collision profile instead.
rings=[(.87,.145,.108,0),(.96,.128,.092,0),(1.05,.114,.081,0),
       (1.13,.116,.084,.003),(1.21,.128,.092,.009),(1.27,.132,.096,.010),
       (1.33,.139,.091,.005),(1.38,.155,.079,-.004),
       (1.406,.119,.063,-.011),(1.423,.052,.038,-.016)]
form={'j':[],'w':[]}
points=[];faces=[]
for y,rx,rz,z in rings:
    lo=min(3,max([0]+[i for i in range(4) if J[i][1]<=y]))
    w=round(255*max(0,min(1,(y-J[lo][1])/(J[lo+1][1]-J[lo][1]))))
    for k in range(32):
        t=math.tau*k/32
        i=len(points);j=i+1 if k<31 else i-31
        points.append((rx*math.cos(t),y,z+rz*math.sin(t)))
        form['j'].extend((lo,lo+1,0,0))
        form['w'].extend((255-w,w,0,0))
        if i>=32:faces.append([i-32,i,j,j-32])
build('Torso form',form,points,faces,0)
for a in bpy.context.screen.areas:
    if a.type=='VIEW_3D':
        r=a.spaces.active.region_3d
        r.view_rotation=(.707107,.707107,0,0)
        r.view_location=(0,0,.9);r.view_distance=2.9
        a.spaces.active.overlay.show_overlays=False
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('tools/v3/quick-athlete.blend'),compress=True)
