"""Editable, independent Blender meshes. Run from the repository root:
node dev/roster.mjs > /tmp/roster.json
blender -b -t 2 -P dev/league.py -- /tmp/roster.json /tmp/League.blend
To rebuild after editing any mesh, open the saved file with -b and add
-- /tmp/roster.json /tmp/League.blend bake. Keep vertex order intact.
"""
import bpy, sys, json, base64
import numpy as np
from pathlib import Path

# Artist controls in millimetres. From left: deltoid flare, upper arm radius,
# lateral rib, waist, hip, thigh, calf, front ease, hem drop, V drop, rise.
CUT = {
 'quick':    ( 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0),
 'ace':      (11, 6, 7, 2, 7, 8, 4, 7,-5, 3, 1),
 'setter':   (-3,-2,-2, 1, 3, 1, 0, 2, 9,-3, 4),
 'lefty':    ( 6, 2, 2,-3, 4, 3, 4, 5, 5, 6,-3),
 'elegant':  (-1,-2, 1,-5, 6, 2,-2, 7, 7, 8, 7),
 'tower':    (10, 4, 6, 6, 5, 4, 1, 3,10,-5,-4),
 'libero':   (-5,-1,-6,-1, 1, 5, 4, 2,-6,-4, 2),
 'xia':      ( 3, 1,-1, 1, 2, 3, 3, 4, 7, 1, 0),
 'han':      (13, 5, 9, 6, 8, 7, 5, 5, 2,-6,-4),
 'tang':     (-3,-1, 0,-3, 3, 3, 2, 3,-6, 6, 5),
 'i_goggle': ( 2, 1, 1, 2, 3, 2, 3, 3,12,-5, 3),
 'i_cannon': (14, 8,11, 5,11,10, 6, 9,-2, 5,-4),
 'i_wall':   (16, 7,10, 9, 8, 8, 6, 7, 6,-6,-5),
 'i_violet': ( 6, 3, 5, 1, 7, 5, 3, 5,11, 4, 3),
 'i_wave':   ( 3, 1, 2,-2, 5, 3, 1, 5, 3, 7, 5),
 'i_giant':  (11, 5, 8, 7, 5, 4, 2, 4,14,-4,-6),
 'i_libero': ( 1, 2,-2, 4, 5, 6, 4, 3, 0, 2, 0),
 'b_shadow': (-4,-2,-3,-3, 0, 0, 1, 1,-3,-2, 4),
 'b_wave':   ( 2, 1, 2,-4, 6, 2, 0, 6, 5, 6, 2),
 'b_spark':  ( 1, 0,-4,-5,-1, 4, 5, 2,-9,-5, 6),
 'b_violet': ( 5, 2, 1,-2, 3, 4, 1, 3,-4, 5, 3),
 'b_cannon': ( 8, 4, 3, 1, 5, 7, 4, 4, 1, 2, 0),
 'b_wall':   ( 7, 3, 5, 4, 3, 3, 3, 3, 4,-4,-1),
 'b_libero': (-6,-2,-5,-3, 0, 3, 4, 1,-8, 2, 5),
 'c_shadow': ( 1,-1,-1,-4, 2, 0,-1, 2, 8,-5, 7),
 'c_queen':  (12, 5, 7,-2, 8, 7, 3, 8, 4, 8, 3),
 'c_giant':  (10, 3, 7, 4, 6, 2, 0, 5,12,-2,-6),
 'c_goggle': ( 6, 3, 3, 2, 3, 4, 2, 6, 3, 1, 1),
 'c_violet': ( 8, 4, 4,-1, 6, 5, 2, 6,-3, 3, 4),
 'c_spark':  ( 6, 2, 1, 0, 2, 2, 5, 2,-6,-3, 2),
 'c_libero': (-1, 0,-2, 2, 4, 5, 4, 4, 6,-4, 0),
 't_chart':  ( 0,-1,-1, 2, 1, 2, 2, 3, 6,-2, 2),
 't_wake':   ( 9, 4, 6, 1, 7, 7, 5, 6,-3, 4, 1),
 't_reef':   ( 8, 4, 4, 6, 6, 4, 2, 5, 9,-3,-3),
 't_sail':   ( 5, 2, 3,-2, 6, 4, 5, 4, 1, 6, 0),
 't_rill':   ( 2, 1, 2,-1, 3, 5, 4, 3, 6, 3, 4),
 't_bank':   ( 5, 1, 2, 0, 4, 4, 3, 3,-4,-4, 2),
 't_pearl':  (-4, 0,-4, 1, 2, 6, 5, 2,-8, 0, 4),
 'r_tempo':  (-1,-1,-3,-1, 1, 2, 2, 3, 7,-5, 3),
 'r_brass':  ( 8, 4, 6, 2, 7, 6, 3, 6, 2, 5,-3),
 'r_sync':   ( 1, 0,-2,-3, 3, 4, 5, 3,-6, 2, 4),
 'r_echo':   ( 6, 3, 3, 2, 5, 5, 4, 5, 8, 0,-2),
 'r_swing':  ( 0, 1,-1,-2, 4, 3, 3, 3,-7, 4, 6),
 'r_bass':   (12, 5, 7, 4, 8, 6, 4, 5, 9,-6,-4),
 'r_click':  (-5,-1,-5, 1, 2, 4, 5, 2,-3,-2, 4),
 'p_stem':   ( 4, 1, 3, 0, 6, 2, 2, 5,12,-4, 3),
 'p_ridge':  (11, 6, 8, 3, 9, 8, 5, 8,-4, 6,-2),
 'p_ash':    (12, 5, 8, 5, 4, 4, 2, 4,11,-4,-6),
 'p_peak':   (14, 7, 9, 4, 9, 9, 6, 7, 4, 3,-3),
 'p_leaf':   ( 4, 2, 2,-1, 6, 6, 3, 4,-2, 4, 3),
 'p_grove':  (10, 4, 5, 2, 6, 5, 4, 5, 7,-2,-2),
 'p_moss':   (-1, 1,-2, 3, 5, 6, 3, 3, 2,-1, 0),
 'f_lens':   (-1, 0, 1,-3, 2, 1, 2, 3, 8, 2, 5),
 'f_dawn':   ( 8, 3, 4,-1, 6, 6, 4, 6, 3, 5, 4),
 'f_arc':    ( 4, 2, 2, 0, 3, 4, 5, 2,-5,-3, 1),
 'f_glint':  (10, 5, 6, 1, 8, 7, 5, 7, 7, 2,-3),
 'f_prism':  ( 2, 1, 0,-3, 5, 4, 2, 5,-3, 6, 4),
 'f_halo':   ( 9, 4, 6, 4, 7, 4, 2, 3,13,-5,-4),
 'f_lux':    (-5, 0,-4,-2, 1, 4, 5, 1,-5,-2, 3),
}

