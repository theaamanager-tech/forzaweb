import {clamp,tau,rand,isTunnel} from './roads.js'

const pi=Math.PI
const $=id=>document.getElementById(id)
const color='#ddff50'
const angle = ratio => .746*pi+ratio*1.508*pi

function line(ctx,x1,y1,x2,y2,width,col) {
  ctx.lineWidth=width
  ctx.strokeStyle=col
  ctx.beginPath()
  ctx.moveTo(x1,y1)
  ctx.lineTo(x2,y2)
  ctx.stroke()
}
function circle(c,r,paint) {
  c.beginPath();c.arc(0,0,r,0,tau);c.fillStyle=paint;c.fill()
}
function label(c,text,x,y,size,paint,face='Condensed') {
  c.font=`800 ${size}px ${face}, sans-serif`
  c.textAlign='center'
  c.textBaseline='middle'
  c.fillStyle=paint
  c.fillText(text,x,y)
}
function dial(c,x,y,r,n,step,title) {
  c.save()
  c.translate(x,y)
  const rim=c.createLinearGradient(-r,-r,r,r)
  ;['#20262b','#f3d9ae','#30383e','#0d0f14','#7e8382','#181c1f','#f2d8b5','#14171a'].forEach((t,i)=>rim.addColorStop(i/7,t))
  circle(c,r+5,'#010305')
  circle(c,r+4,rim)
  circle(c,r+1,'#090b10')
  circle(c,r,'#645034')
  const center=c.createRadialGradient(-r*.25,-r*.37,1,0,0,r)
  center.addColorStop(0,'#313237');center.addColorStop(.64,'#0e1014');center.addColorStop(1,'#171614')
  circle(c,r-.84,center)
  for(let i=0;i<=n*5;i++) {
    const t=i/(n*5),a=angle(t),ca=Math.cos(a),sa=Math.sin(a)
    const start=r-4, end=start-(i%5===0?8.3:3.6)
    const col=t>=.865?'#ff5632':'#ffdaa0'
    line(c,ca*start,sa*start,ca*end,sa*end,i%5===0?1.83:.69,col)
    if(i%5===0)label(c,Math.round(i/5*step),ca*(r-19),sa*(r-19),r*.177,col)
  }
  label(c,title,0,r*.49,r*.121,'#d6bf99','Barlow')
  c.restore()
}
function hand(c,x,y,r,t) {
  c.save();c.translate(x,y);c.rotate(angle(clamp(t)))
  c.shadowBlur=6;c.shadowColor='#ff481c'
  c.fillStyle='#ff5e29'
  c.beginPath();c.moveTo(-r*.22,-1.7);c.lineTo(r*.9,0);c.lineTo(-r*.22,1.7);c.fill()
  c.shadowBlur=0;circle(c,r*.09,'#969386');circle(c,r*.074,'#1b2125');c.restore()
}

function makeDials() {
  const plate=document.createElement('canvas')
  plate.width=1230;plate.height=576
  const c=plate.getContext('2d')
  c.scale(3,3)
  const bg=c.createLinearGradient(0,0,0,181)
  bg.addColorStop(0,'#0e1013');bg.addColorStop(.49,'#1a2022');bg.addColorStop(1,'#040606')
  c.fillStyle=bg
  c.beginPath()
  c.moveTo(0,108);c.quadraticCurveTo(56,10,204,2);c.quadraticCurveTo(354,11,410,108)
  c.lineTo(399,162);c.quadraticCurveTo(201,199,8,162);c.fill()
  dial(c,78,111,55,8,40,'KM/H')
  dial(c,331,111,55,5,20,'N₂O')
  dial(c,205,93,73,9,1,'RPM  × 1000')
  c.beginPath();c.arc(205,93,67,angle(7.75/9),angle(1))
  c.lineWidth=3;c.strokeStyle='#ff4217';c.stroke()
  const shade=c.createLinearGradient(0,16,0,130)
  shade.addColorStop(0,'#00000099');shade.addColorStop(.5,'#fecc8512');shade.addColorStop(1,'#a2cfff00')
  c.fillStyle=shade
  c.beginPath();c.ellipse(205,84,176,68,0,0,tau);c.fill()
  return plate
}

