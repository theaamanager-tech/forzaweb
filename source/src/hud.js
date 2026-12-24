import {abilities} from './duel.js'
import {chapters} from './forest-stage/chapters.js'
import {portrait} from './city.js'
import {difficulties} from './game/journey.js'
import {itemName} from './game/progress.js'

const el=id=>document.getElementById(id)
const fmt=new Intl.NumberFormat('id-ID')
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b))
function setText(node,value){
  const text=String(value)
  if(node.textContent!==text)node.textContent=text
}
function meter(gauge){
  const label=gauge.querySelector('span')
  let previous,limit
  return (raw,max)=>{
    const value=Math.floor(raw)
    if(previous===value&&limit===max)return
    previous=value;limit=max
    gauge.style.setProperty('--value',value/max)
    setText(label,`${fmt.format(value)} / ${fmt.format(max)}`)
  }
}

export function createHud(arena){
  const hp=meter(el('hero').querySelector('.life'))
  const mp=meter(el('hero').querySelector('.mana'))
  const enemy=meter(el('beast').querySelector('.life'))
  const combo=el('combo'),warning=el('warn'),toast=el('toast'),banner=el('banner')
  const cutin=el('cutin'),hurt=el('pain'),damage=el('damage')
  const slots=abilities.map((skill,i)=>{
    const {key,id,name,cost,cd,tip}=skill
    const price=cost?`${cost} MP · ${cd.toLocaleString('id-ID')} dtk`:'Tanpa mana'
    const icon=`<img draggable="false" alt="" src="./assets/art${i}.webp">`
    const button=document.createElement('button')
    button.className='skill'
    button.setAttribute('aria-label',name+' ('+key+')')
    button.dataset.input=id
    button.innerHTML=`${icon}<span class="timer" hidden></span><kbd>${key}</kbd>
      <span class="tip"><strong>${name}</strong><small>${price}</small>${tip}</span>`
    el('skills').append(button)
    el('reference').insertAdjacentHTML('beforeend',
      `<article>${icon}<div><strong>${name}</strong><span>${price}</span><p>${tip}</p></div><kbd>${key}</kbd></article>`)
    return {skill,button,timer:button.querySelector('.timer')}
  })
  let toastTime=0,lastCombo=0,lastScore='',stamp=0
  const numbers=[]
  function message(text){
    toast.textContent=text
    toast.hidden=false
    toastTime=1.04
  }
  function number(amount,style){
    const node=document.createElement('div')
    node.className='damage'+style
    node.textContent=fmt.format(amount)
    damage.append(node)
    return node
  }
  function emit(event,skill,x,y,dir,amount,critical){
    if(event==='wait')message('Jurus belum siap')
    if(event==='dry')message('Mana tidak cukup')
    if(event==='ground')message('Gunakan setelah mendarat')
    if(event==='evade')message('Hindaran sempurna'+(amount?`  ·  +${amount} MP`:''))
    if(event!=='hit')return
    const last=numbers.at(-1)
    if(skill==='wave'&&last?.skill==='heavy'&&last.t<.22){
      last.node.textContent=fmt.format(last.amount+amount)
      last.t=0
      return
    }
    const node=number(amount,skill==='beast'?' hurt':amount>=1000?' strong':'')
    if(critical)node.classList.add('crit')
    numbers.push({node,skill,amount,x,y:y+.67,dir,t:0,shift:(stamp++%3-1)*.21})
  }
  function reset(duel,mode){
    damage.replaceChildren()
    numbers.length=0;lastCombo=0;toastTime=0;lastScore=''
    toast.hidden=combo.hidden=warning.hidden=banner.hidden=cutin.hidden=true
    hurt.style.opacity=0
    const room=duel.room
    const run=!!room
    el('hud').classList.toggle('journey',run)
    el('roundLabel').textContent=run?'Ruang':'Ronde'
    el('roomName').hidden=!run
    if(run)el('roomName').textContent=chapters[room.zone].name
    el('enemyName').textContent=room?.name??'Sunwarden'
    const image=el('beast').querySelector('img'),src=portrait(room?.asset??'beast')
    if(image.getAttribute('src')!==src)image.src=src
    const marks=el('hero').querySelector('.wins')
    marks.replaceChildren(...Array.from({length:duel.run?.rooms.length??2},()=>document.createElement('i')))
    const quest='Kalahkan tiga penjaga tanpa tumbang. Setiap ruang baru memulihkan 30% HP dan 40 MP.'
    const classic='Menangkan dua ronde. Saat tanah memerah, hindari cakar Sunwarden dengan melompat atau mundur.'
    const intro='Petualangan: terima misi Nara di Lazuardi, lalu taklukkan tiga penjaga. Duel: menangkan dua ronde melawan Sunwarden.'
    const goal=mode==='city'?`Terima misi Nara sebelum masuk dungeon. ${quest}`:run?quest:classic
    el('goal').textContent=mode==='menu'?intro:goal
    el('hud').setAttribute('aria-label',run?'Petualangan':'Duel')
    el('pausePlace').textContent=run?chapters[room.zone].name:'Gerbang Fajar'
    el('pauseTitle').textContent=run?'Dungeon Dijeda':'Duel Dijeda'
    el('restart').textContent=run?'Ulangi Dungeon':'Ulangi Duel'
    el('leave').textContent=el('returnText').textContent=run?'Kembali ke Kota':'Menu Utama'
    el('arena').setAttribute('aria-label',run?`Arena 3D ${chapters[room.zone].name}`:'Arena 3D Gerbang Fajar')
  }
  function position(node,x,y,dx,dy,scale=1){
    const p=arena.screen(x,y)
    const top=clamp(p.y+dy,innerHeight*.17,innerHeight*.82)
    const left=clamp(p.x+dx,innerWidth*.05,innerWidth*.95)
    node.style.transform=`translate(${left}px,${top}px) translate(-50%,-50%) scale(${scale})`
  }
  function update(duel,dt){
    const p=duel.hero,f=duel.enemy
    hp(p.hp,p.max);mp(p.mp,120);enemy(f.hp,f.max)
    setText(el('roundNo'),duel.round)
    const score=duel.score.hero+':'+duel.score.beast
    if(score!==lastScore){
      lastScore=score
      for(const key of ['hero','beast']){
        const wins=el(key).querySelector('.wins')
        wins.setAttribute('aria-label',duel.score[key]+(duel.run?' ruang tuntas':' ronde dimenangkan'))
        Array.from(wins.children).forEach((n,i)=>n.classList.toggle('won',duel.score[key]>i))
      }
    }
    for(const {button,skill,timer} of slots){
      const cool=duel.cooldowns[skill.id]
      button.classList.toggle('dim',p.mp<skill.cost||(!p.grounded&&skill.id!=='z'&&skill.id!=='dash'))
      button.classList.toggle('pulse',p.action?.slot===skill.id&&p.action.t<.2)
      if(timer.hidden!==(cool<=0)){
        button.classList.toggle('cool',cool>0)
        timer.hidden=cool<=0
      }
      if(cool>0){
        setText(timer,cool<1?(Math.ceil(cool*10)/10).toFixed(1):Math.ceil(cool))
        const tick=Math.ceil(100*cool/skill.cd)
        if(timer.tick!==tick){timer.tick=tick;timer.style.setProperty('--time',tick/100)}
      }
    }
    const count=duel.streak
    combo.hidden=count<2||!!duel.ko
    if(count!==lastCombo){
      lastCombo=count
      setText(combo.querySelector('strong'),count)
      setText(combo.querySelector('small'),fmt.format(duel.total)+' kerusakan')
      if(!combo.hidden)combo.animate([{scale:1.15},{scale:1}],{duration:170,easing:'ease-out'})
    }
    if(toastTime>0){
      toastTime-=dt
      toast.hidden=toastTime<=0||!!duel.ko
    }
    warning.hidden=f.attack<=.5||!!duel.ko||p.action?.id==='ultimate'
    if(!warning.hidden)position(warning,f.x+f.face*.36,2.36,0,0,.78+f.phase/f.windup*.35)
    hurt.style.opacity=p.hit/.19
    for(let i=numbers.length-1;i>=0;i--){
      const n=numbers[i],u=n.t/.78
      if(u>=1){n.node.remove();numbers.splice(i,1);continue}
      const scale=.84+.33*Math.sin(Math.min(1,u*3.6)*Math.PI)
      position(n.node,n.x+n.shift+n.dir*.27*u,n.y+1.58*u-.61*u*u,0,0,scale)
      n.node.style.opacity=clamp((1-u)*4,0,1)
      n.t+=dt
    }
    const t=p.action?.id==='ultimate'?p.action.t:1
    cutin.hidden=t>=.79
    if(!cutin.hidden){
      const alpha=clamp(Math.min(t/.082,(.79-t)/.15),0,1)
      cutin.style.opacity=alpha
      cutin.style.transform=`translateX(${(alpha-1)*13}%)`
      cutin.querySelector('img').style.translate=`${(t-.52)*14}%`
    }
    banner.hidden=duel.ko?duel.intermission>2.59:duel.round===1||duel.clock>.93
    if(!banner.hidden){
      const defeated=duel.ko==='hero'
      const ko=duel.run?(defeated?'Penjaga takluk':'Arka tumbang'):(defeated?'Arka menang':'Sunwarden menang')
      const entry=duel.run?duel.room.name:`Ronde ${duel.round}`
      setText(banner,duel.ko?ko:entry)
    }
  }
  function result(duel){
    const {hero,beast}=duel.score
    const win=duel.winner==='hero'
    setText(el('resultCaption'),duel.run?`Jejak Fajar · ${difficulties[duel.run.difficulty].name}`:'Akhir duel')
    setText(el('result'),duel.run?(win?'Dungeon Tuntas':'Arka Tumbang'):(win?'Kemenangan':'Kekalahan'))
    setText(el('retryText'),duel.run?'Ulangi Dungeon':'Duel Lagi')
    setText(el('score'),`${hero} : ${beast}`)
    el('score').parentElement.hidden=!!duel.run
    const count=duel.run?`${hero}/${duel.run.rooms.length} ruang  ·  `:''
    setText(el('record'),`${count}Kombo terbaik: ${duel.best} hit  ·  ${Math.round(duel.duration)} dtk`)
    const loot=el('loot')
    loot.hidden=!duel.run
    if(duel.run){
      const r=duel.reward
      if(!r){setText(loot,`${duel.room.name} menghentikan langkahmu. Tidak ada barang yang hilang.`);return}
      const fields=document.createElement('p')
      fields.textContent=Object.entries(r.items).map(([id,n])=>`${itemName(id)} ×${n}`).join('  ·  ')
      loot.replaceChildren(`Peringkat ${r.rank}  ·  +${r.xp} XP  ·  +${r.coins} koin`,fields)
    }
  }
  async function prepare(duel){
    const hud=el('hud')
    hud.inert=true
    hud.classList.add('preload')
    reset(duel)
    update(duel,0)
    await Promise.allSettled([...document.images].map(img=>img.decode()))
    const frame=()=>new Promise(requestAnimationFrame)
    await frame()
    for(const [index,{timer,button}] of slots.entries()){
      button.classList.add('cool',index%2?'pulse':'dim')
      timer.hidden=false
      timer.style.setProperty('--time',.75)
      setText(timer,'0.5')
    }
    for(const [index,style] of ['',' strong',' hurt'].entries()){
      const node=number(1234567890,style)
      node.style.transform=`translate(22vw,${index*10+28}vh) scale(1.03)`
    }
    warning.hidden=combo.hidden=cutin.hidden=false
    setText(combo.querySelector('strong'),12)
    setText(combo.querySelector('small'),'1.234 kerusakan')
    cutin.style.opacity=.7
    cutin.style.transform='translateX(-3%)'
    cutin.querySelector('img').style.translate='-3%'
    await frame()
    await frame()
    reset(duel)
    update(duel,0)
    hud.classList.remove('preload')
    hud.inert=false
  }
  return {update,emit,reset,result,prepare}
}
