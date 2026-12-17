"""Guest dining: extendable tables, benches and folding chairs from IKEA UK, read on 17/12/2026
(research/ikea-dining.json). Each extendable table appears twice, closed and extended, so a layout can
show both. Models are scaled by build.py to the published size; shapes and colours are approximations.
Front faces +z, the floor is y = 0, and the footprint is centred on the origin.
"""
from geometry import mat, box, rod, cyl
from catalogue import product, disc

mat('Stained ash', 'a8825c', 10)
mat('Birch', 'e3c79c', 10)
mat('Beech', 'd6ae7c', 10)
mat('Acacia', '9a6440', 10)

def seams(m, w, d, y, gaps):
    # Thin joins where a leaf sits in the top.
    for x in gaps:
        box(m, x, y+.0006, 0, .004, .0012, d-.02)

# ---------------------------------------------------------------- extendable tables
for key, w, label in [('alhult', 120, 'Beige/brown · 120 cm, closed'), ('alhult-ext', 170, 'Beige/brown · 170 cm, extended')]:
    product(key, 'ÅLHULT', 'Dining', label, w, 80, 75, 'alhult-extendable-table-beige-brown-60597921', price='£149')
    W = w/100
    box('Stained ash', 0, .7375, 0, W, .025, .80, .006)
    if w == 170: seams('Shadow', W, .80, .75, (-.25, .25))
    for s in (-1, 1):
        box('Stained ash', 0, .675, s*.33, W-.16, .08, .022, .004)
        box('Stained ash', s*(W/2-.08), .675, 0, .022, .08, .62, .004)
        for t in (-1, 1):
            rod('Stained ash', (s*(W/2-.07), 0, t*.33), (s*(W/2-.075), .725, t*.335), .019, .024, 4)

for key, w, label in [('vihals', 120, 'White · 120 cm, closed'), ('vihals-ext', 180, 'White · 180 cm, extended')]:
    product(key, 'VIHALS', 'Dining', label, w, 74, 75, 'vihals-extendable-table-white-20589777', price='£99')
    W = w/100
    box('Enamel', 0, .74, 0, W, .02, .74, .004)
    if w == 180: seams('Shadow', W, .74, .75, (-.30, .30))
    for s in (-1, 1):
        box('Enamel', 0, .70, s*.33, W-.08, .06, .02, .003)
        for t in (-1, 1):
            box('Enamel', s*(W/2-.03), .365, t*.33, .035, .73, .035, .004)

for key, w, label in [('rosentorp', 110, 'White · Ø110 cm, closed'), ('rosentorp-ext', 155, 'White · 155 × 110 cm, extended')]:
    product(key, 'ROSENTORP', 'Dining', label, w, 110, 75, 'rosentorp-extendable-table-white-80568239', circular=w == 110, price='£349')
    if w == 110: disc('Enamel', .55, .75, .028, .008)
    else:
        cyl('Enamel', 0, 0, .722, .75, .775, n=72, aspect=.55/.775)
        seams('Shadow', 1.55, .9, .75, (-.225, .225))
    cyl('Enamel', 0, 0, .68, .722, .30, n=48)
    cyl('Enamel', 0, 0, .14, .68, .075, .06, 32)
    for s in (-1, 1):
        for t in (-1, 1):
            rod('Enamel', (0, .2, 0), (s*.30, .008, t*.30), .03, .022, 12)
            cyl('Feet', s*.30, t*.30, 0, .008, .022)

