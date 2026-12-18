"""More movable IKEA UK pieces for each room. Sizes, names, prices and links come from the
IKEA UK product pages read on 17/12/2026 (see research/). Each model is scaled by build.py to
the published external size; shapes, joinery and colours are approximations.
Front faces +z, the floor is y = 0, and the footprint is centred on the origin.
"""
from math import cos, sin, pi
from geometry import bedlinen, pillow, mat, box, block, rod, cyl, group
from catalogue import product, disc, catalogue
from softgoods import pad, ektorp, strandmon, friheten
from geometry import welt, sheet, unit, cross, diff
from joinery import knob, adils, finger_pull

mat('Knisa grey', '5c5e60', 11)
mat('Hakebo', '7f896f', 11)
mat('Nordvalla', '56585b', 11)
mat('Kilanda', 'dacfbb', 11)
mat('Faringe', 'bab9b5', 11)
mat('Vissle dark', '505355', 11)
mat('Murum', 'cfc1a9', 11)
mat('Mesh', '2c2d2f', 11)
mat('Dark stain', '4b3527', 10)
mat('White stain', 'e9e3d6', 10)
mat('Light brown', 'b38c62', 10)
mat('Grey-green stain', '7d8a79', 10)
mat('Pine', 'd9b682', 10)
mat('Frosted', 'dfe5e3', 16, .05, .3)
mat('Stoense', 'e4ddcf', 12)
mat('Arende', 'f0ece2', 12)
mat('Jute', 'c3a57b', 12)

def legs(m, w, d, h, r, inset=.04, s=None, y=0):
    for i in (-1, 1):
        for j in (-1, 1):
            cyl(m, i*(w/2-inset), j*(d/2-inset), y, y+h, r, s or r, 16)

mat('Heathered wool','758687',11)

def bedding(W, D, top, head_z):
    box('Chalk', 0, top-.1, head_z+D/2, W, .2, D, .05)
    bedlinen('Linen', W+.074, head_z+D*.261, head_z+D*.992, top+.067, .202, .062)
    bedlinen('Chalk', W+.078, head_z+D*.29, head_z+D*.41, top+.096, .122, .074, compact=True)
    for s in (-1, 1):
        pillow('Chalk',s*W*.24,top+.077,head_z+.27,W*.47,.42,.176,1.38,.022*s)

