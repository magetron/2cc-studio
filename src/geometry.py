"""Small glTF 2.0 mesh writer. Right-handed coordinates in metres, +Y up."""
import json
import struct
import math
from collections import defaultdict
from math import sin, cos, pi, sqrt

meshes = defaultdict(lambda: [[], [], []])
materials = {}
obstacles = []
name, layer = 'Building', 'shell'
origin, angle = (0, 0), 0

def group(title, category='shell', at=(0, 0), turn=0):
    global name, layer, origin, angle
    name, layer, origin, angle = title, category, at, turn

def mat(key, colour, kind=0, metal=0, rough=.83):
    materials[key] = (colour, kind, metal, rough)

def rot(x,z):
    return cos(angle)*x - sin(angle)*z, sin(angle)*x + cos(angle)*z

def solid(x0,z0,x1,z1):
    # Footprints for walking. All colliders are axis-aligned in plan.
    pts = [rot(x,z) for x in (x0,x1) for z in (z0,z1)]
    xs, zs = zip(*pts)
    obstacles.append([round(v,4) for v in (min(xs)+origin[0],min(zs)+origin[1],
                                          max(xs)+origin[0],max(zs)+origin[1])] + [layer])

def unit(v):
    length = sqrt(sum(q*q for q in v))
    return tuple(q / length for q in v)

def cross(a,b):
    x,y,z = a
    i,j,k = b
    return (y*k-z*j,z*i-x*k,x*j-y*i)

def diff(a,b):
    return tuple(x-y for x,y in zip(a,b))

def face(m, pts, normals=None, flip=False):
    pos, norm, ind = meshes[name,layer,m]
    start = len(pos)
    if normals is None:
        n = unit(cross(diff(pts[1],pts[0]),diff(pts[2],pts[0])))
        normals = [n]*len(pts)
    for (x,y,z),(u,v,w) in zip(pts,normals):
        x,z = rot(x,z)
        u,w = rot(u,w)
        pos.append((x+origin[0],y,z+origin[1]))
        norm.append((u,v,w))
    for i in range(1,len(pts)-1):
        ind.extend((start,start+i+1,start+i) if flip else (start,start+i,start+i+1))

def box(m,x,y,z,w,h,d,r=0,tilt=0):
    """Centred cuboid with an optional rounded bevel and X rotation."""
    assert min(w,h,d)>0 and 2*r<=min(w,h,d)+1e-8, (name,m,w,h,d,r)
    size = (w*.5,h*.5,d*.5)
    def spin(a,b,c):
        return (a,b*cos(tilt)-c*sin(tilt),b*sin(tilt)+c*cos(tilt))
    for axis in range(3):
        u,v = (axis+1)%3,(axis+2)%3
        for sign in (-1,1):
            def spans(i):
                q = size[i]
                if not r: return [-q,q]
                if r>=.025:
                    return sorted({-q,-q+r*.53,-q+r,q-r,q-r*.53,q})
                return sorted({-q,-q+r,q-r,q})
            vs, us = spans(v), spans(u)
            def vertex(a,b):
                p = [0]*3
                p[axis],p[u],p[v] = sign*size[axis], a,b
                if r:
                    q = [max(-s+r,min(s-r,a)) for a,s in zip(p,size)]
                    n = unit(diff(p,q))
                    p = [a+r*b for a,b in zip(q,n)]
                else:
                    n = [0,0,0]
                    n[axis] = sign
                f,g,j = spin(*p)
                return (x+f,y+g,z+j),spin(*n)
            grid = [[vertex(i,j) for i in us] for j in vs]
            for j in range(len(vs)-1):
                for i in range(len(us)-1):
                    pts, ns = zip(grid[j][i],grid[j][i+1],grid[j+1][i+1],grid[j+1][i])
                    face(m,pts,ns,sign<0)

def block(m,x0,z0,x1,z1,y0,y1,r=0):
    box(m,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0,r)

