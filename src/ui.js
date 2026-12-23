import {NavigatorMap} from './maps.js'
import {icon,climateIcons} from './icons.js'
import {roads,clamp,totalLength,distanceText,km,junction,formatTime,pathTo} from './roads.js'
import {challenges,climates} from './sim.js'
import {garage} from './cars.js'
import {gates,comboTime} from './arena.js'

const $=id=>document.getElementById(id)
const text=(el,val)=>{if(el.textContent!==String(val))el.textContent=val}
const pad=n=>String(n).padStart(2,'0')
const points=new Intl.NumberFormat('id-ID',{maximumFractionDigits:0})
const picture=(element,index)=>element.style.setProperty('--view',`${index/12*100}%`)
const controls = [
  ['W','Gas'],['S','Rem / mundur'],['A D','Belok'],['Shift','Nitro'],
  ['Spasi','Rem tangan'],['R','Pandu otomatis'],['Q E','Pilih cabang'],['H','Klakson'],
  ['M','Peta'],['B','Balap'],['C','Cuaca'],['F','Layar penuh'],
  ['V','Suara'],['Esc','Jeda / kembali'],['G','Garasi'],['T','Arena drift']
]
const actions={gas:['KeyW','ArrowUp'],brake:['KeyS','ArrowDown'],left:['KeyA','ArrowLeft'],right:['KeyD','ArrowRight'],hand:['Space'],boost:['ShiftLeft','ShiftRight']}
const codes = Object.fromEntries(Object.entries(actions).flatMap(([k,list])=>list.map(code=>[code,k])))

