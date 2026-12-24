import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Duel,abilities} from '../source/src/duel.js'

function match(distance=4.13){
  const events=[]
  const duel=new Duel((...e)=>events.push(e))
  duel.hero.x=duel.enemy.x-distance
  return {duel,events,hero:duel.hero,enemy:duel.enemy}
}

function until(duel,done,seconds=6){
  for(let i=0;i<60*seconds&&!done();i++)duel.update(1/60)
  assert.ok(done(),`Batas waktu ${seconds} dtk, ronde ${duel.round}`)
}

test('Both GLBs contain all of the simulated character clips',()=>{
  const names={
    arka:'Idle Walk Run Turn Stop Dash Jump DoubleJump Fall Land Slash1 Slash2 Slash3 Slash4 Heavy DashSlash Launcher AirSlash Eclipse Dodge Hit Knockback Death Victory',
    beast:'Idle Walk Strike Launch Hit Death Spawn'
  }
  for(const [asset,clips] of Object.entries(names)){
    const file=readFileSync(new URL(`../source/assets/${asset}.glb`,import.meta.url))
    assert.equal(file.toString('utf8',0,4),'glTF')
    assert.equal(file.readUInt32LE(8),file.length)
    const gltf=JSON.parse(file.toString('utf8',20,20+file.readUInt32LE(12)))
    assert.deepEqual(gltf.animations.map(c=>c.name).sort(),clips.split(' ').sort())
    assert.ok(gltf.skins[0].joints.length>20)
    assert.ok(gltf.animations.every(c=>c.channels.length>20))
  }
})

test('Holding Z chains four separate hit frames, including hitstop',()=>{
  const {duel,events,enemy}=match(2.1)
  duel.zHeld=true
  until(duel,()=>duel.streak===4)
  const hits=events.filter(e=>e[0]==='hit')
  assert.deepEqual(hits.map(e=>e[1]),['z1','z2','z3','z4'])
  assert.equal(duel.total,526+634+763+1282)
  assert.equal(enemy.max-enemy.hp,duel.total)
  const time=duel.clock
  assert.equal(duel.update(.03),0)
  assert.equal(time,duel.clock)
  until(duel,()=>duel.hero.hp<duel.hero.max)
  assert.equal(duel.streak,0)
  assert.ok(events.some(e=>e[0]==='warn'))
})

test('Short slashes miss at range, but a heavy wave hits once',()=>{
  const {duel,enemy,events}=match(7)
  duel.input('z')
  duel.update(.56)
  assert.equal(enemy.hp,enemy.max)
  duel.input('heavy')
  duel.update(1.27)
  assert.equal(enemy.hp,enemy.max-920)
  assert.equal(duel.waves.length,0)
  assert.deepEqual(events.filter(e=>e[0]==='hit').map(e=>e[1]),['wave'])
})

test('Kilat Biru swaps sides and the next slash faces the target',()=>{
  for(const side of [-1,1]){
    const {duel,hero,enemy}=match(4.1*side)
    duel.input('dash')
    duel.update(.75)
    assert.ok((hero.x-enemy.x)*side>1.8)
    assert.equal(enemy.max-enemy.hp,1420)
    duel.input('z')
    duel.update(.23)
    assert.equal(hero.face,-side)
    assert.equal(duel.streak,2)
  }
})

test('Double jump, air restriction, landing and resource recovery',()=>{
  const {duel,hero,events}=match()
  duel.input('jump');duel.update(.21)
  duel.input('jump');duel.update(.17)
  assert.equal(hero.clip,'DoubleJump')
  duel.input('jump');duel.update(.02)
  assert.equal(hero.jumps,2)
  duel.input('ultimate');duel.update(.01)
  assert.equal(events.at(-1)[0],'ground')
  assert.equal(duel.cooldowns.ultimate,0)
  until(duel,()=>hero.grounded)
  assert.equal(hero.jumps,0)
  assert.equal(hero.clip,'Land')
  hero.mp=2
  duel.input('rise');duel.update(.01)
  assert.equal(events.at(-1)[0],'dry')
  assert.equal(duel.cooldowns.rise,0)
  duel.update(.5)
  assert.ok(hero.mp>4)
})

