import {roads,sample,tau,clamp,pathTo} from './roads.js'
import {bounds,islands,gates,gateWidth} from './arena.js'

const lime='#d6ff48'
const ink='#0e1721'
const blue='#5fd9ff'
const pins = roads.map(r=>sample(r.id,r.spawn))
const align = [1,-1,-1,1,1,-1,-1,1,1,-1,-1]
const paths=roads.map(r=>{
  const path=new Path2D()
  for(const p of r.samples)path.lineTo(p.x,-p.z)
  return path
})
function dot(c,x,y,r,col) {
  c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
}
function trace(c,path,color,width) {
  c.lineWidth=width;c.strokeStyle=color;c.stroke(path)
}
function arrow(c,x,y,heading,size) {
  c.save();c.translate(x,y);c.rotate(heading);c.scale(size,size)
  c.shadowColor='#000';c.shadowBlur=5
  c.beginPath();c.moveTo(0,-1);c.lineTo(.74,.79);c.lineTo(0,.48);c.lineTo(-.74,.79);c.closePath()
  c.lineWidth=.24;c.strokeStyle=ink;c.stroke()
  c.shadowBlur=0;c.strokeStyle='white';c.lineWidth=.144;c.stroke();c.fillStyle=blue;c.fill()
  c.restore()
}
function arenaRadar(c,a) {
  const zoom=Math.min(2.45,140/Math.max(1,a.distance))
  c.fillStyle='#0c3343'
  c.fillRect(-230,-230,460,460)
  c.save()
  c.translate(0,20)
  c.rotate(-a.angle)
  c.scale(zoom,zoom)
  c.translate(-a.x,a.z)
  const lot=new Path2D()
  lot.rect(-bounds.x,-bounds.z,2*bounds.x,2*bounds.z)
  c.fillStyle='#1b2532'
  c.fill(lot)
  trace(c,lot,'#ff8865',7/zoom)
  for(const [x,z,r] of islands) {
    dot(c,x,-z,r+2/zoom,'#bfe0ca')
    dot(c,x,-z,r,'#35755d')
  }
  const line=new Path2D()
  line.moveTo(a.x,-a.z)
  line.lineTo(a.target.x,-a.target.z)
  c.setLineDash([10/zoom,12/zoom])
  trace(c,line,lime,5/zoom)
  c.setLineDash([])
  for(const gate of gates) {
    const {x,z,dx,dz}=gate
    const active=gate===a.target
    const w=gateWidth/2
    const bar=new Path2D()
    bar.moveTo(x-dz*w,-z-dx*w)
    bar.lineTo(x+dz*w,-z+dx*w)
    if(active)dot(c,x,-z,28/zoom,'#d6ff4840')
    trace(c,bar,active?lime:'#83b8c9',(active?12:6)/zoom)
  }
  c.restore()
}
function terrain(c,island) {
  c.fillStyle='#0d1d27'
  c.fillRect(-60000,-60000,120000,120000)
  c.drawImage(island,0,-8200,12000,8200)
}
function itinerary(drive,edges,target) {
  const path=new Path2D()
  for (let i=0;i<edges.length;i++) {
    const road=roads[edges[i]]
    const a=i===0?drive.s:0
    const b=i===edges.length-1 && road.id===target ? road.spawn:road.length
    for(let j=Math.floor(a/4);j<=Math.floor(b/4);j++) {
      const p=road.samples[j]
      path.lineTo(p.x,-p.z)
    }
  }
  return path
}

