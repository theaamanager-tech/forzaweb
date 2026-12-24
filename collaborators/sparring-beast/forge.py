from pathlib import Path
from math import pi, sin, cos, radians, sqrt
import sys
import bpy
import numpy as np
from mathutils import Vector, Matrix

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE))
from paint import PALETTE

V = Vector
X, Y, Z = V((1, 0, 0)), V((0, 1, 0)), V((0, 0, 1))
TURN = Matrix.Rotation(radians(13), 4, 'Z')
pts, wts, faces, uvs, mats, soft = [], [], [], [], [], []
side = 1
tiles = {k: i for i, k in enumerate(PALETTE)}
metal = {'gold', 'bronze', 'glint', 'copper', 'plate', 'slate', 'ebony', 'wine', 'obsidian', 'quartz'}
lit = {'ruby', 'flare', 'ember', 'sun', 'solar'}
matindex = {k: 2 if k in lit else 1 if k in metal else 0 for k in tiles}

def cl(x, lo=0., hi=1.):
    return max(lo, min(x, hi))

def fit(point):
    x,y,z = point
    return V((.844*x-.105*max(0,x-.963), .951*y, .984*z))

def mix(a, b, t):
    if t <= 0.0001:
        return a
    if t >= 0.9999:
        return b
    return {a: 1 - t, b: t}

def pt(pos, w):
    x, y, z = pos
    pts.append(V((x, y * side, z)))
    wts.append(w)
    return len(pts) - 1

def face(idx, color, uv=None, smooth=False):
    if uv is None:
        uv = [(0.4, 0.5)] * len(idx)
    q = tiles[color]
    u0, v0 = q % 8 + .065, 3 - q // 8 + .065
    tex = [((u0 + cl(u) * .87) / 8, (v0 + cl(v) * .87) / 4) for u, v in uv]
    faces.append(idx if side == 1 else idx[::-1])
    uvs.extend(tex if side == 1 else tex[::-1])
    mats.append(matindex[color])
    soft.append(smooth)

def ringjoin(a, b, color, ta, tb, smooth=True):
    for j in range(len(a)):
        k = (j + 1) % len(a)
        face((a[j], a[k], b[k], b[j]), color, (ta[j], ta[j+1], tb[j+1], tb[j]), smooth)

def tube(rows, w, colors, n=12, guide=Y, shade='round', smooth=True, roll=0, crest=0, caps=True, orient=None, bias=0, power=1):
    centers = [V(r[:3]) for r in rows]
    colors = colors if isinstance(colors, list) else [colors] * (len(rows)-1)
    nt = len(rows) - 1
    last = prev = oldU = None
    for i, (r, p) in enumerate(zip(rows, centers)):
        t = i / nt
        tangent = (centers[min(nt, i+1)] - centers[max(0, i-1)]).normalized()
        if orient is not None:
            tangent = V(orient).normalized()
        a = V(guide)
        if abs(a.dot(tangent)) > .992:
            a = oldU if oldU is not None else X
        v = tangent.cross(a).normalized()
        u = v.cross(tangent)
        if oldU is not None and u.dot(oldU) < 0:
            u = -u
            v = -v
        oldU = u
        ids, paint = [], []
        for j in range(n + 1):
            ang = 2 * pi * j / n + roll
            c, s = cos(ang), sin(ang)
            d = u * c + v * s
            if j != n:
                def sp(x):
                    return abs(x) ** power * (-1 if x < 0 else 1)
                shape = u * (sp(c) * r[3]) + v * (sp(s) * r[4] * (1 + crest * abs(s) ** 12))
                ids.append(pt(p + shape, w if len(r) < 6 else r[5]))
            if shade == 'round':
                level = .53 + .39 * d.z - .11 * d.x + .12 * (t - .5)
            elif shade == 'axe':
                level = .09 + .85 * t + .12 * d.z - .05 * d.x
            elif shade == 'sword':
                level = .33 + .30 * t + .15 * d.z + .18 * abs(s) + .13 * s
            elif shade == 'stripe':
                level = .53 - .16 * d.x + .26 * d.z + .12 * cos(ang * 3)
            elif isinstance(shade, list):
                level = shade[i] + .14 * d.z - .065 * d.x
            else:
                level = shade(t, d, c, s, p)
            paint.append((j / n, level + bias))
        if last is not None:
            ringjoin(last, ids, colors[i-1], prev, paint, smooth)
        elif caps:
            face(ids[::-1], colors[0], paint[:n][::-1], False)
        last, prev = ids, paint
    if caps:
        face(last, colors[-1], prev[:n], False)

def oval(center, radii, w, color, n=12, m=8, axis=Z, guide=X, shade='axe', bias=0, flat=0, power=1):
    rx, ry, rz = radii
    rows = []
    for j in range(m + 1):
        a = (j / m - .5) * (pi - .09)
        rows.append((*V(V(center) + V(axis).normalized() * (sin(a) * rz)), rx * cos(a), ry * cos(a)))
    tube(rows, w, color, n, guide, shade, smooth=not flat, bias=bias, power=power)

def bez(p, q, r, t):
    return V(p) * (1 - t) ** 2 + V(q) * (2 * (1 - t) * t) + V(r) * t ** 2

def thorn(a, b, c, width, depth, w, color, n=8, guide=Y, style='claw', smooth=True, bias=0, crest=.08):
    profiles = {
        'claw': [(0, .82), (.15, 1), (.38, .87), (.65, .57), (.86, .26), (1, .025)],
        'leaf': [(0, .33), (.18, .87), (.38, 1), (.65, .71), (.86, .33), (1, .015)],
        'tuft': [(0, .51), (.24, 1), (.5, .87), (.74, .5), (1, .018)],
        'spur': [(0, .97), (.26, .91), (.58, .63), (.84, .26), (1, .018)],
        'line': [(0, .06), (.22, .96), (.61, .87), (1, .05)],
    }
    rows = [(*bez(a, b, c, t), width * s, depth * s) for t, s in profiles[style]]
    tube(rows, w, color, n, guide, 'axe' if style in ('claw', 'spur') else 'sword', smooth, crest=crest, bias=bias)

def stroke(a, b, c, size, w, color):
    d = (V(c) - V(a)).normalized()
    thorn(a, b, c, size, size, w, color, 5, Y if abs(d.y) < .87 else Z, style='line')

