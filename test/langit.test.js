import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { Dungeon } from '../source/langit/dungeon.ts'
import { moves, skills } from '../source/langit/moves.ts'
import { groundAt, islands } from '../source/langit/route.ts'

function session(hz = 60) {
  const cues = []
  const game = new Dungeon(cue => cues.push({ ...cue, room: game.room, style: game.enemy.style }))
  const p = game.hero
  const tick = () => game.update(1/hz)
  function until(ok, maxSeconds = 10) {
    for (let i = 0; i < maxSeconds*hz && !ok(); i++) tick()
    assert.ok(ok(), `${ok} · room=${game.room} x=${p.x} clip=${p.clip} hp=${p.hp} enemy=${game.enemy.hp}`)
  }
  const ready = () => until(() => !p.action && !p.evade && !p.stun && p.grounded)
  function press(command) {
    game.input(command)
    tick()
  }
  function cast(command) {
    press(command)
    ready()
  }
  function run(x) {
    game.move = 1
    until(() => p.x >= x)
    game.move = 0
  }
  function combo(air = false) {
    if (air) game.input('rise')
    game.zHeld = true
    game.input('z')
    until(() => p.clip === (air ? 'AirSlash3' : 'Slash4'))
    game.zHeld = false
    ready()
  }
  const hits = () => cues.filter(c => c.event === 'hit').map(c => c.skill)
  return { game, p, cues, hits, until, ready, run, press, cast, combo }
}

function defeatWolf(s) {
  s.run(2.76)
  s.combo()
  s.combo(true)
  s.cast('bloom')
  s.cast('dash')
  s.cast('heavy')
  assert.equal(s.game.room, 1)
  assert.equal(s.game.winner, null)
  assert.deepEqual(s.hits(), ['z1','z2','z3','z4','rise','air','air2','air3','bloom','dash','heavy','wave'])
}

function cross(s) {
  for (const [i, x] of [11.34, 16.2, 20.75, 25.14].entries()) {
    s.run(x)
    s.game.move = 1
    s.press('jump')
    s.until(() => s.p.grounded)
    assert.equal(groundAt(s.p.x), i+1)
    assert.equal(s.p.y, islands[i+1].top)
  }
  s.game.release()
  assert.ok(s.game.enemy.boss)
  assert.equal(s.game.room, 2)
}

test('Arka Langit has all timed attack tracks, blade sockets, rigged scarf and local skill art', () => {
  const asset = name => readFileSync(new URL(`../source/assets/${name}`, import.meta.url))
  const glb = asset('arka-langit.glb')
  assert.equal(glb.readUInt32LE(8), glb.length)
  const doc = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)))
  assert.ok(doc.images.every(image => image.bufferView !== undefined))
  assert.equal(doc.skins[0].joints.length, 80)
  assert.equal(doc.animations.length, 42)
  assert.ok(doc.animations.every(clip => clip.channels.length >= 70))
  const names = doc.nodes.map(n => n.name)
  for (const node of ['BladeTip','WeaponSocket.R','Scarf.1','Scarf.2','Scarf.3']) assert.ok(names.includes(node))
  for (const move of Object.values(moves)) {
    const clip = doc.animations.find(c => c.name === move.clip)
    assert.ok(clip, move.clip)
    const length = Math.max(...clip.samplers.map(s => doc.accessors[s.input].max[0]))
    assert.ok(Math.abs(length - move.end) < .001, move.clip)
    assert.ok(move.hits.every(t => t < move.cancel && t < length))
  }
  for (const { icon } of skills) assert.ok(asset(icon).length > 100)
})

test('Walk, run, forward dash and backstep have separate movement and a shared mobility cooldown', () => {
  const { game, p, press, until } = session()
  game.walk = true
  game.move = 1
  game.update(.4)
  assert.equal(p.clip, 'Walk')
  const walk = p.x
  game.walk = false
  game.update(.4)
  assert.ok(p.x-walk > walk*2)
  assert.equal(p.clip, 'Run')
  game.release()
  const start = p.x
  press('step')
  assert.equal(p.clip, 'Dash')
  until(() => !p.evade)
  assert.ok(p.x > start+2.6)
  press('dodge')
  assert.equal(p.evade, 0)
  until(() => !p.mobility)
  press('dodge')
  assert.equal(p.clip, 'Dodge')
  game.release()
  assert.equal(game.move, 0)
  assert.equal(game.zHeld, false)
  assert.equal(game.walk, false)
})