# ---------------------------------------------------------------- beds (head at -z)
def bed(m, w, d, head, foot, under, style):
    W, D = w/100, d/100
    soft = style == 'soft'
    r = .035 if soft else .004
    if style=='slats':
        # Open pine headboard, including the sides visible through the gaps.
        for s in (-1,1):
            box(m,s*(W/2-.032),head/2,-D/2+.031,.064,head,.062,.003)
        for y in (head-.039,head-.426):
            box(m,0,y,-D/2+.029,W-.127,.077,.035,.003)
    elif style=='legs':
        box(m,0,(head+under)/2,-D/2+.032,W,head-under,.058,.012)
        box(m,0,head-.018,-D/2+.039,W,.036,.076,.012)
        for s in (-1,1):
            box(m,s*(W/2-.023),(head+under)/2,-D/2+.062,.046,head-under-.036,.019,.007)
    elif soft:
        pad(m,0,(head+under)/2,-D/2+.04,W,head-under,.079,back=True)
    else:
        box(m,0,head/2,-D/2+.035,W,head,.04,r)
    ground=0 if style in ('panel','lift') else under
    box(m,0,(foot+ground)/2,D/2-.025,W,foot-ground,.05 if soft else .03,min(r,.024))
    for s in (-1, 1):
        if style=='lift':
            # Closed MALM ottoman. Full-depth side panels and a recessed base.
            box(m,s*(W/2-.024),foot/2+.009,.012,.046,foot-.018,D-.088,.003)
        else:
            box(m, s*(W/2-.03), under+.07, .02, .06 if soft else .03, .14, D-.08, r*.8)
    if style=='lift':
        box(m,0,.026,0,W-.06,.052,D-.105,.002)
        box('Shadow',0,foot-.024,0,W-.092,.027,D-.098,.003)
        # A folded webbing pull over the centre of the foot rail.
        for side in (-1,1):
            box('Mesh',side*.034,foot+.006,D/2-.032,.019,.006,.061,.002)
            box('Mesh',side*.034,foot-.038,D/2-.004,.019,.088,.007,.003)
        box('Mesh',0,foot-.081,D/2-.004,.086,.018,.007,.003)
    if style == 'slats':
        for i in range(9):
            box(m,-W/2+.15+i*(W-.3)/8,head-.233,-D/2+.029,.082,.31,.023,.002)
    if style == 'grooves':
        for i in range(1, 12):
            box('Shadow', -W/2+i*W/12, head*.6, -D/2+.056, .004, head*.6, .002)
    if soft:
        legs('Feet',W,D,under,.024,.099)
    if style in ('legs','grooves','slats'):
        for i in (-1,1):
            for j in (-1,1):
                x,z=i*(W/2-.04),j*(D/2-.043)
                if style=='legs':cyl(m,x,z,0,under+.016,.021,.028)
                elif j>0 or style!='slats':box(m,x,under*.51,z,.059,under*1.02,.061,.004)
                for y in (under+.044,under+.108):
                    rod('Nickel',(x-i*.01,y,z),(x-i*.011,y,z),.005,count=12)
    if style=='lift':
        bedding(1.50,2,under+.34,-.993)
    else:
        bedding(W-.1, D-.12, under+.14+.2, -D/2+.08)
    # A striped woven runner with short knotted fringe, independent of the
    # measured bed envelope. This group follows the styling toggle in the editor.
    key=next(reversed(catalogue))
    group('Styling | '+catalogue[key]['name'],key.replace('stock:','dress:'))
    tone='Heathered wool' if style in ('legs','slats') else 'Olive'
    cloth=bedlinen(tone,W+.039,D/2-.638,D/2-.167,under+.438,.302,.091,throw=True)
    for edge in (0,-1):
        for j,row in enumerate(cloth[5:-5]):
            x,y,z=row[edge]
            for k in (-1,1):
                v=z+.004*k
                rod(tone,(x,y+.003,v),(x+.007*sin(19*j),y-.046-.007*cos(j),v+k*.003),.0025,.0011,6)

product('malm-lift', 'MALM', 'Beds', 'White · lift-up storage · King', 166, 209, 100, 'malm-ottoman-bed-white-90404822', price='£449')
bed('Enamel', 166, 209, 1, .38, .21, 'lift')
product('tonstad-bed', 'TONSTAD', 'Beds', 'Oak veneer · King', 160, 209, 116, 'tonstad-bed-frame-oak-veneer-loenset-s99577719', price='£499')
bed('Natural oak', 160, 209, 1.16, .47, .23, 'legs')
product('storklinta', 'STORKLINTA', 'Beds', 'White · King', 159, 209, 101, 'storklinta-bed-frame-white-70615552', price='£184')
bed('Enamel', 159, 209, 1.01, .39, .2, 'panel')
product('gullaberg', 'GULLABERG', 'Beds', 'White · King', 161, 208, 113, 'gullaberg-bed-frame-white-luroey-s29614517', price='£229')
bed('Enamel', 161, 208, 1.13, .41, .2, 'grooves')
product('slattum', 'SLATTUM', 'Beds', 'Vissle dark grey · King', 154, 206, 85, 'slattum-upholstered-bed-frame-vissle-dark-grey-30571258', price='£149')
bed('Vissle dark', 154, 206, .85, .4, .1, 'soft')
product('tarva', 'TARVA', 'Beds', 'Pine · King', 158, 209, 92, 'tarva-bed-frame-pine-luroey-s19007006', price='£199')
bed('Pine', 158, 209, .92, .32, .2, 'slats')

product('daybed', 'HEMNES day-bed', 'Beds', 'White · 3 drawers', 209, 89, 83, 'hemnes-day-bed-frame-with-3-drawers-white-90349326', price='£279')
box('Enamel', 0, .415, -.43, 2.09, .83, .03, .004)
for s in (-1, 1):
    box('Enamel', s*1.03, .36, 0, .03, .72, .89, .004)
box('Enamel', 0, .2, .02, 2.03, .36, .84, .004)
for i in (-1, 0, 1):
    box('Enamel', i*.67, .2, .44, .64, .3, .02, .004)
    knob(i*.67,.257,.451)
