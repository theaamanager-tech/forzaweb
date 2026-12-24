from math import pi, cos, sin, radians, sqrt
import numpy as np
import bpy
from mathutils import Vector, Matrix, Euler

V = Vector
I = Matrix.Identity(4)
T = Matrix.Translation
TAU = pi * 2
CLIPS = dict(Idle=72, Walk=24, Hit=15, Strike=30, Launch=27, Death=42, Spawn=36)
MARKS = {
    'Strike': [('Gather',8),('Contact',15),('Recover',23)],
    'Hit': [('Recoil',3),('Land',9)],
    'Spawn': [('Roar',13),('Land',21)],
    'Death': [('Fall',11),('Impact',18),('Rest',37)],
    'Launch': [('Airborne',5),('Inverted',13),('Brace',23)],
    'Walk': [('Left contact',0),('Right contact',12)],
}

def rot(roll=0, pitch=0, yaw=0):
    return Euler((radians(roll),radians(pitch),radians(yaw)),'XYZ').to_matrix().to_4x4()

def around(p, roll=0, pitch=0, yaw=0):
    p = V(p)
    return T(p) @ rot(roll,pitch,yaw) @ T(-p)

def chain(s):
    suffix = '.L' if s == 1 else '.R'
    return ['Humerus'+suffix,'Forearm'+suffix,'Hand'+suffix], [
        'Thigh'+suffix,'Shin'+suffix,'Hock'+suffix,'Foot'+suffix]

def make_armature(obj, wts, turn, front, rear, tail, fit):
    skeleton = {}
    legs = []
    def bone(name,a,b,parent=None):
        skeleton[name] = (V(a),V(b),parent)
    bone('Root',(0,0,0),(0,0,.29))
    bone('Balance',(0,0,1.145),(0,0,1.445),'Root')
    bone('Pelvis',(.548,0,1.194),(.193,0,1.207),'Balance')
    bone('Spine',(.193,0,1.207),(-.224,0,1.254),'Pelvis')
    bone('Chest',(-.224,0,1.254),(-.591,0,1.349),'Spine')
    bone('Neck',(-.591,0,1.349),(-.842,0,1.387),'Chest')
    bone('Head',(-.842,0,1.387),(-1.424,0,1.26),'Neck')
    bone('Jaw',(-1.018,0,1.132),(-1.413,0,1.043),'Head')
    for s in [1,-1]:
        suffix = '.L' if s == 1 else '.R'
        bone('Ear'+suffix,(-.922,-.281*s,1.527),(-.729,-.403*s,1.819),'Head')
        for names, pts, parent in zip(chain(s),[front,rear],['Chest','Pelvis']):
            joints = [V((x,y*s,z)) for x,y,z in pts]
            for i, name in enumerate(names):
                bone(name,joints[i],joints[i+1],parent)
                parent = name
            legs.append((s,names,joints))
    for i in range(len(tail)-1):
        bone('Tail.%02d' % (i+1),tail[i],tail[i+1],'Tail.%02d'%i if i else 'Pelvis')
    skeleton = {k:(fit(a),fit(b),p) for k,(a,b,p) in skeleton.items()}
    legs = [(s,n,[fit(p) for p in ps]) for s,n,ps in legs]
    data = bpy.data.armatures.new('Sunwarden skeleton')
    rig = bpy.data.objects.new('Sunwarden rig',data)
    bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    data.display_type='STICK'
    bpy.ops.object.mode_set(mode='EDIT')
    for name, (a, b, parent) in skeleton.items():
        eb = data.edit_bones.new(name)
        eb.head = turn @ a
        eb.tail = turn @ b
        if parent:
            eb.parent = data.edit_bones[parent]
            if (eb.head-eb.parent.tail).length < .00001:
                eb.use_connect=True
    bpy.ops.object.mode_set(mode='OBJECT')
    groups = {k:data.collections.new(k) for k in ['Core','Head','Legs','Tail']}
    for name, b in data.bones.items():
        if name.startswith('Tail.'):
            g='Tail'
        elif name in ['Neck','Head','Jaw','Ear.L','Ear.R']:
            g='Head'
        elif name.endswith(('.L','.R')):
            g='Legs'
        else:
            g='Core'
        groups[g].assign(b)
        b.color.palette = {'Core':'THEME04','Head':'THEME02','Tail':'THEME09','Legs':'THEME03'}[g]
    vg = {n:obj.vertex_groups.new(name=n) for n in skeleton}
    by_group = {}
    for i, weights in enumerate(wts):
        group = {weights:1.} if isinstance(weights,str) else weights
        for name, influence in group.items():
            by_group.setdefault((name,influence),[]).append(i)
    for (name, influence), ids in by_group.items():
        vg[name].add(ids,float(influence),'REPLACE')
    obj.parent = rig
    mod = obj.modifiers.new('Weighted joints','ARMATURE')
    mod.object = rig
    mod.use_vertex_groups = True
    return rig,skeleton,legs

