import assert from 'node:assert/strict'
import test from 'node:test'
import { Session, tickRate } from '../source/langit/session.ts'
import { moves } from '../source/langit/moves.ts'

function play(trial = false, tape) {
  const cues = []
  const run = new Session(cue => cues.push({
    ...cue, tick: run.tick, kind: game.enemy.kind, style: game.enemy.style, furious: game.furious
  }), trial, tape)
  const game = run.game, p = game.hero
  const tick = () => run.update(1/60)
  function until(ok, seconds = 15) {
    for (let i = 0; i < seconds*60 && !ok(); i++) tick()
    assert.ok(ok(), `${ok} at tick ${run.tick}: ${p.clip}, ${p.hp} HP vs ${game.enemy.kind}, ${game.enemy.hp} HP`)
  }
  function press(command) {
    run.input({ command })
    tick()
  }
  const controls = (move = 0, z = false) => run.input({ move, walk: false, z })
  const ready = () => until(() => p.grounded && !p.evade && !p.action && !p.stun)
  function cast(command) {
    ready()
    press(command)
    assert.equal(p.action?.id, command)
  }
  function rush() {
    controls(1)
    until(() => p.x >= 2.68)
    controls()
  }
  return { run, game, p, cues, controls, press, cast, rush, until, ready, tick }
}

test('Step length follows movement; turning and braking do not snap velocity or duplicate inputs', () => {
  const { run, controls, tick, until, p, cues } = play()
  controls(1)
  controls(1)
  assert.equal(run.tape.inputs.length, 1)
  tick()
  assert.ok(p.speed > 0 && p.speed < 4.4)
  until(() => cues.some(c => c.skill === 'run'))
  assert.equal(p.speed, 4.4)
  controls(-1)
  tick()
  assert.equal(p.clip, 'Turn')
  assert.ok(p.speed > 0 && p.speed < 4.4)
  until(() => p.speed === -4.4)
  controls()
  tick()
  assert.ok(p.speed < 0)
  until(() => !p.speed)
})

test('Holding forward against a guardian stops the stride, dust and footfalls until there is space', () => {
  const { run, controls, p, cues } = play()
  controls(1)
  run.update(1)
  const contact = [p.x, p.stride, cues.length]
  run.update(.81)
  assert.deepEqual([p.x, p.stride, cues.length], contact)
  assert.equal(p.speed, 0)
  assert.equal(p.clip, 'Idle')
  controls(-1)
  run.update(.3)
  assert.ok(p.x < contact[0])
  assert.equal(p.clip, 'Run')
})

test('Jump and ground casts buffer through touchdown; an air dash briefly arrests the fall', () => {
  const { controls, press, p, until, tick, cues } = play()
  press('jump')
  until(() => p.vy < 0)
  const height = p.y
  controls(-1)
  press('step')
  controls()
  until(() => p.evade < .19)
  assert.ok(p.y > height)
  until(() => !p.evade)
  press('jump')
  assert.equal(p.clip, 'DoubleJump')
  until(() => p.vy < 0 && p.y < .54)
  press('jump')
  assert.equal(p.jumps, 2)
  until(() => p.clip === 'Jump')
  assert.equal(p.jumps, 1)
  assert.equal(cues.filter(c => c.skill === 'land').length, 1)
  until(() => p.vy < 0 && p.y < .44)
  press('bloom')
  until(() => p.grounded)
  tick()
  assert.equal(p.hp, p.max)
  assert.equal(p.clip, 'Bloom')
  assert.ok(!cues.some(c => c.event === 'ground'))
})

test('Tukik Ombak hits exactly on landing, shares the heavy cooldown and never fires the ground wave', () => {
  const { rush, press, ready, game, p, until, cues } = play()
  rush()
  press('jump')
  until(() => p.y > 1.45)
  press('heavy')
  assert.equal(p.action.id, 'plunge')
  until(() => p.vy < -12)
  assert.ok(!cues.some(c => c.event === 'hit'))
  until(() => cues.some(c => c.event === 'hit'))
  assert.ok(p.grounded)
  assert.equal(game.enemy.hp, game.enemy.max - moves.plunge.damage)
  ready()
  press('heavy')
  assert.equal(cues.at(-1).event, 'wait')
  assert.deepEqual(cues.filter(c => c.event === 'hit').map(c => c.skill), ['plunge'])
})

