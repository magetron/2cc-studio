"""Run python tests/verify.py after src/build.py. Standard library only."""
from pathlib import Path
import base64
import gzip
import hashlib
import json
import re
import struct
from array import array
from itertools import accumulate
from collections import Counter

root = Path(__file__).resolve().parents[1]
html = (root / 'index.html').read_text(encoding='utf8')


def embedded(marker):
    return json.JSONDecoder().raw_decode(html.split(marker,1)[1])[0]


def parse(raw):
    magic, version, length, n, tag = struct.unpack_from('<4sIII4s',raw)
    assert (magic,version,length,tag)==(b'glTF',2,len(raw),b'JSON')
    doc = json.loads(raw[20:20+n])
    size = len(raw)-n-28
    assert struct.unpack_from('<I4s',raw,20+n)==(size,b'BIN\0')
    assert size==doc['buffers'][0]['byteLength']
    for view in doc['bufferViews']:
        assert 0<=view['byteOffset']<=size-view['byteLength']
    for mesh in doc['meshes']:
        for prim in mesh['primitives']:
            pos = doc['accessors'][prim['attributes']['POSITION']]
            normals = doc['accessors'][prim['attributes']['NORMAL']]
            idx = doc['accessors'][prim['indices']]
            assert pos['count']==normals['count'] and idx['count']%3==0
            offset = n+28+doc['bufferViews'][idx['bufferView']]['byteOffset']
            assert max(struct.unpack_from('<%dI'%idx['count'],raw,offset))<pos['count']
    return doc


def data_payload(name):
    """The payload of one data file: data/<name>.js calls dataArrived(name, payload)."""
    text = (root/'data'/(name+'.js')).read_text(encoding='ascii')
    head = 'dataArrived(%s,' % json.dumps(name)
    assert text.startswith(head) and text.endswith(')\n'), name
    return json.loads(text[len(head):-2])


