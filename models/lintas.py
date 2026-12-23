import math
import sys
from math import cos, sin, pi
from pathlib import Path

import bpy
from mathutils import Vector


root = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
tau = pi * 2


def paint(name, hexcolor, metal=0, roughness=.43, emission=0):
    color = tuple((i / 255) ** 2.2 for i in bytes.fromhex(hexcolor)) + (1,)
    m = bpy.data.materials.new(name)
    m.diffuse_color = color
    m.use_nodes = True
    surface = m.node_tree.nodes['Principled BSDF'].inputs
    surface['Base Color'].default_value = color
    surface['Metallic'].default_value = metal
    surface['Roughness'].default_value = roughness
    surface['Coat Weight'].default_value = .65 if roughness < .3 else 0
    if emission:
        surface['Emission Color'].default_value = color
        surface['Emission Strength'].default_value = emission
    return m


red = paint('Aruna', 'e41324', .48, .245)
gold = paint('Bara', 'ff9b09', .39, .218)
blue = paint('Rimba', '0f9edc', .54, .23)
rubber = paint('Ban', '191b20', 0, .76)
trim = paint('Karbon', '1c2027', .42, .38)
alloy = paint('Velg', '727785', .81, .28)
silver = paint('Krom', 'e7eef1', .95, .195)
intake = paint('Kisi', '090b0e', .05, .59)
glass = paint('Kaca', '0e1720', .52, .145)
stop = paint('Rem', 'ff1005', .12, .2, 4)
brake = paint('Kaliper', 'bc1420', .2, .44)
led = paint('LED', 'd2edff', .2, .18, 5)
canvas = paint('Sutra', 'f5401a', .01, .58)
cloth = paint('Putih', 'f9edcf', .02, .64)
band = paint('Pita', '242637', .04, .48)


def world(p):
    return Vector((p[0], -p[2], p[1]))


class Model:
    def __init__(self, name):
        self.name = name
        self.mats = []
        self.points = []
        self.faces = []
        self.shading = []

    def vertex(self, p):
        self.points.append(world(p))
        return len(self.points)-1

    def face(self, ids, material, outward, smooth=False):
        if material not in self.mats:
            self.mats.append(material)
        pts = [self.points[i] for i in ids]
        area = sum((a.cross(b) for a,b in zip(pts,pts[1:]+pts[:1])),Vector())
        if area.dot(world(outward)) < 0:
            ids = ids[::-1]
        self.faces.append(ids)
        self.shading.append((self.mats.index(material), smooth))

    def panel(self, points, material, outward):
        self.face([self.vertex(p) for p in points], material, outward)

    def grid(self, lines, material, normal, smooth=True, closed=False):
        rings = [[self.vertex(p) for p in line] for line in lines]
        for i, (a, b) in enumerate(zip(rings, rings[1:])):
            for j in range(len(a) if closed else len(a)-1):
                k = (j+1) % len(a)
                mat = material(i, j) if callable(material) else material
                direction = normal(i, j) if callable(normal) else normal
                if mat:
                    self.face([a[j], b[j], b[k], a[k]], mat, direction, smooth)

    def box(self, center, size, material):
        for axis in range(3):
            for sign in (-1, 1):
                n = [0, 0, 0]
                n[axis] = sign
                pts = []
                for a, b in [(-1, -1), (1, -1), (1, 1), (-1, 1)]:
                    vec = n[:]
                    vec[(axis+1) % 3] = a
                    vec[(axis+2) % 3] = b
                    pts.append([center[i] + size[i]*vec[i]*.5 for i in range(3)])
                self.panel(pts, material, n)

    def tube(self, a, b, radius, material, n=6):
        direction = (Vector(b)-Vector(a)).normalized()
        x = direction.orthogonal().normalized()*radius
        y = direction.cross(x)
        ring = [x*cos(tau*i/n) + y*sin(tau*i/n) for i in range(n)]
        self.grid([[Vector(p)+v for v in ring] for p in (a, b)], material,
                  lambda i, j: ring[j], closed=True)

    def make(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.points, [], self.faces)
        for mat in self.mats:
            mesh.materials.append(mat)
        for f, (idx, smooth) in zip(mesh.polygons, self.shading):
            f.material_index = idx
            f.use_smooth = smooth
        mesh.update()
        mesh.validate()
        obj = bpy.data.objects.new(self.name, mesh)
        scene.collection.objects.link(obj)
        return obj


