"""The flat. Plan axes match the estate agent's floor plan with its kitchen at the top."""
from geometry import sheet, cross, unit, diff, leaf, bedlinen, pillow, group, solid, mat, box, block, cyl, rod, face, pi, sin, cos
from math import atan, hypot
import listing

H=2.36
SLOPE=.235
A=atan(SLOPE)
L=1/cos(A)
# Walk-in projects beyond the bedroom. The lower step is the back of the hall storage.
OUTLINE=[(0,0),(8.08,8.08*SLOPE),(8.08,3.18),(6.65,3.18),(6.65,8.10),
         (4.46,8.10),(4.46,9.16),(0,9.16)]
AREA=sum(x*v-z*u for (x,z),(u,v) in zip(OUTLINE,OUTLINE[1:]+OUTLINE[:1]))/2
mat('Plaster','eeece6',1)
mat('Floor','d8cbb6',2)
mat('Joinery','faf8f1')
mat('Radiator enamel','eeeae1',16,.09,.40)
mat('Valve','beb4a1',8,.6,.28)
mat('Powder coat','27231f',16,.34,.33)
mat('Wool','d4c4ae',12)
mat('Curtain','e1d5c0',11)
mat('Slab','948779')
mat('Glazing','cde1e5',3)
mat('Porcelain','d2bfab',4)
mat('Ceramic','fcfbf7')
mat('Cabinets','c7afa0',5,0,.235)
mat('Quartz','f8f3eb',6)
mat('Splashback','e3d8c8',7)
mat('Worktop','f3f1ec',6)
mat('Shadow','5a5048')
mat('Chrome','abb5bb',8,.72,.25)
mat('Oven','303438',8,.4,.32)
mat('Oven window','1d2122',24,.2,.12)
mat('Rack','89857e',8,.8,.39)
mat('Vitreous enamel','272625',16,.16,.46)
mat('Glass','202426',9,.15,.15)
mat('Brass','c59650',8,.68,.28)
mat('Ink','282829')
mat('Black oak','393535',10)
mat('Linen','ded3c4',11)
mat('Upholstery','99959e',11)
mat('Gallery canvas','f3ece3',29)
mat('Cushion','c5bbb4',11)
mat('Piping','948885',11)
mat('Moss','71785b',11)
mat('Olive','888f6b',11)
mat('Leaf','43694b')
mat('Fern','829550')
mat('Chalk','fcfaf3',11)
mat('Throw','b1a299',11)
mat('Rug','cbbfb3',12)
mat('Oak','bc8b5f',10)
mat('Light ash','e1c79d',10)
mat('White doors','f4efe6')
mat('Royal','185199',16,.16,.21)
mat('Terracotta','b46045')
mat('Blue ink','254454')
mat('Light','fff4d9',13)
mat('Mirror','bec9c9',14)
mat('Screen','c8dfdf',15)
mat('Trim','e5dfd4')
mat('Sage velvet','62715c',11)
mat('Bed base','dcd8d0',11)

def prism(m,pts,low,high):
    # Clockwise in the plan image, so the top runs in reverse order in 3D.
    b=[(x,low,z) for x,z in pts]
    t=[(x,high,z) for x,z in pts]
    face(m,b)
    face(m,t[::-1])
    for i in range(len(pts)):
        face(m,[b[i-1],t[i-1],t[i],b[i]])

floor_parts=[[(0,0),(8.08,8.08*SLOPE),(8.08,3.18),(0,3.18)],
             [(0,3.18),(6.65,3.18),(6.65,8.10),(0,8.10)],
             [(0,8.10),(4.46,8.10),(4.46,9.16),(0,9.16)]]
group('Continuous oak boards')
for p in floor_parts:
    prism('Floor',p,-.15,0)
group('Ceilings','ceiling')
for p in floor_parts: prism('Joinery',p,H,H+.04)

