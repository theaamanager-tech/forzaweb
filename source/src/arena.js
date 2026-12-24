import {boot,postprocess} from './visual.js'
import {actor} from './actor.js'
import {createEffects} from './effects.js'
import {createStage} from './forest-stage/stage.js'

const B=window.BABYLON
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))

export async function createArena(element,settings,report){
  const {scene,engine,canvas,camera,api,gpuName}=await boot(element)
  report('Menumbuhkan hutan',.24)
  const stage=createStage(B,scene,true)
  const effects=createEffects(B,scene)
  report('Memanggil Arka dan para penjaga',.47)
  const [hero,...enemies]=await Promise.all([actor(scene,'arka-fajar',true),actor(scene,'beast'),actor(scene,'mistfang'),actor(scene,'cinderhorn')])
  let beast=enemies[0],city=false
  for(const model of enemies)model.root.setEnabled(model===beast)
  report('Menyalakan bilah',.79)
  const focus=new B.Vector3()
  const viewport=new B.Viewport(0,0,1,1)
  const identity=B.Matrix.IdentityReadOnly
  const worldPoint=new B.Vector3()
  const configurePipeline=postprocess(scene,camera)
  let elapsed=0,cx=0,cy=1.14,height=4.8,kick=0,snap=true
  function resize(){
    viewport.width=canvas.clientWidth
    viewport.height=canvas.clientHeight
    const scale=settings.quality==='low'?.72:settings.quality==='ultra'?Math.min(2,devicePixelRatio):Math.min(1.5,devicePixelRatio)
    const limit=settings.quality==='ultra'?3840:settings.quality==='low'?1280:1920
    engine.setHardwareScalingLevel(Math.max(1/scale,Math.max(canvas.clientWidth,canvas.clientHeight)/limit))
    engine.resize()
    snap=true
  }
  function quality(){
    stage.quality(settings.quality!=='low')
    resize()
    configurePipeline(settings.quality)
  }
  quality()
  window.addEventListener('resize',resize)

  function frame(duel,dt,menu){
    const p=duel.hero,f=duel.enemy
    const aspect=engine.getAspectRatio(camera)
    if(city){
      const portrait=aspect<=1
      const h=portrait?5.94:3.24
      cx=portrait?0:h*aspect*.21
      cy=portrait?-.46:.86
      const z=h*1.37
      camera.fov=2*Math.atan(h/(2*z))
      camera.position.set(cx,cy+.45,z)
      focus.set(cx,cy,0)
      camera.setTarget(focus)
      return
    }
    const gap=f.x-p.x,side=gap<0?-1:1
    const airborne=Math.max(p.y,f.y)
    const magic=p.action?.id==='ultimate'?Math.sin(Math.min(1,p.phase/.92)*Math.PI):0
    const span=Math.abs(gap)+(aspect<1?3.8:4.4)
    const h=Math.max((menu?4.83:4.62)+airborne*.88,span/aspect)
    const weight=snap?1:1-Math.exp(-dt*8.7)
    const drift=menu&&settings.motion?Math.sin(elapsed*.36)*.052:0
    const tx=(p.x+f.x)*.5+side*.27+drift
    const ty=.229*Math.min(6.45,h)+airborne*.43
    cx+=weight*(tx-cx)
    cy+=weight*(ty-cy)
    height+=weight*(h-height)
    snap=false
    cx=clamp(cx,tx-.6,tx+.6)
    const scale=settings.motion?kick:0
    const x=cx+scale*Math.sin(elapsed*89)
    const y=cy+scale*.73*Math.cos(elapsed*111)
    const z=Math.min(height*1.55,13.8)
    camera.fov=2*Math.atan((height-(settings.motion?magic*.44:0))/(2*z))
    camera.position.set(x,y+z*.122,z)
    focus.set(x,y,0)
    camera.setTarget(focus)
    kick*=Math.exp(-dt*16)
  }
  function draw(duel,dt,advanced,menu=false){
    elapsed+=dt
    frame(duel,dt,menu)
    const p=duel.hero,f=duel.enemy
    hero.pose(p,advanced)
    hero.tint(p.immune>0?.58:p.action?.22:0,p.hit/.19)
    if(city)hero.root.rotation.y=.42
    else{
      beast.pose(f,advanced)
      beast.tint(f.attack>.5?.36+.42*f.phase/f.windup:0,f.hit/.146)
    }
    stage.update(dt,elapsed,cx)
    effects.update(advanced,duel,hero,beast)
    scene.render()
  }
  function emit(event,skill,x,y,dir){
    if(event==='hit')kick=skill==='ultimate'?.161:skill==='heavy'||skill==='z4'?.083:.048
    effects.emit(event,skill,x,y,dir)
  }
  function screen(x,y){
    return B.Vector3.Project(worldPoint.set(x,y,.25),identity,scene.getTransformMatrix(),viewport)
  }
  function reset(duel,mode){
    snap=true;kick=0
    effects.clear()
    city=mode==='city'
    stage.setZone(city?'city':duel.room?.zone)
    beast=city?null:enemies.find(model=>model.asset===(duel.room?.asset??'beast'))
    for(const model of enemies)model.root.setEnabled(model===beast)
    if(city){
      duel.hero.x=0
      duel.hero.clip='Peace'
    }
  }
  return {api,gpuName,engine,scene,canvas,draw,emit,screen,reset,quality}
}
