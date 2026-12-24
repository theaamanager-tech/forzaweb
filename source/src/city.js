import {chapters} from './forest-stage/chapters.js'
import {difficulties,expedition,readProfile,route} from './game/journey.js'
import {catalog,combatStats,itemName,levelOf,levelThresholds,pathName,paths,training} from './game/progress.js'

const el=id=>document.getElementById(id)
const format=n=>n.toLocaleString('id-ID')
const icon=id=>`<svg aria-hidden="true"><use href="#${id}"/></svg>`
const slots={weapon:'Senjata',armor:'Zirah',charm:'Jimat'}
const art={weapon:'blade',armor:'crest',charm:'crystal-mark'}
const labels={power:'Serangan',regen:'Regen MP',hp:'HP',crit:'Kritis'}
const names={items:'Inventaris',forge:'Tempa',paths:'Jalur Arka'}
const bonus=stats=>Object.entries(stats).map(([key,n])=>`${labels[key]} ${n>0?'+':''}${n}${key==='hp'?'':'%'}`).join(' · ')||'Perlengkapan awal'
const itemButton=(task,id,title,disabled=false)=>`<button data-task="${task}" data-id="${id}" ${disabled?'disabled':''}>${title}</button>`

export function portrait(asset){
  return `./assets/${asset==='beast'?'sunwarden':asset}.webp`
}

function characterFiles(journey,show,back,update){
  const file=el('profileFile'),notice=el('fileNotice')
  const describe=p=>`Lv. ${levelOf(p.xp)} · ${format(p.xp)} XP · ${format(p.coins)} koin`
  let pending
  el('exportHero').onclick=()=>{
    const link=document.createElement('a')
    const data=new Blob([JSON.stringify(journey.profile,null,2)],{type:'application/json'})
    link.href=URL.createObjectURL(data)
    link.download='silvershard-arka.json'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),30000)
    notice.textContent='Simpan silvershard-arka.json untuk dimainkan di perangkat lain.'
  }
  el('importHero').onclick=()=>file.click()
  file.onchange=async()=>{
    const input=file.files[0]
    file.value=''
    if(!input)return
    pending=null
    try{
      if(input.size>16384)throw Error()
      const raw=await input.text()
      const profile=readProfile(raw)
      if(!el('panel').open||el('optionsSheet').hidden)return
      pending=raw
      el('compareProfiles').textContent=`Sekarang: ${describe(journey.profile)}\nBerkas: ${describe(profile)}`
      show('import')
    }catch{notice.textContent='Berkas karakter tidak valid. Progres tidak berubah.'}
  }
  el('replaceHero').onclick=()=>{
    if(!pending)return
    journey.restore(pending)
    update()
    back()
    notice.textContent=journey.saved?'Karakter berhasil diimpor.':'Karakter diimpor hanya untuk tab ini. Simpan berkasmu.'
  }
  return ()=>{
    pending=null
    notice.textContent=`Petualangan · ${describe(journey.profile)}`
  }
}