def wall(label,start,length,angle=0,depth=.15,gaps=(),outside=False):
    """Local x along the wall. Local z=0 is the inside face for external runs.
    Each opening gives start and end plus optional sill and panel count."""
    def piece(x0,x1,b,t):
        if x1<=x0: return
        group(label,'lintel' if b else 'walls',start,angle)
        block('Plaster',x0,-depth,x1,0,b,t)
        if b==0:
            if angle==A:
                # Approximate only the slanted collision line with small strips.
                n=int((x1-x0)/.05)+1
                for i in range(n):
                    solid(x0+i*(x1-x0)/n,-.08,x0+(i+1)*(x1-x0)/n,0)
            else:
                solid(x0,-depth,x1,0)
            group(label+' | skirting','trim',start,angle)
            block('Joinery',x0,-.001,x1,.016,0,.108)
            if not outside: block('Joinery',x0,-depth-.016,x1,-depth+.001,0,.108)
    last=0
    for a,b,*spec in gaps:
        piece(last,a,0,H)
        last=b
        w=b-a
        if not spec:
            piece(a,b,2.04,H)
            group(label+' | door frame','trim',start,angle)
            for x in [a-.025,b+.025]:
                box('Joinery',x,1.035,-depth/2,.065,2.07,depth+.038)
            # The frame head goes with the wall above the door, so cut-away views drop both.
            group(label+' | door head','lintel',start,angle)
            box('Joinery',(a+b)/2,2.066,-depth/2,w+.12,.068,depth+.038)
            continue
        sill,n=spec
        top=2.095
        piece(a,b,0,sill)
        piece(a,b,top,H)
        group(label+' | window','windows',start,angle)
        mid=sill+.56*(top-sill)
        for y in [sill+.035,mid,top-.035]:
            box('Joinery',(a+b)/2,y,-.092,w,.07,.1)
        for j in range(n+1):
            box('Joinery',a+.03+j*(w-.06)/n,(sill+top)/2,-.092,.066,top-sill,.12)
        box('Glazing',(a+b)/2,(sill+top)/2,-.104,w,top-sill,.009)
        # Recessed glass stops, meeting rails and sash fasteners.
        pane=(w-.06)/n
        for j in range(n):
            cx=a+.03+(j+.5)*pane
            for low,high in [(sill+.035,mid),(mid,top-.035)]:
                for sign in (-1,1):
                    box('Trim',cx+sign*(pane/2-.042),(low+high)/2,-.069,.019,high-low-.07,.05,.004)
                    box('Trim',cx,(low+high)/2+sign*((high-low)/2-.043),-.069,pane-.085,.018,.049,.004)
            box('Joinery',cx,mid-.027,-.025,pane-.064,.026,.055,.004)
            box('Chrome',cx,mid-.008,-.014,.092,.015,.034,.004)
            cyl('Chrome',cx,-.013,mid,mid+.022,.012)
            rod('Chrome',(cx,mid+.019,-.013),(cx+.05,mid+.025,-.008),.007,.011)
            for sign in (-1,1):
                u=cx+sign*pane*.32
                box('Chrome',u,sill+.059,-.021,.093,.018,.025,.005)
        box('Joinery',(a+b)/2,sill,-.045,w+.08,.031,.22)
        box('Trim',(a+b)/2,top+.035,.026,w+.12,.095,.068,.006)
        # Rolled fabric on a spindle with a hem bar and mounting brackets.
        rod('Curtain',(a+.018,top+.005,.066),(b-.018,top+.005,.066),.029,count=36)
        rod('Joinery',(a+.025,top-.019,.081),(b-.025,top-.019,.081),.009)
        for u in (a,b):
            box('Joinery',u,top+.01,.063,.018,.077,.069,.006)
            rod('Trim',(u-.012,top+.005,.066),(u+.012,top+.005,.066),.017,count=24)
        box('Joinery',(a+b)/2,sill-.018,.059,w+.082,.018,.018,.006)
        group(label+' | plan sill','sills',start,angle)
        box('Glazing',(a+b)/2,.19,-.10,w,.025,.16)
    piece(last,length,0,H)

wall('Angled facade',(-.18,-.18*SLOPE),8.43*L,A,.21,[(4.31*L,6.05*L,.65,1)],True)
wall('West',(0,9.36),9.4,-pi/2,.2,[(.95,2.44,1.06,2),(4.32,6.89,.70,2)],True)
wall('Study and shower',(4.46,9.16),4.46,pi,.20,outside=True)
wall('Shower return',(4.46,8.10),1.26,pi/2,.2,outside=True)
wall('Hall cupboards back',(6.85,8.10),2.39,pi,.20,outside=True)
wall('Entry and bedside',(6.65,3.18),4.92,pi/2,.2,[(3.195,3.95)],True)
wall('Wardrobe return',(8.28,3.18),1.63,pi,.20,outside=True)
wall('Wardrobe end',(8.08,1.89),1.29,pi/2,.2,outside=True)
wall('Lounge divider',(3.48,.808),5.322,pi/2)
wall('Living to hall',(0,6.28),6.65,0,.15,[(2.56,3.31),(3.78,4.52)])
wall('Walk-in partition',(6.65,1.55),1.63,pi/2,.15,[(.49,1.20)])
wall('Office',(2.44,6.28),2.88,pi/2,.15,[(.06,.78)])
wall('Bathroom',(2.59,7.34),1.87,0,.15,[(1.00,1.73)])
wall('Bathroom return',(4.31,7.34),1.82,pi/2)
group('Front door','doors')
block('White doors',6.69,6.375,6.735,7.13,0,2.04)
solid(6.65,6.375,6.84,7.13)
rod('Chrome',(6.70,.98,6.47),(6.61,.98,6.47),.037)
box('Brass',6.68,.58,6.75,.028,.085,.265,.008)
# Door leaves in the open position, against their respective walls.
def door(name,at,ang,w):
    group(name,'doors',at,ang)
    box('White doors',w/2,1.01,0,w,2.006,.038,.005)
    solid(0,-.019,w,.019)
    rod('Chrome',(w-.07,1,-.071),(w-.07,1,.071),.019)
    for s in [-1,1]: rod('Chrome',(w-.07,1,s*.064),(w-.07,1,s*.088),.034)
door('Living door',(3.355,6.17),-pi/2,.73)
door('Main bedroom door',(3.74,6.16),-pi/2,.715)
door('Study door',(2.48,6.315),pi,.69)
door('Bathroom door',(4.285,7.255),pi/2,.70)
door('Walk-in door',(6.70,2.01),pi,.68)

def radiator(x,z,ang,w):
    group('Panel radiator','fixed',(x,z),ang)
    paint='Radiator enamel'
    # Pressed steel columns wrap over two horizontal water headers.
    for y in (.176,.604):
        rod(paint,(-w/2,y,.067),(w/2,y,.067),.029,count=28)
    count=round(w/.037)
    step=w/count
    for i in range(count):
        u=-w/2+(i+.5)*step
        box(paint,u,.39,.075,step*.865,.493,.084,.012)
        box(paint,u,.39,.112,step*.55,.426,.016,.007)
    for sign in (-1,1):
        x=sign*(w/2-.039)
        cyl('Chrome',x,.066,.004,.161,.008,n=20)
        cyl('Valve',x,.066,.002,.009,.022,.019)
        for low in (.072,.131):cyl('Valve',x,.066,low,low+.014,.016,n=6)
        cyl('Valve',x,.066,.086,.131,.014)
        rod('Valve',(x,.106,.066),(sign*(w/2+.013),.106,.066),.011)
        rod(paint,(sign*(w/2+.013),.106,.066),(sign*(w/2+.047),.106,.066),.018,.016)
        for i in range(12):
            a=i*pi/6
            rod(paint,(sign*(w/2+.015),.106+.018*cos(a),.066+.018*sin(a)),
                (sign*(w/2+.044),.106+.016*cos(a),.066+.016*sin(a)),.0015,count=6)
    solid(-w/2,0,w/2,.12)