def frame(o, normal=(0, -1, 0), right=X):
    n = V(normal).normalized()
    y = n.cross(V(right)).normalized()
    x = y.cross(n)
    return lambda u=0, v=0, h=0: V(o) + x * u + y * v + n * h

def inset(f, u, v, h, sx=1, sy=1, ang=0):
    ca, sa = cos(radians(ang)), sin(radians(ang))
    return lambda x=0, y=0, z=0: f(u + x*sx*ca - y*sy*sa, v + x*sx*sa + y*sy*ca, h + z)

def polyellipse(rx, ry, n=16, tilt=0):
    return [(rx * cos(2*pi*i/n + tilt), ry * sin(2*pi*i/n + tilt)) for i in range(n)]

def rounded(poly, fac):
    out = []
    for i, p in enumerate(poly):
        for j in (-1, 1):
            q = poly[(i+j) % len(poly)]
            out.append((p[0]*(1-fac)+q[0]*fac, p[1]*(1-fac)+q[1]*fac))
    return out

def relief(f, poly, w, layers, center=(0, 0), smooth=False, bevel=0, back=True, twist=0):
    if sum(x * v - y * u for (x, y), (u, v) in zip(poly, poly[1:] + poly[:1])) < 0:
        poly = poly[::-1]
    if bevel:
        poly = rounded(poly, bevel)
    n = len(poly)
    xl, xr = min(p[0] for p in poly), max(p[0] for p in poly)
    yl, yr = min(p[1] for p in poly), max(p[1] for p in poly)
    def uv(x, y, bias):
        u, v = (x-xl) / (xr-xl), (y-yl) / (yr-yl)
        return (u, .11 + .77 * v + .14 * (.5 - u) + bias)
    old = prev = None
    for a, h, col, *bias in layers:
        b = bias[0] if bias else 0
        if a == 0:
            idx = pt(f(*center, h), w)
            for j in range(n):
                k = (j+1) % n
                face((old[j], old[k], idx), col, (prev[j], prev[k], uv(*center, b)), smooth)
            break
        ids, tx = [], []
        for u, v in poly:
            x, y = center[0] * (1-a) + u*a, center[1] * (1-a) + v*a
            ids.append(pt(f(x, y, h + twist*x*y), w))
            tx.append(uv(x, y, b))
        if old is not None:
            ringjoin(old, ids, col, prev + prev[:1], tx + tx[:1], smooth)
        elif back:
            face(ids[::-1], col, tx[::-1])
        old, prev = ids, tx

def enamel(f, poly, w, base='plate', amount=1, edge='gold', center=(0, 0), chamfer=.065):
    relief(f, poly, w, [
        (.92, -.06 * amount, 'ink', -.25), (1, -.01 * amount, 'ink', -.19),
        (.993, .009 * amount, 'bronze'), (.944, .029 * amount, edge, .28),
        (.858, .038 * amount, edge, .01), (.823, .028 * amount, 'bronze', -.1),
        (.787, .033 * amount, 'ink', -.08), (.68, .054 * amount, base, .15),
        (0, .089 * amount, base, .07)], center, bevel=chamfer)

def mark(f, poly, w, color, rise=.004, bias=.03, center=(0, 0)):
    relief(f, poly, w, [(1, 0, color, bias), (0, rise, color, bias+.14)], center, back=False)

def jewel(f, rx, ry, w, size=1, shape=None):
    poly = shape or [(0, ry), (.76*rx, .49*ry), (rx, .08*ry), (.87*rx, -.23*ry), (0, -ry),
                     (-.87*rx, -.23*ry), (-rx, .08*ry), (-.76*rx, .49*ry)]
    relief(f, poly, w, [(1, -.024*size, 'ink'), (1, 0, 'ink'), (.935, .018*size, 'glint', .19),
                        (.81, .012*size, 'bronze'), (.762, .009*size, 'obsidian'),
                        (.624, .031*size, 'ruby', .14), (.35, .062*size, 'ember', .26),
                        (0, .077*size, 'flare', .38)], center=(-rx*.07, ry*.075))
    shape = [(0, ry*.44), (rx*.146, ry*.07), (rx*.39, ry*.006), (rx*.123, -ry*.066),
             (0, -ry*.348), (-rx*.117, -ry*.07), (-rx*.337, ry*.01), (-rx*.133, ry*.086)]
    mark(inset(f, -rx*.058, .041*ry, .076*size), shape, w, 'solar', .006*size, .19)

def cuff(a, b, r0, r1, w, c='plate', n=12, ratio=1):
    a, b = V(a), V(b)
    profile = [(0, .92), (.04, 1.015), (.122, 1.027), (.184, .993),
               (.23, .972), (.77, .937), (.81, .997), (.947, 1.015), (1, .94)]
    rows = []
    for t, s in profile:
        r = (r0 * (1-t) + r1*t) * s
        rows.append((*a.lerp(b, t), r, r*ratio))
    tube(rows, w, ['bronze','glint','gold','ink',c,'bronze','gold','bronze'], n,
         shade=[.28,.59,.75,.47,.37,.67,.47,.72,.38])

def body():
    A, B, C, D = 'Chest', 'Spine', 'Pelvis', 'Neck'
    tube([
        (-1.011, 0, 1.308, .132, .127, D),
        (-.926, 0, 1.288, .286, .341, mix(D,A,.22)),
        (-.816, 0, 1.230, .358, .434, mix(D,A,.58)),
        (-.711, 0, 1.201, .431, .484, mix(D,A,.89)),
        (-.535, 0, 1.190, .468, .521, A),
        (-.364, 0, 1.176, .477, .527, A),
        (-.146, 0, 1.188, .443, .454, mix(A,B,.37)),
        (.068, 0, 1.202, .376, .379, mix(A,B,.82)),
        (.238, 0, 1.211, .329, .332, mix(B,C,.32)),
        (.397, 0, 1.211, .331, .344, mix(B,C,.65)),
        (.577, 0, 1.199, .372, .386, C),
        (.732, 0, 1.188, .358, .357, C),
        (.878, 0, 1.185, .283, .283, C),
        (.975, 0, 1.199, .153, .148, C),
        (1.002, 0, 1.208, .061, .057, C),
    ], A, 'fur', 24)
    h = 'Head'
    tube([(-.506,0,1.394,.36,.295,A), (-.648,0,1.404,.385,.319,mix(A,D,.49)),
          (-.795,0,1.406,.355,.314,D), (-.943,0,1.39,.33,.286,mix(D,h,.42)),
          (-1.03,0,1.361,.276,.251,h)], D, 'smoke', 18)
    thorn((-.729,0,1.378),(-.973,0,1.083),(-.746,0,.594),.287,.18,A,'mane',12,style='leaf')
    thorn((-.793,0,1.24),(-1.018,0,1.024),(-.858,0,.707),.177,.142,A,'cream',10,style='leaf')
    armor_back()

