from tailor import *
from figure import fingers

REST={}
def joint(name,parent,start,end,deform=True):
    REST[name]=(parent,xyz(start),xyz(end),deform)
joint('Root',None,(0,0,0),(0,0,.28))
joint('Hips','Root',(0,0,.987),(0,0,1.11))
joint('Spine','Hips',(0,0,1.11),(0,0,1.28))
joint('Chest','Spine',(0,0,1.28),(0,0,1.525))
joint('Neck','Chest',(0,0,1.525),(0,0,1.61))
joint('Head','Neck',(0,0,1.61),(0,0,1.846))
joint('Fringe','Head',(0,.07,1.903),(0,.14,1.775))
joint('Nape','Head',(0,-.071,1.84),(0,-.14,1.64))
for s,side in [(-1,'.R'),(1,'.L')]:
    joint('Hair'+side,'Head',(.096*s,.0,1.867),(.115*s,.044,1.665))
    joint('Skirt'+side,'Hips',(s*.143,-.076,1.072),(s*.203,-.154,.71))
    joint('Tail'+side,'Skirt'+side,(s*.203,-.154,.71),(s*.27,-.366,.428))
    shoulder=(s*.215,0,1.464);elbow=(s*.307,-.039,1.171);wrist=(s*.318,.036,.91);grip=(s*.321,.066,.82)
    joint('Clavicle'+side,'Chest',(s*.028,.0,1.45),shoulder)
    joint('UpperArm'+side,'Clavicle'+side,shoulder,elbow)
    joint('Forearm'+side,'UpperArm'+side,elbow,wrist)
    joint('Hand'+side,'Forearm'+side,wrist,grip)
    if s<0:
        joint('WeaponSocket.R','Hand.R',grip,(-.321,.36,.82))
        joint('BladeTip','WeaponSocket.R',(-.321,1.76,.82),(-.321,1.815,.82))
    for name,chain in fingers(s):
        for j in range(3):
            entry=name+side+'.'
            joint(entry+str(j+1),'Hand'+side if j==0 else entry+str(j),chain[j],chain[j+1])
    hip=(s*.111,0,.985);knee=(s*.108,.033,.54);ankle=(s*.108,0,.117);toe=(s*.108,.139,.056)
    joint('Thigh'+side,'Hips',hip,knee)
    joint('Shin'+side,'Thigh'+side,knee,ankle)
    joint('Foot'+side,'Shin'+side,ankle,toe)
    joint('Toe'+side,'Foot'+side,toe,(s*.108,.218,.041))
    for name,loc in [('HandIK',wrist),('ElbowPole',(s*.55,-.42,1.122)),('FootIK',ankle),('KneePole',(s*.11,.56,.54))]:
        joint(name+side,'Root',loc,(loc[0],loc[1],loc[2]+.142),False)

def create():
    arm=bpy.data.armatures.new('Kinetik • IK / FK')
    obj=bpy.data.objects.new('Arka',arm)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active=obj
    obj.select_set(True)
    obj.show_in_front=True
    arm.display_type='OCTAHEDRAL'
    bpy.ops.object.mode_set(mode='EDIT')
    for key,(parent,start,end,deform) in REST.items():
        bone=arm.edit_bones.new(key)
        bone.head=start;bone.tail=end;bone.use_deform=deform
        if parent:bone.parent=arm.edit_bones[parent]
        if abs((end-start).normalized().dot(V((1,0,0))))<.96:bone.align_roll(V((1,0,0)))
    bpy.ops.object.mode_set(mode='POSE')
    layers={k:arm.collections.new(k) for k in ('Body','Hands','Weapon','Cloth and hair','IK Controls')}
    for bone in arm.bones:
        key=bone.name
        group='Body'
        if not bone.use_deform:group='IK Controls'
        elif key.startswith(('Fringe','Nape','Skirt','Tail','Hair')):group='Cloth and hair'
        elif key.startswith(('Index','Middle','Ring','Little','Thumb')):group='Hands'
        elif key.startswith(('Blade','Weapon')):group='Weapon'
        layers[group].assign(bone)
        bone.color.palette={'Body':'THEME04','Hands':'THEME06','Weapon':'THEME09','Cloth and hair':'THEME03','IK Controls':'THEME02'}[group]
    for side in ['.R','.L']:
        for label,limb,target,pole in [('Arm','Forearm','HandIK','ElbowPole'),('Leg','Shin','FootIK','KneePole')]:
            key='IK_'+label+side
            obj[key]=0.
            obj.id_properties_ui(key).update(min=0.,max=1.,description='0: authored FK, 1: solve to '+target+side)
            solver=obj.pose.bones[limb+side].constraints.new('IK')
            solver.name=key
            solver.target=solver.pole_target=obj
            solver.subtarget=target+side
            solver.pole_subtarget=pole+side
            solver.pole_angle=-pi/2
            solver.chain_count=2
            solver.use_stretch=False
            drv=solver.driver_add('influence').driver
            var=drv.variables.new();var.name='blend';var.type='SINGLE_PROP'
            var.targets[0].id=obj;var.targets[0].data_path='["'+key+'"]'
            drv.expression='blend'
    bpy.ops.object.mode_set(mode='OBJECT')
    return obj

