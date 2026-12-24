import {awardRun,catalog,changeProfile,combatStats,freshProfile,paths,training} from './progress.js'

export const difficulties={
  normal:{name:'Normal',health:1,damage:1,speed:1},
  hard:{name:'Sulit',health:1.31,damage:1.22,speed:1.12},
  challenge:{name:'Tantangan',health:1.65,damage:1.43,speed:1.22}
}

export const route=[
  {zone:'hollow',asset:'mistfang',name:'Serigala Embun',hp:10900,speed:2.97,reach:[2.9,3.35],
    windup:[.51,.66],damage:[238,393],recover:.81,counter:3,heavy:3},
  {zone:'forge',asset:'cinderhorn',name:'Kumbang Bara',hp:14800,speed:1.56,reach:[3.24,4.52],
    windup:[.69,.87],damage:[403,630],recover:1.16,counter:3,heavy:2},
  {zone:'spire',asset:'beast',name:'Sunwarden',hp:20200,speed:2.03,reach:[3.03,3.89],
    windup:[.5,.69],damage:[356,620],recover:.87,counter:3,heavy:3}
]

export function expedition(profile,difficulty){
  if(!Object.hasOwn(difficulties,difficulty))throw Error('Tingkat tidak dikenal.')
  return {stats:combatStats(profile),difficulty,rules:difficulties[difficulty],rooms:route}
}

const storageKey='silvershard.profile.v1'
const natural=n=>Number.isSafeInteger(n)&&n>=0&&n<=1e12
const profileFields=Object.keys(freshProfile())
const slots=['weapon','armor','charm']

export function readProfile(json){
  const p=JSON.parse(json)
  const valid=p&&Object.keys(p).every(key=>profileFields.includes(key))&&
    [p.xp,p.coins,p.clears,p.bestMs,p.quest].every(natural)&&p.quest<=3&&
    paths.some(path=>path.id===p.path)&&p.ranks&&Object.keys(p.ranks).length===paths.length&&
    paths.every(({id})=>natural(p.ranks[id])&&p.ranks[id]<=training.length)&&
    p.items&&!Array.isArray(p.items)&&typeof p.items==='object'&&Object.entries(p.items).every(([id,qty])=>
      catalog.some(item=>item.id===id)&&natural(qty))&&
    p.gear&&Object.keys(p.gear).length===slots.length&&
    slots.every(slot=>catalog.some(item=>item.kind===slot&&item.id===p.gear[slot]&&p.items[item.id]>0))
  if(!valid)throw Error('Data karakter tidak cocok dengan Silvershard.')
  return p
}

export function createJourney(){
  let profile=freshProfile(),saved=true
  try{
    const raw=localStorage.getItem(storageKey)
    if(raw)profile=readProfile(raw)
  }catch{saved=false}
  function save(next){
    profile=next
    if(!saved)return
    try{localStorage.setItem(storageKey,JSON.stringify(profile))}catch{saved=false}
  }
  function claim(duel){
    if(!duel.run||duel.winner!=='hero'||duel.reward)return
    const {profile:next,reward}=awardRun(profile,duel.run.difficulty,duel.duration*1000,duel.best)
    duel.reward=reward
    save(next)
  }
  return {
    get profile(){return profile},
    get saved(){return saved},
    change(action,id){save(changeProfile(profile,{action,id}))},
    restore(json){
      const next=readProfile(json)
      saved=true
      save(next)
    },
    claim
  }
}