def armor_back():
    for x, z, ry, rz, length, w, color in [
            (.696,1.191,.376,.422,.435,'Pelvis','slate'),
            (.416,1.203,.398,.431,.425,mix('Pelvis','Spine',.38),'plate'),
            (.146,1.22,.436,.457,.443,'Spine','slate'),
            (-.127,1.243,.486,.491,.49,mix('Spine','Chest',.75),'plate'),
            (-.39,1.273,.537,.519,.49,'Chest','slate')]:
        profile = [(0,-.045),(.015,.0),(.14,.019),(.45,.043),(.78,.045),
                   (.826,.036),(.855,.033),(.932,.046),(.978,.04),(1,.017),(.991,-.018),(.93,-.046)]
        colors = ['ink','slate',color,color,color,'ink','gold','glint','bronze','ink','ink']
        n = 18
        last = None
        for i, (t, r) in enumerate(profile):
            ids, tx = [], []
            for j in range(n + 1):
                a = (j / n - .5) * 2.95
                f = abs(a/1.475)
                pos = (x + (t-.55)*length - .07*f + .083*(1-f)**4 + .097*f**7,
                       (ry+r-.027*f**6) * sin(a), z + (rz+r+.038*(1-f)**9) * cos(a) - .088*f**5)
                ids.append(pt(pos, w))
                tx.append((t,.31+.43*cos(a)+.04*sin(a*2) + .10 * ((i % 3) - 1)))
            if last:
                for j in range(n):
                    face((last[j],ids[j],ids[j+1],last[j+1]),colors[i-1],(uv[j],tx[j],tx[j+1],uv[j+1]),True)
            last, uv = ids, tx
        if x < .66:
            z += rz + .054
            scale = 1 - .51*(x+.4)
            thorn((x-.121,0,z-.058),(x+.004,0,z+.189*scale),(x+.23*scale,0,z+.232*scale),
                  .097*scale,.094*scale,w,['bronze','gold','wine','quartz','glint'],8,
                  style='leaf',smooth=False,crest=.21)

def head():
    h, j = 'Head', 'Jaw'
    tube([(-1.428,0,1.285,.064,.033), (-1.395,0,1.29,.123,.077),
          (-1.334,0,1.321,.173,.143),(-1.282,0,1.358,.213,.194),
          (-1.201,0,1.369,.282,.269),(-1.123,0,1.375,.327,.306),
          (-1.017,0,1.388,.35,.331),(-.898,0,1.397,.329,.321),
          (-.799,0,1.399,.266,.258),(-.731,0,1.378,.144,.151),
          (-.721,0,1.357,.073,.092)],h,'coat',22,shade='round')
    tube([(-1.423,0,1.136,.085,.031),(-1.336,0,1.111,.165,.059),
          (-1.194,0,1.104,.188,.075),(-1.078,0,1.126,.211,.101,mix(h,j,.27)),
          (-.962,0,1.154,.216,.124,mix(h,j,.38)),(-.887,0,1.157,.12,.102,h)],h,'maw',14)
    tube([(-1.435,0,1.019,.06,.037),(-1.407,0,1.006,.115,.071),(-1.33,0,.999,.132,.083),
          (-1.218,0,1.005,.155,.095),(-1.10,0,1.033,.185,.115),
          (-.978,0,1.107,.228,.153,mix(j,h,.23)),(-.884,0,1.159,.184,.158,mix(j,h,.58)),
          (-.845,0,1.192,.072,.081,h)],j,'smoke',16)
    tube([(-1.447,0,1.049,.073,.024),(-1.402,0,1.046,.126,.033),
          (-1.313,0,1.043,.15,.037),(-1.185,0,1.065,.177,.048),
          (-1.05,0,1.113,.201,.053,mix(j,h,.12)),(-.95,0,1.161,.17,.087,mix(j,h,.44))],j,'ink',14)
    oval((-1.27,0,1.078),(.165,.113,.032),j,'tongue',12,6)
    thorn((-1.295,0,.993),(-1.243,0,.87),(-1.045,0,.883),.131,.082,j,'cream',9,style='tuft')
    tube([(-1.506,0,1.197,.072,.042),(-1.478,0,1.191,.146,.079),
          (-1.394,0,1.193,.202,.11),(-1.292,0,1.21,.236,.126),
          (-1.184,0,1.23,.244,.117),(-1.075,0,1.245,.222,.103)],
         h,'cream',16,power=.78)
    tube([(-1.551,0,1.285,.077,.032),(-1.526,0,1.287,.117,.059),
          (-1.487,0,1.282,.143,.077),(-1.439,0,1.274,.12,.081),
          (-1.392,0,1.28,.076,.059)],h,'ebony',14,power=.75)
    stroke((-1.503,0,1.283),(-1.517,0,1.193),(-1.488,0,1.152),.008,h,'ink')
    front = frame((-1.532,0,1.325),(-.77,0,.64),(0,-1,0))
    mark(front,[(-.093,-.006),(-.041,.022),(.047,.022),(.094,-.007),(0,.002)],h,'ash',.006)
    tube([(-1.466,0,1.347,.066,.041),(-1.363,0,1.428,.154,.078),
          (-1.257,0,1.535,.249,.112),(-1.167,0,1.597,.306,.128),
          (-1.041,0,1.622,.322,.132),(-.936,0,1.617,.32,.117),
          (-.849,0,1.588,.28,.109),(-.82,0,1.578,.251,.103),(-.801,0,1.572,.206,.078)],
         h,['plate','plate','plate','ebony','ebony','ebony','gold','bronze'],16)
    front = frame((-1.318,0,1.584),(-.817,0,.576),(0,-1,0))
    enamel(front, [(0,-.282),(-.076,-.189),(-.133,-.058),(-.253,.043),(-.263,.174),
                   (-.135,.135),(0,.231),(.135,.135),(.263,.174),(.253,.043),
                   (.133,-.058),(.076,-.189)],h,'slate',.91,center=(0,.034),chamfer=.043)
    jewel(inset(front,0,.025,.083),.089,.144,h,.68)
    mark(inset(front,0,-.152,.055),[(0,-.093),(-.023,.043),(0,.021),(.023,.043)],
         h,'glint',.009)
    thorn((-1.141,0,1.658),(-1.089,0,1.806),(-.903,0,1.876),.077,.098,h,
          ['bronze','gold','gold','glint'],8,style='spur',smooth=False)
    for k in [-1,1]:
        for x in [-.095,-.04]:
            thorn((-1.418,k*x,1.133),(-1.427,k*x,1.108),(-1.414,k*x,1.077),.025,.021,h,'tooth',6)

