"""More movable IKEA UK pieces for each room. Sizes, names, prices and links come from the
IKEA UK product pages read on 17/12/2026 (see research/). Each model is scaled by build.py to
the published external size; shapes, joinery and colours are approximations.
Front faces +z, the floor is y = 0, and the footprint is centred on the origin.
"""
from math import cos, sin, pi
from geometry import bedlinen, pillow, mat, box, block, rod, cyl
from catalogue import product, disc

mat('Knisa grey', '5c5e60', 11)
mat('Hakebo', '8b9586', 11)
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

def bedding(W, D, top, head_z):
    box('Chalk', 0, top-.1, head_z+D/2, W, .2, D, .05)
    bedlinen('Linen', W+.065, head_z+D*.29, head_z+D*.966, top+.069, .116, .062)
    bedlinen('Chalk', W+.078, head_z+D*.29, head_z+D*.41, top+.096, .122, .074, compact=True)
    for s in (-1, 1):
        pillow('Chalk',s*W*.24,top+.077,head_z+.27,W*.47,.42,.176,1.38,.022*s)

# ---------------------------------------------------------------- beds (head at -z)
def bed(m, w, d, head, foot, under, style):
    W, D = w/100, d/100
    soft = style == 'soft'
    r = .035 if soft else .004
    box(m, 0, head/2, -D/2+.035, W, head, .07 if soft else .04, r)
    box(m, 0, max(foot, under+.12)/2, D/2-.025, W, max(foot, under+.12), .05 if soft else .03, min(r, .024))
    for s in (-1, 1):
        box(m, s*(W/2-.03), under+.07, .02, .06 if soft else .03, .14, D-.08, r*.8)
    if style == 'slats':
        for i in range(9):
            box(m, -W/2+.1+i*(W-.2)/8, head-.3, -D/2+.06, .07, .42, .018, .003)
    if style == 'grooves':
        for i in range(1, 12):
            box('Shadow', -W/2+i*W/12, head*.6, -D/2+.056, .004, head*.6, .002)
    if style in ('legs', 'grooves', 'slats'):
        legs(m, W, D, under, .025, .05, .018)
    bedding(W-.1, D-.12, under+.14+.2, -D/2+.08)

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
    box('Satin black', i*.67, .27, .455, .1, .015, .012, .004)
box('Chalk', 0, .46, .0, 2.0, .2, .8, .05)
box('Olive', 0, .58, .18, 2.0, .04, .5, .015)
for x in (-.6, 0, .6):
    box('Linen', x, .68, -.33, .5, .36, .14, .06, -.2)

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
cyl('Light brown', 0, .17, .57, .59, .012, n=12)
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
def sofa(m, W, D, H, arm, seat, leg, leg_m='Feet', n=2, arm_h=None, back=.2):
    arm_h = arm_h or seat+.18
    for i in (-1, 1):
        for j in (-1, 1):
            cyl(leg_m, i*(W/2-.06), j*(D/2-.07), 0, leg, .022, .018, 14)
    box(m, 0, (leg+seat-.1)/2, 0, W, seat-.1-leg, D, .03)
    for s in (-1, 1):
        box(m, s*(W/2-arm/2), (leg+arm_h)/2, 0, arm, arm_h-leg, D, min(.05, arm/2.2))
    box(m, 0, (seat+H)/2-.02, -D/2+back/2, W-2*arm, H-seat+.04, back, .05)
    part = (W-2*arm)/n
    for i in range(n):
        u = -W/2+arm+(i+.5)*part
        box(m, u, seat-.06, back/2, part-.01, .14, D-back, .05)
        box(m, u, (seat+H)/2+.03, -D/2+back+.08, part-.02, (H-seat)*.78, .16, .07, -.12)

product('glostad', 'GLOSTAD', 'Sofas', 'Knisa dark grey · 2-seat', 121, 78, 68, 'glostad-2-seat-sofa-knisa-dark-grey-90489010', price='£115')
sofa('Knisa grey', 1.21, .78, .68, .05, .41, .2, 'Satin black', arm_h=.57, back=.16)
product('ektorp', 'EKTORP', 'Sofas', 'Hakebo grey-green · 2-seat', 179, 88, 88, 'ektorp-2-seat-sofa-hakebo-grey-green-s99509018', price='£449')
sofa('Hakebo', 1.79, .88, .88, .24, .45, .06, arm_h=.64, back=.2)
for s in (-1, 1):
    cyl('Hakebo', s*(1.79/2-.12), .3, .64, .66, .12, n=24)
product('friheten', 'FRIHETEN', 'Sofas', 'Faringe light grey · corner sofa-bed', 230, 151, 86, 'friheten-corner-sofa-bed-with-storage-faringe-light-grey-s89517047', price='£699')
sofa('Faringe', 2.3, .9, .86, .12, .46, .05, n=3, arm_h=.62, back=.22)
box('Faringe', -.65, .2, .58, 1.0, .36, .96, .03)
box('Faringe', -.65, .41, .58, .96, .12, .94, .05)
for x in (-.4, .4):
    box('Chalk', x, .62, -.2, .4, .3, .12, .05, -.25)

product('strandmon', 'STRANDMON', 'Armchairs', 'Nordvalla dark grey · wing chair', 82, 96, 101, 'strandmon-wing-chair-nordvalla-dark-grey-70359830', price='£249')
for i in (-1, 1):
    cyl('Dark stain', i*.32, .38, 0, .16, .02, .016, 12)
    rod('Dark stain', (i*.3, 0, -.4), (i*.3, .17, -.36), .016, .02, 12)
