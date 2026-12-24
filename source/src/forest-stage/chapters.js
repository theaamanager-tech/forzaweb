import {workshop} from './workshop.js'
import {buildGarden} from './garden.js'

export const chapters={
  garden:{name:'Taman Langit',seed:6820481,sky:0x89dbf8,fog:0xb6e6ff,density:.019,band:0,
    gold:0xf6c057,gem:0x45fffb,ink:0x193050,stone:0xdcc6a8,motes:[0xffed88,0x9cfff4,0xffffff],petals:[0xff829e,0xffccbf,0xffedf6,0xffa8b2]},
  city:{name:'Kota Lazuardi',seed:20261224,sky:0x8edffa,fog:0xffedcd,density:.018,band:0,
    gold:0xeeb955,gem:0x3eefe5,ink:0x132f50,stone:0xd6c5a8,motes:[0xffe2a0,0xeeffff],petals:[0xf78f93,0xffcfb9,0xffb9ba]},
  hollow:{name:'Telaga Embun',seed:701383,sky:0x413263,fog:0x57489c,density:.028,band:2,
    gold:0xdab986,gem:0x5bfdf4,ink:0x08193a,stone:0x536b92,motes:[0x82faff,0x62adff,0xbfa6ff],petals:[0x94ceff,0xcb9cfa]},
  forge:{name:'Kawah Bara',seed:348173,sky:0x9c4343,fog:0xb44837,density:.026,band:1,
    gold:0xf3ae45,gem:0xff7623,ink:0x220f27,stone:0x754955,motes:[0xff3926,0xffb329,0xffdb60]},
  spire:{name:'Menara Fajar',seed:92131,sky:0xfdd99d,fog:0xffcca2,density:.019,band:3,
    gold:0xf9b449,gem:0xffdb68,ink:0x292352,stone:0xb79391,motes:[0xffbe54,0xffffbc,0xfff4f0],petals:[0xffd29b,0xffac5b]}
}

const {sin,cos,PI}=Math
const turn=2*PI

function sky(w){
  const {id,palette,batch,white,r,C,ink,gem,ivory,glowAt,disc,ring,mix,times}=w
  const v=1-palette.band/4
  const tint=id==='forge'?C(0xffc294):id==='hollow'?C(0xbccfff):white
  const band=(lo,hi,from,to,a,b)=>batch('clouds').quad([-118,lo,-64],[118,lo,-64],[118,hi,-64],[-118,hi,-64],a,b,-.12,1.12,v-from,v-to)
  band(-144,-25,.22,.248,ink,tint)
  band(-25,21,.248,.002,tint,tint)
  band(21,99,.002,.095,tint,times(tint,.22))
  const moon=id==='hollow'
  const x=moon?3.8:id==='forge'?-1:1.3,y=moon?3.18:2.7
  const color=moon?C(0xc5fbff):ivory
  if(id!=='city'){
    const radius=moon?2.73:3.6
    disc(x,y,-43,radius,radius,color,white,batch('heavens'))
    glowAt(x,y,-42,10,10,color,.68)
    if(moon)ring(x,y,-41,3.26,3.26,.048,gem,white,batch('heavens'))
  }
  for(let layer=0;layer<2;layer++){
    const b=batch('enamel'),z=-41+layer*9
    let a=-58,h=-6
    for(let i=0;i<30;i++){
      const u=a+r(2,6),k=r(-6,2)-layer*2+2.2*sin(u*.33)
      b.quad([a,-20,z],[u,-20,z],[u,k,z],[a,h,z],ink,mix(ink,color,layer?.17:.39))
      a=u;h=k
    }
  }
}