radiator(0,3.77,-pi/2,1.98)
radiator(5.09,5.09*SLOPE,A,1.24)
radiator(4.59,6.12,pi,.20)

def cupboard(label,x,z,w,d,n,turn=0,h=2.325,layer='storage'):
    group(label,layer,(x,z),turn)
    solid(0,0,w,d)
    block('Trim',0,0,w,d-.027,.015,h)
    box('Joinery',w/2,h-.023,d/2,w,.05,d)
    for j in range(n):
        mid=(j+.5)*w/n
        box('White doors',mid,h/2+.02,d-.012,w/n-.007,h-.09,.027,.004)
        p=mid+(w/n/2-.045)*(1 if j%2==0 else -1)
        box('Ink',p,1.07,d+.016,.018,.106,.028,.004)
        if layer=='fit:wardrobe:listed':
            for s in (-1,1):
                box('White doors',mid+s*(w/n-.066)/2,h/2+.02,d+.005,.055,h-.094,.009,.003)
                box('White doors',mid,h/2+.02+s*(h/2-.083),d+.005,w/n-.12,.064,.009,.003)
    box('Joinery',w/2,.025,d-.038,w-.01,.05,.028)

cupboard('Main | four-door wardrobe',6.645,6.125,1.948,.617,4,pi,layer='fit:wardrobe:listed')
cupboard('Hall | two stores',6.645,8.095,2.17,.905,4,pi,layer='fit:hallstore:listed')
cupboard('Office | corner cupboard',.60,9.155,.595,.60,1,pi,layer='fit:officestore:listed')
group('Dressing room | shelving','fit:walkin:listed')
for y in [.14,.48,.82,1.90,2.22]:
    block('Oak',7.68,2,8.07,3.16,y,y+.028)
solid(7.68,2,8.07,3.16)
rod('Chrome',(7.79,1.77,2.01),(7.79,1.77,3.15),.018)
# Window pelmets and curtains.
group('West soffits','overhead')
box('Plaster',.075,2.255,4.58,.15,.21,9.16)
box('Plaster',1.22,2.265,9.10,2.44,.19,.12)
group('Bedroom drapes','fit:curtains:listed',(5.0,5*SLOPE),A)
rod('Ink',(-1.24,2.235,.14),(1.24,2.235,.14),.017)
# Pleats are gathered tightly at the rail and relax towards the hem.
for sign in (-1,1):
    def drape(u,v):
        phase=pi*2*(6.7*u+.049*sin(v*5+u*8)+.045*v*sign)
        x=sign*(.746+.397*u+(.165*u-.076)*max(0,v)**2.4+.011*sin(7*v+u*5))
        z=.167+(.033+.017*v)*sin(phase)+.012*cos(2*phase+v*3)+.021*v+.018*sin(6*v+8*u)
        return x,2.201-1.592*v+.006*v*sin(phase+.6),z
    cloth=[]
    for j in range(22):
        row=[]
        for i in range(113):
            u,v=i/112,j/21
            dx=diff(drape(u+.0001,v),drape(u-.0001,v))
            dy=diff(drape(u,v+.0001),drape(u,v-.0001))
            row.append((drape(u,v),unit(cross(dy,dx) if sign==1 else cross(dx,dy))))
        cloth.append(row)
    sheet('Curtain',cloth,sign==1)
    sheet('Curtain',[[(p,tuple(-q for q in n)) for p,n in row] for row in cloth],sign!=1)
    for j in range(8):
        x=sign*(.75+.056*j)
        rod('Brass',(x-.005,2.235,.14),(x+.005,2.235,.14),.021)
        box('Curtain',x,2.211,.162,.026,.044,.018,.006)



# Kitchen. Corner cut to follow the facade rather than squaring the room.
group('Kitchen | sink return','fixed')
solid(0,.12,.61,2.40)
block('Kitchen plinth',.01,.17,.53,2.38,.0,.13)
block('Cabinets',.005,.155,.55,2.39,.12,.711)
for a,b in [(.155,1.373),(1.78,2.39)]:block('Cabinets',.005,a,.55,b,.711,.877)
for i in range(3):
    box('Cabinets',.565,.495,2.10-i*.58,.032,.742,.572,.005)
# Stone return and sink inset
prism('Worktop',[(0,0),(.68*cos(A),.68*sin(A)),(.68*cos(A)-.62*sin(A),.68*sin(A)+.62*cos(A)),(.61,.82),(0,.82)],.878,.913)
# The countertop, rim and tapered stainless basin share an actual opening.
for a,b,c,d in [(0,.82,.61,1.33),(0,1.33,.092,2.225),(.534,1.33,.61,2.225),(0,2.225,.61,2.4)]:
    block('Worktop',a,b,c,d,.878,.913)
for a,b,c,d in [(.092,1.33,.534,1.39),(.092,1.39,.153,1.76),(.499,1.39,.534,1.76),(.092,1.76,.534,2.225)]:
    block('Chrome',a,b,c,d,.91,.919,.002)
def bowl(y,w,d,r):
    return [(.326+sx*(w-r)+r*cos(t),y,1.575+sz*(d-r)+r*sin(t))
            for i,(sx,sz) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)])
            for t in ((i+k/9)*pi/2 for k in range(10))]
rings=[bowl(*profile) for profile in [(.919,.174,.186,.001),(.922,.166,.178,.03),(.917,.161,.173,.034),
       (.772,.147,.159,.046),(.757,.143,.155,.046),(.75,.131,.143,.046)]]
for top,low in zip(rings,rings[1:]):
    for i,p in enumerate(top):face('Chrome',[p,top[i-1],low[i-1],low[i]])
