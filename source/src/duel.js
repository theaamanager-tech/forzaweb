export const abilities=[
  {key:'Z',name:'Empat Arus',id:'z',cost:0,cd:0,tip:'Tahan untuk kombo empat tebasan. Bisa di udara.'},
  {key:'X',name:'Belah Ombak',id:'heavy',cost:12,cd:1.6,tip:'Tebasan berat yang melepas gelombang jarak jauh.'},
  {key:'1',name:'Kilat Biru',id:'dash',cost:16,cd:2.7,tip:'Terjang menembus lawan, juga saat melompat.'},
  {key:'2',name:'Taring Langit',id:'rise',cost:18,cd:3.5,tip:'Lontarkan lawan, lalu tahan Z untuk kombo udara.'},
  {key:'3',name:'Gerhana Fajar',id:'ultimate',cost:50,cd:13,tip:'Kebal sesaat, lalu tebas area luas di depan Arka.'}
]
const strikes={
  z1:['Slash1',.177,.296,.523,2.37,526,.09,.045],
  z2:['Slash2',.158,.297,.496,2.29,634,.12,.046],
  z3:['Slash3',.197,.344,.60,2.48,763,.15,.052],
  z4:['Slash4',.28,.546,.76,2.61,1282,.51,.081],
  heavy:['Heavy',.455,.72,.92,2.55,1720,.39,.088],
  dash:['DashSlash',.183,.443,.64,2.62,1420,.17,.066],
  rise:['Launcher',.216,.33,.638,2.55,1060,.1,.07],
  air:['AirSlash',.139,.255,.451,2.58,892,.1,.06],
  ultimate:['Eclipse',.907,1.47,1.65,5.3,7130,1.24,.135]
}
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const bound=x=>clamp(x,-13.65,13.65)
const smooth=x=>{const v=clamp(x,0,1);return v*v*(3-2*v)}
const activeActor=(x,face,hp)=>({x,face,hp,max:hp,y:0,vx:0,vy:0,hit:0,stun:0,dead:false,clip:'Idle',phase:0,loop:true,serial:0})
function state(p,clip,loop=false,reset=false){
  if(reset||p.clip!==clip){
    p.clip=clip;p.phase=0;p.serial++
  }
  p.loop=loop
}
export class Duel{
  constructor(send,run=null){
    this.send=send
    this.run=run
    this.stats=run?.stats??{maxHp:2450,power:1,regen:1,crit:0}
    this.score={hero:0,beast:0}
    this.best=0;this.duration=0;this.winner=null
    this.startRound()
  }
  startRound(){
    this.round=this.score.hero+this.score.beast+1
    this.ko=null;this.intermission=0
    this.room=this.run?.rooms[this.round-1]
    const prior=this.hero
    this.hero={...activeActor(-2.29,1,this.stats.maxHp),mp:120,jumps:0,immune:0,action:null,evade:0,mobility:0,celebrate:0,air:0,grounded:true}
    if(this.run&&prior){
      this.hero.hp=Math.min(prior.max,prior.hp+Math.round(prior.max*.3))
      this.hero.mp=Math.min(120,prior.mp+40)
    }
    const health=this.room?Math.round(this.room.hp*this.run.rules.health):18600
    this.enemy={...activeActor(1.84,-1,health),think:1.95,attack:0,turns:0,spawn:0,pressure:0,
      counterAt:this.room?.counter??(this.score.hero?3:4)}
    this.clock=0;this.freeze=0;this.streak=0;this.total=0;this.until=0
    this.queue=null;this.chain=0;this.chainTime=0;this.move=0;this.walk=false
    const ultimate=this.run&&prior?Math.max(0,this.cooldowns.ultimate-3.25):0
    this.cooldowns=Object.fromEntries(abilities.map(s=>[s.id,s.id==='ultimate'?ultimate:0]))
    this.waves=[];this.zHeld=false
    if(this.round>1){
      this.enemy.spawn=1.2
      state(this.enemy,'Spawn')
      this.send('round',this.round)
    }
  }
  knockout(winner){
    this.ko=winner;this.score[winner]++
    this.intermission=3.25
    this.move=0;this.queue=null;this.zHeld=false
    this.waves.length=0
    this.enemy.attack=0
    const down=winner==='hero'?this.enemy:this.hero
    down.dead=true;down.stun=0
    state(down,'Death',false,true)
    if(winner==='hero')this.hero.celebrate=3.3
    this.send('death',winner==='hero'?'beast':'hero',down.x,down.y,down.face)
  }
  input(id){
    if(this.ko)return
    const short=id==='jump'||id==='dodge'||id==='step'
    this.queue={id,expiry:this.clock+(short?.22:id==='z'?.32:.45)}
  }
  setCombo(n){
    this.streak=n
    this.best=Math.max(this.best,n)
    if(!n)this.total=0
    this.until=this.clock+2.2
  }
  next(){
    const {hero:p,enemy:f}=this
    if(p.stun>0||p.evade>0||this.ko)return
    if(this.queue&&this.clock>this.queue.expiry)this.queue=null
    const id=this.queue?.id||(this.zHeld?'z':null)
    if(!id)return
    const act=p.action
    if(act&&act.t<act.cancel&&!(id==='dodge'&&act.id!=='ultimate'&&act.id!=='rise'))return
    this.queue=null
    const gap=f.x-p.x
    const face=Math.abs(gap)>.05?Math.sign(gap):p.face
    const active=p.y>.036||p.vy>0
    if(id==='jump'){
      if(p.jumps>=2)return
      p.jumps++;p.action=null;p.celebrate=0;p.grounded=false
      p.vy=p.jumps===2?6.85:7.54
      state(p,p.jumps===1?'Jump':'DoubleJump',false,true)
      this.send('step','jump',p.x,p.y,p.face)
      return
    }
    if(id==='step'||id==='dodge'){
      if(p.mobility>0)return
      p.action=null;p.celebrate=0
      p.evade=id==='step'?.295:.39
      p.mobility=id==='step'?.483:.85
      p.immune=id==='dodge'?.346:.147
      p.face=id==='step'?this.move||p.face:face
      p.evadeDir=id==='step'?p.face:-p.face
      state(p,id==='step'?'Dash':'Dodge',false,true)
      this.send('step',id==='step'?'dash':'dodge',p.x,p.y,p.face)
      return
    }
    const data=abilities.find(s=>s.id===id)
    if(!data)return
    if(this.cooldowns[id]>.001){
      this.send('wait',id);return
    }
    if(data.cost>p.mp){
      this.send('dry',id,p.x,p.y,p.face);return
    }
    if(active&&id!=='z'&&id!=='dash'){
      this.send('ground',id);return
    }
    let move=id
    if(id==='z'){
      if(active){
        if(p.air>=3)return
        move='air';p.air++
        p.vy=p.air===3?-1.1:Math.max(1,p.vy*.35)
      }else{
        this.chain=this.clock<this.chainTime?this.chain%4+1:1
        this.chainTime=this.clock+.96
        move='z'+this.chain
      }
    }else this.chain=0
    this.cooldowns[id]=data.cd
    p.mp-=data.cost;p.face=face;p.celebrate=0
    const [clip,when,cancel,end,reach,damage,push,pause]=strikes[move]
    let travel=move==='ultimate'?.93:move==='heavy'?.5:move==='rise'?.31:.247
    if(move==='dash'){
      const pass=Math.abs(gap)+1.98
      travel=pass<=6.48&&Math.abs(p.x+pass*face)<=13.65?pass:Math.min(3.96,Math.max(0,Math.abs(gap)-1.95))
    }else travel=Math.min(travel,Math.max(0,Math.abs(gap)-1.93))
    p.action={id:move,slot:id,clip,t:0,when,cancel,end,reach,damage,push,pause,origin:p.x,travel,spent:false,used:false}
    p.immune=move==='ultimate'?1.37:move==='dash'?.36:move==='rise'?.34:0
    state(p,clip,false,true)
    this.send('wind',move,p.x,p.y,p.face)
  }
  hit(act,dmg,dir){
    const {enemy:f,hero:p}=this
    if(this.ko||f.spawn>.5)return
    const id=act.id
    const critical=this.stats.crit>0&&Math.random()<this.stats.crit
    dmg=Math.round(dmg*this.stats.power*(critical?1.5:1))
    const impact=Math.min(dmg,f.hp)
    f.hp=Math.max(0,f.hp-dmg)
    f.hit=.146
    if(f.pressure<f.counterAt||id==='ultimate'||id==='rise'||f.y>.1){
      f.spawn=0;f.attack=0;f.pressure++
      f.stun=id==='ultimate'?1.14:id==='heavy'?.694:id==='z4'?.63:.44
      f.think=f.pressure>=f.counterAt?0:.42
      f.vx=dir*act.push*6.8
      if(id==='rise'){f.vy=8.14;f.stun=1.07}
      if(id==='air'){
        f.vy=p.air>=3?-6.87:3.23
        f.stun=.69
      }
      if(id==='z4')f.vy=2.52
      if(id==='ultimate')f.vy=7.55
      state(f,id==='rise'||id==='ultimate'?'Launch':'Hit',false,true)
    }
    this.setCombo(this.streak+1);this.total+=impact
    this.freeze=Math.max(this.freeze,act.pause)
    p.mp=Math.min(120,p.mp+(id.startsWith('z')?6:2))
    this.send('hit',id,f.x-dir*.48,f.y+1.07,dir,impact,critical)
    if(f.hp<=0){
      f.vy=0;f.vx=dir*.95
      this.knockout('hero')
    }
  }
  takeHit(){
    const {enemy:f,hero:p}=this
    if(this.ko)return
    if(p.evade>0&&p.immune>0&&Math.abs(p.x-f.x)<f.reach+2.2){
      const bonus=Math.min(12,120-p.mp)
      p.mp+=bonus
      this.send('evade','hero',p.x,p.y,p.face,Math.floor(bonus))
      return
    }
    if(p.immune>0||p.y>1.14||Math.abs(p.x-f.x)>f.reach||(p.x-f.x)*f.face<-.26)return
    const heavy=f.heavy
    const damage=this.room?Math.round(this.room.damage[Number(heavy)]*this.run.rules.damage):heavy?620:356
    const dmg=Math.min(p.hp,damage)
    p.hit=.19;p.hp=Math.max(0,p.hp-dmg);p.stun=heavy?.52:.315
    p.action=null;p.evade=0;p.immune=.718
    if(heavy){p.vy=2.5;p.grounded=false}
    p.vx=f.face*(heavy?6.1:2.4)
    state(p,heavy?'Knockback':'Hit',false,true)
    this.freeze=.061;this.setCombo(0);this.chain=0
    this.send('hit','beast',p.x,p.y+.97,f.face,dmg)
    if(p.hp===0)this.knockout('beast')
  }
  attack(dt){
    const {hero:p,enemy:f}=this,act=p.action
    const {id,when,travel}=act
    act.t+=dt
    const gap=act.t-when
    const amount=id==='dash'?smooth((gap+.085)/.17):smooth((gap+.077)/.142)
    p.x=bound(act.origin+amount*travel*p.face)
    p.phase=act.t
    if(gap>=0&&!act.spent){
      act.spent=true
      this.send('slash',id,p.x,p.y,p.face)
      if(id==='heavy'&&!this.ko)this.waves.push({x:p.x+p.face*1.1,y:p.y+.92,dir:p.face,time:0})
      if(id==='rise'){p.vy=6.84;p.jumps=1;p.grounded=false}
    }
    if(!act.used&&!f.dead&&f.spawn<=.5&&gap>=0&&gap<.116){
      const u=(f.x-p.x)*p.face,v=f.y-p.y
      const near=id==='dash'?Math.min(u,(f.x-act.origin)*p.face):u
      const back=id==='dash'?(f.x-act.origin)*p.face:u
      const height=id==='ultimate'?3.7:id==='rise'||id==='air'?2.42:1.36
      if(near<=act.reach+.44&&back>=-.36&&Math.abs(v)<height){
        act.used=true
        this.hit(act,act.damage,p.face)
      }
    }
    if(act.t>=act.end)p.action=null
  }
  player(dt){
    const p=this.hero
    if(p.dead||p.stun>0){
      p.stun=Math.max(0,p.stun-dt)
    }else if(p.action)this.attack(dt)
    else if(p.evade>0){
      p.evade=Math.max(0,p.evade-dt)
      p.x=bound(p.x+p.evadeDir*dt*(p.clip==='Dash'?10.32:6.63)*Math.min(1,p.evade*12))
    }else{
      const moving=this.ko?0:this.move
      if(moving){
        p.celebrate=0
        if(p.face!==moving&&p.grounded)state(p,'Turn')
        p.face=moving
        if(p.grounded&&!(p.clip==='Turn'&&p.phase<.12))state(p,this.walk?'Walk':'Run',true)
        if(p.clip!=='Turn')p.x=bound(p.x+dt*moving*(this.walk?1.64:4.4))
      }else if(p.grounded){
        if(!this.ko&&Math.abs(this.enemy.x-p.x)>.05)p.face=Math.sign(this.enemy.x-p.x)
        if(p.celebrate>0)state(p,'Victory')
        else if(p.clip==='Run')state(p,'Stop')
        else if(!(p.clip==='Stop'&&p.phase<.25||p.clip==='Land'&&p.phase<.225))state(p,'Idle',true)
      }
      if(!p.grounded&&p.vy<0)state(p,'Fall',true)
    }
    if(!p.grounded||p.y>0||p.vy>0){
      p.vy-=17.25*dt;p.y=clamp(p.y+dt*p.vy,0,3.63)
      if(p.y<=0&&p.vy<=0){
        p.y=p.vy=p.air=p.jumps=0;p.grounded=true
        if(!p.action&&!p.stun&&!p.dead)state(p,'Land',false,true)
        this.send('step','land',p.x,0,p.face)
      }
    }
    if(p.stun>0||p.dead){
      p.x=bound(p.x+p.vx*dt);p.vx*=Math.exp(-6*dt)
    }
  }
  monster(dt){
    const {hero:p,enemy:f}=this
    const gap=p.x-f.x,d=Math.abs(gap)
    if(f.y>0||f.vy!==0){
      f.vy-=17.55*dt;f.y=Math.max(0,f.y+f.vy*dt)
      if(!f.y){f.vy=0;this.send('step','land',f.x,0,f.face)}
    }
    f.x=bound(f.x+f.vx*dt);f.vx*=Math.exp(-6.8*dt)
    if(f.dead)return
    if(f.spawn>0)f.spawn=Math.max(0,f.spawn-dt)
    else if(f.stun>0||f.y>.03)f.stun=Math.max(0,f.stun-dt)
    else if(f.attack>0){
      const last=f.attack
      f.attack=Math.max(0,f.attack-dt)
      if(last>.5&&f.attack<=.5){
        this.send('attack','beast',f.x,0,f.face)
        this.takeHit()
      }
      if(!f.attack){f.think=this.room?this.room.recover/this.run.rules.speed:this.score.hero?.87:1.23;f.pressure=0}
    }else{
      f.face=Math.sign(gap)||f.face
      f.think=Math.max(0,f.think-dt)
      if(d>2.31&&!p.dead&&f.think<.98){
        const pace=this.room?this.room.speed*this.run.rules.speed:1.72
        f.pace=pace*1.05
        f.x=bound(f.x+f.face*dt*pace)
        state(f,'Walk',true)
      }else if(!f.think&&!p.dead&&d<2.45){
        f.turns++
        f.heavy=f.pressure>=f.counterAt||f.turns%(this.room?.heavy??3)===0
        f.reach=this.room?this.room.reach[Number(f.heavy)]:f.heavy?3.72:2.92
        f.windup=this.room?this.room.windup[Number(f.heavy)]/this.run.rules.speed:(f.heavy?.74:.58)-(this.score.hero?.09:0)
        f.attack=f.windup+.5
        state(f,'Strike',false,true)
        this.send('warn','beast',f.x,0,f.face)
      }else{
        state(f,'Idle',true)
      }
    }
  }
  separate(dt){
    const {hero:p,enemy:f}=this
    if(this.ko)return
    p.x=clamp(p.x,f.x-8.6,f.x+8.6)
    if(p.evade||p.action?.id==='dash'||p.y>1||f.y>1)return
    const gap=f.x-p.x
    if(Math.abs(gap)>=1.88)return
    const side=Math.sign(gap)||p.face
    const delta=side*Math.min(1.88-Math.abs(gap),dt*9)
    const push=bound(p.x-delta)
    f.x=bound(f.x+(push-p.x)+delta)
    if(p.action)p.action.origin+=push-p.x
    p.x=push
  }
  update(dt){
    let advanced=0
    while(dt>.000001&&!this.winner){
      const step=Math.min(1/120,dt);dt-=step
      if(this.freeze>0){this.freeze=Math.max(0,this.freeze-step);continue}
      advanced+=step;this.clock+=step
      if(!this.ko)this.duration+=step
      const p=this.hero,f=this.enemy
      for(const name of Object.keys(this.cooldowns))this.cooldowns[name]=Math.max(0,this.cooldowns[name]-step)
      for(const key of ['hit','immune','mobility','celebrate'])p[key]=Math.max(0,p[key]-step)
      p.mp=Math.min(120,p.mp+step*5.5*this.stats.regen);p.phase+=step
      f.hit=Math.max(0,f.hit-step);f.phase+=step
      if(this.streak&&this.until<this.clock)this.setCombo(0)
      this.next()
      this.player(step)
      this.monster(step)
      this.separate(step)
      for(const w of this.waves){
        w.x+=11*step*w.dir;w.time+=step
        if(!w.used&&!f.dead&&f.spawn<=.5&&Math.abs(f.x-w.x)<.96&&f.y<1.47){
          w.used=true
          this.hit({id:'wave',pause:.044,push:.42},920,w.dir)
        }
      }
      if(this.waves.length&&this.waves[0].time>.735)this.waves.shift()
      if(this.ko){
        this.intermission-=step
        if(this.intermission<=0){
          const finished=this.run?this.ko==='beast'||this.round===this.run.rooms.length:this.score[this.ko]===2
          if(finished)this.winner=this.ko
          else this.startRound()
        }
      }
    }
    return advanced
  }
}
