"""Movable pieces and small fittings based on the interior listing views."""
from math import sin, cos, pi, exp, sqrt
from softgoods import pad
from geometry import mat, rod, cyl, box, sheet, unit, cross, diff, leaf, welt, pillow, bedlinen, face

mat('Sage slipcover','98a78c',11)
mat('Sage binding','849479',11)
mat('Quilted ticking','e4e5d9',11)
mat('Mattress tape','abb3a0',11)
mat('Blush weave','dbcbc3',11)
mat('Graphite upholstery','424546',11)
mat('Antique rug','d8c9b6',25)
mat('Diamond rug','e3dace',26)
mat('TV panel','44494b',27,1,.056)
mat('Gilt steel','e5b862',8,.83,.20)
mat('Oyster','f4e9da',16,.04,.38)
mat('Black stain','37312f',10)
mat('Bottle','d9b67b',16,.16,.19)
mat('Kitchen plinth','b2a396',16,0,.32)
mat('Ivy','67864b')
mat('Ivy tip','939e54')
mat('Monstera','52762f',0,0,.38)
mat('Young leaf','7c9a40',0,0,.46)

def monstera(x,z,y):
    """Thin fluted pot and split leaves with a folded midrib and curled tips."""
    cyl('Ceramic',x,z,y,y+.148,.093,.127,n=56)
    cyl('Ceramic',x,z,y+.144,y+.163,.129,n=56)
    cyl('Shadow',x,z,y+.163,y+.164,.118,n=56)
    for i in range(9):
        a=.31+i*2.4
        span=.09+.041*(i%5)
        h=.58-.061*(i%6)
        def stem(t):
            d=.03+span*t*(1+.18*sin(pi*t))
            return x+d*cos(a),y+.161+h*t,z+d*sin(a)
        for k in range(9):
            rod('Fern',stem(k/9),stem((k+1)/9),.0042,.0036,8)
        X,Y,Z=stem(1)
        length=.193+.033*(i%4)
        def blade(t,v):
            width=length*.464*(.018+sin(t*pi)**.62)*(1.18-.51*t)
            # Cut in from both margins, leaving the spine intact.
            slit=sum(exp(-((t-c-.052*v)*65)**2) for c in (.28,.53,.73))
            w=width*v*(1-min(.77,slit)*abs(v)**2)
            d=length*(t-.16*abs(v)**2*(1-t))
            bend=.074*sin(pi*t)-.14*t*t+.03*v*v+.044*v*sin(i)
            return X+d*cos(a)-w*sin(a),Y+bend,Z+d*sin(a)+w*cos(a)
        for flip in (False,True):
            soft_patch('Monstera' if i%3 else 'Young leaf',lambda u,v:blade(u,2*v-1),58,12,flip)
        for k in range(12):rod('Young leaf',blade(k/12,0),blade((k+1)/12,0),.0015,.001,6)

def soft_patch(material,position,nx,ny,flip=False):
    """Smooth grid from a parametric cloth surface, with continuous edge normals."""
    grid=[]
    for j in range(ny+1):
        row=[]
        for i in range(nx+1):
            u,v=i/nx,j/ny
            dx=diff(position(min(1,u+.0005),v),position(max(0,u-.0005),v))
            dy=diff(position(u,min(1,v+.0005)),position(u,max(0,v-.0005)))
            normal=unit(cross(dy,dx) if flip else cross(dx,dy))
            row.append((position(u,v),normal))
        grid.append(row)
    sheet(material,grid,flip)

def perimeter(x,z,w,d,r,n=10):
    return [(x+sx*(w/2-r)+r*cos(t),z+sz*(d/2-r)+r*sin(t))
            for i,(sx,sz) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)])
            for t in ((i+j/n)*pi/2 for j in range(n+1))]