box('Chalk', 0, .46, .0, 2.0, .2, .8, .05)
pad('Olive',0,.561,.13,1.997,.072,.621)
for x in (-.6,0,.6):
    pillow('Linen',x,.702,-.261,.544,.326,.179,-.25,.056*cos(8*x))

# ---------------------------------------------------------------- bedside tables
product('malm-chest', 'MALM', 'Bedside', 'White · 2 drawers', 40, 48, 55, 'malm-chest-of-2-drawers-white-90625319', price='£39')
box('Enamel', 0, .275, 0, .4, .55, .48, .003)
for y in (.14, .41):
    box('Enamel', 0, y, .241, .392, .262, .006, .002)
    box('Shadow', 0, y+.128, .245, .392, .004, .002)
product('hemnes-bedside', 'HEMNES', 'Bedside', 'Grey-green/light brown · 1 drawer', 46, 35, 70, 'hemnes-bedside-table-grey-green-light-brown-stained-50610739', price='£55')
legs('Grey-green stain', .46, .35, .68, .018, .03, .015)
box('Grey-green stain', 0, .47, 0, .42, .42, .31, .004)
box('Grey-green stain', 0, .57, .158, .38, .14, .02, .004)
knob(0,.57,.168,'Light brown')
box('Light brown', 0, .69, 0, .46, .02, .35, .004)
box('Grey-green stain', 0, .3, 0, .4, .015, .29, .002)
product('knarrevik', 'KNARREVIK', 'Bedside', 'Black · steel', 37, 28, 45, 'knarrevik-bedside-table-black-00576318', price='£9')
box('Satin black', 0, .44, 0, .37, .01, .28, .002)
box('Satin black', 0, .26, 0, .35, .008, .26, .002)
for i in (-1, 1):
    for j in (-1, 1):
        box('Satin black', i*.175, .22, j*.13, .012, .44, .012, .003)
    box('Satin black', i*.175, .02, 0, .012, .012, .27, .003)
box('Satin black', 0, .27, -.13, .35, .02, .006)

# ---------------------------------------------------------------- sofas and armchairs
def glostad():
    m='Knisa grey'
    for s in (-1,1):
        for t in (-1,1):
            rod('Satin black',(s*.565,0,t*.372),(s*.539,.234,t*.307),.012,.017,20)
        box(m,s*.575,.385,0,.06,.365,.778,.024)
        pad(m,s*.273,.53,-.233,.544,.321,.142,-.22,True,False)
    box(m,0,.287,0,1.118,.15,.745,.024)
    box(m,0,.442,-.328,1.122,.368,.098,.029)
    pad(m,0,.369,.075,1.084,.112,.625,piped=False)

product('glostad', 'GLOSTAD', 'Sofas', 'Knisa dark grey · 2-seat', 121, 78, 68, 'glostad-2-seat-sofa-knisa-dark-grey-90489010', price='£115')
glostad()
product('ektorp', 'EKTORP', 'Sofas', 'Hakebo grey-green · 2-seat', 179, 88, 88, 'ektorp-2-seat-sofa-hakebo-grey-green-s99509018', price='£449')
ektorp('Hakebo')
product('friheten', 'FRIHETEN', 'Sofas', 'Faringe light grey · corner sofa-bed', 230, 151, 86, 'friheten-corner-sofa-bed-with-storage-faringe-light-grey-s89517047', price='£699')
friheten('Faringe')


product('strandmon', 'STRANDMON', 'Armchairs', 'Nordvalla dark grey · wing chair', 82, 96, 101, 'strandmon-wing-chair-nordvalla-dark-grey-70359830', price='£249')
strandmon('Nordvalla')
product('ekenaeset', 'EKENÄSET', 'Armchairs', 'Kilanda light beige · dark brown', 64, 78, 76, 'ekenaeset-armchair-kilanda-light-beige-50533492', price='£179')
for s in (-1, 1):
    rod('Dark stain', (s*.29, 0, .33), (s*.28, .62, .3), .016, .02, 12)
    rod('Dark stain', (s*.29, 0, -.36), (s*.28, .76, -.33), .016, .02, 12)
    box('Dark stain', s*.29, .63, -.02, .05, .025, .68, .01)
    box('Dark stain', s*.28, .3, 0, .03, .05, .62, .01)
