import {workshop} from './workshop.js'

const {sin,cos,PI,abs,max,min}=Math
const tau=PI*2

function sky(w){
  const {batch,white,glowAt,ivory,C,pick,r,kinetic,triangle,materials}=w
  const strip=(b,h0,h1,v0,v1,a=white,d=a)=>b.quad(
    [-141,h0,-76],[163,h0,-76],[163,h1,-76],[-141,h1,-76],a,d,-.29,1.31,v0,v1)
  strip(batch('clouds'),-20,25,.751,.999)
  strip(batch('clouds'),25,83,.999,.92,white,C(0x5183dc))
  strip(batch('clouds'),-79,-20,.885,.751)
  const sunset=batch('dusk')
  const band=(y1,y2,v1,v2)=>sunset.quad([-140,y1,-75],[162,y1,-75],[162,y2,-75],[-140,y2,-75],
    white,white,-.33,1.34,v1,v2)
  band(-79,-20,.17,.002)
  band(-20,25,.002,.249)
  band(25,83,.249,.154)
  materials.dusk.disableDepthWrite=true
  const haze=batch('heavens')
  for(let i=0;i<3;i++){
    const z=-61+i*6
    for(let x=-85;x<113;x+=r(7,11)){
      const k=r(4,13)
      const h=r(-7,4.5)-i*2.2
      const blue=C(pick([0x5589bd,0x7c9ad3,0x5789ae]))
      const color=w.mix(blue,C(0xccf7fb),.56-i*.13)
      const slant=r(-.6,.6)
      const top=[x+k*slant,h,z]
      const pts=[[x-k,-22,z],[x-k*.57,h-k*.50,z],top,[x+k*.4,h-k*.4,z],[x+k,-19,z]]
      for(let j=0;j<4;j++){
        const a=pts[j],b=pts[j+1]
        haze.quad([a[0],-45,z],[b[0],-45,z],b,a,C(0xd0f6ff),color)
      }
      triangle(haze,top,[x+k*.4,h-k*.4,z+.12],[x+k*slant-1,-12,z+.25],color,color,C(0xacdcec))
      glowAt(x,-9,z+1,k*1.7,6,C(0xc6edff),.53,'air')
    }
  }
  for(let i=0;i<4;i++){
    const flock=kinetic('enamel','Kawanan angsa '+i,(mesh,t)=>{
      mesh.position.x=6+i*13-((t*.82+6*i)%58)+17
      mesh.position.y=4+i%3+sin(t*.6+i)*.25
      mesh.position.z=-23-i*2
      mesh.rotation.z=.055*sin(t*1.4)
    })
    for(let j=0;j<7;j++){
      const x=1.27*j,y=r(.13,.79)+sin(j*.9)*.5,s=r(.19,.36)
      const k=C(0x345582)
      for(const d of [-1,1]){
        triangle(flock,[x,y,0],[x+d*s*.52,y+s*.55,0],[x+d*s,y+s*.28,.13],k,k,ivory)
        triangle(flock,[x,y,0],[x+d*s*.52,y+s*.55,0],[x+d*s*.5,y+s*.31,.01],k)
      }
    }
  }
}

function islet(w,x,y,z,rx,ry,rz){
  const {batch,face,triangle,r,C,times,crown,pick}=w
  const cliff=batch('cliff'),n=18
  const points=[]
  for(let i=0;i<n;i++){
    const a=i*tau/n,dx=cos(a)*rx*r(.87,1.07),dz=sin(a)*rz*r(.87,1.1)
    const depth=r(.62,1.06)
    points.push([
      [x+dx*.18+rx*.065,y-ry*depth,z+dz*.24],
      [x+dx*.64,y-ry*r(.48,.65),z+dz*.69],
      [x+dx,y-ry*r(.14,.26),z+dz],
      [x+dx*.99,y-.25,z+dz],
      [x+dx*.89,y+r(-.09,.18),z+dz*.96]
    ])
  }
  for(let i=0;i<n;i++){
    const a=points[i],b=points[(i+1)%n],f=r(.86,1.07)-cos((i+.5)*tau/n)*.22
    const colors=[0x293357,0x4c5474,0x9490a2,0xc6b6ad,0xa1c466].map(k=>times(C(k),f))
    for(let j=0;j<4;j++){
      const u=i*.19
      cliff.quad(a[j],b[j],b[j+1],a[j+1],colors[j],colors[j+1],u,u+.19,j*.36,j*.36+.36)
    }
    triangle(face,a[4],b[4],[x,y+.13,z],C(0x92b851),C(0x78ba65),C(0xbdd573))
    if(i<n/2){
      const [u,v,d]=a[4],s=r(.33,.94)*min(2,rx*.27)
      crown(u,v-.013,d,s*1.43,s,C(pick([0x6aa947,0x8ac863,0x53ab77])),3)
    }
  }
}