def sofa(x,z,w,d,covered=True):
    # Square grey arms, with a single throw pulled down over both back cushions.
    for s in (-1,1):
        for k in (-1,1):
            cyl('Ink',x+s*(w/2-.105),z+k*(d/2-.096),.012,.073,.035)
    box('Upholstery',x,.184,z,w-.035,.252,d-.03,.031)
    box('Upholstery',x,.459,z-.33,w-.063,.529,.162,.037)
    for s in (-1,1):
        u=x+s*(w/2-.086)
        box('Upholstery',u,.323,z,.172,.568,d,.023)
        welt('Piping',[(a,.601,b) for a,b in perimeter(u,z,.16,d-.012,.019)])
        if not covered:
            pad('Upholstery',x+s*.385,.368,z+.091,.767,.179,.71)
            pad('Upholstery',x+s*.387,.65,z-.207,.776,.434,.207,-.174,True)
            continue
        # Each seat has a depressed front seam and fine gathers along the lip.
        u=x+s*.385
        box('Sage slipcover',u,.362,z+.084,.765,.136,.697,.049)
        def seat(a,b):
            t=2*a-1
            y=.44+.019*sin(pi*a)*sin(pi*b)+.004*sin(13*t+b*14+u)
            gather=(sin(47*t+6*b+2*sin(19*t))+.53*sin(72*t-15*b))*exp(-9*(1-b))
            angle=max(0,b-.8)*8.4
            h=min(1,b*12)*min(1,(1-abs(t))*9)
            lift=h*(.0026*gather+.003*sin(t*17+b*4)*sin(pi*b)**2)
            return (u+.38*t-.013*t**9*b**4,y-.017*t**8-.063*(1-cos(angle))+lift*cos(angle),
                    z-.224+.77*min(.8,b)+(.06+lift)*sin(angle)-.011*t**8)
        soft_patch('Sage slipcover',seat,68,32,True)
        welt('Sage binding',[seat(k/72,.991) for k in range(73)],.0018,False)
        def lip(a,b):
            X,Y,Z=seat(a,1)
            r=sin(53*a+b*2+5*sin(8*a)+u)+.56*sin(113*a-2*b+u)
            return X,Y-.083*b,Z+.0015*r*b-.006*b*b
        soft_patch('Sage slipcover',lip,74,9,True)
        welt('Sage binding',[lip(k/72,1) for k in range(73)],.002,False)
    if not covered:return
    # Follow a rounded profile from the seat crease to the back of the sofa.
    def cover(a,b):
        t=a*2-1
        angle=max(0,min(pi,(b-.62)*pi/.27))
        y=.417+.558*min(b,.62)+.097*sin(angle)-max(0,b-.89)*1.32
        Z=z-.065-.216*min(b,.62)-.118*(1-cos(angle))
        wave=.0043*sin(12*t+5*b)+.002*sin(24*t+3*sin(b*8+t))
        pull=exp(-55*(b-.13)**2)*(.006*sin(43*t+7*b+sin(t*17))+.002*sin(95*t-5*b))
        ridge=.014*exp(-230*(t-.021*sin(6*b))**2)+.026*t**10
        rumple=wave+pull+.0015*sin(52*t+3*b+cos(18*t))-.005*sin(12*b+2*t)-ridge
        return (x+(.754+.008*sin(13*b))*t,y+sin(angle)*rumple-.018*t**8,Z+cos(angle)*rumple)
    soft_patch('Sage slipcover',cover,124,52)
    for a in (0,1):
        def edge(u,v):
            X,Y,Z=cover(a,v)
            # Close each hanging end against the sofa back.
            return X+(2*a-1)*.012*sin(u*pi),Y+(.641-Y)*u,Z+(z-.324-Z)*u
        soft_patch('Sage slipcover',edge,6,52,a==0)
        welt('Sage binding',[cover(a,j/48) for j in range(49)],.002,False)

def mattress(w,d):
    box('Blush weave',0,.178,.096+d/2,w+.056,.34,d+.04,.028)
    box('Sage velvet',0,.671,.046,w+.065,.946,.092,.039)
    welt('Sage binding',[(u,1.132,v) for u,v in perimeter(0,.046,w+.04,.075,.035)])
    z=.091+d/2
    box('Quilted ticking',0,.447,z,w,.241,d,.047)
    for y in (.356,.557):
        welt('Mattress tape',[(u,y,v) for u,v in perimeter(0,z,w-.029,d-.029,.062)],.0032)
    # Quilted diamond channels are recessed into the crown, with a bound edge.
    def quilt(a,b):
        x,Z=(a-.5)*(w-.086),(b-.5)*(d-.087)
        seam=cos(18*(x+Z))**18+cos(18*(x-Z))**18
        puff=.008-.0034*seam+.0018*sin(21*x+8*Z)
        return x,.568+puff*min(1,20*a,20*(1-a),25*b,25*(1-b)),Z+z
    soft_patch('Quilted ticking',quilt,112,142,True)

