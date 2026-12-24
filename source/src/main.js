import {createArena} from './arena.js'
import {Duel} from './duel.js'
import {createHud} from './hud.js'
import {controls} from './controls.js'
import {createAudio} from './audio.js'
import {createJourney} from './game/journey.js'
import {createCity} from './city.js'

const el=id=>document.getElementById(id)
const all=selector=>document.querySelectorAll(selector)
const panel=el('panel')
const settings={sound:true,music:true,quality:'high',motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,fps:false}
try{
  const saved=JSON.parse(localStorage.getItem('silvershard.options'))
  for(const key in settings){
    if(typeof saved?.[key]===typeof settings[key])settings[key]=saved[key]
  }
}catch{}

function loading(text,value){
  el('progress').style.width=value*100+'%'
  el('loadText').textContent=text+'…'
}

function failure(error){
  console.error(error)
  panel.close()
  document.body.dataset.mode='loading'
  el('loadText').textContent='Arena 3D tidak dapat dimuat. Gunakan Chrome atau Edge dengan akselerasi grafis aktif.\n'+error.message
  el('retry').hidden=false
}

async function main(){
  loading('Menyiapkan arena',.11)
  const arena=await createArena(el('arena'),settings,loading)
  const {engine,canvas,scene}=arena
  const hud=createHud(arena)
  const audio=createAudio(settings)
  const journey=createJourney()
  const city=createCity(journey,show,back,()=>{audio.unlock();audio.emit('button')})
  let mode='loading',duel=new Duel(emit),previous=0,frames=0,mark=0,dirty=true
  const sheets=[]
  const active=()=>mode==='duel'&&!panel.open&&!duel.winner
  const input=controls({getDuel:()=>duel,active,shortcut})
  const resolution=()=>`${arena.api} · ${engine.getRenderWidth()} × ${engine.getRenderHeight()}`
  function resetStats(){
    mark=frames=0
    if(settings.fps)el('stats').textContent=`${resolution()} · ${panel.open?'Jeda':'Mengukur…'}`
  }
  function emit(...event){
    if(event[0]==='round'||event[0]==='death')input.reset()
    if(event[0]==='round'){arena.reset(duel,mode);hud.reset(duel,mode)}
    hud.emit(...event)
    audio.emit(...event)
    arena.emit(...event)
  }
  function icons(){
    for(const button of all('[data-action="sound"]')){
      button.querySelector('use').setAttribute('href',settings.sound?'#speaker':'#silent')
      button.setAttribute('aria-pressed',settings.sound)
    }
    for(const button of all('[data-action="full"]')){
      button.hidden=!document.fullscreenEnabled
      button.querySelector('use').setAttribute('href',document.fullscreenElement?'#shrink':'#expand')
      button.setAttribute('aria-label',document.fullscreenElement?'Keluar layar penuh':'Layar penuh')
    }
    for(const key in settings){
      if(key==='quality')el(key).value=settings[key]
      else el(key).checked=settings[key]
    }
    el('music').disabled=!settings.sound
    el('stats').hidden=!settings.fps
    el('renderer').textContent=resolution()
  }
  function option(name,value){
    settings[name]=value
    if(name==='quality'){
      arena.quality()
      dirty=true
    }
    audio.levels()
    icons()
    if(name==='quality'||name==='fps')resetStats()
    try{localStorage.setItem('silvershard.options',JSON.stringify(settings))}catch{}
  }
  function closePanel(){
    sheets.length=0
    if(panel.open)panel.close()
    document.activeElement?.blur()
    previous=performance.now()
    resetStats()
  }
  function show(name){
    input.reset()
    if(name==='options')city.files()
    sheets.push(name)
    for(const sheet of panel.querySelectorAll('section'))sheet.hidden=sheet.id!==name+'Sheet'
    el('close').hidden=name==='result'
    el('renderer').textContent=resolution()
    panel.setAttribute('aria-label',el(name+'Sheet').querySelector('h2').textContent)
    if(!panel.open)panel.showModal()
    resetStats()
    panel.scrollTop=0
    const first=el(name+'Sheet').querySelector('select,button')
    first?.focus({preventScroll:true})
  }
  function back(){
    const name=sheets.pop()
    if(name==='result'){action('leave');return}
    if(sheets.length)show(sheets.pop())
    else closePanel()
  }
  function play(next,run=null){
    closePanel()
    input.reset()
    duel=new Duel(emit,run)
    mode=next
    arena.reset(duel,mode)
    hud.reset(duel,mode)
    el('city').hidden=mode!=='city'
    if(mode==='city'){
      el('city').scrollTop=0
      city.update()
      canvas.setAttribute('aria-label','Kota Lazuardi')
    }
    document.body.dataset.mode=mode
    if(mode==='duel'){
      hud.update(duel,0)
      audio.emit('round')
    }
    previous=performance.now()
  }
  function action(id){
    audio.unlock()
    if(id==='city')play('city')
    if(id==='embark'||id==='again'&&duel.run)play('duel',city.embark())
    else if(id==='again')play('duel')
    if(id==='leave')play(duel.run?'city':'menu')
    if(id==='menu')play('menu')
    if(id==='back')back()
    if(id==='sound')option('sound',!settings.sound)
    if(id==='fps')option('fps',!settings.fps)
    if(id==='full'&&document.fullscreenEnabled){
      const change=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
      change.catch(()=>{})
    }
    if(id!=='again'&&id!=='embark')audio.emit('button')
  }
  function shortcut(code,target){
    if(mode==='loading')return false
    if(code==='F3'){action('fps');return true}
    if(code==='KeyM'){action('sound');return true}
    if(code==='KeyF'){action('full');return true}
    if(panel.open){
      if(code==='Escape'||code==='KeyP'&&sheets.at(-1)==='pause'||code==='KeyH'&&sheets.at(-1)==='help'){
        action('back');return true
      }
      return false
    }
    if(code==='KeyH'){audio.unlock();show('help');return true}
    if(mode==='city'){
      if(code==='Escape'){action('menu');return true}
      if(code==='KeyI'){city.open('items');return true}
      if(code==='Enter'&&!target.matches('button')){action('embark');return true}
    }
    if(active()&&(code==='Escape'||code==='KeyP')){show('pause');return true}
    if(mode==='menu'&&(code==='Enter'||code==='Space')&&!target.matches('button')){
      action('again');return true
    }
    return false
  }
  el('start').onclick=()=>action('again')
  el('close').onclick=()=>action('back')
  for(const button of all('[data-action]'))button.onclick=()=>action(button.dataset.action)
  for(const button of all('[data-sheet]'))button.onclick=()=>{
    audio.unlock()
    audio.emit('button')
    show(button.dataset.sheet)
  }
  for(const key in settings)el(key).onchange=event=>{
    option(key,key==='quality'?event.target.value:event.target.checked)
    audio.emit('button')
  }
  panel.oncancel=event=>{event.preventDefault();action('back')}
  document.addEventListener('fullscreenchange',icons)
  window.addEventListener('resize',()=>{
    dirty=true
    el('renderer').textContent=resolution()
    resetStats()
  })
  function loseFocus(){
    input.reset()
    if(active())show('pause')
  }
  window.addEventListener('blur',loseFocus)
  document.addEventListener('visibilitychange',()=>{
    previous=performance.now()
    resetStats()
    if(document.hidden){loseFocus();audio.pause()}
  })
  document.addEventListener('pointerdown',audio.unlock)
  let crashed=false
  function render(){
    if(document.hidden||crashed)return
    const time=performance.now(),dt=Math.min(.1,Math.max(0,(time-previous)/1000))
    previous=time
    audio.tick(active())
    if(panel.open&&!dirty)return
    dirty=false
    try{
      const menu=mode!=='duel'
      let advanced=0
      if(!panel.open){
        if(menu){
          advanced=dt
          duel.hero.phase+=dt
          duel.enemy.phase+=dt
        }else advanced=duel.update(dt)
      }
      arena.draw(duel,dt,advanced,menu)
      if(!menu)hud.update(duel,advanced)
      if(duel.winner&&!panel.open){
        journey.claim(duel)
        hud.result(duel)
        show('result')
      }
      if(settings.fps&&!panel.open){
        if(!mark)mark=time
        else frames++
        if(frames&&time-mark>670){
          el('stats').textContent=`${resolution()} · ${Math.round(frames*1000/(time-mark))} FPS`
          mark=time;frames=0
        }
      }
    }catch(error){
      crashed=true
      engine.stopRenderLoop(render)
      failure(error)
    }
  }
  icons()
  engine.beginFrame()
  arena.draw(duel,0,0,true)
  engine.endFrame()
  loading('Menyiapkan jurus',.9)
  await Promise.all([scene.whenReadyAsync(),document.fonts.ready,hud.prepare(duel)])
  loading('Membuka Gerbang Fajar',1)
  await new Promise(requestAnimationFrame)
  canvas.setAttribute('data-renderer',arena.api)
  play('menu')
  engine.runRenderLoop(render)
}

main().catch(failure)
