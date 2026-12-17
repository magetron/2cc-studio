"""Shower-room alternatives at fixed service points. Units in metres.
The catalogue dimensions describe the products. All fitting details are illustrative.
"""
from math import sin, cos, pi, atan2, hypot
from geometry import group, mat, box, block, cyl, rod, face, solid, unit
from model import prism, H

X,Z=2.604,9.143
B=7.766   # washstand centreline
S=3.004   # shower valve centreline
T=3.914   # toilet centreline
options={}
# The fittings seen in the listing photos: sand tiles, chrome, white vanity, mirror cabinet.
listed=dict(mirror='original',basin='wide',screen='small',mixer='wand',wc='hung',unit='off')
PRICES={'lettan':'£19','enhet':'£80','hemnes':'£119','oak':'£285','white':'£335','oppejen':'£179 + £150','aengsjoen':'£110','enhet-wall':'£55'}
mat('Limestone','e3dcd0',18)
mat('Shower tile','587a72',19)
mat('Shower floor','c5b9a9',20)
mat('Bath metal','bc914f',8,.79,.24)
mat('Silvering','b9cfce',21,.84,.12)
mat('Soft white','fff0ca',13)
mat('Basin','f6f4ee',22,.02,.18)
mat('Reed','915735',10)
mat('Towel','c0b096',11)
mat('Bottle','68442b',16)
mat('Mist','d5e4df',15)
mat('Seal','859891',8)
mat('Bath ash','b68655',10)
mat('Aqua','8fa9a3',16)

def variant(slot,key,title,size,slug=None):
    global layer,label
    layer='bath:'+slot+':'+key
    label='Shower room | '+title
    info=dict(key=key,name=title,size=size,layer=layer,ikea=bool(slug))
    if slug:info['url']='https://www.ikea.com/gb/en/p/'+slug+'/'
    if slug and key in PRICES:info['price']=PRICES[key]
    options.setdefault(slot,[]).append(info)
    part()

def part(suffix='',at=(0,0),turn=0):
    group(label,layer+(':'+suffix if suffix else ''),at,turn)

def strip(m,x,z,y,u,v,w,d):
    # Horizontal member of arbitrary length.
    length=hypot(u-x,v-z)
    part('frame',(x,z),atan2(v-z,u-x))
    box(m,length/2,y,0,length,w,d,min(w,d)*.18)
    part('frame')

def axis(m,p,q,r,n=24):
    rod(m,p,q,r,count=n)

def jar(x,z,y,h,r,m='Bottle'):
    cyl(m,x,z,y,y+h*.72,r)
    cyl(m,x,z,y+h*.72,y+h*.79,r,r*.51)
    cyl('Ink',x,z,y+h*.78,y+h*.9,r*.44)
    cyl('Bath metal',x,z,y+h*.9,y+h*.95,r*.25)
    box('Ink',x+.006,y+h*.97,z,r*1.8,.007,.009,.002)
    cyl('Chalk',x,z,y+h*.19,y+h*.56,r+.0007)

def rounded(cx,cz,w,d,r,n=10):
    # Contour in the XZ plane, for the basin and WC profiles.
    pts=[]
    for i,(sx,sz) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
        for j in range(n+1):
            a=(i+j/n)*pi/2
            pts.append((cx+sx*(w/2-r)+r*cos(a),cz+sz*(d/2-r)+r*sin(a)))
    return pts

def profile(m,levels):
    # Closed, rounded rectangular shells. Reversed inner rings form a sunken bowl.
    rings=[[(x,h,z) for x,z in rounded(cx,cz,w,d,r)] for h,cx,cz,w,d,r in levels]
    face(m,rings[0])
    for low,high in zip(rings,rings[1:]):
        for i in range(len(low)):
            face(m,[low[i-1],high[i-1],high[i],low[i]])
    face(m,rings[-1][::-1])

group('Shower room | floor','bath:shell:floor')
block('Shower floor',2.585,7.33,4.32,9.16,.0001,.009)
group('Shower room | return walls','bath:shell:return')
block('Limestone',4.295,7.34,4.31,9.16,.009,H)
block('Limestone',2.59,7.339,3.59,7.352,.009,H)
group('Shower room | long wall','bath:shell:west')
block('Limestone',2.589,7.34,X,9.16,.009,H)
group('Shower room | feature wall','bath:shell:south')
block('Shower tile',2.59,Z,4.31,9.16,.009,H)
group('Shower room | cutaway base','bath:shell:base')
block('Slab',2.585,7.33,4.32,9.16,-.075,0)
group('Shower room | light','bath:shell:light')
for x in [3.15,3.85]:
    cyl('Joinery',x,8.13,2.331,2.36,.074)
    cyl('Soft white',x,8.13,2.327,2.333,.058)