export class UI {
  constructor(drive,images,sound,renderer,redraw) {
    this.drive=drive
    this.sound=sound
    this.renderer=renderer
    this.redraw=redraw
    this.map=new NavigatorMap(drive,images.island,id=>this.setLocation(id))
    document.documentElement.style.setProperty('--views',`url("${images.views.src}")`)
    document.documentElement.style.setProperty('--fleet',`url("${images.garage.src}")`)
    this.menu=$('menu');this.result=$('result')
    this.keys=new Set()
    this.touch=new Map()
    this.lastMini=-1
    this.msgUntil=-1
    this.lastSpeed=-1
    this.buttons()
    this.weather()
    this.preferences()
    this.bindInputs()
    this.gauges()
  }
  get paused(){return this.menu.open||this.result.open}
  updateSound() {
    const mute=this.sound.muted||this.drive.prefs.volume===0
    $('sound').innerHTML=icon(mute?'mute':'sound')
    $('sound').setAttribute('aria-label',mute?'Aktifkan suara':'Bisukan suara')
  }
  buttons() {
    $('openMap').onclick=()=>this.open('map')
    $('openRace').onclick=()=>this.open('race')
    $('openGarage').onclick=()=>this.open('garage')
    $('carOptions').innerHTML=garage.map((car,i)=>`<button data-car="${i}" style="--slide:${i*50}%"><div class="carPhoto"></div>${car.name}</button>`).join('')
    for(const b of document.querySelectorAll('[data-car]'))b.onclick=()=>this.showCar(+b.dataset.car)
    $('chooseCar').onclick=()=>{
      this.drive.selectCar(this.selectedCar)
      this.close()
    }
    $('tryArena').onclick=()=>{
      this.drive.selectCar(this.selectedCar)
      this.enterArena()
    }
    $('startArena').onclick=$('resetArena').onclick=()=>this.enterArena()
    $('leaveArena').onclick=()=>this.leaveArena()
    $('mini').onclick=()=>this.open('map')
    $('settings').onclick=()=>this.open('prefs')
    $('weather').onclick=()=>this.cycle()
    $('full').onclick=()=>this.fullscreen()
    $('tryCruise').onclick=()=>this.automatic()
    $('sound').onclick=()=>{
      if(!this.drive.prefs.volume) {
        this.drive.setting('volume',55)
        this.sound.muted=false
      } else this.sound.muted=!this.sound.muted
      this.sound.start()
      this.updateSound()
    }
    this.updateSound()
    if(!document.fullscreenEnabled && !document.webkitFullscreenEnabled)$('full').hidden=true
    for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>this.open(b.dataset.tab)
    $('close').onclick=$('resume').onclick=()=>this.close()
    this.menu.oncancel=e=>{e.preventDefault();this.close()}
    this.result.oncancel=e=>{e.preventDefault();this.leaveRace()}
    this.menu.onclick=e=>{
      if(e.target!==this.menu)return
      const r=this.menu.getBoundingClientRect()
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)this.close()
    }
    $('places').innerHTML=roads.map(r=>`<option value="${r.id}">${r.name}</option>`).join('')
    $('places').onchange=e=>this.setLocation(+e.target.value)
    $('nextZone').onclick=()=>this.setLocation((this.map.selected+1)%roads.length)
    $('prevZone').onclick=()=>this.setLocation((this.map.selected+roads.length-1)%roads.length)
    $('jump').onclick=()=>{
      this.drive.reset(this.map.selected)
      this.fresh()
      this.notify('area',this.drive.road.name,this.drive.road.title)
    }
    $('navigate').onclick=()=>{
      const id=this.map.selected
      const pos=this.drive.roadPosition
      this.drive.navigate(pos.gps?.target===id?null:id)
      this.fresh()
    }
    $('turnLeft').onclick=()=>this.drive.choose(false)
    $('turnRight').onclick=()=>this.drive.choose(true)
    $('retry').onclick=()=>this.race(this.drive.run.index)
    $('explore').onclick=$('free').onclick=()=>this.leaveRace()
  }
  preferences() {
    const d=this.drive
    $('climates').innerHTML=climates.map((s,i)=>`<button data-sky="${i}">${icon(climateIcons[i])}${s}</button>`).join('')
    for(const b of document.querySelectorAll('[data-sky]'))b.onclick=()=>{
      d.setting('sky',+b.dataset.sky)
      this.weather()
      this.redraw()
    }
    $('quality').innerHTML=['Otomatis','Hemat','HD','Ultra'].map((s,i)=>`<button data-level="${i}">${s}</button>`).join('')
    for(const b of document.querySelectorAll('[data-level]'))b.onclick=()=>{
      d.setting('quality',+b.dataset.level)
      this.syncPrefs()
      this.redraw()
    }
    $('volume').oninput=e=>{
      this.sound.muted=false
      d.setting('volume',+e.target.value)
      $('volume').nextElementSibling.textContent=e.target.value+'%'
      this.updateSound()
    }
    const switches={traffic:'Lalu lintas',motion:'Efek gerak',guide:'Bantu kemudi',hud:'Tampilan info',cruise:'Pandu otomatis'}
    $('toggles').innerHTML=Object.entries(switches).map(([key,name])=>`<button class="switch" data-setting="${key}" role="switch">${name}<span class="toggle"></span></button>`).join('')
    for(const b of document.querySelectorAll('[data-setting]'))b.onclick=()=>{
      const key=b.dataset.setting
      if(key==='cruise') this.automatic()
      else d.setting(key,!d.prefs[key])
      this.syncPrefs()
      this.redraw()
    }
    $('controls').innerHTML=controls.map(([keys,title])=>`<div>${keys.split(' ').map(k=>`<kbd>${k}</kbd>`).join('')}${title}</div>`).join('')
    this.syncPrefs()
  }
  syncPrefs() {
    const d=this.drive
    this.weather()
    this.updateSound()
    for(const b of document.querySelectorAll('[data-level]')) {
      const active=+b.dataset.level===d.prefs.quality
      b.classList.toggle('on',active)
      b.setAttribute('aria-pressed',active)
    }
    const cpu=this.renderer.software
    $('qualityInfo').textContent=[
      'Resolusi menyesuaikan kecepatan perangkat. Pilih HD atau Ultra untuk ketajaman tetap.',
      'Jarak pandang lebih pendek dan lebih sedikit efek untuk perangkat ringan.',
      'Tekstur detail dan efek lengkap, resolusi hingga 1920 piksel.',
      cpu?'Detail tertinggi untuk mode CPU. Gunakan akselerasi grafis agar lebih lancar.':'Detail penuh hingga 3840 piksel. Direkomendasikan untuk GPU berkinerja tinggi.'
    ][d.prefs.quality]
    $('volume').value=d.prefs.volume
    $('volume').nextElementSibling.textContent=d.prefs.volume+'%'
    for(const b of document.querySelectorAll('[data-setting]')) {
      const k=b.dataset.setting,value=k==='cruise'?d.cruise:d.prefs[k]
      b.disabled=d.arena?['traffic','cruise','guide'].includes(k):!!d.run && (k==='traffic'||k==='cruise')
      b.setAttribute('aria-checked',String(!!value&&!b.disabled))
      b.querySelector('span').classList.toggle('on',value&&!b.disabled)
    }
    $('display').classList.toggle('immersive',!d.prefs.hud)
    const p=d.profile
    const items=[['Wilayah',`${p.visited.length} / ${roads.length}`],['Jarak tempuh',km(p.meters)],['Tercepat',p.top+' km/j'],['Salip bersih',p.overtakes]]
    $('records').innerHTML=items.map(([name,value])=>`<div><strong>${value}</strong><small>${name}</small></div>`).join('')
  }
  weather() {
    const sky=this.drive.sky
    $('weather').innerHTML=icon(climateIcons[sky])+`<span>${climates[sky]}</span>`
    $('weather').setAttribute('aria-label','Ganti cuaca: '+climates[sky])
    for(const btn of document.querySelectorAll('[data-sky]')) {
      const active=+btn.dataset.sky===sky
      btn.classList.toggle('on',active)
      btn.setAttribute('aria-pressed',active)
    }
  }
  cycle() {
    this.drive.setting('sky',(this.drive.sky+1)%climates.length)
    this.weather()
    this.redraw()
  }
  automatic() {
    if(this.drive.run||this.drive.arena)return
    this.sound.start()
    this.drive.toggleCruise()
    this.dismiss()
  }
  async fullscreen() {
    try {
      if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
      else {
        const e=document.documentElement
        await (e.requestFullscreen||e.webkitRequestFullscreen).call(e)
        if(matchMedia('(pointer:coarse)').matches)try{await screen.orientation.lock('landscape')}catch{}
      }
    } catch {this.notify('mode','Layar penuh tidak tersedia','Buka di tab browser')}
  }
  open(tab) {
    if(this.result.open)return
    this.release()
    this.sound.silence()
    if(!this.menu.open)this.menu.showModal()
    for(const btn of document.querySelectorAll('[data-tab]')) {
      const active=btn.dataset.tab===tab
      btn.classList.toggle('on',active)
      btn.setAttribute('aria-pressed',active)
      if(active)btn.focus({preventScroll:true})
      $(btn.dataset.tab+'Panel').hidden=!active
    }
    this.tab=tab
    if(tab==='map') {
      this.map.home()
      $('mapStats').textContent=`${km(totalLength)} jalan   /   ${roads.length} wilayah`
      const pos=this.drive.roadPosition
      this.setLocation(pos.gps?.target??pos.id)
    } else if(tab==='race')this.events()
    else if(tab==='garage')this.showCar(garage.indexOf(this.drive.car))
    else this.syncPrefs()
    this.drive.persist()
  }
  showCar(index) {
    const car=garage[index]
    this.selectedCar=index
    const current=car===this.drive.car
    const panel=$('garagePanel')
    panel.style.setProperty('--accent',car.accent)
    $('carPage').textContent=`${pad(index+1)} / ${pad(garage.length)}`
    $('carArt').style.setProperty('--slide',index*50+'%')
    $('carArt').setAttribute('aria-label',car.name)
    $('carType').textContent=car.style
    $('carName').textContent=car.name
    $('carEngine').textContent=car.engine+'　/　'+car.drive
    $('carInfo').textContent=car.desc
    const stats=[
      ['Puncak dengan nitro',Math.round(car.max*3.6)+' km/j',car.max/96],
      ['0–100 km/j',['2,8 dtk','2,3 dtk','3,0 dtk'][index],car.force/14.6],
      ['Cengkeraman',car.grip>1?'Tinggi':car.grip===1?'Seimbang':'Sport',car.grip/1.26]
    ]
    $('carStats').innerHTML=stats.map(([name,val,fraction])=>`<div><dt>${name}</dt><dd>${val}</dd><span style="--fill:${fraction*100}%"></span></div>`).join('')
    for(const b of document.querySelectorAll('[data-car]'))b.setAttribute('aria-pressed',+b.dataset.car===index)
    const locked=!!this.drive.run
    $('chooseCar').disabled=locked&&!current
    $('chooseCar').innerHTML=locked&&!current?'Terkunci saat balapan':`${current?'Kembali ke kokpit':'Pakai mobil'}${icon('right')}`
    $('tryArena').hidden=locked
    $('tryArena').innerHTML=icon('flag')+(this.drive.arena?'Ulangi arena drift':'Coba di arena drift')
    panel.scrollTop=0
  }
  close() {
    if(this.menu.open)this.menu.close()
    if(this.result.open)this.result.close()
    this.release()
    this.redraw()
    if(document.activeElement instanceof HTMLElement)document.activeElement.blur()
  }
  setLocation(id) {
    const d=this.drive,r=roads[id]
    const pos=d.roadPosition
    this.map.focus(id)
    $('places').value=id
    picture($('placeImage'),id)
    $('placeId').textContent=`${pad(id+1)} / ${r.title}`
    $('placeAbout').textContent=r.about
    const route=pathTo(pos.id,pos.s,id)
    const at=route.distance<2
    const info=[['Panjang ruas',km(r.length)],['Jarak berkendara',at?'Di sini':distanceText(route.distance)],['Rekor radar',d.profile.radar[id]?d.profile.radar[id]+' km/j':'Belum tercatat']]
    $('details').innerHTML=info.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')
    $('navigate').disabled=at
    $('navigate').querySelector('span').textContent=pos.gps?.target===id?'Batalkan panduan':'Pandu ke sini'
    $('mapWarning').hidden=!d.run&&!d.arena
    $('mapWarning').textContent=d.arena?'Peta menunjukkan posisi sebelum masuk arena. Memilih tujuan akan mengakhiri sesi drift.':'Berpindah atau memilih tujuan akan menghentikan balapan.'
  }
  events() {
    $('free').hidden=!this.drive.run
    $('races').innerHTML=challenges.map((r,i)=>{
      const rec=this.drive.profile.records[i]
      return `<article class="challenge">
        <div class="photo" style="--view:${[5,4,11,2,12][i]/12*100}%"><b class="tag">${r.type}　/　${km(r.length)}</b></div>
        <div class="body"><small>${climates[r.sky]}　·　${rec?'Rekor '+formatTime(rec):'Belum ada rekor'}</small>
        <h2>${r.name}</h2><p>${r.about}</p><button class="cta" data-race="${i}" aria-label="Mulai ${r.name}">${icon('flag')}Mulai balapan</button></div></article>`
    }).join('')
    for(const b of document.querySelectorAll('[data-race]'))b.onclick=()=>this.race(+b.dataset.race)
  }
  race(index) {
    this.sound.start()
    this.drive.start(index)
    this.dismiss()
    this.fresh()
    this.sound.trigger('tone',false)
  }
  enterArena() {
    if(this.drive.run)return
    this.sound.start()
    this.drive.enterArena()
    this.dismiss()
    this.fresh()
  }
  leaveArena() {
    this.drive.leaveArena()
    this.fresh()
  }
  fresh() {
    $('display').classList.toggle('inArena',!!this.drive.arena)
    this.weather()
    this.close()
    this.lastMini=-1
    this.msgUntil=-1
    this.gauges()
  }
  leaveRace() {
    const d=this.drive
    d.run=null
    d.finished=false
    d.running=false
    d.v=0
    d.spawnCars()
    this.fresh()
  }
  finish() {
    const run=this.drive.run
    $('finishTitle').textContent=`${run.event.name}   /   ${km(run.event.length)}`
    $('verdict').textContent=run.won?'Menang!':run.event.duel?'Rival finis dahulu':'Target terlewat'
    $('finalTime').textContent=formatTime(run.finalTime)
    const note=run.best?'Rekor baru!':`Rekor ${formatTime(this.drive.profile.records[run.index])}`
    $('resultInfo').textContent=`${note}　·　${run.penalty?`Penalti +${run.penalty} detik`:'Tanpa penalti'}`
    picture($('finishImage'),[5,4,11,2,12][run.index])
    this.release()
    this.result.showModal()
  }
  notify(type,main,sub) {
    this.sound.trigger(type,main)
    if(type==='tone')return
    if(type==='finish')return this.finish()
    this.msgUntil=this.drive.elapsed+(type==='area'?3:2.05)
    const notice=$('notice')
    notice.dataset.kind=type
    notice.querySelector('i').innerHTML=icon(({area:'pin',pass:'bolt',route:'route',radar:'target',mode:'car',impact:'car'})[type]||'pin')
    text(notice.querySelector('strong'),main)
    text(notice.querySelector('small'),sub??'')
  }
  arenaGauges(a) {
    text($('gateLabel'),`Gerbang ${a.passed%gates.length+1}/${gates.length}`)
    text($('gateDistance'),distanceText(a.distance))
    $('gateArrow').style.transform=`rotate(${a.direction}rad)`
    text($('arenaScore'),points.format(Math.floor(a.points)))
    text($('combo'),'×'+a.multiplier)
    $('chain').style.transform=`scaleX(${a.chain/comboTime})`
    text($('zone'),'Rekor '+points.format(this.drive.profile.bestArena))
    text($('street'),`Putaran ${pad(1+Math.floor(a.passed/gates.length))}`)
    $('arenaTip').hidden=this.drive.running
  }
  gauges() {
    const d=this.drive,r=d.run
    if(d.arena)this.arenaGauges(d.arena)
    else {
      text($('zone'),d.road.name)
      text($('street'),d.road.title)
    }
    text($('mode'),d.arena?'Arena Senja':r?r.event.type:d.cruise?'Pandu otomatis':d.gps?'Navigasi':'Jelajah bebas')
    const speed=Math.round(Math.abs(d.v)*3.6)
    if(this.lastSpeed!==speed){
      const n=String(speed)
      $('speed').innerHTML=`<span>${'0'.repeat(Math.max(0,3-n.length))}</span>${n}`
      this.lastSpeed=speed
    }
    text($('gear'),d.v<-.15?'R':d.gear||1)
    $('charge').style.transform=`scaleX(${d.nitro})`
    $('charge').parentElement.parentElement.style.color=d.boosting?'#6feeff':''
    const rev=d.rpm/9000
    if(this.lastRev==null || Math.abs(this.lastRev-rev)>.005) {
      this.lastRev=rev
      const c=$('tach').getContext('2d')
      c.clearRect(0,0,600,210)
      for (let i=0;i<30;i++){
        const t=i/30
        c.save()
        c.translate(32+t*549,191-Math.sin(t*1.93)*112)
        c.rotate(-.4*Math.cos(t*1.93)+.24)
        c.fillStyle=i>=26?(t<rev?'#ff5f44':'#ff795894'):t<rev?'#d6ff48':'#ffffff61'
        c.fillRect(-6,i%3===0?-32:-22,12,i%3===0?40:30)
        c.restore()
      }
    }
    if(d.elapsed-this.lastMini>.085 || this.lastId!==d.id || this.lastRoute!==d.next) {
      this.map.radar();this.lastMini=d.elapsed;this.lastId=d.id;this.lastRoute=d.next
    }
    $('countdown').hidden=!r || r.time>.73
    if(r)text($('countdown'),r.countdown>0?Math.ceil(r.countdown):'GAS!')
    const fork=d.toFork<=550
    if(fork){
      const alt=junction(d.id)
      text($('forkText'),`Percabangan  ·  ${Math.ceil(d.toFork)} m`)
      for(const [button,key,id] of [['turnLeft','Q',d.road.to],['turnRight','E',alt]]) {
        const el=$(button)
        if(el.dataset.route!==String(id)){
          el.dataset.route=id
          el.innerHTML=`<kbd>${key}</kbd>${roads[id].name}`
        }
        el.classList.toggle('on',d.next===id)
      }
    }
    $('fork').hidden=!fork
    $('notice').hidden=d.elapsed>this.msgUntil || fork || (r&&r.time<1)
    const gps=d.gps
    $('direction').hidden=!r&&(!gps||fork)
    if(r || gps){
      const title=r?r.event.name+(r.event.duel?' · '+(r.distance>r.rival?'1 / 2':'2 / 2'):''):roads[gps.target].name
      const left=r?Math.max(0,r.event.length-r.distance):gps.distance
      text($('eventTitle'),title)
      text($('guide'),r?`${formatTime(r.time+r.penalty)}   /   ${distanceText(left)}`:`${distanceText(left)}   ·   ${gps.edges.length===1?'Lurus':roads[d.next].name}`)
      if(gps && !gps.total)gps.total=gps.distance
      $('progress').style.transform=`scaleX(${clamp(1-left/(r?r.event.length:gps.total))})`
    }
  }
  dismiss() {
    $('hint').classList.add('hide')
    $('hint').inert=true
  }
  release() {
    this.keys.clear()
    this.touch.clear()
    document.querySelectorAll('[data-key].held').forEach(el=>el.classList.remove('held'))
  }
  bindInputs() {
    window.addEventListener('keydown',e=>{
      if(e.metaKey||e.altKey||e.ctrlKey)return
      const k=e.code
      if(this.result.open)return
      if(k==='Escape' || k==='KeyP'){
        e.preventDefault()
        if(!e.repeat)this.menu.open?this.close():this.open('prefs')
        return
      }
      if(this.menu.open && this.tab==='garage' && (k==='ArrowLeft'||k==='ArrowRight')){
        e.preventDefault()
        this.showCar((this.selectedCar+garage.length+(k==='ArrowLeft'?-1:1))%garage.length)
        document.querySelector(`[data-car="${this.selectedCar}"]`).focus({preventScroll:true})
        return
      }
      if(k==='KeyT' && (!this.menu.open || this.tab==='garage')){
        if(e.repeat||this.drive.run)return
        if(this.drive.arena)this.leaveArena()
        else if(this.menu.open)$('tryArena').click()
        else this.enterArena()
        return
      }
      if(k==='KeyM'||k==='KeyB'||k==='KeyG'){
        if(e.repeat)return
        e.preventDefault()
        const tab=k==='KeyM'?'map':k==='KeyB'?'race':'garage'
        this.menu.open&&this.tab===tab?this.close():this.open(tab)
        return
      }
      if(this.paused)return
      if(codes[k]){
        e.preventDefault()
        if(e.repeat)return
        this.dismiss();this.sound.start();this.keys.add(k)
        return
      }
      if(e.repeat)return
      const shortcuts={
        KeyQ:()=>this.drive.choose(false),KeyE:()=>this.drive.choose(true),
        KeyV:()=>$('sound').click(),KeyR:()=>this.automatic(),KeyF:()=>this.fullscreen(),
        KeyH:()=>{this.sound.start();this.sound.trigger('horn')},KeyC:()=>this.cycle()
      }
      shortcuts[k]?.()
    })
    window.addEventListener('keyup',e=>this.keys.delete(e.code))
    window.addEventListener('blur',()=>this.release())
    document.addEventListener('visibilitychange',()=>{
      if(!document.hidden)return
      this.release();this.drive.persist();this.sound.silence()
      if((this.drive.running||this.drive.run)&&!this.paused)this.open('prefs')
    })
    window.addEventListener('pagehide',()=>this.drive.persist())
    for(const b of document.querySelectorAll('[data-key]')) {
      b.onpointerdown=e=>{
        e.preventDefault()
        b.setPointerCapture(e.pointerId)
        this.touch.set(e.pointerId,b.dataset.key)
        this.dismiss();this.sound.start();b.classList.add('held')
      }
      b.onpointercancel=b.onlostpointercapture=b.onpointerup=e=>{
        this.touch.delete(e.pointerId)
        if(!Array.from(this.touch.values()).includes(b.dataset.key))b.classList.remove('held')
      }
      b.oncontextmenu=e=>e.preventDefault()
    }
  }
  input() {
    const pressed=name=>actions[name].some(code=>this.keys.has(code)) || Array.from(this.touch.values()).includes(name)
    let pad=null
    if(!this.noPad)try{pad=navigator.getGamepads?.()[0]}catch{this.noPad=true}
    const button=i=>pad?.buttons[i]?.value||0
    const stick=pad?.axes[0]??0
    if(button(3) && !this.yHeld && !this.result.open) {
      this.menu.open?this.close():this.open('map')
    }
    this.yHeld=!!button(3)
    if(pad&&(button(7)||button(6)||Math.abs(stick)>.25)) {
      this.sound.start()
      this.dismiss()
    }
    return {
      gas:Math.max(+(pressed('gas')||Array.from(this.touch.values()).includes('boost')),button(7)),
      brake:Math.max(+pressed('brake'),button(6)),
      hand:pressed('hand')||button(1),
      steer:clamp(+pressed('right')-pressed('left')+(Math.abs(stick)>.125?stick:0),-1,1),
      boost:pressed('boost')||button(0)
    }
  }
}