pad('Kilanda',0,.395,.038,.542,.132,.591,.065)
pad('Kilanda',0,.598,-.248,.536,.37,.125,-.25,True)

# ---------------------------------------------------------------- dining chairs
def chair_legs(m, w, d, seat, back_top, r=.014, splay=0):
    for i in (-1, 1):
        rod(m, (i*(w/2-.03+splay), 0, d/2-.03+splay), (i*(w/2-.03), seat, d/2-.05), r, r*1.1, 12)
        rod(m, (i*(w/2-.03+splay), 0, -d/2+.03-splay), (i*(w/2-.03), back_top, -d/2+.06), r, r*1.1, 12)

product('nordviken', 'NORDVIKEN', 'Chairs', 'White · ladder back', 44, 54, 97, 'nordviken-chair-white-00369111', price='£75')
chair_legs('Enamel', .44, .54, .45, .97, .016)
box('Enamel', 0, .44, .02, .42, .035, .46, .01)
for y in (.62, .75, .88):
    box('Enamel', 0, y, -.21, .36, .05, .018, .005)
for i in (-1, 1):
    box('Enamel', i*.2, .2, 0, .015, .02, .44, .004)
product('teodores', 'TEODORES', 'Chairs', 'Black · stackable', 46, 54, 80, 'teodores-chair-black-20530621', price='£35')
chair_legs('Satin black', .4, .48, .44, .44, .009, .03)
for i in (-1, 1):
    rod('Satin black', (i*.18, .44, -.2), (i*.18, .8, -.25), .009, count=10)
box('Satin black', 0, .45, .02, .42, .025, .42, .01)
box('Satin black', 0, .7, -.24, .4, .18, .025, .01, -.12)
product('odger', 'ODGER', 'Chairs', 'White/beige · moulded shell', 45, 51, 81, 'odger-chair-white-beige-60359996', price='£69')
chair_legs('Ash veneer', .4, .46, .42, .42, .016, .02)
box('Enamel', 0, .43, .03, .45, .03, .42, .012)
box('Enamel', 0, .64, -.2, .44, .36, .03, .014, -.14)
for s in (-1, 1):
    box('Enamel', s*.21, .52, -.08, .03, .18, .3, .012)

# ---------------------------------------------------------------- TV benches (screen side at -z)
product('lack-tv', 'LACK TV bench', 'Media', 'White · 160 cm', 160, 35, 36, 'lack-tv-bench-white-30498927', price='£50')
box('Joinery', 0, .335, 0, 1.6, .05, .35, .002)
box('Joinery', 0, .1, 0, 1.56, .03, .33, .002)
box('Joinery', 0, .22, 0, .03, .2, .33, .002)
for i in (-1, 1):
    for j in (-1, 1):
        box('Joinery', i*.775, .17, j*.15, .05, .34, .05, .002)
product('hemnes-tv', 'HEMNES TV bench', 'Media', 'White stain/light brown', 148, 47, 57, 'hemnes-tv-bench-white-stain-light-brown-50413526', price='£179')
box('Light brown', 0, .555, 0, 1.48, .03, .47, .004)
box('White stain', 0, .27, -.01, 1.44, .54, .44, .004)
for i in (-1, 0, 1):
    box('White stain', i*.475, .45, .215, .46, .15, .02, .004)
    cyl('Light brown', i*.475, .235, .45, .46, .015, n=12)
box('Shadow', 0, .24, .2, 1.38, .2, .01)
box('White stain', 0, .05, .215, 1.48, .1, .03, .004)
product('brimnes-tv', 'BRIMNES TV bench', 'Media', 'White · 180 cm', 180, 41, 53, 'brimnes-tv-bench-white-50409874', price='£129')
box('Enamel', 0, .27, 0, 1.8, .52, .41, .003)
for i in (-1, 1):
    box('Frosted', i*.6, .3, .207, .56, .38, .01, .003)
    box('Enamel', i*.6, .08, .207, .56, .12, .012, .003)
