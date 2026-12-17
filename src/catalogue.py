"""Independent scale studies using the external measurements on the linked IKEA UK pages.
Shapes, joinery and colours are approximations. All geometry is authored here in metres.
"""
from math import cos, sin, pi
from geometry import mat, group, box, rod, cyl, face, unit, upholstery, welt

catalogue = {}
mat('Ash veneer','dcb88a',10)
mat('Honey pine','c78f57',10)
mat('Natural oak','bf9163',10)
mat('Smoked oak','653f30',10)
mat('Black ash','302d2a',10)
mat('Enamel','f9f6ef',16,.16,.37)
mat('Graphite','34383b',16,.4,.45)
mat('Satin black','242626',16,.37,.36)
mat('Feet','171918',0)
mat('Felt','867f74',11)

PRICES = {  # As shown on the IKEA UK pages on 17/12/2026.
    'ash':'£149','ebony':'£149','tulip':'£169','oak':'£249','extend':'£249','cafe':'£129',
    'square':'£29','long':'£39','pine':'£129','stockholm':'£199','low':'£19','side':'£10',
    'tray':'£15','chair':'£50','stool':'£5','desk':'£79','arm':'£69','sage':'£499'}

def product(key, name, category, finish, w, d, h, slug, circular=False, price=None):
    layer = 'stock:' + key
    catalogue[layer] = dict(name=name, category=category, finish=finish, w=w/100,
        d=d/100, h=h/100, round=circular, url='https://www.ikea.com/gb/en/p/'+slug+'/')
    if price or key in PRICES: catalogue[layer]['price'] = price or PRICES[key]
    group(name+' | '+finish,layer)

def turned(m,profile,count=72):
    """Revolve a vertical profile of (height, radius) pairs with smooth shading."""
    for j,(lo,hi) in enumerate(zip(profile,profile[1:])):
        def normal(i):
            y,r=profile[max(0,i-1)]
            yy,rr=profile[min(len(profile)-1,i+1)]
            return unit((yy-y,r-rr))
        for k in range(count):
            points,normals=[],[]
            for i,t in [(j,k),(j+1,k),(j+1,k+1),(j,k+1)]:
                a=2*pi*t/count
                y,r=profile[i]
                u,v=normal(i)
                points.append((r*cos(a),y,r*sin(a)))
                normals.append((u*cos(a),v,u*sin(a)))
            face(m,points,normals)

def disc(m,r,y,t,edge=.005):
    # Thin rounded lip, planar top and bottom.
    cyl(m,0,0,y-t,y,r-edge,n=80)
    turned(m,[(y-t,r-edge-.0001),(y-t+.0004,r-edge*.45),
              (y-t+edge,r),(y-edge,r),(y-.0006,r-edge*.37),(y,r-edge-.0001)],80)

for key,m,finish,slug in [('ash','Ash veneer','Ash veneer','ash-veneer-40416498'),
                         ('ebony','Black ash','Black ash','black-ash-veneer-50416501')]:
    product(key,'LISABO','Dining',finish,105,105,74,'lisabo-table-'+slug,True)
    disc(m,.525,.74,.024,.008)
    for i in (-1,1):
        for j in (-1,1):
            a,b=.269*i,.269*j
            cyl(m,a,b,.686,.718,.044,.053)
            rod(m,(.337*i,.004,.337*j),(a,.7,b),.017,.032,24)
            cyl('Felt',.337*i,.337*j,0,.005,.015)
product('tulip','DOCKSTA','Dining','White pedestal',103,103,75,'docksta-table-white-white-s19324995',True)
disc('Enamel',.515,.75,.021,.005)
turned('Enamel',[(.002,.298),(.008,.3),(.014,.298),(.022,.281),(.033,.232),
    (.046,.183),(.064,.144),(.082,.12),(.108,.10),(.146,.083),(.202,.069),
    (.27,.059),(.35,.053),(.44,.053),(.52,.056),(.58,.064),(.625,.077),
    (.663,.102),(.689,.139),(.709,.206),(.717,.232),(.73,.235)])
cyl('Felt',0,0,0,.0025,.298,n=72)

for key,span,label in [('oak',80,'Oak · closed'),('extend',120,'Oak · extended')]:
    product(key,'TONSTAD','Dining',label,span,70,75,'tonstad-extendable-table-oak-veneer-10562504')
    w=span/100
    for side in (-1,1):
        box('Natural oak',side*(w/2-.20),.736,0,.399,.028,.70,.007)
        box('Natural oak',0,.683,side*.302,w-.09,.078,.027,.006)
        box('Natural oak',side*(w/2-.048),.683,0,.027,.078,.58,.006)
        for t in (-1,1):
            cyl('Natural oak',side*(w/2-.047),t*.303,.003,.724,.031,.033)
            cyl('Felt',side*(w/2-.047),t*.303,0,.003,.026)
    if span==120: box('Natural oak',0,.736,0,.398,.028,.70,.006)

