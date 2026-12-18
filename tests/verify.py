"""Run python tests/verify.py after src/build.py. Standard library only."""
from pathlib import Path
import base64
import gzip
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


def unpack(packed):
    """Rebuild a GLB from the packed model (see pack_scene in src/build.py)."""
    n = struct.unpack_from('<I',packed)[0]
    doc = json.loads(packed[4:4+n]); planes = packed[4+n:]; count = len(planes)//4
    body = bytearray(len(planes))
    for k in range(4):
        body[k::4] = planes[k*count:(k+1)*count]
    values = array('i',bytes(body)); out = bytearray(doc['buffers'][0]['byteLength'])
    grids = {}
    for mesh in doc['meshes']:
        for p in mesh['primitives']:
            grids[doc['accessors'][p['attributes']['POSITION']]['bufferView']] = 8192
            grids[doc['accessors'][p['attributes']['NORMAL']]['bufferView']] = 2048
            grids[doc['accessors'][p['indices']]['bufferView']] = 0
    r = 0
    for i,view in enumerate(doc['bufferViews']):
        o,l = view['byteOffset'],view['byteLength']; k = l//4
        if grids[i]:
            f = array('f',bytes(l))
            for c in range(3):
                f[c::3] = array('f',(v/grids[i] for v in accumulate(values[r+c*k//3:r+(c+1)*k//3])))
            out[o:o+l] = f.tobytes()
        else:
            out[o:o+l] = array('I',accumulate(values[r:r+k])).tobytes()
        r += k
    assert r == len(values)
    meta = json.dumps(doc,separators=(',',':')).encode(); meta += b' '*(-len(meta)%4)
    return (struct.pack('<4sIII4s',b'glTF',2,28+len(meta)+len(out),len(meta),b'JSON')+meta+
            struct.pack('<I4s',len(out),b'BIN\0')+bytes(out))


def data_field(name):
    return html.split("<script>sceneData({",1)[1].split(name+":'",1)[1].split("'",1)[0]


catalogue = embedded('const library=')
opening = embedded('function nordic(){return ')
scene = parse(unpack(gzip.decompress(base64.b64decode(data_field('scene')))))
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
garden = data_field('garden')
assert base64.b64decode(garden,validate=True)==(root/'src/garden.jpg').read_bytes()
atlas = data_field('surfaces')
# The baked light grids: header, then visibility and four lighting setups as half floats.
grid = gzip.decompress(base64.b64decode(data_field('grid')))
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
    assert base64.b64decode(meta['thumb'].split(',')[1]).startswith(b'\x89PNG')
    xyz = [scene['accessors'][p['attributes']['POSITION']] for m in scene['meshes']
           if m['extras']['layer']==key for p in m['primitives']]
    # The page stores positions on a 1/8192 m grid, so allow one grid step (0.12 mm).
    grid = 1/8192 + 1e-7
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
            assert base64.b64decode(o['thumb'].split(',')[1]).startswith(b'\x89PNG'), o['key']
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
            assert base64.b64decode(option['thumb'].split(',')[1]).startswith(b'\x89PNG')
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