def face_side(suffix):
    h, j, e = 'Head','Jaw','Ear'+suffix
    thorn((-.952,-.232,1.503),(-.85,-.329,1.742),(-.696,-.436,1.879),
          .099,.13,e,'ebony',10,style='tuft',guide=X)
    ear = frame((-.846,-.387,1.704),(-.38,-.88,.2))
    relief(ear,[(-.119,-.137),(-.071,.036),(.137,.193),(.114,-.042),(.025,-.126)],
           e,[(.82,-.056,'ink'),(1,0,'ink'),(.86,.018,'bone'),(.73,.019,'gold'),
              (.63,.02,'ink'),(.44,.026,'wine'),(0,.029,'copper',.26)],bevel=.063)
    for x, y, z, ex, ey, ez, tx, ty, tz, r1, r2, mat in [
        (-.913,-.213,1.458,-.82,-.302,1.649,-.59,-.363,1.69,.115,.116,'mane'),
        (-.845,-.237,1.289,-.777,-.432,1.333,-.555,-.511,1.507,.165,.185,'cream'),
        (-.793,-.255,1.202,-.693,-.391,1.101,-.456,-.446,1.061,.12,.185,'mane'),
        (-.888,-.231,1.298,-.778,-.412,1.169,-.681,-.481,.917,.114,.166,'cream'),
        (-.905,-.193,1.207,-.885,-.292,1.059,-.757,-.389,.811,.114,.114,'ivory'),
        (-.748,-.201,1.112,-.79,-.305,.92,-.606,-.312,.78,.091,.139,'mane'),
        (-.974,-.137,1.144,-.936,-.241,1.002,-.873,-.312,.902,.107,.117,'cream')]:
        thorn((x,y,z),(ex,ey,ez),(tx,ty,tz),r1,r2,mix('Neck',h,.53),mat,8,style='tuft',crest=.26)
    thorn((-1.099,-.242,1.364),(-.945,-.392,1.438),(-.735,-.479,1.558),
          .077,.119,h,'cream',9,style='tuft')
    thorn((-1.181,-.204,1.283),(-.981,-.398,1.302),(-.678,-.531,1.384),
          .091,.14,h,'ivory',9,style='tuft',crest=.27)
    thorn((-1.102,-.234,1.238),(-.932,-.354,1.192),(-.752,-.491,1.123),
          .076,.106,h,'cream',9,style='tuft')
    thorn((-1.05,-.22,1.203),(-.973,-.306,1.137),(-.843,-.411,1.027),
          .069,.089,h,'ivory',8,style='tuft')
    cheek0 = frame((-1.009,-.438,1.333),(-.436,-.9,.08))
    def cheek(x,y,h):
        return cheek0(x,y,h-.039*(x/.16)**2-.018*(y/.1)**2)
    stripe = [(-.134,-.033),(-.091,.013),(.087,.044),(.164,.091),(.091,.006),(-.064,-.041)]
    relief(cheek,stripe,h,[(.83,-.056,'smoke'),(1,-.003,'smoke'),(.9,.004,'ink'),
           (.51,.007,'fur'),(0,.009,'fur')],center=(-.018,.004))
    mark(inset(cheek,-.001,.005,.011),[(-.099,-.014),(-.016,.01),(.093,.019),(.017,-.006)],
         h,'gold',.007)
    eye = frame((-1.243,-.276,1.375),(-.619,-.779,.059))
    eye = inset(eye,0,0,0,1.11,1.16)
    line = [(-.148,-.015),(-.093,-.068),(.004,-.077),(.076,-.043),(.179,.096),
            (.055,.08),(-.042,.033)]
    relief(eye,line,h,[(.81,-.066,'ink'),(1,.006,'ink',-.21),(.9,.031,'ink',-.24),
                       (0,.052,'obsidian',-.28)],bevel=.058)
    edge = [(-.123,-.018),(-.067,-.041),(.003,-.05),(.068,-.017),(.121,.066),
            (.061,.054),(-.011,.021)]
    relief(inset(eye,0,0,.046),edge,h,[(1,0,'ruby',.23),(.901,.005,'ember',.16),
              (.777,.01,'flare',.15),(.492,.014,'flare',.21),(0,.016,'solar',.03)],
           center=(-.013,.002),bevel=.054)
    iris = inset(eye,-.024,-.009,.06)
    mark(inset(iris,0,0,.005),[(0,.043),(.014,.007),(.006,-.019),(-.006,-.035),(-.019,.005)],h,'ink',.004,-.27)
    mark(inset(iris,-.016,.014,.011),polyellipse(.011,.008,7),h,'sun',.003,.26)
    mark(inset(eye,.031,-.064,.024),[(-.062,-.024),(.073,.013),(.013,-.027),(-.043,-.032)],
         h,'cream',.004)
    brow = inset(eye,.032,.092,.017,1.003,.884)
    enamel(brow,[(-.181,-.075),(-.189,.01),(-.112,.135),(.057,.187),(.241,.216),
                 (.204,.086),(.143,.003),(.028,-.041),(-.087,-.074)],h,'ebony',.61,center=(-.031,.076),chamfer=.057)
    mark(inset(brow,.034,.06,.049),[(-.124,-.035),(-.029,.021),(.139,.092),(.06,.01),(-.024,-.028)],h,'gold',.015)
    mark(inset(brow,.016,.062,.058),[(-.086,-.017),(.091,.061),(.028,.009)],h,'flare',.008)
    horn = [(-1.079,-.197,1.574,.119,.112),(-1.044,-.231,1.664,.131,.13),
            (-1.013,-.253,1.713,.119,.12),(-.997,-.259,1.737,.124,.122),
            (-.979,-.267,1.764,.108,.113),(-.938,-.277,1.821,.101,.108),
            (-.884,-.286,1.887,.087,.094),(-.819,-.288,1.945,.071,.081),
            (-.728,-.277,2.006,.056,.065),(-.612,-.251,2.059,.033,.039),
            (-.486,-.227,2.107,.002,.003)]
    tube(horn,h,['bronze','gold','glint','ink','bronze','bone','bone','ivory','ivory','tooth'],
         11,shade=[.28,.52,.85,.58,.33,.28,.39,.49,.66,.79,.96],crest=.11)
    thorn((-.993,-.363,1.722),(-.916,-.394,1.806),(-.755,-.345,1.953),
          .013,.022,h,'gold',6,style='line')
    thorn((-1.002,-.301,1.611),(-.929,-.421,1.677),(-.733,-.508,1.702),
          .064,.071,h,['bronze','gold','glint','ivory'],8,style='spur')
    oval((-1.365,-.116,1.205),(.138,.116,.105),h,'ivory',12,7)
    nostril = frame((-1.519,-.109,1.279),(-.657,-.735,.155))
    mark(inset(nostril,0,0,.013),[(-.051,-.002),(-.026,.017),(.012,.022),(.043,.013),
         (.036,-.004),(.003,.003),(-.014,-.014)],h,'ink',.003,-.32)
    for x, y, z, r in [(-1.429,-.219,1.221,.008),(-1.395,-.228,1.23,.009),(-1.381,-.23,1.206,.008),
                        (-1.345,-.226,1.217,.006)]:
        oval((x,y,z),(r,r*.8,r),h,'fur',6,4)
    stroke((-1.479,-.057,1.14),(-1.358,-.228,1.073),(-1.181,-.229,1.141),.022,h,'ink')
    stroke((-1.227,-.193,1.134),(-1.15,-.224,1.121),(-1.092,-.209,1.169),.023,h,'ink')
    fang = [(-1.336,-.169,1.167,.048,.061),(-1.35,-.181,1.129,.052,.073),
            (-1.36,-.19,1.09,.052,.072),(-1.371,-.198,1.035,.046,.065),
            (-1.372,-.201,.962,.038,.054),(-1.354,-.204,.889,.027,.039),
            (-1.318,-.205,.819,.015,.021),(-1.256,-.199,.756,.002,.003)]
    tube(fang,h,['ink','gold','tooth','tooth','tooth','tooth','ivory'],11,
         shade=[.15,.42,.59,.54,.71,.79,.89,1.0],crest=.15)
    for i in range(3):
        x, y = -1.249+.071*i, -.171-.005*i
        thorn((x,y,1.158+.018*i),(x-.008,y-.013,1.085+.016*i),
              (x+.021,y-.017,1.056+.017*i),.027,.033,h,'tooth',7)
    thorn((-1.412,-.092,1.047),(-1.449,-.097,1.098),(-1.453,-.097,1.166),.03,.039,j,'tooth',7)
    thorn((-1.198,-.141,1.069),(-1.193,-.158,1.109),(-1.178,-.164,1.148),.024,.028,j,'ivory',7)
    thorn((-1.052,-.152,1.062),(-1.027,-.27,1.051),(-.938,-.322,.974),
          .072,.064,j,'cream',7,style='tuft')