face('Chrome',rings[-1][::-1])
cyl('Oven',.326,1.575,.75,.752,.048)
cyl('Chrome',.326,1.575,.752,.754,.043)
for i in range(12):cyl('Ink',.326+.029*cos(i*pi/6),1.575+.029*sin(i*pi/6),.754,.755,.004)
for j in range(7):
    box('Chrome',.303,.921,1.822+j*.056,.34,.007,.015,.003)
def tap(x,z,y,reach=.20):
    cyl('Chrome',x,z,y,y+.22,.016)
    cyl('Chrome',x,z,y-.007,y+.009,.029,.024)
    cyl('Chrome',x,z,y+.01,y+.095,.022)
    for i in range(28):
        def q(t):
            return (x+reach*.5*(1-cos(t)),y+.22+reach*.5*sin(t),z)
        rod('Chrome',q(pi*i/28),q(pi*(i+1)/28),.014,count=24)
    cyl('Chrome',x+reach,z,y+.17,y+.22,.018)
group('Kitchen | tap','fit:tap:listed')
tap(.074,1.565,.92)
# A bridge-style tap with separate hot and cold levers sits in front of the ledge.
for s in (-1,1):
    z=1.565+.049*s
    cyl('Chrome',.074,z,.917,.969,.013)
    cyl('Chrome',.074,z,.969,1.032,.005)
    rod('Chrome',(.074,.96,z),(.074,.96,1.565),.009)
group('Kitchen | tiles and ledge','upper')
block('Splashback',.001,.16,.018,2.42,.915,1.394)
for x,z in [(.111,.87),(.147,.93)]:
    box('Oak',x,1.06,z,.028,.31,.215,.012)
group('Kitchen | open shelf','fit:kshelf:listed')
box('Joinery',.105,1.64,1.565,.206,.042,1.34,.006)
group('Kitchen | hob and drawers','fixed',(0,0),A)
block('Kitchen plinth',.65,.02,2.345,.52,0,.127)
block('Cabinets',.65,.005,2.345,.56,.12,.88)
block('Worktop',.68,0,2.345,.62,.878,.913)
for i in range(8):
    solid(.66+i*.21,0,.87+i*.21,.59)
for i in range(3):
    box('Cabinets',.936+i*.56,.50,.578,.553,.744,.032,.004)
for h in [.503,.692]:
    box('Shadow',1.496,h,.595,.55,.009,.003)
    box('Chrome',1.496,h-.009,.602,.53,.012,.017,.003)
box('Glass',1.50,.924,.315,.586,.022,.5,.008)
for x in [1.36,1.64]:
    for z in [.21,.432]:
        cyl('Oven',x,z,.935,.937,.091)
        cyl('Glass',x,z,.937,.938,.084)
group('Kitchen | splashback','upper',(0,0),A)
block('Splashback',.65,.002,2.343,.02,.917,1.74)
listing.kitchen_tools()
for i in range(4):
    # Keep each under-cabinet light's sampling area directly under its own unit.
    group('Kitchen | wall unit '+str(i+1),'upper',(0,0),A)
    x=.565+.445*i
    y=1.76 if i==2 else 1.475
    block('Cabinets',x,0,x+.441,.319,y,2.34)
    box('Cabinets',x+.22,(y+2.34)/2,.332,.433,2.329-y,.026,.005)
    box('Chrome',x+.22,y+.025,.354,.375,.009,.022)
    if i==2:
        box('Rack',x+.22,y-.013,.176,.436,.027,.288,.005)
        for j in range(21):
            box('Oven',x+.044+j*.0175,y-.028,.178,.009,.002,.213)
    if i in (1,3):
        box('Rack',x+.22,y-.006,.226,.31,.013,.075,.005)
        box('Light',x+.22,y-.015,.226,.289,.007,.056,.003)
group('Kitchen | oven and fridge','tall',(0,0),A)
for x in (2.345,2.945):
    # Narrow strips keep the axis-aligned blockers close to the angled fronts.
    for i in range(4): solid(x+i*.1505,.02,x+(i+1)*.1505,.609)
    block('Kitchen plinth',x,.015,x+.598,.56,0,.11)
    block('Cabinets',x,.009,x+.598,.599 if x>2.9 else .121,.11,2.343)
    if x<2.9:
        for a,b in [(x,x+.053),(x+.545,x+.598)]:
            block('Cabinets',a,.121,b,.599,.11,2.343)
        for low,high in [(.11,.69),(1.64,2.343)]:
            block('Cabinets',x+.053,.121,x+.545,.599,low,high)
    for bottom,top in ([(.11,.68),(.69,1.22),(1.23,1.64),(1.65,2.34)] if x<2.9 else [(.11,.784),(.791,2.34)]):
        if bottom==1.23:
            listing.microwave(x+.3,bottom,top)
        elif bottom!=.69:
            box('Cabinets',x+.3,(bottom+top)/2,.614,.589,top-bottom,.031,.003)
        else:
            # An open cavity behind a single smoked pane. The handle, dials and
            # wire shelves occlude each other from oblique viewing positions.
            cx=x+.3
            low,high=bottom+.048,top-.17
            centre=(low+high)*.5
            box('Chrome',cx,top-.045,.614,.59,.09,.031,.003)
            box('Oven',cx,bottom+.024,.62,.575,.048,.045,.003)
            box('Oven',cx,top-.13,.62,.575,.08,.045,.003)
            box('Vitreous enamel',cx,centre,.155,.48,high-low,.018)
            for level in (low-.009,high+.009):
                box('Vitreous enamel',cx,level,.394,.485,.018,.49)
            for sign in (-1,1):
                box('Vitreous enamel',cx+sign*.234,centre,.39,.018,high-low,.487)
                box('Oven',cx+sign*.255,centre,.622,.065,high-low,.043,.003)
                box('Chrome',cx+sign*.29,(bottom+top-.09)*.5,.61,.009,top-bottom-.09,.042,.002)
            face('Oven window',[(cx-.225,low,.645),(cx+.225,low,.645),(cx+.225,high,.645),(cx-.225,high,.645)])
            rod('Ink',(cx,centre,.164),(cx,centre,.181),.078,count=36)
            for j in range(24):
                a=j*pi/12
                rod('Oven',(cx+.027*cos(a),centre+.027*sin(a),.182),
                    (cx+.072*cos(a),centre+.072*sin(a),.182),.003,count=6)
            for t in (.19,.57):
                h=low+(high-low)*t
                for z in (.211,.551):rod('Rack',(cx-.223,h,z),(cx+.223,h,z),.004,count=10)
                for j in range(-7,8):
                    rod('Rack',(cx+.03*j,h,.211),(cx+.03*j,h,.551),.0023,count=6)
                for sign in (-1,1):
                    box('Rack',cx+sign*.216,h-.007,.385,.021,.007,.376,.002)
            for j in range(29):
                box('Ink',cx+.017*(j-14),top-.099,.643,.012,.004,.001)
            box('Ink',x+.3,top-.045,.63,.152,.06,.007,.003)
            for mark in (-.042,-.022,0,.022,.042):
                box('Trim',x+.3+mark,top-.063,.634,.007,.002,.001)
            for j in (-1,1):
                u=x+.3+.203*j
                box('Oven',u,top-.121,.66,.026,.021,.041,.004)
                rod('Ink',(u,top-.047,.629),(u,top-.047,.664),.023,.021,32)
                rod('Chrome',(u,top-.047,.664),(u,top-.047,.668),.02,.018,32)
                box('Ink',u,top-.035,.668,.002,.009,.001)
                for k in range(9):
                    t=(k-4)*pi/6
                    box('Oven',u+.032*sin(t),top-.047+.032*cos(t),.63,.003,.003,.001)
            box('Chrome',x+.3,top-.121,.683,.498,.022,.026,.009)
            box('Chrome',x+.3,bottom+.031,.644,.046,.008,.002,.001)