def smooth(x,a,b):
    t=np.clip((x-a)/(b-a),0,1)
    return t*t*(3-2*t)

def sculpt(points,part,controls):
    sh,arm,rib,waist,hip,quad,calf,ease,hem,neck,rise=np.array(controls)/1000.
    x,y,z=points.T
    ax=np.abs(x)
    side=np.sign(x)
    # Move the deltoid cap and armhole as one. Keep hands, neck ring,
    # both knee centres and ankle cuffs fixed in the common bind pose.
    dy=y-1.382
    reach=smooth(ax,.14,.235)*smooth(y,1.12,1.31)
    cap=np.exp(-((ax-.171)/.060)**2-(dy/.095)**2)
    width=sh*cap + (1-reach)*smooth(y,.68,.815)*smooth(y,1.43,1.30)*(
        hip*np.exp(-((y-.88)/.108)**2)+waist*np.exp(-((y-1.054)/.092)**2)+rib*np.exp(-((y-1.244)/.126)**2))
    muscle=arm*reach*(np.exp(-((ax-.27)/.084)**2)+.62*np.exp(-((ax-.414)/.052)**2))
    xx=x+width*np.clip(x/.143,-1.,1.)
    yy=y+muscle*np.clip(dy/.038,-1.,1.)+.36*sh*cap
    zz=z+width*.43*np.clip(z/.105,-1.,1.)+muscle*np.clip(z/.037,-1.,1.)
    leg=quad*np.exp(-((y-.695)/.129)**2)+calf*np.exp(-((y-.321)/.099)**2)
    xx+=leg*np.clip((x-.099*side)/.062,-1.,1.)
    zz+=leg*np.clip(z/.058,-1.,1.)*(1-.2*np.sign(z))
    # Separate pattern pieces. The side seam hikes at the hip, and the
    # shirt pulls obliquely between the high shoulder and the tucked side.
    shirt=(part>=28)&(part<=30)
    edge=shirt*smooth(y,1.13,.90)
    yy+=rise*smooth(y,.58,.84)*smooth(y,1.17,.92)*(1-reach)
    yy-=hem*edge*(1-.45*smooth(ax,.068,.16))
    yy-=neck*shirt*smooth(y,1.27,1.366)*smooth(z,.024,.078)*smooth(ax,.105,0.)
    zz+=ease*shirt*smooth(z,.025,.090)*np.exp(-((y-1.22)/.158)**2)
    zz+=edge*.24*hem*np.sin(x*33+68*y)*np.sign(z)
    return np.column_stack([xx,-zz,yy])