box('Shadow', 0, .3, .2, .56, .4, .01)
box('Enamel', 0, .3, .21, .56, .015, .01)
product('besta-tv', 'BESTÅ TV bench', 'Media', 'White · 120 cm', 120, 40, 48, 'besta-tv-bench-white-s69061227', price='£65')
# Open-backed equipment bays. A solid box here used to hide both shelves.
for y in (.073,.467):box('Enamel',0,y,0,1.20,.026,.4,.002)
for x in (-.591,0,.591):box('Enamel',x,.27,0,.018,.368,.398,.002)
for x in (-.296,.296):
    box('Enamel',x,.27,0,.569,.018,.371,.002)
    box('Trim',x,.27,-.194,.569,.368,.008,.001)
    rod('Inset',(x,.365,-.191),(x,.365,-.187),.022,count=24)
for i in (-1, 1):
    for j in (-1, 1):
        cyl('Feet', i*.56, j*.16, 0, .06, .015, n=10)

# ---------------------------------------------------------------- rugs
for key, name, finish, w, d, h, m, slug, price in [
    ('stoense', 'STOENSE', 'Off-white · low pile', 170, 240, 1.8, 'Stoense', 'stoense-rug-low-pile-off-white-50425529', '£79'),
    ('lohals', 'LOHALS', 'Natural jute · flatwoven', 160, 230, 1.3, 'Jute', 'lohals-rug-flatwoven-natural-50277393', '£129'),
    ('aerende', 'ÄRENDE', 'Off-white · high pile', 160, 230, 3, 'Arende', 'aerende-rug-high-pile-off-white-20576435', '£49')]:
    product(key, name, 'Rugs', finish, w, d, h, slug, price=price)
    box(m, 0, h/200, 0, w/100, h/100, d/100, min(.004, h/250))

# ---------------------------------------------------------------- desks (user side at +z)
product('lagkapten', 'LAGKAPTEN / ALEX', 'Desks', 'White · 120 × 60', 120, 60, 73, 'lagkapten-alex-desk-white-s99521435', price='£75')
box('Joinery', 0, .71, 0, 1.2, .04, .6, .003)
for s in (-1,1):
    adils(.54,s*.24,.69)
    box('Enamel',-.42+s*.172,.35,0,.016,.658,.58,.002)
    box('Enamel',-.42,.35+s*.332,0,.36,.016,.58,.002)
    for t in (-1,1):cyl('Feet',-.42+s*.15,t*.266,0,.012,.009)
box('Enamel',-.42,.35,-.28,.33,.658,.013,.002)
finger_pull('Enamel',-.42,.35,.29,.324,.644,True)
product('linnmon', 'LINNMON / ADILS', 'Desks', 'White · 100 × 60', 100, 60, 74, 'linnmon-adils-table-white-s29932181', price='£35')
box('Joinery', 0, .72, 0, 1.0, .04, .6, .003)
for i in (-1,1):
    for j in (-1,1):adils(.44*i,.24*j,.7)
product('hemnes-desk', 'HEMNES desk', 'Desks', 'White stain/light brown · 120 × 47', 120, 47, 75, 'hemnes-desk-with-2-drawers-white-stain-light-brown-30534954', price='£150')
box('Light brown', 0, .735, 0, 1.2, .03, .47, .004)
for i in (-1,1):
    for j in (-1,1):
        box('White stain',i*.56,.359,j*.194,.041,.718,.041,.003)
    box('White stain',i*.561,.638,0,.027,.147,.365,.002)
    box('White stain',i*.56,.133,0,.032,.031,.379,.003)
    box('White stain',i*.271,.636,.206,.527,.12,.023,.003)
    knob(i*.271,.635,.218)
box('White stain',0,.638,-.2,1.084,.145,.024,.002)
box('White stain',0,.133,-.191,1.082,.038,.031,.003)