function falls(w,x,y,z,width,height){
  const {batch,C,glowAt,r,white}=w
  const b=batch('foam')
  for(let i=0;i<10;i++){
    const dx=(i/10-.5)*width,d=sin(i*.82)*.048
    const flow=(f,j)=>[x+dx+width*j*.102+f*f*dx*.25,y-height*f,z+d-f*.37]
    const color=C(i%3?0x7fe9ff:0x48d8eb)
    const v=r(0,1),u=i*.087
    b.quad(flow(.97,0),flow(.97,1),flow(.05,1),flow(.05,0),C(0xbdefff),color,u,u+.09,v,v+height*.32)
    b.quad(flow(.05,0),flow(.05,1),flow(0,1),flow(0,0),color,white,u,u+.09,v,v+.22)
  }
  glowAt(x,y,z+.16,width*1.5,.57,white,.55)
  glowAt(x,y-height*.57,z+.21,width*2.5,height*.61,C(0xb6fbff),.32)
  glowAt(x,y-height*.81,z+.85,4,3,C(0xd8ffff),.62,'air')
}

function spire(w,x,y,z,size,high,azure){
  const {C,ivory,ink,gold,white,face,triangle,times,shaft}=w
  const stone=C(0xfff1d7),roof=C(azure?0x18379b:0x36579b)
  const band=(v,lo,hi,h,c,f=c)=>shaft(x,y+v*size,z,size*lo,size*hi,h*size,c,f,10)
  band(0,.87,.69,high,times(stone,.52),stone)
  band(high*.43,.88,.85,.16,C(0x796579),gold)
  band(high-.78,.7,.89,.63,stone,white)
  band(high-.15,.9,1.13,.15,ink,gold)
  band(high,1.18,.72,.65,roof,times(roof,1.13))
  band(high+.65,.72,.43,1.09,roof,C(0x69dbea))
  band(high+1.74,.43,.06,1.5,roof,C(0x3e8bc9))
  band(high+.64,.774,.738,.079,gold,ivory)
  band(high+1.7,.502,.445,.069,gold,ivory)
  band(high+2.94,.18,.14,.12,gold,ivory)
  band(high+3.18,.12,.02,.84,gold,ivory)
  for(let j=1;j<6;j++){
    const a=j*PI/6
    const p=(dx,v,rad=.742)=>[x+size*(rad*cos(a)+dx*sin(a)),y+v*size,z+size*(rad*sin(a)-dx*cos(a))]
    face.quad(p(-.108,high-1.96),p(.108,high-1.96),p(.108,high-.97),p(-.108,high-.97),ink,azure?C(0x6cb9ec):gold)
    triangle(face,p(-.108,high-.97),p(0,high-.79),p(.108,high-.97),ink)
    w.line([p(.125,high-1.99),p(.125,high-.91),p(0,high-.73)],.036*size,stone,white)
    w.line([p(0,high+.14,1.14),p(0,high+.64,.75),p(0,high+1.69,.466),p(0,high+3.12,.11)],.04*size,roof,gold)
    if(high>4)face.quad(p(-.085,high-3.23),p(.085,high-3.23),p(.085,high-2.56),p(-.085,high-2.56),ink,gold)
  }
  if(azure){
    const p=y+(high+3.92)*size
    triangle(face,[x,p,z],[x+size*1.26,p+.12*size,z],[x,p-.48*size,z],C(0xbe345a),C(0xff9471),C(0x902f62))
  }
}

