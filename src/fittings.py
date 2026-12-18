"""Fittings that stay at a fixed point in each room, with IKEA UK alternatives.

Each slot keeps its service point: a wall, a ceiling outlet or an alcove. Options are modelled
in the slot's own frame: x along the wall (centred), y up from the floor, z out from the wall.
Sizes, names, prices and links come from the IKEA UK product pages read on 17/12/2026 (see
research/). Shapes, joinery and colours are approximations.
"""
from math import sin, cos, pi, atan2, hypot
from geometry import group, mat, box, block, cyl, rod, face, solid
from model import H, A, SLOPE, plant
from catalogue import turned

mat('Steel','c3c7c9',8,.7,.3)
mat('Anthracite','3a3c3e',16,.3,.5)
mat('Off-white','efece3',16,.1,.45)
mat('Bamboo','c9a56c',10)
mat('Rattan','c39a61',10)
mat('Kallax oak','ddd2c2',10)
mat('Jute','c3a57b',12)
mat('Runner','cfc5b6',12)
mat('Runner grey','8f8a83',12)
mat('Grey-beige','c2b8a9',16,.05,.5)
mat('Curtain white','f3f1ea',17)
mat('Sanela','d8c7ab',11)
mat('Majgull','8d9092',11)
mat('Pax white','f5f3ee',16,.05,.5)
mat('Boaxel oak','c79c6b',10)

slots = {}
_now = {}

def slot(key, room, name, cat, side, at=(0,0), turn=0, finish=None, note=''):
    """cat follows the viewer's layer rules. side is the wall the fitting is fixed to."""
    slots[key] = dict(key=key, room=room, name=name, cat=cat, side=side, finish=finish,
                      note=note, at=[round(at[0], 3), round(at[1], 3)], options=[])
    _now.update(slot=key, at=at, turn=turn)

def entry(key, name, size, slug=None, price=None, **extra):
    s = slots[_now['slot']]
    o = dict(key=key, name=name, size=size, ikea=bool(slug), layer='fit:'+s['key']+':'+key, **extra)
    if slug: o['url'] = 'https://www.ikea.com/gb/en/p/'+slug+'/'
    if price: o['price'] = price
    s['options'].append(o)
    return o

def listed(name, size, turn=0, **extra):
    """The fitting seen in the listing photos. Its geometry is built in model.py."""
    return entry('listed', name, size, turn=turn, **extra)

def ikea(key, name, size, slug, price, at=None, turn=None, **extra):
    t = _now['turn'] if turn is None else turn
    o = entry(key, name, size, slug, price, turn=t, **extra)
    group('IKEA | '+name, o['layer'], at or _now['at'], t)
    return o

def twin(o, at, turn):
    # A matching second fitting. Thumbnails leave it out.
    group('IKEA | '+o['name'], o['layer']+':twin', at, turn)

def none(size='Remove'):
    return entry('off', 'None', size)

# ---------------------------------------------------------------- ceiling lights
def drop(top):
    cyl('Anthracite', 0, 0, H-.014, H, .048, n=24)
    cyl('Ink', 0, 0, top, H-.014, .0035, n=8)

def shade(m, profile, y0, n=48):
    pts = [(y0+y, r) for y, r in profile]
    turned(m, pts, n)
    turned('Light', [(y, r-.003) for y, r in pts[::-1]], n)
    cyl('Light', 0, 0, y0+.03, y0+.09, .028, .02, 16)