box('Nordvalla', 0, .3, 0, .72, .26, .82, .04)
box('Nordvalla', 0, .44, .06, .52, .12, .66, .05)
box('Nordvalla', 0, .72, -.38, .62, .62, .14, .06, -.1)
for s in (-1, 1):
    box('Nordvalla', s*.32, .5, .0, .14, .32, .8, .06)
    box('Nordvalla', s*.35, .78, -.28, .1, .46, .3, .05, -.1)
    cyl('Nordvalla', s*.32, .35, .5, .66, .07, n=20)
box('Nordvalla', 0, .98, -.45, .78, .06, .12, .025)
product('ekenaeset', 'EKENÄSET', 'Armchairs', 'Kilanda light beige · dark brown', 64, 78, 76, 'ekenaeset-armchair-kilanda-light-beige-50533492', price='£179')
for s in (-1, 1):
    rod('Dark stain', (s*.29, 0, .33), (s*.28, .62, .3), .016, .02, 12)
    rod('Dark stain', (s*.29, 0, -.36), (s*.28, .76, -.33), .016, .02, 12)
    box('Dark stain', s*.29, .63, -.02, .05, .025, .68, .01)
    box('Dark stain', s*.28, .3, 0, .03, .05, .62, .01)
box('Kilanda', 0, .4, .03, .54, .12, .56, .05)
box('Kilanda', 0, .62, -.27, .54, .34, .12, .05, -.25)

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
box('Enamel', 0, .27, 0, 1.2, .42, .4, .003)
for i in (-1, 1):
    box('Shadow', i*.3, .27, .19, .56, .38, .01)
    box('Enamel', i*.3, .27, .17, .56, .015, .36, .002)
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
for j in (-1, 1):
    cyl('Joinery', .54, j*.24, 0, .69, .025, n=16)
box('Joinery', -.42, .345, 0, .36, .69, .58, .003)
box('Joinery', -.42, .345, .291, .35, .68, .006, .002)
box('Shadow', -.42, .6, .294, .08, .01, .004)
product('linnmon', 'LINNMON / ADILS', 'Desks', 'White · 100 × 60', 100, 60, 74, 'linnmon-adils-table-white-s29932181', price='£35')
box('Joinery', 0, .72, 0, 1.0, .04, .6, .003)
legs('Joinery', 1.0, .6, .7, .018, .06)
product('hemnes-desk', 'HEMNES desk', 'Desks', 'White stain/light brown · 120 × 47', 120, 47, 75, 'hemnes-desk-with-2-drawers-white-stain-light-brown-30534954', price='£150')
box('Light brown', 0, .735, 0, 1.2, .03, .47, .004)
legs('White stain', 1.18, .45, .72, .022, .04, .02)
box('White stain', 0, .64, 0, 1.12, .12, .42, .004)
for x in (-.38, .38):
    box('White stain', x, .64, .212, .48, .1, .016, .003)
    box('Satin black', x, .64, .224, .12, .012, .012, .004)

# ---------------------------------------------------------------- office chairs
def star(m, r, castor='Satin black'):
    cyl(m, 0, 0, .06, .16, .035, .03, 16)
    for i in range(5):
        a = i*2*pi/5+pi/2
        rod(m, (0, .1, 0), (r*cos(a), .07, r*sin(a)), .02, .014, 10)
        cyl(castor, r*cos(a), r*sin(a), 0, .055, .025, n=12)
    cyl('Chrome', 0, 0, .16, .44, .016, n=12)

product('markus', 'MARKUS', 'Office chairs', 'Vissle dark grey · mesh back', 62, 60, 129, 'markus-office-chair-vissle-dark-grey-30261152', price='£159')
star('Chrome', .31)
box('Vissle dark', 0, .48, .03, .53, .08, .47, .035)
box('Mesh', 0, .95, -.25, .48, .72, .04, .02, -.1)
box('Vissle dark', 0, 1.25, -.29, .44, .08, .05, .025)
for s in (-1, 1):
    box('Satin black', s*.29, .66, .0, .05, .025, .26, .01)
    rod('Satin black', (s*.27, .48, -.05), (s*.29, .65, -.02), .01, count=10)
product('flintan', 'FLINTAN', 'Office chairs', 'Black · mesh back', 71, 71, 114, 'flintan-office-chair-black-50489031', price='£79')
star('Satin black', .355)
box('Mesh', 0, .5, .03, .46, .08, .49, .035)
box('Mesh', 0, .86, -.23, .44, .5, .04, .02, -.08)
box('Satin black', 0, .62, -.24, .3, .1, .05, .02)
product('millberget', 'MILLBERGET', 'Office chairs', 'Murum beige · swivel', 70, 70, 123, 'millberget-swivel-chair-murum-beige-50489390', price='£99')
star('Satin black', .35)
box('Murum', 0, .5, .03, .5, .1, .46, .045)
box('Murum', 0, .92, -.22, .48, .66, .07, .035, -.08)
for s in (-1, 1):
    box('Murum', s*.3, .68, -.02, .06, .05, .3, .02)
    rod('Satin black', (s*.27, .5, -.08), (s*.3, .66, -.05), .01, count=10)
