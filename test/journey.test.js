import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Duel} from '../source/src/duel.js'
import {chapters} from '../source/src/forest-stage/chapters.js'
import {createJourney,expedition,readProfile,route} from '../source/src/game/journey.js'
import {awardRun,changeProfile,combatStats,freshProfile,levelOf} from '../source/src/game/progress.js'

function start(profile=freshProfile(),difficulty='normal'){
  return new Duel(()=>{},expedition(profile,difficulty))
}

function until(duel,condition,seconds=60){
  for(let i=0;i<seconds*60&&!condition();i++)duel.update(1/60)
  assert.ok(condition(),`Ruang ${duel.round}, ${duel.enemy.hp} HP`)
}

test('Fajar and the three guardians have skinned motion, textures and a matching stage',()=>{
  for(const {asset,zone} of [{asset:'arka-fajar',zone:'city'},...route]){
    assert.ok(chapters[zone].name)
    const data=readFileSync(new URL(`../source/assets/${asset}.glb`,import.meta.url))
    assert.equal(data.readUInt32LE(8),data.length)
    const json=JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12)))
    const clips=json.animations.map(c=>c.name)
    assert.ok(json.images.every(i=>i.bufferView!==undefined))
    assert.ok(json.animations.every(c=>c.channels.length>=20))
    if(asset==='arka-fajar'){
      assert.equal(clips.length,37)
      assert.equal(json.skins[0].joints.length,77)
      for(const id of ['Peace','Accelerate','Backdash','Apex','AirDash','Recovery','Eclipse'])assert.ok(clips.includes(id))
    }else{
      assert.deepEqual(clips.sort(),['Death','Hit','Idle','Launch','Spawn','Strike','Walk'])
      assert.ok(json.skins[0].joints.length>=29)
    }
  }
})

test('Each room swaps the active opponent, heals without a full reset and preserves the ultimate timer',()=>{
  const d=start()
  assert.equal(d.room.asset,'mistfang')
  d.hero.hp=430
  d.hero.mp=0
  d.cooldowns.ultimate=13
  d.hit({id:'heavy',pause:.08,push:0},d.enemy.hp,1)
  until(d,()=>d.round===2)
  assert.equal(d.room.asset,'cinderhorn')
  assert.equal(d.hero.hp,430+Math.round(2450*.3))
  assert.ok(d.hero.mp>40&&d.hero.mp<120)
  assert.ok(d.cooldowns.ultimate>0&&d.cooldowns.ultimate<13)
  assert.equal(d.enemy.clip,'Spawn')
  assert.equal(d.hero.action,null)
})

test('An unassisted loss ends an expedition but does not end the classic duel',()=>{
  const d=start()
  until(d,()=>d.winner)
  assert.equal(d.winner,'beast')
  assert.equal(d.round,1)
  const classic=new Duel(()=>{})
  until(classic,()=>classic.round===2)
  assert.equal(classic.winner,null)
  assert.equal(classic.enemy.hp,18600)
})

test('An entire run awards loot once, completes Nara’s quest and restores a usable save',t=>{
  const storage=new Map()
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>storage.get(key),setItem:(key,val)=>storage.set(key,val)
  }})
  t.after(()=>{
    if(original)Object.defineProperty(globalThis,'localStorage',original)
    else delete globalThis.localStorage
  })
  const game=createJourney()
  game.change('quest','segel')
  assert.throws(()=>game.change('quest','segel'))
  const d=start(game.profile)
  game.claim(d)
  assert.equal(game.profile.clears,0)
  const cleared=[]
  for(let i=0;i<5400&&!d.winner;i++){
    if(!d.ko){
      if(cleared.at(-1)!==d.room.asset)cleared.push(d.room.asset)
      d.zHeld=true
      if(!d.hero.action&&d.hero.grounded&&d.hero.mp>=50&&!d.cooldowns.ultimate&&d.enemy.spawn<.5)d.input('ultimate')
    }
    d.update(1/60)
  }
  assert.deepEqual(cleared,['mistfang','cinderhorn','beast'])
  assert.equal(d.winner,'hero')
  game.claim(d)
  game.claim(d)
  assert.equal(game.profile.clears,1)
  assert.equal(game.profile.quest,2)
  assert.equal(game.profile.items.cakar,1)
  assert.equal(game.profile.xp,d.reward.xp)
  const restored=createJourney()
  assert.deepEqual(restored.profile,game.profile)
  restored.change('quest','segel')
  assert.equal(restored.profile.items.nara,1)
  assert.equal(restored.profile.xp,d.reward.xp+75)
  assert.throws(()=>restored.change('quest','segel'))
  assert.equal(createJourney().profile.quest,3)
})

test('Training, equipment and crafting spend the actual resources and affect only adventure combat',()=>{
  const p=freshProfile()
  const next=(profile,action,id)=>changeProfile(profile,{action,id})
  const equipped=next(next(next(p,'path','astral'),'rank','astral'),'equip','awan')
  assert.equal(equipped.coins,95)
  assert.equal(start(equipped).hero.hp,2530)
  assert.equal(new Duel(()=>{}).hero.hp,2450)
  assert.equal(combatStats(equipped).regen,1.16)
  assert.throws(()=>next(equipped,'rank','astral'))
  const forged=next(equipped,'forge','bulan')
  assert.equal(forged.coins,5)
  assert.equal(forged.items.bulan,1)
  assert.equal(forged.items.serpih,undefined)
  assert.equal(forged.items.taring,undefined)
  assert.throws(()=>next(forged,'forge','bulan'))
  assert.throws(()=>next(p,'equip','fajar'))
  assert.deepEqual(p,freshProfile())
})

test('Difficulty changes enemies and rewards; duplicate gear grants a core',()=>{
  const p=freshProfile()
  assert.ok(start(p,'challenge').enemy.hp>start(p,'hard').enemy.hp)
  assert.ok(start(p,'hard').enemy.hp>start(p,'normal').enemy.hp)
  const first=awardRun(p,'challenge',85000,16),second=awardRun(first.profile,'challenge',91000,12)
  assert.equal(first.reward.rank,'S')
  assert.equal(second.profile.items.bintang,1)
  assert.equal(second.reward.items.inti,3)
  assert.equal(second.profile.bestMs,85000)
  assert.equal(levelOf(second.profile.xp),4)
  assert.throws(()=>expedition(p,'other'))
})

test('Bad saves cannot feed missing equipment or invalid numbers into combat',()=>{
  const p=freshProfile()
  assert.deepEqual(readProfile(JSON.stringify(p)),p)
  for(const invalid of [{coins:-1},{gear:{}},{ranks:{}},{items:null},{path:'bogus'},{xp:1e25}]){
    assert.throws(()=>readProfile(JSON.stringify({...p,...invalid})))
  }
})
