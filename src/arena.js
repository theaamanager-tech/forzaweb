import {clamp,lerp,tau} from './roads.js'

export const bounds = {x:150,z:232}
export const islands = [[-54,-115,8],[74,-104,10],[-57,8,11],[48,59,9],[-60,113,8],[19,139,11]]
export const gateWidth = 20
export const comboTime = 6
export const gates = [
  [0,-134],[48,-35],[107,76],[32,190],[-81,174],[-111,50],[-32,-58],[-102,-162],[-39,-202]
].map(([x,z],i,all)=>{
  const [px,pz]=all.at(i-1)
  const angle=i?Math.atan2(x-px,z-pz):0
  return {x,y:0,z,dx:Math.sin(angle),dz:Math.cos(angle),pitch:0}
})

export class Arena {
  constructor(exit,weather=1) {
    this.exit=exit
    this.weather=weather
    this.x=0
    this.z=-181
    this.angle=this.slip=this.yaw=this.points=this.passed=this.chain=0
    this.streak=0
    this.marks=[]
    this.prev=null
  }
  get target(){return gates[this.passed%gates.length]}
  get distance(){return Math.hypot(this.x-this.target.x,this.z-this.target.z)}
  get direction(){return Math.atan2(this.target.x-this.x,this.target.z-this.z)-this.angle}
  get multiplier(){return Math.min(5,1+Math.floor(this.streak/2))}

  move(d,dt) {
    const speed=Math.abs(d.v)
    const grip=d.car.grip*(1-.24*d.weather[1])
    const response=clamp(speed/9)*1.44/(1+speed*.022)
    const turn=d.steer*d.car.turn*response*(1+.88*d.skid)*Math.sign(d.v)
    this.yaw=lerp(this.yaw,turn,1-Math.exp(-dt*(8-3*d.skid)))
    this.angle=(this.angle+this.yaw*dt)%tau
    this.slip=clamp((this.slip+this.yaw*dt)*Math.exp(-dt*grip*(9.4-7.72*d.skid)),-1.1,1.1)
    const heading=this.angle-this.slip
    d.lateral=-Math.sin(this.slip)*d.v
    this.x+=d.v*dt*Math.sin(heading)
    this.z+=d.v*dt*Math.cos(heading)
    if(this.constrain()) {
      d.v=-d.v*.19
      this.slip=this.yaw=this.streak=this.chain=0
      if(!d.hit && speed>5) {
        d.hit=.56
        d.notify('impact','Benturan','Rangkaian poin terputus')
      }
    }
    this.chain=Math.max(0,this.chain-dt)
    if(!this.chain)this.streak=0
    const drifting=Math.abs(this.slip)>.21 && speed>7 && !d.hit
    if(drifting){
      this.points+=Math.abs(d.lateral)*dt*12*this.multiplier
      this.chain=comboTime
    }
    const gate=this.target
    const x=this.x-gate.x,z=this.z-gate.z
    if(Math.abs(x*gate.dx+z*gate.dz)<1.25 && Math.abs(x*gate.dz-z*gate.dx)<gateWidth/2) {
      const bonus=250*this.multiplier
      this.points+=bonus
      this.passed++
      this.streak++
      this.chain=comboTime
      d.nitro=Math.min(1,d.nitro+.26)
      d.notify('pass',`Gerbang +${bonus}`,this.passed%gates.length?'Nitro +26%':'Satu putaran selesai')
    }
    d.profile.bestArena=Math.max(d.profile.bestArena||0,Math.floor(this.points))
    if(drifting || (speed>8 && d.acc < -18))this.skidMarks()
    else this.prev=null
  }

  constrain() {
    let hit=false
    for(const axis of ['x','z']) {
      const edge=bounds[axis]-2.4
      if(Math.abs(this[axis])>edge) {
        this[axis]=Math.sign(this[axis])*edge
        hit=true
      }
    }
    for(const [x,z,r] of islands) {
      const dx=this.x-x,dz=this.z-z
      const dist=Math.hypot(dx,dz)
      if(dist<r+1.47) {
        this.x=x+(dist?dx/dist:1)*(r+1.47)
        this.z=z+(dist?dz/dist:0)*(r+1.47)
        hit=true
      }
    }
    return hit
  }

  skidMarks() {
    if(this.prev && Math.hypot(this.x-this.prev.x,this.z-this.prev.z)<1.14)return
    const dx=Math.sin(this.angle),dz=Math.cos(this.angle)
    const next={x:this.x,z:this.z,tracks:[]}
    for(const side of [-.84,.84]){
      const edge=x=>[this.x+dz*x-dx*1.38,.014,this.z-dx*x-dz*1.38]
      next.tracks.push([edge(side-.112),edge(side+.112)])
    }
    if(this.prev) {
      this.marks.push([this.prev.tracks,next.tracks])
      if(this.marks.length>178)this.marks.shift()
    }
    this.prev=next
  }
}