def pendants(room):
    for key, name, size, slug, price, m, y0, profile in [
        ('hektar', 'HEKTAR', 'Ø 22 × 26 cm · dark grey', 'hektar-pendant-lamp-dark-grey-80390359', '£25', 'Graphite', 1.86,
         [(0,.11),(.012,.109),(.05,.1),(.09,.084),(.13,.062),(.165,.044),(.19,.034),(.26,.031)]),
        ('knixhult', 'KNIXHULT', 'Ø 40 × 53 cm · bamboo', 'knixhult-pendant-lamp-bamboo-handmade-40404886', '£50', 'Rattan', 1.78,
         [(0,.1),(.05,.158),(.12,.192),(.22,.2),(.32,.19),(.42,.15),(.49,.09),(.53,.03)]),
        ('skurup', 'SKURUP', 'Ø 38 × 29 cm · black', 'skurup-pendant-lamp-black-80407114', '£17', 'Satin black', 1.88,
         [(0,.19),(.01,.188),(.17,.082),(.22,.052),(.26,.046),(.29,.04)]),
        ('ranarp', 'RANARP', 'Ø 38 cm · black', 'ranarp-pendant-lamp-black-20390951', '£29', 'Satin black', 1.9,
         [(0,.19),(.01,.188),(.06,.176),(.11,.147),(.15,.106),(.18,.062),(.195,.036),(.24,.03)])]:
        ikea(key, name, size, slug, price)
        top = y0+profile[-1][0]
        drop(top)
        shade(m, profile, y0)
    none('No ceiling light')

slot('light-kitchen', 'kitchen', 'Kitchen light', 'overhead', None, (1.72,1.91))
listed('Six-arm', 'Black multi-arm')
pendants('kitchen')
slot('light-living', 'living', 'Living room light', 'overhead', None, (1.69,4.503))
listed('Six-arm', 'Black multi-arm')
pendants('living')
slot('light-office', 'office', 'Ceiling light', 'overhead', None, (1.215,7.725))
listed('Six-arm', 'Black multi-arm')
pendants('office')

# ---------------------------------------------------------------- kitchen
FRONT_NOTE = 'Colour change only: all doors and drawers switch to the chosen front. Handles and door profiles are not modelled.'
slot('fronts', 'kitchen', 'Kitchen fronts', 'finish', None, finish='Cabinets', note=FRONT_NOTE)
listed('Latte gloss', 'Handleless', colour=None)
for key, name, size, slug, price, colour in [
    ('voxtorp', 'VOXTORP', 'Matt white · flat', 'voxtorp-door-matt-white-40273183', '£59 per 60 × 80 door', '#f2f0ea'),
    ('bodbyn', 'BODBYN', 'Off-white · framed', 'bodbyn-door-off-white-50205481', '£65 per 60 × 80 door', '#ebe5d6'),
    ('stensund', 'STENSUND', 'Light green · country', 'stensund-door-light-green-30524002', '£35 per 60 × 80 door', '#b8c4aa'),
    ('nickebo', 'NICKEBO', 'Matt grey-green · flat', 'nickebo-door-matt-grey-green-50562540', '£49 per 60 × 80 door', '#7c8878'),
    ('havstorp', 'HAVSTORP', 'Light grey · flat', 'havstorp-door-light-grey-10568488', '£24 per 60 × 80 door', '#cbccc8')]:
    entry(key, name, size, slug, price, colour=colour)

slot('worktop', 'kitchen', 'Worktop', 'finish', None, finish='Worktop',
     note='Colour and grain only. IKEA worktops are 63.5 cm deep, cut to fit.')
listed('White stone', 'Seen in the photos', colour=None)
for key, name, size, slug, price, colour, kind in [
    ('ekbacken', 'EKBACKEN', 'White marble effect · 2.8 cm', 'ekbacken-worktop-white-marble-effect-laminate-60609033', '£75 per 246 cm', '#eceae5', 6),
    ('karlby', 'KARLBY', 'Oak veneer · 3.8 cm', 'karlby-worktop-oak-veneer-60335199', '£215 per 246 cm', '#bf9060', 10),
    ('saeljan', 'SÄLJAN', 'Oak effect · 3.8 cm', 'saeljan-worktop-oak-effect-laminate-80439209', '£65 per 246 cm', '#c9a274', 10)]:
    entry(key, name, size, slug, price, colour=colour, kind=kind)

