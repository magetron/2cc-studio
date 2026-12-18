"""Optional styling. Each group follows its host furniture, including in an export."""
from geometry import leaf, pillow, mat, group, cyl, box, rod, face, sin, cos, pi
from catalogue import catalogue, turned
mat('Stoneware','d2b294',6)
mat('Flax','d0ad84',11)
mat('Paprika','ac502e',11)
mat('Fine stripe','e9dbbf',17)
mat('Eucalyptus','849051')
mat('Botanical','345648')
mat('Clay book','bf5e39')
mat('Braeburn','b34425',23)
mat('Clementine','eb912b',23)
mat('Coffee','503329',9)
mat('Glazed porcelain','f7f2eb',22)

def dress_cabinets():
    """Optional objects above the measured cabinet tops, excluded from sizes."""
    for key in ('stork3','stork5','vihals6','ivar30'):
        spec=catalogue['stock:st-'+key]
        y=spec['h']
        name,layer='Styling | '+spec['name'],'dress:st-'+key
        if key!='stork5':
            # A few bound books at one end and a stoneware vase at the other.
            group(name,layer,(-spec['w']*.25+.10,-.058),-.079)
            books(y)
            group(name,layer,(spec['w']*.235,-.015))
            turned('Stoneware',[(y+u,r) for u,r in [
                (0,.055),(.006,.061),(.041,.077),(.092,.074),(.124,.062),
                (.148,.035),(.171,.031),(.178,.033),(.178,.026),(.146,.026)]],36)
            cyl('Shadow',0,0,y+.147,y+.149,.026)
            foliage(0,0,y+.149,.73 if key=='stork3' else .92)
        if key in ('vihals6','stork5'):
            # Small brass-rimmed tray, perfume bottle and a lidded cosmetic jar.
            group(name,layer,(0,.016))
            cyl('Natural oak',0,0,y,y+.012,.112,.12,48)
            turned('Brass',[(y+.012,.12),(y+.021,.119),(y+.021,.115),(y+.012,.115)],48)
            box('Stoneware',-.04,y+.058,-.023,.056,.092,.046,.009)
            cyl('Brass',-.04,-.023,y+.104,y+.113,.012)
            cyl('Ink',-.04,-.023,y+.113,y+.137,.017)
            cyl('Glazed porcelain',.035,.031,y+.012,y+.052,.038,.04,36)
            cyl('Brass',.035,.031,y+.052,y+.065,.041,.04,36)

def foliage(x,z,y,scale=1):
    for i in range(8):
        a=i*2.4
        spread=(.079+.035*(i%4))*scale
        h=(.352-.046*(i%4)+.015*sin(i))*scale
        def stem(t):
            r=spread*t**1.43
            return (x+r*cos(a),y+h*t+.017*sin(3*t),z+r*sin(a))
        for j in range(1,10):
            t=j/9
            rod('Botanical',stem(t-1/9),stem(t),(.0024-.0014*t)*scale,count=6)
            if j<3:continue
            u=a+(-1 if j%2 else 1)*(.98+.21*sin(i+j))
            length=(.085-.029*t+.01*cos(i-j))*scale
            leaf('Botanical' if (i+j)%3==0 else 'Eucalyptus',*stem(t),u,
                 length,.0098*scale,(.033+.023*cos(j-i))*scale,.011*scale)

def books(y):
    for m,x,z,w,d,t in [('Blue ink',-.095,.07,.254,.176,.036),('Clay book',-.108,.055,.232,.162,.029),
                         ('Linen',-.094,.071,.21,.152,.018)]:
        for v in (y+.00125,y+t-.00125):box(m,x,v,z,w,.0025,d,.001)
        box(m,x,y+t/2,z-d/2+.003,w,t,.006,.002)
        box('Chalk',x+.002,y+t/2,z+.002,w-.009,t-.005,d-.009,.002)
        box('Brass',x,y+t/2,z-d/2,.079,.004,.002)
        y+=t

for key,it in catalogue.items():
    typ=it['category']
    if typ not in ('Dining','Coffee') and key not in ('stock:sage','stock:kivik'):continue
    y=it['h']
    group('Styling | '+it['name'],key.replace('stock:','dress:'))
    if typ=='Dining':
        cyl('Stoneware',0,0,y,y+.011,.056,.061)
        turned('Stoneware',[(y+r,s) for r,s in [(.006,.06),(.013,.064),(.04,.073),(.069,.072),
                     (.092,.063),(.109,.046),(.126,.034),(.161,.031),(.164,.028),(.163,.025),(.121,.026)]],40)
        cyl('Shadow',0,0,y+.123,y+.129,.025)
        foliage(0,0,y+.127,.85)
        for x,z in [(-.185,.07),(.172,-.045)]:
            cyl('Natural oak',x,z,y,y+.008,.054)
            group('Styling | '+it['name'],key.replace('stock:','dress:'),(x,z))
            turned('Glazed porcelain',[(y+h,r) for h,r in [(.008,.025),(.011,.032),(.022,.037),
                    (.072,.042),(.078,.041),(.079,.039),(.076,.037),(.054,.035)]],28)
            cyl('Coffee',0,0,y+.057,y+.068,.037)
            def handle(t):return .036+.028*sin(t),y+.043+.022*cos(t),0
            for j in range(14):
                rod('Glazed porcelain',handle(j*pi/14),handle((j+1)*pi/14),.004,count=9)
            group('Styling | '+it['name'],key.replace('stock:','dress:'))
    if typ=='Coffee':
        books(y)
        group('Styling | '+it['name'],key.replace('stock:','dress:'),(.14,-.05))
        turned('Stoneware',[(y+h,r) for h,r in [(0,.063),(.008,.069),(.024,.099),
               (.053,.123),(.073,.13),(.077,.13),(.078,.125),(.056,.116),(.031,.09),(.017,.05)]],40)
        cyl('Stoneware',0,0,y+.009,y+.018,.052)
        for i in range(5):
            x,z=.064*cos(i*2*pi/5),.064*sin(i*2*pi/5)
            group('Styling | '+it['name'],key.replace('stock:','dress:'),(.14+x,-.05+z))
            top=y+.07+.008*(i%2)
            if i%2:
                turned('Clementine',[(top+.031*sin(j*.261),.001+.036*cos(j*.261)) for j in range(-6,7)],24)
            else:
                turned('Braeburn',[(top+h,r) for h,r in [(-.032,.001),(-.034,.012),(-.03,.019),(-.018,.028),
                    (.001,.035),(.016,.036),(.028,.031),(.035,.021),(.036,.013),(.029,.002)]],28)
                rod('Botanical',(0,top+.024,0),(.007,top+.043,-.004),.0018,count=8)
                if i==2:leaf('Leaf',.004,top+.039,0,1.3,.033,.009,.005,.004)
    if typ=='Sofas':
        for s,m in [(-1,'Paprika'),(1,'Fine stripe')]:
            pillow(m,(.50 if s==-1 else .474)*s,.601,-.036,.421,.414,.193,-.35,.19*s)
            if s==1:pillow('Linen',.313,.554,.112,.419,.278,.166,-.29,-.155)