function floor(w){
  const {batch,block,stone,ink,gem,gold,mix,times,white,r,id}=w
  const light=id==='city'?.41:.22
  const base=mix(stone,white,light)
  const stripe=(x,z,x2,z2,width,c,h=.003)=>{
    const a=Math.atan2(z2-z,x2-x),u=sin(a)*width,v=cos(a)*width
    batch('enamel').quad([x-u,h,z+v],[x+u,h,z-v],[x2+u,h,z2-v],[x2-u,h,z2+v],c)
  }
  block(0,-.54,0,39,.9,6.1,ink,.04)
  block(0,-5.69,0,38.8,9.5,5.42,ink,.03)
  for(let x=-18;x<=18;x+=3){
    block(x,-2.54,2.7,.7,3.26,.54,times(stone,.42),.046)
    block(x,-1.01,2.7,1.12,.23,.62,times(stone,.67),.03)
    block(x,-1.19,2.7,.85,.12,.6,gold,.021,0,'metalwork')
  }
  for(let j=-2;j<=2;j++){
    for(let i=-12;i<=12;i++){
      const x=i*1.56+(j%2)*.78,z=j*1.08
      block(x,-.1,z,1.554,.2,1.073,times(base,r(.77,1.09)),.019)
    }
  }
  for(const sign of [-1,1]){
    const z=sign*2.16
    stripe(-19,z,19,z,.096,ink)
    stripe(-19,z,19,z,.019,gold,.005)
    for(let x=-17;x<=17;x+=2){
      block(x,-.09,sign*2.84,1.991,.19,.45,stone,.047,0,'metalwork')
      for(const d of [-1,1]){
        stripe(x-.22,z,x,z+.125*d,.018,gold,.006)
        stripe(x+.22,z,x,z+.125*d,.018,gold,.006)
      }
    }
  }
  for(let x=-14;x<=14;x+=7){
    const polar=(a,d)=>[x+sin(a)*d,cos(a)*d]
    const rim=(radius,width,color,height)=>{
      for(let j=0;j<64;j++)stripe(...polar(j*turn/64,radius),...polar((j+1)*turn/64,radius),width,color,height)
    }
    rim(1.68,.061,ink,.003)
    rim(1.68,.019,gold,.004)
    rim(1.54,.012,gold,.004)
    rim(.61,.021,gold,.004)
    for(let j=0;j<8;j++){
      const a=j*PI/4
      for(const s of [-1,1]){
        stripe(...polar(a,1.5-j%2*.47),...polar(a+s*.28,.44),.043,ink,.005)
        stripe(...polar(a,1.5-j%2*.47),...polar(a+s*.28,.44),.019,j%2?gem:gold,.006)
      }
    }
  }
}

function dial(w,x,y,z,s){
  const {ring,diamond,kinetic,glowAt,gem,gold,ivory}=w
  const orbit=kinetic('enamel','Astrolab',(mesh,t)=>{
    mesh.position.set(x,y+sin(t*.74)*.083,z)
    mesh.rotation.z=t*.087
  })
  for(const [d,thickness] of [[.66,.009],[.89,.023],[1,.006]])ring(0,0,0,s*d,s*d,s*thickness,gold,ivory,orbit)
  for(let j=0;j<24;j++){
    const a=turn*j/24
    const size=s*(j%3?.019:.052)
    diamond(s*cos(a)*.89,s*sin(a)*.89,.03,size,size*1.5,gem,ivory,orbit)
  }
  for(let j=0;j<4;j++){
    const a=j*PI/2
    ring(0,0,.025,s*.78,s*.78,.024,ivory,gem,orbit,a,a+1.18,15)
  }
  glowAt(x,y,z+.2,s*1.68,s*1.68,gem,.23)
}