def bedside(x):
    for s in (-1,1):
        for t in (-1,1):
            box('Black stain',x+s*.172,.249,.20+t*.162,.031,.498,.031,.003)
    box('Black stain',x,.298,.194,.356,.384,.33,.003)
    box('Black stain',x,.506,.20,.404,.026,.393,.006)
    for y in (.204,.394):
        box('Black stain',x,y,.371,.317,.179,.023,.004)
        rod('Chrome',(x,y,.381),(x,y,.405),.007,.012)
        rod('Chrome',(x,y,.403),(x,y,.41),.012,.01)
    u=x-.062
    cyl('Royal',u,.172,.519,.534,.078,.075,48)
    cyl('Royal',u,.172,.534,.739,.015)
    cyl('Light',u,.172,.723,.763,.071,.083,48)
    for i in range(10):
        a,b=pi*i/20,pi*(i+1)/20
        cyl('Royal',u,.172,.76+.067*sin(a),.76+.067*sin(b),.085*cos(a),max(.0003,.085*cos(b)),40)
    box('Ink',x+.068,.532,.114,.065,.025,.069,.004)
    box('Glass',x+.068,.573,.115,.073,.083,.018,.006,-.19)

def bar():
    gold='Gilt steel'
    box('Quartz',1.345,1.044,2.637,1.48,.027,.46,.006)
    box(gold,1.345,1.012,2.637,1.478,.038,.457,.004)
    for x in (.628,2.062):
        for z in (2.43,2.844):
            box(gold,x,.51,z,.039,.992,.039,.004)
        box(gold,x,.025,2.637,.039,.034,.452,.004)
    for x in (.865,1.345,1.825):
        z=2.16
        for s in (-1,1):
            for t in (-1,1):
                u,v=x+s*.155,z+t*.155
                cyl('Ink',u,v,0,.012,.014)
                rod(gold,(u,.011,v),(x+s*.101,.701,z+t*.101),.011,.015,20)
            for k in (.233,.264):
                if k<.24:rod(gold,(x-.138,k,z+s*.138),(x+.138,k,z+s*.138),.009)
                else:rod(gold,(x+s*.134,k,z-.134),(x+s*.134,k,z+.134),.009)
        cyl(gold,x,z,.689,.712,.177,.182,48)
        for i in range(7):
            a,b=i*pi/14,(i+1)*pi/14
            cyl('Oyster',x,z,.71+.057*sin(a),.71+.057*sin(b),.181*cos(a)**.52,max(.001,.181*cos(b)**.52),48)
        # Pressed curved back and two bent straps, like the gold stools by the sink.
        for s in (-1,1):
            path=[(x+s*.095,.692+.176*t,z-.126-.056*sin(t*pi*.68)) for t in (i/15 for i in range(16))]
            welt(gold,path,.009,False)
        for m,h,offset in [(gold,.168,0),('Oyster',.145,.014)]:
            def back(a,b):
                u=(a-.5)*.294
                return x+u,.903+(b-.5)*h*sqrt(max(.01,1-(2*a-1)**10)),z-.201+u*u*2.48-.057*(b-.5)+offset
            soft_patch(m,back,32,8,m==gold)
            for v in (0,1):welt(m,[back(i/32,v) for i in range(33)],.006,False)
    for x in (.91,1.77):
        cyl('Piping',x,2.65,1.058,1.063,.169,n=48)
        for i in range(3):
            cyl('Oak',x,2.65,1.063+.007*i,1.069+.007*i,.123,.125,48)

def coffee_table(x,z):
    for s in (-1,1):
        for t in (-1,1):
            box('Ink',x+s*.47,.21,z+t*.24,.016,.4,.016,.002)
        for y in (.027,.402):
            box('Ink',x,y,z+s*.24,.952,.017,.016,.002)
            box('Ink',x+s*.47,y,z,.016,.017,.474,.002)
    box('Quartz',x,.421,z,.96,.025,.50,.004)
    box('Powder coat',x,.031,z,.93,.009,.468,.002)
    for u in (x-.223,x+.221):
        for i in range(3):
            pillow('Cushion',u+.009*sin(i+u),.101+.106*i,z+.014*cos(i*4+u),.44,.442,.137,pi/2+.032*sin(i),.07*cos(i+u))