AX=V((1,0,0));AY=V((0,1,0));AZ=V((0,0,1))
def rot(x=0,y=0,z=0):
    return Quaternion(AZ,z*pi/180) @ Quaternion(AY,y*pi/180) @ Quaternion(AX,x*pi/180)
def two_link(start,goal,pole,a,b):
    d=goal-start
    if d.length<1e-4:d=V((0,0,-.1))
    r=min(a+b-.0001,max(abs(a-b)+.0001,d.length))
    d.normalize()
    z=(a*a+r*r-b*b)/(2*r)
    perp=(pole-d*pole.dot(d)).normalized()
    return start+d*z+perp*sqrt(max(.0,a*a-z*z)),start+d*r
def aim(key,goal):
    ref=REST[key][2]-REST[key][1]
    return ref.rotation_difference(goal)
def build_pose(k):
    q={};loc={}
    def pos(key):
        pa,p,_,_=REST[key]
        if not pa:return p
        return pos(pa)+q[pa]@(p-REST[pa][1])+loc.get(key,V())
    def add(key,r=None):
        pa=REST[key][0]
        q[key]=(q[pa] if pa else Quaternion())@(r or Quaternion())
    def two(u,f,w,pole,ik,bend):
        start=pos(u)
        a,b=[(REST[key][2]-REST[key][1]).length for key in [u,f]]
        mid,end=two_link(start,w,pole,a,b)
        q[u]=aim(u,mid-start);q[f]=aim(f,end-mid)
        loc[ik]=end-REST[ik][1];loc[bend]=mid+pole.normalized()*.41-REST[bend][1]
        q[ik]=q[bend]=Quaternion()
    add('Root')
    loc['Hips']=xyz((k['sway'],k['shift'],k['lift']))
    pitch,turn,bank=k['lean'],k['yaw'],k['roll']
    q['Hips']=rot(pitch*.18,bank*.19,turn*.16)
    q['Spine']=rot(pitch*.54,bank*.52,turn*.52)
    q['Chest']=rot(pitch,bank,turn)
    q['Neck']=rot(pitch*.69,bank*.75,turn*.76)
    q['Head']=rot(k['nod']+pitch*.4,bank*.49,k['look']+turn*.29)
    wind=k['wind']
    add('Fringe',rot(wind*.59))
    add('Nape',rot(wind*1.38))
    for s,side in [(-1,'.R'),(1,'.L')]:
        add('Hair'+side,rot(wind*.86,wind*s*.18))
        add('Skirt'+side,rot(k['coat']+s*wind*.67,-s*5+bank*.24,turn*.22))
        add('Tail'+side,rot(wind*.75+k['coat']*.36,-s*4))
        foot=k['back'] if s<0 else k['front']
        footq=rot(foot[2],0,s*k['stance'])
        le='Thigh'+side;sh='Shin'+side
        goal=xyz((s*k['base'],foot[0],.117+foot[1]))
        two(le,sh,goal,xyz((s*.25,1,.072)),'FootIK'+side,'KneePole'+side)
        q['Foot'+side]=footq
        add('Toe'+side,rot(-.44*max(foot[2],0)))
        add('Clavicle'+side,rot(k['clav'] if s<0 else 0,0,5*s))
        if s<0:
            hand=rot(-k['blade'],k['twirl'],k['arc'])
            wrist=xyz(k['grip'])-hand@(REST['Hand.R'][2]-REST['Hand.R'][1])
            pole=xyz(k['elbow'])
        else:
            hand=rot(-k['offTilt'],0,k['offTwist'])
            wrist=xyz(k['left'])
            pole=xyz((.85,-.84,-.76))
        two('UpperArm'+side,'Forearm'+side,wrist,pole,'HandIK'+side,'ElbowPole'+side)
        q['Hand'+side]=hand
        for digit in ['Thumb','Index','Middle','Ring','Little']:
            for j in range(1,4):
                relax=k['open'] if s>0 else 0
                add(digit+side+'.'+str(j),rot(0,s*relax*(.2 if digit=='Thumb' else [0,15,39,41][j])))
    add('WeaponSocket.R');add('BladeTip')
    return q,loc

def set_frame(obj,k,frame,prev,key=True):
    q,loc=build_pose(k)
    for name,(pa,_,_,_) in REST.items():
        pb=obj.pose.bones[name]
        r=pb.bone.matrix_local.to_quaternion()
        basis=r.inverted() @ (q[pa].inverted() if pa else Quaternion()) @ q[name] @ r
        basis.normalize()
        if name in prev and basis.dot(prev[name])<0:basis.negate()
        prev[name]=basis.copy()
        pb.rotation_mode='QUATERNION';pb.rotation_quaternion=basis
        if name in loc:
            pb.location=r.inverted()@loc[name]
            if key:pb.keyframe_insert('location',frame=frame,group=name)
        if key and name not in ('Root','BladeTip','WeaponSocket.R') and pb.bone.use_deform:
            pb.keyframe_insert('rotation_quaternion',frame=frame,group=name)