args=sys.argv[sys.argv.index('--')+1:]
roster=json.load(open(args[0]))
assert set(CUT)==set(roster)
path=Path('assets/court-kit.json')
data=json.load(open(path))
h=data['h']
nv=h['nv']
buf=base64.b64decode(data['d'])
v=np.frombuffer(buf,'<u2',nv*4).reshape(nv,4)[:,:3]*h['s']+h['lo']
part=np.frombuffer(buf,'u1',nv*4,24*nv).reshape(nv,4)[:,0]
tri=np.frombuffer(buf,'<u2',h['nt']*3,28*nv).reshape(-1,3)
indices=np.where(part==20,0,np.where(np.isin(part,[21,28,29,30]),1,2))
groups=['Body','Uniform','Equipment']
create='bake' not in args
if create:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    colors={}
    for row,id in enumerate(dict.fromkeys(r['team'] for r in roster.values())):
        club=bpy.data.collections.new(id)
        bpy.context.scene.collection.children.link(club)
        for column,(key,r) in enumerate((k,a) for k,a in roster.items() if a['team']==id):
            C=bpy.data.collections.new(f"{r['no']:02} {r['name']} · {key}")
            club.children.link(C)
            pose=sculpt(v,part,CUT[key])
            for j,name in enumerate(groups):
                use=indices==j
                f=tri[use[tri[:,0]]]
                assert np.all(use[f])
                mesh=bpy.data.meshes.new(key+' '+name)
                mesh.from_pydata(pose[use].tolist(),[],(np.cumsum(use)[f]-1).tolist())
                mesh.update()
                obj=bpy.data.objects.new(key+' '+name,mesh)
                obj.location=(column*1.61,row*1.55,0)
                obj.scale=(r['h']/1.76,)*3
                C.objects.link(obj)
                for color in [r['skin'],r['main'],r['trim'],r['dark'],'#f7f9ff']:
                    if color not in colors:
                        m=bpy.data.materials.new(color)
                        m.diffuse_color=[(int(color[t:t+2],16)/255)**2.2 for t in [1,3,5]]+[1.]
                        colors[color]=m
                    mesh.materials.append(colors[color])
                mat=np.array([0,3,3,2,4,3,4,4,1,2,3,3,4,2],np.int32)
                mesh.polygons.foreach_set('material_index',mat[part[f[:,0]]-20])
                mesh.polygons.foreach_set('use_smooth',np.ones(len(f),bool))
                obj['role']=name
                obj['player']=key
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                a=area.spaces.active
                a.shading.color_type='MATERIAL'
                a.region_3d.view_distance=15
                a.region_3d.view_location=(6.5,5.4,1)
    bpy.ops.wm.save_as_mainfile(filepath=args[1],compress=True)
# Bake from Blender's actual vertices, including any edits made in sculpt mode.
shapes={}
for key,r in roster.items():
    co=np.empty_like(v)
    for j,name in enumerate(groups):
        obj=bpy.data.objects[key+' '+name]
        arr=np.empty((sum(indices==j),3),dtype='f')
        obj.data.vertices.foreach_get('co',arr.ravel())
        co[indices==j]=arr[:,[0,2,1]]*[1,1,-1]
    delta=np.rint((co-v)*4000)
    assert np.abs(delta).max()<128
    shapes[r['style']]=base64.b64encode(delta.astype('i1').tobytes()).decode() if delta.any() else ''
assert len(set(shapes.values()))==len(roster)
h['shapes']=shapes
path.write_text(json.dumps(data,separators=(',',':')))
print('Baked',len(shapes),'independent sets of meshes')