function town(w){
  const {block,needle,arch,pillar,lantern,cable,diamond,pennant,shaft,crag,C,gold,stone,gem,ink,white,ivory,times,r,mix,glowAt}=w
  const tiles=C(0x246192),red=C(0xd75445)
  function tower(x,y,z,s,roof){
    shaft(x,y-s*5,z,s*.78,s*.67,s*5,stone,ivory,10)
    for(let i=1;i<4;i++){
      block(x,y-i*s,z+.68*s,.29*s,.65*s,.04*s,tiles)
      shaft(x,y-i*s-.47*s,z,s*.75,s*.76,s*.094,gold,stone,10)
    }
    shaft(x,y-.17*s,z,s*.74,s*.93,.24*s,stone,ivory,10)
    needle(x,y,z,s,2.2*s,roof,mix(roof,white,.4),10)
    needle(x,y+1.78*s,z,.13*s,.94*s,gold,ivory)
    diamond(x,y+s*2.72,z,s*.08,s*.22,gold,white)
  }
  for(let j=0;j<2;j++){
    for(let x=-42;x<43;x+=2.8){
      const z=-28+j*9,y=r(-6.7,-1.6)+sin(x*.6+j)*1.8
      tower(x,y,z,r(.78,1.75),j?tiles:red)
    }
  }
  for(const x of [-24,-9,4.2,19]){
    crag(x,-.94,-16,4.3,7,2.8,C(0x77858c))
    for(const i of [-1,1,0])tower(x+i*1.94,i===0?4.78:2.43,-15+Math.abs(i),i===0?1.53:1,i===0?tiles:red)
  }
  for(let x=-22;x<=22;x+=4){
    pillar(x,-.55,-7,5,.85)
    arch(x+2,2,-7,1.78,1.64,.38,.7,stone,0,16,false)
    block(x+2,4.19,-7,4,.53,1.15,stone)
    pennant(x,3.84,-6.38,.89,2.03,tiles)
  }
  for(let x=-18;x<=18;x+=6){
    pillar(x,-.24,-3.58,4.96,.66)
    const thread=cable([x,4.37,-3.55],[x+6,4.37,-3.55],.86,.034,ink)
    for(let j=1;j<=7;j++){
      const [u,v,z]=thread(j/8)
      if(j%2)pennant(u,v,z,.43,.79,j===3?tiles:red,.17)
      else lantern(u,v-.24,z,.65)
    }
    block(x+3,.1,-3.4,5.84,.41,.43,stone,.064)
    block(x+3,.34,-3.4,5.88,.09,.48,times(ink,1.68))
    glowAt(x+2.5,3.9,-4.2,3.6,4,ivory,.18)
  }
  dial(w,4.2,4.77,-11,2.43)
}

function lake(w){
  const {C,ink,gem,stone,white,mix,times,crag,cluster,batch,glowAt,beam,arch,pillar,crystal,r,sprig,cable,lantern}=w
  const violet=C(0xbda2ff),dark=C(0x202950)
  batch('foam').quad([-44,-.65,-2],[44,-.65,-2],[44,-.65,-42],[-44,-.65,-42],C(0x104c65),C(0x6fb8ce),0,11,0,7)
  for(let k=0;k<30;k++){
    const x=r(-31,31),z=r(-29,-13)
    const y=r(-.8,8.3)-Math.max(0,7.8-Math.abs(x-1.68))*1.47
    crag(x,y,z,r(1.54,3.4),11,3.6,dark,r(-1,1))
    crystal(x,y,z,r(.18,.71),r(1,4),r(-1,1),violet)
  }
  for(let x=-30;x<=30;x+=8){
    pillar(x-4,-2.7,-11.2,5.13,1.34,stone)
    arch(x,2.34,-11.2,3.58,3.15,.62,1.44,stone,.9)
    glowAt(x,.13,-8.9,6,2.4,gem,.32,'air')
    beam(x+1.8,6.7,-6.1,x-1.5,-1.14,2,.17,gem)
    for(const s of [-1,1]){
      const thread=cable([x,6.14,-10],[x+s*4.1,3.03,-10],1.44,.037,dark)
      for(let j=1;j<4;j++)lantern(...thread(j/4),.72,gem)
    }
  }
  for(let x=-21;x<=21;x+=6){
    const z=-5.75
    const h=r(.17,1.29)
    crag(x,h,z,1.96,2,1.68,dark)
    cluster(x,h,z,2.7)
    pillar(x+.98,-1.3,z-.3,r(2.9,4.7),.64,stone,true)
    glowAt(x,h+.9,z+.3,2.05,2.94,gem,.25)
  }
  for(let j=0;j<128;j++){
    const x=r(-18,18),h=r(.16,.54)
    sprig(j%3,x,-.06,-2.5,r(.47,1.13),h,mix(gem,violet,r(0,1)),r(-.38,.38))
    if(j%7===0)cluster(x,-.11,-2.88,h*1.95,j%3?gem:violet)
    if(j%11===0)crystal(x,-.36,2.98,.13,h*1.85,.11,mix(violet,white,.3),times(ink,1.1))
  }
}