def rod(m,a,b,r,s=None,count=16,aspect=1):
    """Capped truncated cone from a to b, optionally oval."""
    if s is None: s=r
    d = diff(b,a)
    k = unit(d)
    u = unit(cross(k,(0,0,1) if abs(k[2])<.8 else (1,0,0)))
    v = cross(k,u)
    ring = [tuple(cos(t)*p+sin(t)*q*aspect for p,q in zip(u,v))
            for t in (2*pi*i/count for i in range(count))]
    lo,hi = [[tuple(z+rad*h for z,h in zip(pt,row)) for row in ring]
             for pt,rad in ((a,r),(b,s))]
    face(m,lo[::-1],[tuple(-x for x in k)]*count)
    face(m,hi,[k]*count)
    ns = []
    for row in ring:
        tangent=cross(k,row)
        ns.append(unit(cross(tangent,tuple(e+(s-r)*f for e,f in zip(d,row)))))
    for i in range(count):
        face(m,[lo[i-1],lo[i],hi[i],hi[i-1]],[ns[i-1],ns[i],ns[i],ns[i-1]])

def cyl(m,x,z,y0,y1,r,s=None,n=28,aspect=1):
    rod(m,(x,y0,z),(x,y1,z),r,s,n,aspect)

def glb():
    data = bytearray()
    doc = dict(asset=dict(version='2.0',generator='2CC / geometry.py'),scene=0,
               scenes=[dict(nodes=[])],nodes=[],materials=[],meshes=[],bufferViews=[],accessors=[])
    for key,(hexcode,kind,metal,rough) in materials.items():
        rgb = [int(hexcode[i:i+2],16)/255 for i in (0,2,4)]
        doc['materials'].append(dict(name=key,extras=dict(surface=kind,srgb=rgb),
          pbrMetallicRoughness=dict(baseColorFactor=[((v+.055)/1.055)**2.4 for v in rgb]+[1],
                                    metallicFactor=metal,roughnessFactor=rough)))
        if kind==15:
            doc['materials'][-1].update(alphaMode='BLEND',doubleSided=True)
            doc['materials'][-1]['pbrMetallicRoughness']['baseColorFactor'][3]=.18
    def pack(rows,is_index=False):
        start = len(data)
        if is_index:
            data.extend(struct.pack('<%dI'%len(rows),*rows))
        else:
            f = struct.Struct('<3f')
            for row in rows: data.extend(f.pack(*row))
        access = dict(bufferView=len(doc['bufferViews']),componentType=5125 if is_index else 5126,
                      count=len(rows),type='SCALAR' if is_index else 'VEC3')
        doc['bufferViews'].append(dict(buffer=0,byteOffset=start,byteLength=len(data)-start,
                                       target=34963 if is_index else 34962))
        if not is_index:
            # Compute bounds on the actual binary32 values in the file.
            axes = list(zip(*struct.iter_unpack('<3f',data[start:])))
            access.update(min=list(map(min,axes)),max=list(map(max,axes)))
        doc['accessors'].append(access)
        return len(doc['accessors'])-1
    parents = {}
    objects = {}
    for (obj,layer,m),(pos,norm,ind) in meshes.items():
        if layer not in parents:
            parents[layer]=len(doc['nodes'])
            doc['scenes'][0]['nodes'].append(parents[layer])
            doc['nodes'].append(dict(name=layer.title(),children=[]))
        if (obj,layer) not in objects:
            objects[obj,layer]=len(doc['meshes'])
            doc['nodes'][parents[layer]]['children'].append(len(doc['nodes']))
            doc['nodes'].append(dict(name=obj,mesh=len(doc['meshes'])))
            doc['meshes'].append(dict(name=obj,extras=dict(layer=layer),primitives=[]))
        prim = dict(attributes=dict(POSITION=pack(pos),NORMAL=pack(norm)),indices=pack(ind,True),
                    material=list(materials).index(m))
        doc['meshes'][objects[obj,layer]]['primitives'].append(prim)
    doc['buffers']=[dict(byteLength=len(data))]
    meta=json.dumps(doc,separators=(',',':')).encode()
    meta+=b' '*(-len(meta)%4)
    return (struct.pack('<4sIII4s',b'glTF',2,28+len(meta)+len(data),len(meta),b'JSON')
            +meta+struct.pack('<I4s',len(data),b'BIN\0')+data)