def trailing_ivy(x,z,y):
    cyl('Ceramic',x,z,y,y+.137,.055,.072)
    cyl('Shadow',x,z,y+.137,y+.139,.064)
    for i in range(5):
        h=.39+.064*i
        def point(t):
            return (x+.143*(1-exp(-12*t))+.017*sin(9*t+i),y+.14+.06*sin(min(1,5*t)*pi)-h*t**1.4,
                    z+.042*(i-2)*sin(t*2.7)+.031*cos(8*t+i))
        welt('Leaf',[point(k/20) for k in range(21)],.002,False)
        for k in range(12):
            t=(k+.3)/12
            a=(1 if k%2 else -1)*(1.12+.79*sin(i+3*k))
            leaf(['Leaf','Ivy','Ivy tip','Ivy'][int(i+3*k)%4],*point(t),a,.044,.024,-.055*t,.022)

def study_chair(x,z):
    # Five-spoke gas lift and twin-wheel castors.
    cyl('Chrome',x,z,.17,.43,.024)
    cyl('Ink',x,z,.106,.315,.041)
    cyl('Ink',x,z,.373,.443,.067)
    for i in range(5):
        a=i*2*pi/5+.12
        u,v=x+.312*cos(a),z+.312*sin(a)
        rod('Ink',(x,.155,z),(u,.081,v),.029,.018,16)
        cyl('Ink',u,v,.034,.089,.016)
        for s in (-1,1):
            def axis(d):return u-sin(a)*s*d,.033,v+cos(a)*s*d
            rod('Powder coat',axis(.006),axis(.023),.032,count=24)
            rod('Black stain',axis(.023),axis(.025),.018)
    box('Graphite upholstery',x,.484,z,.502,.115,.494,.052)
    for s in (-1,1):
        box('Ink',x+s*.151,.412,z,.291,.036,.06,.012)
        box('Powder coat',x+s*.284,.529,z,.03,.23,.05,.009)
        box('Ink',x+s*.284,.654,z,.085,.039,.264,.016)
        rod('Ink',(x+s*.184,.441,z-.101),(x+s*.184,.634,z-.216),.027)
    # A wrapped, scalloped back with separate edge piping and a headrest strap.
    profile=[(.461,.185),(.516,.218),(.646,.234),(.821,.237),(.92,.266),
             (.984,.268),(1.041,.233),(1.093,.189),(1.209,.151),(1.238,.127),(1.245,.091)]
    def shell(a,b):
        q=b*(len(profile)-1)
        j=min(len(profile)-2,int(q))
        y,w=[p+(r-p)*(q-j) for p,r in zip(profile[j],profile[j+1])]
        angle=a*2*pi
        U=w*sin(angle)
        return x+U,y,z-.192-.17*(y-.461)+.88*U*U-.061*cos(angle)
    soft_patch('Graphite upholstery',shell,54,70,True)
    for j in (0,1):
        _,y,v=shell(0,j)
        cyl('Graphite upholstery',x,v+.061,y-.005,y+.005,profile[-1 if j else 0][1],n=40,aspect=.061/profile[-1 if j else 0][1])
    for a in (.16,.84):
        welt('Ink',[shell(a,j/60) for j in range(61)],.004,False)
    # The retaining strap hugs the back shell instead of piercing the upholstery.
    def strap(u,v):
        px,py,pz=shell(.288+.424*u,(1.102+v*.031-.461)/.784)
        return px,py,pz-.004
    soft_patch('Ink',strap,42,4)
    box('Powder coat',x+.023,1.121,z-.372,.052,.043,.012,.005)

def daybed():
    box('Linen',.394,.179,7.017,.693,.333,1.29,.074)
    bedlinen('Olive',.738,6.349,7.68,.369,.343,.079,centre=.394)
    # The ends gather under the long drop, with a wavy lower hem.
    for s in (-1,1):
        def end(a,b):
            u=2*a-1
            t=min(pi/2,b*5.75)
            folds=.011*sin(31*u+3*b)+.004*sin(58*u+sin(8*b))
            return (.394+u*(.342+.022*b),.361-.072*(1-cos(t))-.267*max(0,(b-.273)/.727)+.01*b*sin(12*u),
                    7.017+s*(.596+.076*sin(t)+folds*b-.023*u**8))
        soft_patch('Olive',end,64,20,s>0)
        welt('Olive',[end(i/64,1) for i in range(65)],.003,False)

