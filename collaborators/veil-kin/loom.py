from math import cos, sin, pi, radians, tau
from pathlib import Path

import numpy as np
if __name__!='__main__':
    import bpy
    from mathutils import Euler, Matrix, Vector


HERE = Path(__file__).resolve().parent
BASE = {
    'ink': '070922 10132a 171833 2a2b4a 444269',
    'night': '0d1231 171f43 263863 365681 5787ae',
    'slate': '141633 253763 37628d 588eab 98dae9',
    'snow': '566597 7aadd0 b6e6f0 f4fff8 fffdf2',
    'pearl': '8a7b97 bfb4bd f2e1c6 fff3d9 fffff4',
    'brass': '5b2436 963e2e db7730 f5a442 ffd076',
    'gilt': '9a4331 e8893d fdc657 ffdf86 fff9c6',
    'maw': '100b29 2b122f 641b40 a83351 e76366',
}
FROST = {
    'coat': '172349 275482 328aa3 70c4cc bdf3ed',
    'lagoon': '0f2153 125172 0a999e 18d7cf a1fbef',
    'ice': '102e63 117599 04c4cd 6dfdf0 dffff9',
    'rime': '21628e 43c8d2 97f8ea dcfffa fffffe',
    'tuft': '14225a 166089 35abb6 87e9e3 cffff6',
    'eye': '075864 00a89c 10ebcd 81ffdf f8ffff',
    'spark': 'f33e19 f89c2e ffd369 fff9b6 fffffb',
    'rose': '40234a 8e3a61 d96a7e ff9a91 ffe3c4',
}
AZURE = {
    'coat': '131132 22235a 30479a 407bcb 86c1fd',
    'quill': '120e39 1d1e59 292a87 2e62bb 58c3fc',
    'azure': '182065 1848a6 1681db 57dbfe c6ffff',
    'dawn': '2c4e9f 5aafe4 b9eafa ffffee fffdeb',
    'plum': '190f38 35204f 592273 934584 d675a3',
    'eye': '842033 eb3b13 ffa31d ffcf4b fffafa',
    'spark': 'ff5a13 ff841b ffd03d fff7bb fffff9',
    'ember': '700932 a61424 e91c14 ff4606 fe9e22',
}


def palette(path, colors):
    from PIL import Image
    n = 256
    v, u = np.mgrid[n-1:-1:-1, 0:n] / (n - 1)
    u, v = (u-.05)/.9, (v-.05)/.9
    rng = np.random.default_rng(723)
    atlas = np.empty((4*n, 4*n, 3), 'uint8')
    for i, (key, ramp) in enumerate(colors.items()):
        paint = np.array([list(bytes.fromhex(k)) for k in ramp.split()], dtype=float)
        shaft = np.abs(u-.5)
        brush = u-.14*v+.041*np.sin(v*4+u*9)
        streak = np.interp(brush, np.linspace(-.35, 1.2, 65), rng.uniform(-1, 1, 65))
        tone = v + .031*streak+.018*np.sin(brush*37+v*4)
        if key in ('brass', 'gilt'):
            shine = np.abs(u-.4+.28*np.cos(2*v+1.5))
            tone += .27*np.clip(1-shine*4, 0, 1)**2 + .12*(abs(shine-.19)<.019)
            tone -= .12*((v>.33)&(v<.4))
        elif key in ('quill', 'azure', 'dawn', 'tuft', 'ice', 'rime'):
            cut = v - .36*shaft - .045*np.sin(u*5+v*5)
            comb = np.sin(cut*116 + 1.7*np.sin(cut*41))
            tone += .065*(u<.48) + .04*comb*shaft - .13*(shaft>.44)
            tone += .15*(shaft<.012+.023*(1-v)) - .07*(shaft<.052)
            tone += .12*(cut>.68)+.12*((cut>.55)&(cut<.585))
            if key in ('ice', 'rime', 'tuft'):
                tone += .08*(v > u*.48+.29) - .08*(u>.58+.23*v)
        tone = np.clip(tone*4, 0, 4)
        band = np.minimum(3, tone.astype(int))
        t = tone-band
        t = (.79*t + .21*np.clip((t-.36)*4, 0, 1))[:, :, None]
        rgb = paint[band]*(1-t) + paint[band+1]*t
        if key in ('quill', 'azure', 'dawn'):
            gold = np.array([249, 179, 76]) + 40*np.cos(shaft*7)[:, :, None]
            line = v - .64 + shaft*.32
            hook = np.abs(shaft-.17) + np.abs(v-.58)*1.6
            mark = ((abs(line)<.021)|(abs(line+.073)<.009)|(abs(hook-.103)<.016)) & (shaft>.029)
            rgb[mark] = gold[mark]
            rgb[(shaft<.015)&(v>.1)&(v<.86)] = [237, 240, 201]
        j, k = divmod(i, 4)
        atlas[j*n:(j+1)*n, k*n:(k+1)*n] = np.clip(rgb, 0, 255)
    Image.fromarray(atlas).save(path, optimize=True)


