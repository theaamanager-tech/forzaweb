from math import pi, cos, sin, copysign, radians
from mathutils import Vector as V, Matrix
from enamel import SWATCHES


X = V((1, 0, 0))
Y = V((0, 1, 0))
Z = V((0, 0, 1))
SWATCH = {color: i for i, color in enumerate(SWATCHES)}


def blend(a, b, w):
    return a if w <= 0 else b if w >= 1 else {a: 1-w, b: w}


def surface(p, normal=-Y, right=X):
    up = V(normal).cross(V(right)).normalized()
    out = V(normal).normalized()
    axis = up.cross(out)
    return lambda x=0, z=0, h=0: V(p) + axis*x + up*z + out*h


def move(f, x=0, z=0, h=0, angle=0, sx=1, sy=1):
    c, s = cos(radians(angle)), sin(radians(angle))
    return lambda a=0, b=0, d=0: f(x+a*sx*c-b*sy*s, z+b*sy*c+a*sx*s, h+d)


def ellipse(rx, rz, n=14):
    return [(rx*cos(2*pi*i/n), rz*sin(2*pi*i/n)) for i in range(n)]


def bevel(poly, t=.11):
    return [((1-t)*x+t*poly[(i+j)%len(poly)][0], (1-t)*y+t*poly[(i+j)%len(poly)][1])
            for i, (x, y) in enumerate(poly) for j in (-1,1)]


def bez(a, b, c, t):
    return V(a)*(1-t)**2 + V(b)*2*t*(1-t) + V(c)*t*t


def pin(x):
    return min(1, max(0, x))