def smooth(t):
    t=max(0,min(t,1))
    return t*t*(3-2*t)

def sample(t, seq):
    if t <= seq[0][0]:
        return seq[0][1:]
    for a,b in zip(seq,seq[1:]):
        if t <= b[0]:
            q = smooth((t - a[0]) / (b[0] - a[0]))
            return tuple((1-q)*x+q*y for x,y in zip(a[1:],b[1:]))
    return seq[-1][1:]

class Performance:
    def __init__(self):
        self.air = False
        self.pos = (0,0,0)
        self.balance = (0,0,0)
        self.pelvis = self.spine = self.chest = self.neck = (0,0,0)
        self.head = (0,-1,9)
        self.jaw = -3
        self.ears = (0,0)
        self.tail = (0,0,0)
        self.paws = {(s,front):(s*.088 if front else s*.074,0,0,0,0,0) for s in [1,-1] for front in [True,False]}

    def step(self, s, fore, x=0, z=0, tilt=0, spread=0, hock=0, yaw=0, stagger=1):
        a = (.088 if fore else .074)*s*stagger
        self.paws[s,fore] = (a+x,-s*spread,z,tilt,hock,yaw*s)

def perform(action,f):
    t = f / CLIPS[action]
    a = TAU * t
    p = Performance()
    if action=='Idle':
        breath = sin(a)
        shift = sin(a-.5)
        shake = smooth((f-36)/3) - smooth((f-40)/5)
        twitch = smooth((f-41)/2) - smooth((f-44)/3)
        p.pos = (.02*shift,.017*sin(a+.35),.019*breath)
        p.balance = (1.18*shift,.74*breath,-.37*shift)
        p.pelvis = (0,-.73*breath,.78*sin(a))
        p.spine = (-1.2*shift,.84*breath,1.05*shift)
        p.chest = (1.01*shift,.93*sin(a-.4),-.47*shift)
        p.neck = (.73*sin(a),-1.85*sin(a-.7),.93*sin(a-.13))
        p.head = (-2.13*shift-2.34*shake,-2+1.1*sin(a-1.2),9+2.3*sin(a+.4)+3*shake)
        p.jaw=-4.2-2.2*sin(a-.4)-.84*sin(2*a+.8)
        p.ears=(3*sin(a*2-.5)-21*shake,4*sin(a*2+.62)-18*twitch)
        p.tail=(a,0,0)
    elif action=='Walk':
        phase = sin(a)
        beat = cos(2*a+.43)
        p.pos = (.014*sin(2*a),.033*sin(a+.1),-.013-.034*beat)
        p.balance = (2.34*cos(a+.31),1.47*sin(2*a),0)
        p.pelvis = (1.74*phase,1.75*beat,-3.9*phase)
        p.spine = (0,-1.28*beat,4.4*phase)
        p.chest = (-3.13*phase,-2.23*sin(2*a+.35),2.3*phase)
        p.neck = (-2*cos(a),3.14*sin(2*a-.11),-1.83*phase)
        p.head = (1.4*phase,-3+1.81*cos(2*a-.12),8.4+1.86*sin(a+.45))
        p.jaw = -7-3.17*cos(2*a-.77)
        p.ears=(4*sin(2*a-.35),3.5*sin(2*a-.71))
        p.tail=(a+.39,1.3,1.7)
        for s in [1,-1]:
            for fore in [True,False]:
                q = (t + (.50 if s==-1 else 0) + (0 if fore else .425))%1
                if q < .535:
                    dx = .406*(q/.535-.5)
                    lift = tilt = 0
                else:
                    k = (q-.535)/.465
                    dx = .406*(.5-smooth(k))
                    lift = sin(pi*k)**1.42 * (.153 if fore else .144)
                    tilt = -16*sin(TAU*k)*sin(pi*k)
                p.step(s,fore,dx,lift,tilt,.032*lift/.15,-lift*98,stagger=.18)
    elif action=='Hit':
        dx,z,yaw,torso,neck,head,jaw = sample(f,[
            (0,0,0,0,0,0,-1,-4), (1,.043,-.03,-2,-3,-4,-7,-10),
            (3,.192,.063,-6,9,10,14,-29),(5,.217,.051,-4,7,7,10,-23),
            (8,.091,-.081,2,-4,-2,-6,-11),(10,.028,-.095,2,-5,-4,-4,-4),
            (13,-.009,.008,0,.7,1,2,-5),(15,0,0,0,0,0,-1,-4)])
        hit, drop = sample(f,[(0,0,0),(2,1,0),(4,.87,0),(9,0,1),(14,0,0)])
        p.pos=(dx,-.035*hit,z)
        p.balance=(-6*hit+1.2*drop,torso,yaw)
        p.pelvis=(0,-2.5*hit,1.3*hit)
        p.spine=(0,4*hit,1.41*hit)
        p.chest=(-3.06*hit,5.1*hit-1.42*drop,4*hit)
        p.neck=(5.37*hit,neck,10*hit)
        p.head=(9*hit,head,9+13*hit-3*drop)
        p.jaw=jaw
        p.ears=(-24*hit,-28*hit)
        p.tail=(a*.72,-5.1*hit+4*drop,5*hit)
        for s in [1,-1]:
            u=f-(.53 if s==-1 else 0)
            x,lift,tilt=sample(u,[(0,0,0,0),(1,.012,.03,-2),(3,.136,.297,-24),
                           (5,.214,.355,-31),(7,.112,.181,-3),(9,.026,0,0),(15,0,0,0)])
            p.step(s,True,x,lift*(1+.175*s),tilt,.072*hit,yaw=11*hit)
            p.step(s,False,.037*hit,.015*hit,0,.012*hit,8*hit)
    elif action=='Strike':
        dx,z,pitch,swivel,arch,neck,head,jaw=sample(f,[
            (0,0,0,0,0,0,0,-1,-4),
            (5,.095,-.096,-4,-6,-3,1,4,-9),
            (9,.193,-.215,-7,-10,-6,-2,9,-14),
            (11,.097,-.14,-1,-7,-2,8,9,-24),
            (13,-.245,.017,4,2,4,4,-3,-37),
            (15,-.429,.012,-2,8,1,-4,-4,-24),
            (17,-.461,-.088,-6,10,-3,-5,-3,-6),
            (19,-.381,-.163,-8,6,-4,1,4,-3),
            (22,-.231,-.106,-2,2,-2,4,3,-7),
            (26,-.054,.019,2,-1,1,1,-3,-6),
            (30,0,0,0,0,0,0,-1,-4)])
        load, strike, land=sample(f,[(0,0,0,0),(8,1,0,0),(11,.83,.13,0),(14,0,1,0),
                                  (16,0,.97,0),(19,0,.25,1),(24,0,0,.12),(28,0,0,0)])
        p.pos=(dx,-.037*load+.045*strike,z)
        p.balance=(4*load-5.34*strike,pitch,swivel*.46)
        p.pelvis=(1*load,-2*load+2*strike,-swivel*.38)
        p.spine=(1.24*load,arch*.48,.63*swivel)
        p.chest=(2.31*load-4*strike,arch*.52,.56*swivel)
        p.neck=(2.12*strike,neck,-.44*swivel)
        p.head=(4.21*strike,head,9-.16*swivel)
        p.jaw=jaw
        p.ears=(-21*load-9*strike,-18*load-15*strike)
        p.tail=(a,-4.6*load+6.3*strike-3*land,7*load-6*strike)
        for s in [1,-1]:
            if s==1:
                x,h,r=sample(f,[(0,0,0,0),(6,.079,.099,-7),(9,.181,.15,-25),
                           (11,.16,.293,-29),(13,-.39,.614,-12),(15,-.793,.584,6),
                           (17,-.81,.294,4),(19,-.64,0,0),(22,-.598,0,0),
                           (25,-.308,.183,-12),(29,0,0,0)])
            else:
                x,h,r=sample(f,[(0,0,0,0),(9,.011,0,0),(12,-.03,.083,-13),(14,-.173,.226,-16),
                           (16,-.394,.112,3),(18,-.44,0,0),(21,-.411,0,0),(25,-.164,.137,-12),(28,0,0,0)])
            p.step(s,True,x,h,r,.031*load+.132*strike+.058*land,yaw=9*strike)
            x,h,r=sample(f+(1 if s==-1 else 0),[(0,0,0,0),(10,.023,0,0),(14,.154,.148,-17),
                                               (16,.045,.201,-32),(19,-.16,.108,-11),(21,-.22,0,0),
                                               (24,-.168,.068,-3),(28,0,0,0)])
            p.step(s,False,x,h,r,.037*load,-8*load+14*strike)
    elif action=='Launch':
        p.air=True
        spin = 360*(t - .48*sin(a)/TAU)
        e = sin(t*pi)**1.14
        tuck,whip = sample(f,[(0,0,0),(3,.24,1),(7,.79,.21),(13,1,-.2),
                              (18,.67,-.61),(22,.15,.12),(27,0,0)])
        p.balance=(21*sin(a)*e,spin,18*sin(a-.12)*e)
        p.pelvis=(0,7*tuck,2*whip)
        p.spine=(-5*tuck,-13*tuck,6*whip)
        p.chest=(-2*tuck,-8*tuck+5*whip,-5*tuck)
        p.neck=(4*tuck,11*whip-11*tuck,3*whip)
        p.head=(-12*tuck,13*whip-6*tuck-1,9+13*whip)
        p.jaw=-4-21*tuck-17*whip
        p.ears=(-24*e,-27*e)
        p.tail=(a,5.8*e+8*whip,9*e)
        for s in [1,-1]:
            p.step(s,True,.216*tuck+.075*e*s,.504*tuck+.061*e*s+.122*whip,-38*tuck+11*whip,
                   .171*e,yaw=13*tuck)
            p.step(s,False,-.218*tuck+.095*e*s,.378*tuck-.061*e*s,-25*tuck-9*whip,.134*e,
                   -32*tuck,yaw=11*tuck)
    elif action=='Death':
        p.air=True
        dx,roll,pitch,yaw,arch,neck,head,jaw=sample(f,[
            (0,0,0,0,0,0,0,-1,-4),
            (4,.123,-7,10,-3,6,12,11,-33),
            (8,.171,-17,8,-6,4,10,5,-26),
            (12,.16,-41,0,-12,-6,-1,-2,-17),
            (18,.119,-83,-3,-14,-13,-9,-12,-6),
            (21,.131,-72,1,-12,-9,-5,-2,-16),
            (25,.125,-81,-1,-13,-11,-9,-8,-8),
            (32,.123,-79,0,-13,-11,-9,-8,-11),
            (42,.123,-79,0,-13,-11,-9,-8,-11)])
        snap,fall,bounce=sample(f,[(0,0,0,0),(4,1,0,0),(9,.63,.09,0),(17,0,1,0),
                                  (21,0,.98,1),(26,0,1,0)])
        finish,flop=sample(f,[(0,0,0),(13,0,0),(19,.31,1),(24,.62,-.6),(31,.94,.17),(37,1,0)])
        p.pos=(dx,.162*fall,0)
        p.balance=(roll,pitch,yaw)
        p.pelvis=(4*snap+5*fall,-2*snap+2*fall,3*fall)
        p.spine=(-3*snap,arch*.51,2*snap+3*fall)
        p.chest=(-4*snap-5*fall,arch*.49,3*snap+3*fall)
        p.neck=(3*snap+2*fall,neck,6*snap-8*fall)
        p.head=(12*snap+12*fall-5*flop,head,9+10*snap-19*fall-3*finish)
        p.jaw=jaw
        p.ears=(-31*snap-16*fall,-21*snap-22*fall)
        p.tail=(a*.77,8*snap+6*fall-2*finish,11*fall+5*flop)
        for s in [1,-1]:
            p.step(s,True,.138*snap-(.305+.151*s)*fall-.037*bounce,
                   (.32+.17*s)*snap+(.107+.047*s)*fall+.111*bounce,-27*snap-12*fall+13*bounce,
                   .078*snap+.084*fall,yaw=17*fall-4*flop)
            p.step(s,False,.097*snap+(.154+.167*s)*fall,(.119-.086*s)*fall+.115*bounce,
                   12*snap+16*fall-11*bounce,.12*fall,-15*snap+8*fall,yaw=12*fall)
    elif action=='Spawn':
        dz,pitch,arch,neck,head,jaw=sample(f,[
            (0,-.256,-5,-6,-5,-7,-2),(5,-.312,-7,-5,-2,-3,-8),
            (9,-.056,4,4,6,6,-21),(13,.061,9,6,9,14,-38),(16,.035,7,5,6,11,-34),
            (19,-.01,1,1,-1,1,-17),(21,-.171,-6,-7,-5,-5,-7),
            (24,-.118,-5,-3,-2,-1,-4),(29,.007,2,0,1,2,-6),(36,0,0,0,0,-1,-4)])
        start,roar,land=sample(f,[(0,1,0,0),(6,.86,0,0),(11,0,.91,0),(14,0,1,0),
                                 (18,0,.79,0),(21,0,0,1),(26,0,0,.15),(34,0,0,0)])
        p.pos=(.073*start+.119*roar-.072*land,0,dz)
        p.balance=(2.4*roar,pitch,2.47*roar)
        p.pelvis=(0,-2*roar,-3*roar)
        p.spine=(-1.1*start,arch*.54,.7*roar)
        p.chest=(2.2*roar,arch*.46,3*roar)
        p.neck=(-1*roar,neck,3.8*roar)
        p.head=(-3*roar,head,9+6.3*roar)
        p.jaw=jaw
        p.ears=(-28*start-14*roar,-23*start-19*roar)
        p.tail=(a,-5*start+7*roar-3*land,3*start+3*roar)
        for s in [1,-1]:
            x,z,r=sample(f+.38*s,[(0,.109,0,0),(7,.093,0,0),(11,.128,.329,-23),
                            (14,.084,.389,-31),(17,-.171,.276,-11),(21,-.163,0,0),
                            (24,-.142,0,0),(27,-.079,.091,3),(31,0,0,0)])
            p.step(s,True,x,z*(1+.139*s),r,.083*start+.104*roar+.074*land,yaw=9*start+7*roar)
            p.step(s,False,.051*start,.008*roar,0,.078*start+ .051*land,-18*start+6*roar)
    return p