def wheel():
    m = Model('Roda')
    sections = [(-.129, .242), (-.129, .316), (-.103, .351), (.094, .351),
                (.128, .322), (.133, .278), (.125, .257), (.135, .248),
                (.133, .236), (.085, .228), (.078, .185), (.08, .003)]
    count = 20
    def normal(i, j):
        a, r = sections[i]
        b, s = sections[i+1]
        angle = tau*(j+.5)/count
        return (r-s, cos(angle)*(b-a), sin(angle)*(b-a))
    m.grid([[(x, cos(tau*i/count)*r, sin(tau*i/count)*r) for i in range(count)]
            for x, r in sections],
           lambda i, j: [rubber, rubber, rubber, rubber, rubber, rubber, alloy, silver, trim, trim, alloy][i],
           normal, closed=True)
    def point(r, a, x):
        return (x, cos(a)*r, sin(a)*r)
    for i in range(7):
        t = i*tau/7
        for sign in (-1, 1):
            a = t + sign*.172
            m.panel([point(.029, t-.31, .109), point(.234, a-.053, .134),
                     point(.24, a+.058, .139), point(.035, t+.31, .118)], alloy, (1, 0, 0))
            m.panel([point(.032, t+.31, .118), point(.24, a+.058, .139),
                     point(.24, a+.073, .103), point(.032, t+.47, .089)], trim, (1, 0, 0))
        m.panel([(.122, 0, 0), point(.05, t, .122), point(.05, t+tau/7, .122)], trim, (1, 0, 0))
    m.box((.09, .045, -.149), (.014, .145, .054), brake)
    return m.make()


def lerp_curve(points, z):
    i = next(i for i in range(len(points)-1) if z <= points[i+1][0]+1e-6)
    a, b = points[i:i+2]
    l = points[max(0, i-1)]
    r = points[min(len(points)-1, i+2)]
    t = (z-a[0])/(b[0]-a[0])
    return [a[j]+(b[j]-a[j])*t*t*(3-2*t)+(b[0]-a[0])*t*(1-t)*(
        (b[j]-l[j])/(b[0]-l[0])*(1-t)-(r[j]-a[j])/(r[0]-a[0])*t) for j in range(1, len(a))]


