import atlas from './atlas.json' with {type:'json'}
import {roads,clamp,lerp,smooth,rand,isBridge,isTunnel,sample,junction} from './roads.js'
import {trafficModels} from './cars.js'
import {drawModel} from './models.js'
import {buildFestival} from './festival.js'

export const stride = 10
const white = [1,1,1], charcoal = [.125,.15,.18], aluminium = [.68,.72,.74], steel = [.34,.37,.39]
const concrete = [.65,.61,.55], red = [.92,.18,.105], black = [.04,.05,.065], ivory = [.94,.92,.85]
const lime = [.81,1,.22], orange = [1,.41,.05], hot = [1,.83,.52], ice = [.66,.89,1], ocean = [.33,.68,.75]
const scale = (a,f) => [a[0]*f,a[1]*f,a[2]*f]
const spriteUV = {}
for (const [k,[x,y,w,h]] of Object.entries(atlas)) {
  const [fw,fh] = atlas.size
  spriteUV[k] = [x/fw,y/fh,(x+w)/fw,(y+h)/fh,w/h]
}

export function camera(drive,aspect) {
  const {v,lane,acc,steer,elapsed,skid,lateral,hit,boosting,prefs} = drive
  const speed = Math.abs(v)
  const a=drive.arena
  const p = a?{x:a.x,y:0,z:a.z,bend:0}:drive.at(0,lane)
  const near = a?p:drive.at(11,lane)
  const motion = prefs.motion ? 1 : 0
  const rumble = Math.min(1,speed/28)*(.003+Math.max(0,Math.abs(lane)-4.1)*.065)
  const shake = motion*(hit*.155+rumble)
  const pitch = (near.y-p.y)/11 + motion*acc*.00083 + Math.sin(elapsed*34)*shake*.106
  const angle = (a?a.angle-a.slip*.26:Math.atan2(near.x-p.x,near.z-p.z)+lateral*.0061)+motion*(skid*steer*.033 + Math.sin(elapsed*43)*shake*.13)
  const roll = motion*(-steer*(a?.025:.015)*clamp(speed/20)-p.bend*speed*.053 + Math.sin(elapsed*29)*shake*.12)
  const eyeY = p.y+drive.car.eye+shake*Math.sin(elapsed*53.1)
  const zoom = (.62 - Math.min(1,speed/90)*.075 - .018*boosting)*clamp(1.65/aspect,.85,a?2.45:3.8)
  const x = Math.sin(angle), z = Math.cos(angle)
  return {x:p.x,y:eyeY,z:p.z,dx:x,dz:z,pitch,roll,angle,zoom,aspect,horizon:.365,eye:[p.x,eyeY,p.z]}
}

export function skyState(drive,cam) {
  if(drive.arena) {
    const angle=cam.angle+.39
    const x=.51+cam.angle/Math.PI
    return {sea:1,city:0,x,lighting:Math.max(0,Math.cos(angle)),
      sun:Math.cos(angle)>0?.5-Math.tan(angle)*cam.zoom:-3}
  }
  const profiles = [0,0,0,1,2,1,1,0,2,0,0]
  const n = profiles[drive.id], f = profiles[drive.next]
  const m = smooth((drive.s - drive.road.length + 370)/370)
  const sea = +(n===1) + m*((f===1)-(n===1))
  const city = +(n===2) + m*((f===2)-(n===2))
  const angle = cam.angle
  return {sea,city,x:.518+Math.sin(angle-.03)*.18,lighting:clamp(.48+.46*Math.cos(angle*.99-.2))}
}

export function offset(p, x, y=0, z=0) {
  return [p.x+p.dz*x+p.dx*z, p.y+y+p.pitch*z,p.z-p.dx*x+p.dz*z]
}