def arch_tap(m, h, reach, body, y0=.913, lever='side'):
    cyl(m, 0, 0, y0, y0+.012, .03, n=24)
    tall = h-reach/2
    cyl(m, 0, 0, y0, y0+tall, body, n=24)
    def q(t): return (0, y0+tall+reach/2*sin(t), reach/2*(1-cos(t)))
    for i in range(14):
        rod(m, q(pi*i/14), q(pi*(i+1)/14), .011, count=12)
    cyl(m, 0, reach, y0+tall-.045, y0+tall, .014, n=16)
    if lever=='side':
        rod(m, (body, y0+.1, 0), (body+.055, y0+.115, -.01), .006, .005, 10)
    else:
        rod(m, (0, y0+tall-.02, -body), (0, y0+tall+.03, -body-.05), .006, .005, 10)

slot('tap', 'kitchen', 'Kitchen tap', 'fixed', 'West', (.074,1.565), -pi/2)
listed('Swan neck', 'Chrome', turn=-pi/2)
ikea('glypen', 'GLYPEN', 'H 26 × L 17 cm · steel effect', 'glypen-mixer-tap-stainless-steel-effect-30442389', '£39')
arch_tap('Steel', .26, .17, .02)
ikea('aelmaren', 'ÄLMAREN', 'H 36 × L 21 cm · black', 'aelmaren-kitchen-mixer-tap-black-20608281', '£85')
arch_tap('Satin black', .36, .21, .022, lever='back')
ikea('lagan', 'LAGAN', 'H 16 cm · chrome-plated', 'lagan-single-lever-kitchen-mixer-tap-chrome-plated-90085028', '£25')
y0 = .913
cyl('Chrome', 0, 0, y0, y0+.1, .026, .022, 24)
rod('Chrome', (0, y0+.085, 0), (0, y0+.095, .2), .011, count=14)
cyl('Chrome', 0, .2, y0+.065, y0+.097, .012, n=14)
rod('Chrome', (0, y0+.1, 0), (0, y0+.16, -.055), .008, .006, 10)

slot('kshelf', 'kitchen', 'Open shelf', 'upper', 'West', (0,1.565), -pi/2)
listed('Floating shelf', '134 × 21 cm (estimate)', turn=-pi/2)
ikea('bergshult', 'BERGSHULT / KROKSHULT', '80 × 20 cm · white/anthracite', 'bergshult-krokshult-wall-shelf-white-anthracite-s19326070', '£18')
box('Joinery', 0, 1.64, .1, .8, .025, .2, .003)
for x in (-.28, .28):
    box('Anthracite', x, 1.55, .006, .014, .16, .012)
    box('Anthracite', x, 1.62, .09, .014, .014, .17)
    rod('Anthracite', (x, 1.475, .01), (x, 1.62, .16), .0055, count=8)
ikea('kungsfors', 'KUNGSFORS', '60 × 30 cm · stainless steel', 'kungsfors-shelf-stainless-steel-50334925', '£20')
for x in (-.296, .296):
    box('Steel', x, 1.6, .15, .008, .02, .3, .002)
    box('Steel', x, 1.55, .006, .02, .1, .012)
for i in range(10):
    box('Steel', 0, 1.6, .016+i*.03, .59, .012, .014, .002)
none('Clear wall')

# ---------------------------------------------------------------- living room
def shelving_at(w):
    return (.016, 6.112-w/2)

slot('shelves', 'living', 'Corner shelving', 'furniture', 'West', (.016,5.886), -pi/2)
listed('Oak ladder shelf', '40 × 40 × 137 cm (estimate)', turn=-pi/2)
o = ikea('kallax', 'KALLAX', '41.5 × 39 × 146.5 cm · white stained oak effect', 'kallax-shelving-unit-white-stained-oak-effect-40324516', '£39', at=shelving_at(.415))
w, d, h, t = .415, .39, 1.465, .016
solid(-w/2, 0, w/2, d)
for s in (-1, 1): box('Kallax oak', s*(w/2-t/2), h/2, d/2, t, h, d, .002)
for i in range(5):
    y = t/2+i*(h-t)/4
    box('Kallax oak', 0, y, d/2, w-2*t+.002, t, d, .002)
