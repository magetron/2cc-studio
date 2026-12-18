"""Movable storage, plus wall-mounted cabinets for the shower room.
All dimensions are metres here. The catalogue keeps the original IKEA UK cm values.
"""
import json
from pathlib import Path
from math import pi
from geometry import box, block, mat, rod, cyl, face
from catalogue import product, catalogue
from joinery import finger_pull, knob
import bathroom

records = json.loads((Path(__file__).resolve().parent.parent/'research/ikea-storage.json').read_text(encoding='utf8'))
mat('Steel white', 'e8e8e1', 16, .3, .46)
mat('Poppy', 'ac342b', 16, .32, .36)
mat('Oat', 'd6c9b6', 16)
mat('Display glass', 'c9e1de', 15, .12, .12)
mat('Inset', '655f54')
mat('Wicker', 'b79162', 11)
mat('Book clay', 'a95f43', 11)
mat('Book sage', '66857b', 11)


def frame(m,w,d,y,h,t=.018,back=True):
    # Open cabinet, origin at centre of back edge, facing +z.
    for s in (-1,1):
        box(m,s*(w-t)/2,y+h/2,d/2,t,h,d,.0015)
    for level in (y+t/2,y+h-t/2):
        box(m,0,level,d/2,w-2*t,t,d,.0015)
    if back:
        box(m,0,y+h/2,.003,w-2*t,h-2*t,.006)


def plinth(m,w,d,h):
    box(m,0,h/2,d/2,w-.036,h,d-.05,.002)


def feet(m,w,d,h,wheels=False):
    for s in (-1,1):
        for t in (-1,1):
            x=s*(w/2-.042)
            z=d/2+t*(d/2-.042)
            if wheels:
                rod('Feet',(x-.012,.021,z),(x+.012,.021,z),.021,count=12)
                cyl('Steel',x,z,.03,h,.008,n=8)
            else:
                box(m,x,h/2,z,.041,h,.041,.002)


def pull(style,x,y,z):
    if style=='knob':
        knob(x,y,z)
    elif style=='bar':
        for s in (-1,1):
            box('Graphite',x+s*.056,y,z+.008,.009,.011,.018)
        box('Graphite',x,y,z+.019,.132,.012,.012,.002)
    elif style=='slot':
        box('Inset',x,y,z+.001,.101,.019,.003,.001)
    elif style=='rail':
        box('Steel',x,y,z+.008,.012,.164,.018,.003)


def doors(m,w,d,lo,hi,n=2,style='slab',handle='knob',centre=0):
    cw=w/n
    z=d-.021
    h=hi-lo-.005
    for i in range(n):
        x=centre-w/2+cw*(i+.5)
        y=(lo+hi)/2
        side=1 if i%2==0 else -1
        if style in ('glass','panel','framed'):
            r=.025 if style=='glass' else .052
            for s in (-1,1):
                box(m,x+s*(cw-r-.005)/2,y,z-.01,r,h,.02,.002)
                box(m,x,y+s*(h-r)/2,z-.01,cw-r*2-.005,r,.02,.002)
            base=lo+r
            if style=='panel':
                base=y-.05
                box(m,x,(base+lo+r)/2,z-.013,cw-r*2-.005,base-lo-r,.01)
                box(m,x,base,z-.01,cw-r*2-.005,r,.02,.002)
            if style=='framed':
                box(m,x,y,z-.013,cw-r*2-.005,h-2*r,.01)
            else:
                pane(x,base,hi-r,z-.011,cw-2*r)
        else:
            if style=='sliding':
                z=d-.023-.021*(i%2)
            box(m,x,y,z-.009,cw-.005,h,.018,.002)
        hx=x+side*(cw/2-(.016 if style=='glass' else .039))
        if style=='sliding':hx=x-side*(cw/2-.039)
        pull(handle,hx,min(1.06,hi-.122) if hi>1.45 else hi-.105,z)


def pane(x,y0,y1,z,w):
    face('Display glass',[(x-w/2,y0,z),(x+w/2,y0,z),(x+w/2,y1,z),(x-w/2,y1,z)])


def drawers(m,w,d,lo,hi,rows,cols=1,handle='slot',centre=0):
    pitch=(hi-lo)/rows
    for i in range(cols):
        x=centre+(i+.5-cols/2)*w/cols
        for j in range(rows):
            y=lo+pitch*(j+.5)
            if handle=='slot':
                finger_pull(m,x,y,d-.021,w/cols-.006,pitch-.006)
            else:
                box(m,x,y,d-.03,w/cols-.006,pitch-.006,.018,.002)
                pull(handle,x,y+(.0 if handle=='bar' else pitch/2-.019),d-.021)