class Quads {
  constructor(capacity) {
    this.stride = stride
    this.data = new Float32Array(capacity*stride*4)
    this.count = 0
  }
  vertex(p,u,v,mat,c,h) {
    const a = this.data, i = this.count*stride
    a[i]=p[0]; a[i+1]=p[1]; a[i+2]=p[2]; a[i+3]=u; a[i+4]=v; a[i+5]=mat
    a[i+6]=c[0]; a[i+7]=c[1]; a[i+8]=c[2]; a[i+9]=h
    this.count++
  }
  reserve(n) {
    if ((this.count+n)*stride > this.data.length) {
      const old = this.data
      this.data = new Float32Array(Math.max(old.length*2,(this.count+n)*stride))
      this.data.set(old)
    }
  }
  quad(a,b,c,d,mat,color=white,u=0,v=0,U=1,V=1,top=0,bottom=0) {
    this.reserve(4)
    this.vertex(a,u,v,mat,color,top)
    this.vertex(b,U,v,mat,color,top)
    this.vertex(c,U,V,mat,color,bottom)
    this.vertex(d,u,V,mat,color,bottom)
  }
  strip(a,b,x1,x2,y1,y2,mat,color,v,V,repeat=5) {
    this.quad(offset(b,x1,y1),offset(b,x2,y2),offset(a,x2,y2),offset(a,x1,y1),
      mat,color,x1/repeat,V,x2/repeat,v)
  }
  wall(a,b,x,base,height,mat,color=white,u=0,U=1,repeat=1) {
    this.quad(offset(a,x,base+height),offset(b,x,base+height),offset(b,x,base),offset(a,x,base),
      mat,color,u,0,U,repeat,base+height,base)
  }
  face(p,x,y,w,h,mat,color=white,depth=0,u=0,v=0,U=1,V=1) {
    this.quad(offset(p,x-w*.5,y+h,depth),offset(p,x+w*.5,y+h,depth),offset(p,x+w*.5,y,depth),
      offset(p,x-w*.5,y,depth),mat,color,u,v,U,V,y+h,y)
  }
  tube(a,b,w,color,mat=11,top=0,bottom=0) {
    const t = w*.5
    this.quad([a[0]-t,a[1],a[2]-t],[a[0]+t,a[1],a[2]+t],[b[0]+t,b[1],b[2]+t],[b[0]-t,b[1],b[2]-t],
      mat,color,0,0,1,1,top,bottom)
    this.quad([a[0]-t,a[1]+t,a[2]+t],[a[0]+t,a[1]-t,a[2]-t],[b[0]+t,b[1]-t,b[2]-t],[b[0]-t,b[1]+t,b[2]+t],
      mat,color,0,0,1,1,top,bottom)
  }
}

export class Scene {
  constructor() {
    this.ground = new Quads(4200)
    this.solid = new Quads(4600)
    this.props = new Quads(2200)
    this.light = new Quads(510)
    this.groups = [this.ground,this.solid,this.props,this.light]
    this.boards = {}
    this.models = {}
  }

  rebuild(drive,cam,detail) {
    for (const group of this.groups) group.count = 0
    this.cam = cam
    this.drive = drive
    this.detail = detail
    const [sunset,rain,night] = drive.weather
    this.lit = clamp(.08+night*1.4+rain*.69+sunset*.65)
    this.far = (detail ? 580 : 395)*(1-.21*rain)
    if(drive.arena) {
      this.far=detail?645:535
      buildFestival(this,drive.arena)
      return
    }
    const back = detail ? 157 : 87
    const current = drive.road
    this.build(drive.id,drive.s,back,this.far)
    if (drive.s<back) {
      const prev = drive.location(-back)
      this.build(prev.id,prev.s+back,back,0)
    }
    if (drive.s+this.far>current.length) {
      const pos = drive.s-current.length
      this.build(drive.next,pos,0,this.far)
      if (junction(current.id)!=null) {
        const other = drive.next===current.to ? junction(current.id) : current.to
        this.build(other,pos,0,this.far)
      }
    }
    const startFork = junction((current.from+7)%8)
    if (startFork!=null && drive.s<165) {
      const side = current.id===startFork ? current.from : startFork
      this.build(side,drive.s,back,248)
    }
    this.skyFestival()
    for (const car of drive.cars) {
      if (car.d > this.far || car.d < -back) continue
      this.vehicle(car)
    }
    if (drive.run) {
      const left = drive.run.event.length - drive.run.distance
      if (left < this.far) this.arch(drive.at(left), 'finish',lime)
      const gate = 800 - drive.run.distance%800
      if (gate < this.far && gate < left-210) this.arch(drive.at(gate),'checkpoint',ice)
    } else if (drive.gps && drive.gps.distance<this.far) this.arch(drive.at(drive.gps.distance),'destination',lime)
  }

