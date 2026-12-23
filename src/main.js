import {Drive} from './sim.js'
import {Scene,camera} from './scene.js'
import {makeBoards} from './boards.js'
import {Renderer} from './webgl.js'
import {CpuRenderer} from './cpu.js'
import {Cockpit} from './cockpit.js'
import {Sound} from './audio.js'
import {UI} from './ui.js'
import {addIcons} from './icons.js'
import {clamp} from './roads.js'
import {decodeModels} from './models.js'

const $=id=>document.getElementById(id)
const progress=n=>$('loaded').style.width=n+'%'
const sound=new Sound()
const scene=new Scene()
let ui
const drive=new Drive((...event)=>ui?.notify(...event))
const images={}
let renderer,cockpit
let refresh=true,dirty=true,paused=false,last=0,count=0,frameSum=0,nextSave=10
let scale=1,oldSpeed=0,previousSky=-1,lastSweep=-1,previousPos=null,updateAt=0
const params=new URLSearchParams(location.search)
const redraw=()=>{refresh=dirty=true;scale=1}

function failure(error) {
  console.error(error)
  $('loading').hidden=false
  $('loading').classList.remove('done')
  $('loadingText').textContent='Game tidak dapat dimuat. Coba buka dengan versi terbaru Chrome, Edge, atau Safari.'
  $('reload').hidden=false
  $('reload').onclick=()=>location.reload()
}

async function binary(src) {
  if(src.startsWith('data:'))return Uint8Array.from(atob(src.split(',')[1]),s=>s.charCodeAt(0)).buffer
  const response=await fetch(src)
  if(!response.ok)throw Error('Aset tidak dapat dimuat')
  return response.arrayBuffer()
}

async function cpu(canvas) {
  const module=await WebAssembly.compile(await binary(window.NUSA_ASSETS.raster))
  return new CpuRenderer(canvas,scene,images,module)
}

function replace(canvas) {
  const c=document.createElement('canvas')
  c.id=canvas.id
  canvas.replaceWith(c)
  return c
}

async function chooseRenderer() {
  let canvas=$('scenery')
  let gl
  try {gl=canvas.getContext('webgl2',{antialias:false,alpha:false,depth:false,stencil:false,powerPreference:'high-performance'})} catch {}
  const ext=gl?.getExtension('WEBGL_debug_renderer_info')
  const soft=!!ext && /swiftshader|llvmpipe|software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
  if (!gl || (soft && !params.has('gpu')) || params.has('cpu')) {
    try {
      if(gl)canvas=replace(canvas)
      return await cpu(canvas)
    } catch(error) {
      if(!gl)throw error
      console.warn('Mode CPU tidak tersedia',error)
      canvas=replace(canvas)
    }
  }
  try {
    const hardware=new Renderer(canvas,scene,images)
    canvas.addEventListener('webglcontextlost',async e=>{
      e.preventDefault()
      sound.silence()
      if(ui && !ui.paused)ui.open('prefs')
      try {
        renderer=await cpu(replace(canvas))
        ui.renderer=renderer
        redraw()
      }catch(error){failure(error)}
    },{once:true})
    return hardware
  } catch(error) {
    console.warn('Beralih ke mode CPU',error)
    return await cpu(replace(canvas))
  }
}

function resolution(moving) {
  const q=drive.prefs.quality,soft=renderer.software
  const c=renderer.canvas
  const aspect=innerWidth/innerHeight
  const native=innerWidth*Math.min(devicePixelRatio,3)
  const limit=[soft?(moving?923:1960):2840,soft?780:1230,1920,soft?2560:3840][q]
  const cap=Math.min(limit,Math.sqrt((soft?3400000:8800000)*aspect/.8))
  const target=q>=2?Math.min(cap,Math.max(native,limit*.84)):Math.min(cap,native)
  const w=Math.max(2,Math.floor(target*(q===0&&moving?scale:1)/2)*2)
  const h=Math.max(2,Math.floor(w/aspect*.8/2)*2)
  if(c.width!==w || c.height!==h){
    c.width=w;c.height=h;dirty=true
  }
  return q!==1 && (!soft || !moving || q>1)
}

function render(now,dt) {
  const c=camera(drive,innerWidth/innerHeight)
  const fx=cockpit.effects(drive)
  const moving=drive.running || !!drive.run || fx.wet>.1
  const change=drive.s!==previousPos || drive.v!==oldSpeed || drive.sky!==previousSky
  if(!change && !refresh && !moving && drive.sky!==4) {
    if(drive.id===9 || drive.id===10)cockpit.window(drive,fx)
    ui.gauges()
    return
  }
  if(!change && !refresh && !drive.running && !drive.run && now-lastSweep<(fx.wet>.1?44:160))return
  if(drive.prefs.quality===0 && moving && dt>0 && !refresh) {
    frameSum+=dt
    if(++count>=28) {
      const mean=frameSum/count
      if(mean>.041)scale=Math.max(.66,scale-.09)
      else if(mean<.024)scale=Math.min(1,scale+.06)
      count=0;frameSum=0
    }
  }
  const detail=resolution(moving)
  const rebuild=dirty || change || drive.running || drive.sky===4 || detail!==scene.detail
  if(rebuild)scene.rebuild(drive,c,detail)
  renderer.render(drive,c,fx,detail,rebuild)
  cockpit.paint(drive,fx)
  ui.gauges()
  refresh=dirty=false
  previousSky=drive.sky;previousPos=drive.s;oldSpeed=drive.v
  lastSweep=now
}
function loop(now) {
  const controls=ui.input()
  const dt=last?Math.min(.24,(now-last)/1000):0
  last=now
  if(!ui.paused) {
    let remain=paused?0:dt
    while(remain>0 && !ui.paused) {
      const sub=Math.min(remain,1/90)
      drive.tick(sub,controls)
      remain-=sub
    }
    if(drive.elapsed>nextSave) {
      if(drive.running)drive.persist()
      nextSave=drive.elapsed+12
    }
    render(now,dt)
  } else if(refresh)render(now,0)
  if(now>updateAt || paused!==ui.paused) {
    sound.update(drive,ui.paused)
    updateAt=now+19
  }
  paused=ui.paused
  requestAnimationFrame(loop)
}
async function init() {
  addIcons()
  progress(4)
  let loaded=0
  const {raster,nusa,...assets}=window.NUSA_ASSETS
  const files=Object.entries(assets)
  await Promise.all([
    binary(nusa).then(bytes=>{scene.models=decodeModels(bytes)}),
    ...files.map(async ([key,src])=>{
      const img=images[key]=new Image()
      img.src=src
      await img.decode()
      progress(6+(++loaded/files.length)*58)
    }),
    ...['600 24px Barlow','800 24px Condensed','italic 900 24px Race','italic 800 24px Digits'].map(f=>document.fonts.load(f))
  ])
  images.boards=makeBoards(scene.boards)
  $('loadingText').textContent='Menyiapkan kokpit dan jalan…'
  progress(72)
  renderer=await chooseRenderer()
  progress(88)
  cockpit=new Cockpit(images)
  ui=new UI(drive,images,sound,renderer,redraw)
  window.addEventListener('resize',()=>{
    cockpit.resize()
    if(ui.menu.open && ui.tab==='map')ui.map.draw()
    redraw()
  })
  if (__TEST__) window.nusa={drive,ui,renderer,scene,cockpit,sound,redraw}
  render(performance.now(),0)
  progress(100)
  requestAnimationFrame(()=>{
    $('loading').classList.add('done')
    setTimeout(()=>$('loading').hidden=true,360)
    requestAnimationFrame(loop)
  })
}
init().catch(failure)