def shoulders():
    chest = 'Chest'
    f = frame((-.44,-.528,1.351),(-.14,-.968,.228))
    for idx, (x,y,h,scale) in enumerate([(.31,.104,-.08,1.),(.37,-.044,-.09,.88),(.31,-.164,-.091,.74)]):
        dl = inset(f,x,y,h,scale,scale)
        poly = [(-.182,.042),(-.084,.137),(.211,.116),(.324,.168),(.268,.018),
                (.167,-.093),(-.064,-.131),(-.133,-.084)]
        enamel(dl,poly,chest,'pearl' if idx == 0 else 'plate',.68,edge='gold',chamfer=.056)
        mark(inset(dl,.118,.024,.049),[(-.089,.018),(.063,.024),(.132,.06),(.07,.002),
              (-.062,-.023)],chest,'gold' if idx == 0 else 'copper',.014)
    oval((-.43,-.343,1.314),(.39,.233,.383),chest,'ink',16,11)
    poly=[(-.362,.135),(-.294,.288),(-.09,.394),(.105,.369),(.333,.266),(.431,.125),
          (.354,.109),(.375,-.012),(.266,-.196),(.034,-.334),(-.097,-.423),(-.271,-.201),(-.36,-.042)]
    enamel(f,poly,chest,'ebony',1.29,center=(-.007,.038),chamfer=.072)
    frame2 = inset(f,-.021,.029,.12,1,1,9)
    rays = [(-.24,.084),(-.151,.205),(.001,.277),(.133,.224),(.227,.116),
            (.275,.047),(.195,-.072),(.085,-.221),(-.034,-.305),(-.149,-.116),(-.249,.013)]
    relief(frame2,rays,chest,[(1,-.05,'ink'),(.978,-.022,'wine'),(.894,.001,'slate'),
           (.846,.016,'bronze'),(.805,.025,'glint'),(.738,.028,'gold'),(0,.031,'ink')],bevel=.035)
    jewel(inset(frame2,-.006,.008,.038),.194,.235,chest,1.46)
    for k in (-1,1):
        x = .259 * k
        mark(inset(f,x,.035,.096),[(-.019,-.003),(-.017,.061),(.018,.118),(.022,.021),
             (.006,-.079)],chest,'gold',.019)
        mark(inset(f,x,.043,.116),[(-.008,.004),(.005,.062),(.011,.007),(.002,-.033)],chest,'flare',.005)
    mark(inset(f,.04,.276,.093),[(-.095,.024),(-.011,.047),(.116,.021),(.185,-.018),(.043,.003),(-.009,-.026)],
         chest,'gold',.016)
    mark(inset(f,-.078,-.258,.085),[(-.072,.092),(-.008,.042),(.082,.075),(-.008,-.062)],
         chest,'glint',.017)
    for x,y,z,dx,dy,dz,sz in [
            (-.508,-.382,1.634,.237,-.134,.347,1.01),
            (-.35,-.401,1.609,.389,-.162,.27,.94),
            (-.185,-.374,1.552,.379,-.149,.181,.78)]:
        thorn((x,y,z),(x+dx*.29,y+dy*.48,z+dz*.702),(x+dx,y+dy,z+dz),
              sz*.102,sz*.119,chest,['ink','bronze','gold','bone','ivory'],9,guide=Y,
              style='claw',crest=.28)
    for x,z,sch,col in [(.205,1.331,.91,'plate'),(.412,1.301,.87,'ebony')]:
        q = frame((x,-.381,z),(.11,-.92,.389))
        q = inset(q,0,0,0,sch,sch)
        enamel(q,[(-.206,.103),(.002,.193),(.16,.151),(.26,.059),(.088,-.185),(-.12,-.147)],
               'Spine' if x < .3 else 'Pelvis',col,.68,edge='bronze',chamfer=.078)
        mark(inset(q,.021,.009,.06),[(-.061,.068),(.101,.129),(.058,.044),(-.064,-.096),(-.024,.033)],
             'Spine' if x < .3 else 'Pelvis','ember',.01)
    thorn((-.126,-.294,.983),(.079,-.286,.874),(.311,-.274,.848),.068,.091,
          'Spine','smoke',8,style='tuft')
    thorn((-.115,-.35,1.074),(.09,-.412,1.011),(.361,-.309,1.011),.053,.074,
          'Spine','fur',8,style='tuft')