  plant(p,x,key,h,factor=1,elev=0,flip=false) {
    const [u,v,U,V,ratio] = spriteUV[key]
    const w = h*ratio*.5
    const reach=key==='grove'?.91:key==='palms'?.4:key==='pine'?.135:key==='boulder'?.73:0
    if(reach>0)x=Math.sign(x)*Math.max(Math.abs(x),5.68+w*reach)
    const pos = offset(p,x,elev)
    const dx = pos[0]-this.cam.x, dz = pos[2]-this.cam.z
    const scale = w/Math.max(.1,Math.hypot(dx,dz))
    const a = dz*scale, b = -dx*scale
    const [X,Y,Z] = pos
    this.props.quad([X-a,Y+h,Z-b],[X+a,Y+h,Z+b],[X+a,Y,Z+b],[X-a,Y,Z-b],
      13,[factor,factor,factor],flip?U:u,v,flip?u:U,V,h,0)
  }

  sign(p,x,y,w,h,key,tint=white) {
    const [u,v,U,V] = this.boards[key]
    this.solid.face(p,x,y,w,h,14,tint,0,u,v,U,V)
  }

  glow(p,x,y,size,color,z=0) {
    this.light.face(p,x,y-size*.5,size,size,15,color,z)
  }

  arch(p,key,color) {
    for (const side of [-1,1]) {
      this.solid.face(p,side*5.2,0,.47,6.4,11,charcoal)
      this.solid.face(p,side*5.2,.5,.25,5.3,12,color,-.05)
      this.glow(p,side*5.2,5.7,3,color,-.12)
    }
    this.sign(p,0,5.05,11,1.6,key)
  }

  skyFestival() {
    if(!this.models.Balon || [1,4,8].includes(this.drive.id))return
    const anchor=sample(this.drive.id,this.drive.road.spawn)
    for(const [x,y,z,size,col] of [[15,19,154,2.06,null],[-43,38,241,1.86,[.04,.65,.93]],[-29,36,294,1.48,[1,.64,.035]]]) {
      const t=this.drive.elapsed*.24+x
      const [X,Y,Z]=offset(anchor,x+3*Math.sin(t*.4),y+Math.sin(t)*1.32,z)
      if(Math.hypot(X-this.cam.x,Z-this.cam.z)>this.far)continue
      this.balloon(X,Y,Z,size,col,t*.078)
    }
  }

  balloon(x,y,z,size,tint,a) {
    drawModel(this.props,this.models.Balon,{x,y,z,ground:y,dx:Math.sin(a),dz:Math.cos(a),pitch:0},this.cam,tint,size)
  }

  carMesh(p,car,model) {
    const dir=car.oncoming?-1:1
    const pose={...p,dx:p.dx*dir,dz:p.dz*dir,pitch:p.pitch*dir,ground:p.y}
    drawModel(this.props,this.models[model.name],pose,this.cam,car.model===1?ivory:null)
    for(const side of [-1,1]) {
      for(const axle of [-model.axle,model.axle]) {
        const [x,y,z]=offset(pose,side*model.width,.352,axle)
        drawModel(this.props,this.models.Roda,{...pose,x,y,z},this.cam,null,1,side,car.spin||0)
      }
    }
    this.solid.quad(offset(p,-.94,0,-model.length),offset(p,.94,0,-model.length),
      offset(p,.94,0,model.length),offset(p,-.94,0,model.length),26)
    this.solid.face(pose,0,model.tail-.411,.482,.114,14,white,-model.length-.075,...this.boards.plate)
  }

  vehicle(car) {
    const p = this.drive.at(car.d,car.lane)
    const m=car.model,model=trafficModels[m],half=model.length,w=2.06
    const angle = car.oncoming ? -1 : 1
    const face = car.d>0 ? -1 : 1
    const rear = face*angle<0
    const z = face*half
    const near=this.models.Roda && Math.abs(car.d)<(this.detail?84:53) && this.props.count<27200
    if(near)this.carMesh(p,car,model)
    else {
      const [u,v,U,V,ratio]=spriteUV['car'+m+(rear?'r':'f')]
      this.props.face(p,0,.02,w,w/ratio,16,white,z,u,v,U,V)
    }
    const front = rear ? [.98,.048,.009] : [.85,.96,1]
    const level = (rear?.19:.24)+this.lit*1.36
    for (let s=-1;s<=1;s+=2) {
      const lx = s*.661
      const ly = rear?model.tail-.15:model.nose-.112
      this.glow(p,lx,ly,rear?.69:1.32,scale(front,level),z+face*.06)
      if(!near)this.solid.face(p,lx,ly-.022,.21,.048,12,front,z+face*.035)
    }
    if (car.rival) this.sign(p,0,model.roof+.34,1.65,.53,'rival')
  }