function citadel(w,x,y,z,s){
  const {C,block,arch,pillar,r,white,face,ivory,gold}=w
  islet(w,x,y,z,7.8*s,10*s,4*s)
  for(const d of [-1,1]){
    block(x+2.59*s*d,y+1.6*s,z,4.7*s,3.3*s,2.2*s,C(0xf4ceae))
    block(x+2.59*s*d,y+3.23*s,z,4.72*s,.23*s,2.28*s,gold)
    const point=(u,v,t)=>[x+u*d*s,y+v*s,z+t*s]
    face.quad(point(.42,3.35,1.18),point(4.82,3.35,1.18),point(4.21,4.39,0),point(1,4.39,0),C(0x193979),C(0x58afdc))
    for(let i=0;i<4;i++){
      const a=1.92+i*.55
      face.quad(point(a,1.34,1.12),point(a+.32,1.34,1.12),point(a+.32,2.77,1.12),point(a,2.77,1.12),C(0x4999cd),C(0x102f6a))
      arch(...point(a+.16,2.77,1.14),.16*s,.24*s,.084*s,.11*s,ivory,.14*s,6,false)
    }
    spire(w,x+d*4.61*s,y,z+.9*s,s*.82,5,true)
    spire(w,x+d*1.57*s,y,z+1.4*s,s*.76,5.9,true)
    spire(w,x+d*2.76*s,y,z-1.85*s,s*1.05,5.5,false)
    falls(w,x+d*3.5*s,y-.04*s,z+4.1*s,s*(d===1?1.54:.68),15*s)
  }
  spire(w,x,y,z,s*1.24,6.41,true)
  arch(x,y+1.5*s,z+2.4*s,.87*s,1.15*s,.27*s,.25*s,white,.55*s,16,false)
  for(let i=-4;i<=4;i++){
    const u=x+i*1.21*s
    pillar(u,y-.5*s,z+2.51*s,1.83*s,.28*s)
    if(i<4)arch(u+.61*s,y+1.27*s,z+2.54*s,.50*s,.49*s,.18*s,.23*s,C(0xfceac4),s*.16,9,false)
    if(i%2)blossoms(w,u,y+s*.34,z+2.87*s,r(.86,1.68)*s,0)
  }
}

function viaduct(w,x,y,z,n,s){
  const {C,arch,block,shaft,r,lichen,ink,gold}=w
  const color=C(0xf5d8b7)
  for(let i=0;i<=n;i++){
    const u=x+i*5.2*s
    shaft(u,y-10.8*s,z,.67*s,.38*s,10.8*s,C(0x6d6984),color,8)
    shaft(u,y,z,.58*s,.54*s,.24*s,ink,gold,8)
    shaft(u,y+.24*s,z,.41*s,.32*s,3.5*s,C(0x9486a3),color,8)
    if(i===n)break
    arch(u+2.6*s,y,z+.33*s,2.28*s,2.73*s,.52*s,s,color,0,18,false)
    block(u+2.6*s,y+3.35*s,z,5.21*s,.42*s,s,color,.021)
    block(u+2.6*s,y+3.61*s,z,5.21*s,.13*s,s*1.1,C(0x90b658),.013)
    for(let j=0;j<6;j++)lichen(u+r(-1.31,1.31)*s,y+3.52*s,z+.65*s,r(.7,2.6)*s,r(.42,1.07)*s,C(0x7ba943))
  }
}