test('Double jump, airborne dash slash, forbidden ground cast and landing restore air actions', () => {
  const { p, game, until, press, cues } = session()
  press('jump')
  until(() => p.y > 1)
  press('jump')
  assert.equal(p.clip, 'DoubleJump')
  press('jump')
  assert.equal(p.jumps, 2)
  press('bloom')
  assert.equal(cues.at(-1).event, 'ground')
  assert.equal(p.mp, 120)
  press('dash')
  assert.equal(p.clip, 'DashSlash')
  assert.ok(game.cooldowns.dash > 2)
  until(() => p.clip === 'Fall')
  until(() => p.grounded)
  assert.equal(p.clip, 'Land')
  assert.deepEqual([p.jumps, p.air, p.y], [0, 0, 0])
})

test('Cost, cooldown, range and resource feedback follow the actual damage events', () => {
  const { game, p, cast, press, hits, cues } = session()
  cast('z')
  assert.deepEqual(hits(), [])
  cast('heavy')
  assert.deepEqual(hits(), ['wave'])
  press('heavy')
  assert.equal(cues.at(-1).event, 'wait')
  p.mp = 0
  press('ultimate')
  assert.equal(cues.at(-1).event, 'dry')
  assert.equal(game.cooldowns.ultimate, 0)
  game.update(.2)
  assert.ok(p.mp > 1)
})

test('Falling returns Arka to the last landed island, not to the start or the boss', () => {
  const s = session()
  defeatWolf(s)
  s.run(11.5)
  s.game.move = 1
  s.press('jump')
  s.until(() => s.p.grounded)
  s.until(() => s.p.y < 0 && s.p.clip === 'Fall')
  s.until(() => s.cues.some(c => c.event === 'rescue'))
  s.game.release()
  s.ready()
  assert.equal(groundAt(s.p.x), 1)
  assert.equal(s.p.y, islands[1].top)
  assert.equal(s.game.room, 1)
  assert.equal(s.p.hp, s.p.max)
})

for (const hz of [15, 60, 144]) {
  test(`Complete route with all five skills, aerial slam, perfect evade and ultimate at 1/${hz}s steps`, () => {
    const s = session(hz)
    const { game, p, hits, until, ready, cast, combo, cues } = s
    defeatWolf(s)
    assert.ok(cues.some(c => c.event === 'step' && c.skill === 'slam'))
    cross(s)
    const boss = game.enemy
    assert.equal(boss.clip, 'Spawn')
    until(() => boss.attack > .5 && boss.attack <= .7)
    assert.equal(boss.style, 'pounce')
    cast('dodge')
    assert.equal(p.hp, p.max)
    assert.ok(cues.some(c => c.event === 'evade'))
    until(() => cues.some(c => c.event === 'mark'))
    assert.equal(boss.style, 'eruption')
    const marks = cues.filter(c => c.event === 'mark').map(c => c.x)
    assert.equal(new Set(marks).size, 3)
    assert.ok(marks.every(x => x >= game.limits[0] && x <= game.limits[1]))
    assert.equal(p.clip, 'Knockback')
    ready()
    const hurt = p.hp
    cast('ultimate')
    assert.equal(p.hp, hurt)
    assert.equal(cues.filter(c => c.event === 'flare').length, 3)
    assert.equal(boss.hp, boss.max - moves.ultimate.damage)
    assert.ok(game.cooldowns.ultimate > 12)
    cast('starfall')
    cast('dash')
    cast('solstice')
    combo(true)
    cast('bloom')
    until(() => cues.some(c => c.room === 2 && c.event === 'attack' && c.style === 'claw'))
    ready()
    cast('dash')
    cast('heavy')
    game.zHeld = true
    until(() => game.winner)
    assert.equal(game.winner, 'hero')
    assert.equal(boss.hp, 0)
    assert.equal(p.clip, 'Victory')
    assert.equal(hits().filter(s => s === 'starfall').length, 3)
    assert.equal(hits().filter(s => s === 'solstice').length, 3)
    assert.equal(cues.filter(c => c.event === 'win').length, 1)
    const time = game.elapsed
    game.update(1)
    assert.equal(game.elapsed, time)
    assert.equal(game.zHeld, false)
  })
}

test('Defeat can occur against either guardian; both stop the clock and a fresh session resets everything', () => {
  for (const boss of [false,true]) {
    const s = session()
    if (boss) { defeatWolf(s); cross(s) }
    s.until(() => s.game.over, 36)
    const time = s.game.elapsed
    s.game.input('ultimate')
    s.until(() => s.game.winner)
    assert.equal(s.game.winner, 'beast')
    assert.equal(s.p.clip, 'Death')
    assert.equal(s.p.hp, 0)
    assert.equal(s.game.elapsed, time)
    assert.equal(s.cues.filter(c => c.event === 'loss').length, 1)
    const fresh = new Dungeon()
    assert.equal(fresh.room, 0)
    assert.equal(fresh.hero.hp, fresh.hero.max)
    assert.equal(fresh.hero.mp, 120)
    assert.equal(fresh.best, 0)
    assert.ok(Object.values(fresh.cooldowns).every(t => !t))
  }
})