  build(id,center,back,far) {
    const r = roads[id], end = Math.min(r.length,center+far)
    const base = Math.max(0,Math.floor((center-back)/4)*4)
    const g = this.ground, b = this.solid
    const city = id===4, express = id===8
    const backRoad = id>7
    const forkEnd = id===2||id===3||id===6||backRoad
    const forkStart = id===0||id===1||id===5||backRoad
    for (let s = base; s < end; s+=4) {
      const p = r.samples[s/4], q = r.samples[s/4+1]
      const distance = Math.abs(s-center)
      if (distance>175 && (Math.hypot(p.x-this.cam.x,p.z-this.cam.z)>this.far+10)) continue
      const idx = s/4
      const seed = (id+1)*731879+idx*5147
      const tunnel = isTunnel(id,s+2), bridge = isBridge(id,s+2)
      const split = (forkStart && s<172) || (forkEnd && r.length-s<172)
      const joined = (forkStart && s<82) || (forkEnd && r.length-s<82)
      const bend = p.bend
      const elevated = (split&&backRoad)?.015:0
      const lane = tunnel ? [.32,.34,.39] : [1,1,1]
      const roadType = joined ? 20 : (city?18:express?19:8)
      g.strip(p,q,-4.66,4.66,elevated,elevated,roadType,lane,s,s+4,1)
      if (tunnel) {
        g.strip(p,q,-6,6,6.6,6.6,3,[.19,.196,.205],s/5,(s+4)/5)
        for (const side of [-1,1]) {
          const x = side*5.9
          g.wall(p,q,x,-.25,7,3,[.44,.46,.48],s/6,(s+4)/6)
          g.strip(p,q,side*4.66,x,0,.14,3,steel,s/5,(s+4)/5)
          b.wall(p,q,x*.99,1.2,.18,12,orange)
          b.wall(p,q,x*.97,4.85,.085,12,ivory)
          if (idx%3===0) {
            b.strip(p,q,side*2.6,side*2.96,6.52,6.52,12,white,0,1)
            this.glow(p,side*2.7,6.41,4,hot)
          }
        }
        continue
      }
      for (const side of [-1,1]) {
        const insideFork = split && ((side===1)!==backRoad)
        const a = side*4.66, x = side*5.4, seed2=seed+side*352
        const chance = rand(seed2)
        const water = (id===3 || id===6 || id===5) && side===-1 && !split
        const cliff = (id===2 && side===1 || id===3 && side===1 && s<2200 || id===6 && side===1 && s>1900) && !split
        const guard = (bridge || express || water || id===2) && !insideFork
        const close = distance < (this.detail?190:105)
        const arena = city || express || bridge
        const tint = id===1?[.62,.75,.69]:id===7?[1.3,1.24,.85]:[1.12,1.17,.98]
        g.strip(p,q,a,x,-.04,-.035,arena?3:1,arena?aluminium:white,s/3,(s+4)/3,3)
        if (city || bridge) {
          g.wall(p,q,x,-.09,.26,10,white,s*.5,(s+4)*.5)
          g.strip(p,q,x,side*10.4,.16,.16,3,aluminium,s/6,(s+4)/6,6)
        } else {
          g.strip(p,q,x,side*10.4,-.04,-.15,water&&id===6?1:0,water&&id===6?[1.36,1.38,1.26]:tint,s/5,(s+4)/5)
        }
        if (water || bridge) {
          const drop = bridge ? -5.7 : -1.2
          g.strip(p,q,side*10.4,side*15,bridge?-.14:-.15,drop,bridge?3:1,[1.14,1.14,1.12],s/6,(s+4)/6)
          g.strip(p,q,side*15,side*270,drop,drop-4.5,9,ocean,s/9,(s+4)/9,9)
        } else if (cliff) {
          const high = t => 15 + 5*Math.sin(t*.021) + 3*Math.sin(t*.112)
          g.quad(offset(p,side*19,high(s)),offset(q,side*19,high(s+4)),offset(q,side*10,-.21),offset(p,side*10,-.21),
            2,[1.12,1.09,1.06],s/13,0,(s+4)/13,1.3)
        } else {
          const hill = id===1 ? 9 : id===7 ? 4 : -1.45
          g.strip(p,q,side*10.4,side*64,city?.12:-.15,insideFork?-3:hill,city?3:0,city?aluminium:tint,s/12,(s+4)/12,12)
          if (!insideFork) g.strip(p,q,side*64,side*160,hill,hill-6,city?3:0,city?concrete:tint,s/28,(s+4)/28,28)
        }
        if (insideFork) continue
        if (guard) {
          const ox = side*5.28
          b.wall(p,q,ox,.49,.29,11,aluminium)
          b.wall(p,q,ox*.997,.58,.066,11,steel)
          b.wall(p,q,ox*.996,.71,.05,11,ivory)
          b.face(p,ox,0,.14,.84,11,steel)
          if (idx%2===0) b.face(p,ox,.61,.105,.1,12,orange,-.08)
          if (bridge) b.wall(p,q,side*5.65,.15,1.07,3,concrete,s/7,(s+4)/7)
        } else if (!city && idx%5===0) {
          b.face(p,x,-.08,.17,.93,11,ivory)
          b.face(p,x,.49,.17,.28,11,charcoal,-.016)
          b.face(p,x,.55,.094,.13,12,side===-1?orange:ice,-.027)
        }
        if (Math.abs(bend)>.0035 && Math.sign(bend)!==side && idx%4===0) {
          b.face(p,side*5.8,.05,.085,1.41,11,steel)
          this.sign(p,side*5.8,1.36,.95,.98,side<0?'right':'left')
        }
        if (arena && idx%8 === (side<0?0:4)) {
          const sx = side*6.16
          b.tube(offset(p,sx,8.6),offset(p,sx,-.15),.155,steel,11,8.6,0)
          b.tube(offset(p,sx,8.53),offset(p,side*3.72,9.2),.114,steel,11,9.2,8.53)
          b.face(p,side*3.55,9.05,.8,.18,11,charcoal)
          b.face(p,side*3.55,9,.74,.085,12,hot,-.03)
          if (this.lit>.12) this.glow(p,side*3.55,9,5,scale(hot,this.lit*1.25),-.13)
        }
        if (bridge) {
          this.bridge(p,q,s,side,idx)
          continue
        }
        if (city) {
          if (idx%6===0) this.block(p,side,seed2)
          if (idx%5===0) this.plant(p,side*7.15,chance>.25?'palm':'flame',6.6+chance*2.3,1,.1,side>0)
          if (idx%3===0 && close) this.plant(p,side*6.5,'fern',.95,1,.12)
          if (idx%52===20 && side>0) {
            b.face(p,8.2,.1,.28,5.6,11,steel)
            this.sign(p,8.2,4.23,4.2,1.87,'brand')
          }
          continue
        }
        if (water) {
          if (id===6 && idx%3===0) this.plant(p,-8.5,chance<.24?'palms':'palm',9+chance*4,1,-.18,chance<.5)
          if (idx%91===10) this.plant(p,-13,'lighthouse',21,1,-.85)
          if (idx%6===0) this.plant(p,-8.4,'boulder',1.2+chance*1.5,1,-.32)
          continue
        }
        if (cliff) {
          if (idx%5===0) this.plant(p,10,'boulder',4+chance*3,1,-.5)
          if (idx%6===0) this.plant(p,17,'pine',10+chance*13,.82,9)
        } else this.scenery(p,id,idx,seed2,side,close,distance)
        if (close && !(express&&idx%2)) {
          const pick = rand(seed2+74)
          const size = pick<.38?.38+.37*chance:.76+chance*.73
          const key = pick<.38?'grass':pick<.59?'flowers':pick>.88?'boulder':'fern'
          this.plant(p,side*(5.89+pick*1.7),key,size,1.09,-.13,chance>.5)
          if (distance<90 && this.detail) this.plant(q,side*(5.62+chance*.7),'grass',.28+chance*.39,1.18,-.1)
        }
      }
      if (Math.abs(s-r.length*.72)<2 && !this.drive.run) {
        const side = -1
        b.face(p,side*5.8,0,.16,3.75,11,steel)
        this.sign(p,side*5.8,2.14,1.7,1.62,'radar')
      }
      if (s===Math.max(192,r.spawn-324) || s===r.spawn+92 || s===r.length-556) {
        const x = -7.22
        b.face(p,x,0,.155,3.3,11,aluminium)
        this.sign(p,x,1.9,4.59,1.62,'area'+(s===r.length-556?r.to:id))
      }
      if (junction(id)!==undefined && s===r.length-92) {
        for (const side of [-1,1]) {
          b.face(p,side*5.65,0,.22,7.05,11,steel)
          this.sign(p,side*2.76,5.08,5.36,1.9,'area'+(side<0?r.to:junction(id)))
        }
        b.face(p,0,6.64,11.55,.23,11,steel,.15)
      }
    }
  }