function foundry(w){
  const {C,stone,ink,gold,gem,ivory,block,crag,arch,beam,pillar,cable,glowAt,lantern,cluster,ring,disc,batch,mix,r,kinetic}=w
  const iron=C(0x392136),ember=C(0xff3a13)
  for(let k=0;k<24;k++){
    const x=r(-38,38),z=r(-33,-17)
    crag(x,r(0,7)-Math.max(0,5-Math.abs(x)),z,r(1,4),12,3,iron,r(-2,2))
  }
  for(let i=-3;i<=3;i++){
    const x=i*8
    pillar(x+4,-5,-12,11,2.12,iron)
    arch(x,1.16,-12,3.14,3.46,1.04,1.99,stone)
    for(let j=0;j<3;j++){
      const l=x+3.15+j*.49,s=r(.13,.74)
      batch('foam').quad([l,-3,-10.74],[l+s,-3,-10.74],[l+s,3.26,-10.74],[l,3.26,-10.74],ember,ivory,0,1,0,3)
      glowAt(l,1,-10.58,2,5,gem,.58)
    }
    cable([x-3.9,4.51,-8],[x+4.5,6.62,-8],2.41,.28,ink,true)
    const cog=kinetic('enamel','Penggerak '+i,(mesh,t)=>{
      mesh.position.set(x,-.47,-6.8)
      mesh.rotation.z=t*.13*(i%2?1:-1)
    })
    for(const s of [1.81,1.49,.85])ring(0,0,0,s,s,.11,gold,iron,cog)
    disc(0,0,0,.64,.64,ember,ink,cog)
    for(let j=0;j<16;j++){
      const a=turn*j/16
      ring(0,0,0,2.03,2.03,.28,stone,gold,cog,a,a+.2,3)
      if(j%2===0)ring(0,0,0,1.51,1.51,.95,iron,stone,cog,a,a+.19,3)
    }
    glowAt(x,-.23,-5.9,2.68,2.03,ember,.53)
    beam(x-1.7,5,-9,x+1,-1,2.17,.29,gem)
  }
  for(let x=-20;x<=20;x+=4){
    block(x,-.57,-3.03,3.91,1.22,.85,iron,.064)
    block(x,.11,-3.03,3.91,.11,.9,gold)
    block(x,-.15,-3,.83,1.68,1.01,stone,.061,.12,'metalwork')
    lantern(x,1.03,-3,1.57,gem)
    cluster(x+1.51,-.48,-3,r(.8,1.43),ember)
    glowAt(x+1.21,.08,-2.88,2,1.35,mix(ember,gem,.26),.47)
  }
}

function summit(w){
  const {C,stone,gem,gold,ink,ivory,r,cluster,crag,arch,needle,glowAt,pillar,pennant,cable,beam,lantern}=w
  const banner=C(0x8a2852)
  for(let i=0;i<24;i++){
    const x=r(-33,33),z=r(-34,-16),y=r(-6,6)
    if(Math.abs(x)<4)continue
    crag(x,y,z,1.48,3.72,2,stone)
    needle(x,y,z,.74,r(1.1,4.68),ink,gold)
    glowAt(x,y-2.7,z+.12,1,1.82,gem,.42)
  }
  for(let x=-24;x<=24;x+=8){
    arch(x,1,-10,3.45,4.1,.46,1,stone,1.84)
    pillar(x+4,-2.45,-10,9.2,1.36)
    dial(w,x,2.12,-9.01,2.7)
    for(const s of [-1,1]){
      const u=x+3.94*s
      pillar(u,-1.12,-3.73,6,.96)
      pennant(u,4.53,-3.1,1.25,2.98,banner,s*.18)
      beam(u,5.93,-4.01,x+.57,-.27,1.76,.26,ivory)
      cluster(u-s*.38,-.083,-2.67,1.38)
      const line=cable([u,2.41,-4],[x,5.74,-8],1.43,.053,gold)
      for(let j=1;j<4;j++)lantern(...line(j/4),.62,ivory)
    }
    glowAt(x,.6,-7.34,5.41,2,gem,.46,'air')
  }
}

export function buildChapter(id,tools){
  if(id==='garden')return buildGarden(tools,chapters[id])
  const w=workshop(id,chapters[id],tools)
  sky(w)
  floor(w)
  const build={city:town,hollow:lake,forge:foundry,spire:summit}
  build[id](w)
}