def books(x,y,z,n=4):
    colours=['Book sage','Linen','Dark stain','Book clay','Wicker']
    for j in range(n):
        h=.159+.014*((3*j+n)%5)
        u=x+j*.034
        m=colours[j%5]
        box('Chalk',u,y+h/2,z,.028,h-.005,.14)
        for s in (-1,1):box(m,u+s*.015,y+h/2,z,.002,h,.146)
        box(m,u,y+h/2,z+.072,.032,h,.007,.003)
        for t in (.021,h-.021):box('Brass',u,y+t,z+.076,.026,.002,.001)
        for k in range(3):box('Chalk',u,y+h-.043-k*.005,z+.076,.022-k*.004,.002,.001)


def bookcase(key,m,w,d,h):
    base=.065 if key!='baggebo50' else .025
    depth=d-.042 if key=='oxberg' else d
    plinth(m,w,d,base)
    frame(m,w,depth,base,h-base)
    count=5 if key=='baggebo50' else 6
    for i in range(1,count):
        y=base+(h-base)*i/count
        box(m,0,y,depth/2,w-.036,.018,depth-.016,.001)
        if i in (1,3):
            books(-w/2+.053,y+.009,depth-.115,5)
        if i==4 and w>.6:
            for j in range(2):
                cyl('Book sage',w*.27-.11*j,depth/2,y+.009,y+.17-.046*j,.048,.029,16)
    # Recessed pins along the sides hold the adjustable shelves.
    for s in (-1,1):
        for z in (.042,depth-.043):
            for j in range(19):
                x=s*(w/2-.018)
                y=.188+.092*j
                if y<h-.09:rod('Inset',(x,y,z),(x-.001*s,y,z),.0026,count=8)
    if key=='oxberg':
        doors(m,w,d,base,h,2,'panel')
    if key=='hemnesbook':
        box('Light brown',0,h-.016,d/2,w+.016,.032,d+.015,.002)
        for s in (-1,1):
            box(m,s*(w-.042)/2,h/2,d-.014,.042,h,.03,.002)


def cubes(key,m,w,d,h):
    nx,ny=int(key[4]),int(key[5])
    t=.037
    frame(m,w,d,0,h,t,False)
    sx,sy=(w-2*t+.015)/nx,(h-2*t+.015)/ny
    for i in range(1,nx):
        box(m,(i-nx/2)*sx,h/2,d/2,.015,h-2*t,d-.003)
    for j in range(1,ny):
        box(m,0,(j-ny/2)*sy,d/2,w-2*t,.015,d-.003)
    for i in range(nx):
        x=(i+.5-nx/2)*sx
        if key in ('cube43','cube22door'):
            doors(m,sx-.017,d,t+.003,t+sy-.018,1,centre=x)
        elif i==0:
            books(x-.12,t,d-.122,5)
        if i==nx-1 and ny>=3:
            for sign in (-1,1):
                box('Wicker',x+sign*.142,t+sy+.131,d/2,.012,.262,.319,.004)
                box('Wicker',x,t+sy+.131,d/2+sign*.155,.291,.26,.012,.004)
                box('Light brown',x,t+sy+.257,d/2+sign*.155,.298,.014,.016,.005)
            box('Dark stain',x,t+sy+.191,d/2+.161,.08,.022,.003,.001)