  scenery(p,id,i,seed,side,close,distance) {
    const r = rand(seed), u=rand(seed+3), v=rand(seed+7)
    const add=(x,key,h,tint=1,el=-.17) => this.plant(p,side*x,key,h,tint,el,r<.5)
    const set = (i+(side<0?0:5))%16
    const b = this.solid
    if (id===0 || id===7 || id===9) {
      const village = id===0, field = id===7, temple = id===9
      if (set===0 || set===8) {
        const key = village ? ['joglo','house','stall','shop','hut'][Math.floor(r*5)] : temple ? ['temple','gate','house','hut'][Math.floor(4*r)] : 'hut'
        if (!field || u>.5) add(13+u*3,key,key==='temple'?16:key==='gate'?11:key==='house'?7:4.3+v*1.5,1.08,-.35)
      }
      if (set===3 || set===12) add(8+u*4,temple?(r>.42?'blossom':'flame'):r<.3?'palms':r<.67?'palm':r<.85?'flame':'rainTree',field?9+v*5:7+v*6,1.02)
      if (set===5 && !field) add(8,temple?'penjor':'banana',temple?6:2.6+v*1.2)
      if (i%7===0) add(28+u*18,v>.55?'bamboo':'rainTree',8+v*9,.87,-.85)
      if (i%9===0 && distance>70) add(53+u*9,r<.5?'palms':'grove',14+v*8,.81,-1.2)
      if (side===1 && !temple && i%10===0) {
        const end = sample(id,Math.min(roads[id].length,(i+10)*4))
        b.tube(offset(p,7.18,7.7),offset(p,7.18,-.4),.135,steel,11,7.7)
        b.face(p,7.18,7.13,1.94,.12,11,charcoal)
        for (const n of [-1,0,1]) {
          const x=7.18+n*.69
          b.face(p,x,7.26,.104,.22,11,steel)
          const mid=sample(id,(i+5)*4)
          b.tube(offset(p,x,7.41),offset(mid,x,6.36),.028,charcoal)
          b.tube(offset(mid,x,6.36),offset(end,x,7.41),.028,charcoal)
        }
      }
      if (field && i%4===0) {
        const q=sample(id,i*4+16)
        for (const n of [13,19,25,31,37]) {
          const y=(n-10)*.079
          this.ground.wall(p,q,side*n,y-.45,.65,1,[.73,.75,.49],i,i+1)
          this.ground.strip(p,q,side*n,side*(n+6),y+.2,y+.31,0,[1.48,1.46,.65],i,i+1,5)
        }
      }
      if (village && close && set>9 && set<15) {
        const q=sample(id,i*4+4)
        b.face(p,side*7.35,-.18,.16,.98,11,concrete)
        b.wall(p,q,side*7.35,.06,.59,2,[1.12,1.12,1.12],i,i+.66)
        b.wall(p,q,side*7.35,.65,.12,11,concrete)
      }
    } else if (id===1 || id===10) {
      const forest=id===1
      if (i%2===0 || forest && r>.4) {
        const key = forest?(u>.8?'grove':'pine'):(u<.55?'blossom':u<.74?'flame':'bamboo')
        add(7.1+v*4,key,forest?14+r*12:6+r*7,.85+u*.3,-.32)
      }
      if (i%3===0) add(16+v*4,forest?'grove':u<.6?'rainTree':'palms',15+r*11,.78,-.16)
      if (i%5===0) add(37+v*5,forest?'grove':'rainTree',22+r*11,.77,forest?1.3:-.7)
      if (close) add(8+v*3,forest?r>.52?'fern':'boulder':r>.5?'flowers':'banana',1.32+u*1.89,.9,-.33)
    } else if (id===2) {
      if (i%4===0) add(8+v*3,r>.35?'boulder':'pine',r>.35?1+u*2:7+v*6)
      if (i%13===0) add(35+v*10,'grove',15+u*6,1,-2)
    } else if (id===3 || id===6 || id===5) {
      if (i%8===0) add(14,r<.5?'house':'cafe',5+r*3,1.07,-.26)
      else if (i%3===0) add(8+u*3,r<.6?'palm':'palms',8+u*7)
      if (i%5===0) add(26+u*4,v>.6?'rainTree':'palms',12+v*4,.9,-1)
    } else {
      if (i%6===0) add(14+u*6,u>.5?'rainTree':'palm',10+u*4,.96)
      if (i%30===0) add(24+u*6,u>.6?'flats':'fuel',10+v*8,.99,-.43)
      if (i%10===0 && v<.55) this.block(p,side,seed,36)
    }
  }