test('Taring Langit opens a three-hit aerial chain',()=>{
  const {duel,hero,enemy,events}=match(2.1)
  duel.input('rise');duel.update(.33)
  assert.ok(hero.y>0&&enemy.y>0)
  duel.zHeld=true
  until(duel,()=>duel.streak===4)
  assert.deepEqual(events.filter(e=>e[0]==='hit').map(e=>e[1]),['rise','air','air','air'])
  duel.zHeld=false
  until(duel,()=>hero.grounded&&enemy.y===0)
  assert.equal(hero.air,0)
})

test('Gerhana Fajar: 50 mana, invulnerability, delayed hit and cooldown',()=>{
  const {duel,hero,enemy,events}=match(2)
  enemy.think=0
  duel.input('ultimate');duel.update(.01)
  assert.ok(hero.mp>=70&&hero.mp<71)
  assert.ok(duel.cooldowns.ultimate>12.9)
  duel.update(.87)
  assert.equal(enemy.hp,enemy.max)
  assert.equal(hero.hp,hero.max)
  duel.update(.96)
  assert.equal(enemy.hp,enemy.max-7130)
  duel.input('ultimate');duel.update(.02)
  assert.equal(events.at(-1)[0],'wait')
  assert.equal(events.filter(e=>e[0]==='wind').length,1)
})

test('Dodging a telegraphed strike avoids damage and restores mana',()=>{
  const {duel,hero,enemy,events}=match(2.2)
  hero.mp=30
  enemy.think=0
  until(duel,()=>enemy.attack>.5&&enemy.attack<.66)
  duel.input('dodge');duel.update(.32)
  assert.equal(hero.hp,hero.max)
  assert.ok(hero.mp>42)
  assert.ok(events.some(e=>e[0]==='evade'))
})

test('Actors do not clip through each other while running or leave the arena',()=>{
  const {duel,hero,enemy}=match()
  duel.move=1
  until(duel,()=>enemy.attack>0)
  assert.ok(enemy.x-hero.x>=1.879)
  duel.move=-1
  duel.update(8)
  assert.ok(hero.x>=-13.65)
  assert.ok(enemy.x-hero.x<=8.61)
})

test('KO commits once, next round respawns both actors and resets cooldowns',()=>{
  const {duel,enemy,events}=match(2)
  enemy.hp=500
  duel.input('heavy');duel.update(.62)
  assert.equal(duel.ko,'hero')
  assert.equal(enemy.clip,'Death')
  assert.equal(duel.total,500)
  duel.input('ultimate')
  assert.equal(duel.queue,null)
  until(duel,()=>duel.round===2)
  assert.equal(duel.enemy.clip,'Spawn')
  assert.equal(duel.enemy.hp,duel.enemy.max)
  assert.equal(duel.hero.hp,duel.hero.max)
  assert.equal(duel.hero.mp,120)
  assert.ok(abilities.every(a=>duel.cooldowns[a.id]===0))
  assert.equal(events.filter(e=>e[0]==='death').length,1)
  assert.equal(duel.score.hero,1)
  assert.equal(duel.winner,null)
  until(duel,()=>duel.winner,45)
  assert.equal(duel.winner,'beast')
  assert.equal(duel.round,3)
  assert.deepEqual(duel.score,{hero:1,beast:2})
})

test('A duel ends at two wins and can start again with fresh state',()=>{
  const {duel}=match()
  for(let round=1;round<=2;round++){
    duel.input('ultimate')
    duel.zHeld=true
    until(duel,()=>duel.ko,20)
    assert.equal(duel.ko,'hero')
    until(duel,()=>duel.winner||duel.round>round)
  }
  assert.equal(duel.winner,'hero')
  assert.ok(duel.best>1)
  assert.equal(duel.update(10),0)
  assert.deepEqual(duel.score,{hero:2,beast:0})
  const next=match().duel
  assert.equal(next.round,1)
  assert.equal(next.best,0)
  assert.equal(next.winner,null)
})
