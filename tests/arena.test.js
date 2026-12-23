import assert from 'node:assert/strict'
import {test} from 'node:test'
import {bounds,comboTime,gates,gateWidth,islands} from '../src/arena.js'
import {garage} from '../src/cars.js'
import {clamp} from '../src/roads.js'
import {Drive} from '../src/sim.js'

const idle={gas:0,brake:0,steer:0,boost:0,hand:0}
function driveFor(d,seconds,input) {
  const controls={...idle,...input}
  for(let i=0;i<seconds*90;i++)d.tick(1/90,controls)
}

test('the full gate circuit can be driven from the start, chaining bonuses into the next lap',()=>{
  const d=new Drive()
  d.enterArena()
  const a=d.arena
  assert.deepEqual([a.x,a.z,a.angle,a.distance,a.direction],[0,-181,0,47,0])
  assert.equal(d.cars.length,0)
  d.nitro=0
  for(let i=0;i<90*55 && a.passed<gates.length;i++){
    const angle=Math.atan2(Math.sin(a.direction),Math.cos(a.direction))
    d.tick(1/90,{...idle,gas:+(d.v<28),steer:clamp(angle*2.7,-1,1)})
    assert.equal(d.hit,0)
    if(a.passed===1){
      assert.equal(a.points,250)
      assert.ok(d.nitro>=.26)
    }
  }
  assert.equal(a.passed,gates.length)
  assert.equal(a.target,gates[0])
  assert.equal(a.multiplier,5)
  assert.equal(a.points,6250)
  d.v=0
  driveFor(d,comboTime+.1)
  assert.equal(a.multiplier,1)
  assert.equal(a.streak,0)
})

test('missing the active opening or crossing an inactive gate awards no points',()=>{
  const d=new Drive()
  d.enterArena()
  for(const [x,z] of [[gateWidth/2+.1,gates[0].z],[gates[1].x,gates[1].z]]){
    Object.assign(d.arena,{x,z})
    d.tick(1/90,idle)
    assert.equal(d.arena.passed,0)
    assert.equal(d.arena.points,0)
  }
})

test('handbrake and steering together score a drift, leave tire marks and keep the record on reset',()=>{
  const d=new Drive()
  d.enterArena()
  driveFor(d,3,{gas:1})
  const a=d.arena
  assert.equal(a.points,250)
  driveFor(d,1.5,{gas:1,steer:1,hand:1})
  assert.ok(a.points>250)
  assert.ok(a.marks.length>0)
  assert.equal(a.chain,comboTime)
  assert.equal(d.profile.bestArena,Math.floor(a.points))
  d.enterArena()
  assert.equal(d.arena.points,0)
  assert.equal(d.arena.marks.length,0)
  assert.equal(d.profile.bestArena,Math.floor(a.points))
})

test('hitting a barrier or island stops a combo and bounces the car back inside',()=>{
  const [x,z,r]=islands[0]
  for(const [startX,edge] of [[0,bounds.z-2.4],[x,z-r-1.47]]){
    const d=new Drive()
    d.enterArena()
    Object.assign(d.arena,{x:startX,z:edge-.1,streak:4,chain:5,points:750})
    d.v=25
    d.tick(1/90,idle)
    assert.ok(Math.abs(d.arena.z-edge)<1e-6)
    assert.ok(d.v<0 && d.hit>0)
    assert.equal(d.arena.multiplier,1)
    assert.equal(d.arena.chain,0)
    assert.equal(d.arena.points,750)
  }
})

test('leaving after a restart restores the exact road and GPS without enabling cruise',()=>{
  const d=new Drive()
  d.reset(2)
  d.s+=53
  d.lane=1.21
  d.history=[0,1]
  d.navigate(5)
  const before=structuredClone({id:d.id,s:d.s,lane:d.lane,history:d.history,gps:d.gps,sky:d.sky})
  d.toggleCruise()
  d.enterArena()
  d.toggleCruise()
  assert.equal(d.cruise,false)
  assert.equal(d.gps,null)
  d.setting('sky',2)
  driveFor(d,4,{gas:1})
  d.enterArena()
  assert.equal(d.sky,2)
  d.leaveArena()
  assert.equal(d.arena,null)
  assert.equal(d.cruise,false)
  assert.ok(d.cars.length>0)
  for(const [key,value] of Object.entries(before))assert.deepEqual(d[key],value,key)
})

test('selected car carries into the arena and cannot be changed during a race',()=>{
  const d=new Drive()
  d.selectCar(1)
  d.enterArena()
  assert.equal(d.car,garage[1])
  driveFor(d,2,{gas:1,steer:1,hand:1})
  d.selectCar(2)
  assert.equal(d.car,garage[2])
  assert.equal(d.v,0)
  assert.equal(d.arena.slip,0)
  d.leaveArena()
  d.start(1)
  d.selectCar(0)
  d.enterArena()
  assert.equal(d.car,garage[2])
  assert.equal(d.arena,null)
  assert.equal(d.run.index,1)
})
