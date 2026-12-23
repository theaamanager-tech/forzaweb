import {bounds,islands,gates,gateWidth} from './arena.js'
import {tau} from './roads.js'

const lime=[.82,1,.14], coral=[1,.22,.09], aqua=[.04,.85,.98]
const dark=[.09,.115,.15], white=[.94,.94,.85]
const ocean=[.27,.72,.82], sand=[1.4,1.32,1.19]
const banners=['heat','speed','ocean']
const point=(x,z,dx=0,dz=1)=>({x,y:0,z,dx,dz,pitch:0})

function shore(scene) {
  const {ground,solid}=scene
  const {x:w,z:h}=bounds
  for(let z=-h;z<h;z+=16){
    const end=Math.min(h,z+16)
    const a=point(0,z),b=point(0,end)
    for(let x=-w;x<w;x+=30)ground.strip(a,b,x,x+30,0,0,27,white,z,end,1)
  }
  for(const side of [-1,1]){
    for(const [length,width,dx,dz] of [[h,w,0,side],[w,h,side,0]]){
      const edge=s=>point(dx*s+dz*width,dz*s-dx*width,dx,dz)
      ground.strip(edge(-length-12),edge(length+12),0,12,-.02,-.7,1,sand,0,length/3,6)
      ground.strip(edge(-length-250),edge(length+250),12,250,-.7,-2,9,ocean,0,length/4,8)
      for(let s=-length,i=0;s<length;s+=6,i++){
        const a=edge(s),b=edge(Math.min(length,s+6))
        solid.wall(a,b,0,0,.85,11,i%2?white:coral)
        ground.strip(a,b,-3,-2.75,.012,.012,11,white,0,1)
        if(i%4===0){
          const p=point(a.x,a.z,dz,-dx)
          scene.sign(p,0,.85,2.4,8,banners[i/4%3])
          const tree=edge(s+8)
          scene.plant(point(tree.x+dz*6,tree.z-dx*6),0,'palms',15+i%7,1,-.3,i%8===0)
        }
      }
    }
  }
  scene.plant(point(-w-8,90),0,'lighthouse',44)
  scene.plant(point(w+8,-73),0,'joglo',12)
}

function gardens(scene) {
  const {ground,solid}=scene
  for(const [x,z,r] of islands){
    const ring=(i,radius,y)=>[x+radius*Math.sin(i*tau/24),y,z+radius*Math.cos(i*tau/24)]
    for(let i=0;i<24;i++){
      const a=ring(i,r,.48),b=ring(i+1,r,.48)
      solid.quad(a,b,ring(i+1,r,0),ring(i,r,0),11,i%2?white:coral)
      ground.quad(a,b,[x,.48,z],[x,.48,z],0,[1,1,.9],0,0,1,2)
      ground.quad(ring(i,r+1,.01),ring(i+1,r+1,.01),ring(i+1,r+1.32,.01),ring(i,r+1.32,.01),11,white)
    }
    scene.plant(point(x,z),0,'palms',r*1.85,1,.45)
    scene.plant(point(x+r*.45,z-2),0,'palms',r,1,.45,true)
    for(let i=0;i<6;i++){
      const [X,,Z]=ring(i*4,r*.65,0)
      scene.plant(point(X,Z),0,i%2?'fern':'flowers',2.4,1,.43)
    }
  }
}

function gateway(scene,gate,active) {
  const {ground,solid,cam}=scene
  const {x,z,dx,dz}=gate
  const p=(cam.x-x)*dx+(cam.z-z)*dz>0?point(x,z,-dx,-dz):gate
  const edge=gateWidth/2
  const color=active?lime:aqua
  const mat=active?12:11
  const along=d=>point(x+p.dx*d,z+p.dz*d,p.dx,p.dz)
  for(const side of [-1,1]){
    const post=side*(edge+.5)
    solid.face(p,post,0,1,6,11,dark)
    solid.face(p,post,.15,.55,5.5,mat,color,-.04)
    if(!active)continue
    for(const y of [1,5.7])scene.glow(p,post,y,4,lime,-.1)
    const at=(l,y,d)=>[x+p.dz*l*side+p.dx*d,y,z-p.dx*l*side+p.dz*d]
    for(let i=0;i<3;i++){
      const q=along(-4-i*9)
      const pole=side*(edge+2.5+i*1.2)
      const height=i===1?4:5.3
      solid.face(q,pole,0,.12,.72,11,dark)
      scene.sign(q,pole,.72,height*70/238,height,banners[i])
    }
    const rope=(t,drop=0)=>at(edge+1+3.9*t,9-3*t-1.4*Math.sin(t*Math.PI)-drop,-22*t)
    for(let i=0;i<14;i++){
      const a=rope(i/14),b=rope((i+1)/14),tip=rope((i+.5)/14,.74)
      solid.tube(a,b,.042,dark)
      solid.quad(a,b,tip,tip,11,i%2?white:coral)
    }
    for(let i=0;i<8;i++){
      const d=-4-i*5
      ground.strip(along(d-3),along(d),side*edge,side*(edge-.4),.02,.02,12,lime,0,1)
    }
    for(const d of [-12,-20,-28,-36]){
      ground.quad(at(0,.02,d),at(3,.02,d-2),at(3,.02,d-3),at(0,.02,d-1),11,white)
    }
  }
  if(active){
    scene.sign(p,0,5.8,gateWidth+2,3.3,'senja')
    for(const side of [-1,1]){
      ground.strip(along(side*.5),along(side*1.5),-edge,edge,.012,.012,10,white,0,1,side*2)
    }
  }
  solid.face(p,0,5.5,gateWidth+2,.32,mat,color)
  ground.strip(along(-.5),along(.5),-edge,edge,.012,.012,mat,color,0,1)
}

export function buildFestival(scene,arena) {
  const {ground,drive}=scene
  shore(scene)
  gardens(scene)
  for(const gate of gates)gateway(scene,gate,gate===arena.target)
  for(const [a,b] of arena.marks){
    for(let i=0;i<2;i++)ground.quad(...a[i],b[i][1],b[i][0],11,[.05,.055,.06])
  }
  if(scene.models.Balon){
    for(const [x,y,z,tint] of [[-82,39,46,null],[92,45,76,aqua],[126,28,-195,lime],[-170,31,-83,coral]]){
      const t=drive.elapsed*.24+x
      scene.balloon(x,y+Math.sin(t)*2,z,2,tint,t*.08)
    }
  }
}
