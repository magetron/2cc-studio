"""Run with Python 3.10+ to regenerate both standalone outputs."""
import json, base64, gzip, struct
from array import array
from itertools import accumulate
from pathlib import Path
from tempfile import NamedTemporaryFile
import geometry
import model
import styling
import bathroom
import pieces
import dining
import fittings
import storage
from catalogue import catalogue
from thumbnails import render, swatch

styling.dress_cabinets()

src = Path(__file__).resolve().parent
root = src.parent
def read(path):
    return (src/path).read_text(encoding='utf-8-sig')

def size_product(key,spec):
    # Fit the overall envelope to the published size, keeping floor contact and unit normals.
    parts=[part for (_,layer,_),part in geometry.meshes.items() if layer==key]
    axes=list(zip(*(p for pos,_,_ in parts for p in pos)))
    lo=list(map(min,axes));hi=list(map(max,axes))
    base=[(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2]
    scale=[spec[k]/(b-a) for k,a,b in zip('whd',lo,hi)]
    for pos,norm,_ in parts:
        pos[:]=[tuple((q-o)*s for q,o,s in zip(p,base,scale)) for p in pos]
        norm[:]=[geometry.unit(tuple(q/s for q,s in zip(n,scale))) for n in norm]

for key,spec in catalogue.items():
    size_product(key,spec)
    spec.update(x=0,z=0,thumb=render(key))

# Retain the original layouts as movable groups, each with its own pivot and blockers.
for key,options in model.choices.items():
    for i,label in enumerate(options['items']):
        layer=key+':'+str(i)
        points=[p for (_,category,_),(pos,_,_) in geometry.meshes.items() if category==layer for p in pos]
        xs,ys,zs=zip(*points)
        pivot=((min(xs)+max(xs))/2,(min(zs)+max(zs))/2)
        if key=='dine': pivot=(1.345,2.637) if i==0 else (1.45,2.26)
        if key=='studyChair':
            # The gas lift is the rotation axis, slightly ahead of the chair's bounding centre.
            centre=pivot
            pivot=(1.531,9.134-[.64+.327,.52+.407][i])
        if key=='work' and i<3: pivot=(1.514 if i==2 else 1.535,9.134-[.64,.52,.7][i]/2)
        catalogue[layer]=dict(name=label.split(' · ')[0],finish=options['title'],category='Original',
            x=round(pivot[0],4),z=round(pivot[1],4),w=round(max(xs)-min(xs),3),
            h=round(max(ys),3),d=round(max(zs)-min(zs),3),thumb=render(layer))
        if key=='studyChair':
            catalogue[layer]['centreOffset']=[round(a-b,5) for a,b in zip(centre,pivot)]
# Both exports start with exactly the same pieces, placements and finishes.
def placed(key, x=None, z=None, a=0, slot=None):
    spec=catalogue[key]
    return dict(key=key, x=spec['x'] if x is None else x, z=spec['z'] if z is None else z,
                a=a,slot=slot)

opening=[
    placed('rug:1',1.50,slot='rug'),placed('media:1',slot='media'),
    placed('bed:1',slot='bed'),placed('work:1',slot='work'),
    placed('stock:ash',1.80,2.14,slot='dine'),
    placed('stock:chair',.90,2.14,-90),placed('stock:chair',2.70,2.14,90),
    placed('stock:sage',1.41,3.405,slot='seat'),
    placed('stock:stockholm',1.43,4.64,slot='table'),placed('stock:tray',2.63,3.43),
    placed('bedside:0',slot='bedside'),placed('studyChair:1',slot='studyChair'),
    placed('studyRug:1',slot='studyRug')
]
bath_opening=dict(bathroom.listed)
for slot,items in bathroom.options.items():
    for spec in items:
        if spec['key']!='off':spec['thumb']=render(spec['layer'])
for slot in fittings.slots.values():
    for spec in slot['options']:
        if slot['finish']:
            colour=spec.get('colour') or '#'+geometry.materials[slot['finish']][0]
            spec['thumb']=swatch(colour,spec.get('kind',0))
        elif spec['key']!='off':
            spec['thumb']=render(spec['layer'],spec.get('turn',0))
raw = geometry.glb()
# The page carries the model in a compact form that gzip can shrink about fivefold.
# Positions sit on a 1/8192 m grid (0.12 mm) and normals on a 1/2048 grid. Each
# coordinate is stored as the difference from the previous vertex, each index as the
# difference from the previous index, and the int32 values are split into four byte
# planes. unpackScene in viewer.js reverses this.
POSITION_GRID,NORMAL_GRID=8192,2048
def view_kinds(doc):
    kinds={}
    for mesh in doc['meshes']:
        for p in mesh['primitives']:
            kinds[doc['accessors'][p['attributes']['POSITION']]['bufferView']]='position'
            kinds[doc['accessors'][p['attributes']['NORMAL']]['bufferView']]='normal'
            kinds[doc['accessors'][p['indices']]['bufferView']]='index'
    assert len(kinds)==len(doc['bufferViews'])
    return kinds
def pack_scene(raw):
    n=struct.unpack_from('<I',raw,12)[0]
    doc=json.loads(raw[20:20+n]);data=raw[28+n:]
    kinds=view_kinds(doc);values=array('i');end=0
    accessors={x['bufferView']:x for x in doc['accessors']}
    def deltas(seq):
        seq=list(seq);return [now-before for before,now in zip([0]+seq[:-1],seq)]
    for i,view in enumerate(doc['bufferViews']):
        assert view['byteOffset']==end and (kinds[i]=='index' or view['byteLength']%12==0)
        end=view['byteOffset']+view['byteLength']
        chunk=data[view['byteOffset']:end]
        if kinds[i]=='index':
            values.extend(deltas(array('I',chunk)))
            continue
        grid=POSITION_GRID if kinds[i]=='position' else NORMAL_GRID
        snapped=[round(x*grid) for x in array('f',chunk)]
        for c in range(3):values.extend(deltas(snapped[c::3]))
        # Bounds of the stored (snapped) values.
        accessor=accessors[i]
        accessor['min']=[min(snapped[c::3])/grid for c in range(3)]
        accessor['max']=[max(snapped[c::3])/grid for c in range(3)]
    assert end==len(data)==doc['buffers'][0]['byteLength']
    body=values.tobytes()
    meta=json.dumps(doc,separators=(',',':')).encode()
    packed=struct.pack('<I',len(meta))+meta+b''.join(body[k::4] for k in range(4))
    # Check the round trip against the original model.
    check=unpack_scene(packed)
    for i,view in enumerate(doc['bufferViews']):
        o,l=view['byteOffset'],view['byteLength']
        if kinds[i]=='index':
            assert check[o:o+l]==data[o:o+l]
        else:
            grid=POSITION_GRID if kinds[i]=='position' else NORMAL_GRID
            a,b=array('f',data[o:o+l]),array('f',check[o:o+l])
            assert max((abs(x-y) for x,y in zip(a,b)),default=0)<=.5/grid+1e-6
    return packed
def unpack_scene(packed):
    n=struct.unpack_from('<I',packed)[0]
    doc=json.loads(packed[4:4+n]);planes=packed[4+n:];count=len(planes)//4
    body=bytearray(len(planes))
    for k in range(4):body[k::4]=planes[k*count:(k+1)*count]
    values=array('i',bytes(body));out=bytearray(doc['buffers'][0]['byteLength'])
    kinds=view_kinds(doc);r=0
    for i,view in enumerate(doc['bufferViews']):
        o,l=view['byteOffset'],view['byteLength'];k=l//4
        if kinds[i]=='index':
            out[o:o+l]=array('I',accumulate(values[r:r+k])).tobytes()
        else:
            grid=POSITION_GRID if kinds[i]=='position' else NORMAL_GRID
            f=array('f',bytes(l))
            for c in range(3):
                f[c::3]=array('f',(v/grid for v in accumulate(values[r+c*k//3:r+(c+1)*k//3])))
            out[o:o+l]=f.tobytes()
        r+=k
    return bytes(out)
scripts = ('lang','planner','viewer','pathtrace','bathroom','rooms','storage','layouts','ideas','cabinets','studio')
html=read('viewer.html').replace('/*SHADERS*/',read('shaders.js')).replace('/*APP*/','\n'.join(read(name+'.js') for name in scripts))
html=html.replace('__BATH__',json.dumps(bathroom.options,separators=(',',':')))
html=html.replace('__BATHLISTED__',json.dumps(bathroom.listed,separators=(',',':')))
html=html.replace('__FIT__',json.dumps(fittings.slots,separators=(',',':')))
html=html.replace('__OPENING__',json.dumps(opening,separators=(',',':')))
html=html.replace('__SCENE__',base64.b64encode(gzip.compress(pack_scene(raw),9,mtime=0)).decode())
html=html.replace('__GARDEN__',base64.b64encode((src/'garden.jpg').read_bytes()).decode('ascii'))
html=html.replace('__SURFACES__',base64.b64encode((src/'surfaces.jpg').read_bytes()).decode('ascii'))
# Photo-scanned finishes from Poly Haven (CC0), reduced for the page.
scans={f.stem:base64.b64encode(f.read_bytes()).decode('ascii') for f in sorted((src/'textures').glob('*.jpg'))}
html=html.replace('__SCANS__',json.dumps(scans,separators=(',',':')))
# Light grids baked on a desktop by tools/bake-grid.js, for devices without the path
# tracer. Light values keep 7 of 10 mantissa bits (0.4%); visibility stays exact.
# Bytes go in two planes, low then high, which gzip packs better.
def pack_grid(path):
    if not path.exists():
        return b''
    data=path.read_bytes();n=struct.unpack_from('<I',data)[0]
    meta=json.loads(data[4:4+n]);body=bytearray(data[4+n:])
    cells=meta['n'][0]*meta['n'][1]*meta['n'][2];halves=memoryview(body).cast('H')
    assert len(halves)==cells*8+len(meta['setups'])*cells*13,'light grid size'
    for j in range(cells*8,len(halves)):
        x=halves[j];r=(x+4)&0xFFF8
        if (x&0x7C00)!=0x7C00 and (r&0x7C00)!=0x7C00:halves[j]=r
    head=json.dumps(meta,separators=(',',':')).encode();head+=b' '*(-len(head)%4)
    return struct.pack('<I',len(head))+head+bytes(body[0::2]+body[1::2])
grid=pack_grid(src/'lightgrid.bin')
html=html.replace('__GRID__',base64.b64encode(gzip.compress(grid,9,mtime=0)).decode() if grid else '')
html=html.replace('__OBJECTS__',json.dumps(geometry.obstacles,separators=(',',':')))
html=html.replace('__CATALOGUE__',json.dumps(catalogue,separators=(',',':')))
html=html.replace('__CHOICES__',json.dumps(model.choices,ensure_ascii=True))
html=html.replace('__OUTLINE__',json.dumps(model.OUTLINE))
# Bake the default layout into the standalone GLB, excluding the ceiling.
def export_opening():
    from math import cos, sin, radians
    out={}
    for key,values in geometry.meshes.items():
        name,layer,material=key
        if layer in ('ceiling','sills','overhead'):continue
        if layer.startswith('fit:'):
            _,slot,variant,*_=layer.split(':')
            if variant=='listed' and fittings.slots[slot]['cat']!='overhead':out[key]=values
            continue
        if layer.startswith('bath:'):
            _,slot,variant,*_=layer.split(':')
            if (slot=='shell' and variant not in ('base','light')) or bath_opening.get(slot)==variant:
                out[key]=values
            continue
        if ':' not in layer:
            out[key]=values
            continue
        for j,item in enumerate(opening):
            if item['key']!=layer.replace('dress:','stock:'):continue
            spec=catalogue[item['key']]
            c,s=cos(radians(item['a'])),sin(radians(item['a']))
            def spin(x,y,z):return (x*c-z*s,y,x*s+z*c)
            def point(x,y,z):
                u,v,w=spin(x-spec['x'],y,z-spec['z'])
                return (u+item['x'],v,w+item['z'])
            pos,norm,indices=values
            out[name+' '+str(j+1),layer,material]=([point(*p) for p in pos],[spin(*n) for n in norm],indices)
    geometry.meshes=out
    # As listed: sand tiles on every shower-room wall, chrome metalwork.
    for key,colour in [('Shower tile','d9cbb9'),('Limestone','d9cbb9'),('Bath metal','c5cbd1')]:
        geometry.materials[key]=(colour,18 if key=='Shower tile' else geometry.materials[key][1],*geometry.materials[key][2:])
    return geometry.glb()

standalone=export_opening()
# Write each output alongside its destination first. An open preview or cloud
# sync client must never see a truncated file during an in-place rebuild.
def publish(path,data):
    with NamedTemporaryFile(dir=path.parent,suffix='.tmp',delete=False) as f:
        temp=Path(f.name)
        f.write(data)
    try:
        temp.replace(path)
    finally:
        temp.unlink(missing_ok=True)

publish(root/'studio.glb',standalone)
publish(root/'index.html',html.encode('utf-8'))
# A small page that runs the 3D start-up steps one at a time, for phones that fail.
publish(root/'gl-check.html',read('gl-check.html').replace('/*SHADERS*/',read('shaders.js')).encode('utf-8'))
print('Plan area %.2f m2 | %d triangles | %d KB offline viewer' %
      (model.AREA,sum(len(v[2]) for v in geometry.meshes.values())//3,len(html)//1024))