def unpack_model(packed):
    """Decode one model file (see pack_models in src/build.py): its doc and view bytes."""
    n = struct.unpack_from('<I',packed)[0]
    doc = json.loads(packed[4:4+n]); planes = packed[4+n:]; count = len(planes)//4
    body = bytearray(len(planes))
    for k in range(4):
        body[k::4] = planes[k*count:(k+1)*count]
    values = array('i',bytes(body)); r = 0; out = []
    for view in doc['bufferViews']:
        k = view['byteLength']//4
        if view['kind']=='i':
            out.append(array('I',accumulate(values[r:r+k])).tobytes()); r += k
        elif view['kind']=='p':
            f = array('f',bytes(view['byteLength']))
            for c in range(3):
                f[c::3] = array('f',(v/2048 for v in accumulate(values[r+c*k//3:r+(c+1)*k//3])))
            out.append(f.tobytes()); r += k
        else:
            m = k//3; f = array('f')
            for u,v in zip(accumulate(values[r:r+m]),accumulate(values[r+m:r+2*m])):
                x,y = u/2047,v/2047; z = 1-abs(x)-abs(y)
                if z<0: x,y = (1-abs(y))*(1 if x>=0 else -1),(1-abs(x))*(1 if y>=0 else -1)
                l = (x*x+y*y+z*z)**.5; f.extend((x/l,y/l,z/l))
            out.append(f.tobytes()); r += 2*m
    assert r==len(values)
    return doc,out


def merged_scene():
    """Rebuild one GLB from every model file, as the page would hold it all."""
    doc = {'asset':MODELS['asset'],'materials':MODELS['materials'],'meshes':[],'accessors':[],'bufferViews':[]}
    out = bytearray()
    for name,(version,size) in MODELS['files'].items():
        text = (root/'data'/'models'/(name+'.js')).read_bytes()
        assert len(text)==size and hashlib.sha1(text).hexdigest()[:10]==version, name
        part,views = unpack_model(gzip.decompress(base64.b64decode(data_payload('models/'+name))))
        first_view,first_accessor = len(doc['bufferViews']),len(doc['accessors'])
        for view,data in zip(part['bufferViews'],views):
            assert len(data)==view['byteLength']
            doc['bufferViews'].append({'buffer':0,'byteOffset':len(out),'byteLength':len(data)}); out += data
        for a in part['accessors']:
            doc['accessors'].append({**a,'bufferView':a['bufferView']+first_view})
        for m in part['meshes']:
            assert MODELS['layers'][m['extras']['layer']]==name
            doc['meshes'].append({**m,'primitives':[{**p,'attributes':{k:v+first_accessor for k,v in p['attributes'].items()},
                'indices':p['indices']+first_accessor} for p in m['primitives']]})
    doc['buffers'] = [{'byteLength':len(out)}]
    meta = json.dumps(doc,separators=(',',':')).encode(); meta += b' '*(-len(meta)%4)
    return (struct.pack('<4sIII4s',b'glTF',2,28+len(meta)+len(out),len(meta),b'JSON')+meta+
            struct.pack('<I4s',len(out),b'BIN\0')+bytes(out))


def thumb_png(thumb):
    """Thumbnails are PNG files in data/thumbs; small swatches stay inline."""
    if thumb.startswith('data:image/png;base64,'):
        return base64.b64decode(thumb.split(',')[1])
    assert thumb.startswith('data/thumbs/'), thumb
    return (root/thumb).read_bytes()


DATA = embedded('const DATA=')
MODELS = embedded(',MODELS=')
for name,(version,size) in DATA.items():
    text = (root/'data'/(name+'.js')).read_bytes()
    assert len(text)==size and hashlib.sha1(text).hexdigest()[:10]==version, name
images,phone = data_payload('images'),data_payload('images-phone')
assert images.keys()==phone.keys() and images['scans'].keys()==phone['scans'].keys()
assert len(phone['garden'])<len(images['garden']) and len(phone['scans']['oak'])<len(images['scans']['oak'])
catalogue = embedded('const library=')
opening = embedded('function nordic(){return ')
scene = parse(merged_scene())
export = parse((root/'studio.glb').read_bytes())
layers = Counter(m['extras']['layer'] for m in scene['meshes'])
assert set(catalogue)<=set(layers)
def finishes(layer):
    return {scene['materials'][p['material']]['name'] for m in scene['meshes']
            if m['extras']['layer']==layer for p in m['primitives']}
assert 'Hakebo' in finishes('stock:ektorp') and 'Nordvalla' in finishes('stock:strandmon')
assert all('Woven mesh' in finishes('stock:'+k) for k in ('markus','flintan'))
assert layers['seat:6'] and finishes('seat:6') != finishes('seat:0')
assert not re.search(r'__[A-Z]+__',html)
assert not re.search(r'<(?:script|img)\s[^>]*src="https?:',html)
garden = images['garden']
assert base64.b64decode(garden,validate=True)==(root/'src/garden.jpg').read_bytes()
atlas = images['surfaces']
# The baked light grids: header, then visibility and four lighting setups as half floats.
grid = gzip.decompress(base64.b64decode(data_payload('grid')))
head = struct.unpack_from('<I',grid)[0]
grid_meta = json.loads(grid[4:4+head])
cells = grid_meta['n'][0]*grid_meta['n'][1]*grid_meta['n'][2]
assert grid_meta['n']==[41,12,46] and len(grid_meta['setups'])==4, grid_meta
assert len(grid)-4-head == 2*(cells*8+len(grid_meta['setups'])*cells*13), 'light grid size'
assert base64.b64decode(atlas,validate=True)==(root/'src/surfaces.jpg').read_bytes()
for model in (scene,export):
    pane = next(m for m in model['materials'] if m['name']=='Oven window')
    assert pane['alphaMode']=='BLEND' and pane['doubleSided']
    assert 0 < pane['pbrMetallicRoughness']['baseColorFactor'][3] < 1
assert (root/'src/shaders.js').read_text(encoding='utf-8-sig') in html
assert (root/'src/pathtrace.js').read_text(encoding='utf-8-sig') in html
for layer,material in [('seat:0','Sage slipcover'),('studyChair:0','Graphite upholstery'),
                       ('bed:0','Quilted ticking'),('rug:0','Antique rug'),('dine:0','Gilt steel')]:
    assert any(scene['materials'][p['material']]['name']==material for m in scene['meshes']
               if m['extras']['layer']==layer for p in m['primitives']), (layer,material)
exported = Counter(m['extras']['layer'] for m in export['meshes'])
expected = Counter(p['key'] for p in opening)
for key in catalogue:
    assert exported[key]==expected[key]*layers[key], key
assert 'ceiling' not in exported
for key,meta in catalogue.items():
    if not key.startswith('stock:'):
        continue
    assert meta['url'].startswith('https://www.ikea.com/gb/en/p/')
    assert thumb_png(meta['thumb']).startswith(b'\x89PNG')
    xyz = [scene['accessors'][p['attributes']['POSITION']] for m in scene['meshes']
           if m['extras']['layer']==key for p in m['primitives']]
    # The page stores positions on a 1/2048 m grid, so allow one grid step (0.5 mm).
    grid = 1/2048 + 1e-7
    for axis,field in enumerate('whd'):
        lo=min(a['min'][axis] for a in xyz)
        hi=max(a['max'][axis] for a in xyz)
        assert abs(hi-lo-meta[field])<=grid,(key,field)
        assert abs(lo if field=='h' else (hi+lo)/2)<=grid,(key,field)
    assert 'price' not in meta or meta['price'].startswith('£'), key
fit = embedded('const fitSlots=')
for key,slot in fit.items():
    options = [o['key'] for o in slot['options']]
    assert options[0]=='listed' and len(set(options))==len(options), key
    for o in slot['options']:
        if o['ikea']:
            assert o['url'].startswith('https://www.ikea.com/gb/en/p/') and o['price'].startswith('£'), o['key']
        if slot['finish']:
            assert o['thumb'].startswith('data:image/png;base64,'), o['key']
        elif o['key']=='off':
            assert not layers[o['layer']], o['layer']
        else:
            assert layers[o['layer']], o['layer']
            assert thumb_png(o['thumb']).startswith(b'\x89PNG'), o['key']
    if not slot['finish'] and slot['cat']!='overhead':
        assert exported['fit:%s:listed'%key], key
assert all(k.split(':')[2]=='listed' for k in exported if k.startswith('fit:'))
storage = json.loads((root/'research/ikea-storage.json').read_text(encoding='utf8'))
bath = embedded('const bathOptions=')
bath_default = embedded(',bathListed=')
for key,opts in bath.items():
    for option in opts:
        prefix = option['layer']
        meshes = [k for k in layers if k==prefix or k.startswith(prefix+':')]
        assert bool(meshes)==(option['key']!='off')
        for layer in meshes:
            assert exported[layer]==(layers[layer] if bath_default[key]==option['key'] else 0), layer
        if meshes:
            assert thumb_png(option['thumb']).startswith(b'\x89PNG')
assert len({row['url'] for row in storage})==len(storage)
for row in storage:
    if row['category']=='Bathroom':
        m=next(o for o in bath['unit'] if o['key']==row['id'])
    else:
        m=catalogue['stock:st-'+row['id']]
        assert m['storage'] and all(m[k]==row[k+'_cm']/100 for k in 'wdh')
    assert m['url']==row['url'] and m['price']==row['price']
assert any(m['name']=='Display glass' and m['alphaMode']=='BLEND' for m in scene['materials'])
print('GLB structure, placements, thumbnails, catalogue dimensions, storage and room fittings passed.')