export function createCity(journey,show,back,sound){
  let difficulty='normal',station
  const list=el('stationList')
  el('itinerary').innerHTML=route.map(room=>`<li>
    <img src="${portrait(room.asset)}" alt="${room.name}"><span>${chapters[room.zone].name}</span></li>`).join('')
  const selector=el('difficulty')
  selector.innerHTML=Object.entries(difficulties).map(([id,rules])=>
    `<button data-difficulty="${id}">${rules.name}</button>`).join('')
  function select(id){
    difficulty=id
    for(const button of selector.children)button.setAttribute('aria-pressed',button.dataset.difficulty===id)
    const advice={
      normal:'Tiga penjaga, satu nyawa. Pulihkan 30% HP tiap pergantian arena.',
      hard:'Musuh lebih cepat dan kuat. Rebut Zirah Senja serta Inti Pijar.',
      challenge:'Serangan mematikan. Taklukkan Sunwarden untuk Bintang Jatuh.'
    }
    el('challenge').textContent=advice[id]
  }
  selector.onclick=event=>{
    const id=event.target.dataset.difficulty
    if(id){select(id);sound()}
  }
  select(difficulty)

  function update(){
    const p=journey.profile,level=levelOf(p.xp),stats=combatStats(p)
    const from=levelThresholds[level-1],next=levelThresholds[level]
    el('level').textContent=`Lv. ${level}`
    el('coins').textContent=format(p.coins)
    el('xp').textContent=next?`${format(p.xp-from)} / ${next-from} XP`:'Level maks.'
    el('xpFill').style.width=(next?100*(p.xp-from)/(next-from):100)+'%'
    el('discipline').textContent=`${pathName(p.path)} · ${p.ranks[p.path]}/3`
    el('bonuses').textContent=`${format(stats.maxHp)} HP  ·  Serangan ${Math.round(stats.power*100)}%  ·  Regen MP ${Math.round(stats.regen*100)}%  ·  Kritis ${Math.round(stats.crit*100)}%`
    el('bestRun').textContent=p.clears?`${p.clears} kali tuntas   ·   Rekor ${format(p.bestMs/1000)} dtk`:'Hadiah: XP, koin, bahan, dan perlengkapan'
    el('questText').textContent=[
      'Nara menantimu. Terima misi sebelum berangkat.',
      'Kalahkan Sunwarden di Menara Fajar.',
      'Sunwarden takluk. Ambil jimat, 75 XP, dan 100 koin.',
      'Misi tuntas. Segel Nara ada di inventaris.'
    ][p.quest]
    const quest=el('questAct')
    quest.textContent=['Terima','Aktif','Klaim','Selesai'][p.quest]
    quest.disabled=p.quest===1||p.quest===3
    el('memoryOnly').hidden=journey.saved
  }
  function row(item,detail,button){
    return `<article class="entry" data-tier="${item.rarity}">
      <div class="slot">${icon(art[item.kind])}</div>
      <div><small>${slots[item.kind]} · ${item.rarity}</small><h3>${item.name}</h3><p>${bonus(item.bonus)}</p><p class="lore">${detail}</p></div>
      ${button}</article>`
  }
  function renderStation(){
    const p=journey.profile
    el('stationTitle').textContent=names[station]
    el('funds').innerHTML=`<span>${icon('coin')} ${format(p.coins)} koin</span>`+catalog.filter(i=>i.kind==='material')
      .map(i=>`<span>${i.name} ×${p.items[i.id]||0}</span>`).join('')
    let entries=''
    if(station==='items'){
      for(const item of catalog){
        if(item.kind==='material'||!p.items[item.id])continue
        const used=p.gear[item.kind]===item.id
        entries+=row(item,item.lore,itemButton('equip',item.id,used?'Dipakai':'Pakai',used))
      }
    }else if(station==='forge'){
      for(const item of catalog.filter(i=>i.recipe)){
        const owned=!!p.items[item.id]
        const {coins,materials}=item.recipe
        const resources=Object.entries(materials).map(([id,n])=>`${itemName(id)} ×${n}`)
        const detail=`${coins} koin · ${resources.join(' · ')}`
        entries+=row(item,detail,itemButton('forge',item.id,owned?'Dimiliki':'Tempa',owned))
      }
    }else{
      for(const path of paths){
        const rank=p.ranks[path.id],cost=training[rank],chosen=p.path===path.id
        const node=path.nodes[rank]
        const details=node?`${node.name} · ${bonus(node.bonus)}`:'Semua keahlian dikuasai'
        const button=chosen?itemButton('rank',path.id,cost?'Latih':'Maks.',!cost):itemButton('path',path.id,'Aktifkan')
        entries+=`<article class="entry${chosen?' selected':''}">
          <div class="slot">${icon({surya:'star',arus:'crystal-mark',astral:'crest'}[path.id])}</div>
          <div><small>${chosen?'Aktif · ':''}${path.focus} · ${rank}/3</small><h3>${path.name}</h3><p>${details}</p>
          <p class="lore">${cost?`Syarat latihan: Lv. ${cost.level} · ${cost.coins} koin`:'Peringkat tertinggi'}</p></div>${button}</article>`
      }
    }
    list.innerHTML=entries
  }
  function open(key){
    station=key
    renderStation()
    el('stationNotice').textContent=key==='paths'?'Beralih jalur tidak menghapus peringkat. Hanya bonus jalur aktif yang berlaku.':''
    show('station')
  }
  for(const button of document.querySelectorAll('[data-station]'))button.onclick=()=>{
    sound()
    open(button.dataset.station)
  }
  el('questAct').onclick=()=>{
    journey.change('quest','segel')
    sound()
    update()
  }
  list.onclick=event=>{
    const button=event.target.closest('[data-task]')
    if(!button||button.disabled)return
    const {task,id}=button.dataset,notice=el('stationNotice')
    sound()
    try{
      journey.change(task,id)
      const message={equip:'dipakai',forge:'berhasil ditempa. Pakai di inventaris',path:'aktif',rank:'naik peringkat'}
      const what=['path','rank'].includes(task)?pathName(id):itemName(id)
      notice.textContent=`${what} ${message[task]}.`
      update()
      renderStation()
      const next=list.querySelector(`[data-id="${id}"]`)
      if(!next.disabled)next.focus({preventScroll:true})
    }catch(error){notice.textContent=error.message}
  }
  const files=characterFiles(journey,show,back,update)
  return {update,open,files,embark:()=>expedition(journey.profile,difficulty)}
}
