import {createEffects} from './sound/effects.js'

const loopLength = 76.8
const guard = .08

function mixer(ctx: AudioContext) {
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -8
  limiter.ratio.value = 10
  limiter.knee.value = 6
  limiter.attack.value = .0015
  limiter.release.value = .12
  const output = ctx.createGain()
  output.gain.value = .84
  limiter.connect(output).connect(ctx.destination)

  function bus(to: AudioNode, level: number) {
    const node = ctx.createGain()
    node.gain.value = level
    node.connect(to)
    return node
  }
  function fade(node: GainNode, level: number, speed: number) {
    node.gain.cancelScheduledValues(ctx.currentTime)
    node.gain.setTargetAtTime(level, ctx.currentTime, speed)
  }

  const fx = bus(limiter, 0)
  const music = bus(limiter, 0)
  const bed = bus(music, 1)
  const garden = bus(bed, 1)
  const guardian = bus(bed, 0)
  const effects = createEffects(ctx, fx)
  const requested = new Set<string>()
  let epoch = 0
  let ending: AudioBuffer | undefined
  let result: {won: boolean, at: number} | undefined
  let cue: {voice: AudioBufferSourceNode, volume: GainNode} | undefined

  async function load(name: string, ready: (buffer: AudioBuffer) => void) {
    if (requested.has(name)) return
    requested.add(name)
    try {
      const response = await fetch(`./assets/langit/music/${name}.mp3`)
      if (!response.ok) throw new Error(name)
      ready(await ctx.decodeAudioData(await response.arrayBuffer()))
    } catch {
      requested.delete(name)
    }
  }

  function loop(buffer: AudioBuffer, to: GainNode) {
    const when = ctx.currentTime + .035
    const inlet = bus(to, 0)
    inlet.gain.setTargetAtTime(1, when, epoch ? .042 : .009)
    if (!epoch) epoch = when
    const voice = ctx.createBufferSource()
    voice.buffer = buffer
    voice.loop = true
    voice.loopStart = guard
    voice.loopEnd = guard + loopLength
    voice.connect(inlet)
    voice.start(when, guard + ((when - epoch) % loopLength))
  }
  function layer() {
    void load('surya', buffer => loop(buffer, guardian))
  }
  function playEnding() {
    if (!result || !ending) return
    const {won, at} = result
    const elapsed = Math.max(0, ctx.currentTime - at)
    const length = won ? 5.2 : 4.4
    if (elapsed >= length) return
    const voice = ctx.createBufferSource()
    const volume = bus(music, 0)
    voice.buffer = ending
    voice.connect(volume)
    fade(volume, 1, .01)
    voice.start(Math.max(at, ctx.currentTime), guard + (won ? 0 : 5.2) + elapsed, length - elapsed)
    cue = {voice, volume}
    voice.onended = () => {
      volume.disconnect()
      if (cue?.voice === voice) cue = undefined
    }
  }
  function clearEnding() {
    result = undefined
    if (cue) {
      fade(cue.volume, 0, .018)
      cue.voice.stop(ctx.currentTime + .1)
      cue = undefined
    }
  }
  function levels(sound: boolean, score: boolean) {
    fade(fx, sound ? .86 : 0, .008)
    fade(music, score ? .55 : 0, .037)
    if (!score) return
    void load('taman', buffer => {
      loop(buffer, garden)
      layer()
    })
    if (epoch) layer()
    void load('akhir', buffer => {
      ending = buffer
      playEnding()
    })
  }
  function stage(boss: boolean) {
    clearEnding()
    fade(garden, boss ? .9 : 1, .17)
    fade(guardian, boss ? .84 : 0, .17)
  }
  function finish(won: boolean) {
    clearEnding()
    fade(garden, 0, .097)
    fade(guardian, 0, .097)
    result = {won, at: ctx.currentTime + .145}
    playEnding()
  }
  function duck(level: number, hold: number) {
    fade(bed, level, .015)
    bed.gain.setTargetAtTime(1, ctx.currentTime + hold, .112)
  }
  return {ctx, levels, stage, finish, duck, effects}
}

export function createSound() {
  let player: ReturnType<typeof mixer> | undefined
  let sound = true
  let music = true
  let guardian = false
  let paused = true

  function unlock() {
    if (!player) {
      const Audio = globalThis.AudioContext ?? (globalThis as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext
      if (!Audio) return
      let context: AudioContext | undefined
      try {
        context = new Audio()
        player = mixer(context)
        player.stage(guardian)
      } catch {
        void context?.close().catch(() => {})
        return
      }
    }
    paused = false
    void player.ctx.resume().catch(() => {})
    player.levels(sound, music)
  }
  function setLevels(enabled: boolean, score: boolean) {
    sound = enabled
    music = score
    player?.levels(sound, music)
  }
  function pause() {
    paused = true
    void player?.ctx.suspend().catch(() => {})
  }
  function boss(enabled: boolean) {
    guardian = enabled
    player?.stage(guardian)
  }
  function emit(event: string, skill = '') {
    if (!player || paused) return
    if (event === 'win' || event === 'loss') player.finish(event === 'win')
    if (!sound) return
    if (event === 'death') player.duck(.48, .52)
    if (event === 'warn') player.duck(.74, .18)
    if (event === 'hit') player.duck(skill === 'beast' ? .66 : .85, .07)
    player.effects(event, skill, guardian)
  }
  return {unlock, setLevels, pause, boss, emit}
}