box('Rack',3.235,.056,.569,.467,.084,.026)
for i in range(38):
    box('Ink',3.013+.012*i,.056,.583,.007,.059,.003)
group('Kitchen | end panel','tall')
prism('Cabinets',[(3.545*cos(A),3.545*sin(A)),(3.48,.82),(3.48,1.437),(3.545*cos(A)-.62*sin(A),3.545*sin(A)+.62*cos(A))],.005,2.344)
# The configurable shower room is assembled in bathroom.py.

# Furniture library. The first item of each set approximates the listing photos.
# Dimensions in option names are centimetres. GlTF layer tags contain the set and variant.
choices={}
def option(key,title,desc,at=(0,0),angle=0):
    choices.setdefault(key,{'title':title,'items':[]})
    layer=key+':'+str(len(choices[key]['items']))
    choices[key]['items'].append(desc)
    group(title+' | '+desc,layer,at,angle)

def legs(x,z,w,d,h,m='Ink',radius=.022,splay=.0,y=.0):
    for i in [-1,1]:
        for j in [-1,1]:
            a,b=x+i*w/2,z+j*d/2
            rod(m,(a+i*splay,y,b+j*splay),(a,h,b),radius*.75,radius,count=10)

def plant(x,z,y,h,r=.108):
    cyl('Ceramic',x,z,y,y+r*1.5,r*.78,r)
    cyl('Shadow',x,z,y+r*1.5,y+r*1.51,r*.85)
    for j in range(11):
        a=j*2.4
        length=h*(.18+.24*(j%4)/3)
        u,v=x+cos(a)*length,z+sin(a)*length
        t=y+r*1.5+h*(.26+(j%5)*.12)
        rod('Leaf',(x,y+r,z),(u,t,v),.004,.003,6)
        m=['Fern','Leaf','Moss'][j%3]
        leaf(m,u,t,v,a,h*.29,h*.085,h*(.12-.03*(j%5)),h*.091)
        if j%2==0:
            leaf('Leaf',u,t,v,a+1.35,h*.21,h*.068,h*.093,h*.044)

def abstract(x,y,z,w,h,painted=False):
    box('Black oak',x,y,z,w,h,.04)
    box('Gallery canvas' if painted else 'Chalk',x,y,z+.023,w-.036,h-.036,.012)
    if not painted:
        for colour,u,v,r in [('Terracotta',-.18,.17,.16),('Blue ink',.12,-.1,.205),('Olive',-.18,-.22,.097)]:
            rod(colour,(x+w*u,y+v*h,z+.03),(x+w*u,y+v*h,z+.035),r*min(w,h),count=88)
        box('Ink',x,y-.04*h,z+.037,w*.53,.015,.006)
        box('Ink',x+.05*w,y+.04*h,z+.038,.013,h*.64,.006)
    for side in (-1,1):
        box('Black oak',x+side*(w/2-.005),y,z+.029,.01,h,.022,.002)
        box('Black oak',x,y+side*(h/2-.005),z+.029,w,.01,.022,.002)