if __name__=='__main__':
    palette(HERE/'mistfang.png', BASE | FROST)
    raise SystemExit

V, T = Vector, Matrix.Translation
X, Y, Z = V((1, 0, 0)), V((0, 1, 0)), V((0, 0, 1))


def mix(a, b, t):
    if t <= 0:
        return a
    if t >= 1:
        return b
    return {a: 1-t, b: t}


def rot(x=0, y=0, z=0):
    return Euler(tuple(map(radians, (x, y, z))), 'XYZ').to_matrix().to_4x4()


def plane(o, normal=(0, -1, 0), across=X):
    n = V(normal).normalized()
    y = n.cross(V(across)).normalized()
    x = y.cross(n)
    return lambda u=0, v=0, h=0: V(o)+x*u+y*v+n*h


def shift(frame, u=0, v=0, h=0, angle=0):
    c, s = cos(radians(angle)), sin(radians(angle))
    return lambda x=0, y=0, z=0: frame(u+x*c-y*s, v+y*c+x*s, h+z)


def oval(x, y, n=12):
    return [(x*cos(tau*j/n), y*sin(tau*j/n)) for j in range(n)]


def spline(a, b, c, t):
    return V(a)*(1-t)**2+V(b)*(2*t*(1-t))+V(c)*t*t


