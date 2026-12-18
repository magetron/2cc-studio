"""Run with Python 3.10+ to regenerate both standalone outputs."""
import json, base64, gzip, struct, hashlib, re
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
from thumbnails import render as render_png, swatch

# Thumbnails go in data/thumbs as PNG files named by their content, so the page loads
# only those on screen. Small colour swatches stay in the page.
thumb_files={}
def render(*args):
    data=base64.b64decode(render_png(*args).split(',',1)[1])
    name=hashlib.sha1(data).hexdigest()[:12]+'.png'
    thumb_files[name]=data
    return 'data/thumbs/'+name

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
# The page loads the model in pieces: one file per layer (each catalogue piece, fitting
# and furniture option) and one for the fixed shell, so the first view downloads only
# what it shows. Positions sit on a 1/2048 m grid (0.5 mm). Normals are stored as two
# octahedral coordinates in steps of 1/2047 (under 0.1 degrees). Each value is stored
# as the difference from the previous one, and the int32 values are split into four
# byte planes, which gzip packs well. unpackModel in viewer.js reverses this.
POSITION_GRID,NORMAL_STEPS=2048,2047
def view_kinds(doc):
    kinds={}
    for mesh in doc['meshes']:
        for p in mesh['primitives']:
            kinds[doc['accessors'][p['attributes']['POSITION']]['bufferView']]='position'
            kinds[doc['accessors'][p['attributes']['NORMAL']]['bufferView']]='normal'
            kinds[doc['accessors'][p['indices']]['bufferView']]='index'
    assert len(kinds)==len(doc['bufferViews'])
    return kinds
def oct_encode(x,y,z):
    l=abs(x)+abs(y)+abs(z) or 1;x/=l;y/=l
    if z<0:x,y=(1-abs(y))*(1 if x>=0 else -1),(1-abs(x))*(1 if y>=0 else -1)
    return round(x*NORMAL_STEPS),round(y*NORMAL_STEPS)
def oct_decode(u,v):
    x,y=u/NORMAL_STEPS,v/NORMAL_STEPS;z=1-abs(x)-abs(y)
    if z<0:x,y=(1-abs(y))*(1 if x>=0 else -1),(1-abs(x))*(1 if y>=0 else -1)
    l=(x*x+y*y+z*z)**.5
    return x/l,y/l,z/l
def deltas(seq):
    out=[];before=0
    for now in seq:out.append(now-before);before=now
    return out
def model_file(layer):
    return 'shell' if ':' not in layer else re.sub(r'[^A-Za-z0-9-]','',layer.replace(':','-'))
def pack_models(raw):
    n=struct.unpack_from('<I',raw,12)[0]
    doc=json.loads(raw[20:20+n]);data=raw[28+n:]
    kinds=view_kinds(doc);groups={}
    for m in doc['meshes']:
        groups.setdefault(model_file(m['extras']['layer']),[]).append(m)
    layers={m['extras']['layer']:model_file(m['extras']['layer']) for m in doc['meshes']}
    for name in groups:
        assert name=='shell' or sum(f==name for f in layers.values())==1,name
    files={}
    for name,meshes in groups.items():
        sub={'meshes':[],'accessors':[],'bufferViews':[]};values=array('i');originals=[]
        def take(a):
            acc=dict(doc['accessors'][a]);view=doc['bufferViews'][acc['bufferView']]
            chunk=data[view['byteOffset']:view['byteOffset']+view['byteLength']]
            kind=kinds[acc['bufferView']]
            if kind=='index':
                values.extend(deltas(array('I',chunk)))
            elif kind=='position':
                snapped=[round(x*POSITION_GRID) for x in array('f',chunk)]
                for c in range(3):values.extend(deltas(snapped[c::3]))
                acc['min']=[min(snapped[c::3])/POSITION_GRID for c in range(3)]
                acc['max']=[max(snapped[c::3])/POSITION_GRID for c in range(3)]
            else:
                f=array('f',chunk);uv=[oct_encode(*f[j:j+3]) for j in range(0,len(f),3)]
                for c in range(2):values.extend(deltas([q[c] for q in uv]))
                acc.pop('min',None);acc.pop('max',None)
            originals.append((kind,chunk))
            sub['bufferViews'].append({'byteLength':view['byteLength'],'kind':kind[0]})
            acc['bufferView']=len(sub['bufferViews'])-1
            sub['accessors'].append(acc)
            return len(sub['accessors'])-1
        for m in meshes:
            sub['meshes'].append({**m,'primitives':[{**p,'attributes':{'POSITION':take(p['attributes']['POSITION']),
                'NORMAL':take(p['attributes']['NORMAL'])},'indices':take(p['indices'])} for p in m['primitives']]})
        meta=json.dumps(sub,separators=(',',':')).encode()
        body=values.tobytes()
        packed=struct.pack('<I',len(meta))+meta+b''.join(body[k::4] for k in range(4))
        # Check the round trip against the original model.
        for (kind,chunk),(kind2,out) in zip(originals,unpack_model(packed)):
            assert kind==kind2
            if kind=='index':
                assert out==chunk
            elif kind=='position':
                a,b=array('f',chunk),array('f',out)
                assert max((abs(x-y) for x,y in zip(a,b)),default=0)<=.5/POSITION_GRID+1e-6
            else:
                a,b=array('f',chunk),array('f',out)
                for j in range(0,len(a),3):
                    l=(a[j]*a[j]+a[j+1]*a[j+1]+a[j+2]*a[j+2])**.5
                    if l>.5:assert a[j]*b[j]+a[j+1]*b[j+1]+a[j+2]*b[j+2]>.99999*l,name
        files[name]=gzip.compress(packed,9,mtime=0)
    return {'asset':doc['asset'],'materials':doc['materials'],'layers':layers},files