# Living room, freestanding seating
for j,(label,w,d,m,panels) in enumerate([
    ('Grey two-seat · 188 × 90',1.88,.90,'Upholstery',2),
    ('Oat loveseat · 155 × 84',1.55,.84,'Linen',2),
    ('Olive three-seat · 214 × 92',2.14,.92,'Moss',3),
    ('Ink sofa · 200 × 86',2.0,.86,'Blue ink',2),
    ('Clay lounge chairs · 80 × 80 each',.80,.80,'Terracotta',1),
    ('Chaise sofa · 208 × 140',2.08,.90,'Cushion',3)]):
    option('seat','Seating',label)
    for x in ([.83,1.93] if j==4 else [1.41]):
        z=2.91+d/2
        if j==0:
            solid(x-w/2,z-d/2,x+w/2,z+d/2)
            listing.sofa(x,z,w,d)
            continue
        legs(x,z,w-.18,d-.18,.17,'Oak' if j in (1,4) else 'Ink',.035,.03)
        solid(x-w/2,z-d/2,x+w/2,z+d/2)
        box(m,x,.247,z,w,.229,d,.056)
        box(m,x,.554,z-d*.39,w-.075,.556,.17,.066)
        for sign in (-1,1):
            box(m,x+sign*(w/2-.068),.407,z,.141,.462,d-.015,.057)
        part=(w-.284)/panels
        for i in range(panels):
            u=x-w/2+.142+(i+.5)*part
            box(m,u,.41,z+.069,part-.009,.169,d-.141,.059)
            box(m,u,.719,z-d/2+.218,part-.008,.478,.194,.084,-.135)
        if j==5:
            box(m,x-w/2+.351,.291,z+.685,.700,.40,.50,.062)
            solid(x-w/2,z+.45,x-w/2+.70,z+.94)
        if j in (1,2,3):
            box(['Chalk','Terracotta','Linen','Olive'][j],x-w/2+.375,.639,z+.031,.39,.369,.181,.077,-.31)
            box('Chalk',x+w/2-.375,.639,z+.045,.37,.347,.17,.068,-.24)

# The second listing photograph shows the sofa with its green cover removed.
option('seat','Seating','Grey two-seat uncovered · 188 × 90')
solid(.47,2.91,2.35,3.81)
listing.sofa(1.41,3.36,1.88,.90,covered=False)

# Dining options occupy the strip between the back of the sofa and the kitchen.
for j,label in enumerate(['Breakfast bar · 148 × 46','Oak round · Ø 88','Bistro pair · Ø 72','Drop-leaf · 100 × 58']):
    option('dine','Dining',label)
    if j==0:
        listing.bar()
        solid(.605,2.41,2.085,2.87)
        for x in [.865,1.345,1.825]:solid(x-.16,2,x+.16,2.32)
    else:
        x,z=1.45,2.26
        r=.44 if j==1 else .36
        if j==3:
            box('Oak',x,.741,z,1,.042,.58,.02)
            legs(x,z,.89,.47,.728,'Oak',.026)
            solid(x-.50,z-.29,x+.50,z+.29)
        else:
            cyl('Oak' if j==1 else 'Quartz',x,z,.715,.764,r,None,48)
            cyl('Black oak',x,z,.016,.05,.256)
            cyl('Black oak',x,z,.05,.722,.084,.048)
            solid(x-r,z-r,x+r,z+r)
        for sign in [-1,1]:
            u=x+sign*[0,.555,.50,.621][j]
            legs(u,z,.293,.288,.439,'Oak',.021,.028)
            box('Moss' if j==1 else 'Linen',u,.464,z,.385,.076,.4,.034)
            box('Oak',u+sign*.183,.631,z,.035,.418,.39,.015)
            solid(u-.19,z-.20,u+.19,z+.20)

for j,label in enumerate(['Stone & steel · 96 × 50','Low oak · Ø 68','Nesting pair · Ø 52 / 38','Soft ottoman · 78 × 48']):
    option('table','Coffee table',label)
    x,z=1.46,4.55
    if j==0:
        listing.coffee_table(x,z)
        solid(.98,4.30,1.94,4.8)
    elif j==1:
        cyl('Oak',x,z,.319,.362,.34,None,48)
        cyl('Oak',x,z,.015,.32,.216,.185,32)
        solid(x-.32,z-.32,x+.32,z+.32)
        box('Blue ink',x,.385,z,.243,.038,.17)
        box('Chalk',x+.02,.415,z,.18,.02,.124)
    elif j==2:
        for u,v,r,h,m in [(1.42,4.55,.26,.425,'Oak'),(1.796,4.42,.19,.334,'Quartz')]:
            cyl(m,u,v,h,h+.03,r,None,36)
            legs(u,v,r,r,h,'Brass',.013)
            solid(u-r,v-r,u+r,v+r)
    else:
        box('Terracotta',x,.205,z,.78,.382,.48,.073)
        box('Oak',x,.409,z,.37,.029,.39,.011)
        solid(x-.39,z-.24,x+.39,z+.24)

for label,w,d,m in [('Patterned · 170 × 210',1.7,2.10,'Rug'),('Wool · 200 × 240',2,2.40,'Wool'),('Olive · 150 × 200',1.5,2,'Olive')]:
    option('rug','Living rug',label)
    if m=='Rug':
        box('Antique rug',1.407,.008,4.187,w,.016,d,.007)
        continue
    box(m,1.407,.008,4.187,w,.016,d,.007)
    for s in (-1,1):
        for i in range(2):
            box('Piping' if m!='Olive' else 'Linen',1.407,.017,4.187+s*(d/2-.044-i*.029),w,.002,.012)
for j,label in enumerate(['White console · 176 × 36','Low oak · 152 × 38','Floating shelf · 165 × 25']):
    option('media','Media unit',label)
    m=['Joinery','Oak','Black oak'][j]
    w=[1.76,1.52,1.65][j]
    d=[.36,.38,.25][j]
    if j<2:
        legs(1.38,6.11-d/2,w-.12,d-.1,.12,m,.025)
        if j==0:
            box('Joinery',1.38,.443,5.93,1.764,.026,.362,.003)
            box('Oak',.789,.483,5.94,.268,.056,.16,.003)
            for i in range(5):
                box(['Linen','Terracotta','Ink','Olive','Chalk'][i],.714+i*.038,.538,5.96,.034,.092+.015*sin(i),.078,.004,.29)
            cyl('Oak',2.021,5.954,.456,.469,.078,.092,36)
            box('Ink',2.04,.477,5.95,.108,.019,.042,.005)
        box(m,1.38,.257,6.11-d/2,w,.348,d,.008)
        for k in range(3):
            for i in range(3 if k==1 else 1):
                box(m,1.38+(k-1)*w/3,.257 if k!=1 else .148+.109*i,6.101-d,w/3-.008,.337 if k!=1 else .102,.017,.004)
    else:box(m,1.38,.392,6.11-d/2,w,.055,d,.013)
    solid(1.38-w/2,6.11-d,1.38+w/2,6.11)