function cluster(c,drive,speed) {
  const rally=drive.prefs.model===2
  const accent=drive.car.accent
  const rpm=clamp(drive.rpm/8700)
  const gear=drive.v<-.15?'R':drive.gear||1
  const back=c.createLinearGradient(0,0,0,171)
  back.addColorStop(0,'#191e26')
  back.addColorStop(.53,'#090e14')
  back.addColorStop(1,accent+'29')
  c.fillStyle=back
  c.beginPath()
  c.moveTo(12,103);c.quadraticCurveTo(77,9,205,9);c.quadraticCurveTo(334,9,398,103)
  c.lineTo(388,159);c.quadraticCurveTo(205,187,22,159);c.fill()
  c.shadowColor=accent+'90'
  c.shadowBlur=8
  label(c,drive.car.name.toUpperCase(),205,34,13,accent,'Barlow')
  c.shadowBlur=0
  for(let i=0;i<33;i++) {
    const t=i/32
    const x=85+240*t,y=48+Math.pow((t-.5)*2,2)*31
    line(c,x,y,x+1,y+(i%4===0?16:10),5,i>32*rpm?'#3c4752':t>.84?'#ff4520':accent)
  }
  c.shadowColor='#ffffff68';c.shadowBlur=7
  label(c,speed,205,105,62,'#fff','Digits')
  c.shadowBlur=0
  label(c,'KM/H',205,141,11,accent,'Barlow')
  label(c,gear,109,116,37,accent)
  label(c,rally?'AWD':'RWD',109,139,10,'#c9d9ea','Barlow')
  label(c,Math.round(drive.nitro*100)+'%',304,113,24,accent)
  label(c,'NITRO',304,136,10,'#c9d9ea','Barlow')
  if(rally) {
    for(const side of [-1,1]){
      const x=205+side*154
      for(let j=0;j<5;j++)line(c,x,106+j*8,x+side*11,106+j*8,4,j<5*drive.nitro?accent:'#566877')
    }
  }
}

