"""Sewn seat and back cushions and shaped side panels for the IKEA studies."""
from math import pi, cos, sin, exp
from geometry import diff, unit, cross, sheet, welt, box, rod, cyl, upholstery, face

def loft(m,rows,flip=False):
    """Join closed contours, sharing smooth normals across the wrap seam."""
    grid=[]
    for j,row in enumerate(rows):
        ring=[]
        for i,p in enumerate(row):
            tangent=diff(row[(i+1)%len(row)],row[i-1])
            span=diff(rows[min(j+1,len(rows)-1)][i],rows[max(0,j-1)][i])
            n=unit(cross(span,tangent) if flip else cross(tangent,span))
            ring.append((p,n))
        grid.append(ring+[ring[0]])
    sheet(m,grid,flip)
    for end in (0,-1):
        # Cap the tiny last rings without running normals through a singular pole.
        outline=rows[end]
        centre=tuple(sum(axis)/len(outline) for axis in zip(*outline))
        for i,p in enumerate(outline):
            tri=[centre,outline[i-1],p]
            face(m,tri if (end==-1)!=flip else tri[::-1])

def pad(m,x,y,z,w,h,d,tilt=0,back=False,piped=True):
    """Crowned cushion with two bound edges and wrinkles gathering at the seams."""
    a,b,c=w/2,(h if back else d)/2,(d if back else h)/2
    rr=min(.078,.34*a,.36*b)
    contour=[]
    for i,(sx,sy) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]):
        u,v=sx*(a-rr),sy*(b-rr)
        for j in range(6):
            t=(i+j/6)*pi/2
            contour.append((u+rr*cos(t),v+rr*sin(t)))
        for j in range(16):
            t=1-j/8
            contour.append((u*t,sy*b) if i%2==0 else (sx*a,v*t))
    rows=[]
    # Thickness through a tailored edge, then over a gently bulging face.
    profile=[(.012,.91),(.28,.92),(.54,.91),(.79,.89),(.91,.84),(.966,.79),(.988,.70),(.995,.51)]
    for scale,lift in [(r,-q) for r,q in profile]+[(1,0)]+list(reversed(profile)):
        ring=[]
        for u,v in contour:
            U,V=u/a,v/b
            phase=31*u+39*v+57*x+12*z
            ruffle=sin(phase+2*lift)+.42*sin(phase*2.32-lift)
            wobble=.0028*sin(11*u+5*v+x*13)+.002*sin(19*v+u*8-z)
            pull=.0020*ruffle*exp(-14*(1-scale))
            X=scale*(u+U*(wobble+pull))
            Y=scale*(v+V*(wobble+pull))
            Z=lift*(c+.009*(1-scale*scale)+pull+.003*sin(X*18+Y*9+z))
            if not back:Y,Z=Z,-Y
            ring.append((x+X,y+Y*cos(tilt)-Z*sin(tilt),z+Z*cos(tilt)+Y*sin(tilt)))
        rows.append(ring)
    loft(m,rows)
    if piped:
        for j in (6,-7):welt(m,rows[j],.0031)

def rolled_side(m,x,front,rear,low,high,width,flare=0):
    """Scroll arm, sweeping from the upholstered face back to the spine."""
    rows=[]
    half=width/2
    for j in range(23):
        v=j/22
        t=(1-cos(pi*v))/2
        z=rear+(front-rear)*t
        inset=.017*exp(-110*t)+.023*exp(-120*(1-t))
        mid=high+.026*t**3-half*.88
        ring=[]
        # Go clockwise around the upper roll then follow the vertical panels.
        outline=[(half*sin(i*pi/26),mid+half*.88*cos(i*pi/26)) for i in range(19)]
        outline.extend([(.71*half,mid-.57*half),(.69*half,low+.06),(.64*half,low+.014),
                        (.48*half,low+.003),(0.,low)])
        outline+= [(-a,b) for a,b in reversed(outline[1:-1])]
        for X,Y in outline:
            f=(Y-low)/(high-low)
            X+=flare*f**3+.002*sin(23*z+31*Y+13*x)
            ring.append((x+X*(1-inset/half),Y-inset*(2*f-1),z))
        rows.append(ring)
    loft(m,rows,True)
    welt(m,rows[-2],.0033)
    welt(m,[row[0] for row in rows],.002,False)

