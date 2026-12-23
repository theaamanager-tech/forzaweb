import {roads,clamp,smooth,lerp,wrap,outer,loopLength,rand,pathTo,junction,sample,formatTime} from './roads.js'
import {garage} from './cars.js'
import {Arena} from './arena.js'

export const challenges = [
  {name:'Sprint Selat',type:'Sprint',about:'Pacu mobil di jembatan hingga garis finis. Bidik waktu di bawah 45 detik.',edges:[5],start:535,length:2240,par:45,sky:1},
  {name:'Duel Surya',type:'Duel',about:'Hadapi satu rival di kota saat malam. Salip mobil kuning dan finis lebih dulu.',edges:[4,5],start:390,length:3920,sky:3,duel:true},
  {name:'Hujan di Rimba',type:'Uji waktu',about:'Jaga traksi di tikungan hutan yang basah. Selesaikan dalam 1 menit 45 detik.',edges:[1,2],start:520,length:3980,par:105,sky:2},
  {name:'Kaldera',type:'Duel',about:'Turuni tebing Puncak Bara sampai ke tepian telaga sebelum rivalmu.',edges:[2,3],start:820,length:4050,sky:0,duel:true},
  {name:'Tur Nusantara',type:'Putaran penuh',about:'Satu putaran lintasan utama, delapan wilayah. Catat waktu terbaikmu.',edges:[...outer,0],start:roads[0].spawn,length:loopLength,par:630,sky:4}
]

export const climates = ['Cerah','Senja','Hujan','Malam','Dinamis']
const gears = [0,53,94,135,175,218,254,330]
const emptyProfile = () => ({visited:[0],records:{},radar:{},meters:0,top:0,overtakes:0,bestArena:0})
const defaults = {sky:0,traffic:true,volume:55,quality:0,motion:true,guide:true,hud:true,model:0}

function load(key, base) {
  try { return {...base,...JSON.parse(localStorage.getItem('nusa2.'+key))} } catch { return {...base} }
}
function save(key, val) {
  try {localStorage.setItem('nusa2.'+key,JSON.stringify(val))} catch {}
}

export function climate(id,t) {
  if (id !== 4) return [+(id===1),+(id===2),+(id===3)]
  const frames = [[0,0,0],[1,0,0],[0,0,1],[0,1,.22],[0,0,0]]
  const step = wrap(t/103,4), n = Math.floor(step)
  return frames[n].map((v,i) => lerp(v,frames[n+1][i],smooth((step-n-.61)/.39)))
}

export class Drive {
  constructor(notify = () => {}) {
    this.notify = notify
    this.profile = load('profile',emptyProfile())
    this.prefs = load('prefs',defaults)
    this.elapsed = 0
    this.reset(0)
  }

  setting(name,value) {
    if(name==='sky' && this.arena){
      this.arena.weather=value
      return
    }
    this.prefs[name] = value
    if (name === 'sky' && this.run) this.run.weather = value
    if (name === 'traffic') this.spawnCars()
    save('prefs',this.prefs)
  }

  persist() {
    save('profile',this.profile)
  }

  get sky() {
    return this.arena?.weather ?? this.run?.weather ?? this.prefs.sky
  }

  get car() {
    return garage[this.prefs.model] || garage[0]
  }

  selectCar(index) {
    if(this.run || !garage[index] || this.car===garage[index])return
    this.setting('model',index)
    this.running=this.cruise=this.passing=false
    this.v=this.lateral=this.steer=this.shift=this.skid=this.acc=this.boosting=0
    if(this.arena){
      this.arena.slip=this.arena.yaw=0
      this.arena.prev=null
    }
    this.gear=1
    this.rpm=930
    this.notify('mode',this.car.name,`${this.car.engine} · ${this.car.drive}`)
  }

  get road() {
    return roads[this.id]
  }

  get roadPosition() {
    return this.arena?.exit??this
  }

  get next() {
    return this.run?.event.edges[this.run.segment+1] ?? this.gps?.edges[1] ?? this.turn ?? this.road.to
  }

  get toFork() {
    return !this.run && !this.arena && junction(this.id) !== undefined ? this.road.length-this.s : Infinity
  }

  get weather() {
    return climate(this.sky,this.elapsed)
  }