product('cafe','STENSELE','Dining','Anthracite',70,70,75,'stensele-table-anthracite-anthracite-s79288230',True)
disc('Graphite',.35,.75,.023)
cyl('Graphite',0,0,.697,.728,.103,.126)
cyl('Graphite',0,0,.027,.706,.036)
for s in (-1,1):
    for t in (-1,1):
        rod('Graphite',(0,.061,0),(s*.215,.022,t*.215),.026,.015,16,.67)
        cyl('Feet',s*.215,t*.215,0,.021,.014)
    rod('Graphite',(s*.035,.64,0),(s*.088,.64,0),.005)
    cyl('Graphite',s*.088,0,.637,.66,.005)

for key,span,h,slug in [('square',67,73,'s59420400'),('long',110,75,'s29420393')]:
    product(key,'SANDSBERG','Dining','Black',span,67,h,'sandsberg-table-black-'+slug)
    w,y=span/100,h/100
    box('Black ash',0,y-.009,0,w,.018,.67,.003)
    for i in (-1,1):
        box('Satin black',0,y-.037,i*.296,w-.078,.038,.019,.003)
        box('Satin black',i*(w/2-.039),y-.037,0,.019,.038,.593,.003)
        for j in (-1,1):
            box('Satin black',i*(w/2-.04),(y-.018)/2,j*.295,.029,y-.018,.029,.004)
product('pine','PINNTORP','Dining','Pine & white',125,75,75,'pinntorp-table-light-brown-stained-white-stained-pine-30529467')
box('Honey pine',0,.738,0,1.25,.024,.75,.005)
for i in (-1,1):
    box('Joinery',0,.68,i*.309,1.12,.097,.022,.002)
    box('Joinery',i*.56,.68,0,.022,.097,.618,.002)
    for j in (-1,1): box('Joinery',i*.56,.363,j*.309,.055,.726,.055,.004)

product('stockholm','STOCKHOLM 2025','Coffee','Dark oak',90,90,38,'stockholm-2025-coffee-table-oak-veneer-dark-brown-50586555',True)
disc('Smoked oak',.45,.38,.033,.011)
for i in (-1,1):
    for j in (-1,1):
        cyl('Smoked oak',i*.256,j*.256,0,.351,.026,.03)
    box('Smoked oak',0,.319,i*.256,.515,.062,.032,.006)
    box('Smoked oak',i*.256,.319,0,.032,.062,.515,.006)
for key,w,category,slug in [('low',90,'Coffee','coffee-table-white-90449905'),
                            ('side',55,'Side','side-table-white-30449908')]:
    product(key,'LACK',category,'White',w,55,45,'lack-'+slug)
    x=w/100
    box('Joinery',0,.425,0,x,.05,.55,.0015)
    for i in (-1,1):
        for j in (-1,1):
            box('Joinery',i*(x/2-.027),.20,j*.248,.05,.40,.05,.0015)
    if w==90: box('Joinery',0,.125,0,.795,.014,.546,.002)

product('tray','GLADOM','Side','White tray',45,45,53,'gladom-tray-table-white-70337819',True)
cyl('Enamel',0,0,.481,.487,.223,n=64)
turned('Enamel',[(.482,.22),(.485,.224),(.524,.225),(.529,.224),(.530,.222),
                  (.528,.220),(.49,.22),(.486,.215)],64)
for i in (-1,1):
    for j in (-1,1):
        cyl('Enamel',i*.148,j*.148,0,.483,.009)
        rod('Enamel',(0,.016,0),(i*.148,.016,j*.148),.007)

product('chair','LISABO','Chairs','Ash chair',46,51,80,'lisabo-chair-ash-00457235')
# Scooped bent-ply seat. The edge rolls gently up at the sides of the saddle.
def saddle(x,z):
    return -.013*max(0,1-(x/.208)**2)**2*max(0,1-(z/.183)**2)**2
box('Ash veneer',0,.437,.042,.44,.029,.39,.012,padding=(1,saddle))
for s in (-1,1):
    rod('Ash veneer',(.208*s,.002,.237),(.168*s,.433,.195),.014,.021,18)
    rod('Ash veneer',(.210*s,.002,-.23),(.176*s,.432,-.153),.014,.024,18)
    rod('Ash veneer',(.176*s,.43,-.153),(.181*s,.75,-.22),.023,.016,18)
    box('Ash veneer',s*.17,.405,.018,.023,.04,.357,.006)
def backrest(t,top,front):
    # A thin, curved ash laminate. Keep the front and rear normals continuous.
    z=-.238+.064*t*t+(.011 if front else -.011)
    return (.23*t,(.8-.035*t**4 if top else .632-.008*t*t),z)
for j in range(32):
    l,r=j/16-1,(j+1)/16-1
    for side in (False,True):
        ts=[l,r,r,l]
        face('Ash veneer',[backrest(t,i>=2,side) for i,t in enumerate(ts)],
             [unit((-.557*t,0,1) if side else (.557*t,0,-1)) for t in ts],not side)
        face('Ash veneer',[backrest(t,side,i<2) for i,t in enumerate(ts)],flip=not side)
