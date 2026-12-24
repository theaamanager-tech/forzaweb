from pathlib import Path
from mathutils import Vector
from math import radians, cos, sin
import sys
import bpy

HERE = Path(__file__).resolve().parent

def view(point,focus,obj):
    obj.location = point
    obj.rotation_euler = (Vector(focus)-Vector(point)).to_track_quat('-Z','Y').to_euler()

def preview(rig):
    args = sys.argv[sys.argv.index('--preview')+1:] if '--preview' in sys.argv else []
    scene = bpy.context.scene
    sc = scene.render
    scene.world = bpy.data.worlds.new('Mist')
    scene.world.use_nodes = True
    world = scene.world.node_tree.nodes['Background']
    world.inputs['Color'].default_value = (.249,.304,.383,1)
    world.inputs['Strength'].default_value = .59
    sc.engine='CYCLES'
    scene.cycles.device='CPU'
    scene.cycles.samples=4
    scene.cycles.max_bounces=2
    scene.cycles.use_denoising=True
    sc.resolution_x=880
    sc.resolution_y=688
    sc.resolution_percentage=100
    sc.image_settings.file_format='PNG'
    scene.view_settings.view_transform='Standard'
    bpy.ops.object.camera_add()
    camera=bpy.context.object
    camera.data.type='ORTHO'
    scene.camera=camera
    for where, energy, color, size in [
        ((-3.3,-4,6.5),530,(1,.861,.757),4.1),
        ((1.3,1.84,3.2),312,(.58,.855,1),2.4),
        ((2,-3.1,2.3),121,(.993,.693,.554),3),
        ((-1.61,1.39,.98),41,(1,.476,.22),2)]:
        bpy.ops.object.light_add(type='AREA', location=where)
        lamp = bpy.context.object
        view(where,(0,0,1),lamp)
        lamp.data.energy=energy
        lamp.data.shape='DISK'
        lamp.data.size=size
        lamp.data.color=color
    bpy.ops.mesh.primitive_plane_add(size=190, location=(0,0,-.001))
    floor = bpy.context.object
    m = bpy.data.materials.new('Forest floor')
    m.use_nodes = True
    bs = m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(.027,.098,.112,1)
    bs.inputs['Roughness'].default_value=.86
    floor.data.materials.append(m)
    for arg in args or ['side']:
        pr = arg.split(':')
        preset = pr[0]
        if len(pr) > 1 and rig:
            rig.animation_data.action = bpy.data.actions.get(pr[1])
            if rig.animation_data.action.slots:
                rig.animation_data.action_slot = rig.animation_data.action.slots[0]
            scene.frame_set(int(pr[2]))
        config = {
            'side': (0,12,3.52,(0,0,1.06)),
            'hero': (24,14,3.52,(-.04,0,1.06)),
            'face': (48,7,1.84,(-.954,-.15,1.47)),
            'back': (-132,20,3.47,(0,0,1.02)),
            'front': (81,11,3.26,(0,0,1.03)),
            'action': (2,9,4.45,(-.16,0,1.08)),
            'jump': (3,8,4.2,(0,0,1.12)),
            'end': (6,21,3.92,(0,0,.88)),
        }
        az,elev,scale,target = config.get(preset,config['side'])
        floor.hide_render = preset == 'jump'
        az, elev = radians(az),radians(elev)
        camera.data.ortho_scale = scale
        view(Vector(target) + 6 * Vector((-sin(az)*cos(elev),-cos(az)*cos(elev),sin(elev))),target,camera)
        sc.filepath = str(HERE.parent/(arg.replace(':','-')+'.png'))
        bpy.ops.render.render(write_still=True)

if __name__ == '__main__':
    preview(next((o for o in bpy.context.scene.objects if o.type == 'ARMATURE'),None))
