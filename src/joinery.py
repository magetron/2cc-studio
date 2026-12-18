"""Shared door profiles, desktop supports and cabinet hardware, in metres."""
from math import cos, pi
from geometry import face, box, cyl, rod, mat

mat('Recess','302b28')
mat('Nickel','a6a098',8,.7,.24)

def finger_pull(m,x,y,z,width,height,side=False):
    """Mill the notch through the top of a drawer or the side of a cupboard."""
    w,h=(height,width) if side else (width,height)
    span=min(w*.38,.078)
    def p(a,b,depth):
        return (x+b,y-a,z+depth) if side else (x+a,y+b,z+depth)
    stations=[(-w/2,h/2)]
    for i in range(33):
        u=i/16-1
        drop=.022*(.5+.5*cos(pi*max(0,(abs(u)-.38)/.62)))
        stations.append((span*u,h/2-drop))
    stations.append((w/2,h/2))
    for (a,b),(c,d) in zip(stations,stations[1:]):
        for q in (0,-.017):
            coords=[p(a,-h/2,q),p(c,-h/2,q),p(c,d,q),p(a,b,q)]
            face(m,coords if q==0 else coords[::-1])
        face(m,[p(a,b,0),p(c,d,0),p(c,d,-.017),p(a,b,-.017)])
    for a in (-w/2,w/2):
        coords=[p(a,-h/2,0),p(a,-h/2,-.017),p(a,h/2,-.017),p(a,h/2,0)]
        face(m,coords if a>0 else coords[::-1])
    face(m,[p(-w/2,-h/2,0),p(-w/2,-h/2,-.017),p(w/2,-h/2,-.017),p(w/2,-h/2,0)])
    box('Recess',x,y,z-.03,width,height,.006,.002)

def adils(x,z,h):
    cyl('Feet',x,z,0,.012,.018,.019,28)
    cyl('Enamel',x,z,.012,h-.008,.02,n=32)
    cyl('Nickel',x,z,h-.012,h-.003,.023,n=28)
    cyl('Enamel',x,z,h-.005,h,.043,n=36)

def knob(x,y,z,m='Graphite'):
    for a,b,r,s in [(0,.004,.012,.01),(.004,.014,.006,.006),(.014,.018,.007,.015),
                    (.018,.024,.015,.015),(.024,.028,.015,.011)]:
        rod(m,(x,y,z+a),(x,y,z+b),r,s,24)