box('Linen', 0, .08+.37*2, .2, .3, .26, .3, .03)
for j, m in enumerate(['Blue ink', 'Clay book', 'Chalk', 'Olive']):
    box(m, -.12+j*.045, .045+(h-t)/4*3+.12, .22, .035, .24-.02*(j%2), .2, .003)
o = ikea('baggebo', 'BAGGEBO bookcase', '50 × 25 × 160 cm · white', 'baggebo-bookcase-white-20436713', '£25', at=shelving_at(.5))
w, d, h, t = .5, .25, 1.6, .016
solid(-w/2, 0, w/2, d)
for s in (-1, 1): box('Joinery', s*(w/2-t/2), h/2, d/2, t, h, d, .002)
box('Joinery', 0, h/2, .004, w-.01, h-.01, .006)
for i in range(5):
    box('Joinery', 0, .02+i*(h-.04)/4, d/2, w-2*t, t, d-.004, .002)
for j, m in enumerate(['Terracotta', 'Linen', 'Blue ink', 'Chalk', 'Clay book']):
    box(m, -.17+j*.04, .03+(h-.04)/2+.12, .13, .032, .21-.015*(j%3), .19, .003)
o = ikea('baggebo-metal', 'BAGGEBO shelving unit', '60 × 25 × 116 cm · metal/white', 'baggebo-shelving-unit-metal-white-50481172', '£19', at=shelving_at(.6))
w, d, h = .6, .25, 1.16
solid(-w/2, 0, w/2, d)
for x in (-w/2+.008, w/2-.008):
    for z in (.008, d-.008):
        cyl('Enamel', x, z, 0, h, .008, n=10)
for i in range(4):
    y = .03+i*(h-.05)/3
    box('Enamel', 0, y, d/2, w-.01, .01, d-.01, .002)
    for j in range(14):
        box('Enamel', -w/2+.03+j*(w-.06)/13, y+.007, d/2, .003, .004, d-.02)
for j in range(9):
    box('Enamel', -w/2+.03+j*(w-.06)/8, h/2, .004, .003, h-.04, .003)
plant(0, d/2, .03+(h-.05)/3*2+.01, .24, .07)
none('Clear corner')

slot('plantstand', 'living', 'Plant stand', 'furniture', 'West', (.285,5.28), -pi/2)
listed('Brass stand', 'Ø 36 × 57 cm (estimate)', turn=-pi/2)
entry('window','Brass stand by sofa','With ash bench · second listing',turn=-pi/2)
ikea('satsumas', 'SATSUMAS', 'H 78 cm · bamboo/white', 'satsumas-plant-stand-bamboo-white-40258154', '£45')
solid(-.18, -.12, .18, .14)
for x in (-.16, .16):
    rod('Bamboo', (x, 0, .13), (x*.9, .78, -.08), .012, count=10)
    rod('Bamboo', (x, 0, -.11), (x*.9, .78, -.08), .012, count=10)
for y, z in [(.26, .07), (.52, -.01), (.76, -.07)]:
    box('Enamel', 0, y, z, .33, .012, .12, .004)
    plant(-.06+.12*(y > .5), z, y+.006, .2+.12*(y < .3), .05)
# Wider than the listed stand: set 4 cm closer to the wall so it clears the rug.
ikea('olivblad', 'OLIVBLAD', 'Ø 45 × 58 cm · black', 'olivblad-plant-stand-in-outdoor-black-50486650', '£19', at=(.245,5.28))
solid(-.225, -.225, .225, .225)
for y, u, v, r in [(.2, -.08, .07, .13), (.38, .09, .03, .12), (.58, -.02, -.09, .12)]:
    cyl('Satin black', u, v, y-.012, y, r, n=36)
    cyl('Satin black', u, v, y, y+.03, r, r+.004, 36)
    for a in range(3):
        rod('Satin black', (u+r*.8*cos(a*2.1), 0, v+r*.8*sin(a*2.1)), (u+r*.8*cos(a*2.1), y, v+r*.8*sin(a*2.1)), .005, count=8)
    plant(u, v, y, .18+.1*(y > .5), .06)