class Loom:
    def __init__(self, slug, title, turn, colors, folder=HERE):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.context.scene.render.fps = 30
        bpy.context.scene.view_settings.view_transform = 'Standard'
        self.slug, self.title = slug, title
        self.folder = folder
        self.turn = rot(z=turn)
        self.colors = BASE | colors
        self.tiles = {k: i for i, k in enumerate(self.colors)}
        self.verts, self.weights, self.polys = [], [], []
        self.mats, self.uv, self.smooth = [], [], []
        self.bones = {}
        self.sign = 1

    def reflect(self, p):
        return V((p[0], self.sign*p[1], p[2]))

    def bone(self, name, start, end, parent=None):
        self.bones[name] = (self.reflect(start), self.reflect(end), parent)

    def point(self, pos, weight):
        self.verts.append(self.reflect(pos))
        self.weights.append(weight)
        return len(self.verts)-1

    def face(self, ids, uv, color, smooth=False):
        row, col = divmod(self.tiles[color], 4)
        self.polys.append(ids[::self.sign])
        self.smooth.append(smooth)
        self.mats.append(1 if color in ('eye', 'ember', 'spark') else 0)
        for u, v in uv[::self.sign]:
            self.uv.append(((col+.05+.9*max(0, min(u, 1)))/4, (3-row+.05+.9*max(0, min(v, 1)))/4))

    def link(self, ring, uv, nxt, tex, color, smooth):
        for i in range(len(ring)):
            j = (i+1) % len(ring)
            self.face([ring[i], ring[j], nxt[j], nxt[i]], [uv[i], uv[i+1], tex[i+1], tex[i]], color, smooth)

    def loft(self, rows, bone, color, n=12, guide=Y, axis=None, smooth=True, long=False, offset=0, bevel=1):
        centers = [V(v[:3]) for v in rows]
        last = len(rows)-1
        bands = [color]*last if isinstance(color, str) else color
        g = V(guide)
        for i, row in enumerate(rows):
            p = centers[i]
            t = i/last
            d = V(axis) if axis else centers[min(i+1,last)]-centers[max(0,i-1)]
            d.normalize()
            if abs(d.dot(g)) > .986:
                g = Z if abs(d.z) < .92 else X
            b = d.cross(g).normalized()
            a = b.cross(d)
            ring, tex = [], []
            for j in range(n+1):
                c, s = cos(j*tau/n), sin(j*tau/n)
                vec = a*c+b*s
                if j < n:
                    w = row[5] if len(row)>5 else bone
                    x = c*abs(c)**(bevel-1) if c else 0
                    y = s*abs(s)**(bevel-1) if s else 0
                    ring.append(self.point(p+a*(x*row[3])+b*(y*row[4]), w))
                value = .53+.37*vec.z-.14*vec.x+.12*(t-.5)
                if long:
                    value = .09+.84*t+.09*vec.z-.06*vec.x
                tex.append((j/n, value+offset))
            if i:
                self.link(prev, prev_uv, ring, tex, bands[i-1], smooth)
            else:
                self.face(ring[::-1], tex[:n][::-1], bands[0])
            prev, prev_uv = ring, tex
        self.face(ring, tex[:n], bands[-1])

    def lock(self, a, b, c, width, height, bone, color, style='plume', n=8, guide=Y, smooth=True, offset=0):
        widths = {
            'plume': (.36, .98, .91, .49, .016),
            'hook': (.94, 1, .69, .32, .016),
            'facet': (.5, .97, .99, .39, .014),
            'line': (.055, .84, 1, .71, .04),
            'band': (.92, 1, 1, 1, .92),
        }[style]
        rows = [(*spline(a, b, c, i/4), width*r, height*r) for i, r in enumerate(widths)]
        self.loft(rows, bone, color, n, guide, smooth=smooth and style!='facet', long=True, offset=offset)

    def stripe(self, a, b, c, radius, bone, color, blunt=False):
        g = Z if abs((V(c)-V(a)).normalized().z)<.9 else X
        self.lock(a, b, c, radius, radius, bone, color, 'band' if blunt else 'line', 5, g, offset=.12)

    def cameo(self, frame, shape, bone, layers, center=(0, 0), smooth=False):
        area = sum(x*v-y*u for (x,y), (u,v) in zip(shape, shape[1:]+shape[:1]))
        if area < 0:
            shape = shape[::-1]
        rx = max(abs(x-center[0]) for x, y in shape)
        ry = max(abs(y-center[1]) for x, y in shape)
        for i, (scale, rise, color) in enumerate(layers):
            if not scale:
                mid = self.point(frame(*center, rise), bone)
                for j in range(len(shape)):
                    self.face([prev[j], prev[(j+1)%len(shape)], mid], [prev_uv[j], prev_uv[j+1], (.47,.73)], color, smooth)
                break
            ring, tex = [], []
            for x, y in shape:
                dx, dy = (x-center[0])*scale, (y-center[1])*scale
                ring.append(self.point(frame(center[0]+dx, center[1]+dy, rise), bone))
                tex.append((.5+.49*dx/rx, .52+.43*dy/ry-.11*dx/rx))
            if i:
                self.link(prev, prev_uv, ring, tex+tex[:1], color, smooth)
            elif len(layers)>2:
                self.face(ring[::-1], tex[::-1], color)
            prev, prev_uv = ring, tex+tex[:1]

    def gem(self, frame, rx, ry, bone, hue):
        shape = [(0,ry), (.85*rx,.32*ry), (rx,-.12*ry), (0,-ry), (-rx,-.12*ry), (-.85*rx,.32*ry)]
        self.cameo(frame, shape, bone, [(1,-rx*.36,'ink'), (1,0,'brass'), (.90,.2*rx,'gilt'),
                       (.73,.22*rx,'gilt'), (.63,.17*rx,'ink'), (.44,.39*rx,hue), (0,.59*rx,hue)])
        self.cameo(shift(frame, -.06*rx, .12*ry, .58*rx), [(0,.24*ry),(.13*rx,0),(0,-.22*ry),(-.13*rx,0)],
                   bone, [(1,0,'spark'), (0,.04*rx,'spark')])

    def mesh(self):
        mesh = bpy.data.meshes.new(self.title+' · ukiran')
        mesh.from_pydata([self.turn @ p for p in self.verts], [], self.polys)
        layer = mesh.uv_layers.new(name='Sungging')
        layer.data.foreach_set('uv', np.asarray(self.uv, 'f').ravel())
        path = self.folder / (self.slug+'.png')
        if not path.exists():
            palette(path, self.colors)
        img = bpy.data.images.load(str(path))
        img.pack()
        img.filepath = '//'+path.name
        for glow, label in enumerate(['Tinta', 'Heliostone']):
            material = bpy.data.materials.new(label+' · '+self.title)
            material.use_nodes = True
            tree = material.node_tree
            tex = tree.nodes.new('ShaderNodeTexImage')
            tex.image = img
            tex.location = (-570, 240)
            bs = tree.nodes.get('Principled BSDF')
            bs.inputs['Roughness'].default_value = .64
            tree.links.new(tex.outputs['Color'], bs.inputs['Base Color'])
            if glow:
                tree.links.new(tex.outputs['Color'], bs.inputs['Emission Color'])
                bs.inputs['Emission Strength'].default_value = 1.4
            mesh.materials.append(material)
        mesh.polygons.foreach_set('material_index', np.asarray(self.mats, 'i'))
        mesh.polygons.foreach_set('use_smooth', np.asarray(self.smooth, bool))
        mesh.update()
        mesh.calc_loop_triangles()
        print(self.title, len(self.verts), 'vertices,', len(mesh.loop_triangles), 'triangles')
        obj = bpy.data.objects.new(self.title, mesh)
        bpy.context.collection.objects.link(obj)
        return obj

    def skin(self, obj):
        data = bpy.data.armatures.new(self.title+' · tulang')
        rig = bpy.data.objects.new(self.title+' · kendali', data)
        bpy.context.collection.objects.link(rig)
        bpy.context.view_layer.objects.active = rig
        rig.select_set(True)
        data.display_type = 'STICK'
        bpy.ops.object.mode_set(mode='EDIT')
        for name, (a, b, parent) in self.bones.items():
            bone = data.edit_bones.new(name)
            bone.head, bone.tail = self.turn @ a, self.turn @ b
            if parent:
                bone.parent = data.edit_bones[parent]
                bone.use_connect = (bone.head-bone.parent.tail).length<1e-5
        bpy.ops.object.mode_set(mode='OBJECT')
        groups = {k: obj.vertex_groups.new(name=k) for k in self.bones}
        table = {}
        for i, weight in enumerate(self.weights):
            parts = {weight:1} if isinstance(weight, str) else weight
            for name, value in parts.items():
                table.setdefault((name,value), []).append(i)
        for (name,value), ids in table.items():
            groups[name].add(ids, value, 'REPLACE')
        obj.parent = rig
        obj.modifiers.new('Ikatan', 'ARMATURE').object = rig
        return rig

    def save(self, perform, durations):
        obj = self.mesh()
        rig = self.skin(obj)
        self.animate(rig, perform, durations)
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=str(self.folder/(self.slug+'.blend')), compress=True)
        path = self.folder.parents[1]/'source'/'assets'/(self.slug+'.glb')
        bpy.ops.export_scene.gltf(
            filepath=str(path), export_format='GLB', export_yup=True,
            export_cameras=False, export_lights=False, export_materials='EXPORT',
            export_vertex_color='NONE', export_skins=True, export_influence_nb=4,
            export_morph=False, export_animations=True, export_force_sampling=True,
            export_animation_mode='ACTIONS', export_merge_animation='ACTION', export_frame_range=False,
            export_anim_slide_to_zero=True, export_optimize_animation_size=True,
            export_optimize_animation_keep_anim_armature=False, export_rest_position_armature=True,
            export_leaf_bone=False, export_anim_single_armature=True)

    def animate(self, rig, perform, durations):
        scene = bpy.context.scene
        scene.frame_start, scene.frame_end = 0, durations['Idle']
        ad = rig.animation_data_create()
        rest = {b.name: self.turn.inverted() @ b.bone.matrix_local for b in rig.pose.bones}
        inv = {k: mat.inverted() for k, mat in rest.items()}
        table = {n:i for i,n in enumerate(self.bones)}
        xyz = np.column_stack([np.asarray(self.verts), np.ones(len(self.verts))])
        weights = np.zeros((len(xyz), 2))
        ids = np.zeros((len(xyz), 2), 'i')
        for i, w in enumerate(self.weights):
            for j,(name, amount) in enumerate(({w:1} if isinstance(w, str) else w).items()):
                ids[i,j], weights[i,j] = table[name], amount
        for clip, end in durations.items():
            action = bpy.data.actions.new(clip)
            action.use_fake_user = True
            ad.action = action
            if clip=='Strike':
                action.pose_markers.new('Benturan').frame = 15
            if clip=='Death':
                action.pose_markers.new('Diam').frame = 36
            prev = {}
            for f in range(end+1):
                pose = Pose(self.bones)
                floor = perform(pose, clip, f, end)
                world = pose.world
                if floor is not None:
                    height = np.asarray([world[n][2][:] for n in self.bones])
                    z = np.einsum('ij,ijk,ik->i', weights, height[ids], xyz)
                    shift = V((0,0, floor-float(z.min())))
                else:
                    shift = V((0,0,0))
                for name, (a, b, parent) in self.bones.items():
                    if not parent:
                        continue
                    local = inv[name] @ world[parent].inverted() @ world[name] @ rest[name]
                    joint = rig.pose.bones[name]
                    quat = local.to_quaternion()
                    if name in prev:
                        quat.make_compatible(prev[name])
                    prev[name] = quat
                    joint.rotation_quaternion = quat
                    joint.keyframe_insert('rotation_quaternion', frame=f, group=name)
                    if parent=='Root':
                        joint.location = local.translation + inv[name].to_3x3() @ shift
                        joint.keyframe_insert('location', frame=f, group=name)
                    else:
                        assert local.translation.length<.0002, (clip, f, name, local.translation)
            ad.action = None
        ad.action = bpy.data.actions['Idle']
        ad.action_slot = ad.action.slots[0]
        scene.frame_set(0)


class Pose:
    def __init__(self, bones):
        self.bones = bones
        self.world = {'Root':Matrix.Identity(4)}

    def bend(self, name, roll=0, pitch=0, yaw=0, offset=(0,0,0)):
        a, _, parent = self.bones[name]
        self.world[name] = self.world[parent] @ T(a+V(offset)) @ rot(roll,pitch,yaw) @ T(-a)


def ease(t):
    t = min(1, max(0, t))
    return t*t*(3-2*t)


def curve(f, *keys):
    for a, b in zip(keys, keys[1:]):
        if f <= b[0]:
            t = ease((f-a[0])/(b[0]-a[0]))
            return tuple(x+(y-x)*t for x,y in zip(a[1:],b[1:]))
    return keys[-1][1:]