# ---------------------------------------------------------------- office chairs
def star(m, r, castor='Satin black'):
    cyl(m, 0, 0, .06, .16, .035, .03, 16)
    for i in range(5):
        a = i*2*pi/5+pi/2
        x,z=(r-.022)*cos(a),(r-.022)*sin(a)
        rod(m,(0,.127,0),(x,.074,z),.022,.014,18)
        cyl('Satin black',x,z,.029,.084,.013,n=18)
        for s in (-1,1):
            def axle(t):return (x+s*t*sin(a),.027,z-s*t*cos(a))
            rod(castor,axle(.003),axle(.019),.027,count=24)
            rod('Graphite',axle(.019),axle(.02),.017,count=20)
    cyl('Satin black',0,0,.11,.277,.036,.028)
    cyl('Chrome',0,0,.274,.428,.02,n=20)
    box('Graphite',0,.422,.024,.275,.06,.267,.013)
    rod('Graphite',(.067,.409,0),(.248,.385,.01),.009)
    rod('Satin black',(.23,.385,.01),(.271,.38,.01),.017,.014)

mat('Woven mesh','242526',28)
def mesh_back(w,h,base):
    # A thin, curved net with a tubular frame and a padded lumbar support.
    def point(u,v):
        return (w*.5*u*(1-.12*v**4),base+h*v,
                -.217-.088*v+.043*u*u+.034*sin(v*1.78*pi))
    grid=[]
    for j in range(25):
        row=[]
        for i in range(21):
            u,v=i/10-1,j/24
            a=diff(point(u+.001,v),point(u-.001,v))
            b=diff(point(u,v+.001),point(u,v-.001))
            row.append((point(u,v),unit(cross(a,b))))
        grid.append(row)
    sheet('Woven mesh',grid)
    sheet('Woven mesh',[[(p,tuple(-a for a in n)) for p,n in row] for row in grid],True)
    for s in (-1,1):
        welt('Satin black',[point(s,j/28) for j in range(29)],.016,False)
        rod('Satin black',(s*w*.43,.422,-.145),point(s,.125),.018)
    for v in (0,1):
        welt('Satin black',[point(i/10-1,v) for i in range(21)],.015,False)
    pad('Mesh',0,base+.24*h,-.184,w-.028,.084,.063,-.09,True,False)

product('markus', 'MARKUS', 'Office chairs', 'Vissle dark grey · mesh back', 62, 60, 129, 'markus-office-chair-vissle-dark-grey-30261152', price='£159')
star('Satin black', .31)
pad('Vissle dark',0,.483,.033,.508,.115,.488,.034,piped=False)
mesh_back(.456,.67,.521)
pad('Vissle dark',0,1.205,-.302,.432,.166,.131,-.10,True)
for s in (-1,1):
    loop=[(s*.273,.576+.138*sin(k*pi/24),.017+.134*cos(k*pi/24)) for k in range(48)]
    welt('Graphite',loop,.018)
    welt('Satin black',[(s*.273,.583+.138*sin(k*pi/48),.017+.134*cos(k*pi/48))
                         for k in range(49)],.023,False)
    box('Graphite',s*.211,.441,.017,.143,.026,.063,.008)
product('flintan', 'FLINTAN', 'Office chairs', 'Black · mesh back', 71, 71, 114, 'flintan-office-chair-black-50489031', price='£79')
star('Satin black', .355)
pad('Mesh',0,.495,.034,.475,.098,.49,piped=False)
mesh_back(.437,.628,.511)
product('millberget', 'MILLBERGET', 'Office chairs', 'Murum beige · swivel', 70, 70, 123, 'millberget-swivel-chair-murum-beige-50489390', price='£99')
star('Satin black', .35)
pad('Murum',0,.495,.03,.519,.123,.486)
pad('Murum',0,.88,-.263,.502,.703,.091,-.12,True)
for i in range(3):
    pad('Murum',0,.656+.208*i,-.17-.028*i,.45,.21,.118,-.11,True)
for s in (-1, 1):
    box('Murum', s*.3, .68, -.02, .06, .05, .3, .02)
    rod('Satin black', (s*.27, .5, -.08), (s*.3, .66, -.05), .01, count=10)

