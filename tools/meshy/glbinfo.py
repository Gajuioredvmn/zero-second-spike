import sys,json,struct
for f in sys.argv[1:]:
    d=open(f,'rb').read()
    L=struct.unpack('<I',d[12:16])[0]; j=json.loads(d[20:20+L])
    print('==',f,len(d)//1024,'KB',{k:len(v) for k,v in j.items() if isinstance(v,list)})
    for m in j.get('meshes',[]):
        for p in m['primitives']:
            a=j['accessors']
            print('  mesh',m.get('name'),'tris',a[p['indices']]['count']//3 if 'indices' in p else None,'verts',a[p['attributes']['POSITION']]['count'],list(p['attributes']),a[p['attributes']['POSITION']].get('min'),a[p['attributes']['POSITION']].get('max'))
    for i in j.get('images',[]):
        bv=j['bufferViews'][i['bufferView']] if 'bufferView' in i else {}
        print('  image',i.get('mimeType'),i.get('name'),bv.get('byteLength'))
    for s in j.get('skins',[]):
        print('  joints',[j['nodes'][n].get('name') for n in s['joints']])
    for n in j.get('nodes',[]):
        if 'translation' in n or 'rotation' in n or 'scale' in n:
            print('   ',n.get('name'),[round(x,3) for x in n.get('translation',[])],[round(x,3) for x in n.get('rotation',[])],n.get('scale'))
    for an in j.get('animations',[]):
        print('  anim',an.get('name'),len(an['channels']))