def segment(a,b,c,d):
    q=(b-a).normalized().rotation_difference((d-c).normalized())
    return T(c) @ q.to_matrix().to_4x4() @ T(-a)

def solve(hip,target,a,b,pole):
    v=target-hip
    l=max(abs(a-b)+.0001,min(a+b-.0001,v.length))
    axis=v.normalized()
    off=(a*a - b*b + l*l)/(2*l)
    arm=sqrt(max(0,a*a-off*off))
    bend=(pole-axis*pole.dot(axis)).normalized()
    return hip + axis*off + bend*arm, hip + axis*l

def pose(p,skeleton,legs):
    pose={'Root':I,'Balance':T(V(p.pos)) @ around(skeleton['Balance'][0],*p.balance)}
    def local(name,angles):
        a,_,parent=skeleton[name]
        pose[name]=pose[parent] @ around(a,*angles)
    for n,r in [('Pelvis',p.pelvis),('Spine',p.spine),('Chest',p.chest),('Neck',p.neck),('Head',p.head),
                ('Jaw',(0,p.jaw,0)),('Ear.L',(.78*p.ears[0],p.ears[0],-p.ears[0]*.21)),
                ('Ear.R',(-.78*p.ears[1],p.ears[1],p.ears[1]*.21))]:
        local(n,r)
    u,bend,swing=p.tail
    for i in range(5):
        angle = u-i*.57
        local('Tail.%02d' % (i+1),(
            5.7*sin(angle+.3)+.68*swing,
            2.7*cos(angle-.35)+.9*sin(2*angle)+bend*(1.2-i*.13),
            6.4*cos(angle)+swing*(.57+.16*i)))
    space = pose['Balance'] if p.air else I
    inverse = space.inverted()
    for s,names,pts in legs:
        fore = len(names)==3
        x,y,z,angle,hock,yaw=p.paws[s,fore]
        target=pts[-2]+V((x,y,z))
        heel=rot(0,hock,0)
        if not fore:
            target += heel.to_3x3() @ (pts[-3]-pts[-2])
        hip=inverse @ pose[skeleton[names[0]][2]] @ pts[0]
        pole=V((1,-s*.036,.33)) if fore else V((-1,-s*.041,-.12))
        mid,end=solve(hip,target,(pts[1]-pts[0]).length,(pts[2]-pts[1]).length,pole)
        pose[names[0]]=space @ segment(pts[0],pts[1],hip,mid)
        pose[names[1]]=space @ segment(pts[1],pts[2],mid,end)
        if not fore:
            pose[names[2]]=space @ T(end) @ heel @ T(-pts[2])
            end += heel.to_3x3() @ (pts[3]-pts[2])
        pose[names[-1]]=space @ T(end) @ rot(0,angle,yaw) @ T(-pts[-2])
    return pose