none('No plant stand')

# ---------------------------------------------------------------- bedroom
slot('wardrobe', 'bedroom', 'Wardrobe', 'storage', 'Living to hall', (5.671,6.125), pi)
listed('Four-door built-in', '195 × 62 × 233 cm (estimate)', turn=pi)

def carcass(m, w, d, h, plinth=.05):
    solid(-w/2, 0, w/2, d)
    block(m, -w/2, 0, w/2, d-.02, plinth, h)
    box('Shadow', 0, plinth/2, d/2-.02, w-.02, plinth, d-.06)

def doors(m, w, d, h, n, bottom, handle='Ink', framed=False, mirror=None):
    for j in range(n):
        x = -w/2+(j+.5)*w/n
        hd = h-bottom-.004
        box(m, x, bottom+hd/2, d-.01, w/n-.004, hd, .02, .003)
        if framed:
            for s in (-1, 1):
                box(m, x+s*(w/n/2-.05), bottom+hd/2, d+.002, .07, hd-.02, .006, .002)
            for y in (bottom+.05, bottom+hd-.05):
                box(m, x, y, d+.002, w/n-.12, .07, .006, .002)
        if mirror == j:
            box('Silvering', x, bottom+hd/2, d+.001, w/n-.06, hd-.08, .002)
        if handle:
            hx = x+(w/n/2-.05)*(1 if j % 2 == 0 else -1)
            box(handle, hx, bottom+hd*.5, d+.012, .014, .12, .02, .004)

ikea('pax-forsand', 'PAX / FORSAND', '150 × 60 × 201 cm · white', 'pax-forsand-wardrobe-combination-white-white-s69520507', '£402')
carcass('Pax white', 1.5, .6, 2.012)
doors('Pax white', 1.5, .6, 2.012, 4, .05, handle=None)
ikea('pax-bergsbo', 'PAX / BERGSBO', '150 × 60 × 201 cm · grey-beige', 'pax-bergsbo-wardrobe-combination-grey-beige-grey-beige-s39562198', '£432')
carcass('Grey-beige', 1.5, .6, 2.012)
doors('Grey-beige', 1.5, .6, 2.012, 4, .05, handle=None, framed=True)
ikea('brimnes', 'BRIMNES', '117 × 50 × 190 cm · white, 3 doors', 'brimnes-wardrobe-with-3-doors-white-40407922', '£179')
carcass('Enamel', 1.17, .5, 1.9, .07)
doors('Enamel', 1.17, .5, 1.9, 3, .07, mirror=1)
ikea('kleppstad', 'KLEPPSTAD', '117 × 55 × 176 cm · white, 3 doors', 'kleppstad-wardrobe-with-3-doors-white-00441758', '£129')
carcass('Enamel', 1.17, .55, 1.76, .06)
doors('Enamel', 1.17, .55, 1.76, 3, .06, handle='Satin black')

none('Clear wardrobe recess')

slot('curtains', 'bedroom', 'Curtains', 'highDecor', 'Angled facade', (5.0,5*SLOPE), A)
listed('Linen drapes', 'Ivory', turn=A)

def drapes(m, rod_m='Satin black'):
    rod(rod_m, (-1.24, 2.235, .14), (1.24, 2.235, .14), .012, count=12)
    for s in (-1, 1):
        cyl(rod_m, s*1.25, .14, 2.21, 2.26, .02, n=12)
        for j in range(8):
            x = s*(.76+j*.052)
            cyl(m, x, .15+.02*(j % 2), .02, 2.22, .03, .026, 12)