def cupboard(key,m,w,d,h):
    glass=key in ('bagglass','milsbo','blaliden','brimglass','havglass')
    glazed=key in ('bagglass','milsbo','blaliden')
    hauga=key.startswith('hauga')
    high=key in ('havglass','haugahigh')
    legs=key.startswith('besta') or key in ('tonboard','milsbo','bagglass','blaliden')
    base=.1 if legs else .08 if key.startswith('metod') else .06
    if key.startswith(('ivar','eket','enhet','alex')): base=.015
    depth=d-.043
    if legs:feet(m,w,d,base)
    else:plinth(m,w,d,base)
    if glazed:
        for s in (-1,1):
            x=s*(w-.017)/2
            for z in (.012,depth-.008):box(m,x,(base+h)/2,z,.017,h-base,.017)
            face('Display glass',[(x,base,0),(x,h,0),(x,h,depth),(x,base,depth)])
        for y in (base,h-.01):box(m,0,y,depth/2,w,.02,depth,.002)
        pane(0,base,h,0,w-.017)
        if key=='blaliden':box('Soft white',0,h-.023,d/2,.26,.012,.03)
    else:
        frame(m,w,depth,base,h-base)
    if key in ('havsta','havglass','tonboard'):
        box(m,0,h-.014,d/2,w+.012,.028,d,.003)
    if high or hauga:
        mid=.89 if not hauga else .94
        box(m,0,mid,d/2,w,.022,d,.002)
        doors(m,w,d,base,mid,2,'framed' if not hauga else 'slab')
        if key=='havglass':doors(m,w,d,mid+.012,h,2,'glass')
        for i in range(1,4 if high else 1):
            y=mid+(h-mid)*i/4
            box(m,0,y,depth/2,w-.036,.018,depth-.008)
            if i==1:books(-w/2+.06,y+.009,depth*.59)
        if hauga:
            for s in (-1,1):box(m,s*(w-.018)/2,h-.026,d/2,.018,.052,d)
            box(m,0,h-.063,d/2,w,.021,d)
    elif glass:
        count=3 if h<1.3 else 4
        for j in range(1,count):
            y=base+(h-base)*j/count
            box('Frosted',0,y,depth/2,w-.035,.009,depth-.015)
            if j==1:books(-w/2+.054,y+.005,depth*.54,3)
        doors(m,w,d,base,h,1 if w<.5 else 2,'glass','rail' if h>1.35 else 'knob')
    elif key=='alexdoor':
        finger_pull(m,0,(h+base)/2,d-.01,w-.026,h-base-.032,True)
    elif key in ('vihals','tonboard','bestadraw'):
        n=3 if key=='vihals' else 2
        cut=h-.21
        doors(m,w,d,base,cut,n,handle=None if key=='bestadraw' else 'knob')
        drawers(m,w,d,cut,h,1,2,None if key=='bestadraw' else 'bar')
    else:
        n=1 if key in ('metod1','enhettall','alexdoor') else 3 if key=='besta180' else 2
        pulls={'havsta':'knob','brimcab':'bar','alexdoor':'slot','enhettall':'rail'}
        doors('Boaxel oak' if key=='besta180' else m,w,d,base,h,n,
              'framed' if key=='havsta' else 'slab',pulls.get(key))

def wardrobe(key,m,w,d,h):
    frame(m,w,d-.062,.054,h-.054)
    plinth(m,w,d,.054)
    if key=='platsa':
        doors(m,1.2,d,.054,h,centre=-.3)
        drawers(m,.6,d,.054,.45,2,centre=.6)
        box(m,.3,h/2,(d-.05)/2,.02,h,d-.05)
        for i in range(3):box(m,.6,.46+i*.25,(d-.05)/2,.56,.019,d-.05)
        books(.38,.72,.32,5)
        return
    n={'gursken':1,'klepp3':3,'pax150':3,'pax200':4}.get(key,2)
    sliding=key in ('kleppslide','rakkestad')
    doors(m,w,d,.054,h,n,'sliding' if sliding else 'slab',None if key.startswith('pax') else 'rail')


def rack(key,m,w,d,h):
    trolley=key=='raskog'
    base=.09 if trolley else .033
    if trolley:feet(m,w,d,base,True)
    t=.034 if key in ('ivarshelf','bror') else .016
    for s in (-1,1):
        x=s*(w-t)/2
        for z in (t/2,d-t/2):
            if key in ('omar','raskog'):
                cyl(m,x,z,base if trolley else 0,h,.009,n=12)
            else:
                box(m,x,h/2,z,t,h,t)
    n={'mackapar':2,'jonaxel':5,'omar':3,'raskog':3,'bror':5,'ivarshelf':5,'enhetframe':5}.get(key,4)
    if key=='ivarshelf':
        for s in (-1,1):rod('Steel',(-s*w/2,.1,.01),(s*w/2,1.04,.01),.003,count=6)
        for s in (-1,1):box(m,s*(w/2-.067),1.36,d/2,.021,.414,d)
    bucket=key in ('raskog','jonaxel')
    for i in range(n):
        y=base+(h-base-(.123 if bucket else .024))*i/(n-1)
        if key in ('omar','mackapar'):
            for j in range(18):box(m,w*((j+.5)/18-.5),y,d/2,.006,.008,d)
            for z in (.012,d-.012):box(m,0,y-.009,z,w,.021,.015)
        else:
            box(m,0,y,d/2,w-.009,.017,d-.009,.002)
            if bucket:
                for s in (-1,1):
                    box(m,s*(w/2-.035),y+.054,d/2,.009,.108,d-.052)
                    z=d/2+s*(d/2-.027)
                    if trolley:box(m,0,y+.054,z,w-.064,.108,.01,.003)
                    else:
                        for j in range(14):box(m,(w-.067)*(j/13-.5),y+.054,z,.005,.11,.004)
                    box(m,0,y+.109,z,w-.052,.008,.011,.002)
            elif key in ('bror','hyllis'):
                for z in (.009,d-.009):box(m,0,y-.014,z,w,.028,.01)