  reset(id,index = -1) {
    const event = challenges[index]
    this.arena=null
    this.id = id
    this.s = event?.start ?? this.road.spawn
    this.v = this.steer = this.lateral = this.skid = this.acc = 0
    this.hit = this.flash = this.boosting = this.shift = 0
    this.gear = 1
    this.nitro = 1
    this.rpm = 930
    this.lane = -2.1
    this.running = this.cruise = this.passing = this.finished = this.exhausted = false
    this.turn = this.gps = null
    this.history = []
    this.run = event ? {event,index,segment:0,weather:event.sky,time:0,distance:0,
      penalty:0,rival:4,opponentV:0,countdown:3,beats:0} : null
    this.discover(false)
    this.spawnCars()
  }

  discover(alert = true) {
    const fresh = !this.profile.visited.includes(this.id)
    if (fresh) {
      this.profile.visited.push(this.id)
      this.persist()
    }
    if (alert) this.notify('area',this.road.name, fresh ? `Wilayah baru · ${this.profile.visited.length}/${roads.length}` : this.road.title)
  }

  spawnCars() {
    this.cars = []
    if(this.arena)return
    if (!this.run && this.prefs.traffic) {
      for (let i = 0; i < 12; i++) {
        const oncoming = i%2 !== 0
        const slot = i>>1
        const d = wrap((oncoming ? 68 : 12.8) + slot*284 + (slot?rand(i*28+this.id)*45:0) + 550,1704) - 550
        this.cars.push({id:i,d,oncoming,lane:oncoming?2.1:-2.1,model:i%4,v:oncoming?-21:19})
      }
    }
    if (this.run?.event.duel) this.cars.push({d:4,rival:true,lane:2.1,model:3,v:0})
  }

  start(index) {
    this.reset(challenges[index].edges[0],index)
  }

  enterArena() {
    if(this.run)return
    const exit=this.arena?.exit??{id:this.id,s:this.s,lane:this.lane,history:this.history,gps:this.gps,turn:this.turn}
    const weather=this.arena?.weather
    if(this.arena)this.persist()
    this.reset(6)
    this.arena=new Arena(exit,weather)
    this.cars=[]
  }

  leaveArena() {
    if(!this.arena)return
    const {exit}=this.arena
    this.persist()
    this.reset(exit.id)
    Object.assign(this,exit)
  }

  navigate(target) {
    if(this.arena)this.leaveArena()
    if (this.run) {
      this.run = null
      this.finished = false
      this.spawnCars()
    }
    this.turn = null
    this.gps = target == null ? null : {...pathTo(this.id,this.s,target),target}
    if (this.gps) this.notify('route','Panduan aktif',roads[target].name)
  }

  choose(right) {
    if (this.toFork > 550) return
    this.turn = right ? junction(this.id) : this.road.to
    this.gps = null
  }

  toggleCruise() {
    if (this.run || this.arena) return
    this.cruise = !this.cruise
    this.passing=false
    this.running = true
    this.notify('mode',this.cruise ? 'Pandu otomatis' : 'Kendali manual',this.cruise?'Kemudi dan gas aktif':'')
  }

  location(delta) {
    let id = this.id, s = this.s + delta
    if (s < 0) {
      id = this.history.at(-1) ?? (this.road.from+7)%8
      s += roads[id].length
    } else if (s > this.road.length) {
      s -= this.road.length
      id = this.next
    }
    return {id,s}
  }

  at(delta,offset = 0) {
    const p = this.location(delta)
    return sample(p.id,p.s,offset)
  }

  advance(meters) {
    const radar = this.road.length*.72
    if (this.s < radar && this.s+meters >= radar && !this.run) {
      const speed = Math.round(this.v*3.6)
      const best = speed > (this.profile.radar[this.id] || 0)
      if (best) this.profile.radar[this.id] = speed
      this.flash = .19
      this.notify('radar',`${speed} km/j`,best?'Rekor radar baru':`Rekor radar · ${this.profile.radar[this.id]} km/j`)
      this.persist()
    }
    this.s += meters
    if (this.gps) this.gps.distance -= meters
    if (this.s >= this.road.length) {
      const next = this.next
      this.history.push(this.id)
      if (this.history.length>32) this.history.shift()
      this.s -= this.road.length
      this.id = next
      if (this.run) this.run.segment++
      if (this.gps) this.gps.edges.shift()
      this.turn = null
      this.discover()
    } else if (this.s < 0) {
      const id = this.history.pop() ?? (this.road.from+7)%8
      this.turn = this.id
      if (this.gps) this.gps.edges.unshift(id)
      this.id = id
      this.s += this.road.length
      if (this.run) this.run.segment--
      this.discover()
    }
    if (this.gps && this.gps.distance <= 0) {
      this.notify('route','Tiba di tujuan',roads[this.gps.target].name)
      this.gps = null
    }
  }