export class Cockpit {
  constructor(images) {
    this.plate=makeDials()
    this.ctx=$('gauges').getContext('2d')
    this.g=$('glass').getContext('2d')
    this.rim=$('rotor')
    $('wheel').src=images.wheel.src
    $('dashboard').src=images.cabin.src
    this.layer=$('cabin')
    this.wet=-1
    this.prev=0
    this.mirror=[0,0,1,1]
    this.resize()
  }
  resize() {
    const w=innerWidth,h=innerHeight
    this.w=w;this.h=h
    const cw=Math.max(w,h*1.42)
    const left=(w-cw)/2,sy=h*.00125, sx=cw/1500
    this.layer.style.width=cw+'px'
    this.layer.style.height=(844*sy)+'px'
    this.layer.style.left=left+'px'
    this.mirror=[(left+1191*sx)/w,125*sy/(h*.8),315*sx/w,104*sy/(h*.8)]
    this.g.canvas.width=Math.round(Math.min(w*devicePixelRatio,1920))
    this.g.canvas.height=Math.round(this.g.canvas.width*.8*h/w)
    this.g.setTransform(this.g.canvas.width/w,0,0,this.g.canvas.height/(.8*h),0,0)
    this.prev=-999
    this.wet=-1
  }
  effects(drive) {
    const wet=drive.weather[1]*(1-+isTunnel(drive.id,drive.s))
    const a=drive.elapsed * (4.1+Math.min(1,Math.abs(drive.v)/36)*1.3)
    const sweep=.39+1.11*Math.cos(a)
    const phase=drive.elapsed%24.3
    const lightning=wet*(Math.max(0,1-Math.abs(phase-8.8)*8)+.7*Math.max(0,1-Math.abs(phase-9.12)*10))
    return {sweep,wet,mirror:this.mirror,lightning}
  }
  instruments(drive) {
    const c=this.ctx
    c.setTransform(2,0,0,2,0,0)
    c.clearRect(0,0,410,192)
    const speed=Math.round(Math.abs(drive.v)*3.6)
    if(this.model!==drive.car) {
      this.model=drive.car
      this.rim.style.setProperty('--accent',drive.car.accent)
    }
    const rot=(drive.arena?drive.steer*1.34:drive.steer*.61+clamp(drive.at(5).bend*drive.v*.75,-.16,.16))*(drive.prefs.motion?1:.61)
    this.rim.style.transform=`rotate(${rot}rad)`
    if(drive.prefs.model)return cluster(c,drive,speed)
    c.drawImage(this.plate,0,0,410,192)
    hand(c,78,111,55,speed/320)
    hand(c,331,111,55,drive.nitro)
    hand(c,205,93,73,drive.rpm/9000)
    c.fillStyle='#0a1015';c.beginPath();c.roundRect(178,72,54,43,7);c.fill()
    c.shadowBlur=8;c.shadowColor='#fcb47790'
    label(c,speed,205,89,30,'#fff6da')
    label(c,'KM/H',205,107,8,'#fbb876','Barlow')
    c.shadowBlur=0
    label(c,drive.v<-.15?'R':drive.gear||1,331,111,24,color)
    label(c,'NUSA',78,130,7,'#e3c595','Barlow')
  }
  window(drive,fx) {
    const c=this.g,w=this.w,h=this.h
    const wet=fx.wet
    const petals=drive.id===10||drive.id===9
    const streak=drive.boosting && drive.prefs.motion
    if(this.wet===0 && wet===0 && !petals && !streak && !drive.flash && !this.extra)return
    this.extra=petals || streak || drive.flash>0
    this.wet=wet
    c.clearRect(0,0,w,h*.8)
    if(streak) {
      for(let i=0;i<57;i++) {
        const theta=i*2.47
        const r=rand(i*13)+drive.elapsed*1.72
        const u=.26+(r%1)*.46
        const x=w*Math.cos(theta),y=h*.56*Math.sin(theta)
        line(c,w*.5+u*x,h*.36+u*y,w*.5+(u+.093)*x,h*.36+(u+.093)*y,.7+rand(i)*2,'#daffff47')
      }
    }
    if(petals && drive.prefs.motion) {
      const age=drive.elapsed
      for(let i=0;i<24;i++) {
        const y=(rand(i*19)+age*.1)%1
        const x=(rand(i*77)+age*.037)%1
        c.fillStyle=i%2?'#ffc2ddda':'#fff0e7c9'
        c.beginPath();c.ellipse(x*w,h*(y*.66),h*.0019,h*.0046,Math.sin(i+age*3)*2,0,tau);c.fill()
      }
    }
    if(wet>.12) {
      c.save()
      c.globalAlpha=clamp(wet*2.1)
      for(const x of [.445,.76]) {
        c.save()
        c.translate(w*x,h*.624)
        c.rotate(-fx.sweep)
        c.scale(h/900,h/900)
        c.lineCap='round'
        line(c,0,3,11,-254,7,'#12161b')
        line(c,1,-3,12,-253,1,'#44494e')
        line(c,11,-254,1,-340,6,'#191c22')
        line(c,-3,-192,-3,-489,8,'#0b0e11')
        line(c,-6,-196,-6,-485,1.4,'#3a4046')
        line(c,1,-245,1,-429,4.5,'#242a2e')
        line(c,-1,-328,1,-352,12,'#11171d')
        c.restore()
      }
      c.restore()
    }
    if(drive.flash>0) {
      c.fillStyle=`rgba(236,250,255,${drive.flash*1.6})`
      c.fillRect(0,0,w,h*.8)
    }
  }
  paint(drive,fx) {
    const [dusk,rain,night]=drive.weather
    const tunnel=isTunnel(drive.id,drive.s)
    const shade=Math.round((1-.49*night-.22*rain-.12*dusk-(tunnel?.27:0)+fx.lightning*.31)*100)
    if(shade!==this.prev) {
      this.prev=shade
      const filter=`brightness(${Math.max(33,shade)}%) sepia(${Math.round(dusk*34)}%)`
      $('dashboard').style.filter=filter
      this.rim.style.filter=filter
    }
    this.instruments(drive)
    this.window(drive,fx)
  }
}