def microwave(x,bottom,top):
    # Inset single side-hinged door. This sits over the fan oven on the angled run.
    y=(bottom+top)/2
    box('Ink',x,y,.594,.596,top-bottom,.051,.003)
    for s in (-1,1):
        box('Chrome',x,y+s*.165,.632,.587,.072,.026,.003)
        box('Chrome',x+s*.268,y,.632,.053,.262,.026,.002)
    box('Oven',x-.05,y,.631,.38,.234,.028,.005)
    box('Chrome',x+.182,y,.632,.105,.258,.026,.003)
    face('Oven window',[(x-.225,y-.104,.65),(x+.122,y-.104,.65),
                        (x+.122,y+.104,.65),(x-.225,y+.104,.65)])
    box('Ink',x+.182,y+.073,.647,.093,.052,.006,.003)
    for i in range(4):
        box('Trim',x+.156+.017*i,y+.072,.651,.007,.01,.001)
        box('Rack',x+.182,y+.032-.012*i,.648,.077,.007,.005,.001)
    rod('Ink',(x+.182,y-.049,.642),(x+.182,y-.049,.657),.029,count=36)
    rod('Chrome',(x+.182,y-.049,.657),(x+.182,y-.049,.675),.025,.022,36)
    box('Rack',x+.182,y-.103,.651,.083,.024,.013,.003)
    box('Chrome',x-.054,y-.164,.649,.066,.012,.004,.002)

def bookshelf():
    # Diminishing ledges and tilted timber rails against the TV wall.
    for j in range(5):
        y=.112+.313*j
        z=5.882+.022*j
        box('Oak',.24,y,z,.395,.022,.416-.048*j,.004)
        box('Oak',.24,y+.025,6.068,.393,.044,.017,.003)
    for s in (-1,1):
        u=.24+.184*s
        box('Oak',u,.753,6.065,.032,1.505,.026,.004)
        box('Oak',u,.751,5.78,.033,1.515,.036,.004,.15)
        for i in range(5):
            y=.119+.313*i
            rod('Rack',(u-.02,y,5.78+(y-.751)*.15),(u+.02,y,5.78+(y-.751)*.15),.006)
    for j in range(6):
        for y in (.125,.44):
            u=.102+j*.053
            h=.141+.029*(j%3)
            box(['Terracotta','Blue ink','Chalk','Moss','Linen'][j%5],u,y+h/2,5.833,.048,h,.162,.003)
            box('Brass',u,y+h*.74,5.75,.033,.009,.003)
    for i in range(2):
        u=.15+i*.171
        cyl('Ceramic',u,5.95,.75,.802,.051,.069)
        cyl('Ceramic',u,5.95,.802,.837,.069,.052)
        cyl('Ceramic',u,5.95,.837,.866,.052,.022)
        cyl('Ink',u,5.95,.866,.867,.018)
    for i in range(4):
        u=.101+.089*i
        cyl('Black stain',u,5.953,1.064,1.082,.037)
        cyl('Brass',u,5.953,1.082,1.144,.027,.033)
        cyl('Brass',u,5.953,1.144,1.19,.033,.009)

def shelf_reeds(z,y):
    cyl('Bottle',.109,z,y,y+.068,.034,.03)
    cyl('Brass',.109,z,y+.068,y+.081,.021)
    for i in range(6):
        rod('Oak',(.109,y+.076,z),(.109+.043*sin(i*2),y+.20+.037*cos(3*i),z+.051*cos(i*2)),.0024,count=6)

def kitchen_tools():
    # Counter appliances, the knife block and inset sockets on the tiled return.
    x,z=.254,.983
    box('Oak',x,1.001,z,.105,.178,.112,.009)
    for i in range(4):
        v=z+(i-1.5)*.024
        box('Chrome',x,1.096,v,.032,.028,.005)
        box('Black stain',x-.011,1.144,v,.026,.09,.014,.005)
    x,z=.878,.151
    for bottom,top,r,s,m in [(.913,.931,.087,.087,'Ink'),(.931,1.09,.085,.076,'Chrome'),
          (1.09,1.135,.076,.062,'Chrome'),(1.135,1.146,.065,.054,'Ink'),(1.146,1.151,.055,.03,'Chrome')]:
        cyl(m,x,z,bottom,top,r,s,44)
    welt('Ink',[(x+.062+.065*sin(t),1.034+.084*cos(t),z) for t in (j*pi/24 for j in range(25))],.012,False)
    rod('Chrome',(x-.065,1.071,z),(x-.107,1.129,z),.033,.019,22)
    for x in (1.098,1.974):
        box('Rack',x,1.112,.024,.138,.083,.008,.003)
        for k in (-1,1):
            u=x+.031*k
            box('Oven',u,1.113,.031,.048,.044,.006,.002)
            for dx,dy in [(0,.01),(-.012,-.009),(.012,-.009)]:
                box('Ink',u+dx,1.113+dy,.035,.005,.009,.002)