function blossoms(w,x,y,z,s,id){
  const {batch,r,white,times}=w
  const b=batch('bloom',x,z)
  for(let j=0;j<5;j++){
    const a=j*tau/5,dx=s*.68*cos(a),dy=s*.32*sin(a),dz=s*r(-.2,.2)
    const px=x+dx,py=y+dy,pz=z+dz
    const width=s*r(.68,1.12),height=s*r(.53,.88)
    const uv=j===4&&id===0?2:id
    const u=(uv%2)*.5,v=uv>=2?0:.5
    const tint=times(white,r(.84,1.04)+sin(a)*.085)
    const slant=r(-.42,.42)*height
    const point=(f,t)=>[px+width*f,py+height*t+slant*f*.39,pz+.038*width*(1-abs(f))]
    for(let k=-1;k<1;k++)b.quad(point(k,-1),point(k+1,-1),point(k+1,1),point(k,1),
      times(tint,.83),times(tint,1.09),u+.25*(k+1),u+.25*(k+2),v,v+.5)
  }
}

function cherry(w,x,y,z,s,side,id,near=true){
  const {sweep,r,C,lichen,lantern,glowAt}=w
  const at=(u,v,t)=>[x+side*s*u,y+s*v,z+s*t]
  const limb=pts=>sweep(pts.map(([u,v,t,k])=>[...at(u,v,t),s*k]),C(0x653846),near?10:6,near?3:2)
  limb([[0,-.85,0,.78],[.24,.6,.13,.48],[.13,1.74,-.1,.34],[-.25,2.61,0,.31],
    [-.12,3.45,0,.18],[.6,4.87,-.44,.076],[.75,5.35,-.46,.026]])
  for(const d of [-1,1]){
    limb([[.2,.9,.1,.38],[.35*d,.04,.47,.22],[1.22*d,-.21,.8,.13],[1.9*d,-.33,.86,.034]])
    limb([[-.12,2.18,0,.28],[.76*d,2.76,.18,.218],[1.54*d,2.95,.12,.146],
      [2.18*d,3.56,.36,.101],[3.26*d,3.86,.08,.05],[3.72*d,4.32,.21,.012]])
    limb([[.84*d,2.67,.26,.121],[1.64*d,3.67,.21,.102],[1.56*d,4.46,.06,.05],[1.88*d,4.87,.1,.009]])
    limb([[1.67*d,3.04,.22,.085],[2.25*d,3.05,.16,.058],[2.87*d,3.28,.34,.008]])
    for(const [u,v,t,k] of [[3.67,4.24,.1,.69],[2.57,4.37,.43,1.11],[1.46,5,.36,1.26],[1.74,3.6,.77,.64],[.62,4.14,.45,1.06]]){
      blossoms(w,...at(u*d,v,t),s*k*r(.92,1.14),id)
    }
    if(near){
      for(let j=0;j<9;j++)lichen(...at(d*r(.5,2.89),3.58,.51),s*r(.48,1.26),s*r(.14,.53),C(0x73935e))
      for(const [u,v,h] of [[1.29,2.85,.6],[2.75,3.27,1.05]]){
        const top=at(d*u,v,.29),low=at(d*u,v-h,.29)
        w.line([top,low],.014*s,C(0x642834),w.gold)
        lantern(...low,.57*s,C(0xff954b))
      }
    }
  }
  blossoms(w,...at(.1,5.31,.25),s*1.44,id)
  glowAt(...at(1.6,4.42,.92),s*2.04,s*1.19,C(0xffb69d),.24)
}

function pathTile(w,x1,x2,z1,z2,y,color,edge){
  const {batch,route,face,times,mix,ivory,r}=w
  const map=(x,z,h)=>[x,h+y,route.lane(x)+z]
  const b=batch('pavers',x1,0)
  const u=r(0,1),v=r(0,1)
  const rim=.021
  const p=[map(x1,z1,-.035),map(x1,z2,-.035),map(x2,z2,-.035),map(x2,z1,-.035)]
  const q=[map(x1+rim,z1+rim,0),map(x1+rim,z2-rim,0),map(x2-rim,z2-rim,0),map(x2-rim,z1+rim,0)]
  b.quad(q[1],q[2],q[3],q[0],color,times(color,1.08),u,u+.51,v,v+.44)
  for(let j=0;j<4;j++){
    const k=(j+1)%4
    face.quad(p[j],p[k],q[k],q[j],times(color,.45),mix(color,ivory,j===3||j===0?.83:.17))
  }
  if(edge){
    const c=times(color,.85)
    const d=batch('metalwork',x1,0)
    d.quad(map(x1,z2,-.33),map(x2,z2,-.33),p[2],p[1],times(c,.64),c,0,.64,.52,.98)
  }
}