def small(key,m,w,d,h):
    if key=='knagglig':
        box(m,0,.008,d/2,w,.016,d)
        for s in (-1,1):
            for t in (-1,1):box(m,s*(w/2-.025),h/2,d/2+t*(d/2-.025),.025,h,.025)
            for j in range(3):
                box(m,0,.05+j*.082,d/2+s*(d/2-.007),w,.072,.014,.001)
                box(m,s*(w/2-.007),.05+j*.082,d/2,.014,.072,d-.03,.001)
    elif key=='trofast':
        frame(m,w,d,0,h,.023,False)
        for s in (-1,1):box(m,s*.148,h/2,d/2,.021,h,d)
        for i in range(3):
            for j in range(2):
                x=(i-1)*.296
                box('Enamel',x,.143+j*.226,d/2,.245,.195,d-.049,.012)
                box('Trim',x,.235+j*.226,d/2,.278,.016,d-.022,.004)
    else:
        for s in (-1,1):
            box(m,s*(w/2-.006),h/2,d/2,.012,h,d,.002)
            box(m,0,h/2,d/2+s*(d/2-.006),w-.024,h,.012,.002)
        box(m,0,.006,d/2,w-.021,.012,d-.021)
        if key!='drona':box(m,0,h-.011,d/2,w+.008,.023,d+.008,.004)
        pull('slot',0,h-.05,d)


def draw(row):
    key,cat,m=row['id'],row['category'],row['material']
    w,d,h=[row[k+'_cm']/100 for k in 'wdh']
    slug=row['url'].split('/')[-2]
    if cat=='Bathroom':
        label=f"{row['w_cm']:g} × {row['d_cm']:g} × {row['h_cm']:g} cm · {row['finish']}"
        bathroom.variant('unit',key,row['name'],label,slug)
        bathroom.options['unit'][-1]['price']=row['price']
        bathroom.part(at=(bathroom.T,bathroom.Z),turn=pi)
        y=1.23 if h>.8 else 1.31
        if key in ('enhet40','enhet60'):
            for s in (-1,1):
                for z in (.008,d-.008):box(m,s*(w/2-.008),y+h/2,z,.016,h,.016)
        else:frame(m,w,d,y,h)
        if key.startswith('enhet'):
            for i in range(4):box(m,0,y+.012+(h-.024)*i/3,d/2,w-.016,.018,d-.002)
            for i in range(3):bathroom.jar(.088*i-.086,d/2,y+.264,.11+.018*i,.028)
        else:
            box(m,0,y+h/2,d-.01,w-.005,h-.005,.02,.003)
            pull('rail',w/2-.04,y+.162,d)
        return
    ident='st-'+key
    product(ident,row['name'],cat,row['finish'],row['w_cm'],row['d_cm'],row['h_cm'],slug,price=row['price'])
    catalogue['stock:'+ident]['storage']=True
    if cat=='Bookcases':bookcase(key,m,w,d,h)
    elif cat=='Cubes':cubes(key,m,w,d,h)
    elif cat=='Wardrobes':wardrobe(key,m,w,d,h)
    elif cat=='Shelving' or key=='mackapar':rack(key,m,w,d,h)
    elif cat=='Boxes':small(key,m,w,d,h)
    elif key in ('trotten75','trotten110'):
        frame(m,w,d-.06,.067,h-.067)
        feet(m,w,d,.067)
        doors(m,w,d,.067,h,2,'sliding','rail')
    elif cat=='Drawers' or key in ('alex5','helmer') or cat=='Shoe storage':
        base=.084 if key.startswith('stall') else .012 if key in ('eketdraw','trones') else .056
        if key=='helmer' or key.startswith('stall'):feet(m,w,d,base,key=='helmer')
        else:plinth(m,w,d,base)
        frame(m,w,d-.04,base,h-base)
        n={'alex5':5,'helmer':6,'stork5':5,'stork3':3,'vihals6':3,'stall3':3,'trones':1}.get(key,2)
        cols=2 if key in ('stall4','vihals6') else 1
        if key=='alex5':
            # Two shallow top drawers over three deeper drawers.
            split=base+.006+(h-base-.022)*.31
            drawers(m,w,d,base+.006,split,2)
            drawers(m,w,d,split,h-.016,3)
        else:
            drawers(m,w,d,base+.006,h-.016,n,cols,'bar' if key=='helmer' else None if key=='eketdraw' else 'slot')
    else:cupboard(key,m,w,d,h)


for record in records:
    draw(record)
# Keep the empty option last in the shower panel.
units=bathroom.options['unit']
units.append(units.pop(next(i for i,o in enumerate(units) if o['key']=='off')))
