import { Dungeon, type Cue } from './dungeon.ts'
import type { Command } from './moves.ts'
import type { Loadout } from './equipment.ts'

export const tickRate = 120
export type Input = { command: Command } | { move: number, walk: boolean, z: boolean } | { release: true }
export type TimedInput = Input & { tick: number, seat: number }
export type Recording = { trial: boolean, inputs: TimedInput[], loadouts?: Loadout[] }

export class Session {
  readonly game: Dungeon
  readonly tape: Recording
  readonly replay: boolean
  tick = 0
  private cursor = 0
  private pending = 0

  constructor(send: (cue: Cue) => void, trial = false, playback?: Recording, loadouts?: Loadout[], seat = 0) {
    this.tape = playback ?? { trial, inputs: [], loadouts: loadouts?.map(kit => ({ ...kit })) }
    this.replay = !!playback
    this.game = new Dungeon(send, this.tape.trial, this.tape.loadouts, seat)
  }

  private apply(event: TimedInput) {
    const player = this.game.players[event.seat]
    if ('command' in event) this.game.input(event.command, player.move, player)
    else if ('release' in event) player.release()
    else {
      player.move = event.move
      player.walk = event.walk
      player.zHeld = event.z
    }
  }

  input(event: Input, seat = this.game.local) {
    const p = this.game.players[seat]
    if (this.replay || this.game.over || !p || p.dead) return
    if ('move' in event && event.move === p.move && event.walk === p.walk && event.z === p.zHeld) return
    const stamped = { ...event, tick: this.tick, seat }
    this.tape.inputs.push(stamped)
    this.apply(stamped)
  }

  sync(tick: number, inputs: TimedInput[]) {
    let advanced = 0
    for (const event of inputs) {
      if (event.tick < this.tick || event.tick > tick) throw Error('Urutan input party tidak cocok.')
      advanced += this.update((event.tick - this.tick) / tickRate)
      this.input(event, event.seat)
    }
    return advanced + this.update((tick - this.tick) / tickRate)
  }

  update(dt: number) {
    this.pending += dt * tickRate
    let advanced = 0
    const inputs = this.tape.inputs
    while (this.pending >= 1 - 1e-8 && !this.game.winner) {
      if (this.replay) {
        while (inputs[this.cursor]?.tick === this.tick) this.apply(inputs[this.cursor++])
      }
      advanced += this.game.update(1 / tickRate)
      this.pending--
      this.tick++
    }
    return advanced
  }
}