function seal(w,x,y,z,radius){
  const {face,ink,gold,ivory,gem}=w
  const pt=(a,k,h=.01)=>[x+radius*k*cos(a),y+h,z+radius*k*sin(a)]
  for(const [size,width,c,h] of [[1,.084,ink,.005],[.982,.021,gold,.007],[.922,.013,ivory,.008],[.74,.02,gold,.005],[.29,.07,ink,.006]]){
    for(let i=0;i<72;i++){
      const a=i*tau/72,b=(i+1)*tau/72
      face.quad(pt(a,size,h),pt(b,size,h),pt(b,size-width,h),pt(a,size-width,h),c,c)
    }
  }
  for(let i=0;i<8;i++){
    const a=i*PI/4,k=i%2?.57:.906
    for(const d of [-1,1]){
      face.quad(pt(a,k),pt(a+d*.39,.28),pt(a,.08),pt(a,.49),ink,ink)
      face.quad(pt(a,k-.07,.012),pt(a+d*.2,.28,.012),pt(a,.15,.012),pt(a,.4,.012),gold,i%2?ivory:gem)
    }
  }
}

function walk(w,platform,index){
  const {left,right,top:y}=platform
  const {batch,face,archStone,r,times,C,route,ink,gold,white,pick,meadow,sprig,lichen}=w
  const main=index===0||index===4,boss=index===4
  const map=(x,h,z)=>[x,h+y,z+route.lane(x)]
  const count=Math.ceil((right-left)/1.48)
  const width=(right-left)/count
  const depth=main?1.85:1.46
  const color=C(boss?0xffd6a4:0xffecc7)
  for(let i=0;i<count;i++){
    const x0=left+i*width,x=x0+width/2,x1=x0+width
    const offset=i%2?.089:-.055
    for(let j=0;j<4;j++){
      const lo=-depth+j*.5*depth+(j===0?0:offset)
      const hi=-depth+(j+1)*.5*depth+(j===3?0:offset)
      pathTile(w,x0,x1,lo,hi,y,times(color,r(.86,1.02)),j===3)
    }
    archStone(map,x,-.51,0,width,.94,depth*1.94,C(0x696077),.02,0,'marble')
    archStone(map,x,-.39,depth-.09,width,.11,.29,C(0xcfa55b),.031,0,'marble')
    archStone(map,x,-.627,depth-.12,width,.36,.29,C(boss?0x982c4c:0x215271),.03,0,'marble')
    archStone(map,x,-.826,depth-.12,width,.061,.26,C(0xd6a269),.014,0,'marble')
    for(const d of [-1,1]){
      const z=d*(depth-.26)
      for(const [k,h,c] of [[.079,.004,ink],[.047,.006,gold],[.022,.008,ink]]){
        face.quad(map(x0,h,z-k),map(x1,h,z-k),map(x1,h,z+k),map(x0,h,z+k),c)
      }
      face.quad(map(x-.22,.011,z),map(x,.011,z-.131),map(x+.22,.011,z),map(x,.011,z+.131),gold)
      face.quad(map(x-.14,.014,z),map(x,.014,z-.071),map(x+.14,.014,z),map(x,.014,z+.071),ink)
    }
    if(i%2===0){
      w.crest(...map(x,-.66,depth+.107),.136,.171)
      archStone(map,x,-1.86,depth-.44,.59,2.3,1.03,C(0x514861),.054,-.161,'marble')
    }
    const hanging=main?.98:.52
    for(let j=0;j<3;j++){
      const u=x+r(-.71,.71)
      lichen(...map(u,-r(.25,.76),depth+.131),r(.41,1.49)*hanging,r(.31,.82),C(pick([0x39a778,0x53993c,0x96bb41])))
    }
    if(main){
      archStone(map,x,-2.12,.17,width,2.7,3.03,C(0x3a3954),.042,0,'marble')
      const z=route.lane(x)-depth
      w.crown(x,y+.1,z-.54,1.18,r(.44,.88),C(pick([0x6db348,0x609454,0x3ca677])),4)
      for(let j=0;j<4;j++){
        const u=x0+r(.02,width),h=r(.23,.53)
        meadow(u,y,z,h,C(0x90d643))
        sprig(pick([4,5,3]),u,y-.06,z+.14,h*1.41,h*1.22,white)
      }
    }
    if(i%3===0||!main){
      const z=depth+.08
      for(let j=0;j<5;j++){
        const u=x+r(-.43,.43),k=r(.16,.37)
        meadow(...map(u,-.073,z),k,C(0xb6ce4b))
        sprig(pick([4,5,3]),...map(u,-.08,z+.11),k*1.4,k*1.33,white)
      }
    }
    for(let j=0;j<12;j++){
      const u=x0+r(.04,width-.04),z=r(-depth,depth),k=r(.013,.043)
      const tint=C(pick([0xf8929f,0xffc3ac,0xff7495,0xffebda]))
      face.quad(map(u-k,.018,z),map(u,.018,z-k),map(u+k*1.65,.018,z+k*.4),map(u,.018,z+k),tint,white)
    }
    if(i%2===0){
      const z=route.lane(x)
      const spread=r(1.6,2.78),c=C(0x35265d)
      batch('canopy',x,0).quad([x-spread,y+.019,z+depth],[x+spread,y+.019,z+depth],
        [x+spread,y+.019,z-depth],[x-spread,y+.019,z-depth],c,c,0,1,0,1,.37,.26)
    }
  }
  if(main){
    for(const u of boss?[32,38,44]:[-4,2.4,8.8])seal(w,u,y,0,boss?1.52:1.34)
  }else{
    const x=(left+right)*.5,z=route.lane(x)
    islet(w,x,y-1,z,1.82,2.8,1.3)
    seal(w,x,y,z,.96)
    w.crystal(x,y-.91,z+.96,.31,-1.42,.07,w.gem)
    w.glowAt(x,y-1.5,z+1.24,2.27,1.24,w.gem,.38)
  }
}