test('X links the last airborne Z into a dive before the launcher arc ends', () => {
  const { rush, cast, controls, press, until, ready, p, cues } = play()
  rush()
  cast('rise')
  controls(0, true)
  until(() => p.clip === 'AirSlash3' && p.phase >= .2)
  controls()
  press('heavy')
  until(() => p.action?.id === 'plunge')
  assert.equal(p.grounded, false)
  ready()
  assert.deepEqual(cues.filter(c => c.event === 'hit').map(c => c.skill), ['rise', 'air', 'air2', 'air3', 'plunge'])
})

test('Trial, rush counter, five solar flares and finish replay identically across render cadences', () => {
  const { run, controls, game, p, cues, press, cast, ready, rush, until } = play(true)
  function launch() {
    cast('rise')
    controls(0, true)
    until(() => p.clip === 'AirSlash3')
    controls()
  }
  function counter(style) {
    until(() => game.enemy.style === style && game.enemy.attack > .5 && game.enemy.attack < .64)
    const hp = p.hp
    press('dodge')
    until(() => p.riposte > 0)
    assert.equal(p.hp, hp)
    ready()
    press('z')
    assert.equal(p.action.id, 'riposte')
    assert.equal(p.riposte, 0)
  }
  rush()
  press('jump')
  until(() => p.y > 1.42)
  press('heavy')
  launch()
  for (const id of ['bloom', 'dash', 'heavy']) cast(id)
  controls(0, true)
  until(() => game.defeated === 1)
  controls()
  until(() => game.enemy.beetle)
  assert.equal(game.room, 0)
  counter('rush')
  for (const id of ['starfall', 'dash', 'solstice', 'bloom']) cast(id)
  controls(0, true)
  until(() => game.room === 1)
  controls()
  ready()
  controls(1)
  for (const x of [11.28,16.1,20.65,25.14]) {
    until(() => p.x >= x)
    press('jump')
    until(() => p.grounded)
  }
  controls()
  assert.equal(game.room, 2)
  assert.equal(game.enemy.hp, 35600)
  counter('pounce')
  for (const id of ['ultimate', 'starfall', 'dash', 'solstice', 'bloom']) cast(id)
  until(() => cues.some(c => c.event === 'mark' && c.furious))
  const flares = cues.filter(c => c.event === 'mark' && c.furious)
  assert.equal(cues.filter(c => c.event === 'rage').length, 1)
  assert.equal(new Set(flares.map(c => c.x)).size, 5)
  assert.ok(flares.every(c => c.x >= game.limits[0] && c.x <= game.limits[1]))
  launch()
  cast('heavy')
  cast('dash')
  controls(0, true)
  until(() => game.winner)
  assert.equal(game.winner, 'hero')
  assert.equal(game.defeated, 3)
  assert.equal(game.rescues, 0)
  assert.equal(game.dodges, 2)
  assert.equal(cues.filter(c => c.event === 'hit' && c.skill === 'riposte').length, 2)
  assert.equal(game.rank, 'A')
  assert.equal(Math.round(game.elapsed * tickRate), cues.find(c => c.event === 'death' && c.kind === 'beast').tick + 1)
  const saved = structuredClone(run.tape)
  for (const cadence of [[1/144], [1/15], [.001, .016, .042, .081, .007]]) {
    const replay = play(false, saved)
    replay.controls(-1)
    replay.run.input({ command: 'ultimate' })
    for (let i = 0; !replay.game.winner && replay.run.tick <= run.tick; i++) {
      replay.run.update(cadence[i % cadence.length])
    }
    assert.equal(replay.run.tick, run.tick)
    assert.deepEqual(replay.cues, cues)
    assert.deepEqual(replay.game.hero, p)
    assert.deepEqual(replay.game.enemy, game.enemy)
    assert.equal(replay.game.rank, game.rank)
    assert.deepEqual(saved, run.tape)
  }
})

test('A released input queue and a loss also survive playback with no renderer', () => {
  const { run, controls, game, cues, until } = play()
  controls(1, true)
  run.input({ command: 'dash' })
  run.input({ release: true })
  until(() => game.winner, 45)
  assert.equal(game.winner, 'beast')
  assert.equal(game.hero.hp, 0)
  assert.equal(game.rank, '—')
  assert.ok(!cues.some(c => c.event === 'wind'))
  const replay = play(false, run.tape)
  replay.run.update(run.tick/tickRate)
  assert.deepEqual(replay.cues, cues)
  assert.equal(replay.game.winner, 'beast')
})