def body(kind):
    rs, suv = kind == 1, kind == 2
    shell = [red, gold, blue][kind]
    m = Model(['Aruna GT', 'Bara RS', 'Rimba X'][kind])
    length = [2.255, 2.302, 2.12][kind]
    axle = [1.39, 1.43, 1.319][kind]
    waist = [.98, 1.006, .96][kind]
    center = [.895, .843, 1.03][kind]
    height = [1.305, 1.166, 1.555][kind]
    tail = [.944, .872, 1.012][kind]
    nose = [.643, .505, .823][kind]
    arch = .413 if suv else .384
    skirt = .226 if suv else .154
    back = -1.98 if suv else -1.61 if not rs else -1.39
    front = [.88, 1.18, .906][kind]
    points = [
        (-length, waist-.147, tail, tail-.082), (-length+.15, waist-.058, tail+.01, tail-.053),
        (-axle, waist, tail-.018, tail-.032), (-.58, waist-.061, tail-.046, tail-.079),
        (.02, waist-.081, center-.044, center-.102), (.76, waist-.047, nose+(.103 if suv else .174), center-.106),
        (axle, waist-.01, nose+.085, max(nose+.061, .786)),
        (length-.22, waist-.054, nose+.028, nose+.029),
        (length, waist-.168, nose, nose-.05)]
    stations = [-length, -length+.062, -length+.156, -length+.28, -.73, -.49, -.15,
                .15, .49, .73, length-.28, length-.15, length-.06, length]
    for mid in [-axle, axle]:
        stations += [mid+arch*cos(i*pi/12) for i in range(13)]
        stations += [mid-arch-.035, mid+arch+.035]
    stations.sort()
    for side in (-1, 1):
        lines = []
        for z in stations:
            w, top, edge = lerp_curve(points, z)
            d = abs(abs(z)-axle)
            base = .348+math.sqrt(max(0, arch*arch-d*d)) if d<arch+.0001 else skirt
            edge = max(base+.06, edge)
            ring = [(0, top), (w*.48, top-.005), (w*.67, top-.022), (w*.79, .42*top+.58*edge+.018),
                    (w*.92, edge+.018), (w*.98, edge), (w, edge*.74+base*.26),
                    (w*.993, edge*.43+base*.57), (w*.978, edge*.27+base*.73), (w*.974, base)]
            lines.append([(side*x, y, z) for x, y in ring])
        m.grid(lines, shell, lambda i, j: (0, 1, 0) if j<5 else (side, 0, 0))
        m.grid([[p[-1], (p[-1][0]*.83, p[-1][1]-.012, p[-1][2])] for p in lines], trim, (0, -1, 0))
        for mid in (-axle, axle):
            arc = []
            for i in range(13):
                t = i*pi/12
                z = mid+arch*cos(t)
                w = lerp_curve(points,z)[0]
                arc.append([(side*w*.989, .349+arch*sin(t), z),
                            (side*w*.997, .354+(arch+.028)*sin(t), z+.026*cos(t))])
            m.grid(arc, trim if suv else shell, (side, 0, 0))
        rocker = [(side*(lerp_curve(points,z)[0]+.012), skirt, z) for z in (-axle+arch, -.44, .5, axle-arch)]
        m.grid([[(x, y+.061, z), (x*1.011, y-.008, z), (x*1.011, y-.035, z)] for x, y, z in rocker],
               lambda i,j: trim if j or rs else shell, (side, 0, 0))
        for end, ring in [(-1, lines[0]), (1, lines[-1])]:
            row = [(x, skirt-.01, z) for x,y,z in ring[:7]]
            m.grid([ring[:7], row], shell, (0, 0, end))
        m.box((side*.73, skirt+.019, .01), (.24, .032, length*1.93), trim)
        for z in ([-.719,.191] if suv else [-.405]):
            w, _, edge = lerp_curve(points,z)
            m.box((side*w*1.002, edge-.069, z), (.022, .023, .148), alloy)
        def seam(z,t):
            w, _, edge=lerp_curve(points,z)
            return (side*w*(.976+.026*sin(pi*t*.84)),skirt+(edge-skirt)*t,z)
        for z in ([-.869,.018,.798] if suv else [-.56,.787]):
            line=[seam(z+.06,.135),seam(z,.279),seam(z,.694),seam(z,.992)]
            for a,b in zip(line,line[1:]):
                m.tube(a,b,.0034,trim,3)
        pillar = (side*.802, center+.009, front-.214)
        tip = (side*1.013, center+.09, front-.267)
        m.tube(pillar, tip, .03, trim)
        m.grid([[(tip[0]+cos(j*pi/5)*.114*k,tip[1]+sin(j*pi/5)*.055*k,tip[2]+z)
                 for j in range(10)] for k,z in [(.017,-.048),(.906,-.053),(1,-.043),(.886,.036),(.03,.088)]],
               lambda i,j:glass if i==0 else trim if i==1 or j>=5 or rs else shell,
               lambda i,j:(0,0,-1) if i==0 else (cos(j*pi/5),sin(j*pi/5),1 if i==3 else 0),closed=True)
        if rs:
            m.panel([(side*.99, .671, -.937), (side*.958, .487, -.412),
                     (side*.955, .267, -.497), (side*.983, .241, -.94)], intake, (side,0,0))
            m.tube((side*.993,.671,-.93),(side*.953,.483,-.41),.013,trim)
        if suv:
            m.grid([[seam(z,t) for t in [.084,.224,.255]] for z in (-.895,-.549,0,.39,.87)],
                   lambda i,j:cloth if j else band,(side,0,0))
    m.box((0,skirt,.0),(1.5,.027,length*2),trim)
    roof_a = [-.815, -.58, -1.47][kind]
    roof_b = [.097, .44, .017][kind]
    sections = [(back, .762, tail-.098, .694, tail+.016),
                (back+.051, .768, tail-.093, .692, tail+.045),
                ((back+roof_a)/2, .799, center-.072, .659, (height+tail)*.5+.033),
                (roof_a, .813, center-.084, .601, height-.052),
                (roof_a+.089, .818, center-.086, .595, height-.009),
                (-.322, .822, center-.095, .604, height),
                (-.264, .826, center-.096, .603, height),
                (roof_b-.044, .82, center-.115, .615, height-.032),
                (roof_b, .827, center-.122, .631, height-.053),
                ((roof_b+front)*.5, .819, center-(.208 if rs else .131), .68, .48*height+.52*(nose+.15)+.028),
                (front-.037, .801, center-.143, .736, nose+(.139 if suv else .188)),
                (front, .797, center-.146, .74, nose+(.084 if suv or rs else .14))]
    for side in (-1, 1):
        roof = []
        for z,w,base,x,y in sections:
            base = min(base,y-.05)
            roof.append([(0,y,z),(side*x*.6,y-.013,z),(side*x*.92,y-.041,z),(side*x,y-.054,z),
                         (side*(x+.038),y-.086,z),(side*(w-.025),base+.007,z),
                         (side*w,base-.012,z),(side*w,base-.144,z)])
        def surface(i,j):
            if j<=2:
                return glass if i in (1,2,8,9) else shell
            if j==4 and i in (3,4,6,7,8,9) and (i<9 or not rs):
                return glass
            if j==5 or (j==4 and i==5):
                return trim
            return shell
        m.grid(roof, surface, lambda i,j: (0,1,0) if j<=2 else (side,0,0))
        if suv:
            m.tube((side*.51,height+.023,roof_a+.017),(side*.51,height-.007,roof_b),.028,trim)
    def facade(z, shape, material, s=1):
        m.panel([(s*x,y,z) for x,y in shape],material,(0,0,z))
    def lamp(z,side,path,thick,material):
        for (x,y),(a,b) in zip(path,path[1:]):
            facade(z,[(x,y),(a,b),(a,b+thick),(x,y+thick)],material,side)
    for side in (-1, 1):
        f = length
        y = nose-.138
        facade(f+.006,[(.31,y+.025),(.766,y+.086),(.8,y-.033),(.471,y-.074)],glass,side)
        if suv:
            lamp(f+.014,side,[(.373,y+.005),(.764,y+.051),(.798,y-.042)],.024,led)
            for i in range(3):
                lamp(f+.012,side,[(.524+i*.072,y-.043+i*.012),(.565+i*.072,y-.035+i*.012)],.021,led)
            for i in range(4):
                lamp(f+.014,side,[(.601,skirt+.087+.05*i),(.776,skirt+.087+.05*i)],.012,alloy)
        elif rs:
            for i in range(3):
                lamp(f+.014,side,[(.393+i*.131,y+.007+i*.013),(.526+i*.131,y+.014+i*.013),
                                  (.473+i*.132,y-.029+i*.013)],.015,led)
        else:
            lamp(f+.014,side,[(.364,y+.001),(.733,y+.047),(.783,y-.025)],.019,led)
            lamp(f+.014,side,[(.534,y-.035),(.718,y+.003)],.009,led)
        facade(f+.009,[(0,nose-.204),(.415,nose-.232),(.509,skirt+.038),(0,skirt+.032)],intake,side)
        facade(f+.009,[(.498,y-.12),(.79,y-.082),(.806,skirt+.032),(.616,skirt+.032)],trim,side)
        for i in range(1,4):
            yy=skirt+.032+i*(nose-.287)/4
            lamp(f+.017,side,[(0,yy),(.402,yy-.009)],.009,trim)
        lamp(f+.014,side,[(.023,nose-.128),(.085,nose-.082)],.021,silver)
        if not rs:
            m.tube((side*.346,nose-.229,f+.017),(side*.475,skirt+.046,f+.017),.012,trim)
            lamp(f+.018,side,[(.626,skirt+.051),(.805,skirt+.052)],.018,trim)
        h=tail-.213
        facade(-f-.007,[(0,h+.103),(.789,h+.134),(.834,h-.009),(.31,h-.058),(0,h-.049)],trim,side)
        lamp(-f-.016,side,[(0,h+.055),(.355,h+.041),(.764,h+.081),(.811,h+.035)],.024,stop)
        lamp(-f-.017,side,[(.425,h),(.762,h+.034)],.017,stop)
        upper=tail-.263
        lower=skirt+.136
        rim=[]
        for t,d in [(0,.002),(.025,.037),(.13,.022),(.36,.009),(.471,.022),(.565,.081),(.675,.086),(.9,.017),(1,.013)]:
            rim.append([(x*side,lower+(upper-lower)*t-.016*x, -f-.003-(d+gap)*fade)
                        for x,gap,fade in [(0,0,1),(.257,.003,.98),(.331,.029,1),(.518,.044,.905),(.672,.029,.68),(.789,.03,.39),(.828,0,0)]])
        m.grid(rim,shell,(0,0,-1))
        facade(-f-.052,[(0,skirt+.11),(.436,skirt+.157),(.57,skirt+.239),(.797,skirt+.222),
                        (.808,skirt+.034),(.623,skirt-.015),(0,skirt-.002)],trim,side)
        facade(-f-.056,[(.512,skirt+.165),(.625,skirt+.214),(.783,skirt+.196),
                        (.8,skirt+.054),(.632,skirt+.034)],intake,side)
        lamp(-f-.057,side,[(.643,skirt+.21),(.789,skirt+.2)],.012,brake)
        for k in range(3):
            m.box((side*(.082+.15*k),skirt+.038,-f-.079),(.018,.132,.101),intake)
        for x in ([.627,.744] if not suv else [.674]):
            m.tube((side*x,skirt+.112,-f),(side*x,skirt+.112,-f-.077),.054,silver,12)
            facade(-f-.078,[(x+.047*cos(i*pi/6),skirt+.112+.047*sin(i*pi/6)) for i in range(12)],intake,side)
        lamp(-f-.024,side,[(.045,h+.013),(.011,h+.036)],.014,silver)
    m.box((0,tail-.354,-length-.046),(.483,.118,.025),intake)
    for i in range(7):
        m.box(((i-3)*.049,tail-.349,-length-.061),(.024 if i%2 else .016,.054,.005),silver)
    m.box((0,skirt-.001,length+.027),(1.718,.045,.164),trim)
    if rs or suv:
        z=-length+.098 if rs else roof_a-.068
        y=tail+.235 if rs else height+.015
        m.box((0,y,z),(1.941 if rs else 1.373,.039,.239),trim)
        for s in (-1, 1):
            m.box((s*.55, y-.113 if rs else y-.049,z+.026),(.031,.234 if rs else .097,.114),trim)
            if rs:
                m.box((s*.963,y-.019,z),(.019,.132,.285),trim)
    else:
        m.box((0,tail+.025,-length+.01),(1.494,.059,.129),trim)
    return m.make(), axle, waist-.161, length, height