for key, name, size, slug, price, m in [
    ('masterrot', 'MÄSTERROT', '2 × 145 × 250 cm · white grid', 'maesterrot-curtains-1-pair-white-white-grid-with-heading-tape-30602523', '£15', 'Curtain white'),
    ('sanela', 'SANELA', '2 × 140 × 250 cm · light beige velvet', 'sanela-curtains-1-pair-light-beige-with-heading-tape-40589880', '£59', 'Sanela'),
    ('majgull', 'MAJGULL', '2 × 145 × 250 cm · grey block-out', 'majgull-block-out-curtains-1-pair-grey-with-heading-tape-50417812', '£40', 'Majgull')]:
    ikea(key, name, size, slug, price)
    drapes(m)
none('Bare window')

SCONCES = [((6.65,3.535), pi/2), ((3.63,2.682), -pi/2)]
slot('sconces', 'bedroom', 'Wall lights', 'upper', 'Entry and bedside', *SCONCES[0])
slots['sconces']['twin'] = 'Lounge divider'
listed('Black arm sconces', 'Fabric shade', turn=pi/2)

def ranarp():
    box('Off-white', 0, 1.5, .01, .07, .1, .02, .006)
    rod('Off-white', (0, 1.5, .02), (0, 1.53, .2), .008, count=10)
    rod('Off-white', (0, 1.505, .25), (0, 1.555, .17), .07, .06, 28)
    cyl('Light', 0, .25, 1.505, 1.506, .055, n=20)

def arstid():
    box('Brass', 0, 1.45, .01, .06, .12, .02, .006)
    rod('Brass', (0, 1.45, .02), (0, 1.62, .3), .006, count=10)
    cyl('Brass', 0, .3, 1.6, 1.64, .008, n=10)
    cyl('Linen', 0, .3, 1.6, 1.74, .08, .065, 28)
    cyl('Light', 0, .3, 1.6, 1.602, .072, n=24)

for key, name, size, slug, price, build in [
    ('ranarp', 'RANARP', 'Ø 14 cm head × 34 cm · off-white', 'ranarp-wall-clamp-spotlight-off-white-50231324', '£25 each', ranarp),
    ('arstid', 'ÅRSTID', 'Ø 16 cm shade × 38 cm · brass/white', 'arstid-wall-lamp-brass-white-20330325', '£19 each', arstid)]:
    o = ikea(key, name, size, slug, price)
    build()
    twin(o, *SCONCES[1])
    build()
none('No wall lights')

# ---------------------------------------------------------------- walk-in wardrobe
slot('walkin', 'walkin', 'Open storage', 'storage', 'Wardrobe end', (8.07,2.58), pi/2)
listed('Oak shelves and rail', '116 × 39 cm (estimate)', turn=pi/2)

def boaxel(shelf):
    solid(-.31, 0, .31, .4)
    box('Enamel', 0, 2.0, .01, .62, .02, .02, .003)
    for x in (-.3, .3):
        box('Enamel', x, 1.4, .008, .025, 1.2, .016, .003)
    for y in (1.88, 1.5):
        box(shelf, 0, y, .2, .6, .02, .4, .004)
        for x in (-.28, .28):
            rod('Enamel', (x, y-.12, .01), (x, y-.01, .36), .006, count=8)
    for x in (-.28, .28):
        box('Enamel', x, 1.42, .2, .012, .025, .38, .003)
    rod('Chrome', (-.29, 1.4, .2), (.29, 1.4, .2), .011, count=12)
    for i, m in enumerate(['Linen', 'Blue ink', 'Chalk', 'Olive', 'Throw']):
        x = -.2+i*.1
        rod('Ink', (x, 1.4, .2), (x, 1.36, .2), .003, count=6)
        box(m, x, 1.06, .2, .05, .6, .36, .02)
    box('Enamel', 0, .55, .2, .6, .015, .38, .003)
    for side in (-1, 1):
        box('Enamel', side*.3, .45, .2, .01, .2, .38, .002)
    for j in range(12):
        box('Enamel', -.28+j*.05, .45, .385, .004, .19, .004)
    for y, m in [(1.9, 'Linen'), (1.94, 'Clay book'), (1.52, 'Chalk')]:
        box(m, -.12, y+.02, .2, .3, .04, .3, .01)