FRONT = [(-.433,-.332,1.266),(-.203,-.365,.784),(-.555,-.402,.207),(-.905,-.402,.063)]
REAR = [(.624,-.277,1.195),(.331,-.311,.783),(.767,-.345,.414),(.655,-.359,.169),(.375,-.359,.067)]
TAIL = [(.806,0,1.236),(1.03,.009,1.144),(1.24,.026,1.202),(1.355,.06,1.43),
        (1.322,.105,1.691),(1.159,.133,1.916)]

def foreleg(suffix):
    upper, lower, paw = 'Humerus'+suffix, 'Forearm'+suffix, 'Hand'+suffix
    tube([(-.467,-.303,1.466,.101,.162,mix('Chest',upper,.49)),
          (-.433,-.338,1.319,.178,.241,mix('Chest',upper,.77)),
          (-.419,-.351,1.188,.2,.264),(-.396,-.368,1.066,.186,.238),
          (-.337,-.378,.943,.155,.22),(-.274,-.38,.848,.145,.192,mix(upper,lower,.19)),
          (-.239,-.38,.782,.134,.175,mix(upper,lower,.5)),
          (-.247,-.385,.696,.129,.174,mix(upper,lower,.787)),
          (-.306,-.385,.608,.129,.179,lower),(-.387,-.392,.493,.111,.163,lower),
          (-.481,-.399,.359,.111,.141,lower),(-.54,-.401,.253,.111,.144,mix(lower,paw,.21)),
          (-.564,-.401,.174,.129,.157,mix(lower,paw,.65)),(-.57,-.395,.12,.096,.109,paw)],
         upper,'fur',15,orient=(0,0,-1),shade=[.19,.23,.21,.36,.53,.67,.55,.41,.37,.42,.61,.51,.36,.32])
    thorn((-.316,-.357,.944),(-.135,-.407,.915),(.074,-.406,.812),
          .104,.119,upper,'coat',8,style='tuft')
    thorn((-.351,-.436,.92),(-.235,-.53,.81),(-.083,-.524,.751),
          .049,.091,upper,'smoke',7,style='tuft')
    thorn((-.274,-.367,.759),(-.065,-.359,.743),(.088,-.403,.907),
          .091,.096,lower,['bronze','gold','bone','ivory'],9,style='spur')
    cuff((-.257,-.38,.711),(-.492,-.403,.318),.169,.148,lower,'ebony',14,.97)
    br = frame((-.379,-.53,.512),(-.11,-.984,.143))
    br = inset(br,0,0,.002,1,1,-28)
    enamel(br,[(-.154,.211),(-.093,.224),(.086,.211),(.159,.252),(.136,.071),
               (.098,-.147),(.003,-.218),(-.11,-.133)],lower,'slate',.72,center=(0,.038))
    mark(inset(br,0,.039,.07),[(-.071,.086),(-.022,.087),(.013,.064),(.089,.123),(.033,.014),
               (.008,-.134),(-.026,-.038)],lower,'gold',.013)
    mark(inset(br,0,.054,.085),[(0,.062),(.028,.008),(.004,-.07),(-.026,.014)],lower,'ember',.005)
    cuff((-.488,-.408,.314),(-.526,-.408,.248),.139,.138,lower,'gold',12)
    feet(FRONT[-2],paw,1)

