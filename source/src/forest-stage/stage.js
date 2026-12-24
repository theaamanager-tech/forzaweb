import { buildChapter, chapters } from './chapters.js'
import { forestTexture } from '../resources.js'

const { sin, cos, PI, hypot, pow, max, min, abs, floor } = Math
const turn = PI * 2
const sat = x => min(1, max(0, x))
const add = (a,b) => [a[0]+b[0],a[1]+b[1],a[2]+b[2]]
const sub = (a,b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const times = (a,s) => [a[0]*s,a[1]*s,a[2]*s]
const mix = (a,b,t) => [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
const unit = v => times(v,1/(hypot(...v)||1))
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const fromHex = n => [n>>16,(n>>8)&255,n&255]
const white = [255,255,255]

export function createStage(B, scene, ultra=true, route) {
  let seed = 885247
  const rand = () => {
    seed ^= seed<<13
    seed ^= seed>>>17
    seed ^= seed<<5
    return (seed>>>0)/4294967296
  }
  const r = (a,b) => a+(b-a)*rand()
  const flip = () => rand()<.5 ? -1 : 1
  const pick = array => array[floor(rand()*array.length)]
  const c3 = hex => new B.Color3(...times(fromHex(hex),1/255))
  scene.clearColor = new B.Color4(.42,.82,.96,1)
  scene.fogMode = B.Scene.FOGMODE_EXP2
  scene.fogColor = c3(0x99dae0)
  scene.fogDensity = .022
  const sky = new B.HemisphericLight('Glade · skylight', new B.Vector3(.05,1,.18), scene)
  sky.diffuse = c3(0xaadeff)
  sky.groundColor = c3(0x556583)
  sky.specular = c3(0x84afdd)
  sky.intensity = .9
  const sun = new B.DirectionalLight('Glade · sunlight', new B.Vector3(.61,-.84,-.36).normalize(), scene)
  sun.position.set(-6.1,8.4,3.6)
  sun.diffuse = c3(0xffebc2)
  sun.specular = c3(0xfff0ca)
  sun.intensity = 1.32

  const tex = file => new B.Texture(forestTexture(file),scene,false,true,B.Texture.TRILINEAR_SAMPLINGMODE)
  const daylight = tex('sun.webp')
  daylight.coordinatesIndex = 1
  daylight.level = 1.12
  const glow = tex('light.png')
  glow.hasAlpha = true
  const flow = tex('flow.webp')
  const materials = {}
  function paint(name, texture, lit=false, mode='solid', level=1) {
    const mat = new B.StandardMaterial('Glade · '+name,scene)
    mat.emissiveColor = B.Color3.White()
    mat.specularColor = B.Color3.Black()
    mat.backFaceCulling = false
    mat.disableLighting = true
    if (texture) {
      mat.diffuseTexture = texture
      texture.level = level
    }
    if (lit) mat.ambientTexture = daylight
    if (mode==='clip') {
      texture.hasAlpha = true
      mat.useAlphaFromDiffuseTexture = true
      mat.transparencyMode = B.Material.MATERIAL_ALPHATEST
      mat.alphaCutOff = .33
    } else if (mode!=='solid') {
      mat.transparencyMode = B.Material.MATERIAL_ALPHABLEND
      mat.disableDepthWrite = true
      if (mode==='add') mat.alphaMode = B.Engine.ALPHA_ADD
      mat.useAlphaFromDiffuseTexture = !!texture
      mat.fogEnabled = false
    }
    if (name==='heavens') mat.fogEnabled = false
    materials[name] = mat
  }
  paint('heavens')
  paint('enamel')
  paint('granite',tex('stone.webp'),true,'solid',1.31)
  paint('relief',tex('relief.webp'),true,'solid',1.50)
  paint('cliff',tex('cliff.webp'),false,'solid',1.48)
  paint('pavers',tex('path.webp'),true,'solid',1.23)
  paint('velvet',tex('moss.webp'),true,'solid',1.42)
  paint('cedar',tex('grain.webp'),true,'solid',1.38)
  paint('herb',tex('leaves.webp'),true,'clip',1.21)
  paint('foam',flow,false,'solid',1.13)
  paint('rays',null,false,'add')
  paint('glow',glow,false,'add')
  paint('air',glow,false,'blend')
  paint('dust',glow,false,'add')
  if(route){
    paint('bloom',tex('blossom.webp'),false,'clip',1.06)
    paint('dusk',tex('senja.webp'),false,'blend')
    paint('canopy',tex('shade.webp'),false,'blend')
    materials.canopy.diffuseTexture.hasAlpha=true
    materials.glow.alpha=.69
    materials.dusk.alpha=.001
    materials.dusk.backFaceCulling=false
  }

  let zone='gate'
  const batches = new Map()
  class Batch {
    constructor(type, tag) {
      this.type=type
      this.tag=tag
      this.p=[]
      this.c=[]
      this.uv=[]
      this.aux=[]
      this.i=[]
      this.lit=!!materials[type].ambientTexture
    }
    point([x,y,z],col,u=x*.42,v=y*.42,a=1) {
      const id=this.p.length/3
      this.p.push(x,y,z)
      this.c.push(col[0]/255,col[1]/255,col[2]/255,a)
      this.uv.push(u,v)
      if (this.lit) this.aux.push((x-.67*y)*.098+.54,(z+.39*y)*.098+.51)
      return id
    }
    face(a,b,c,d) {
      this.i.push(a,b,c)
      if(d!==undefined) this.i.push(a,c,d)
    }
    quad(a,b,c,d,bc,tc=bc,u0=0,u1=1,v0=0,v1=1,ab=1,at=ab) {
      const j=this.point(a,bc,u0,v0,ab)
      this.point(b,bc,u1,v0,ab)
      this.point(c,tc,u1,v1,at)
      this.point(d,tc,u0,v1,at)
      this.face(j,j+1,j+2,j+3)
    }
    finish(dynamic=false) {
      const mesh=new B.Mesh((zone==='gate'?'Glade':zone)+' · '+this.tag,scene)
      mesh.material=materials[this.type]
      mesh.isPickable=false
      mesh.hasVertexAlpha=mesh.material.transparencyMode===B.Material.MATERIAL_ALPHABLEND
      mesh.alphaIndex=({air:0,rays:1,glow:2,dust:3})[this.type]||0
      const v=new B.VertexData()
      v.positions=new Float32Array(this.p)
      v.colors=new Float32Array(this.c)
      v.uvs=new Float32Array(this.uv)
      if (this.lit) v.uvs2=new Float32Array(this.aux)
      v.indices=this.p.length>196605?new Uint32Array(this.i):new Uint16Array(this.i)
      if(!route){
        v.normals=new Float32Array(this.p.length)
        B.VertexData.ComputeNormals(v.positions,v.indices,v.normals,{useRightHandedSystem:true})
      }
      v.applyToMesh(mesh,dynamic)
      if (!dynamic) mesh.freezeWorldMatrix()
      return mesh
    }
  }
  function batch(type,x,z) {
    const split=zone==='gate'&&z>-13||zone==='garden'&&z>-32
    const id=type+(split&&x!==undefined?':'+floor(x/(route?10:7)+.5):'')
    let b=batches.get(id)
    if (!b) {
      b=new Batch(type,id)
      batches.set(id,b)
    }
    return b
  }
  const glowAt = (x,y,z,w,h,color,alpha,kind='glow') => {
    batch(kind).quad([x-w,y-h,z],[x+w,y-h,z],[x+w,y+h,z],[x-w,y+h,z],color,color,0,1,0,1,alpha)
  }
  function stroke(b,pts,w,color,edge=color) {
    let last
    for(let i=0;i<pts.length;i++) {
      const a=pts[i?i-1:i], c=pts[i+1]||pts[i]
      const o=times(unit([c[1]-a[1],a[0]-c[0],0]),w*.5)
      const n=b.point(sub(pts[i],o),edge)
      b.point(add(pts[i],o),color)
      if (i) b.face(last,last+1,n+1,n)
      last=n
    }
  }
  const jade = fromHex(0x49726d)
  const glint = fromHex(0xf8f2c5)
  const dark = fromHex(0x142c40)
  const gold = fromHex(0xecc384)
  const azure = fromHex(0x7bfffe)
  function roundstone(x,y,z,rx,h,rz,col,moss=false,n=8) {
    const b=batch(moss?'velvet':'granite',x,z)
    const angle=r(0,1)
    const dir=r(-.37,.37)
    const pts=Array.from({length:n},(_,j)=>{
      const a=j*turn/n+angle+r(-.13,.13)
      return [cos(a)*rx*r(.84,1.18),r(-.12,.12),sin(a)*rz*r(.84,1.18)]
    })
    const offset=r(-.29,.26)
    const base=times(col,moss?.36:.59)
    for (let j=0;j<n;j++) {
      const p=pts[j], q=pts[(j+1)%n]
      const brightness=.81-.22*(p[0]+q[0])/rx+.08*(p[2]+q[2])/rz
      const point=(a,t,s)=>[x+a[0]*s+offset*t*rx,y+h*(t+a[1]+a[0]*dir/rx),z+a[2]*s]
      const shade=times(col,brightness*(moss?.92:.8))
      const m=b.point(point(q,-.52,.83),base)
      b.point(point(p,-.52,.83),base)
      b.point(point(p,.36,1),shade)
      b.point(point(q,.36,1),shade)
      b.face(m,m+1,m+2,m+3)
      const c=times(col,r(.91,1.19))
      const tip=point([0,0,0],1,0)
      const u=point(q,.36,1),v=point(p,.36,1),a=point(p,.86,.69),d=point(q,.86,.69)
      const ps=(p,color)=>b.point(p,color,p[0]*.72,p[2]*.72)
      const t=ps(u,shade)
      ps(v,shade)
      ps(a,c)
      ps(d,c)
      ps(tip,col)
      b.face(t,t+1,t+2,t+3)
      b.face(t+2,t+4,t+3)
    }
  }
  function archStone(map,x,y,z,w,h,d,tint,bevel=.034,taper=0,category='granite') {
    const [mx,,mz]=map(x,y,z)
    const b=batch(category,mx,mz)
    const U=r(0,1),V=r(0,1)
    const hw=w*.5,hh=h*.5,hd=d*.5
    const rad=min(bevel,hh*.45,hw*.34,hd*.67)
    const profile=(inset,dep)=>[
      map(x-hw+inset+taper,y-hh+inset,z+dep),
      map(x+hw-inset-taper,y-hh+inset,z+dep),
      map(x+hw-inset+taper,y+hh-inset,z+dep),
      map(x-hw+inset-taper,y+hh-inset,z+dep)
    ]
    const back=profile(0,-hd), mid=profile(0,hd-rad), front=profile(rad,hd)
    const top=times(tint,1.16)
    const low=times(tint,.78)
    b.quad(...front,low,top,U,U+w*.38,V,V+h*.38)
    for (let j=0;j<4;j++) {
      const k=(j+1)%4
      const flank=times(tint,[.35,.55,1.32,.94][j])
      const line=mix(tint,glint,[.01,.04,.35,.25][j])
      const T=(j%2?h:w)*.55
      b.quad(back[j],back[k],mid[k],mid[j],times(flank,.64),flank,0,T,0,d*.55)
      b.quad(mid[j],mid[k],front[k],front[j],flank,line,0,T,0,.025)
    }
  }
  function space(x,y,z,scale,angle=0) {
    const c=cos(angle)*scale,s=sin(angle)*scale
    return (u,v,w=0)=>[x+u*c-w*s,y+v*scale,z+u*s+w*c]
  }

  function sprig(id,x,y,z,w,h,color,tilt=0,yaw=0,bend=0) {
    const b=batch('herb',x,z)
    const u=(id%3)/3, v=1-(floor(id/3)+1)/3
    const turnOver=rand()<.5 && id!==2 && id!==6
    const W=cos(yaw)*w,D=sin(yaw)*w
    const col0=times(color,id===7?.86:id<=1?.7:id<=3?.61:.76)
    const col1=times(color,id===7?.72:1.12)
    const n=abs(bend)>.01?2:1
    for(let j=0;j<=n;j++) {
      const t=j/n
      const left=t*tilt
      const c=mix(col0,col1,t)
      for (let i=0;i<=n;i++) {
        const a=i/n,bx=a-.5
        const vert=[x+W*bx+left,y+h*t-tilt*bx*.28,z+D*bx+bend*(4*a*(1-a)+t*t*.48)]
        const p=b.point(vert,c,u+(.009+(turnOver?1-a:a)*.982)/3,v+(.009+t*.982)/3)
        if(i&&j) b.face(p-n-2,p-n-1,p,p-1)
      }
    }
  }
  function crown(x,y,z,w,h,tint,count=5) {
    for (let i=0;i<count;i++) {
      const a=turn*i/count
      const px=x+cos(a)*w*r(.22,.51)
      const py=y+sin(a)*h*r(.09,.43)
      const pz=z+r(-.25,.25)*w
      const col=times(tint,r(.84,1.08)+sin(a)*.21)
      sprig(rand()>.6?1:0,px,py-h*.44,pz,w*r(.73,1.08),h*r(.83,1.15),col,w*r(-.1,.1),r(-.72,.72),w*.13)
    }
  }
  function lichen(x,y,z,len,w,tint) {
    const dy=r(.78,1.15)
    sprig(7,x,y-len*dy,z,w,len*dy,tint,r(-.24,.24)*w,r(-.35,.35),w*.08)
  }
  function meadow(x,y,z,h,tint,dense=false) {
    for (let i=0;i<(dense?4:2);i++) {
      const id=i===0&&dense?8:3
      const size=r(.52,1.21)*h
      sprig(id,x+h*r(-.46,.46),y-.035,z+h*r(-.36,.36),r(.97,1.64)*size,size,times(tint,r(.7,1.19)),r(-.3,.3)*size,r(-.9,.9),i===0?.1*h:0)
    }
    if(dense) for (const sign of [-1,1]) {
      const s=sign*h*r(.8,1.34)
      sprig(6,x+s*.49,y,z+.08,s,h*r(.55,.97),times(tint,r(.7,1.16)),.09*s,r(-.32,.32),h*.11)
    }
  }

  function gemstone(x,y,z,h,dx=0,slender=1) {
    const b=batch('enamel',x,z)
    const w=h*.173*slender
    const n=6,phi=r(0,turn)
    const rim=[]
    const col=pick([0x00afa8,0x004cd4,0x0657ba])
    for(let j=0;j<n;j++){
      const a=turn*j/n+phi
      const t=r(.56,.76)
      rim.push([[x+w*.54*cos(a),y,z+w*.54*sin(a)],[x+w*cos(a)+dx*t,y+h*t,z+w*sin(a)]])
    }
    const tip=[x+dx,y+h,z+.025]
    for(let j=0;j<n;j++) {
      const p=rim[j],q=rim[(j+1)%n]
      const bright=j%2===0
      const mid=fromHex(bright?0x2deeed:0x029def)
      const side=fromHex(bright?0xdefff7:0x6cfcfe)
      const a=b.point(p[0],times(fromHex(col),bright?.84:.52))
      b.point(q[0],fromHex(0x106286))
      b.point(q[1],mid)
      b.point(p[1],times(mid,.91))
      b.face(a,a+1,a+2,a+3)
      const u=b.point(p[1],side)
      b.point(q[1],mix(side,mid,.5))
      b.point(tip,white)
      b.face(u,u+1,u+2)
      if(j%3===0) stroke(b,[p[0],p[1],tip],.011*slender,azure)
    }
    glowAt(x+dx*.6,y+h*.64,z+w,h*.64,h*.75,fromHex(0x22f9eb),.36)
  }
  function quartz(x,y,z,s) {
    for (let j=0;j<6;j++){
      const off=[-.43,-.21,.18,.36,.035,-.055][j]
      const h=(.66-abs(off)*.71+r(-.08,.18))*(j===4?1.49:1)
      gemstone(x+off*s,y,z+r(-.1,.1)*s,h*s,s*off*r(.36,.98))
    }
    glowAt(x,y+.24*s,z+.1,s*1.17,s*.72,fromHex(0x06dece),.39)
    for(let j=0;j<7;j++) roundstone(x+r(-.5,.5)*s,y,z+r(.12,.22)*s,r(.09,.21)*s,r(.05,.17)*s,.14*s,jade,j%2===0,5)
  }

  function medal(map,x,y,z,w,h,lit=true) {
    const [mx,my,mz]=map(x,y,z)
    const b=batch('enamel',mx,mz)
    const outline=(s,d)=>[[0,-h],[w,0],[0,h],[-w,0],[0,-h]].map(([u,v])=>map(x+u*s,y+v*s,z+d))
    const rim=outline(1,0),ring=outline(.83,.04),deep=outline(.62,.018),jewel=outline(.44,.053)
    const center=map(x,y,z+.105)
    for(let j=0;j<4;j++) {
      const g=j===2||j===3?glint:fromHex(0x8c7354)
      b.quad(rim[j],rim[j+1],ring[j+1],ring[j],g,gold)
      b.quad(ring[j],ring[j+1],deep[j+1],deep[j],times(gold,.62),dark)
      b.quad(deep[j],deep[j+1],jewel[j+1],jewel[j],dark)
      const u=b.point(center,lit?white:gold)
      b.point(jewel[j],lit?azure:g)
      b.point(jewel[j+1],lit?fromHex(0x00a5a5):times(gold,.67))
      b.face(u,u+1,u+2)
    }
    if(lit) glowAt(mx,my,mz+.15,w*2.2,h*1.42,fromHex(0x49fafa),.38)
  }
  function buttress(map,X,H,detail=true) {
    const color=fromHex(0x96a995)
    const c=fromHex(0x698688)
    const block=(y,z,w,h,d,col,bevel=.03,taper=0)=>archStone(map,X,y,z,w,h,d,col,bevel,taper)
    block(.14,0,1.42,.28,1.43,c,.045)
    block(.34,0,1.25,.15,1.3,color)
    block(.48,0,1.03,.14,1.07,c,.045,-.08)
    block(H-.105,0,1.25,.21,1.3,times(color,1.12),.042)
    block(H-.27,0,1.10,.14,1.1,c,.02,.067)
    const height=H-.88
    const y=.55+height*.5
    block(y,0,.87,height,.95,color,.08)
    if (detail&&height>.3) {
      archStone(map,X,y,.481,.41,height*.985,.035,fromHex(0x294e58),.012)
      archStone(map,X,y,.509,.285,height*.99,.05,fromHex(0x628587),.012)
      for (const sign of [-1,1]) {
        archStone(map,X+sign*.335,y,.473,.12,height,.15,fromHex(0xb4b59c),.038)
        archStone(map,X+sign*.20,y,.517,.027,height,.051,gold,.006)
      }
      medal(map,X,y,.55,.177,min(height*.49,.46))
      block(H-.235,0,1.15,.047,1.14,fromHex(0xd0ad67),.008)
      block(.375,0,1.28,.043,1.33,fromHex(0xc2a56a),.006)
    }
  }
  function gate(x,y,z,scale,angle,broken=0,detail=true) {
    const map=space(x,y,z,scale,angle)
    const b=batch('granite',x,z)
    const trim=batch('enamel',x,z)
    const R=3.04,H=1.72
    const count=detail?23:17
    const P=(a,t,d)=>map(cos(a)*(R+t),H+sin(a)*(R+t),d)
    const stone=fromHex(detail?0xabb7a6:0x739297)
    const inner=fromHex(0x34556a)
    const outer=fromHex(0xbac5af)
    for (const sign of [-1,1]) {
      if(broken===2&&sign===1 || broken===-2&&sign===-1) continue
      buttress(map,sign*(R+.45),H,detail)
      if (detail){
        for(let j=0;j<5;j++){
          const [u,v,w]=map(sign*(R+.45)+r(-.54,.54),H+.03,.62)
          lichen(u,v,w,r(.26,.90)*scale,r(.23,.53)*scale,fromHex(0x88bd78))
        }
        for(let j=0;j<8;j++){
          const [u,v,w]=map(sign*(R+.45)+r(-.74,.74),.17,r(.24,.83))
          roundstone(u,v,w,.45*scale,r(.07,.28)*scale,.28*scale,jade,true)
        }
      }
    }
    for(let i=0;i<count;i++) {
      const f=(i+.5)/count
      if (broken===1 && f>.19 && f<.68 || broken===-1 && f>.35 && f<.92 || broken===2 && f<.72 || broken===-2 && f>.28) continue
      const a=i*PI/count+.0028, d=(i+1)*PI/count-.0028
      const key=i===(count-1)*.5
      const iris=sin(a)
      const bevel=r(.018,.043)
      const width=key?1.04:r(.846,.895)
      const depth=key?.59:r(.433,.46)
      const light=min(1,.52+.38*iris-.18*cos(a))
      const tint=times(mix(inner,stone,light),r(.89,1.15))
      const panel=(from,to,z0,z1,c0,c1,store=b)=>{
        store.quad(P(a,from,z0),P(d,from,z0),P(d,to,z1),P(a,to,z1),c0,c1,r(0,.3),r(.32,.46),.14,.14+.55*(abs(to-from)+abs(z0-z1)))
      }
      panel(0,0,-.46,depth-bevel,times(inner,.51),times(inner,.95-.28*iris))
      panel(width,width,-.46,depth,times(tint,.85),times(outer,1.24))
      panel(0,.047,depth-bevel,depth,times(inner,.77),times(tint,.81))
      panel(.047,width-.038,depth,depth,times(tint,.82),times(tint,1.19))
      panel(width-.038,width,depth,depth-.032,times(outer,1.22),tint)
      for(const t of [a,d]) b.quad(P(t,0,-.45),P(t,width,-.45),P(t,width,depth),P(t,0,depth),times(inner,.32),times(tint,.68))
      if(detail) {
        for(const rad of [.112,width-.124]){
          panel(rad-.09,rad-.065,depth+.005,depth+.065,times(inner,.64),times(tint,1.25))
          panel(rad-.065,rad+.034,depth+.065,depth+.065,tint,times(tint,1.13))
          panel(rad+.034,rad+.067,depth+.065,depth+.015,outer,times(inner,.79))
          panel(rad+.012,rad+.024,depth+.068,depth+.07,times(gold,.77),gold,trim)
        }
        const relief=batch('relief',x,z)
        const face=(a0,w)=>P(a0,w,depth+.012)
        relief.quad(face(a,.157),face(d,.157),face(d,width-.157),face(a,width-.157),times(tint,.86),times(tint,1.06),i*.25,(i+1)*.25,.509,.985)
        if (i%3===0) {
          const q=a+.0014
          const [u,v,w]=P(q,width*.5,depth+.04)
          const p=space(u,v,w,scale,angle)
          medal(p,0,0,0,.077,.098,false)
        }
      }
      if(detail&&(rand()>.26||i<4)) {
        const length=r(.26,.95)
        const [px,py,pz]=P((a+d)*.5,width-.057,.39)
        crown(px,py,pz,r(.17,.41)*scale,r(.15,.42)*scale,fromHex(0xa7cb61),3)
        const p=P(a,width-.062,.59)
        lichen(...p,length*scale,r(.27,.53)*scale,fromHex(0xbbe26f))
        if(rand()>.49) lichen(...P(d,.04,.46),r(.29,.96)*scale,r(.23,.49)*scale,fromHex(0x7cb676))
      }
    }
    if (!broken&&detail) {
      const top=H+R
      archStone(map,0,top+.47,.635,.64,1.20,.23,fromHex(0xb5b69c),.063,.145)
      archStone(map,0,top+.97,.62,1.04,.19,.34,fromHex(0xc0c0a9),.044)
      medal(map,0,top+.338,.814,.36,.603)
      for(const sign of [-1,1]){
        for(let k=0;k<3;k++){
          const q=.095*k
          const points=[[.255,.29],[.53,.59],[.72,.61],[.98,.75]]
          const pp=points.map(([u,v])=>map(u*sign,top+v-q,.762))
          stroke(trim,pp,.045*scale,times(gold,1-.17*k),times(glint,.91))
        }
      }
    }
  }

  function sweep(knots,tint,sides=12,steps=3,moss=false,mask=.19) {
    const [x,,z]=knots[0]
    const bark=batch(moss?'velvet':'cedar',x,z)
    const phase=r(0,turn)
    const field=r(.81,1.1)
    const path=[]
    const last=knots.length-1
    for (let j=0;j<last;j++) {
      const a=knots[max(j-1,0)],b=knots[j],c=knots[j+1],d=knots[min(j+2,last)]
      for(let k=0;k<steps;k++) {
        const t=k/steps
        const p=b.map((v,h)=>v+.5*t*((c[h]-a[h])+t*((2*a[h]-5*v+4*c[h]-d[h])+t*(3*(v-c[h])+d[h]-a[h]))))
        path.push(p)
      }
    }
    path.push(knots[last])
    const ridges=Array.from({length:sides},()=>r(-.87,1))
    let frame=[0,0,1],length=r(0,4)
    for(let j=0;j<path.length;j++) {
      const p=path[j],t=j/(path.length-1)
      const u=path[max(0,j-1)],v=path[min(path.length-1,j+1)]
      const tangent=unit(sub(v,u))
      const normal=unit(cross(tangent,frame))
      frame=unit(cross(normal,tangent))
      length+=hypot(...sub(p,u))
      for(let k=0;k<=sides;k++){
        const a=turn*k/sides
        const twist=phase+.93*t+.18*sin(6*t)
        const n=add(times(normal,cos(a+twist)),times(frame,sin(a+twist)))
        const ridge=.34*sin(a*5+t*3)+.36*cos(a*8)+.45*ridges[k%sides]
        const radius=max(.004,p[3])*(1+mask*ridge)
        const pt=add(p,times(n,radius))
        const lambert=sat(.27-.84*n[0]+.78*n[1]+.21*n[2])
        const light=(.34+.63*lambert+ridge*.32)*field
        const rim=sat(-n[2]*2+.46)
        const bottom=sat((pt[1]+.36)*1.38)
        let col=times(mix(tint,fromHex(moss?0xb1c761:0xd5a86f),pow(lambert,2.5)*.35),(.66+.34*bottom)*light)
        col=add(col,times(moss?fromHex(0x378464):fromHex(0x144356),.48*(1-lambert)))
        col=mix(col,fromHex(moss?0x99d884:0x419999),rim*.24)
        const index=bark.point(pt,col,k*max(1,Math.round(knots[0][3]*3.15))/sides,length*.32)
        if(j&&k) bark.face(index-sides-2,index-sides-1,index,index-1)
      }
    }
  }

  function festoon(a,b,drop,scale,tint) {
    const branch=[]
    for(let i=0;i<=10;i++){
      const f=i/10
      const p=mix(a,b,f)
      p[1]-=drop*(1-(f*2-1)**2)
      branch.push([...p,.015*scale])
      if(i%3===0 || rand()<.41) {
        lichen(...p,r(.19,.54)*scale,r(.22,.37)*scale,tint)
      }
    }
    sweep(branch,fromHex(0x396450),4,1)
  }

  function tree(x,y,z,scale,side=1,detail=true) {
    const size=scale
    const tint=detail?fromHex(0x886455):fromHex(0x465a63)
    const verdant=detail?fromHex(0x76ad4c):fromHex(0x68ad7f)
    const crownTint=detail?fromHex(0xc5dc70):fromHex(0x7abc84)
    const point=([u,v,w])=>[x+side*u*size,y+v*size,z+w*size]
    const limb=(chain,rad=1,sides=12,steps=3,color=tint,moss=false)=>{
      const nodes=chain.map(p=>[...point(p),p[3]*size*rad])
      sweep(nodes,color,sides,steps,moss)
    }
    const trunk=[
      [0,-1.4,0,1.16],[-.14,-.09,-.07,1.42],[.07,.78,0,1.07],[-.23,2.11,.1,.834],
      [.07,3.5,0,.82],[.49,4.36,-.08,.72],[.35,5.51,-.29,.56],[-.52,7.05,-.8,.29],[-.26,9,-.89,.07]
    ]
    limb(trunk,1,detail?28:13,detail?4:2)
    limb([[-.16,2.15,.04,.72],[-1.03,3.35,-.04,.57],[-1.27,4.72,.18,.35],[-2.4,6,.09,.26],[-4.01,6.27,.23,.12],[-4.62,7,.32,.03]],1,detail?17:8,3)
    limb([[.34,3.48,0,.53],[1.1,4.01,.24,.43],[2.4,4.23,.33,.34],[3.47,4.91,.46,.25],[4.83,5.04,.22,.11],[5.95,5.73,.33,.02]],1,detail?16:8)
    limb([[2.35,4.17,.32,.29],[2.91,4.56,-.25,.19],[3.19,5.66,-1.15,.11],[3.82,6.08,-1.33,.016]],1,detail?11:6)
    limb([[.49,4.16,-.19,.46],[1.06,5.58,-.56,.32],[1.05,6.39,-.42,.25],[1.99,6.93,-.21,.14],[2.6,8.8,.38,.04]],1,detail?14:7)
    limb([[1.08,4.1,.17,.21],[1.68,3.81,.68,.13],[2.61,3.95,.96,.085],[3.18,3.87,1.08,.055],[3.82,4.34,.93,.008]],1,detail?10:6)
    if(detail) {
      const low=[[-.19,1.59,.42,.41],[.07,2.43,.53,.33],[.58,2.96,.33,.29],[.99,3.82,.09,.21],[1.39,4.16,.18,.18],[2.68,4.24,.44,.08],[3.41,4.88,.43,.015]]
      limb(low,1,13,4,fromHex(0x9a7758))
      limb([[-.32,3.14,.55,.17],[.21,3.75,.76,.14],[.88,4.14,.61,.12],[1.65,4.49,.35,.082],[2.57,4.57,.27,.054],[3.08,4.92,.24,.01]],1,10,3,fromHex(0x6d9147),true)
      for(let i=0;i<10;i++) {
        const angle=i*turn/10
        const radius=r(.11,.285)
        const tips=trunk.slice(1,7).map(([u,v,w,r0],j)=>{
          const ang=angle+.84*sin(j*.76+angle)
          return [u+cos(ang)*r0*.81,v,w+sin(ang)*r0*.9,radius*(1-j/5.08)]
        })
        limb(tips,1.37,8,3,times(tint,r(.87,1.36)))
      }
      const a=point([.58,3.83,.34]), b=point([3.18,3.92,1.06])
      festoon(a,b,.72*size,size,verdant)
      festoon(point([1.66,3.86,.71]),point([3.9,4.93,.28]),.58*size,size,crownTint)
      for(let j=0;j<6;j++){
        const p=point([r(1.94,3.3),r(3.88,4.03),r(.74,.96)])
        lichen(...p,size*r(.41,1.24),size*r(.26,.54),times(crownTint,r(.49,.99)))
      }
    }
    for(let j=0;j<(detail?13:6);j++) {
      const dir=turn*j/(detail?13:6)+r(-.22,.22)
      const span=r(2.14,3.78)
      const sway=r(-.9,.9)
      const radius=r(.33,.62)
      const depth=(a,k)=>min(a*k,(abs(z)-1.97)/size)
      const root=[[0,1.96,r(.02,.18),.04],[.49,1.36,.04,radius*.62],[1.02,.68,-.06,radius*.87],[1.76,.25,.03,radius*.58],[2.2,.088,.08,radius*.29],[span,-.11,0,.034]].map(([u,v,w,R],i)=>{
        const angle=dir+sway*i*.24
        return [u*cos(angle),v+r(-.092,.092),depth(u,sin(angle))+w,R]
      })
      limb(root,1,detail?11:7,detail?3:2,times(tint,r(.88,1.16)))
      if(detail&&j%3!==1) {
        const moss=root.map(([u,v,w,R])=>[u,v+R*.74,w,R*.39])
        limb(moss,1,7,3,verdant,true)
        const [px,py,pz]=point(moss[2])
        sprig(8,px,py,pz,size*.52,size*.4,verdant,size*.13)
        if(j%2) lichen(px,py,pz+.08,size*.72,size*.42,verdant)
      }
    }
    for(const [i,j,k,w,h,col] of [[-2.46,5.28,0,4.21,1.97,.81],[.2,5.49,-.05,3.23,2.58,.86],[1.84,5.14,-.3,2.61,1.87,1.03],[3.65,5.78,-.38,3.37,1.65,1],[4.83,4.92,.3,2.69,1.05,1.1],[2.03,4.16,.91,2.28,.86,.87],[3.68,4.16,.68,1.18,.91,1.14],[.74,3.55,.86,1.01,.59,.53]]) {
      crown(...point([i,j,k]),size*w,size*h,times(crownTint,col),detail?7:4)
    }
    if(detail) {
      for(let j=0;j<22;j++){
        const dx=r(.5,3.91)
        sprig(2,...point([dx,4.02+r(-.23,.31),1.13]),size*r(.28,.63)*flip(),size*r(-.61,.47),times(crownTint,r(.58,1.18)),r(-.03,.16),r(-1,1),r(.02,.1))
      }
    }
  }

  function paving(x,z,w,d,tint,front) {
    const b=batch('pavers',x,z)
    const w2=w*.5,d2=d*.5
    const cuts=Array.from({length:8},()=>r(.016,.14)*min(1,d*1.21))
    const ring=[
      [-w2+cuts[0],-d2],[w2-cuts[1],-d2],[w2,-d2+cuts[2]],[w2,d2-cuts[3]],
      [w2-cuts[4],d2],[-w2+cuts[5],d2],[-w2,d2-cuts[6]],[-w2,-d2+cuts[7]]
    ]
    const U=r(.5,4),V=r(.5,4)
    const h=r(-.012,-.002)
    const thick=front?.32:.12
    const floorCol=fromHex(0x27424e)
    const bevel=r(.017,.032)
    const corners=ring.map(([u,v])=>[x+u,h,z+v])
    const inner=ring.map(([u,v])=>[x+u*(1-bevel/w2),h,z+v*(1-bevel/d2)])
    const top=(pos,color)=>b.point(pos,color,pos[0]*.68+U,pos[2]*.68+V)
    const C=top([x,h,z],times(tint,1.05))
    const shade=z<-1?.91:1
    const ct=inner.map(p=>top(p,times(tint,r(.89,1.05)*shade)))
    for(let j=0;j<8;j++){
      const k=(j+1)%8
      b.face(C,ct[k],ct[j])
      const light=times(tint,j>4?1.25:j===4?.91:.76)
      const sub=times(tint,j<4?.56:.71)
      const u=corners[j],v=corners[k]
      const u0=add(u,[0,-bevel,0]),v0=add(v,[0,-bevel,0])
      const m=top(inner[j],light)
      top(inner[k],light)
      top(v0,sub)
      top(u0,sub)
      b.face(m,m+1,m+2,m+3)
      if(front||j!==0) b.quad(add(v,[0,-thick,0]),add(u,[0,-thick,0]),u0,v0,floorCol,sub,U,U+hypot(u[0]-v[0],u[2]-v[2])*.66,V,V+thick*.6)
    }
    if(front && w>.64) {
      const frontMap=space(x,h,z+d2,1)
      const line=fromHex(0x435e65)
      archStone(frontMap,0,-.139,.008,w-.26,.134,.012,line,.005)
      archStone(frontMap,0,-.093,.022,w-.29,.014,.034,fromHex(0xc1af7e),.004)
      const strip=batch('relief',x,z)
      const width=w*.5-.145
      strip.quad(frontMap(-width,-.21,.025),frontMap(width,-.21,.025),frontMap(width,-.094,.025),frontMap(-width,-.094,.025),fromHex(0x3c5355),fromHex(0xb2a980),0,width*4,0,.5)
      if (w>.91) medal(frontMap,0,-.13,.016,.095,.107,false)
    }
  }

  function inlay(x,z,radius,y) {
    const b=batch('pavers',x,z)
    const pos=(a,r,h)=>[x+r*sin(a),h,z+r*cos(a)]
    const band=(a,d,r,t,col,elev=y)=>{
      b.quad(pos(a,r,elev),pos(d,r,elev),pos(d,t,elev),pos(a,t,elev),col,col,0,.14,0,.021)
    }
    const indigo=fromHex(0x456573)
    const brass=fromHex(0xc7ae74)
    for(let i=0;i<64;i++){
      const a=turn*i/64,d=turn*(i+1)/64
      band(a,d,radius*.88,radius,indigo)
      band(a,d,radius*.89,radius*.92,brass,y+.001)
      band(a,d,radius*.97,radius*.99,brass,y+.001)
      if(i%2===0) band(a,d-.012,radius*.91,radius*.982,brass,y+.0016)
    }
    for(let i=0;i<8;i++){
      const a=turn*i/8
      const R=i%2?.53:.83
      const pts=[pos(a,.05,y),pos(a-.43,.25*radius,y),pos(a,radius*R,y),pos(a+.43,.25*radius,y)]
      b.quad(...pts,indigo)
      b.quad(...pts.map((p,j)=>mix(add(p,[0,.0016,0]),pos(a,radius*.29,y+.0016),.17)),brass)
    }
  }

  function footpath() {
    const b=batch('enamel')
    b.quad([-25,-.054,-1.63],[25,-.054,-1.63],[25,-.054,1.49],[-25,-.054,1.49],fromHex(0x425858),fromHex(0x273d49))
    b.quad([-25,-.71,1.22],[25,-.71,1.22],[25,-.055,1.22],[-25,-.055,1.22],fromHex(0x15263d),fromHex(0x394c50))
    const rows=[[-1.62,-.97],[-.97,-.21],[-.21,.64],[.64,1.345]]
    rows.forEach(([a,d],j)=>{
      let x=-22.6+r(0,.97)
      while(x<22){
        const len=r(.83,1.59)
        const tint=times(mix(fromHex(0x848e99),fromHex(0xd9c69c),r(.31,.81)),[.89,1.01,1,.87][j])
        const front=j===3
        const zf=d+(front?r(-.035,.14):0)
        paving(x+len*.5,(a+zf)*.5,len-r(.011,.023),zf-a-.018,tint,front)
        x+=len
      }
    })
    for(let i=-2;i<=2;i++) inlay(i*8.98,0,1.125,.0008)
    const edge=batch('pavers')
    for (const z of [-1.13,1.08]) {
      const stripe=(start,end,color,h)=>{
        edge.quad([-24,h,z+start],[24,h,z+start],[24,h,z+end],[-24,h,z+end],color,color,0,11,.06,.08)
      }
      stripe(-.07,.07,fromHex(0x425963),.0003)
      stripe(-.051,.048,fromHex(0xbea978),.0013)
      stripe(-.023,.02,fromHex(0x536570),.0018)
    }
    for(let j=0;j<630;j++) {
      const x=r(-21,21),z=flip()*pow(rand(),.44)*1.28
      const angle=r(0,turn)
      const w=r(.012,.048)
      const col=pick([0xb99449,0xe6bc53,0xdcc687,0x7c9851,0x738e55,0x627940,0xa1b444])
      const color=fromHex(col)
      const H=(u,v,h)=>[x+u*w*cos(angle)+v*w*sin(angle),h,z+u*w*sin(angle)-v*w*cos(angle)]
      const b=batch('enamel',x,z)
      b.quad(H(-1,0,.001),H(.06,-.46,.003),H(1,0,.006),H(.13,.43,.007),times(color,.81),times(color,1.12))
      b.quad(H(-.81,.04,.003),H(.01,-.36,.004),H(.94,0,.009),H(0,.04,.009),times(color,.67))
    }
    const bed=batch('velvet')
    const soil=fromHex(0x386448)
    for (const [base,near,far] of [[-.33,1.3,4.2],[-.18,-1.32,-4.05]]){
      bed.quad([-23,base,near],[23,base,near],[23,base,far],[-23,base,far],soil,fromHex(0x1b4c50),0,27,0,2)
    }
    bed.quad([-23,-.33,4.2],[23,-.33,4.2],[23,-.33,14],[-23,-.33,14],fromHex(0x1b4c50),fromHex(0x06172c),0,27,2,8.76)
    for(let i=-21;i<21;i+=.26) {
      const x=i+r(-.073,.07)
      const h=.3+.12*sin(x*2.3)+.1*cos(x*1.52)
      const z=-1.82+r(-.34,.21)
      const base=r(-.13,-.04)
      const color=times(mix(fromHex(0x81c35f),fromHex(0xd2d461),sat(sin(x*.91)*.49+.5)),r(.67,1))
      roundstone(x,base-.037,z,.38,.21,.42,fromHex(0x699946),true,6)
      meadow(x,base+.051,z,h+r(.06,.26),color,i%1>.24)
      meadow(x,base+.036,-1.43,r(.11,.24),times(color,1.38))
      if(rand()>.49) {
        const white=sin(x*1.7)>.01
        const s=r(.16,.32)
        sprig(white?4:5,x+r(-.14,.15),.016,z+.16,s*.87,s,times([255,237,216],r(.83,1.22)),s*r(-.31,.31),r(-.48,.48),.042)
      }
    }
    for (let i=-21;i<21;i+=.19) {
      const x=i+r(-.09,.09)
      const z=r(1.52,1.98)
      const intensity=sat(.41-.46*cos(x*1.41)-.18*cos(x*3.72))
      const color=mix(fromHex(0x21554b),fromHex(0x539a55),r(.08,1))
      roundstone(x,-.35,z,.43,r(.13,.24),.52,color,true,7)
      if(rand()<.88){
        const h=r(.13,.31)+.19*intensity
        const c=mix(fromHex(0x238468),fromHex(0xc5c554),.66*intensity)
        meadow(x,-.211,z,h,c,intensity>.55)
        if(rand()<.27&&intensity>.41) {
          sprig(x%3>.0?4:5,x,-.161,z+.12,h*.54,h*.81,times(white,r(.51,.91)),h*r(-.18,.18),r(-.45,.45),.04)
        }
      }
      if (rand()<.66) {
        const h=r(.089,.186)
        meadow(x,-.025,r(1.23,1.36),h,fromHex(0xb5c769))
      }
    }
    for (let i=-20;i<21;i+=.28) {
      const x=i+r(-.21,.21)
      const z=r(2.11,2.91)
      const s=sat(.4-.52*cos(x*1.11)+.28*cos(x*3.76))
      const h=r(.19,.33)+s*.22
      const tint=mix(fromHex(0x0b2e46),fromHex(0x1b6759),rand())
      meadow(x,-.34,z,h,tint,true)
      if(s>.42) {
        sprig(8,x,-.36,z+.36,h*1.63,h*1.05,times(tint,1.05),r(-.22,.18),r(-.6,.6),.085)
        if(rand()<.39) sprig(rand()>.52?4:5,x,-.36,z+.19,.29,h*1.34,fromHex(0x76a6bb),r(-.12,.13),r(-.4,.4),.06)
      }
    }
    for(const z of [3.7,5.1,6.7]) {
      for(let x=-18;x<18;x+=r(.34,.58)) {
        const tint=mix(fromHex(0x08314b),fromHex(0x197663),r(.1,.8))
        meadow(x,-.35,z+r(-.44,.44),r(.24,.57),tint,true)
      }
    }
  }

  function crag(x,y,z,w,h,d,col,steps=9) {
    const b=batch('cliff',x,z)
    const roots=[]
    const colors=[.55,.75,1,1.32]
    for(let i=0;i<steps;i++){
      const a=i*turn/steps+r(-.12,.12)
      const rx=cos(a)*r(.83,1.19)*w, rz=sin(a)*r(.78,1.17)*d
      const l=r(-.16,.16)
      roots.push([
        [x+rx*1.39,y-h,z+rz*1.2],
        [x+rx*1.27-l*w,y-h*(.42+r(-.08,.09)),z+rz*1.17],
        [x+rx,y-h*(.14+r(-.05,.05)),z+rz],
        [x+rx*.76+l*w,y+h*(l*.36),z+rz*.76],
      ])
    }
    for(let j=0;j<steps;j++){
      const p=roots[j],q=roots[(j+1)%steps]
      const light=.9-.27*cos(turn*(j+.5)/steps)+r(-.12,.12)
      const tint=times(col,light)
      const u=(j+tint[0]*.022)*.12
      const v=[-1.12,-.13,.47,.94]
      for(let k=0;k<3;k++) {
        b.quad(q[k],p[k],p[k+1],q[k+1],mix(fromHex(0x70b5bf),times(tint,colors[k]),.67),times(tint,colors[k+1]),u+.195,u,v[k],v[k+1])
      }
      const a=b.point(p[3],times(col,1.27))
      b.point([x,y+h*.03,z],times(col,1.45))
      b.point(q[3],times(col,1.18))
      b.face(a,a+1,a+2)
    }
  }

  function horizon() {
    const b=batch('heavens')
    const bands=[[-.96,0xf4fff0],[-.01,0xd8ffff],[.045,0x87e5ff],[.137,0x32bdf6],[.24,0x1783e7],[1,0x246bbe]]
    for(let i=0;i<44;i++){
      const x=(i-22)*.06
      const point=(a,h)=>[104*sin(a),104*h,-104*cos(a)]
      for(let j=0;j<bands.length-1;j++) {
        const [h,c]=bands[j],[k,d]=bands[j+1]
        b.quad(point(x,h),point(x+.06,h),point(x+.06,k),point(x,k),fromHex(c),fromHex(d))
      }
    }
    for(let i=-49;i<49;i+=r(1.77,4.47)){
      const h=6.9+sin(i*.22)*3.9+r(-2.34,3.89)
      const z=r(-49,-37)
      crag(i,h*max(.24,sat(abs(i-.93)*.09)),z,r(2,5),h+8,r(2,6),pick([fromHex(0x307ab0),fromHex(0x5387b6),fromHex(0x587ebe)]))
    }
    for(let i=-46;i<46;i+=r(3.6,8.1)) {
      const h=(7.45+2.8*cos(i*.33)+r(-1.87,1.4))*max(.23,sat(abs(i-.6)*.094))
      const z=r(-37,-31)
      crag(i,h,z,r(.71,2.27),h+9,r(1,2.5),fromHex(0x336992))
      if(rand()>.27) crown(i,h,z,3.57,1.22,fromHex(0x519d80),5)
    }
    for (let i=-24;i<25;i+=7.75) {
      if (abs(i)<5) continue
      gate(i,-1.82,-27.1,1.12,r(-.08,.08),i>9?1:0,false)
    }
  }

  function waterfall(x,top,z,w,h) {
    const air=fromHex(0xa9fffa)
    const whitewater=fromHex(0xddffff)
    const bright=batch('enamel',x,z)
    const stream=batch('foam',x,z)
    const foot=top-h
    const point=(u,v,f)=>[x+w*(u-.5)*(1+v*v*.31)+.058*sin(v*3.78),top-h*v,z+.43*Math.sqrt(v)+v*.12+.056*sin(u*turn*2)+f]
    const band=(a,b,offset,layer,color)=>{
      for (let i=0;i<8;i++){
        const j=i/8,k=(i+1)/8
        const c=t=>mix(color,whitewater,sat(.74-3*t)+pow(t,3)*.69)
        layer.quad(point(a,k,offset),point(b,k,offset),point(b,j,offset),point(a,j,offset),c(k),c(j),a,b,1-k*1.47,1-j*1.47)
      }
    }
    const H=fromHex(0x19aadc)
    for(let i=0;i<18;i++){
      const color=mix(H,whitewater,r(.08,.61))
      band(i/18,(i+1)/18,0,stream,color)
    }
    for(let j=0;j<19;j++) {
      const a=r(-.07,1.06)
      band(a,a+r(.003,.016),r(.013,.12),stream,mix(air,whitewater,rand()))
    }
    for(let i=0;i<11;i++) {
      const a=r(-.085,1.08)
      const y=r(.01,.6)
      const w=r(.003,.018)
      bright.quad(point(a,y+.24,.091),point(a+w*.33,y+.21,.091),point(a+w,y,.091),point(a,y-.01,.091),H,whitewater)
    }
    for (let i=0;i<12;i++){
      const u=r(-.73,.73)*w
      const s=r(.32,.87)*w
      glowAt(x+u,foot+.03,z+1,s,s*r(.52,1.1),whitewater,r(.34,.64),'air')
    }
    glowAt(x,top-.01,z+.07,w*.90,w*.19,whitewater,.56)
    glowAt(x,foot+.56,z+1.16,w*1.75,w*.65,air,.26)
  }

  function river() {
    const b=batch('enamel')
    b.quad([-39,-.55,-32],[39,-.55,-32],[39,-.55,-2.8],[-39,-.55,-2.8],fromHex(0x8fffe9),fromHex(0x078b99))
    for(let i=0;i<1340;i++){
      const x=r(-26,26),z=r(-24,-2.75),w=r(.057,.76)
      const c=mix(fromHex(0x268d9a),fromHex(0x90ffea),rand())
      const h=-.53+r(0,.025)
      b.quad([x-w,h,z],[x-h*.25,h,z-.057],[x+w,h,z],[x-.07,h,z+r(.029,.092)],c)
    }
    for(let i=-32;i<34;i+=r(2.3,4.27)){
      if (abs(i-.11)<6.45) continue
      const z=r(-23.76,-18.95)
      const height=3.71+1.56*sin(.43*i)+r(-1.19,1.82)
      const w=r(2.44,4.18)
      crag(i,height,z,w,height+4.6,2.45,fromHex(0x225375))
      for(let j=0;j<4;j++){
        const px=i+r(-1.9,1.91)
        const h=r(.44,1.58)
        const p=[px,height,z+r(.02,1.77)]
        crown(...p,r(1.8,3.46),h,fromHex(0x87c961),5)
        lichen(...p,r(.89,2.72),r(.69,1.73),fromHex(0x69ac61))
      }
      if(rand()>.5) waterfall(i+.45,height-.14,z+2.83,r(.68,1.98),height+.49)
    }
    crag(-3.73,3.72,-20.18,3.15,6.43,2.18,fromHex(0x24547e))
    crag(-5.82,3.14,-18.28,1.34,4.72,1.51,fromHex(0x31677d))
    crag(-.79,1.67,-18.54,1.19,3.76,1.31,fromHex(0x316e7b))
    crag(4.65,1.53,-21.74,3.31,3.65,2.39,fromHex(0x26667f))
    crag(6.62,3.56,-23.41,2.81,5.74,2.07,fromHex(0x1d5173))
    for(const [x,y,z,t] of [[-5.3,3.59,-18.36,2.71],[-3.04,3.71,-18.02,2.04],[-1.29,3.51,-18.41,1.59],[-1.03,1.63,-17.49,.87],[2.51,1.57,-20.18,1.63],[4.29,1.61,-19.64,2.22],[5.41,3.52,-22.1,3.57]]){
      crown(x,y,z,t,t*.38,fromHex(0xc2d96d))
      for(let i=0;i<5;i++) lichen(x+r(-.51,.51)*t,y+.07,z+.18,r(.34,1.86),r(.22,.55)*t,fromHex(0x88c86a))
    }
    waterfall(-3.27,3.68,-16.53,1.79,4.21)
    waterfall(-2.08,3.61,-16.63,.21,4.15)
    waterfall(-1.17,1.58,-16.21,.71,2.12)
    waterfall(3.51,1.51,-18.72,1.19,2.02)
    waterfall(5.46,3.43,-20.38,.78,3.96)
    for (let i=-27;i<28;i+=r(1.27,3.9)) {
      if (abs(i)<5.67) continue
      const z=r(-16.43,-11.15),h=r(.32,1.74)
      const x=i+r(-.31,.49)
      crag(x,h,z,2.54,h+1.94,1.57,fromHex(0x2f646d))
      crown(x,h,z+.72,r(1.82,3.63),r(.84,1.84),fromHex(0x91c965))
      if(rand()>.49) {
        const map=space(x,h,z,.72,r(-.45,.45))
        buttress(map,0,r(1.61,4.11),false)
      }
    }
    for (let i=-31;i<32;i+=r(2.9,4.95)) {
      if(abs(i-.25)<6.3) continue
      const z=r(-19.73,-15.17)
      const s=r(.82,1.92)
      const k=r(-1.55,1.21)
      const tint=pick([fromHex(0x21435b),fromHex(0x29435e),fromHex(0x366574)])
      sweep([[i,-.71,z,s*.94],[i+k*.54,2.31,z,s*.73],[i+k,4.88,z+.63,s*.56],[i+.13,8.26,z+.63,s*.43],[i-k*.51,12.82,z,s*.17]],tint,9,2)
      sweep([[i+k*.61,3.77,z,s*.46],[i+2.13,6.02,z+.29,s*.31],[i+4.1,6.66,z+.21,s*.15],[i+6.19,8.62,z+.65,s*.03]],tint,7,2)
      crown(i,7.85,z,s*3.51,s*2.89,fromHex(0x71af72))
      crown(i+3.11,6.47,z+.33,s*2.56,s*1.55,fromHex(0x8cc465))
    }
    for(const i of [-25,-16.51,-9.84,10.37,17.06,26.13]){
      tree(i,-.53,r(-13.24,-10.9),r(1.06,1.6),i<0?1:-1,false)
    }
  }

  function glade() {
    seed=-1785948152
    gate(.21,-.69,-5.86,1.002,-.115)
    gate(-9.3,-.39,-6.54,1.22,.18,1)
    gate(10.08,-.73,-6.97,1.21,.12,-1)
    gate(-17.92,-.54,-5.1,.92,.13,-1)
    gate(18.72,-.43,-5.72,.96,-.18,1)
    seed=-1439273623
    tree(-5.18,-.2,-3.05,1.065,1)
    tree(5.86,-.21,-3.68,1.23,-1)
    tree(-12.51,-.21,-3.82,1.19,-1)
    tree(13.13,-.14,-3.57,.985,1)
    tree(-19.62,-.24,-3.17,.98,1)
    tree(20.11,-.19,-3.26,1.21,-1)
    for (const x of [-17.54,-14.69,-9.14,-7.68,-4.04,3.74,6.58,9.36,12.14,15.7,19.38]){
      const z=r(-3.07,-2.36)
      const h=r(.37,1.13)
      roundstone(x,-.14,z,r(.92,1.44),h,.72,fromHex(0x466472))
      roundstone(x,h*.78-.15,z,.77,h*.19,.64,fromHex(0x6d9747),true)
      crown(x,.54*h,z+.38,1.47,.83,fromHex(0x66a25b),5)
    }
    for(let x=-21;x<21;x+=r(.27,.83)){
      const z=r(-4.73,-3.18)
      const h=r(.08,.57)
      const tint=pick([0x388369,0x63a55a,0x97ae49,0x3b7372])
      if (abs(x)<1.67 && rand()<.78) continue
      crown(x,h*.74-.12,z,r(.49,1.15),h+.28,fromHex(tint),4)
      meadow(x,-.14,z,h+.15,fromHex(0x96b369),true)
    }
    for(const [x,z,s] of [[-18.28,-2.3,1.23],[-15.55,-2.53,.83],[-9.16,-2.44,1.09],[-6.61,-1.91,.74],[-4.04,-1.83,1.13],[4.12,-1.91,.96],[8.61,-2.15,.99],[11.82,-2.13,.92],[15.34,-2.41,.74],[18.93,-1.81,1.42]]){
      quartz(x,.063,z*.35-.649,s*.9)
    }
    for (let j=0;j<31;j++){
      const x=r(-22,22),z=r(-6.85,-4.72)
      const tint=pick([0x435962,0x56776d,0x37646b])
      if(abs(x)<2.24) continue
      roundstone(x,-.41,z,r(.42,.98),r(.23,.52),r(.51,.89),fromHex(tint),false)
    }
    seed=-387644161
    footpath()
  }

  function scatter() {
    seed=-1812542659
    for(const z of [-22,-13,-8,-4.47]){
      for(let x=-27;x<31;x+=r(5.31,8.91)) {
        const c=z<-8?fromHex(0xc7fff1):fromHex(0x9afbe0)
        const w=r(5.7,10.26)
        glowAt(x,r(-.44,.71),z,w,r(1.42,3.82),c,z<-8?.53:.39,'air')
        if(z<-5) glowAt(x,r(3.7,6.9),z,w,4.82,fromHex(0xe8ffda),.19,'air')
      }
    }
    const rays=batch('rays')
    function beam(x,z,top,bottom,w,alpha,tint,slope) {
      const nx=9,ny=6
      for(let i=0;i<=ny;i++){
        const t=i/ny,y=top+(bottom-top)*t
        for(let j=0;j<=nx;j++){
          const u=j/nx
          const p=[x+slope*(top-y)+w*(u-.5)*(1+t*.61),y,z-t*.78]
          const side=pow(sin(PI*u),.84)
          const fade=i===ny||j===nx?0:side*(1-t*t)*alpha
          const ix=rays.point(p,tint,u,t,fade)
          if(i&&j) rays.face(ix-nx-2,ix-nx-1,ix,ix-1)
        }
      }
    }
    for(const center of [-20,-14.11,-8.32,-3.61,2.62,8.36,13.46,18.4]) {
      const z=r(-5,-2.14)
      const color=fromHex(0xfff6b2)
      beam(center,z,5.74,-.57,2.17,.135,color,.625)
      for(let j=0;j<6;j++) {
        beam(center+r(-.79,.86),z+r(-.43,.26),5.75,r(-1.47,1.17),r(.067,.59),r(.059,.158),color,r(.585,.69))
      }
      glowAt(center+.64,4.69,z,2.72,3.15,color,.31)
      glowAt(center+.38,4.83,z,.79,1.33,glint,.34)
    }
    for (const i of [-22,-12.4,-4.8,4.97,12.68,20.73]){
      beam(i,-11,9.5,-1.9,4.9,.36,fromHex(0xfff9be),.67)
      glowAt(i,5.84,-12.01,4.1,4.96,fromHex(0xffefae),.43)
    }
    for (const i of [-19.4,-13.2,-8.85,-4.62,3.28,9.62,14.78,19.13]){
      const amber=fromHex(0xffe1a1)
      const z=-1.05
      beam(i,z,4.81,-.64,1.58,.146,amber,.572)
      beam(i-.29,z,4.78,.08,.18,.119,glint,.569)
      beam(i+.16,z,4.78,-.77,.46,.179,amber,.592)
      beam(i+.48,z,4.78,.37,.11,.166,glint,.572)
      glowAt(i+.36,4.15,z,1.54,1.66,amber,.29)
      glowAt(i+.63,3.96,z,.64,.82,glint,.28)
    }
  }

  if(!route){
    horizon()
    river()
    glade()
    scatter()
  }
  const original=Array.from(batches.values(),b=>b.finish())
  batches.clear()

  const dust=new Batch('dust','fireflies')
  const leaves=new Batch('enamel','drift')
  const sprites=[]
  const leafSpecs=[]
  const effect=(buffer,points,col)=>{
    const a=buffer.point(points[0],col,0,0)
    buffer.point(points[1],col,1,0)
    buffer.point(points[2],col,1,1)
    buffer.point(points[3],col,0,1)
    buffer.face(a,a+1,a+2,a+3)
  }
  for(let i=0;i<330;i++){
    const x=r(-11,11),y=r(.12,6.41),z=r(-10.32,.86),s=r(.024,.079)
    const c=pick([0xffda59,0xfdf578,0xc3fffa,0xdcff74,0xffedb3])
    sprites.push([x,y,z,s,r(0,turn),r(.63,1.33)])
    const points=[[x-s,y-s,z],[x+s,y-s,z],[x+s,y+s,z],[x-s,y+s,z]]
    effect(dust,points,fromHex(c))
    effect(dust,points,fromHex(c))
  }
  for(let i=0;i<(route?76:29);i++){
    const x=r(-14.7,14.7),y=r(.2,6.91),z=r(-7.42,1.19),s=r(.022,.083)
    leafSpecs.push([x,y,z,s,r(0,turn),r(.4,1.18)])
    effect(leaves,[[x-s,y,z],[x,y+s,z],[x+s,y,z],[x,y-s,z]],fromHex(pick([0xa6c740,0xe2d369,0xffc754,0x678d34,0x95cc55])))
  }
  const dustMesh=dust.finish(true)
  const leafMesh=leaves.finish(true)
  const dustP=new Float32Array(dust.p)
  const dustC=new Float32Array(dust.c)
  const leafP=new Float32Array(leaves.p)
  const leafC=new Float32Array(leaves.c)
  const gateClear=scene.clearColor,gateFog=scene.fogColor
  const scenery=[]
  const motions=[]
  function kinetic(type,label,animate){
    const part=new Batch(type,label)
    motions.push({part,animate})
    return part
  }
  let full=ultra
  const quality=value=>{
    full=value
    leafMesh.setEnabled(value && (zone==='gate'||!!chapters[zone].petals))
    for(const name of ['granite','cedar','pavers','herb','velvet']) materials[name].diffuseTexture.anisotropicFilteringLevel=value?4:2
  }
  const setZone=id=>{
    const next=Object.hasOwn(chapters,id)?id:'gate'
    if(next===zone) return
    for(const mesh of scenery) mesh.dispose()
    scenery.length=0
    motions.length=0
    zone=next
    const gate=zone==='gate'
    for(const mesh of original) mesh.setEnabled(gate)
    sky.setEnabled(gate)
    sun.setEnabled(gate)
    const theme=chapters[zone]
    scene.clearColor=gate?gateClear:new B.Color4(...times(fromHex(theme.sky),1/255),1)
    scene.fogColor=gate?gateFog:c3(theme.fog)
    scene.fogDensity=gate?.022:theme.density
    if(!gate) {
      if(!materials.clouds){
        paint('clouds',tex(route?'fajar.webp':'skies.webp'))
        materials.clouds.fogEnabled=false
        if(route)for(const mat of [materials.clouds,materials.dusk]){
          mat.diffuseTexture.wrapU=B.Texture.MIRROR_ADDRESSMODE
          mat.diffuseTexture.wrapV=B.Texture.CLAMP_ADDRESSMODE
        }
        paint('marble',materials.granite.diffuseTexture,false,'solid',1.31)
        paint('metalwork',materials.relief.diffuseTexture,false,'solid',1.5)
      }
      seed=theme.seed
      buildChapter(zone,{
        batch,kinetic,stroke,glowAt,archStone,space,roundstone,sprig,meadow,crown,lichen,sweep,
        r,pick,flip,mix,times,sat,fromHex,route,materials
      })
      for(const b of batches.values()) if(b.p.length)scenery.push(b.finish())
      batches.clear()
      for(const motion of motions) {
        const mesh=motion.part.finish()
        mesh.unfreezeWorldMatrix()
        motion.mesh=mesh
        motion.part=null
        scenery.push(mesh)
      }
    }
    function tint(buffer,source,palette,stride) {
      buffer.set(source)
      if(!palette) return
      for(let i=0;i<buffer.length;i+=stride){
        const color=fromHex(palette[i/stride%palette.length])
        for(let j=i;j<i+stride;j+=4) {
          for(let k=0;k<3;k++) buffer[j+k]=color[k]/255
        }
      }
    }
    tint(dustC,dust.c,theme?.motes,32)
    tint(leafC,leaves.c,theme?.petals,16)
    leafMesh.updateVerticesData(B.VertexBuffer.ColorKind,leafC)
    quality(full)
  }
  if(route)setZone('garden')
  quality(ultra)
  const surfaces=Object.values(materials)
  const update=(dt,time,focusX=0,dusk=sat((focusX-20)/11),veil=0)=>{
    flow.vOffset=(time*.61)%1
    if(route){
      materials.dusk.diffuseTexture.uOffset=materials.clouds.diffuseTexture.uOffset=sin(time*.038)*.018-.17
      materials.dusk.alpha=.001+.998*dusk
      scene.fogColor.set((.61+.33*dusk)*(1-veil),(.83-.16*dusk)*(1-veil),(.98-.28*dusk)*(1-veil*.59))
      for(const mat of surfaces) {
        mat.emissiveColor.set((.94+.06*dusk)*(1-veil*.96),(.96-.132*dusk)*(1-veil*.89),(1-.109*dusk)*(1-veil*.57))
      }
      materials.glow.alpha=(.56+.14*dusk)*(1-veil)
      materials.canopy.alpha=.87
      materials.rays.alpha=.78*(1-veil)
      daylight.uOffset=Math.sin(time*.55)*.006
    }
    for(const {mesh,animate} of motions) animate(mesh,time,focusX)
    dustMesh.position.x=focusX
    leafMesh.position.x=focusX
    for(let i=0;i<sprites.length;i++){
      const [u,v,z,s,a,speed]=sprites[i]
      const t=time*speed
      const x=((u+11+t*.083-focusX*.74+44)%22)-11+.23*cos(t+a)
      const y=(v+(zone==='hollow'?.72:.14)*t)%6.54+.16*sin(a+t*.86)
      const f=sat(.36+.67*sin(a+t*1.39))*sat(y-.07)
      const p=s*(.7+.33*f)
      for(let j=0;j<8;j++) {
        const h=j<4?p*1.79:p*.48
        const q=8*i+j
        dustP[q*3]=x+(j%4===1||j%4===2?h:-h)
        dustP[q*3+1]=y+(j%4<2?-h:h)
        dustC[q*4+3]=f*(j<4?.22:1.24)
      }
    }
    dustMesh.updateVerticesData(B.VertexBuffer.PositionKind,dustP)
    dustMesh.updateVerticesData(B.VertexBuffer.ColorKind,dustC)
    if(!full||!leafMesh.isEnabled()) return
    for(let i=0;i<leafSpecs.length;i++){
      const [u,v,z,s,a,v0]=leafSpecs[i]
      const t=time*v0
      const phase=a+t
      const x=((u+14.7+t*.37-focusX*.68+58.8)%29.4)-14.7+.42*cos(phase*1.75)
      const y=6.91-(v+t*.44)%6.91+.14*sin(phase)
      const w=s*cos(phase*2.78),h=s*sin(phase*2.77),p=sat(y*2)
      const k=i*12
      leafP[k]=x-w*p; leafP[k+1]=y+h*p
      leafP[k+3]=x+h*.34*p; leafP[k+4]=y+w*.36*p
      leafP[k+6]=x+w*p; leafP[k+7]=y-h*p
      leafP[k+9]=x-h*.46*p; leafP[k+10]=y-w*.36*p
    }
    leafMesh.updateVerticesData(B.VertexBuffer.PositionKind,leafP)
  }
  update(0,0,0)
  return {update,quality,setZone}
}
