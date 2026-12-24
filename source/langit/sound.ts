import type { Options } from './view.ts'
import type { Cue } from './dungeon.ts'

const pitch = (key: number) => 440 * 2 ** ((key - 69) / 12)
const chords = [
  [38, 57, 62, 65, 69], [34, 58, 62, 65, 72], [41, 57, 60, 65, 69], [36, 55, 60, 64, 67],
  [38, 57, 62, 65, 72], [43, 58, 62, 67, 74], [34, 58, 62, 65, 69], [36, 55, 62, 64, 67]
]
const theme = [81, 0, 77, 0, 76, 74, 0, 72, 74, 0, 0, 77, 81, 0, 84, 0,
  86, 0, 0, 84, 81, 0, 77, 0, 79, 0, 76, 0, 72, 0, 0, 0]

function mixer(ctx: AudioContext) {
  const output = ctx.createDynamicsCompressor()
  output.threshold.value = -10
  output.knee.value = 6
  output.ratio.value = 9
  output.attack.value = .002
  output.release.value = .14
  output.connect(ctx.destination)
  const fx = ctx.createGain(), music = ctx.createGain(), bed = ctx.createGain()
  fx.gain.value = music.gain.value = 0
  const voices = new Set<AudioScheduledSourceNode>()
  bed.connect(music)
  music.connect(output)
  fx.connect(output)
  function pan(bus: GainNode, amount: number) {
    const channel = ctx.createGain(), panner = ctx.createStereoPanner()
    panner.pan.value = amount
    channel.connect(panner).connect(bus)
    return channel
  }
  const near = pan(bed, -.38), far = pan(bed, .46)
  const left = pan(fx, -.36), right = pan(fx, .36)
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  let next = 0, beat = 0, steps = 0, ended = false
  let section = 'garden'

  function fade(bus: GainNode, level: number, speed = .02) {
    bus.gain.cancelScheduledValues(ctx.currentTime)
    bus.gain.setTargetAtTime(level, ctx.currentTime, speed)
  }
  function levels({ muted, sound, music: score }: Options) {
    fade(fx, muted ? 0 : sound / 100)
    fade(music, muted ? 0 : score / 100)
  }
  function note(from: number, to: number, length: number, volume: number,
                type: OscillatorType | 'noise' = 'sine', delay = 0, bus = fx, attack = .009) {
    const t = ctx.currentTime + delay
    const env = ctx.createGain()
    env.gain.setValueAtTime(.0001, t)
    env.gain.exponentialRampToValueAtTime(volume, t + attack)
    env.gain.exponentialRampToValueAtTime(.0001, t + length)
    env.connect(bus)
    let voice: AudioScheduledSourceNode
    if (type === 'noise') {
      const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(from, t)
      filter.frequency.exponentialRampToValueAtTime(to, t + length)
      source.buffer = noise
      source.connect(filter).connect(env)
      source.start(t, Math.random() * .25)
      voice = source
    } else {
      const tone = ctx.createOscillator()
      tone.type = type
      tone.frequency.setValueAtTime(from, t)
      tone.frequency.exponentialRampToValueAtTime(to, t + length)
      tone.connect(env)
      tone.start(t)
      voice = tone
    }
    voice.stop(t + length)
    voices.add(voice)
    voice.onended = () => voices.delete(voice)
  }
  function bells(keys: number[], step: number, volume: number, bus = fx) {
    keys.forEach((key, i) => {
      const f = pitch(key)
      note(f, f, 1.5, volume, 'sine', step*i, bus)
      note(f*2.004, f*2, .54, volume*.31, 'sine', step*i+.013, bus)
    })
  }
  function tick() {
    if (ended || ctx.state !== 'running') return
    next = Math.max(next, ctx.currentTime)
    const boss = section === 'boss' || section === 'rage'
    const speed = section === 'rage' ? .172 : boss ? .19 : section === 'cinderhorn' ? .216 : .245
    while (next < ctx.currentTime + .24) {
      const i = beat % 8, delay = next - ctx.currentTime
      const chord = chords[Math.floor(beat / 8) % chords.length]
      if (i === 0) {
        for (const key of [chord[0], chord[1], chord[3]]) {
          const f = pitch(key)
          note(f, f*1.003, 14*speed, .115, 'triangle', delay, key === chord[3] ? far : bed, .29)
        }
      }
      const melody = theme[beat % theme.length]
      if (melody) {
        const f = pitch(melody)
        note(f*.99, f, 1.9, .105, 'sine', delay, bed, .064)
        note(f*2, f*2, 1.2, .026, 'sine', delay+.029, bed, .082)
        note(f, f, 1.36, .031, 'sine', delay+1.5*speed, far)
      }
      const harp = pitch(chord[[1, 2, 3, 2, 4, 3, 2, 3][i]])
      note(harp, harp, .96, .071, 'triangle', delay, near)
      if (boss || section === 'cinderhorn') {
        if ([0, 3, 4, 6].includes(i)) note(143, 39, .34, i%4 ? .24 : .41, 'sine', delay, bed)
        if (i%2) note(4400, 850, .165, .13, 'noise', delay, far)
        if (i === 4) note(420, 124, .35, .55, 'noise', delay, bed)
        if (boss && i%2 === 0) {
          const f = pitch(chord[0] + (i === 6 ? 7 : 0))
          note(f*1.02, f, speed*2.25, .131, 'triangle', delay, bed, .032)
        }
      }
      beat++
      next += speed
    }
  }
  function start() {
    for (const voice of voices) voice.stop()
    voices.clear()
    next = ctx.currentTime
    beat = steps = 0
    section = 'garden'
    ended = false
    fade(bed, 1)
    bells([62, 69, 74, 81], .074, .118)
  }
  function emit({ event, skill, amount, dir }: Cue) {
    const side = dir > 0 ? right : left
    if (event === 'round') {
      if (skill === 'reinforcement') return bells([77, 74, 69], .13, .19)
      section = skill
      if (skill === 'boss') note(184, 42, 1.64, .68, 'triangle', 0, fx, .17)
      else if (skill === 'cinderhorn') note(249, 54, .94, .35, 'triangle', 0, fx, .104)
      else bells([74, 79, 81, 86], .109, .14)
    }
    if (event === 'rage') {
      section = 'rage'
      note(76, 41, 1.83, .52, 'triangle', 0, fx, .32)
      note(145, 107, 1.41, .24, 'triangle', .31, side, .43)
      note(2140, 180, 1.21, .66, 'noise', .07, side, .29)
    }
    if (event === 'win' || event === 'loss') {
      ended = true
      fade(bed, 0, .11)
      const won = event === 'win'
      bells(won ? [62, 69, 74, 77, 81, 86, 89, 93] : [69, 65, 64, 62, 57], won ? .13 : .28, .24, music)
      for (const k of won ? [50, 57, 62, 65] : [38, 45, 53]) note(pitch(k), pitch(k), 4.6, .14, 'triangle', .73, music, .32)
    }
    if (event === 'death' || event === 'warn' || event === 'hit') {
      fade(bed, event === 'death' ? .37 : .72, .014)
      bed.gain.setTargetAtTime(1, ctx.currentTime + (event === 'death' ? .52 : .16), .13)
    }
    if (event === 'step') {
      if (skill === 'walk' || skill === 'run') {
        const run = skill === 'run', rightFoot = steps++ % 2
        const bus = rightFoot ? right : left
        note(rightFoot ? 1270 : 1040, 255, .118, run ? .126 : .071, 'noise', 0, bus, .006)
        note(rightFoot ? 155 : 136, 64, .085, run ? .093 : .048, 'sine', 0, bus, .006)
        return
      }
      const land = skill === 'land' || skill === 'slam'
      const weight = amount || .78
      if (skill === 'jump' && amount) bells([86, 93], .04, .083, side)
      note(land ? 520 : 1150, skill === 'jump' ? 3800 : 83, .35, land ? .34*weight : .37, 'noise', 0, fx, .033)
      if (land) note(132, 58, .17, .21*weight)
      if (skill === 'slam') note(134, 37, .49, .61)
      if (skill === 'dodge') note(720, 2090, .19, .21, 'noise', .04, dir > 0 ? left : right, .087)
    }
    if (event === 'wind') {
      if (skill.startsWith('z') || skill.startsWith('air')) note(290, 2140, .17, .23, 'noise', 0, side, .099)
      if (skill === 'plunge') note(7800, 129, .4, .41, 'noise', 0, side, .128)
      if (skill === 'riposte') {
        bells([69, 81, 88, 93], .046, .102, side)
        note(107, 875, .42, .194, 'triangle', 0, fx, .28)
      }
      if (skill === 'bloom') bells([86, 93, 98], .053, .108)
      if (skill === 'starfall') bells([81, 84, 91, 96], .106, .12)
      if (skill === 'ultimate') {
        bells([62, 69, 74, 77, 81, 86, 93], .104, .16)
        note(213, 6310, .92, .81, 'noise', 0, fx, .73)
        note(58, 233, .96, .43, 'triangle', 0, fx, .8)
      }
    }
    if (event === 'slash') {
      const pitch = skill === 'dash' ? 7200 : skill === 'z2' || skill === 'air2' ? 5660 : skill === 'z4' ? 2470 : 4110
      note(pitch, 145, .44, .74, 'noise', 0, side, .027)
      if (skill === 'riposte') {
        note(644, 148, .46, .22, 'triangle')
        note(740, 4730, .56, .53, 'noise', .054, dir > 0 ? left : right)
        bells([93, 98], .052, .139, side)
      }
      if (skill === 'rise') note(191, 1469, .37, .18, 'triangle')
      if (skill === 'bloom') bells([91, 98, 103, 105], .041, .112)
      if (skill === 'starfall') note(2280, 380, .29, .19)
      if (skill === 'solstice') note(470+amount*105, 91, .31, .21, 'triangle')
      if (['ultimate', 'heavy', 'air3', 'plunge', 'riposte'].includes(skill)) {
        note(300, 72, .8, .9, 'noise')
        note(159, 33, .76, .73)
      }
    }
    if (event === 'hit') {
      note(2260, 120, .29, .78, 'noise', 0, side)
      note(skill === 'beast' ? 125 : 204, 42, .32, .57)
      if (skill !== 'beast') {
        const chime = 1480 + amount%7 * 83
        note(chime, chime*.91, .32, .102, 'sine', 0, side)
        if (amount >= 1200) note(69, 32, .61, .31)
      }
    }
    if (event === 'warn') {
      note(section === 'boss' || section === 'rage' ? 102 : 202, 69, .73, .48, 'triangle', 0, fx, .084)
      bells([79, 73], .111, .121)
    }
    if (event === 'attack' || event === 'death' || event === 'flare') {
      note(880, 71, .79, .95, 'noise')
      note(155, 38, .73, .53, 'triangle')
    }
    if (event === 'evade') {
      bells([86, 93, 98], .043, .153)
      note(1880, 245, .54, .55, 'noise', 0, side, .101)
    }
    if (event === 'rescue') bells([81, 86, 93], .056, .11)
    if (event === 'dry' || event === 'ground' || event === 'wait') note(182, 92, .2, .14, 'triangle')
  }
  return { ctx, levels, start, tick, emit }
}

export function createSound(settings: Options) {
  let player: ReturnType<typeof mixer> | undefined
  function unlock() {
    if (!player) {
      try {
        player = mixer(new AudioContext())
        player.levels(settings)
      } catch { return }
    }
    void player.ctx.resume().catch(() => {})
  }
  return {
    start() { unlock(); player?.start() },
    resume: unlock,
    pause() { void player?.ctx.suspend().catch(() => {}) },
    levels() { player?.levels(settings) },
    tick() { player?.tick() },
    emit(cue: Cue) { player?.emit(cue) }
  }
}