function balustrade(w,lo,hi,z){
  const {C,shaft,block,ink,gold,crest,lantern,sprig,white}=w
  const stone=C(0xd9bfa8)
  for(let x=lo;x<hi;x+=3.6){
    for(let j=0;j<6;j++){
      const u=x+j*.6
      shaft(u,-.06,z,.13,.062,.41,ink,stone,6)
      shaft(u,.35,z,.058,.122,.22,stone,white,6)
      shaft(u,.55,z,.13,.078,.12,gold,stone,6)
    }
    block(x+1.8,.7,z,3.6,.14,.33,stone,.032)
    block(x,.36,z,.47,1.03,.45,stone)
    block(x,.916,z,.61,.15,.57,C(0xffd8a0))
    crest(x,.61,z+.25,.063,.113)
    if(abs(x-2.4)>2.99)lantern(x,1.22,z,.68,C(0xffb43d))
    sprig(7,x,.08,z+.23,.64,.76,C(0x92bc47))
  }
}

function orrery(w,x,y,z,radius){
  const {gold,ivory,ink,C,ring,diamond,disc,kinetic,glowAt}=w
  const sun=C(0xff824a)
  disc(x,y,z-.33,radius*.28,radius*.28,ivory,sun)
  glowAt(x,y,z+.09,radius*1.34,radius*1.34,C(0xffad4d),.79)
  for(let j=0;j<3;j++){
    const rad=radius*(1-.26*j),n=[24,12,8][j]
    const b=kinetic('enamel','Roda matahari '+j,(mesh,t)=>{
      mesh.position.set(x,y,z+j*.12)
      mesh.rotation.z=(j===1?-1:1)*(t*(.046+j*.072)+.13)
    })
    ring(0,0,0,rad,rad,rad*.066,ink,ink,b,0,tau,96)
    ring(0,0,.035,rad*.983,rad*.983,rad*.038,gold,ivory,b,0,tau,96)
    ring(0,0,0,rad*.862,rad*.862,.031,ivory,gold,b,0,tau,96)
    for(let i=0;i<n;i++){
      const a=i*tau/n
      const pt=(k,off)=>[cos(a+off)*k*rad,sin(a+off)*k*rad,.06]
      b.quad(pt(i%3===0?1.36:1.13,0),pt(.971,-.048),pt(.827,0),pt(.971,.048),gold,ivory)
      b.quad(pt(1.087,0),pt(.972,-.029),pt(.899,0),pt(.972,.029),ink,sun)
      diamond(...pt(.767,0),.061,.103,gold,ivory,b)
    }
  }
}

