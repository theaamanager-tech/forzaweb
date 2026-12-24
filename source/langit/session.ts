import { Dungeon, type Cue } from './dungeon.ts'
import type { Command } from './moves.ts'

export const tickRate = 120
type Input = { command: Command } | { move: number, walk: boolean, z: boolean } | { release: true }
export type Recording = { trial: boolean, inputs: (Input & { tick: number })[] }

export class Session {
  readonly game: Dungeon
  readonly tape: Recording
  readonly replay: boolean
  tick = 0
  private cursor = 0
  private pending = 0

  constructor(send: (cue: Cue) => void, trial = false, playback?: Recording) {
    this.tape = playback ?? { trial, inputs: [] }
    this.replay = !!playback
    this.game = new Dungeon(send, this.tape.trial)
  }

  private apply(event: Input) {
    const game = this.game
    if ('command' in event) game.input(event.command)
    else if ('release' in event) game.release()
    else {
      game.move = event.move
      game.walk = event.walk
      game.zHeld = event.z
    }
  }

  input(event: Input) {
    if (this.replay || this.game.over) return
    if ('move' in event && event.move === this.game.move && event.walk === this.game.walk && event.z === this.game.zHeld) return
    this.tape.inputs.push({ tick: this.tick, ...event })
    this.apply(event)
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