def balloon():
    m = Model('Balon')
    shape = [(.97,.44),(1.32,.677),(2.81,1.91),(4.31,2.98),(5.51,3.36),
             (6.71,3.22),(7.86,2.51),(8.49,1.45),(8.74,.006)]
    n = 24
    rings = [[(r*cos(tau*k/n)*(1-.027*(k%2)),y,r*sin(tau*k/n)*(1-.027*(k%2))) for k in range(n)] for y,r in shape]
    def fabric(i,j):
        if i in (0,7):
            return band
        if i==3:
            return cloth
        return [canvas, canvas, band, canvas, canvas, cloth][(j//2)%6]
    m.grid(rings,fabric,lambda i,j:rings[i][j][:1]+(0,rings[i][j][2]),closed=True)
    m.box((0,.213,0),(.57,.426,.57),band)
    for x in (-.25,.25):
        for z in (-.25,.25):
            m.tube((x,.41,z),(x*1.24,1.018,z*1.24),.026,trim,4)
    return m.make()


cars = [body(k) for k in range(3)]
tire = wheel()
aerostat = balloon()
bpy.ops.export_scene.gltf(filepath=str(root/'media/nusa.glb'),export_format='GLB',
                          export_animations=False, export_texcoords=False, export_yup=True)
aerostat.location = (0, 17, 9)
groups = []
for idx, (car, axle, offset, length, height) in enumerate(cars):
    group=[car]
    for j in range(4):
        s = 1 if j % 2 else -1
        wheel_obj = tire if idx==0 and not j else bpy.data.objects.new('Roda',tire.data)
        if wheel_obj != tire:
            scene.collection.objects.link(wheel_obj)
        wheel_obj.location=(offset*s,axle if j<2 else -axle,.35)
        wheel_obj.rotation_euler.z = pi if s<0 else 0
        wheel_obj.parent=car
        group.append(wheel_obj)
    car.location.x=(idx-1)*3.75
    groups.append(group)
    print(car.name, len(car.data.polygons), 'faces')


def light(name, pos, width, depth, power, color):
    data=bpy.data.lights.new(name,'AREA')
    data.shape='RECTANGLE'
    data.energy=power
    data.color=color
    data.size=width
    data.size_y=depth
    obj=bpy.data.objects.new(name,data)
    scene.collection.objects.link(obj)
    obj.location=pos
    obj.rotation_euler=(Vector((0,0,.5))-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    return obj


scene.world = bpy.data.worlds.new('Studio')
scene.world.color=(.064,.071,.092)
light('Plafon',(0,.22,5.82),6,.34,310,(1,.972,.921))
light('Garis',(-3.291,1.77,2.536),4.58,.31,341,(.68,.876,1))
light('Kanan',(4.9,.91,3.499),3.41,1.29,316,(.845,.916,1))
light('Depan',(-1.781,-6.077,3.58),4.865,2.159,501,(1,.93,.817))
light('Tepi',(.211,4.722,2.17),5.6,.481,462,(.683,.76,1))
bpy.ops.object.camera_add()
cam=scene.camera=bpy.context.object
cam.location=(-5.76,-7.232,2.079)
cam.rotation_euler=(Vector((.0,-.296,.608))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens=56
scene.render.engine='CYCLES'
scene.cycles.use_denoising=False
scene.cycles.samples=96
scene.cycles.max_bounces=4
scene.render.resolution_percentage=100
scene.render.resolution_x=1280
scene.render.resolution_y=560
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'models/lintas-nusa.blend'),compress=True)
if '--photos' in sys.argv or '--preview' in sys.argv:
    dest=root/'build'
    dest.mkdir(exist_ok=True)
    aerostat.hide_render=True
    if '--preview' in sys.argv:
        scene.cycles.samples=4
        scene.render.resolution_percentage=60
    for i in range(3):
        for j, group in enumerate(groups):
            for obj in group:
                obj.hide_render=i!=j
            group[0].location.x=0
        scene.render.filepath=str(dest/f'car-{i}.png')
        bpy.ops.render.render(write_still=True)