function shrine(w,x){
  const {C,ivory,pillar,pennant,arch,cluster,beam,glowAt,lantern,cable}=w
  orrery(w,x,3.32,-12.42,3.44)
  arch(x,1.64,-10.66,5.77,5.48,.83,1.3,C(0xf7c996),1.72,36)
  for(const d of [-1,1]){
    const u=x+d*5.47
    pillar(u,-2.1,-10.59,4,1.63)
    pillar(x+6.81*d,-1.69,-7.39,8.61,1.64)
    pillar(x+4.77*d,-.68,-4.1,6.58,.93)
    pennant(x+4.77*d,5.27,-3.52,1.49,3.38,C(0xb62243),-.31*d)
    pennant(x+6.81*d,6.48,-6.46,2.27,4.6,C(0x45285f),.43*d)
    cluster(x+d*4.75,-.12,-2.92,1.37,C(0xff8748))
    const cord=cable([x+4.79*d,4.3,-4],[x+2.8*d,6.4,-10],1.6,.042,w.gold,true)
    for(const t of [.29,.56,.8])lantern(...cord(t),.87)
    beam(u,7.12,-4.59,x+1.33*d,-.88,2.1,.27,ivory)
    glowAt(u,4.12,-4.34,2.75,3.11,C(0xff854d),.31)
  }
  glowAt(x,1,-8.72,8.48,2.7,C(0xff945d),.37,'air')
}

function passage(w,x,z,d){
  const {C,arch,pillar,pennant,cable,lantern,lichen,beam,ivory,r}=w
  pillar(x,-.96,z,6.89,1.01)
  arch(x+d*3.39,5.56,z+.18,3.04,2.65,.79,.89,C(0xffe3bb),.69)
  pennant(x,5.31,z+.69,1.12,2.42,C(d===1?0x1c658e:0x245988),.16*d)
  for(let j=0;j<7;j++)lichen(x+r(-.66,.77),5.83,z+.64,r(.7,1.73),r(.13,.5),C(0x739945))
  const rope=cable([x,4.82,z+.37],[x-d*3.42,6.28,z-1],1.58,.023,C(0x673e47))
  for(let i=1;i<5;i++)lantern(...rope(i*.19),.6)
  beam(x,7.15,z+.98,x+4.33,-.46,1.73,.18,ivory)
}