def hindleg(suffix):
    thigh, shin, ankle, paw = 'Thigh'+suffix, 'Shin'+suffix, 'Hock'+suffix, 'Foot'+suffix
    tube([(.643,-.236,1.41,.108,.144,mix('Pelvis',thigh,.49)),
          (.632,-.266,1.347,.172,.247,mix('Pelvis',thigh,.68)),
          (.609,-.293,1.213,.211,.306,mix('Pelvis',thigh,.82)),
          (.572,-.302,1.081,.211,.302),(.497,-.312,.962,.185,.268),
          (.411,-.319,.869,.157,.219,mix(thigh,shin,.09)),
          (.356,-.324,.795,.139,.178,mix(thigh,shin,.37)),
          (.373,-.327,.724,.128,.166,mix(thigh,shin,.68)),
          (.456,-.329,.649,.123,.161,shin),(.592,-.332,.569,.103,.157,shin),
          (.696,-.341,.499,.095,.135,mix(shin,ankle,.21)),
          (.753,-.345,.428,.089,.115,mix(shin,ankle,.52)),
          (.739,-.351,.359,.091,.107,mix(shin,ankle,.84)),(.695,-.356,.276,.087,.106,ankle),
          (.659,-.36,.189,.101,.106,mix(ankle,paw,.19)),(.648,-.36,.135,.109,.129,mix(ankle,paw,.55)),
          (.638,-.36,.112,.079,.09,paw)],
         thigh,'coat',16,orient=(0,0,-1),
         shade=[.17,.26,.4,.62,.57,.51,.47,.32,.34,.43,.46,.41,.57,.37,.25,.29,.27])
    thorn((.669,-.326,1.176),(.919,-.31,1.072),(1.017,-.287,1.158),
          .114,.112,thigh,'fur',9,style='tuft')
    thorn((.587,-.318,1.07),(.826,-.341,1.006),(.946,-.332,1.013),
          .096,.093,thigh,'smoke',9,style='tuft')
    h = mix('Pelvis',thigh,.74)
    haunch = frame((.603,-.495,1.252),(.105,-.969,.234))
    enamel(haunch,[(-.287,.167),(-.148,.266),(.099,.276),(.324,.168),(.411,.083),(.266,.064),
                    (.299,-.043),(.127,-.161),(-.052,-.331),(-.22,-.207),(-.283,-.053)],
           h,'plate',.887,center=(-.011,.036),chamfer=.055)
    sm = inset(haunch,-.006,.021,.077,1,1,-21)
    relief(sm,[(-.143,-.026),(-.125,.112),(-.071,.168),(.01,.105),(.19,.128),(.067,-.007),
               (.229,-.033),(.013,-.101),(-.093,-.214)],h,
           [(.994,-.011,'ink'),(.92,.013,'bronze'),(.85,.028,'gold',.21),(.742,.032,'gold'),(.58,.042,'slate'),
            (0,.061,'wine')],center=(-.028,.012),bevel=.045)
    mark(inset(sm,-.027,.019,.062),[(-.031,.095),(.004,.037),(.094,.049),(.011,-.037),
               (-.027,-.128),(-.043,-.017)],h,'ember',.014,.11)
    thorn((.539,-.289,1.44),(.772,-.379,1.548),(.967,-.452,1.664),
          .068,.072,h,['bronze','gold','bone','ivory'],8,style='spur')
    k = frame((.346,-.478,.807),(-.132,-.989,.049))
    enamel(k,[(-.141,.039),(-.081,.132),(.036,.138),(.138,.089),(.126,-.037),
              (-.005,-.146),(-.128,-.086)],mix(thigh,shin,.4),'ebony',.53,chamfer=.097)
    jewel(inset(k,-.014,.005,.045),.049,.077,mix(thigh,shin,.4),.38)
    cuff((.527,-.339,.617),(.687,-.343,.478),.121,.095,shin,'plate',12)
    thorn((.685,-.346,.495),(.834,-.379,.503),(.964,-.353,.615),
          .067,.071,shin,['ink','bronze','gold','ivory'],8,style='spur')
    cuff((.734,-.354,.367),(.672,-.361,.219),.113,.108,ankle,'wine',12)
    feet(REAR[-2],paw,.814)

def feet(origin, w, s):
    x,y,z = origin
    def p(u,v,h):
        return V((x+u*s,y+v*s,h*s))
    rows = []
    for u, h, a, b in [(-.071,.002,.196,.147),(-.068,.028,.212,.166),(-.065,.068,.215,.174),
                         (-.058,.132,.207,.171),(-.038,.188,.185,.153),(-.004,.234,.144,.133),
                         (.007,.275,.106,.092),(.014,.281,.06,.057)]:
        rows.append((*p(u,0,h),a*s,b*s))
    tube(rows,w,['ink','ink','fur','fur','coat','fur','fur'],14,guide=X,
         shade=[.07,.15,.31,.47,.68,.76,.56,.36],power=.81)
    pad=frame(p(-.046,0,.002),(0,0,-1),X)
    relief(pad,polyellipse(.117*s,.103*s,11),w,[(1,-.005,'ink'),(.893,.0001,'ink'),
           (.777,.001,'leather'),(0,.001,'leather',-.14)])
    thorn(p(.054,-.069,.254),p(-.064,-.119,.243),p(-.189,-.126,.157),
          .051*s,.038*s,w,['ink','bronze','gold','bone'],8,style='tuft')
    thorn(p(.054,.069,.254),p(-.064,.119,.243),p(-.189,.126,.157),
          .051*s,.038*s,w,['ink','bronze','gold','bone'],8,style='tuft')
    cap = frame(p(-.061,0,.239),(-.468,0,.883),(0,-1,0))
    cap = inset(cap,0,0,0,s,s)
    enamel(cap,[(-.142,.059),(-.081,.09),(.081,.09),(.142,.059),(.105,-.024),
                (0,-.135),(-.105,-.024)],w,'ebony',.397,chamfer=.071)
    mark(inset(cap,0,-.02,.036),[(-.041,.034),(0,.019),(.041,.034),(.004,-.03)],
         w,'gold',.011)
    for i in (-1,0,1):
        o = -.218 + abs(i)*.036
        c = i*.119
        rows = [(*p(o + u, c+vl*i, h), a*s,b*s) for u,vl,h,a,b in [
            (.002,.004,.003,.092,.07),(.0,.006,.023,.117,.079),(.001,.003,.062,.121,.085),
            (.004,.002,.105,.112,.082),(.021,0,.144,.092,.074),
            (.04,-.008,.176,.063,.056),(.046,-.009,.184,.03,.022)]]
        tube(rows,w,['ink','fur','fur','coat','coat','fur'],10,guide=X,
             shade=[.16,.32,.42,.53,.68,.72,.67],orient=Z,power=.78)
        thorn(p(o-.043,c+.003*i,.108),p(o-.142,c+.016*i,.114),
              p(o-.2,c+.036*i,.009),.05*s,.043*s,w,['bronze','bone','ivory','ivory','tooth'],8)
        thorn(p(o+.056,c-.01*i,.174),p(o-.027,c,.195),p(o-.109,c+.013*i,.108),
              .03*s,.021*s,w,'bronze',7,style='line')
        toe=frame(p(o,c,.002),(0,0,-1),X)
        relief(toe,polyellipse(.058*s,.046*s,9),w,[(1,-.005,'ink'),(.892,.0001,'ink'),
               (.78,.001,'leather'),(0,.001,'leather',-.04)])

