import bpy, bmesh, json
from math import pi, sin, cos, sqrt, atan2
from mathutils import Vector, Quaternion, Matrix
from pathlib import Path

DIR=Path(__file__).resolve().parent
COLORS=json.loads((DIR/'swatches.json').read_text())
TAU=pi*2
V=Vector
def xyz(p): return Vector((p[0],-p[1],p[2]))
def unit(x): return min(1,max(0,x))
def smooth(x):
    x=unit(x)
    return x*x*(3-2*x)
def mix(a,b,t):
    t=smooth(t)
    if t<=.00001:return {a:1.0}
    if t>=.99999:return {b:1.0}
    return {a:1-t,b:t}
def resolve(bind,pt,t):
    if callable(bind):return bind(pt,t)
    return {bind:1.} if isinstance(bind,str) else bind
def curve(points,count):
    pts=[Vector(p) for p in points]
    out=[]
    for i in range(count):
        a=i/(count-1)*(len(pts)-1)
        k=min(int(a),len(pts)-2)
        u=a-k
        p0,p1,p2,p3=pts[max(0,k-1)],pts[k],pts[k+1],pts[min(len(pts)-1,k+2)]
        out.append((2*p1+(p2-p0)*u+(2*p0-5*p1+4*p2-p3)*u**2+(3*p1-p0-3*p2+p3)*u**3)*.5)
    return out
def sample(vals,t):
    if isinstance(vals,(float,int)):return vals
    x=t*(len(vals)-1)
    i=int(x)
    return vals[i]+(vals[min(i+1,len(vals)-1)]-vals[i])*(x-i)
def mesh_group(color):
    if color in ('skin','rose','lip','brow','ivory','sclera','iris','glint','pupil'):return 1
    if color in ('flame','crystal','edge'):return 2
    return 0
class Tailor:
    def __init__(self):
        self.verts=[];self.weights=[];self.faces=[];self.surfaces=[]
    def face(self,indices,color,uv,smooth):
        i=COLORS.index(color)
        self.faces.append(indices)
        self.surfaces.append((mesh_group(color),smooth,[((i%8+.035+.93*u)/8,(i//8+.035+.93*v)/8) for u,v in uv]))
    def sheet(self,rows,color,bind,closed=False,end=False,smooth=True,flip=False):
        rows=[[V(p) for p in row] for row in rows]
        start=len(self.verts)
        m=len(rows);n=len(rows[0]);w=n if closed else n-1
        for i,row in enumerate(rows):
            for p in row:
                self.verts.append(xyz(p))
                self.weights.append(resolve(bind,p,i/(m-1)))
        for i in range(m-1):
            for j in range(w):
                a=start+i*n+j;b=start+i*n+(j+1)%n
                q=(a,b,b+n,a+n)
                uv=((j/w,i/(m-1)),((j+1)/w,i/(m-1)),((j+1)/w,(i+1)/(m-1)),(j/w,(i+1)/(m-1)))
                c=color(i,j) if callable(color) else color
                self.face(q[::-1] if flip else q,c,uv[::-1] if flip else uv,smooth)
        if end:
            for i in (0,m-1):
                q=tuple(start+i*n+j for j in range(n))
                uv=tuple((.5+.45*sin(TAU*j/n),.5+.45*cos(TAU*j/n))for j in range(n))
                self.face(q[::-1] if (not i)!=flip else q,color if isinstance(color,str) else color(max(0,i-1),0),uv,False)
    def loft(self,rows,color,bind,n=20,form=None,end=True,smooth=True):
        rings=[]
        for i,(z,w,r,*offset) in enumerate(rows):
            x,y=(offset+[0,0])[:2]
            ring=[]
            for j in range(n):
                a=(j/n-.5)*TAU
                pt=(x+w*sin(a),y+r*cos(a),z)
                if form:pt=form(*pt,a,i)
                ring.append(pt)
            rings.append(ring)
        self.sheet(rings,color,bind,True,end,smooth)
    def sweep(self,pts,wide,deep,color,bind,axis=(1,0,0),sides=10,flat=False,sub=0):
        pts=curve(pts,sub) if sub else list(map(V,pts))
        rings=[];x=V(axis).normalized()
        for i,p in enumerate(pts):
            t=i/(len(pts)-1)
            normal=(pts[min(len(pts)-1,i+1)]-pts[max(0,i-1)]).normalized()
            if abs(x.dot(normal))>.999:x=normal.orthogonal().normalized()
            x=(x-normal*x.dot(normal)).normalized()
            y=normal.cross(x).normalized()
            rings.append([p+x*(sample(wide,t)*sin(TAU*(j/sides-.5)))+y*(sample(deep,t)*cos(TAU*(j/sides-.5))) for j in range(sides)])
        self.sheet(rings,color,bind,True,True,not flat)
    def line(self,pts,r,c,b,sub=0,n=6):
        self.sweep(pts,r,r,c,b,sides=n,sub=sub)
    def gem(self,p,w,d,h,color,bind):
        x,y,z=p
        self.loft([(z-h,w*.045,d*.045,x,y),(z,w,d,x,y),(z+h,w*.045,d*.045,x,y)],color,bind,n=4,smooth=False)
    def oval(self,p,w,d,h,color,bind,n=12,m=8):
        x,y,z=p;rows=[]
        for j in range(m+1):
            a=(j/m-.5)*3.10
            rows.append((z+h*sin(a),w*cos(a),d*cos(a),x,y))
        self.loft(rows,color,bind,n=n)
    def panel(self,pts,offset,c,b,bevel=.06):
        a=list(map(V,pts));off=V(offset)
        mid=sum(a,V())/len(a)
        rows=[a,[p+off*.78 for p in a],[p.lerp(mid,bevel)+off for p in a]]
        self.sheet(rows,c,b,True,True,False)
    def body(self,rig,name,materials):
        m=bpy.data.meshes.new(name)
        m.from_pydata(self.verts,[],self.faces);m.update()
        for value in materials:m.materials.append(value)
        layer=m.uv_layers.new(name='Arka Painted Atlas')
        for f,(idx,sm,uv) in zip(m.polygons,self.surfaces):
            f.material_index=idx;f.use_smooth=sm
            for loop,coord in zip(f.loop_indices,uv):layer.data[loop].uv=coord
        bm=bmesh.new()
        bm.from_mesh(m)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bm.to_mesh(m);bm.free()
        m.update()
        o=bpy.data.objects.new(name,m)
        bpy.context.collection.objects.link(o)
        groups={}
        for i,wt in enumerate(self.weights):
            for key,fraction in wt.items():
                if key not in groups:
                    assert key in rig.data.bones,key
                    groups[key]=o.vertex_groups.new(name=key)
                if fraction>.00001:groups[key].add([i],float(fraction),'REPLACE')
        arm=o.modifiers.new('Arka • Skeletal','ARMATURE')
        arm.object=rig;o.parent=rig
        return o