  block(p,side,seed,dist=11.8) {
    const s = this.solid
    const a=rand(seed+11), r=rand(seed+34), c=rand(seed+23)
    for (let j=0;j<2;j++) {
      const w = j?26:16, d=j?24:19, x=side*(dist+36*j+a*3)
      const h = j?42+85*c:14+Math.floor(r*10)*4.4
      const mat = j?4:4+Math.floor(c*3)
      const far = x+side*w
      const col = [1-r*.18,.98-r*.05,.95+c*.12]
      const point=(x,y,z)=>offset(p,x,y,z)
      for (const [bottom,top,material] of [[-.32,8,7],[8,h,mat]]) {
        const repeat = Math.max(1,Math.round((top-bottom)/(mat===4?17:14)))
        s.quad(point(x,top,-d*.5),point(x,top,d*.5),point(x,bottom,d*.5),point(x,bottom,-d*.5),material,scale(col,side===1?1.08:.79),0,0,1,repeat,top,bottom)
        for (const z of [-d*.5,d*.5]) {
          s.quad(point(x,top,z),point(far,top,z),point(far,bottom,z),point(x,bottom,z),material,scale(col,.86),0,0,1,repeat,top,bottom)
        }
      }
      s.quad(point(x,h,-d*.5),point(far,h,-d*.5),point(far,h,d*.5),point(x,h,d*.5),11,steel,0,0,1,1,h,h)
      if (!j) {
        s.quad(point(x-.04*side,7.7,-d*.5),point(x-.04*side,7.7,d*.5),point(x-.04*side,8.16,d*.5),point(x-.04*side,8.16,-d*.5),12,c>.6?hot:ice)
        if (a>.48) {
          const key = r>.68?'store0':r>.32?'store1':'store2'
          const front={...p,x:p.x-p.dx*(d*.5+.06),z:p.z-p.dz*(d*.5+.06)}
          this.sign(front,x+side*4.16,8.69,8.25,2.41,key)
        }
      }
    }
  }

  bridge(p,q,s,side,idx) {
    const b = this.solid
    const x = side*6.7
    const height = t => 2.32 + 36*((((t-800)%400+400)%400-200)/200)**2
    const start=height(s), end=height(s+4)
    b.tube(offset(p,x,start),offset(q,x,end),.34,red,11,start,end)
    if (idx%3===0) b.tube(offset(p,x,start),offset(p,x,.55),.081,aluminium,11,start,0)
    if (s%400===0) {
      b.face(p,x,-1,1.32,43,11,red)
      b.face(p,x-side*.48,-.5,.19,42,11,ivory,-.06)
      b.face(p,0,20.5,14.1,1.4,11,red)
      b.face(p,0,36,14.1,1.5,11,red)
      b.face(p,x,41.91,.4,.65,12,hot)
      this.glow(p,x,42,5,orange)
    }
  }
}