def tail():
    path = list(map(V, TAIL))
    names = ['Tail.%02d' % (k+1) for k in range(len(path)-1)]
    rows = []
    for i, (a,b,bone) in enumerate(zip(path,path[1:],names)):
        before = path[i-1] if i else a-(b-a)
        after = path[i+2] if i+2 < len(path) else b+(b-a)
        for t in (0,.29,.62,.82):
            p = a + .5 * (b-before)*t + .5*(2*before-5*a+4*b-after)*t*t + .5*(3*a-before-3*b+after)*t*t*t
            r = .127 - .061*min(1.,(i+t)/2.5)
            if t < .38:
                weight = mix(names[i-1] if i else 'Pelvis',bone,.5+1.25*t)
            elif t > .61 and i < len(names)-1:
                weight = mix(bone,names[i+1],max(0,.5-(1-t)*1.25))
            else:
                weight = bone
            rows.append((*p,r,r*.904,weight))
    tube(rows,names[-1],'fur',13)
    for i in range(1,4):
        a,b = path[i], path[i+1]
        r = [.121,.111,.094,.087][i]
        cuff(a.lerp(b,.11),a.lerp(b,.84),r,r*.94,names[i],'slate' if i != 2 else 'wine',10)
    q = names[-1]
    tip = frame((1.271,.041,1.826),(-.093,-.982,.111))
    tip = inset(tip,0,0,0,1,1,33)
    poly = [(-.061,-.167),(-.113,-.012),(-.073,.142),(.002,.258),(.106,.122),
            (.129,-.002),(.062,-.159),(.0,-.206)]
    for sign in [1,-1]:
        ff = tip if sign == 1 else frame((1.265,.195,1.822),(-.05,.993,.107),(-1,0,0))
        if sign == -1:
            ff = inset(ff,0,0,0,1,1,-33)
        enamel(ff,poly,q,'wine',.63,chamfer=.048)
        jewel(inset(ff,.008,.011,.056),.064,.132,q,.574)
    thorn((1.337,.123,1.627),(1.354,.119,1.894),(1.097,.148,2.072),
          .088,.091,q,['bronze','copper','quartz','gold','ivory'],9,style='leaf')
    thorn((1.364,.118,1.659),(1.504,.106,1.785),(1.455,.099,1.965),
          .058,.071,q,['ink','gold','bone','ivory'],8,style='tuft')
    thorn((1.279,.124,1.659),(1.108,.136,1.72),(1.087,.11,1.868),
          .057,.066,q,['ink','gold','bone','ivory'],8,style='tuft')

def build_mesh():
    global side
    body()
    head()
    tail()
    print('Axial triangles:',sum(len(f)-2 for f in faces),flush=True)
    for side,suffix in [(1,'.L'), (-1,'.R')]:
        face_side(suffix)
        shoulders()
        foreleg(suffix)
        hindleg(suffix)
    side = 1
    pts[:] = [fit(p) for p in pts]
    mesh = bpy.data.meshes.new('Sunwarden | paint and gilt')
    mesh.from_pydata([TURN @ pos for pos in pts], [], faces)
    uv = mesh.uv_layers.new(name='Enamel')
    uv.data.foreach_set('uv', np.asarray(uvs, dtype=np.float32).ravel())
    image = bpy.data.images.load(str(HERE/'sunwarden.png'))
    image.pack()
    image.filepath = '//sunwarden.png'
    for i,(name,rough,metallic) in enumerate([('Ink & ivory',.78,0),('Gilded lamellar',.43,.21),('Heliostone',.33,.04)]):
        mt = bpy.data.materials.new(name)
        mt.use_nodes = True
        nt = mt.node_tree
        bs = nt.nodes.get('Principled BSDF')
        bs.inputs['Roughness'].default_value=rough
        bs.inputs['Metallic'].default_value=metallic
        tex = nt.nodes.new('ShaderNodeTexImage')
        tex.image = image
        tex.location = (-520,250)
        nt.links.new(tex.outputs['Color'],bs.inputs['Base Color'])
        if i == 2:
            nt.links.new(tex.outputs['Color'],bs.inputs['Emission Color'])
            bs.inputs['Emission Strength'].default_value = 1.52
        mesh.materials.append(mt)
    mesh.polygons.foreach_set('material_index', np.asarray(mats,dtype=np.int32))
    mesh.polygons.foreach_set('use_smooth', np.asarray(soft,dtype=bool))
    mesh.update()
    mesh.calc_loop_triangles()
    obj = bpy.data.objects.new('Sunwarden',mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    print('Mesh:', len(mesh.vertices), 'verts',len(mesh.loop_triangles),'triangles',tuple(obj.dimensions),flush=True)
    return obj

def save_asset(rig):
    ctx = bpy.context
    ctx.view_layer.objects.active = rig
    rig.select_set(True)
    ctx.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'beast.blend'), compress=True)
    bpy.ops.export_scene.gltf(
        filepath=str(HERE/'beast.glb'),export_format='GLB',export_yup=True,
        export_cameras=False, export_lights=False, export_apply=False, export_materials='EXPORT',
        export_vertex_color='NONE',export_skins=True, export_influence_nb=4,
        export_morph=False,export_animations=True, export_force_sampling=True,
        export_animation_mode='ACTIONS',export_merge_animation='ACTION',export_frame_range=False,
        export_anim_slide_to_zero=True,export_optimize_animation_size=True,
        export_optimize_animation_keep_anim_armature=False,export_rest_position_armature=True,
        export_leaf_bone=False, export_def_bones=False, export_anim_single_armature=True)

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps=30
    bpy.context.scene.view_settings.view_transform = 'Standard'
    obj = build_mesh()
    rig = None
    if '--model' not in sys.argv:
        from motion import animate
        rig = animate(obj, pts, wts, TURN, FRONT, REAR, TAIL, fit)
        if '--nosave' not in sys.argv:
            save_asset(rig)
    if '--preview' in sys.argv:
        from preview import preview
        preview(rig)

if __name__ == '__main__':
    main()