def animate(obj,pts,wts,turn,front,rear,tail,fit):
    rig,skeleton,legs = make_armature(obj,wts,turn,front,rear,tail,fit)
    bones = rig.pose.bones
    rest={k:turn.inverted() @ b.bone.matrix_local for k,b in bones.items()}
    irest={k:r.inverted() for k,r in rest.items()}
    lookup={n:i for i,n in enumerate(skeleton)}
    homogeneous=np.column_stack([np.asarray(pts),np.ones(len(pts))])
    wi=np.zeros((len(wts),2),dtype='i')
    influence=np.zeros((len(wts),2))
    for i,w in enumerate(wts):
        pairs = [(w,1.)] if isinstance(w,str) else list(w.items())
        for j,(n,v) in enumerate(pairs):
            wi[i,j]=lookup[n]
            influence[i,j]=v
    ad=rig.animation_data_create()
    scene=bpy.context.scene
    scene.frame_start=0
    scene.frame_end=CLIPS['Idle']
    for name,nframes in CLIPS.items():
        act=bpy.data.actions.new(name)
        act.use_fake_user=True
        ad.action=act
        for tag,frame in MARKS.get(name,[]):
            act.pose_markers.new(tag).frame=frame
        previous={}
        low,high=10,-10
        for f in range(nframes+1):
            p=perform(name,f)
            transforms=pose(p,skeleton,legs)
            m=np.asarray([transforms[n][2][:] for n in skeleton])
            z=np.einsum('ij,ijk,ik->i',influence,m[wi],homogeneous)
            adjustment = -float(z.min()) if name not in ('Launch',) else 0
            low=min(low,z.min()+adjustment)
            high=max(high,z.max()+adjustment)
            for n in skeleton:
                if n=='Root':
                    continue
                b=bones[n]
                parent=skeleton[n][2]
                matrix = irest[n] @ transforms[parent].inverted() @ transforms[n] @ rest[n]
                q = matrix.to_quaternion()
                if n in previous:
                    q.make_compatible(previous[n])
                previous[n]=q.copy()
                b.rotation_mode='QUATERNION'
                b.rotation_quaternion=q
                b.keyframe_insert(data_path='rotation_quaternion',frame=f,group=n)
                if n=='Balance':
                    b.location=matrix.translation+(irest[n].to_3x3() @ V((0,0,adjustment)))
                    b.keyframe_insert(data_path='location',frame=f,group=n)
                elif matrix.translation.length>.001:
                    raise ValueError((name,f,n,tuple(matrix.translation)))
        print('Clip:',name,nframes,'frames',round(float(low),4),'..',round(float(high),4),flush=True)
        ad.action=None
    ad.action=bpy.data.actions['Idle']
    ad.action_slot=ad.action.slots[0]
    scene.frame_set(0)
    return rig
