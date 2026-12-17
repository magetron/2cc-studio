"""Small orthographic product renders. No browser, external assets or extra packages required."""
from base64 import b64encode
from math import cos, sin, sqrt, exp
from struct import pack
from zlib import crc32, compress
from geometry import meshes, materials

def chunk(tag, data):
    return pack('>I',len(data))+tag+data+pack('>I',crc32(tag+data))

def render(layer, turn=None):
    w,h=320,192
    c,s=cos(.57),sin(.57)
    if layer.startswith('bath:'):
        # The cabinet fronts point east, the cistern and shower point north.
        angle=-1.92 if layer.split(':')[1] in ('basin','mirror') else -2.69
        if ':screen:' in layer:angle=-2.37
        c,s=cos(angle),sin(angle)
    u,v=cos(.36),sin(.36)
    def project(x,y,z):
        return x*c+z*s, (z*c-x*s)*v-y*u, (z*c-x*s)*u+y*v
    if turn is not None:
        # Fittings are drawn in their slot's frame, front towards the viewer.
        q,r=cos(turn),sin(turn)
        local=lambda x,y,z:(q*x+r*z,y,-r*x+q*z)
    else:
        local=lambda x,y,z:(x,y,z)
    parts=[(key[-1],[project(*local(*p)) for p in xyz],[local(*n) for n in ns],idx)
           for key,(xyz,ns,idx) in meshes.items() if (key[1]==layer or key[1].startswith(layer+":"))
           and key[2] not in ("Mist","Display glass") and not key[1].endswith(':twin')]
    xs,ys,_=zip(*(p for _,points,_,_ in parts for p in points))
    scale=min((w-44)/(max(xs)-min(xs)),(h-32)/(max(ys)-min(ys)))
    dx=w/2-scale*(max(xs)+min(xs))/2
    dy=h/2-scale*(max(ys)+min(ys))/2-2
    pixels=bytearray(w*h*4)
    depth=[-999.]*(w*h)
    span=scale*(max(xs)-min(xs))
    for y in range(h):
        yy=((y-(dy+scale*max(ys)-.069*span))/max(7,.095*span))**2
        for x in range(w):
            alpha=int(60*exp(-yy-((x-w*.51)/(.38*span))**2))
            if alpha:
                i=(y*w+x)*4
                pixels[i:i+4]=bytes([64,46,31,alpha])
    for m,pts,normals,indices in parts:
        colour,kind,_,_=materials[m]
        rgb=bytes.fromhex(colour)
        def light(n):
            x,y,z=n
            return .74+.14*y+.255*max(0.,.51*x+.81*y+(-.38 if layer.startswith("bath:") else .30)*z)+.09*max(0.,-x)
        vertices=[(dx+x*scale,dy+y*scale,z,light(n)) for (x,y,z),n in zip(pts,normals)]
        for j in range(0,len(indices),3):
            (a,b,p,f),(x1,y1,q,g),(x2,y2,r,k)=(vertices[n] for n in indices[j:j+3])
            det=(x1-a)*(y2-b)-(x2-a)*(y1-b)
            if det>=-.00001:continue
            for y in range(int(min(b,y1,y2)),int(max(b,y1,y2))+1):
                for x in range(int(min(a,x1,x2)),int(max(a,x1,x2))+1):
                    s1=((x+.5-a)*(y2-b)-(y+.5-b)*(x2-a))/det
                    s2=((y+.5-b)*(x1-a)-(x+.5-a)*(y1-b))/det
                    if s1<0 or s2<0 or s1+s2>1:continue
                    z=p+s1*(q-p)+s2*(r-p)
                    i=y*w+x
                    if z<depth[i]:continue
                    depth[i]=z
                    shade=f+s1*(g-f)+s2*(k-f)
                    if kind==21:shade+=.09*sin((x+y*.66)*.061)
                    if kind==10:shade+=.019*sin(y*2.4-x*.67+sin(.08*x)+sin(.04*y))
                    pixels[4*i:4*i+4]=bytes([min(255,round(c*shade)) for c in rgb]+[255])
    # Two samples in each direction keep the edges crisp on small cards.
    scan=bytearray()
    for y in range(0,h,2):
        scan.append(0)
        for x in range(0,w,2):
            i=4*(y*w+x)
            ids=(i,i+4,i+w*4,i+w*4+4)
            alpha=sum(pixels[j+3] for j in ids)
            if not alpha:scan.extend(bytes(4));continue
            for k in range(3):
                scan.append(sum(pixels[j+k]*pixels[j+3] for j in ids)//alpha)
            scan.append(alpha//4)
    data=(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',pack('>IIBBBBB',w//2,h//2,8,6,0,0,0))+
          chunk(b'IDAT',compress(scan,9))+chunk(b'IEND',b''))
    return 'data:image/png;base64,'+b64encode(data).decode()

def swatch(colour, kind=0):
    """A flat sample card for finishes such as kitchen fronts and worktops."""
    w,h=160,96
    rgb=bytes.fromhex(colour.lstrip('#'))
    scan=bytearray()
    for y in range(h):
        scan.append(0)
        for x in range(w):
            inside=14<=x<w-14 and 8<=y<h-8
            if not inside:
                scan.extend(bytes(4));continue
            shade=1.04-.12*(y-8)/(h-16)+.02*(x-14)/(w-28)
            if kind==10:shade+=.035*sin(y*.9+2*sin(x*.05))+.02*sin(x*.31)
            if x in (14,w-15) or y in (8,h-9):shade-=.12
            scan.extend(bytes([max(0,min(255,round(c*shade))) for c in rgb]+[255]))
    data=(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',pack('>IIBBBBB',w,h,8,6,0,0,0))+
          chunk(b'IDAT',compress(scan,9))+chunk(b'IEND',b''))
    return 'data:image/png;base64,'+b64encode(data).decode()
