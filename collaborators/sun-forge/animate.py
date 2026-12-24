import sys
from math import cos, sin, sqrt, tau
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path[:0] = [str(HERE), str(HERE.parent/'veil-kin')]
from cinderhorn import sculpt
from loom import Loom, V, T, rot, curve, ease


def point_bone(a, b, start, end):
    rotation = (b-a).rotation_difference(end-start).to_matrix().to_4x4()
    return T(start) @ rotation @ T(-a)


def step(pose, names, points, stride, lift, angle, flying):
    a,b,c,_ = points
    side = -1 if a.y<0 else 1
    space = pose.world['Poros'] if flying else pose.world['Root']
    hip = space.inverted() @ pose.world[pose.bones[names[0]][2]] @ a
    delta = c + V((stride,side*lift*.25,lift)) - hip
    direction = delta.normalized()
    u,v = (b-a).length,(c-b).length
    length = min(u+v-.0001,max(abs(u-v)+.0001,delta.length))
    hint = b-a
    pole = (hint-direction*direction.dot(hint)).normalized()
    x = (length*length+u*u-v*v)/(2*length)
    knee = hip+direction*x+pole*sqrt(max(0,u*u-x*x))
    ankle = hip+direction*length
    pose.world[names[0]] = space @ point_bone(a,b,hip,knee)
    pose.world[names[1]] = space @ point_bone(b,c,knee,ankle)
    pose.world[names[2]] = space @ T(ankle) @ rot(y=angle) @ T(-c)


def animate(p, clip, f, end):
    t = f/end
    phase = tau*t
    tilt, roll, thrust = 0, 0, 0
    wing = 1.8+1.3*sin(phase)
    dip = .017*(cos(phase)-1)
    horn = 2.3*sin(phase)
    snap = 0
    floor = 0
    if clip=='Walk':
        roll = 3.2*sin(phase)
        dip = -.05*abs(sin(phase))
        horn = 4*cos(phase*2)
    elif clip=='Strike':
        thrust,dip,tilt,horn,wing,snap = curve(f,
            (0,0,0,0,0,0,0),(8,.14,-.12,-8,-9,14,12),(12,.19,-.16,-12,-14,32,22),
            (15,-.41,.065,9,11,47,2),(18,-.27,.085,14,17,35,0),(25,.04,-.06,-4,-4,9,7),
            (30,0,0,0,0,0,0))
    elif clip=='Hit':
        tilt,thrust,wing = curve(f,(0,0,0,0),(3,11,.14,29),(8,-6,.03,12),(15,0,0,0))
        horn = tilt*.86
    elif clip=='Launch':
        tilt,roll,wing = curve(f,(0,0,0,1),(6,34,9,43),(13,54,29,61),(21,18,-11,27),(27,0,0,1))
        floor = None
    elif clip=='Death':
        tilt,roll,wing,snap = curve(f,(0,0,0,0,0),(6,26,25,47,21),(16,-7,103,12,11),
            (22,4,121,6,4),(30,-5,100,11,5),(37,-5,104,7,4),(42,-5,104,7,4))
    elif clip=='Spawn':
        floor,tilt,wing = curve(f,(0,1.65,-19,55),(8,1.08,-12,64),(17,0,-5,45),
            (21,0,-11,19),(28,0,6,6),(36,0,0,1))
        wing += 8*sin(phase*6)*(1-t)
        dip = -.17*max(0,1-abs(f-20)/5)
    p.bend('Poros',roll,tilt,0,(thrust,0,dip))
    p.bend('Perut',0,-tilt*.21)
    p.bend('Dada',0,tilt*.2)
    p.bend('Kepala',pitch=horn*.68)
    p.bend('Tanduk',pitch=horn*.42)
    p.bend('BladeTip')
    for s,suffix in ((1,'.L'),(-1,'.R')):
        p.bend('Sayap'+suffix,-s*wing*.24,-wing*.41,-s*wing*.78)
        p.bend('Rahang'+suffix,0,2*cos(phase)-snap*.35,s*(snap+3+2*sin(2*phase)))
        p.bend('Sungut'+suffix,0,7*sin(phase*2+.43*s)-horn*.25,s*(snap*.49+6*cos(phase)))
    for names,points,delay in shell.legs:
        q = phase + tau*(delay+(.5 if points[0].y>0 else 0))
        dx = lift = angle = 0
        flying = clip in ('Launch','Death','Spawn','Strike','Hit')
        if clip=='Walk':
            dx = .175*cos(q)
            lift = .112*max(0,sin(q))
            angle = -lift*73
        elif clip in ('Launch','Death'):
            curl = ease(t*3)*(1-ease((t-.65)*3) if clip=='Launch' else 1)
            lift = (.22+.043*sin(4*q)*(1-t))*curl
            angle = (1 if points[0].x<0 else -1)*curl*45
        elif clip=='Spawn':
            lift = .18*(1-ease(t*2.3))
        elif clip=='Strike' and points[0].x<0:
            lift = .22*max(0,1-abs(f-16)/6)
            dx = -lift*.45
            angle = -lift*102
        step(p,names,points,dx,lift,angle,flying)
    return floor


if __name__=='__main__':
    if not (HERE/'cinderhorn.png').exists():
        raise RuntimeError('Jalankan python enamel.py terlebih dahulu')
    shell = sculpt()
    beetle = Loom('cinderhorn',shell.name,14,{},HERE)
    beetle.verts,beetle.weights,beetle.polys = shell.vertices,shell.weights,shell.faces
    beetle.uv,beetle.smooth,beetle.mats = shell.uvs,shell.soft,shell.material
    beetle.bone('Root',(0,0,0),(0,0,.25))
    for name,(a,b,parent) in shell.skeleton.items():
        beetle.bone(name,a,b,parent or 'Root')
    beetle.save(animate,dict(Idle=72,Walk=24,Strike=30,Hit=15,Launch=27,Death=42,Spawn=36))