def unpack_model(packed):
    """Decode one packed model file: (kind, bytes) for each buffer view, in order."""
    n=struct.unpack_from('<I',packed)[0]
    doc=json.loads(packed[4:4+n]);planes=packed[4+n:];count=len(planes)//4
    body=bytearray(len(planes))
    for k in range(4):body[k::4]=planes[k*count:(k+1)*count]
    values=array('i',bytes(body));r=0;out=[]
    for view in doc['bufferViews']:
        k=view['byteLength']//4
        if view['kind']=='i':
            out.append(('index',array('I',accumulate(values[r:r+k])).tobytes()));r+=k
        elif view['kind']=='p':
            f=array('f',bytes(view['byteLength']))
            for c in range(3):
                f[c::3]=array('f',(v/POSITION_GRID for v in accumulate(values[r+c*k//3:r+(c+1)*k//3])))
            out.append(('position',f.tobytes()));r+=k
        else:
            m=k//3;us=list(accumulate(values[r:r+m]));vs=list(accumulate(values[r+m:r+2*m]))
            out.append(('normal',array('f',[c for u,v in zip(us,vs) for c in oct_decode(u,v)]).tobytes()));r+=2*m
    assert r==len(values)
    return out
scripts = ('lang','planner','viewer','pathtrace','bathroom','rooms','storage','layouts','ideas','cabinets','studio')
html=read('viewer.html').replace('/*SHADERS*/',read('shaders.js')).replace('/*APP*/','\n'.join(read(name+'.js') for name in scripts))
html=html.replace('__BATH__',json.dumps(bathroom.options,separators=(',',':')))
html=html.replace('__BATHLISTED__',json.dumps(bathroom.listed,separators=(',',':')))
html=html.replace('__FIT__',json.dumps(fittings.slots,separators=(',',':')))
html=html.replace('__OPENING__',json.dumps(opening,separators=(',',':')))
# Data files, each a script that calls dataArrived, so the page also works opened from
# a folder. Phones get half-size images (tools/phone-textures.ps1): they draw them at
# half size anyway.
def b64(data):return base64.b64encode(data).decode('ascii')
def images(phone):
    def pick(name):
        small=src/'textures'/'phone'/Path(name).name
        return (small if phone and small.exists() else src/name).read_bytes()
    return {'garden':b64(pick('garden.jpg')),'surfaces':b64(pick('surfaces.jpg')),
            'scans':{f.stem:b64(pick('textures/'+f.name)) for f in sorted((src/'textures').glob('*.jpg'))}}
data_files={}
def data_file(name,payload):
    text=('dataArrived(%s,%s)\n'%(json.dumps(name),json.dumps(payload,separators=(',',':')))).encode('ascii')
    data_files[name]=text
    return [hashlib.sha1(text).hexdigest()[:10],len(text)]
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
DATA={'images':data_file('images',images(False)),'images-phone':data_file('images-phone',images(True))}
if grid:DATA['grid']=data_file('grid',b64(gzip.compress(grid,9,mtime=0)))
MODELS,model_files=pack_models(raw)
MODELS['files']={name:data_file('models/'+name,b64(packed)) for name,packed in model_files.items()}
html=html.replace('__OBJECTS__',json.dumps(geometry.obstacles,separators=(',',':')))
html=html.replace('__CATALOGUE__',json.dumps(catalogue,separators=(',',':')))
html=html.replace('__CHOICES__',json.dumps(model.choices,ensure_ascii=True))
html=html.replace('__DATA__',json.dumps(DATA,separators=(',',':')))
html=html.replace('__MODELS__',json.dumps(MODELS,separators=(',',':')))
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
# The data folder holds only what this build wrote: stale files go.
written={root/'data'/(name+'.js'):text for name,text in data_files.items()}
written.update({root/'data'/'thumbs'/name:png for name,png in thumb_files.items()})
for path,data in written.items():
    path.parent.mkdir(parents=True,exist_ok=True)
    if not path.exists() or path.read_bytes()!=data:publish(path,data)
for path in (root/'data').rglob('*'):
    if path.is_file() and path not in written:path.unlink()
# A small page that runs the 3D start-up steps one at a time, for phones that fail.
publish(root/'gl-check.html',read('gl-check.html').replace('/*SHADERS*/',read('shaders.js')).encode('utf-8'))
print('Plan area %.2f m2 | %d triangles | page %d KB | data %d KB in %d files, models %d KB' %
      (model.AREA,sum(len(v[2]) for v in geometry.meshes.values())//3,len(html)//1024,
       sum(map(len,written.values()))//1024,len(written),sum(v[1] for v in MODELS['files'].values())//1024))