  traffic(dt) {
    if (!this.running) return
    for (const car of this.cars) {
      const prev = car.d
      if (car.rival) {
        const r = this.run
        const rate = r.index === 1 ? 53 : 49
        const limit = rate - Math.min(20, Math.abs(this.at(car.d+34).bend)*1900)
        r.opponentV = Math.min(limit, r.opponentV + dt*10.8)
        car.v = r.opponentV
        car.spin = ((car.spin||0)+car.v*dt/.351)%(Math.PI*2)
        r.rival += car.v*dt
        car.d = r.rival - r.distance
        continue
      }
      car.d += (car.v - this.v) * dt
      car.spin = ((car.spin||0)+Math.abs(car.v)*dt/.351)%(Math.PI*2)
      if (car.d < -550) car.d += 1704
      if (car.d > 1154) car.d -= 1704
      const gap = Math.abs(this.lane - car.lane)
      if (car.oncoming && car.d > 0 && car.d < 32 && this.lane > 1.05) {
        car.lane += (3.55-car.lane)*dt*5
      } else car.lane += ((car.oncoming?2.1:-2.1)-car.lane)*dt*3
      if (gap < 1.8 && car.d < 5.3 && car.d > .5 && this.v > car.v && this.hit<=0) {
        this.hit = .64
        if (car.oncoming) {
          this.lane = Math.min(this.lane,car.lane-2.2)
          this.v *= .22
        } else {
          this.v = car.v*.68
          car.d = 5.8
        }
        this.lateral = -1.2
        this.notify('impact','Benturan','Kecepatan berkurang')
      }
      if (!car.oncoming && prev>=0 && car.d < 0 && this.v > car.v+3 && gap>=1.8) {
        this.profile.overtakes++
        this.nitro = Math.min(1,this.nitro+.16)
        this.notify('pass','Salip bersih','+16% nitro')
      }
    }
  }

  finish() {
    const r = this.run
    this.finished = true
    this.v = 0
    this.boosting = 0
    const old = this.profile.records[r.index]
    r.finalTime = r.time + r.penalty
    r.best = !old || r.finalTime < old
    r.won = r.event.duel ? r.rival < r.event.length : r.finalTime <= r.event.par
    if (r.best) this.profile.records[r.index] = r.finalTime
    this.persist()
    this.notify('finish',formatTime(r.finalTime),r.won)
  }

