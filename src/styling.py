"""Optional styling. Each group follows its host furniture, including in an export."""
from geometry import mat, group, cyl, box, rod, face, sin, cos, pi
from catalogue import catalogue, turned
mat('Stoneware','d2b294',6)
mat('Flax','d0ad84',11)
mat('Paprika','ac502e',11)
mat('Fine stripe','e9dbbf',17)
mat('Eucalyptus','728462')
mat('Botanical','345648')
mat('Clay book','bf5e39')

def foliage(x,z,y,scale=1):
    for i in range(6):
        a=i*2.4
        dx,dz=.12*cos(a)*scale,.12*sin(a)*scale
        h=(.2+.038*(i%3))*scale
        rod('Botanical',(x,y,z),(x+dx,y+h,z+dz),.0026*scale,.001*scale,7)
        for j in range(3,9):
            t=j/8
            p=(x+t*dx,y+h*t,z+t*dz)
            u=a+(1 if j%2==0 else -1)*.84
            q=(p[0]+.05*cos(u)*scale,p[1]+.032*scale,p[2]+.05*sin(u)*scale)
            rod('Botanical' if (i+j)%3==0 else 'Eucalyptus',p,q,.002*scale,.018*scale,7,.3)
            rod('Botanical' if (i+j)%3==0 else 'Eucalyptus',q,
                (q[0]+.035*cos(u)*scale,q[1]+.016*scale,q[2]+.035*sin(u)*scale),.018*scale,.0007*scale,7,.3)

def books(y):
    for m,x,z,w,d,t in [('Blue ink',-.095,.07,.254,.176,.036),('Clay book',-.108,.055,.232,.162,.029),
                         ('Linen',-.094,.071,.21,.152,.018)]:
        box(m,x,y+t/2,z,w,t,d,.002)
        box('Chalk',x+.002,y+t/2,z+.003,w-.006,t-.005,d-.003,.002)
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
            cyl('Ceramic',x,z,y+.008,y+.078,.037,.042)
            cyl('Shadow',x,z,y+.078,y+.079,.037)
            rod('Ceramic',(x+.04,y+.06,z),(x+.062,y+.054,z),.006)
            rod('Ceramic',(x+.062,y+.054,z),(x+.055,y+.026,z),.006)
            rod('Ceramic',(x+.055,y+.026,z),(x+.036,y+.023,z),.006)
    if typ=='Coffee':
        books(y)
        cyl('Stoneware',.14,-.05,y,y+.065,.11,.131)
        cyl('Shadow',.14,-.05,y+.065,y+.066,.121)
        for i in range(5):
            x,z=.14+.068*cos(i*2*pi/5),-.05+.068*sin(i*2*pi/5)
            cyl('Honey pine',x,z,y+.066,y+.099,.017,.035)
            cyl('Honey pine',x,z,y+.099,y+.128,.035,.016)
    if typ=='Sofas':
        for s,m in [(-1,'Paprika'),(1,'Fine stripe')]:
            box(m,.49*s,.573,-.034,.343,.348,.165,.081,-.32)
            if s==1:box('Linen',.308,.532,.084,.326,.238,.147,.065,-.29)
