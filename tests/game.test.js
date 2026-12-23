import assert from 'node:assert/strict'
import {readFileSync, readdirSync} from 'node:fs'
import {test} from 'node:test'
import {pathTo, roads} from '../src/roads.js'
import {challenges, Drive} from '../src/sim.js'

test('the downloadable page embeds all game media and no test hooks', () => {
  const html = readFileSync('index.html','utf8')
  for (const name of readdirSync('media')) {
    const data = readFileSync(`media/${name}`).toString('base64')
    assert.ok(html.includes(`;base64,${data}`), name)
  }
  assert.ok(!html.includes('window.nusa='))
})

test('GPS connects every pair of regions', () => {
  for (const from of roads) {
    for (const to of roads) {
      const route = pathTo(from.id, from.spawn, to.id)
      assert.equal(route.edges[0], from.id)
      assert.equal(route.edges.at(-1), to.id)
      assert.ok(Number.isFinite(route.distance) && route.distance >= 0)
      for (let i = 1; i < route.edges.length; i++) {
        assert.equal(roads[route.edges[i-1]].to, roads[route.edges[i]].from)
      }
    }
  }
})

test('all races reach the finish line and record a time', () => {
  const drive = new Drive()
  const input = {gas:1, brake:0, steer:0, boost:1, hand:0}
  for (const [index, event] of challenges.entries()) {
    drive.start(index)
    for (let i = 0; i < 90*900 && !drive.finished; i++) drive.tick(1/90,input)
    assert.ok(drive.finished, event.name)
    assert.ok(drive.run.distance >= event.length)
    assert.ok(drive.profile.records[index] > 0)
  }
})