# Wall mounts are baked at their nominal lower edge. The editor can raise or lower them.
def wall_circle(m,x,y,z,r,thick):
    axis(m,(x,y,z),(x+thick,y,z),r,80)

for key,title,size,slug,w,d,h in [
 ('halo','Halo','Ø 68 cm · slim brass rim',None,.68,.045,.68),
 ('pill','Pill','48 × 84 cm · light surround',None,.48,.035,.84),
 ('lettan','LETTAN','60 × 95 × 1 cm · mirror','lettan-mirror-80556401',.60,.01,.95),
 ('enhet','ENHET','60 × 75 × 16.6 cm · cabinet','enhet-mirror-cabinet-with-doors-white-50623044',.60,.166,.75),
 ('hemnes','HEMNES','63 × 98 × 16 cm · cabinet','hemnes-mirror-cabinet-with-1-door-white-70217671',.63,.16,.98),
 ('original','Twin cabinet','78 × 96 × 14 cm',None,.78,.14,.96)]:
    variant('mirror',key,title,size,slug)
    base=1.55-h/2 if h<.9 else 1.09
    options['mirror'][-1].update(base=round(base*100),height=round(h*100))
    y=base+h/2
    if key in ('halo','pill'):
        # Smooth continuous capsule edge, with a recessed silver face.
        a=h/2-w/2
        for m,x,r,t in [('Soft white',X,w/2-.016,.012),
                        ('Bath metal' if key=='halo' else 'Soft white',X+.012,w/2,d-.012),
                        ('Silvering',X+d-.001,w/2-(.009 if key=='halo' else .016),.002)]:
            if a<.001:wall_circle(m,x,y,B,r,t)
            else:
                for sign in [-1,1]:wall_circle(m,x,y+a*sign,B,r,t)
                box(m,x+t/2,y,B,t,2*a,2*r)
    elif key=='lettan':
        box('Silvering',X+.005,y,B,d,h,w,.003)
    else:
        box('Joinery',X+(d-.019)/2,y,B,d-.019,h-.006,w-.012,.004)
        if key=='hemnes':
            box('White doors',X+d-.01,y+.043,B,.02,h-.112,w-.025,.005)
            box('Silvering',X+d+.001,y+.043,B,.003,h-.195,w-.116)
            box('White doors',X+.08,base+h-.016,B,.16,.032,w,.006)
            box('White doors',X+.078,base+.01,B,.156,.02,w-.018,.004)
            wall_circle('Ink',X+d,y-.242,B+.253,.014,.021)
        else:
            for side in [-1,1]:
                box('Silvering',X+d-.009,y,B+side*w*.25,.018,h,w*.5-.003,.002)
                box('Bath metal',X+d+.004,base+.035,B+side*.025,.01,.066,.012,.002)
    if key not in ('halo','pill'):
        axis('Bath metal',(X,base+h+.055,B),(X+.136,base+h+.055,B),.009)
        box('Bath metal',X+.144,base+h+.055,B,.036,.023,w*.81,.006)
        box('Soft white',X+.144,base+h+.043,B,.03,.004,w*.8)
variant('mirror','off','Bare wall','Remove mirror')

