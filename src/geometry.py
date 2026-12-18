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

def sheet(m,grid,flip=False):
    """Share vertices within a smooth patch, including its curved edges."""
    pos,norm,ind=meshes[name,layer,m]
    start=len(pos)
    width=len(grid[0])
    for j,row in enumerate(grid):
        for i,((x,y,z),(u,v,w)) in enumerate(row):
            x,z=rot(x,z)
            u,w=rot(u,w)
            pos.append((x+origin[0],y,z+origin[1]))
            norm.append((u,v,w))
            if i and j:
                c=start+j*width+i
                a,b,d=c-width-1,c-width,c-1
                ind.extend((a,c,b,a,d,c) if flip else (a,b,c,a,c,d))

def box(m,x,y,z,w,h,d,r=0,tilt=0,padding=None):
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
                steps=5 if r>=.03 else 3 if r>=.013 else 1
                samples={s*(q-r+r*math.tan(j*pi/(4*steps))) for j in range(steps+1) for s in (-1,1)}
                if padding and sign==1 and axis==padding[0]:
                    count=max(20,math.ceil((q-r)*285))
                    samples.update((q-r)*(2*j/count-1) for j in range(1,count))
                return sorted(samples)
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
                if (padding and sign==1 and axis==padding[0]
                        and abs(a)<size[u]-r and abs(b)<size[v]-r):
                    height=padding[1]
                    p[axis]+=height(p[0],p[3-axis])
                f,g,j = spin(*p)
                return (x+f,y+g,z+j),spin(*n)
            grid = [[vertex(i,j) for i in us] for j in vs]
            if padding and sign==1 and axis==padding[0]:
                for j in range(1,len(vs)-1):
                    for i in range(1,len(us)-1):
                        if abs(us[i])<size[u]-r and abs(vs[j])<size[v]-r:
                            dx=diff(grid[j][i+1][0],grid[j][i-1][0])
                            dy=diff(grid[j+1][i][0],grid[j-1][i][0])
                            grid[j][i]=grid[j][i][0],unit(cross(dx,dy))
            sheet(m,grid,sign<0)

def upholstery(m,x,y,z,w,h,d,r,tilt=0,back=False,rows=(),columns=(-.17,0,.17)):
    """Crowned face with seams, cloth tension folds and recessed covered buttons."""
    axis=2 if back else 1
    u,v=w/2-r,(h if back else d)/2-r
    thickness=(d if back else h)/2
    buttons=[(a,b) for a in columns for b in rows]
    def height(a,b):
        edge=cos(a*pi/(2*u))*cos(b*pi/(2*v))
        rise=.022 if back else .016
        depression=0
        for cx,cy in buttons:
            i,j=a-cx,b-cy
            rr=i*i+j*j
            if rr<.018:
                # The tension peaks at each fabric-covered button. Fine, crooked
                # pulls along the warp and weft continue to the neighbouring tuft.
                warp=i+.0035*sin(57*j+cx*23)
                weft=j+.003*sin(50*i+cy*17)
                depression+=(.013*math.exp(-1150*rr)+.005*math.exp(-295*rr)
                    +.006*math.exp(-182*rr-7100*(abs(i)-abs(j))**2)
                    +.0038*math.exp(-82*rr)*(math.exp(-17000*warp**2)+math.exp(-16000*weft**2)))
        pleat=sin(64*a+9*sin(9*a)+16*b+x)*math.exp(-33*(v-abs(b)))
        pleat+=sin(59*b+14*a+x)*math.exp(-38*(u-abs(a)))
        return (rise*edge**1.16-depression*min(1,edge*4)
                +.0027*edge*sin(a*27+b*14+x)*cos(31*b+4*a)
                +.0038*pleat*min(1,edge*10))
    box(m,x,y,z,w,h,d,r,tilt,(axis,height))
    def point(a,b,q):
        if not back:b,q=q,b
        return x+a,y+b*cos(tilt)-q*sin(tilt),z+b*sin(tilt)+q*cos(tilt)
    for a,b in buttons:
        q=thickness+height(a,b)
        rod(m,point(a,b,q-.003),point(a,b,q+.006),.0115,.012,20)
        rod(m,point(a,b,q+.006),point(a,b,q+.0095),.012,.009,20)
    # A continuous welt following the quarter-round along the face.
    path=[]
    for j,(sx,sy) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
        for k in range(10):
            a=(j+k/9)*pi/2
            path.append(point(sx*u+.845*r*cos(a),sy*v+.845*r*sin(a),thickness-.444*r))
    for i,p in enumerate(path):
        rod(m,path[i-1],p,.0022,count=8)