  tick(dt,controls) {
    if (this.finished) return
    this.elapsed += dt
    this.hit = Math.max(0,this.hit-dt)
    this.flash = Math.max(0,this.flash-dt)
    this.shift = Math.max(0,this.shift-dt)
    let {gas,brake,steer,boost,hand} = controls
    const r = this.run
    if (r && r.countdown>0) {
      const before = Math.ceil(r.countdown)
      r.countdown -= dt
      if (Math.ceil(r.countdown) !== before) this.notify('tone',before===1)
      this.rpm = lerp(this.rpm,1000+(gas?4200:0),dt*8)
      return
    }
    if (gas || brake || hand || boost || Math.abs(steer)>.03) this.cruise = false
    if (gas || brake || r) this.running = true
    const bend = this.arena?0:this.at(9).bend
    const speed = Math.abs(this.v)
    const wet = this.weather[1]
    const car=this.car
    if (this.cruise) {
      const limit = 36 - Math.min(16,Math.abs(this.at(54).bend)*1600)
      const ahead = this.cars.find(c=>!c.oncoming && c.d > -9 && c.d < 54)
      const clear = !this.cars.some(c=>c.oncoming && c.d > -6 && c.d < 222)
      if(!ahead)this.passing=false
      else if(clear && ahead.d<35 && ahead.d>6 && limit>=31)this.passing=true
      const lane = this.passing ? 2.1 : -2.1
      const target = this.passing?36:ahead&&ahead.d>0?Math.min(limit,ahead.v+clamp((ahead.d-17)*.6,-14,16)):limit
      gas = clamp((target-this.v)*.76+.28)
      brake = clamp((this.v-target)*.3)
      steer = clamp((lane-this.lane)*.32 - this.lateral*.075 + bend*speed*speed*.008,-1,1)
    }
    const off = !this.arena && Math.abs(this.lane)>4.12
    const drifting = hand && speed > (this.arena?7:12)
    this.skid = lerp(this.skid,drifting?1:0,dt*4)
    this.steer = lerp(this.steer,steer,1-Math.exp(-dt*(speed>35?5.5:8)))
    const accelerating = gas > 0 && this.v >= 0
    if (!boost || this.nitro>.22) this.exhausted = false
    this.boosting = +(boost && accelerating && speed>6 && !off && !this.exhausted && !hand)
    this.nitro = clamp(this.nitro+dt*(this.boosting ? -.158 : speed>10 ? .036 : .02))
    if (!this.nitro) this.exhausted = true
    let acc = 0
    if (gas) acc += gas * (this.v < 0 ? 20 : (car.force - speed*.099)*(this.shift>0?.3:1))
    if (brake) acc -= brake * (this.v > 0 ? car.brakes-wet*4.2/car.grip : 6.8)
    acc += this.boosting * 12
    if (!acc || hand) this.v = Math.sign(this.v)*Math.max(0,speed-dt*(hand?(this.arena?9:16):1.9))
    this.v += dt*(acc - this.v*(.018+speed*.00091+(off?.73:0)))
    this.v = clamp(this.v,-12,car.max)
    this.acc = lerp(this.acc,acc,dt*7)
    if(this.arena)this.arena.move(this,dt)
    else this.followRoad(dt,bend,speed,wet,steer)
    const kph = Math.abs(this.v)*3.6
    const revSpeed=kph*90/car.max
    if (this.v < 0) this.gear = 0
    else if (!this.gear) this.gear = 1
    else if (revSpeed > gears[this.gear] && this.gear < 7) {
      this.gear++
      this.shift = .105
    } else if (this.gear>1 && revSpeed < gears[this.gear-1]-10) this.gear--
    const g = Math.max(1,this.gear)
    const rpm = 945 + 7250*clamp(revSpeed/gears[g]) + (this.skid*600)
    this.rpm = lerp(this.rpm,rpm,dt*13)
    let meters = this.v*dt
    if (r) {
      if (r.distance+meters<0) {meters = -r.distance; this.v = 0}
      r.distance += meters
      r.time += dt
    }
    if(!this.arena)this.advance(meters)
    this.profile.meters += Math.abs(meters)
    this.profile.top = Math.max(this.profile.top,Math.round(kph))
    this.traffic(dt)
    if (r && r.distance>=r.event.length) this.finish()
  }

  followRoad(dt,bend,speed,wet,steer) {
    const curve = bend*this.v*speed*(.12 + wet*.044 + this.skid*.11)/this.car.grip
    const turnSpeed = this.car.turn*Math.sign(this.v)*Math.min(speed*.44, 8.25+speed*.036)
    const centering = this.prefs.guide && Math.abs(steer)<.05 ? -.125*this.lane*Math.min(1,speed/4) : 0
    const target = this.steer*turnSpeed*(1+this.skid*.44)-curve+centering
    this.lateral = lerp(this.lateral, target, 1-Math.exp(-dt*(8.2-wet*2.5-this.skid*4)))
    this.lane += this.lateral*dt
    if (Math.abs(this.lane)>4.85) {
      if (speed>19 && !this.hit) {
        this.hit = .56
        this.v *= .68
        if (this.run) {
          this.run.penalty += 1
          this.notify('impact','Keluar jalur','Penalti +1 detik')
        } else this.notify('impact','Tepi jalan','Kembali ke aspal')
      }
      this.lane = Math.sign(this.lane)*4.84
      this.lateral *= -.18
    }
  }
}