for t in (-1,1):
    face('Ash veneer',[backrest(t,i in (1,2),i<2) for i in range(4)],flip=t==1)

product('stool','MARIUS','Chairs','Black stool',40,40,45,'marius-stool-black-10135659',True)
disc('Satin black',.16,.45,.026)
for j in range(12):
    a=j*pi/6
    cyl('Feet',.101*cos(a),.101*sin(a),.45,.451,.012)
for x,z in [(1,0),(-1,0),(0,1),(0,-1)]:
    rod('Satin black',(x*.19,.003,z*.19),(x*.132,.432,z*.132),.009)
    cyl('Feet',x*.19,z*.19,0,.018,.01)

product('desk','MICKE','Desks','White',105,50,75,'micke-desk-white-80213074')
box('Enamel',0,.73,0,1.05,.04,.50,.003)
box('Enamel',-.515,.355,0,.02,.71,.499,.002)
box('Enamel',-.184,.355,0,.02,.71,.499,.002)
box('Enamel',-.351,.286,.235,.307,.529,.022,.004)
box('Trim',-.35,.35,-.22,.32,.69,.02)
for x,w in [(-.35,.309),(.17,.675)]:
    box('Shadow',x,.633,.218,w,.135,.015)
    box('Enamel',x,.619,.235,w,.11,.022,.003)
box('Trim',.156,.588,-.187,.66,.205,.02)
for z in (-.227,.227):box('Enamel',.507,.355,z,.026,.71,.026,.003)
box('Enamel',.507,.015,0,.026,.03,.478,.003)
cyl('Shadow',.421,-.179,.75,.751,.034)

mat('Gunnared','949a7d',11)
mat('Tresund','dccdbb',11)
product('arm','POÄNG','Armchairs','Birch & beige',68,82,100,'poaeng-armchair-birch-veneer-knisa-light-beige-s99240789')
for s in (-1,1):
    x=s*.305
    path=[(-.369,.013),(.213,.013),(.264,.02),(.294,.036),(.312,.059),(.32,.087),
          (.328,.459),(.32,.498),(.292,.524),(.26,.533),(-.104,.574)]
    for (z1,y1),(z2,y2) in zip(path,path[1:]):
        from math import atan2,hypot
        box('Ash veneer',x,(y1+y2)/2,(z1+z2)/2,.07,.026,hypot(y2-y1,z2-z1)+.005,.005,atan2(y1-y2,z2-z1))
    box('Ash veneer',s*.279,.316,.11,.032,.05,.554,.006,-.135)
    box('Ash veneer',s*.279,.618,-.245,.032,.69,.036,.007,-.378)
    rod('Satin black',(s*.326,.533,.25),(s*.34,.533,.25),.009)
box('Ash veneer',0,.074,-.282,.56,.052,.026,.005)
box('Ash veneer',0,.282,-.126,.55,.06,.025,.007)
box('Linen',0,.356,.135,.56,.082,.52,.033,-.10)
for y,z,h in [(.394,-.121,.207),(.609,-.199,.26),(.802,-.279,.174)]:
    box('Linen',0,y,z,.56,h,.078,.038,-.378)
box('Tresund',0,.914,-.305,.559,.152,.119,.049,-.378)

product('kivik','KIVIK','Sofas','Tresund beige',190,95,83,'kivik-2-seat-sofa-tresund-light-beige-s69482826')
for s in (-1,1):
    for t in (-1,1):cyl('Feet',s*.85,t*.393,0,.055,.041)
    box('Tresund',s*.825,.258,0,.25,.451,.95,.035)
    upholstery('Tresund',s*.35,.364,.1,.695,.172,.74,.06)
    upholstery('Tresund',s*.35,.595,-.234,.696,.45,.214,.082,-.16,back=True)
box('Tresund',0,.17,0,1.4,.258,.947,.031)
box('Tresund',0,.483,-.403,1.4,.531,.144,.042)
product('sage','LANDSKRONA','Sofas','Gunnared green',164,89,78,'landskrona-2-seat-sofa-gunnared-light-green-wood-s99270291')
box('Gunnared',0,.218,0,1.64,.148,.89,.03)
box('Gunnared',0,.491,-.376,1.64,.396,.137,.036)
for s in (-1,1):
    for t in (-1,1):cyl('Natural oak',s*.737,t*.368,0,.155,.021,.03)
    # The arm has separate front and side panels sewn over foam.
    box('Gunnared',s*.76,.443,.036,.12,.394,.81,.026)
    for sign in (-1,1):
        seam=[]
        for i,(sy,sz) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
            for k in range(7):
                a=(i+k/6)*pi/2
                seam.append((s*.76+sign*.054,.443+sy*.171+.017*cos(a),.036+sz*.379+.017*sin(a)))
        welt('Gunnared',seam,.0021)
    upholstery('Gunnared',s*.35,.358,.083,.696,.164,.716,.052,rows=(-.15,.04,.213))
    upholstery('Gunnared',s*.35,.59,-.254,.695,.37,.18,.052,-.13,back=True,rows=(-.062,.058))