ikea('boaxel-white', 'BOAXEL', '62 × 40 × 201 cm · white', 'boaxel-wardrobe-combination-white-s19332368', '£114')
boaxel('Enamel')
ikea('boaxel-oak', 'BOAXEL', '62 × 40 × 201 cm · white/oak', 'boaxel-wardrobe-combination-white-oak-s09575786', '£114')
boaxel('Boaxel oak')
none('Empty alcove')

# ---------------------------------------------------------------- hall
slot('hallmirror', 'hall', 'Mirror', 'wallArt', 'Bathroom', (3.058,7.19), pi)
listed('Frameless pebble', '58 × 74 cm (estimate)', turn=pi)
yc = 1.46
ikea('lindbyn', 'LINDBYN', 'Ø 80 cm · gold-colour', 'lindbyn-mirror-gold-colour-80485569', '£65')
rod('Brass', (0, yc, 0), (0, yc, .02), .4, count=72)
rod('Mirror', (0, yc, .02), (0, yc, .021), .388, count=72)
ikea('nissedal', 'NISSEDAL', '65 × 65 cm · white', 'nissedal-mirror-white-20605485', '£15')
box('Joinery', 0, yc, .012, .65, .65, .024, .003)
box('Mirror', 0, yc, .0245, .59, .59, .002)
ikea('stockholm', 'STOCKHOLM', 'Ø 60 cm · oak veneer', 'stockholm-mirror-oak-veneer-50591585', '£49')
rod('Natural oak', (0, yc, 0), (0, yc, .03), .3, count=64)
rod('Mirror', (0, yc, .03), (0, yc, .031), .285, count=64)
box('Natural oak', 0, yc-.29, .05, .3, .02, .1, .006)
none('Bare wall')

slot('runner', 'hall', 'Runner', 'furniture', None, (4.435,6.72), 0)
listed('Grey runner', '289 × 59 cm (estimate)')
ikea('lohals', 'LOHALS runner', '80 × 250 cm · natural jute', 'lohals-runner-flatwoven-natural-50515105', '£59')
box('Jute', 0, .005, 0, 2.5, .01, .8, .004)
for s in (-1, 1):
    box('Bamboo', 0, .0102, s*.37, 2.49, .0006, .015)
ikea('lokaltag', 'LOKALTÅG', '80 × 250 cm · beige/grey, low pile', 'lokaltag-rug-low-pile-beige-grey-20623234', '£30')
box('Runner', 0, .005, 0, 2.5, .01, .8, .004)
for s in (-1, 1):
    box('Runner grey', 0, .0102, s*.33, 2.42, .0006, .05)
    box('Runner grey', s*1.17, .0102, 0, .05, .0006, .66)
for i in range(5):
    box('Runner grey', -.9+i*.45, .0103, 0, .16, .0006, .16)
    box('Runner', -.9+i*.45, .0105, 0, .08, .0006, .08)
none('Bare floor')

order = list(slots)

# Existing cupboards can be cleared or replaced by movable storage in the same recess.
slot('hallstore', 'hall', 'Hall cupboards', 'storage', 'Hall cupboards back', (5.56,8.095), pi)
listed('Two fitted stores', '217 × 90.5 cm (estimate)', turn=pi)
none('Clear hall recess')
slot('officestore', 'office', 'Office cupboard', 'storage', 'Study and shower', (.3025,9.155), pi)
listed('Corner cupboard', '59.5 × 60 cm (estimate)', turn=pi)
none('Clear study corner')
