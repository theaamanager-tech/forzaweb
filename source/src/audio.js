const melody=[76,79,83,86,83,79,81,83, 74,76,79,83,79,76,74,71,
  72,76,79,83,86,88,83,79, 74,78,81,86,83,81,78,74]
const pitch=note=>440*2**((note-69)/12)

export function createAudio(settings){
  let ctx,main,music,buffer,next=0,beat=0
  function levels(){
    if(!ctx)return
    main.gain.setTargetAtTime(settings.sound?.48:0,ctx.currentTime,.025)
    music.gain.setTargetAtTime(settings.music?.48:0,ctx.currentTime,.075)
  }
  function unlock(){
    if(!window.AudioContext)return
    if(!ctx){
      ctx=new AudioContext()
      main=ctx.createGain()
      music=ctx.createGain()
      main.gain.value=music.gain.value=0
      const limiter=ctx.createDynamicsCompressor()
      limiter.threshold.value=-12
      limiter.ratio.value=8
      main.connect(limiter).connect(ctx.destination)
      music.connect(main)
      buffer=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
      const data=buffer.getChannelData(0)
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
      levels()
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  }
  function play(node,vol,t,length,attack,dest){
    const env=ctx.createGain(),g=env.gain
    g.setValueAtTime(.00001,t)
    g.exponentialRampToValueAtTime(vol,t+attack)
    g.exponentialRampToValueAtTime(.00001,t+length)
    node.connect(env).connect(dest)
  }
  function tone(start,end,duration,vol,type='sine',delay=0,dest=main,attack=.009){
    const t=ctx.currentTime+delay
    const osc=ctx.createOscillator()
    osc.type=type
    osc.frequency.setValueAtTime(start,t)
    osc.frequency.exponentialRampToValueAtTime(end,t+duration)
    play(osc,vol,t,duration,attack,dest)
    osc.start(t);osc.stop(t+duration)
  }
  function noise(from,to,duration,vol,attack=.015,delay=0,q=1){
    const n=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),t=ctx.currentTime+delay
    n.buffer=buffer;n.loop=true
    filter.type='bandpass';filter.Q.value=q
    filter.frequency.setValueAtTime(from,t)
    filter.frequency.exponentialRampToValueAtTime(to,t+duration)
    n.connect(filter)
    play(filter,vol,t,duration,attack,main)
    n.start(t,Math.random()*.3);n.stop(t+duration)
  }
  function chime(notes,step,volume){
    notes.forEach((n,i)=>{
      const f=pitch(n)
      tone(f,f*1.001,1.16,volume,'sine',step*i)
      tone(f*2.01,f*1.995,.55,volume*.25,'sine',step*i+.009)
    })
  }
  function tick(fighting){
    if(!ctx||ctx.state!=='running'||!settings.sound||!settings.music)return
    const speed=fighting?.258:.403
    if(next<ctx.currentTime)next=ctx.currentTime
    while(next<ctx.currentTime+.1){
      const i=beat%32,k=i%8,delay=next-ctx.currentTime
      const bass=pitch([40,35,36,38][Math.floor(i/8)])
      if(k===0){
        for(const interval of [1,1.5,2])tone(bass*interval,bass*interval*1.002,9.3*speed,.094,'triangle',delay,music,speed*.96)
      }
      if(fighting||k%2===0||i===23){
        const pluck=pitch(melody[i])
        tone(pluck,pluck*.997,1.38,.075,'sine',delay,music)
        tone(pluck*2,pluck*2,.49,.029,'sine',delay+.018,music)
        tone(pluck,pluck,.9,.022,'sine',delay+speed*1.5,music)
      }
      if(fighting&&(k===0||k===3||k===4||k===6)){
        tone(k===3?175:116,44,.26,k%4===0?.23:.097,'sine',delay,music)
      }
      next+=speed;beat++
    }
  }
  function emit(event,skill){
    if(!settings.sound||!ctx)return
    switch(event){
      case 'button':chime([81,88],.045,.115);break
      case 'round':chime([64,71,76,83],.078,.19);noise(1700,125,.69,.54,.066);break
      case 'dry':case 'ground':case 'wait':tone(180,96,.19,.13,'triangle');break
      case 'wind':
        if(skill==='ultimate'){
          chime([64,71,76,83,88,95],.094,.17)
          noise(180,6400,.92,.83,.776)
          tone(68,265,.94,.36,'triangle',0,main,.75)
        }else if(skill==='heavy'||skill==='rise'||skill==='z4')noise(620,3550,.29,.38,.136)
        break
      case 'slash':
        noise(skill==='dash'?6900:4120,210,.44,.84,.031)
        tone(skill==='rise'?223:1260,skill==='rise'?1800:190,.228,.137,'triangle')
        if(skill==='heavy'||skill==='ultimate'){
          noise(260,45,.77,1.3,.02,.05)
          tone(166,37,.75,.72,'sine')
          chime([88,95],.046,.087)
        }
        break
      case 'hit':
        noise(2490,116,.262,.94,.004)
        tone(skill==='beast'?145:209,42,.293,.54,'sine')
        if(skill!=='beast'){
          tone(1820,1520,.32,.139,'sine')
          tone(2638,2467,.39,.058,'sine',.022)
        }
        break
      case 'step':
        if(skill==='land')noise(450,73,.236,.47)
        else noise(1460,skill==='jump'?3780:245,.34,.43,.04)
        break
      case 'evade':chime([83,90],.062,.139);break
      case 'warn':
        tone(129,66,.6,.17,'sawtooth',0,main,.175)
        noise(330,110,.54,.7,.118)
        tone(601,580,.238,.088,'triangle')
        break
      case 'attack':noise(2180,93,.44,.91,.056);break
      case 'death':
        noise(530,48,1.18,1,.065,.081)
        tone(120,34,.96,.58)
        chime(skill==='beast'?[59,64,71,76,83]:[64,59,55,52],.128,.236)
        break
    }
  }
  function pause(){
    if(ctx?.state==='running')ctx.suspend().catch(()=>{})
  }
  return {unlock,levels,tick,emit,pause}
}
