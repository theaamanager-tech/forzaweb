const {PI,sin,cos,abs,min,max,hypot}=Math
const turn=2*PI

export function workshop(id,palette,tools){
  const {batch,stroke,glowAt,archStone,space,fromHex:C,mix,times,r,pick,sat}=tools
  const face=batch('enamel')
  const night=id==='spire'||id==='hollow'
  const gold=C(palette.gold),gem=C(palette.gem),ink=C(palette.ink),stone=C(palette.stone)
  const ivory=C(0xfff0cd),shine=mix(ivory,gem,.33),white=C(0xffffff)
  const scale=(c,k)=>times(c,k)
  function triangle(b,a,d,e,c,f=c,g=c){
    const k=b.point(a,c)
    b.point(d,f)
    b.point(e,g)
    b.face(k,k+1,k+2)
  }
  const line=(points,w,c,edge=c,b=face)=>stroke(b,points,w,c,edge)
  const panel=(x,y,z,w,h,c,f=c,b=face)=>{
    b.quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],c,f)
  }
  const block=(x,y,z,w,h,d,c,bevel=.035,taper=0,type='marble')=>{
    archStone(space(x,y,z,1),0,0,0,w,h,d,c,bevel,taper,type)
  }
  function ring(x,y,z,rx,ry,w,c,f=c,b=face,a=0,end=turn,steps=48){
    const pos=(t,d)=>[x+(rx-d)*cos(t),y+(ry-d)*sin(t),z]
    for(let i=0;i<steps;i++){
      const u=a+(end-a)*i/steps,v=a+(end-a)*(i+1)/steps
      b.quad(pos(u,0),pos(v,0),pos(v,w),pos(u,w),c,f)
    }
  }
  function disc(x,y,z,rx,ry,c,f=c,b=face,steps=48){
    const pos=t=>[x+rx*cos(t),y+ry*sin(t),z]
    for(let j=0;j<steps;j++) triangle(b,[x,y,z],pos(j*turn/steps),pos((j+1)*turn/steps),c,f,f)
  }
  function diamond(x,y,z,w,h,c,f=c,b=face){
    const pt=[[x,y+h,z],[x+w,y,z],[x,y-h,z],[x-w,y,z]]
    for(let j=0;j<4;j++) triangle(b,pt[j],pt[(j+1)%4],[x,y,z+.014],scale(c,[.88,.58,.75,1.22][j]),c,f)
  }
  function crest(x,y,z,w,h,c=gem){
    diamond(x,y,z,w,h,gold,ivory)
    diamond(x,y,z+.018,w*.76,h*.81,ink)
    diamond(x,y,z+.037,w*.53,h*.58,c,white)
    glowAt(x,y,z+.065,w*1.9,h*1.3,c,.28)
  }
  function needle(x,y,z,w,h,c,f,n=8,depth=1,offset=0,b=face){
    const pt=(a,s)=>[x+cos(a)*s,y,z+sin(a)*s*depth]
    for(let i=0;i<n;i++){
      const a=offset+turn*i/n,d=offset+turn*(i+1)/n
      const light=.84-.32*cos((a+d)*.5)
      triangle(b,pt(a,w),pt(d,w),[x,y+h,z],scale(c,light),scale(c,light),scale(f,light))
    }
  }
  function shaft(x,y,z,lo,hi,h,c,f=c,n=12,depth=1){
    const pos=(t,s,u)=>[x+s*cos(t),y+u,z+s*sin(t)*depth]
    for(let i=0;i<n;i++){
      const a=turn*i/n,d=turn*(i+1)/n
      const light=.8-.29*cos((a+d)*.5)+.09*sin(a)
      face.quad(pos(a,lo,0),pos(d,lo,0),pos(d,hi,h),pos(a,hi,h),scale(c,light),scale(f,light))
      if(hi) triangle(face,pos(a,hi,h),pos(d,hi,h),[x,y+h,z],f,f,scale(f,1.16))
    }
  }
  function beam(x,y,z,x2,y2,width,alpha,c){
    const b=batch('rays')
    for(let u=0;u<6;u++){
      const t=u/5
      for(let j=0;j<5;j++){
        const v=j/4-.5
        const ix=b.point([x+(x2-x)*t+v*width*(.51+t),y+(y2-y)*t,z],c,0,0,
          (j===0||j===4?0:cos(v*PI))*alpha*min(1,(1-t)*1.5,t*5))
        if(j&&u) b.face(ix-6,ix-5,ix,ix-1)
      }
    }
  }
  function crag(x,y,z,w,h,d,c,lean=0,n=7){
    const b=batch('cliff')
    const rim=[]
    for(let j=0;j<n;j++){
      const a=turn*j/n+r(-.13,.13)
      const u=w*cos(a)*r(.78,1.15),v=d*sin(a)*r(.8,1.2)
      const height=r(-.08,.08)
      rim.push([[x+u*1.28,y-h,z+v*1.19],[x+u-.06*w+lean*.59,y-h*(.42+height),z+v],
        [x+u*1.01+lean,y-h*(.13+height),z+v*.93],[x+u*r(.53,.82)+lean,y+h*height*.57,z+v*.73]])
    }
    for(let j=0;j<n;j++){
      const a=rim[j],v=rim[(j+1)%n],u=r(0,.6)
      const light=.85-.28*cos((j+.5)*turn/n)+r(-.14,.14)
      const grades=[.54,.72,1,1.35].map(t=>scale(c,t*light))
      for(let k=0;k<3;k++){
        b.quad(a[k],v[k],v[k+1],a[k+1],grades[k],grades[k+1],u,u+.19,k*.32,(k+1)*.32)
      }
      triangle(face,a[3],v[3],[x+lean,y+h*.022,z],scale(c,1.3),scale(c,1.3),scale(c,1.55))
    }
  }
  function crystal(x,y,z,w,h,lean,c=gem,base=ink){
    const tip=[x+lean,y+h,z],rim=[]
    const phi=r(-.3,.3)
    for(let i=0;i<6;i++){
      const a=i*turn/6+phi,t=r(.59,.83)
      rim.push([[x+w*cos(a)*.58,y,z+w*sin(a)*.52],[x+w*cos(a)+lean*t,y+h*t,z+w*sin(a)]])
    }
    for(let i=0;i<6;i++){
      const a=rim[i],d=rim[(i+1)%6],bright=i%2===1
      const low=mix(base,c,bright?.23:.02),high=scale(c,bright?1.14:.66)
      face.quad(a[0],d[0],d[1],a[1],low,high)
      triangle(face,a[1],d[1],tip,mix(high,white,.46),high,white)
      if(bright){
        triangle(face,a[0],mix(a[1],d[1],.48),a[1],low,high,mix(c,white,.54))
        line([a[0],a[1],tip],w*.045,c,white)
      }
    }
    glowAt(x+lean*.74,y+h*.72,z+w,w*2.65,abs(h)*.54,c,.34)
  }
  function cluster(x,y,z,size,c=gem){
    for(const f of [-.62,-.29,.49,.16,-.03]){
      const h=size*(1-abs(f))*r(.82,1.23)
      crystal(x+f*size*.46,y,z+r(-.18,.16)*size,h*.2,h,f*size*.58,c)
    }
  }
  function arch(x,y,z,w,h,s,d,c,pointed=0,segments=24,fluted=true){
    const pt=(t,out,front)=>{
      const angle=t*PI
      return [x+cos(angle)*(w+out),y+sin(angle)*(h+out)+pointed*(1-abs(cos(angle)))**2,z+front]
    }
    for(let i=0;i<segments;i++){
      const a=i/segments,b=(i+1)/segments
      const tone=scale(c,r(.83,1.09)*(.89-.2*cos(a*PI)))
      const inset=s*.106
      const piece=(v0,v1,z0,z1,bottom,top,store=face)=>{
        store.quad(pt(a,v0,z0),pt(b,v0,z0),pt(b,v1,z1),pt(a,v1,z1),bottom,top,i*.25,(i+1)*.25,.509,.981)
      }
      piece(0,0,-d,0,scale(tone,.29),scale(tone,.58))
      piece(0,inset,0,inset,scale(tone,.68),scale(tone,1.28))
      piece(inset,s-inset,inset,inset,scale(tone,.83),tone,fluted?batch('metalwork'):face)
      piece(s-inset,s,inset,0,scale(tone,1.31),tone)
      piece(s,s,0,-d,tone,scale(tone,.76))
      if(fluted){
        piece(.09*s,.133*s,inset*1.1,inset*1.1,gold,ivory)
        piece(.86*s,.9*s,inset*1.1,inset*1.1,gold,ivory)
        line([pt(a,inset,inset+.003),pt(a,s-inset,inset+.003)],s*.019,mix(ink,tone,.31))
      }
    }
  }
  function pillar(x,y,z,h,w,c=stone,broken=false){
    const band=(v,a,b,k,tint)=>shaft(x,y+v*w,z,a*w,b*w,k*w,tint,scale(tint,1.21))
    band(0,.91,.91,.28,scale(c,.78))
    band(.28,.88,.74,.17,c)
    band(.45,.72,.68,.075,gold)
    band(.525,.68,.56,.21,c)
    const top=broken?h:h-.72*w
    shaft(x,y+.73*w,z,.54*w,.47*w,top-.73*w,scale(c,.68),scale(c,1.19),16)
    for(let j=1;j<12;j++){
      const a=PI*j/12
      const point=(u,d)=>[x+cos(a)*w*d,y+u,z+sin(a)*w*d]
      const f=.83-.24*cos(a)
      line([point(.75*w,.545),point(top,.477)],.046*w,scale(c,f*.57),scale(c,f*1.03))
    }
    if(!broken){
      band(top/w,.54,.59,.079,gold)
      band(top/w+.079,.57,.84,.34,c)
      band(top/w+.419,.84,.88,.083,gold)
      block(x,y+h-.11*w,z,1.84*w,.22*w,1.79*w,c,.041*w)
      crest(x,y+h-.32*w,z+w*.88,w*.164,w*.275,gem)
    } else {
      for(let j=0;j<4;j++) crag(x+r(-.28,.28)*w,y+h+r(-.017,.26)*w,z+r(-.24,.24)*w,.22*w,.73*w,.22*w,c)
    }
  }
  function cable(a,b,drop,w,c,links=false){
    const point=t=>{
      const pt=mix(a,b,t)
      pt[1]-=4*t*(1-t)*drop
      return pt
    }
    if(!links){
      line(Array.from({length:25},(_,i)=>point(i/24)),w,c,scale(c,.57))
    }else{
      const n=Math.ceil((hypot(b[0]-a[0],b[1]-a[1])+drop*.5)/(.78*w))
      for(let i=0;i<n;i++){
        const u=point(i/n),v=point((i+1)/n),loop=[]
        for(let j=0;j<=10;j++){
          const t=turn*j/10,d=sin(t)*(i%2?.28:.095)
          const p=mix(u,v,.5+.68*cos(t))
          loop.push([p[0]-(v[1]-u[1])*d,p[1]+(v[0]-u[0])*d,p[2]])
        }
        line(loop,w*.147,c,scale(c,.42))
      }
    }
    return point
  }
  function pennant(x,y,z,w,h,c,lean=.12){
    const point=(u,v,d=0)=>[x+u*w+lean*v*v,y-h*(v*(1-abs(u)*.42)+.033*cos(u*PI)),z+.054*cos(u*11+v*2)+d]
    for(let j=0;j<10;j++){
      const a=j*.1-.5,b=a+.1
      for(let k=0;k<6;k++){
        const t=k/6,s=(k+1)/6
        const low=scale(c,.73+.14*sin(a*12+s*2))
        face.quad(point(a,t),point(b,t),point(b,s),point(a,s),scale(low,1.32),low)
      }
    }
    for(const dir of [-1,1]){
      line([point(.43*dir,0,.02),point(.43*dir,.47,.02),point(.43*dir,.94,.02),point(0,.94,.02)],.022*w,gold,ivory)
      line([point(.33*dir,.12,.07),point(.11*dir,.36,.07),point(.19*dir,.46,.07),point(0,.72,.07)],.032*w,gold,ivory)
      line([point(.36*dir,.29,.071),point(.17*dir,.43,.071)],.047*w,gold)
    }
    diamond(...point(0,.39,.088),.096*w,.14*h,gold,ivory)
    diamond(...point(0,.39,.109),.039*w,.074*h,c,shine)
    const tip=point(0,1)
    diamond(...tip,.043*w,.101*h,gold,ivory)
    line([[x-w*.62,y,z+.07],[x+w*.62,y,z+.07]],w*.047,gold,ink)
  }
  function lantern(x,y,z,s,color=C(0xffb54c)){
    const band=(v,a,b,k,c,d=c)=>shaft(x,y+v*s,z,a*s,b*s,k*s,c,d,6)
    band(-.33,.068,.21,.14,ink,gold)
    band(-.19,.21,.22,.38,color,ivory)
    band(.19,.267,.09,.18,ink,gold)
    band(.36,.076,.026,.12,gold,ivory)
    for(const u of [-.18,0,.18]) line([[x+u*s,y-.18*s,z+.205*s],[x+u*s,y+.2*s,z+.21*s]],s*.021,ink,gold)
    diamond(x,y-.34*s,z,.044*s,.12*s,gold)
    glowAt(x,y,z+s*.28,s*1.04,s*1.13,color,.72)
    glowAt(x,y,z+s*.29,s*.36,s*.42,ivory,.53)
  }
  return {...tools,C,id,palette,face,gold,gem,ink,stone,ivory,shine,white,night,
    triangle,line,panel,block,ring,disc,diamond,crest,needle,shaft,beam,crag,crystal,cluster,
    arch,pillar,cable,pennant,lantern}
}