for key, w, label in [('norden-1', 89, 'Birch · one leaf up, 89 cm'), ('norden', 152, 'Birch · both leaves up, 152 cm')]:
    product(key, 'NORDEN gateleg', 'Dining', label, w, 80, 74, 'norden-gateleg-table-birch-90423887', price='£249')
    W = w/100
    # The fixed middle carries the drawers; one leaf hangs down when only one is up.
    mid = -W/2+.13 if w == 89 else 0
    box('Birch', mid, .41, 0, .26, .62, .76, .004)
    for t in (-1, 1):
        for y in (.30, .50):
            box('Shadow', mid, y, t*.381, .2, .004, .002)
    box('Birch', 0, .728, 0, W, .024, .80, .005)
    seams('Shadow', W, .80, .74, [mid-.13, mid+.13] if w == 152 else [mid+.13])
    if w == 89: box('Birch', mid-.13+.012, .42, 0, .022, .56, .78, .004)
    for s in ((-1, 1) if w == 152 else (1,)):
        rod('Birch', (s*(W/2-.08), 0, 0), (s*(W/2-.08), .716, 0), .02, .02, 12)
        box('Birch', s*(W/2-.24), .69, 0, .30, .03, .03, .004)
    for t in (-1, 1):
        box('Birch', mid, .05, t*.33, .26, .1, .06, .006)

# ---------------------------------------------------------------- benches
product('alhult-bench', 'ÅLHULT bench', 'Benches', 'Beige/brown · 103 cm', 103, 36, 45, 'alhult-bench-beige-brown-60603093', price='£70')
box('Stained ash', 0, .4375, 0, 1.03, .025, .36, .005)
for s in (-1, 1):
    box('Stained ash', s*.44, .39, 0, .02, .07, .28, .003)
    for t in (-1, 1):
        rod('Stained ash', (s*.455, 0, t*.14), (s*.45, .425, t*.14), .017, .021, 4)
box('Stained ash', 0, .39, .14, .86, .07, .02, .003)
box('Stained ash', 0, .39, -.14, .86, .07, .02, .003)

product('skogsta-bench', 'SKOGSTA bench', 'Benches', 'Acacia/black · 120 cm, storage shelf', 120, 46, 45, 'skogsta-bench-with-storage-acacia-black-10593807', price='£125')
for i in range(4):
    box('Acacia', -.45+.3*i, .435, 0, .295, .03, .46, .004)
for s in (-1, 1):
    for t in (-1, 1):
        box('Satin black', s*.57, .21, t*.2, .045, .42, .045, .004)
    box('Satin black', s*.57, .38, 0, .04, .05, .36, .003)
    box('Satin black', 0, .38, s*.2, 1.1, .05, .03, .003)
box('Satin black', 0, .11, 0, 1.1, .018, .40, .003)

# ---------------------------------------------------------------- folding chairs (front at +z)
def folding(frame, seat_m, back_m, w, d, h, seat_y=.46, r=.012):
    for i in (-1, 1):
        x = i*(w/2-.03)
        rod(frame, (x, 0, d/2-.03), (x, h-.02, -d/2+.05), r, r, 10)
        rod(frame, (x, 0, -d/2+.03), (x, seat_y-.01, d/2-.08), r, r, 10)
    box(seat_m, 0, seat_y, .02, w-.06, .025, d-.18, .008)
    box(back_m, 0, h-.12, -d/2+.07, w-.08, .17, .02, .006, -.1)

product('froesvi', 'FRÖSVI', 'Chairs', 'Beech · folding', 44, 51, 77, 'froesvi-folding-chair-beech-70534315', price='£20')
folding('Beech', 'Beech', 'Beech', .44, .51, .77, .46, .014)
for i in range(4):
    box('Shadow', 0, .4732, -.08+.06*i, .36, .001, .004)

product('vihals-chair', 'VIHALS', 'Chairs', 'White · folding', 43, 47, 80, 'vihals-folding-chair-white-30569104', price='£15')
folding('Enamel', 'Enamel', 'Enamel', .43, .47, .80, .45, .01)

product('gunde', 'GUNDE', 'Chairs', 'Black · folding', 41, 45, 78, 'gunde-folding-chair-black-00217797', price='£12')
folding('Chrome', 'Satin black', 'Satin black', .41, .45, .78, .45, .01)
