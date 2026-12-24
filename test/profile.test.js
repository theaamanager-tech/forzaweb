import test from 'node:test'
import assert from 'node:assert/strict'
import {createJourney} from '../source/src/game/journey.js'
import {changeProfile,freshProfile} from '../source/src/game/progress.js'

function profileStorage(t,initial){
  const storage=new Map([['silvershard.profile.v1',initial]])
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>storage.get(key),setItem:(key,val)=>storage.set(key,val)
  }})
  t.after(()=>{
    if(original)Object.defineProperty(globalThis,'localStorage',original)
    else delete globalThis.localStorage
  })
  return storage
}

test('A profile transfer preserves purchases and never replaces progress with an invalid file',t=>{
  const saved=changeProfile(freshProfile(),{action:'forge',id:'bulan'})
  const storage=profileStorage(t)
  const game=createJourney()
  const json=JSON.stringify(saved)
  game.restore(json)
  assert.deepEqual(createJourney().profile,saved)
  for(const bad of ['','null','{',...[{quest:4},{gear:{...saved.gear,charm:'nara'}},{ranks:{...saved.ranks,surya:10}},
    {coins:1e20},{other:1},{items:{...saved.items,bulan:-1}}].map(p=>JSON.stringify({...saved,...p}))]){
    assert.throws(()=>game.restore(bad))
    assert.deepEqual(game.profile,saved)
    assert.equal(storage.get('silvershard.profile.v1'),json)
  }
})

test('Only explicit restore replaces an unreadable save; unavailable storage keeps a playable tab',t=>{
  const storage=profileStorage(t,'broken')
  const game=createJourney()
  game.change('quest','segel')
  assert.equal(game.saved,false)
  assert.equal(storage.get('silvershard.profile.v1'),'broken')
  game.restore(JSON.stringify(game.profile))
  assert.equal(game.saved,true)
  assert.equal(createJourney().profile.quest,1)
  globalThis.localStorage.setItem=()=>{throw Error('No space')}
  game.restore(JSON.stringify(freshProfile()))
  assert.equal(game.saved,false)
  assert.equal(game.profile.quest,0)
  assert.equal(createJourney().profile.quest,1)
})
