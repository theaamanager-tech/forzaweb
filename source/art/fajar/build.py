import sys, time, json, math
from pathlib import Path
import bpy
from mathutils import Vector

base=Path(__file__).resolve().parent
sys.path[:0]=[str(base),str(base.parent)]
from tailor import Tailor
import figure, rig, poses

garden='--langit' in sys.argv
out=base.parent/'garden' if garden else base
title='Taman Langit' if garden else 'Jejak Fajar'
asset='arka-langit.glb' if garden else 'arka-fajar.glb'
if garden:
    from garden import langit
    langit.register(rig,poses)

start=time.time()
def log(msg):print('ARKA  %.2fs'%(time.time()-start),msg,flush=True)
quick='--test-model' in sys.argv
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.fps=60
scene.render.fps_base=1.
scene.world=bpy.data.worlds.new(title+' • Atelier')
scene.world.color=(.17,.19,.23)
scene.unit_settings.system='METRIC'
scene.render.engine='CYCLES'
cycles=bpy.context.preferences.addons['cycles'].preferences
try:
    cycles.compute_device_type='HIP'
    cycles.refresh_devices()
    names=[d.name for d in cycles.devices if d.type=='HIP']
    if names:scene.cycles.device='GPU'
    log('HIP '+str(names))
except TypeError:pass
master=bpy.data.images.load(str(base.parent/'Arka_Albedo_4K.png'))
master.pack()
materials=[]
for name in ['Aurora Weave','Face • Porcelain','Flux • Cyan']:
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    shader=mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value=.73
    node=mat.node_tree.nodes.new('ShaderNodeTexImage')
    node.image=master
    node.location=(-540,340)
    mat.node_tree.links.new(node.outputs['Color'],shader.inputs['Base Color'])
    if name.startswith('Flux'):
        mat.node_tree.links.new(node.outputs['Color'],shader.inputs['Emission Color'])
        shader.inputs['Emission Strength'].default_value=.8
    materials.append(mat)
arm=rig.create()
parts=[]
groups=[
    ('01 • Features',[lambda m:figure.face(m,expressive=garden)]),
    ('02 • Locks',[figure.hair]),
    ('03 • Vanguard',[figure.uniform,figure.arms,figure.legs]),
    ('04 • Mantle',[figure.tails]),
    ('05 • Orison',[figure.blade])]
if garden:groups.append(('06 • Sayap Angin',[langit.regalia]))
for name,funcs in groups:
    m=Tailor()
    for func in funcs:func(m)
    parts.append(m.body(arm,name,materials))
    log((name,len(m.verts),len(m.faces)))
arm.animation_data_create()
durations={}
bpy.context.preferences.edit.keyframe_new_interpolation_type='LINEAR'
for label,(duration,at) in poses.CLIPS.items():
    if quick and label!='Idle':continue
    action=bpy.data.actions.new(label)
    action.use_fake_user=True
    action.slots.new(id_type='OBJECT',name=arm.name)
    arm.animation_data.action=action
    arm.animation_data.action_slot=action.slots[0]
    end=round(duration*60)
    prev={}
    frames=set(range(0,end,2))|{end}
    impacts=[poses.IMPACTS[label]] if label in poses.IMPACTS else []
    if garden:impacts.extend(langit.EXTRA_HITS.get(label,()))
    for impact in impacts:
        action.pose_markers.new('Impact').frame=impact
        frames.update(range(impact-6,impact+7))
    for blink in poses.BLINKS.get(label,()):
        frames.update(range(round(blink*60)-4,round(blink*60)+6))
    for i in sorted(f for f in frames if 0<=f<=end):
        t=duration if i==end else i/60
        k=poses.sample_frame(label,t)
        if garden:langit.wind(k,t,duration)
        rig.set_frame(arm,k,i,prev)
    durations[label]=end/60
    log('Keyed '+label)
arm.animation_data.action=bpy.data.actions['Idle']
arm.animation_data.action_slot=bpy.data.actions['Idle'].slots[0]
scene.frame_start=0;scene.frame_end=120;scene.frame_set(0)
bpy.context.view_layer.update()
log(('bones',len(arm.data.bones),'active',arm.animation_data.action.name))
for obj in bpy.context.selected_objects:obj.select_set(False)
parts[0].select_set(True)
bpy.context.view_layer.objects.active=parts[0]
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.shading.color_type='TEXTURE'
            space.shading.light='STUDIO'
            space.overlay.show_overlays=False
            view=space.region_3d
            view.view_distance=3.45
            view.view_location=Vector((0,-.165,1.0))
            view.view_rotation=Vector((2.0,4.0,-.61)).to_track_quat('-Z','Y')
            view.view_perspective='ORTHO'
if not quick:
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'Arka.blend'),compress=True)
    (out/'clips.json').write_text(json.dumps(durations,indent=2))
    log('saved native master')
small=bpy.data.images.load(str(base.parent/'Arka_Albedo_2K.png'))
for mat in materials:
    for n in mat.node_tree.nodes:
        if n.type=='TEX_IMAGE':n.image=small
for pb in arm.pose.bones:
    for c in list(pb.constraints):pb.constraints.remove(c)
for driver in list(arm.animation_data.drivers):arm.animation_data.drivers.remove(driver)
for ob in [arm]+parts:ob.select_set(True)
bpy.context.view_layer.objects.active=arm
opts=dict(filepath=str(base.parents[1]/'assets'/asset),export_format='GLB',export_animation_mode='ACTIONS',
          export_animations=True,export_force_sampling=False,export_morph=False,export_skins=True,export_yup=True,
          export_frame_range=False,export_optimize_animation_size=True,export_negative_frame='CROP',
          export_armature_object_remove=False,export_texcoords=True,export_image_format='AUTO',
          export_materials='EXPORT',export_cameras=False,export_lights=False,export_influence_nb=4,
          export_leaf_bone=False,export_copyright='Arka | Silvershard • '+title,use_selection=True)
bpy.ops.export_scene.gltf(**opts)
log('done')