# Wall-hung cabinets with a ceramic bowl and separate mixer.
for key,title,size,w,d,h,wood,slug in [
 ('oak','ÄNGSJÖN','62.3 × 49.4 cm · ORRSJÖN',.623,.494,.692,'Bath ash','aengsjoen-orrsjoen-wash-stnd-w-drawers-wash-basin-oak-effect-s19629717'),
 ('white','TÄNNFORSEN','62.1 × 49 cm · RUTSJÖN',.621,.49,.744,'White doors','taennforsen-rutsjoen-wash-stnd-w-drawers-wash-basin-white-s09629850'),
 ('compact','Slimline','50 × 35 cm · sage',.50,.35,.565,'Aqua',None),
 ('wide','Original size','78 × 44 cm · white',.78,.44,.79,'Joinery',None)]:
    variant('basin',key,title,size,slug)
    solid(X,B-w/2,X+d,B+w/2)
    top=.864
    center=X+d/2
    front=X+d-.018
    bottom=top-h
    # Leave a recess below the rim for the bowl and drain.
    block(wood,X,B-w/2+.013,front-.02,B+w/2-.013,bottom,top-.112,.005)
    for side in (-1,1):
        box(wood,(X+front-.02)/2,top-.096,B+side*(w/2-.024),d-.038,.036,.022,.002)
    dh=(h-.082)/2
    for i in range(2):
        mid=bottom+dh*(i+.5)
        box(wood,front-.01,mid,B,.02,dh-.006,w-.025,.004)
        if key=='white':
            for s in [-1,1]:
                box(wood,front+.003,mid+s*(dh/2-.028),B,.01,.04,w-.036,.003)
                box(wood,front+.003,mid,B+s*(w/2-.038),.01,dh-.096,.04,.003)
        if key=='oak':
            box('Shadow',front+.0006,mid+dh/2-.016,B,.002,.016,w-.032)
        else:
            for s in [-1,1]:axis('Bath metal',(front,mid,B+s*.062),(front+.027,mid,B+s*.062),.006)
            axis('Bath metal',(front+.027,mid,B-.074),(front+.027,mid,B+.074),.007)
    r=.025
    p=center+.04
    profile('Basin',[(top-.081,center,B,d-.008,w-.008,r),(top-.075,center,B,d,w,r),
        (top-.005,center,B,d,w,r),(top,center,B,d-.008,w-.008,r),
        (top,p,B,d-.17,w-.097,.062),(top-.009,p,B,d-.181,w-.11,.064),
        (top-.086,p,B,d-.205,w-.134,.061),(top-.101,p,B,d-.228,w-.16,.053)])
    cyl('Chrome',p,B,.762,.769,.026)
    cyl('Bath metal',X+.065,B,.864,.882,.025)
    cyl('Bath metal',X+.065,B,.882,1.009,.018)
    axis('Bath metal',(X+.065,.985,B),(X+.187,.985,B),.014)
    cyl('Bath metal',X+.187,B,.958,.985,.014)
    box('Bath metal',X+.095,1.017,B,.09,.009,.025,.004)
    jar(X+.061,B+.17,.865,.134,.032)
variant('basin','off','No vanity','Remove basin unit')

# Tray, glazing and frame switch together, independently of the shower controls.
for key,title,size,w,d,curved,walk in [
 ('arc','Quadrant','90 × 90 cm · sliding',.90,.90,True,False),
 ('square','Corner box','90 × 90 cm · hinged',.90,.90,False,False),
 ('small','Compact box','80 × 80 cm · sliding',.80,.80,False,False),
 ('open','Walk-in','90 × 90 cm · single screen',.90,.90,False,True),
 ('oppejen','OPPEJEN','84 × 84 cm · door + screen',.84,.84,False,False)]:
    variant('screen',key,title,size,'oppejen-shower-door-glass-30431362' if key=='oppejen' else None)
    x1,z1=X+w,Z-d
    y=.03 if walk else .078
    radius=.46 if curved else 0
    def path(inset):
        x,z=x1-inset,z1+inset
        if not curved:return [(x,Z),(x,z),(X,z)]
        return [(x,Z)]+[(x1-radius+(radius-inset)*cos(pi*i/60),z1+radius-(radius-inset)*sin(pi*i/60)) for i in range(31)]+[(X,z)]
    edge=path(.016)
    prism('Shower floor' if walk else 'Basin',[(X,Z)]+path(0)[::-1],.01,y)
    if curved:
        for j in range(8):
            end=X+(j+1)*w/8
            near=z1 if end<x1-radius else z1+radius-max(0,radius**2-(end-(x1-radius))**2)**.5
            solid(X+j*w/8,near,end,Z)
    elif walk: solid(x1-.03,Z-.73,x1,Z)
    else:solid(X,z1,x1,Z)
    block('Seal',X+.135,Z-.128,x1-.135,Z-.076,y,y+.003)
    for j in range(28):
        x=X+.148+j*(w-.296)/27
        box('Ink',x,y+.0035,Z-.102,.004,.001,.034)
    part('frame')
    if walk:edge=[(x1-.016,Z),(x1-.016,Z-.73)]
    top=2.066
    for (x,z),(u,v) in zip(edge,edge[1:]):
        part('glass')
        face('Mist',[(x,y,z),(u,y,v),(u,top,v),(x,top,z)])
        part('frame')
        if walk: strip('Seal',x,z,top,u,v,.005,.009)
        else:
            for h in (y+.018,top):strip('Bath metal',x,z,h,u,v,.028 if curved else .016,.022)
        strip('Bath metal',x,z,y+.004,u,v,.009,.018)
    for x,z in ([edge[0],edge[1],edge[-2],edge[-1]] if curved else edge):
        width=.009 if walk else .021
        box('Bath metal',x,(top+y)/2,z,width,top-y,width,.003)
    if curved:
        for j in [14,18]:
            x,z=edge[j]
            cyl('Bath metal',x,z,y,top,.006)
            for t in [.88,1.17]:axis('Bath metal',(x,t,z),(x+.025,t,z-.025),.006)
            cyl('Bath metal',x+.025,z-.025,.864,1.186,.009)
    elif walk:
        axis('Bath metal',(x1-.016,2.036,Z-.68),(X,2.036,Z-.68),.009)
    else:
        if key in ('small','oppejen'):
            box('Bath metal',x1-.016,1.07,Z-.4,.021,1.98,.02)
            box('Bath metal',X+.4,1.07,z1+.016,.02,1.98,.021)
        else:
            for h in [.34,1.77]:box('Bath metal',x1-.012,h,Z-.056,.033,.092,.098,.006)
        for h in [.862,1.19]:axis('Bath metal',(x1-.02,h,z1+.107),(x1+.026,h,z1+.107),.007)
        cyl('Bath metal',x1+.026,z1+.107,.841,1.21,.01)