export function buildGarden(tools,palette){
  const region=x=>workshop('garden',palette,{...tools,batch:(type,u=x,z=-2)=>tools.batch(type,u,z)})
  const w=region(0),{C,r,pick,glowAt,ivory}=w
  sky(w)
  for(const [x,y,z,s] of [[-25,1.03,-40,.72],[2.45,-1.33,-36,.84],[41,-3.4,-46,1.3],[67,2,-37,.75]]){
    citadel(region(x),x,y,z,s)
  }
  for(let i=0;i<12;i++){
    const x=-41+i*9.5+r(-3,3),y=r(-6.3,6),z=r(-57,-39)
    const u=r(1.41,4.81)
    islet(w,x,y,z,u,r(3,12),u*.72)
    if(i%2)spire(w,x,y,z,.57,r(3.5,6),true)
  }
  viaduct(region(-6),-21,-3.94,-17.58,5,1.16)
  viaduct(region(22),9.16,-3.67,-17.58,4,1.08)
  viaduct(region(44),31.62,-4.51,-19,5,1.22)
  for(const [x,y,z,s] of [[-8.6,2.64,-13.7,1.4],[10.86,1.61,-14.7,1.15],[26,.32,-13,1.1],[47,.52,-14,1.5]]){
    const v=region(x)
    islet(v,x,y,z,4.35*s,9.5,3.16)
    falls(v,x-s*1.38,y-.1,z+3.24,s*.79,11.33)
    cherry(v,x,y,z+.41,s*.76,-1,x>20?1:0,false)
    spire(v,x+1.7*s,y,z-.69,s*.54,5.86,true)
  }
  for(const [x,z,wid,top] of [[-5.63,-10.63,2.1,.6],[7.07,-11.72,1.23,.52],[14.84,-9.67,1.68,1.46],[26.33,-9.63,.87,1.5]]){
    falls(region(x),x,top,z,wid,10)
    islet(region(x),x+1.9,top+.06,z-2.57,4.04,8.66,2.54)
  }
  for(let x=-18;x<65;x+=6.68){
    glowAt(x,r(-2.1,.37),-8.53,6.75,3.14,C(0xbefafa),.31,'air')
    glowAt(x,-4.36,-5.91,6.24,2.84,C(0xe9ffff),.71,'air')
  }
  for(const [x,z,s,d,id] of [[-4.21,-3.31,1.19,1,0],[9.15,-4.87,1.18,-1,0],[15.32,-8.25,1,1,3],
    [29.71,-4.58,1.19,1,1],[43.74,-3.82,1.34,-1,0]]){
    cherry(region(x),x,-.11,z,s,d,id)
  }
  passage(region(-2.76),-2.76,-5.76,-1)
  passage(region(8.72),8.72,-4.14,1)
  passage(region(22.2),22.2,-8.76,-1)
  shrine(region(36),36.68)
  for(const [i,p] of tools.route.islands.entries()){
    walk(region((p.left+p.right)/2),p,i)
    if(i===0||i===4)balustrade(region(p.left+10),p.left,p.right-.6,-2.38)
  }
  for(const x of [-4.42,-2.32,6.86,11.65,28.98,34.18,39.95,44.64]){
    const v=region(x)
    v.roundstone(x,-.04,-2.39,.84,.61,.63,C(0x475273))
    v.cluster(x,0,-2.14,r(.58,1.03),C(x>27?0xffad4e:0x4affeb))
    v.crown(x-.29,.18,-1.99,.65,.48,C(0x97b751))
  }
  for(let x=-10;x<=49;x+=r(4.8,7.52)){
    const v=region(x)
    v.beam(x-1,7.1,-2.78,x+2.8,-.23,2.01,.092,ivory)
    for(let j=0;j<4;j++){
      const k=r(-1.1,.73)
      v.beam(x-1+k,7.12,-2.69,x+2.8+k,-.41,r(.06,.41),.097,ivory)
    }
    glowAt(x,4.18,-1.56,1.81,2.04,ivory,.14)
  }
  for(const [start,end] of [[-10,12.72],[28.2,50]]){
    for(let x=start;x<end;x+=r(.34,.91)){
      const v=region(x),y=-.86-.33*cos(x*1.6)
      const k=r(.51,1.08)
      v.crown(x,y-.21,3.06,k*1.47,k*.97,C(pick([0x236069,0x237363,0x345478])),3)
      v.sprig(pick([2,6,8]),x,y-.47,3.25,k*1.3,k,C(0x339472),r(-.44,.27),.13,.24)
      if(abs(sin(x*.87))>.71)v.sprig(5,x,y-.52,3.32,k,k*.88,C(0xffc29d))
    }
  }
}