# A desktop setup belongs to the styling layer, keeping catalogue dimensions
# and clearance tests independent of the screen and accessories.
for key,spec in catalogue.items():
    if spec['category']!='Desks':continue
    group('Styling | '+spec['name'],key.replace('stock:','dress:'))
    y=spec['h']
    x=.118 if key in ('stock:lagkapten','stock:desk') else 0
    z=-spec['d']/2+.117
    box('Black stain',x,y+.009,z,.219,.018,.187,.008)
    box('Powder coat',x,y+.148,z-.044,.051,.274,.032,.01)
    box('Ink',x,y+.316,z,.602,.355,.036,.012,-.064)
    box('TV panel',x,y+.321,z+.018,.587,.324,.004,.002,-.064)
    box('Ink',x,y+.012,.09,.323,.023,.108,.009)
    for row in range(5):
        for col in range(15):
            if row==4 and 4<=col<=10:continue
            box('Black stain',x+(col-7)*.020,y+.024,.051+row*.019,.017,.005,.016,.002)
    box('Black stain',x,y+.024,.127,.137,.005,.016,.002)
    box('Powder coat',x+.219,y+.018,.09,.063,.036,.102,.017)
    for i,m in enumerate(('Blue ink','Linen')):
        box(m,-.352,y+.014+.027*i,.062-.008*i,.166,.027,.216,.003)

# BRIMNES. The 70 × 42 × 77 cm measurement is for the closed table.
# The hinged lid is shown raised with styling on, within the same footprint.
product('brimnes-vanity','BRIMNES','Desks','White dressing table · 70 × 42',70,42,77,
        'brimnes-dressing-table-white-70290459',price='£69')
mat('Ruby tray','a9322f',16,.08,.33)
mat('Blush','c98275',16,.04,.46)
mat('Brush hair','704230',11)
for side in (-1,1):
    box('Enamel',side*.341,.376,0,.018,.752,.42,.002)
    box('Trim',side*.34,.007,0,.017,.014,.394,.001)
box('Enamel',0,.679,-.20,.67,.155,.019,.002)
box('Enamel',0,.615,0,.67,.018,.417,.002)
box('Enamel',0,.69,.005,.016,.141,.39,.001)
box('Enamel',-.176,.761,0,.348,.018,.42,.002)
box('Shadow',-.173,.69,.185,.339,.141,.014)
box('Enamel',-.173,.69,.201,.337,.125,.018,.003)
box('Trim',.174,.69,.20,.341,.146,.018,.002)
box('Ruby tray',.17,.689,0,.322,.012,.38,.001)
for x in (.014,.125,.231,.326):
    box('Ruby tray',x,.728,0,.008,.067,.378,.001)
for z in (-.184,.023,.183):
    box('Ruby tray',.17,.728,z,.319,.067,.009,.001)
group('Styling | BRIMNES flip mirror','dress:brimnes-vanity')
for x in (.055,.286):
    cyl('Chrome',x,-.157,.751,.777,.008)
    rod('Chrome',(x-.025,.768,-.157),(x+.025,.768,-.157),.006)
box('Enamel',.174,.976,-.18,.346,.419,.018,.003,-.106)
box('Trim',.174,.976,-.169,.304,.372,.005,.002,-.106)
box('Mirror',.174,.976,-.165,.293,.36,.004,.001,-.106)
# Brushes, a compact and bottles, all in local table coordinates.
cyl('Brass',-.272,-.097,.77,.865,.036,n=36)
cyl('Dark stain',-.272,-.097,.865,.866,.032)
for j in range(6):
    a=j*2*pi/6
    def brush(h):
        return (-.272+cos(a)*(.014+h*.25),.858+h,-.097+sin(a)*(.014+h*.25))
    tip=.08+.014*(j%3)
    rod('Ink',brush(0),brush(tip*.65),.004)
    rod('Brass',brush(tip*.65),brush(tip),.005,.007)
    rod('Brush hair',brush(tip),brush(tip+.024),.007,.014)
    rod('Brush hair',brush(tip+.024),brush(tip+.036),.014,.003)
for x,z,h in [(-.17,-.118,.07),(-.091,-.12,.048)]:
    box('Blush',x,.77+h/2,z,.054,h,.042,.006)
    cyl('Brass',x,z,.77+h,.797+h,.014)
cyl('Brass',-.12,.078,.77,.785,.047,n=40)
cyl('Blush',-.12,.078,.785,.787,.043,n=40)
for i in range(3):
    cyl('Ink',.06+i*.106,.10,.695,.721,.037)
    cyl('Brass',.06+i*.106,.10,.721,.725,.037)
    cyl('Blush' if i<2 else 'Linen',.06+i*.106,.10,.725,.733,.035)