variant('screen','off','Open floor','Remove tray and screen')

for key,title,desc in [('rain','Rain column','Overhead & hand spray'),('wand','Hand shower','Slide rail & hose'),('ceiling','Wall arm','Concealed mixer')]:
    variant('mixer',key,title,desc)
    y=1.082
    if key!='ceiling':
        for s in [-1,1]:
            axis('Bath metal',(S+s*.076,y,Z),(S+s*.076,y,Z-.08),.019)
            axis('Bath metal',(S+s*.076,y,Z),(S+s*.076,y,Z-.01),.031)
        axis('Bath metal',(S-.144,y,Z-.076),(S+.144,y,Z-.076),.024)
        for s in [-1,1]:axis('Ink',(S+s*.091,y,Z-.076),(S+s*.096,y,Z-.076),.0245)
        cyl('Bath metal',S,Z-.074,1.093,2.107 if key=='rain' else 1.916,.011)
        axis('Bath metal',(S,1.875,Z),(S,1.875,Z-.08),.013)
        axis('Bath metal',(S,1.53,Z-.074),(S+.087,1.53,Z-.074),.014)
        axis('Bath metal',(S+.087,1.452,Z-.079),(S+.087,1.725,Z-.105),.013)
        axis('Bath metal',(S+.087,1.725,Z-.105),(S+.087,1.725,Z-.128),.049)
        axis('Ink',(S+.087,1.725,Z-.128),(S+.087,1.725,Z-.13),.043)
        def hose(t):
            return (S+.087*t+.108*sin(t*pi*2)*-1,1.056+.396*t-.71*sin(t*pi),Z-.079-.095*sin(t*pi))
        for j in range(36):axis('Chrome',hose(j/36),hose((j+1)/36),.007,10)
    else:
        box('Bath metal',S,1.16,Z-.008,.134,.285,.016,.008)
        for h in [1.098,1.224]:axis('Bath metal',(S,h,Z-.013),(S,h,Z-.065),.032)
    if key!='wand':
        r=.122 if key=='rain' else .144
        axis('Bath metal',(S,2.10,Z if key=='ceiling' else Z-.074),(S,2.10,Z-.407),.012)
        cyl('Bath metal',S,Z-.407,2.04,2.112,.012)
        cyl('Bath metal',S,Z-.407,2.025,2.045,r,r-.021,52)
        cyl('Ink',S,Z-.407,2.022,2.026,r-.01,n=52)
        for j in range(30):
            a=j*2.4;t=.09*(j/30)**.5
            cyl('Trim',S+t*cos(a),Z-.407+t*sin(a),2.019,2.023,.003,n=7)
    box('Bath metal',X+.065,1.193,8.792,.13,.015,.42,.006)
    for i,m in enumerate(['Aqua','Bottle','Ceramic']):jar(X+.059,8.685+.1*i,1.201,.172+.036*(i%2),.035,m)