def ektorp(m):
    # A falling skirt with inset corner pleats hides the feet.
    for s in (-1,1):
        rolled_side(m,s*.772,.416,-.421,.187,.632,.239)
        for t in (-1,1):cyl('Feet',s*.786,t*.358,0,.115,.028)
        pad(m,s*.349,.382,.118,.702,.172,.659)
        pad(m,s*.335,.646,-.241,.679,.49,.225,-.205,True)
    box(m,0,.209,0,1.727,.206,.852,.043)
    box(m,0,.49,-.36,1.61,.562,.153,.068)
    for sign in (-1,1):
        for side in (False,True):
            rows=[]
            for j in range(10):
                t=j/9
                row=[]
                for k in range(73):
                    q=k/36-1
                    gather=.021*exp(-((abs(q)-.889)*51)**2)
                    wave=.007*sin(23*q+2*t)+.004*sin(44*q-3*t)+.003*sin(57*q+t)
                    u=q*(.434 if side else .879)
                    v=sign*((.879 if side else .431)+.016*t*t+wave*(.25+.75*t)-gather)
                    row.append((v if side else u,.287-.26*t+.006*t*sin(q*16)+.003*sin(q*9),u if side else v))
                rows.append(row)
            grid=[]
            for j,row in enumerate(rows):
                line=[]
                for i,p in enumerate(row):
                    a=diff(row[min(72,i+1)],row[max(0,i-1)])
                    b=diff(rows[min(9,j+1)][i],rows[max(0,j-1)][i])
                    flip=(sign>0)!=side
                    line.append((p,unit(cross(b,a) if flip else cross(a,b))))
                grid.append(line)
            sheet(m,grid,flip)
            for edge in (rows[0],rows[-1]):welt(m,edge,.0022,False)

def strandmon(m):
    # Five covered buttons across the back, scroll arms and a continuous flared wing.
    for s in (-1,1):
        for t in (-1,1):
            rod('Dark stain',(s*.315,0,t*.375),(s*.304,.177,t*.354),.017,.027,24)
        rolled_side(m,s*.318,.369,-.305,.147,.606,.143,.044*s)
        rows=[]
        for i in range(24):
            t=i/23
            height=.495+.502*t
            front=-.095-.116*t+.073*sin(t*pi)-.103*t**12
            back=-.338-.13*t
            ring=[]
            for j in range(44):
                a=2*pi*j/44
                w=.055+.013*t-.026*t**13
                x=s*(.303+.031*t**2)+w*sin(a)
                z=(front+back)*.5-(front-back)*.5*cos(a)
                ring.append((x,height+.019*t**5*sin(a*s),z))
            rows.append(ring)
        loft(m,rows,True)
        welt(m,[row[23] for row in rows],.0027,False)
        welt(m,rows[-2],.003)
    box(m,0,.237,0,.687,.198,.804,.046)
    pad(m,0,.385,.071,.568,.136,.701,.022)
    upholstery(m,0,.687,-.306,.566,.637,.152,.061,-.19,back=True,
               rows=(-.039,),columns=(-.204,-.102,0,.102,.204))

def friheten(m):
    for s in (-1,1):
        for z in (-.667,.047):cyl('Feet',s*1.018,z,0,.064,.03)
        box(m,s*1.088,.338,0 if s<0 else -.309,.124,.548,1.50 if s<0 else .883,.029)
    box(m,0,.421,-.66,2.19,.746,.18,.04)
    box(m,.37,.212,-.224,1.30,.308,.74,.023)
    box(m,-.655,.208,.083,.741,.303,1.335,.033)
    pad(m,.37,.401,-.208,1.301,.128,.762,piped=False)
    pad(m,-.655,.401,.085,.741,.125,1.341,piped=False)
    for i in (-1,0,1):
        pad(m,.681*i,.641,-.472,.676,.451,.195,-.22,True,False)
    for x in (-.967,-.348):cyl('Feet',x,.682,0,.063,.032)
    for x in (.045,.70):
        box('Felt',x,.304,.161,.038,.086,.008,.003)
        box('Felt',x,.264,.166,.038,.009,.017,.003)