group('Living | television','highDecor')
box('Ink',1.38,1.305,6.064,1.53,.875,.073,.017)
box('TV panel',1.38,1.305,6.023,1.505,.85,.015,.006)
group('Living | art','highDecor',(3.48,3.35),pi/2)
abstract(0,1.467,.025,1.31,1.03,painted=True)
group('Living | oak shelves','fit:shelves:listed')
solid(.037,5.62,.438,6.08)
listing.bookshelf()
# The second listing places the planter further along the radiator, near the armrest.
for variant,shift in [('listed',0),('window',-1.09)]:
    group('Living | plant stand','fit:plantstand:'+variant,(0,shift))
    legs(.285,5.28,.22,.23,.559,'Brass',.012)
    cyl('Brass',.285,5.28,.54,.57,.18)
    listing.monstera(.285,5.28,.57)
    cyl('Brass',.285,5.28,.068,.083,.165)
    for k in range(3):
        a=k*2*pi/3
        cyl('Ink',.285+.129*cos(a),5.28+.129*sin(a),.003,.073,.018)
    solid(.095,5.08,.462,5.476)
    # Narrow ash bench in front of the radiator, alongside the sofa.
    box('Light ash',.275,.428,4.551,.234,.033,.918,.015)
    for a in (-1,1):
        for b in (-1,1):
            rod('Light ash',(.275+.098*a,.004,4.551+.431*b),(.275+.08*a,.416,4.551+.384*b),.013,.018,20)
        rod('Light ash',(.275+.085*a,.339,4.167),(.275+.085*a,.339,4.935),.012)
    solid(.158,4.092,.392,5.01)
group('Living | trailing plants','highDecor')
box('Joinery',.091,1.866,5.58,.179,.033,.931)
listing.trailing_ivy(.108,5.244,1.883)
listing.shelf_reeds(5.651,1.883)
for j in range(2):
    cyl('Oak',.132,1.052+.164*j,.913,.924,.062)
    cyl('Ceramic',.132,1.052+.164*j,.924,1.115-j*.04,.061)
    cyl('Oak',.132,1.052+.164*j,1.115-j*.04,1.133-j*.04,.063)
group('Kitchen | open shelf','fit:kshelf:listed')
plant(.099,1.99,1.661,.209,.065)
for z in (1.311,1.653):listing.shelf_reeds(z,1.661)


# Main room. Pillow end faces the wall beside the dressing room.
for j,(label,w,d,m) in enumerate([
    ('Sage king · 150 × 200',1.50,2.00,'Sage velvet'),
    ('Linen double · 135 × 190',1.35,1.90,'Linen'),
    ('Oak king · 150 × 200',1.50,2.00,'Oak'),
    ('Large king · 180 × 200',1.80,2.00,'Blue ink')]):
    option('bed','Main bed',label,(6.622,2.856+w/2),pi/2)
    solid(-w/2-.033,0,w/2+.033,d+.097)
    if j==0:
        listing.mattress(w,d)
        # A separate layer in the bed's local axes keeps the listing's bare
        # mattress intact. The editor can dress it after moving the bed.
        group('Styling | King linen','dress:bed:0',(6.622,2.856+w/2),pi/2)
        bedlinen('Chalk',w+.092,.515,d+.094,.656,.27,.070)
        bedlinen('Linen',w+.112,.563,.811,.683,.17,.075,compact=True)
        for s in (-1,1):
            pillow('Chalk',s*.365,.787,.303,.68,.425,.204,-.32,.033*s)
            pillow('Linen',s*.347,.735,.478,.65,.345,.169,-.38,-.034*s)
        pillow('Moss',.02,.807,.642,.53,.261,.162,-.24,-.039)
        bedlinen('Throw',w+.139,d-.525,d-.097,.692,.324,.083,throw=True)
        continue
    box(m,0,.553,.045,w+.077,1.091,.09,.044)
    if j==2:
        for i in range(19):
            box('Oak',(i-9)*.08,.794,.094,.047,.52,.035,.009)
    box('Bed base' if j==0 else 'Cushion' if j!=2 else m,0,.196,.09+d/2,w+.056,.353,d+.03,.038)
    box('Chalk',0,.423,.09+d/2,w,.248,d,.069)
    box('Chalk',0,.55,d/2+.29,w+.061,.114,d-.37,.055)
    bedlinen('Chalk',w+.11,.462,d+.123,.643,.342,.094)
    for s in [-1,1]:
        pillow('Chalk',s*w*.244,.729,.285,w*.49,.465,.224,-.28,.037*s)
        pillow('Chalk',s*w*.23,.717,.427,w*.467,.38,.187,-.23,-.063*s)
        pillow('Moss' if j!=0 else 'Piping',s*.175,.749,.579,.345,.321,.16,-.2,.08*s)
    bedlinen('Throw' if j==0 else 'Olive',w+.158,d-.561,d-.128,.673,.43,.106,throw=True)
    bedlinen('Chalk',w+.138,.652,.901,.681,.284,.101,compact=True)

# Small black nightstand between the bed and the wardrobe, with the blue lamp.
option('bedside','Bedside table','Black bedside · 38 × 38',(6.622,3.606),pi/2)
u=1.033
solid(u-.191,.008,u+.191,.38)
listing.bedside(u)

