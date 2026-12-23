import {clamp,isTunnel} from './roads.js'

export class Sound {
  constructor() {
    this.muted=false
    this.ready=false
    this.prevGear=1
  }
  start() {
    if (this.ready) {if(this.c.state==='suspended')this.c.resume().catch(()=>{});return}
    if (!window.AudioContext || this.muted) return
    const c=this.c=new AudioContext()
    const limit=c.createDynamicsCompressor()
    limit.threshold.value=-9
    limit.knee.value=12
    limit.ratio.value=5
    limit.connect(c.destination)
    this.out=c.createGain()
    this.out.gain.value=0
    this.out.connect(limit)
    const noise=c.createBuffer(1,3*c.sampleRate,c.sampleRate)
    const data=noise.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    this.noise=noise
    this.low=c.createBiquadFilter()
    this.low.type='lowpass'
    this.low.frequency.value=1200
    this.low.Q.value=.8
    this.low.connect(this.out)
    this.reverb=c.createDelay(.5)
    this.reverb.delayTime.value=.14
    this.echo=c.createGain()
    this.echo.gain.value=0
    this.low.connect(this.reverb).connect(this.echo).connect(this.out)
    this.echo.connect(this.reverb)
    const wave=c.createPeriodicWave(new Float32Array(14),Float32Array.from([0,.31,.19,.85,.28,.16,.55,.1,.12,.28,.064,.046,.113,.04]))
    this.motor=[1,1.009,.5].map((ratio,i)=>{
      const osc=c.createOscillator(), gain=c.createGain()
      osc.setPeriodicWave(wave)
      osc.frequency.value=15
      gain.gain.value=0
      osc.connect(gain).connect(this.low)
      osc.start()
      return {osc,gain,ratio,volume:[.24,.116,.16][i]}
    })
    this.wind=this.layer('lowpass',580,.6)
    this.tires=this.layer('bandpass',410,.8)
    this.rain=this.layer('highpass',1650,.3)
    this.skid=this.layer('bandpass',1500,7)
    this.whoosh=this.layer('lowpass',760,.7)
    this.turbo=this.layer('bandpass',1800,2.6)
    this.ready=true
    c.resume().catch(()=>{})
  }
  layer(type,freq,q) {
    const c=this.c,src=c.createBufferSource(),biquad=c.createBiquadFilter(),g=c.createGain()
    src.buffer=this.noise
    src.loop=true
    biquad.type=type
    biquad.frequency.value=freq
    biquad.Q.value=q
    g.gain.value=0
    src.connect(biquad).connect(g).connect(this.out)
    src.start(0,Math.random()*2)
    return {filter:biquad,gain:g.gain}
  }
  tone(freq,len=.12,level=.16,to=freq,delay=0) {
    if(!this.ready)return
    const c=this.c, t=c.currentTime+delay
    const o=c.createOscillator(), g=c.createGain()
    o.type='sine'
    o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(to,t+len)
    g.gain.setValueAtTime(.001,t)
    g.gain.exponentialRampToValueAtTime(level,t+.008)
    g.gain.exponentialRampToValueAtTime(.001,t+len)
    o.connect(g).connect(this.out)
    o.start(t);o.stop(t+len+.02)
  }
  trigger(type,go) {
    if(type==='impact')this.tone(112,.34,.66,22)
    if(type==='tone')this.tone(go?1090:654,go?.6:.19,.27)
    if(type==='radar'||type==='pass')this.tone(616,.19,.12,1174)
    if(type==='finish'||type==='area'||type==='route') {
      this.tone(524,.21,.14);this.tone(786,.37,.14,786,.135)
    }
    if(type==='horn') {
      this.tone(393,.43,.31,392)
      this.tone(490,.43,.22,489)
    }
  }
  silence() {
    if(this.ready)this.out.gain.setTargetAtTime(0,this.c.currentTime,.038)
  }
  update(drive,paused) {
    if(!this.ready)return
    const t=this.c.currentTime
    const set=(node,x,s=.057)=>node.setTargetAtTime(x,t,s)
    set(this.out.gain,paused||this.muted?0:drive.prefs.volume/100,.031)
    if(paused || this.muted)return
    const speed=Math.abs(drive.v)/80
    const power=clamp(.22+drive.acc*.067)
    const rev=drive.rpm/60*drive.car.tone
    for (const layer of this.motor) {
      set(layer.osc.frequency,rev*layer.ratio+.15*Math.sin(t*27),.023)
      set(layer.gain.gain,layer.volume*(.42+.62*power),.04)
    }
    if(this.prevGear!==drive.gear && drive.gear>1)this.tone(87,.125,.21,31)
    this.prevGear=drive.gear
    const tunnel=isTunnel(drive.id,drive.s)
    set(this.echo.gain,tunnel?.48:0,.2)
    set(this.low.frequency,325+rev*6.9+power*520)
    set(this.wind.gain,.53*speed)
    set(this.wind.filter.frequency,300+speed*1120)
    set(this.tires.gain,.29*speed+(Math.abs(drive.lane)>4.1?.72*speed:0))
    set(this.rain.gain,drive.weather[1]*(tunnel?.013:.096))
    set(this.skid.gain,(drive.skid+.6*clamp(-drive.acc/24))*clamp(speed*2)*.71)
    set(this.skid.filter.frequency,1220+Math.sin(t*5.12)*139)
    set(this.turbo.gain,drive.boosting*.45)
    set(this.turbo.filter.frequency,1450+rev*6)
    let gust=0
    for(const car of drive.cars)gust=Math.max(gust,clamp(1-Math.abs(car.d)/20)*Math.min(Math.abs(car.v-drive.v)/60,1))
    set(this.whoosh.gain,gust*.61)
    set(this.whoosh.filter.frequency,380+gust*710)
  }
}