def welt(m,path,radius=.00165,closed=True):
    """Continuous piping along a three-dimensional seam, no end caps between spans."""
    rings=[]
    for i,p in enumerate(path):
        before=path[i-1] if i or closed else p
        after=path[(i+1)%len(path)] if i+1<len(path) or closed else p
        t=unit(diff(after,before))
        # Parallel transport keeps adjacent rings aligned as the seam turns.
        ref=rings[-1][0][1] if rings else ((0,0,1) if abs(t[2])<.94 else (1,0,0))
        v=unit(cross(t,ref))
        u=cross(v,t)
        row=[]
        for j in range(9):
            a=j*pi/4
            n=tuple(cos(a)*b+sin(a)*c for b,c in zip(u,v))
            row.append((tuple(b+radius*c for b,c in zip(p,n)),n))
        rings.append(row)
    sheet(m,rings+[rings[0]] if closed else rings)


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
        if kind in (15,24):
            doc['materials'][-1].update(alphaMode='BLEND',doubleSided=True)
            doc['materials'][-1]['pbrMetallicRoughness']['baseColorFactor'][3]=.18 if kind==15 else .72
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

def pillow(m,x,y,z,w,h,d,tilt=-.28,twist=0):
    """Stuffed fabric between two sewn panels. Denser samples near the seam."""
    from math import exp
    def point(a,b,s):
        u,v=sin(a*pi/2),sin(b*pi/2)
        q=max(0,cos(a*pi/2)*cos(b*pi/2))**.65
        # Individual seam tension and a compressed lower edge.
        phase=x*21+z*16
        pinches=(sin(16*u+7*v+phase)+.44*sin(32*u-6*v))*exp(-10*(1-abs(v)))
        pinches+=(sin(18*v+9*u+phase)+.35*sin(37*v+8*u))*exp(-11*(1-abs(u)))
        l=u*w*.5*(.942+.054*v*v+.012*sin(6*v+phase))
        t=v*h*.5*(.94+.051*u*u+.01*sin(9*u+phase))-.025*h*exp(-27*(u+.15*sin(phase))**2)*(v+1)
        l,t=l*cos(twist)-t*sin(twist),l*sin(twist)+t*cos(twist)
        r=d*.5*q*s*(1+.215*pinches+.038*sin(9*u+v*3+phase))
        return x+l,y+t*cos(tilt)-r*sin(tilt),z+t*sin(tilt)+r*cos(tilt)
    n=32
    for s in (1,-1):
        grid=[]
        for j in range(n+1):
            row=[]
            for i in range(n+1):
                a,b=2*i/n-1,2*j/n-1
                u,v=.993*a,.993*b
                dx=diff(point(u+.002,v,s),point(u-.002,v,s))
                dy=diff(point(u,v+.002,s),point(u,v-.002,s))
                normal=unit(cross(dx,dy) if s>0 else cross(dy,dx))
                row.append((point(a,b,s),normal))
            grid.append(row)
        sheet(m,grid,s<0)
    edge=[-1+2*i/24 for i in range(24)]
    welt(m,[point(a,b,1) for a,b in ([(q,-1) for q in edge]+[(1,q) for q in edge]+
                                     [(-q,1) for q in edge]+[(-1,-q) for q in edge])])