export class NavigatorMap {
  constructor(drive,island,select) {
    this.drive=drive
    this.island=island
    this.select=select
    this.mini=document.getElementById('radar').getContext('2d')
    this.canvas=document.getElementById('worldMap')
    this.ctx=this.canvas.getContext('2d')
    this.home()
    this.canvas.onpointerdown=e=>{
      this.drag={x:e.clientX,y:e.clientY,ox:this.cx,oy:this.cy}
      this.canvas.setPointerCapture(e.pointerId)
    }
    this.canvas.onpointermove=e=>{
      if(!this.drag)return
      const d=this.drag
      const sx=e.clientX-d.x, sy=e.clientY-d.y
      this.cx=clamp(d.ox-sx/this.scale,0,12000)
      this.cy=clamp(d.oy+sy/this.scale,0,8200)
      this.draw()
    }
    this.canvas.onlostpointercapture=()=>{this.drag=null}
    this.canvas.onpointerup=e=>{
      if(!this.drag)return
      const d=this.drag
      this.drag=null
      if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>8)return
      const rect=this.canvas.getBoundingClientRect()
      const x=e.clientX-rect.left,y=e.clientY-rect.top
      const hit=this.sites.find(b=>Math.hypot(b.x-x,b.y-y)<19 || (Math.abs(b.label-x)<b.width*.5+2&&Math.abs(b.ly-y)<14))
      if(hit)this.select(hit.id)
    }
    this.canvas.onwheel=e=>{
      e.preventDefault()
      this.zoomBy(e.deltaY<0?1.18:1/1.18)
    }
    document.getElementById('zoomIn').onclick=()=>this.zoomBy(1.42)
    document.getElementById('zoomOut').onclick=()=>this.zoomBy(1/1.42)
    document.getElementById('locate').onclick=()=>{
      const {id,s}=drive.roadPosition
      const p=sample(id,s);this.cx=p.x;this.cy=p.z;this.zoom=2.4;this.select(id)
    }
  }
  home() {
    this.cx=5800;this.cy=4140;this.zoom=1
  }
  zoomBy(value){
    this.zoom=clamp(this.zoom*value,1,5)
    if(this.zoom===1)this.home()
    this.draw()
  }
  focus(id) {
    this.selected=id
    if(this.zoom>1.05){
      this.cx=pins[id].x
      this.cy=pins[id].z
    }
    this.draw()
  }
  draw() {
    const drive=this.drive.roadPosition,c=this.ctx,canvas=this.canvas
    if(!canvas.clientWidth)return
    const w=canvas.clientWidth,h=canvas.clientHeight,dpr=clamp(devicePixelRatio,1.25,2.5)
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)) {
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
    }
    c.setTransform(dpr,0,0,dpr,0,0)
    const base=this.scale=Math.min(w/11720,h/10120)*this.zoom
    const mx=w*.5-this.cx*base,my=h*.535+this.cy*base
    const size=clamp(Math.min(w/60,h/44),10.5,21)
    const stroke=clamp(size*.285,2.4,6)/base
    c.lineJoin=c.lineCap='round'
    c.save()
    c.translate(mx,my);c.scale(base,base)
    terrain(c,this.island)
    const target=this.selected??drive.id
    const route=pathTo(drive.id,drive.s,target)
    const highlight=itinerary(drive,route.edges,target)
    for(const path of paths)trace(c,path,'#101c23',stroke*2.1)
    for(const path of paths)trace(c,path,'#bbc8ce',stroke*.92)
    trace(c,paths[target],'#ffffff',stroke*1.24)
    trace(c,highlight,'#b7fb3844',stroke*3.3)
    trace(c,highlight,lime,stroke*1.32)
    c.restore()
    const shade=c.createLinearGradient(0,0,0,h)
    shade.addColorStop(0,'#060f19c7');shade.addColorStop(.22,'#060f1900');shade.addColorStop(.79,'#060f1900');shade.addColorStop(1,'#060f19e3')
    c.fillStyle=shade;c.fillRect(0,0,w,h)
    c.font=`${size*.78}px Barlow,Arial`;c.textBaseline='middle';c.textAlign='center';c.fillStyle='#b3dff162'
    if(w>510)c.fillText('S E L A T   N U S A',mx+6600*base,my-504*base)
    this.sites=[]
    c.font=`${size*1.04}px Barlow,Arial`
    const car=sample(drive.id,drive.s)
    const px=mx+car.x*base,py=my-car.z*base
    const badgeH=size*1.82
    for (const [id,p] of pins.entries()) {
      const selected=id===target,road=roads[id]
      const x=mx+p.x*base,y=my-p.z*base
      const width=c.measureText(road.name).width+size*1.42
      const narrow=base<.042
      const stagger=narrow?(id===8?-size*3.4:id===10?size*3.7:0):0
      const label=clamp(x+stagger,width*.5+6,w-width*.5-6)
      let ly=y+align[id]*size*2.08
      if (id===7 && w<520)ly+=size*.48
      if (id===10 && w<520)ly-=size*.35
      if (x<0 || x>w || y<0 || y>h)continue
      this.sites.push({x,y,label,ly,width,id})
      c.fillStyle=selected?lime:'#0a121be8'
      c.lineWidth=1;c.strokeStyle=selected?lime:'#b3c1cf4a'
      c.beginPath();c.roundRect(label-width/2,ly-badgeH/2,width,badgeH,size*.43);c.fill();c.stroke()
      c.fillStyle=selected?ink:'#eff5fa';c.fillText(road.name,label,ly-size*.03)
      if (selected)dot(c,x,y,size*1.1,'#d5ff4c4a')
      dot(c,x,y,size*.7,ink)
      dot(c,x,y,size*.52,selected?lime:road.color)
      dot(c,x,y,size*.25,ink)
    }
    dot(c,px,py,size*1.2,'#66daff4d')
    arrow(c,px,py,Math.atan2(car.dx,car.dz),size*.93)
  }
  roadRadar(c,p,heading) {
    const drive=this.drive
    const zoom=.45-clamp(Math.abs(drive.v)/85)*.21
    c.save()
    c.translate(0,72);c.rotate(-heading);c.scale(zoom,zoom);c.translate(-p.x,p.z)
    terrain(c,this.island)
    c.fillStyle='#09111e66';c.fillRect(p.x-1600,-p.z-1600,3200,3200)
    for (const path of paths)trace(c,path,'#0b111c',23/zoom)
    for (const path of paths)trace(c,path,'#a8b5b8',12/zoom)
    const line=new Path2D()
    for(let z=0;z<1650;z+=8) {
      const a=drive.at(z)
      line.lineTo(a.x,-a.z)
    }
    trace(c,line,lime,12/zoom)
    for (const car of drive.cars) {
      const pos=drive.at(car.d,car.lane)
      dot(c,pos.x,-pos.z,(car.rival?13:8)/zoom,ink)
      dot(c,pos.x,-pos.z,(car.rival?10:5)/zoom,car.rival?'#ffc747':'#fff')
    }
    const target=drive.run?drive.run.event.length-drive.run.distance:drive.gps?.distance??drive.road.length*.72-drive.s
    if(target>0 && target<1250) {
      const a=drive.at(target)
      dot(c,a.x,-a.z,18/zoom,ink)
      dot(c,a.x,-a.z,12/zoom,drive.gps||drive.run?lime:'#ffc346')
    }
    c.restore()
  }
  radar() {
    const c=this.mini,drive=this.drive
    const p=drive.arena??drive.at(0),heading=drive.arena?p.angle:Math.atan2(p.dx,p.dz)
    c.setTransform(1,0,0,1,230,230)
    c.clearRect(-230,-230,460,460)
    c.lineCap=c.lineJoin='round'
    c.save();c.beginPath();c.arc(0,0,211,0,tau);c.clip()
    if(drive.arena)arenaRadar(c,p)
    else this.roadRadar(c,p,heading)
    const edge=c.createRadialGradient(0,0,116,0,0,219)
    edge.addColorStop(0,'#0a111600');edge.addColorStop(1,'#020a12b8')
    dot(c,0,0,214,edge)
    c.restore()
    c.strokeStyle='#cfdde89c';c.lineWidth=3
    c.beginPath();c.arc(0,0,212,0,tau);c.stroke()
    c.save();c.rotate(-heading)
    for(let i=0;i<36;i++) {
      c.strokeStyle=i%9===0?'#ffffffce':'#deefff6e'
      c.beginPath();c.moveTo(0,-198);c.lineTo(0,i%9===0?-186:-192);c.stroke()
      c.rotate(tau/36)
    }
    c.restore()
    const ux=-Math.sin(heading)*201,uy=-Math.cos(heading)*201
    dot(c,ux,uy,25,'#101921')
    c.font='800 32px Condensed,Arial';c.textAlign='center';c.textBaseline='middle'
    c.fillStyle='#fff';c.fillText('U',ux,uy-1)
    arrow(c,0,drive.arena?20:68,0,34)
  }
}