def uv(color, u, v):
    if color in ('wing', 'mantle'):
        return ((.025+.95*pin(u)+(color=='mantle'))*.5, (.025+.95*pin(v))*.5)
    i = SWATCH[color]
    return ((i%8+.075+.85*pin(u))/8, (3-i//8+.047+.906*pin(v))/4)


class Carve:
    def __init__(self, name, angle):
        self.name = name
        self.turn = Matrix.Rotation(radians(angle), 4, 'Z')
        self.vertices, self.weights = [], []
        self.faces, self.uvs, self.soft, self.material = [], [], [], []
        self.skeleton, self.legs = {}, []
        self.side = 1

    def reflect(self, p):
        return V((p[0], p[1]*self.side, p[2]))

    def bone(self, n, a, b, parent=None):
        self.skeleton[n] = (self.reflect(a), self.reflect(b), parent)
        return n

    def leg(self, names, path, parent, phase):
        for i, name in enumerate(names):
            self.bone(name, path[i], path[i+1], parent)
            parent = name
        self.legs.append((names, list(map(self.reflect,path)), phase))
        return names

    def pt(self, p, bone):
        self.vertices.append(self.reflect(p))
        self.weights.append(bone)
        return len(self.weights)-1

    def patch(self, ids, col, st, smooth=False):
        self.faces.append(tuple(ids[::self.side]))
        self.uvs.extend(uv(col, *p) for p in st[::self.side])
        self.soft.append(smooth)
        self.material.append(int(col in ('fire','light')))

    def sweep(self, bone, colors, rows, n=12, axis=Y, normal=None, smooth=True, power=1, bias=0, twist=0):
        path = [V(r[:3]) for r in rows]
        prev = None
        m = len(path)-1
        for i, (p, row) in enumerate(zip(path, rows)):
            r, h = row[3:5]
            w = row[5] if len(row)>5 else bone
            d = V(normal).normalized() if normal is not None else (path[min(i+1,m)]-path[max(i-1,0)]).normalized()
            guide = V(axis) if prev is None else across
            if abs(guide.dot(d))>.98:
                guide = Z if abs(d.z)<.85 else X
            up = d.cross(guide).normalized()
            across = up.cross(d)
            ids, st = [], []
            for j in range(n+1):
                v = j*2*pi/n + twist
                c, s = cos(v), sin(v)
                direction = across*c+up*s
                if j<n:
                    shift = across*(r*copysign(abs(c)**power,c)) + up*(h*copysign(abs(s)**power,s))
                    ids.append(self.pt(p+shift, w))
                level = .46 + .32*direction.z - .12*direction.x + .085*cos(3*v) + .17*(i/m-.38) + bias
                st.append((.05+.55*i/m+.35*j/n, level))
            if i==0:
                color = colors if isinstance(colors,str) else colors[0]
                self.patch(ids[::-1], color, st[:n][::-1])
            else:
                color = colors if isinstance(colors,str) else colors[i-1]
                for j in range(n):
                    k = (j+1)%n
                    self.patch([prev[j],prev[k],ids[k],ids[j]], color,
                               [old[j],old[j+1],st[j+1],st[j]], smooth)
            prev, old = ids, st
        self.patch(ids, color, st[:n])

    def thorn(self, w, col, a, b, c, r, h=None, n=8, axis=Y, bias=0, shape=(.85,1,.83,.53,.24,.012), smooth=True):
        h = r if h is None else h
        self.sweep(w, col, [(*bez(a,b,c,i/(len(shape)-1)), r*s, h*s) for i,s in enumerate(shape)],
                   n, axis, bias=bias, smooth=smooth)

    def line(self, w, col, a, b, c, r=.012, n=6, **args):
        self.thorn(w, col, a,b,c, r, n=n, shape=(.22,.86,1,.89,.18), **args)

    def band(self, w, a,b, r,h=None, col='night', n=12, axis=Y):
        h = h or r
        self.sweep(w, ['bronze','gold','sun',col,'gold','bronze'],
                   [(*V(a).lerp(V(b), t), k*r, k*h) for t,k in
                    ((0,.92),(.08,1.06),(.19,1.05),(.26,1),(.8,.96),(.9,1.01),(1,.88))],
                   n, axis)

    def dome(self,w,col,o,r,axis=Z,right=X,n=12,m=7,bias=0):
        path = []
        for i in range(m+1):
            a = (i/m-.5)*(pi-.16)
            center = V(o)+V(axis).normalized()*(sin(a)*r[2])
            path.append((*center,cos(a)*r[0],cos(a)*r[1]))
        self.sweep(w,col,path,n,right,normal=axis,bias=bias)

    def repousse(self,w,f,outline,layers,center=(0,0),soft=False,back=True):
        pts = list(outline)
        if sum(x*b-z*a for (x,z),(a,b) in zip(pts,pts[1:]+pts[:1]))<0:
            pts.reverse()
        minx, maxx = min(x for x,z in pts), max(x for x,z in pts)
        minz, maxz = min(z for x,z in pts), max(z for x,z in pts)
        n = len(pts)
        def pigment(x,z,b):
            u, v = (x-minx)/(maxx-minx), (z-minz)/(maxz-minz)
            return u, .06+.8*v+.13*(1-u)+b
        for i, (k, height, color, *lift) in enumerate(layers):
            value = lift[0] if lift else 0
            if k==0:
                p = self.pt(f(*center,height), w)
                for j in range(n):
                    m = (j+1)%n
                    self.patch([prev[j],prev[m],p],color,[old[j],old[m],pigment(*center,value)],soft)
                break
            ids, st = [], []
            for a,b in pts:
                x, z = a*k+center[0]*(1-k), b*k+center[1]*(1-k)
                ids.append(self.pt(f(x,z,height),w))
                st.append(pigment(x,z,value))
            if i:
                for j in range(n):
                    m = (j+1)%n
                    self.patch([prev[j],prev[m],ids[m],ids[j]],color,[old[j],old[m],st[m],st[j]],soft)
            elif back:
                self.patch(ids[::-1],color,st[::-1])
            prev, old = ids, st

    def plate(self,w,f,poly,col='night',t=.065,center=(0,0),edge='gold',rounded=.056):
        self.repousse(w,f,bevel(poly,rounded) if rounded else poly,
                     [(.9,-t*.9,'ink'),(1,-t*.13,'ink'),(.99,t*.1,'bronze'),(.93,t*.28,edge,.22),
                      (.854,t*.3,edge),(.81,t*.23,'ink'),(.73,t*.48,col),(.42,t*.89,col,.11),
                      (0,t,col,.15)],center)

    def gild(self,w,f,poly,col='sun',h=.006,center=(0,0)):
        self.repousse(w,f,poly,[(1,0,col),(0,h,col,.14)],center,back=False)

    def gem(self,w,f,rx,rz,t,shape=None):
        poly = shape or [(0,rz),(.91*rx,.31*rz),(rx,-.12*rz),(0,-rz),(-rx,-.12*rz),(-.91*rx,.31*rz)]
        self.repousse(w,f,poly,[(.95,-.44*t,'ink'),(1,.01*t,'ink'),(.93,.19*t,'gold'),
                                 (.82,.23*t,'sun'),(.75,.14*t,'ink'),(.64,.45*t,'fire'),
                                 (.34,.8*t,'fire',.24),(0,t,'light',.22)])
        self.gild(w,move(f,h=t),[(0,rz*.36),(rx*.095,rz*.08),(rx*.33,0),(rx*.08,-rz*.055),
                                  (0,-rz*.29),(-rx*.095,-rz*.05),(-rx*.31,0),(-rx*.085,rz*.055)],'light',.002)

    def panel(self,w,grid,pigment,n,m,invert=False,smooth=True):
        def coord(i,j):
            return i/n,j/m
        for i in range(n+1):
            row = [self.pt(grid(*coord(i,j)),w) for j in range(m+1)]
            if i:
                for j in range(m):
                    ids = [prev[j],row[j],row[j+1],prev[j+1]]
                    paint = [coord(i-1,j),coord(i,j),coord(i,j+1),coord(i-1,j+1)]
                    color = pigment if isinstance(pigment,str) else pigment(i,j)
                    self.patch(ids[::-1] if invert else ids,color,paint[::-1] if invert else paint,smooth)
            prev = row

    def vein(self,w,col,curve,r=.015,n=6,steps=10,axis=Y,flat=1):
        def row(t):
            k = r(t) if callable(r) else r
            return (*curve(t),k,k*flat)
        self.sweep(w, col, [row(i/steps) for i in range(steps+1)], n, axis)