def bedlinen(m,width,start,end,top,drop,r,throw=False,compact=False,centre=0):
    """Soft textile stretched over a mattress, with a rolled hem and hanging sides."""
    half=width/2
    flat=half-r
    arc=r*pi/2
    length=end-start
    # Sample more densely around both corners, keeping the centre relatively light.
    xs=[flat*j/24 for j in range(25)]
    xs.extend(flat+arc*j/7 for j in range(1,8))
    xs.extend(flat+arc+(drop-r)*j/9 for j in range(1,10))
    xs=[-s for s in reversed(xs[1:])]+xs
    steps=16 if compact or throw else 52
    trim=.014 if throw else .021 if compact else .049
    zs=[trim+(length-2*trim)*j/steps for j in range(steps+1)]
    if throw:
        for i in range(4):
            a=.038+i*.018
            zs=[t for t in zs if not a<=t<=a+.007]+[a,a+.007]
    zs=sorted(zs)
    # Quarter-circle in profile at the two folded ends.
    hem=[(trim*(1-cos(j*pi/10)),trim*(1-sin(j*pi/10))) for j in range(5)]
    profiles=hem+[(t,0) for t in zs]+[(length-t,h) for t,h in reversed(hem)]
    def cloth(s,t,h):
        side=1 if s>0 else -1
        excess=max(0,abs(s)-flat)
        a=min(pi/2,excess/r)
        hang=max(0,excess-arc)
        x=side*(min(flat,abs(s))+r*sin(a))
        y=top-r*(1-cos(a))-hang
        z=start+t
        # Close folds near the pillow end and ripples across the overhang.
        t0=sin(11*s+5*z+sin(9*z))
        wave=.006*sin(s*19+z*5+t0)+.005*sin(s*7-z*12)+.003*sin(s*38+z*11+t0)
        pinch=.020*math.exp(-10*abs(t-.14))*(sin(17*s+4*z+t0)**6-.35)
        ripple=(.007+hang*.025)*sin(24*z+side*1.8+hang*3)+.003*sin(z*53-5*hang)
        puff=(wave+pinch)*(1-.72*sin(a))+ripple*sin(a)-h
        if throw:puff+=.005*sin(26*t+3*s)+.004*sin(48*t+s)
        if compact:puff*=.69
        return (centre+x+side*puff*sin(a),y+puff*cos(a)+.013*hang*sin(16*z),
                z+.009*sin(9*s)+.006*sin(13*s+z*5)+.006*t0)
    pts=[[cloth(s,t,h) for s in xs] for t,h in profiles]
    grid=[]
    for j,row in enumerate(pts):
        out=[]
        for i,p in enumerate(row):
            dx=diff(row[min(len(row)-1,i+1)],row[max(0,i-1)])
            dz=diff(pts[min(len(pts)-1,j+1)][i],pts[max(0,j-1)][i])
            out.append((p,unit(cross(dz,dx))))
        grid.append(out)
    if throw:
        for j,((t,_),(b,_)) in enumerate(zip(profiles,profiles[1:])):
            stripe=any(abs(t-.038-i*.018)<.0001 for i in range(4))
            sheet('Linen' if stripe else m,grid[j:j+2],True)
    else:sheet(m,grid,True)
    # Turn under each hem to avoid a paper-thin edge when viewed from below.
    for row,flip in [(pts[0],False),(pts[-1],True)]:
        for i,p in enumerate(row[1:]):
            q=row[i]
            face(m,[q,p,(centre+(p[0]-centre)*.97,p[1]-.021,p[2]),(centre+(q[0]-centre)*.97,q[1]-.021,q[2])],flip=flip)
    for side in (0,-1):
        for row,nxt in zip(pts,pts[1:]):
            p,q=row[side],nxt[side]
            face(m,[p,q,(centre+(q[0]-centre)*.954,q[1]+.005,q[2]),(centre+(p[0]-centre)*.954,p[1]+.005,p[2])],flip=side==0)

    return pts

def leaf(m,x,y,z,a,length,width,rise,curl):
    """Two-sided curved leaf, folded along its central vein."""
    rows=[]
    for j in range(10):
        t=j/9
        radius=width*(.012+sin(t*pi)**.76)
        row=[]
        for v in (-1,-.24,0,.24,1):
            side=v*radius
            forward=length*t
            h=rise*t+curl*sin(t*pi)+radius*(abs(v)*.25+v*sin(a*4+t*3)*.48)
            row.append((x+forward*cos(a)-side*sin(a),y+h,z+forward*sin(a)+side*cos(a)))
        rows.append(row)
    grid=[]
    for j,row in enumerate(rows):
        out=[]
        for i,p in enumerate(row):
            u=diff(row[min(4,i+1)],row[max(0,i-1)])
            v=diff(rows[min(9,j+1)][i],rows[max(0,j-1)][i])
            out.append((p,unit(cross(u,v))))
        grid.append(out)
    sheet(m,grid)
    sheet(m,[[(p,tuple(-q for q in n)) for p,n in row] for row in grid],True)