for i,(x,z,s) in enumerate([(6.63,3.535,-1),(3.65,2.682,1)]):
    group('Main | wall sconces','fit:sconces:listed'+(':twin' if i else ''))
    rod('Ink',(x-.018*s,1.52,z),(x+.012*s,1.52,z),.056,count=36)
    rod('Ink',(x,1.52,z),(x+.15*s,1.52,z),.011)
    cyl('Ink',x+.15*s,z,1.52,1.703,.011)
    cyl('Light',x+.15*s,z,1.67,1.826,.091,.057)
group('Main | artwork','highDecor',(3.63,3.875),-pi/2)
abstract(0,1.433,.025,1.179,.829)
group('Hall | mirror','fit:hallmirror:listed',(3.058,7.19),pi)
def pebble(t):
    r=1+.06*cos(2*t+.7)+.035*sin(3*t)
    return (.29*r*cos(t),1.46+.37*r*sin(t))
ring=[pebble(2*pi*i/56) for i in range(56)]
face('Mirror',[(x,y,.008) for x,y in ring])
for (x,y),(u,v) in zip(ring,ring[1:]+ring[:1]):
    face('Glass',[(x,y,0),(u,v,0),(u,v,.008),(x,y,.008)])
group('Hall | runner','fit:runner:listed')
box('Rug',4.435,.007,6.72,2.89,.013,.59,.005)

for j,(label,w,d) in enumerate([
    ('Oak desk · 158 × 64',1.58,.64),('Writing desk · 115 × 52',1.15,.52),
    ('Wide desk · 175 × 70',1.75,.70),('Guest single · 90 × 190',.9,1.90),
    ('Guest double · 135 × 190',1.35,1.90)]):
    option('work','Office / guest room',label)
    if j<3:
        x=1.535 if j!=2 else 1.514
        z=9.134-d*.5
        m=['Oak','Black oak','Oak'][j]
        box(m,x,.741,z,w,.044,d,.017)
        for s in [-1,1]:
            u=x+s*(w/2-.104)
            box('Joinery' if j==0 else 'Ink',u,.377,z,.063,.697,.12)
            box('Joinery' if j==0 else 'Ink',u,.037,z,.085,.05,d-.025,.017)
        solid(x-w/2,z-d/2,x+w/2,z+d/2)
        box('Ink',x,.991,9.024,.038,.454,.039)
        box('Ink',x,1.32,8.973,.86 if j!=1 else .59,.378,.048,.019)
        box('Glass',x,1.32,8.944,.84 if j!=1 else .575,.352,.017,.008)
        box('Ink',x,.774,z-.106,.37,.02,.136,.009)
        u=1.531
        if j==2:continue  # Use the same black chair and wool rug as the writing desk.
        v=9.134-d-(.327 if j==0 else .407)
        option('studyChair','Study chair','Graphite swivel chair' if j==0 else 'Black swivel chair')
        solid(u-.287,v-.263,u+.287,v+.253)
        if j==0:
            listing.study_chair(u,v)
            option('studyRug','Study rug','Diamond weave · 147 × 182')
            box('Diamond rug',1.41,.007,7.74,1.47,.013,1.82,.006)
            option('studyBench','Window seat','Upholstered daybed · 70 × 129')
            solid(.037,6.36,.74,7.652)
            listing.daybed()
            continue
        cyl('Ink',u,v,.063,.438,.047)
        for i in range(5):
            a=i*2*pi/5
            rod('Ink',(u,.147,v),(u+.299*cos(a),.055,v+.299*sin(a)),.021)
            cyl('Ink',u+.299*cos(a),v+.299*sin(a),.006,.085,.039)
        box('Ink',u,.473,v,.514,.116,.496,.053)
        box('Black oak',u,.812,v-.219,.474,.736,.125,.06,-.145)
        for s in (-1,1):box('Ink',u+s*.263,.637,v,.054,.059,.318,.025)
        option('studyRug','Study rug','Neutral wool · 147 × 182')
        box('Rug',1.41,.007,7.74,1.47,.013,1.82,.006)
    else:
        x=.648+w/2
        solid(x-w/2,7.14,x+w/2,9.136)
        box('Oak',x,.401,9.086,w,.786,.085,.031)
        box('Oak',x,.207,8.098,w,.279,d,.041)
        box('Chalk',x,.441,8.098,w+.019,.227,d,.066)
        box('Olive',x,.561,7.87,w+.046,.106,1.472,.041)
        box('Chalk',x,.623,8.78,w-.11,.185,.371,.077)
        box('Linen',x,.619,7.594,w+.065,.04,.313,.018)

# Slim black multi-arm ceiling fittings, visible at eye level.
for room,(x,z) in zip(['kitchen','living','office'],[(1.72,1.91),(1.69,4.503),(1.215,7.725)]):
    group('Lighting | multi-arm','fit:light-'+room+':listed')
    cyl('Powder coat',x,z,H-.053,H,.087,.089,48)
    cyl('Powder coat',x,z,H-.057,H-.053,.078,.087,48)
    cyl('Brass',x,z,H-.074,H-.054,.018)
    cyl('Powder coat',x,z,H-.231,H-.073,.012)
    cyl('Powder coat',x,z,H-.226,H-.148,.022)
    for i in range(6):
        a=i*pi/3+.24
        def spot(r):return (x+r*cos(a),H-.16-(i%3)*.026,z+r*sin(a))
        rod('Powder coat',spot(0),spot(.277),.009,count=20)
        rod('Powder coat',spot(.265),spot(.279),.015,.023,32)
        rod('Powder coat',spot(.279),spot(.349),.023,count=32)
        rod('Brass',spot(.349),spot(.356),.023,count=32)
        rod('Ink',spot(.356),spot(.364),.023,.021,32)
        for start,end,r0,r1 in [(.363,.372,.021,.025),(.372,.427,.025,.031),
                                (.427,.431,.031,.03),(.431,.434,.03,.026),(.434,.435,.026,.001)]:
            rod('Light',spot(start),spot(end),r0,r1,32)