variant('mixer','off','Clear wall','Remove shower fittings')

for k,name,detail in [('hung','Wall hung','Boxed cistern · 66 cm'),('floor','Close coupled','Floor standing · 68 cm')]:
    variant('wc',k,name,detail)
    hung=k=='hung'
    solid(T-.194,8.481 if hung else 8.463,T+.194,Z)
    if hung:
        solid(T-.332,Z-.157,T+.332,Z)
        box('Limestone',T,.563,Z-.078,.664,1.106,.156,.005)
        box('Quartz',T,1.127,Z-.085,.678,.024,.17,.006)
        box('Bath metal',T,.897,Z-.159,.215,.142,.01,.004)
        for i in [-1,1]:
            x=T+.046*i
            axis('Shadow',(x,.9,Z-.165),(x,.9,Z-.169),.037 if i==1 else .028)
            axis('Bath metal',(x,.9,Z-.169),(x,.9,Z-.172),.034 if i==1 else .025)
        jar(T-.22,Z-.083,1.139,.126,.033,'Aqua')
    else:
        box('Basin',T,.468,Z-.094,.38,.883,.188,.04)
        cyl('Bath metal',T,Z-.098,.91,.922,.035)
    z=8.74 if hung else 8.722
    profile('Basin',[(.145 if hung else .009,T,z+.07,.248,.339,.107),(.195,T,z+.036,.289,.395,.123),
                     (.304,T,z+.012,.351,.474,.143),(.406,T,z,.375,.511,.16)])
    for m,low,w,d in [('Trim',.414,.368,.499),('Basin',.44,.379,.507)]:
        cy=z-.007
        profile(m,[(low-.007,T,cy,w-.01,d-.01,.154),(low,T,cy,w,d,.155),
                   (low+.015,T,cy,w,d,.155),(low+.019,T,cy,w-.008,d-.008,.152)])
variant('wc','off','No WC','Remove WC and cistern')

variant('unit','shelf','Floating shelves','54 × 15 cm · oak')
for y in [1.428,1.835]:
    box('Bath ash',T,y,Z-.075,.54,.029,.15,.006)
    for s in [-1,1]:box('Bath metal',T+s*.202,y-.041,Z-.016,.012,.08,.032,.002)
for j in range(3):
    x=T+.042+(j%2)*.124
    z=Z-.073
    h=1.5+(j//2)*.104
    if j==2:x=T+.104
    axis('Towel' if j==1 else 'Chalk',(x,h,z+.069),(x,h,z-.071),.058)
    axis('Piping',(x,h,z-.071),(x,h,z-.072),.032)
    axis('Towel' if j==1 else 'Chalk',(x,h,z-.072),(x,h,z-.074),.027)
for j in range(3):jar(T+.025+.073*j,Z-.078,1.85,.159-.026*(j%2),.027,'Aqua' if j==2 else 'Bottle')
from model import plant
plant(T-.145,Z-.08,1.85,.204,.068)
variant('unit','aengsjoen','ÄNGSJÖN','40 × 95 × 15 cm · oak','aengsjoen-wall-cabinet-with-door-oak-effect-20535077')
box('Bath ash',T,1.705,Z-.065,.4,.95,.13,.002)
box('Shadow',T,1.705,Z-.131,.395,.938,.003)
box('Bath ash',T,1.705,Z-.141,.399,.946,.018,.003)
box('Bath metal',T-.159,1.39,Z-.157,.014,.139,.015,.003)
variant('unit','enhet-wall','ENHET','60 × 32 × 75 cm · white wall cabinet','enhet-wall-cabinet-with-door-white-40623025')
box('Joinery',T,1.66,Z-.15,.6,.75,.3,.004)
box('White doors',T,1.66,Z-.307,.596,.746,.018,.004)
box('Bath metal',T-.25,1.4,Z-.322,.012,.1,.014,.003)
variant('unit','white','Painted box','52 × 72 × 16 cm')
box('Joinery',T,1.652,Z-.07,.52,.72,.14,.006)
for s in [-1,1]:
    box('White doors',T+s*.13,1.652,Z-.15,.256,.717,.02,.004)
    axis('Bath metal',(T+s*.029,1.404,Z-.157),(T+s*.029,1.404,Z-.185),.011)
variant('unit','off','Clear wall','Remove wall storage')
