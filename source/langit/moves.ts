export const skills = [
  { id: 'z', key: 'Z', name: 'Empat Arus', cost: 0, cd: 0, icon: 'art0.webp', tip: 'Tahan untuk kombo darat atau udara. Setelah hindaran sempurna, balas dengan Z di tanah.' },
  { id: 'heavy', key: 'X', name: 'Belah Ombak', cost: 10, cd: 1.6, icon: 'art1.webp', tip: 'Tebasan berat dan gelombang. Sesudah Z–Z, X menyapu atau ↑X melontarkan. Di udara, tukik saat mendarat.' },
  { id: 'dash', key: '1', name: 'Kilat Biru', cost: 14, cd: 2.7, icon: 'art2.webp', tip: 'Terjang menembus tubuh lawan, di tanah atau di udara.' },
  { id: 'rise', key: '2', name: 'Taring Langit', cost: 16, cd: 3.5, icon: 'art3.webp', tip: 'Lontarkan lawan ke atas. Langsung tahan Z untuk mengejar di udara.' },
  { id: 'bloom', key: '3', name: 'Lotos Es', cost: 20, cd: 5, icon: 'langit/lotos.svg', tip: 'Tancapkan Orison untuk menumbuhkan kristal es di bawah lawan.' },
  { id: 'solstice', key: '4', name: 'Pusaran Surya', cost: 24, cd: 6, icon: 'langit/pusaran.svg', tip: 'Putar bilah tiga kali. Mengenai kedua sisi tubuh.' },
  { id: 'starfall', key: '5', name: 'Hujan Bintang', cost: 28, cd: 8, icon: 'langit/bintang.svg', tip: 'Tandai tempat lawan berdiri, lalu hujani dengan tiga tombak bintang.' },
  { id: 'ultimate', key: 'R', name: 'Gerhana Fajar', cost: 50, cd: 15, icon: 'art4.webp', tip: 'Tahan gempuran saat segel menyala, lalu belah seluruh area di depan Arka.' }
] as const

export type Skill = typeof skills[number]['id']
export type Command = Skill | 'jump' | 'step' | 'dodge' | 'lift'
export type Attack = Exclude<Skill, 'z'> | 'z1' | 'z2' | 'z3' | 'z4' | 'air' | 'air2' | 'airPlus' | 'air3' |
  'riposte' | 'plunge' | 'lift' | 'sweep'

export const airborne = (id: Skill) => id === 'z' || id === 'heavy' || id === 'dash'

function move(clip: string, frames: number[], cancel: number, end: number, reach: number,
              damage: number, impulse: number, stop: number, step: number) {
  return { clip, hits: frames.map(f => f / 60), cancel: cancel / 60, end: end / 60, reach, damage, impulse, stop, step }
}

export const moves: Record<Attack, ReturnType<typeof move>> = {
  z1: move('Slash1', [11], 18, 32, 2.26, 512, .52, .044, .33),
  z2: move('Slash2', [10], 18, 30, 2.2, 626, .66, .046, .31),
  z3: move('Slash3', [12], 21, 37, 2.34, 758, .8, .052, .39),
  z4: move('Slash4', [17], 33, 46, 2.52, 1224, 4.7, .088, .57),
  heavy: move('Heavy', [28], 42, 57, 2.48, 1710, 3.9, .092, .65),
  sweep: move('Solstice', [18], 32, 62, 4.25, 1750, 5.2, .086, .46),
  lift: move('Launcher', [13], 19, 39, 2.95, 1220, .42, .073, .59),
  plunge: move('AirSlash3', [12], 26, 35, 2.62, 1980, 3.2, .092, .68),
  riposte: move('Finisher', [66], 86, 108, 2.8, 2310, 3.65, .094, 3.8),
  dash: move('DashSlash', [11], 26, 40, 1.7, 1380, 1.1, .062, 4.6),
  rise: move('Launcher', [13], 19, 39, 2.4, 1050, .6, .067, .42),
  air: move('AirSlash', [8], 15, 27, 2.35, 694, .5, .05, .25),
  air2: move('AirSlash2', [8], 16, 26, 2.4, 826, .7, .056, .25),
  airPlus: move('AirSlash', [8], 15, 27, 2.55, 935, .36, .049, .32),
  air3: move('AirSlash3', [12], 26, 35, 2.66, 1240, 2.9, .087, .3),
  bloom: move('Bloom', [23], 38, 51, 4.5, 2120, 1.25, .071, 0),
  solstice: move('Solstice', [15, 30, 45], 51, 62, 3.02, 991, 1.3, .049, .36),
  starfall: move('Starfall', [33, 43, 53], 60, 71, 7, 1190, 1.1, .052, 0),
  ultimate: move('Eclipse', [54], 80, 99, 6.45, 6480, 7.6, .13, 1.13)
}

export const commands: Record<string, Command> = {
  KeyZ: 'z', KeyX: 'heavy', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump',
  KeyE: 'step', ShiftLeft: 'dodge', ShiftRight: 'dodge', Digit1: 'dash', Digit2: 'rise',
  Digit3: 'bloom', Digit4: 'solstice', Digit5: 'starfall', KeyR: 'ultimate'
}
