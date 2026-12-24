import { boot } from '../src/visual.js'
import { actor } from '../src/actor.js'
import { createStage } from '../src/forest-stage/stage.js'
import { createEffects } from '../src/effects.js'
import { bladeEffects, type Model } from './trails.ts'
import { animateArka } from './motion.ts'
import { clamp, islands, lane, smooth } from './route.ts'
import { moves } from './moves.ts'
import type { Cue, Dungeon } from './dungeon.ts'

const B = BABYLON

export interface Options {
  quality: 'low' | 'high' | 'ultra'
  resolution: 0 | 540 | 720 | 1080 | 1440 | 2160
  sound: number
  music: number
  muted: boolean
  motion: boolean
  stats: boolean
}

class Lens {
  x = 2.16
  y = 1.46
  height = 5.94
  width = 9.78
  angle = -.034
  private kick = 0
  private dir = 1
  private age = 0
  private first = true
  private focus = new B.Vector3()
  private drift = 0

  hit(cue: Cue) {
    this.kick = cue.skill === 'ultimate' ? .117 : cue.amount >= 1100 || cue.skill === 'beast' ? .064 : .024
    this.dir = cue.dir
    this.age = 0
  }

  title(camera: BABYLON.FreeCamera, aspect: number, time: number, stance: number) {
    const portrait = aspect <= 1.17
    const h = portrait ? 3.82 + .86 * stance : Math.max(2.64 + .82 * stance, (4.06 + .6 * stance) / aspect)
    const offset = portrait ? .08 - .28 * stance : (-.237 + .048 * stance) * h * Math.min(2.2, aspect)
    const d = 4.42 + stance + Math.cos(time*.43)*.087
    this.x = offset
    this.y = portrait ? .22 + .4 * stance : 1.03 + .35 * stance
    camera.fov = 2 * Math.atan(h / (2*d))
    camera.position.set(this.x + Math.sin(time*.27)*.17, this.y - .085 + Math.sin(time*.47)*.026, d)
    camera.setTarget(this.focus.set(this.x, this.y, 0))
  }

  track(camera: BABYLON.FreeCamera, game: Dungeon, dt: number, motion: boolean, aspect: number, lift: number) {
    const p = game.hero, f = game.enemy
    const incoming = game.trial && game.room === 0 && f.dead ? smooth((f.phase - .72) / .54) : 0
    const foe = f.x + (game.beetleSpawn - f.x) * incoming
    const boss = f.boss, gap = foe - p.x
    const facing = f.dead ? 1 : clamp(gap * .55, -1, 1)
    const bridge = game.room === 1 ? smooth((p.x - 7) / 6) * smooth((30 - p.x) / 5) : 0
    const skill = p.action?.id
    const air = Math.max(0, p.y - bridge * 1.92, f.dead ? 0 : f.y * .72)
    const charge = skill === 'ultimate' && motion ? Math.sin(Math.min(1, p.phase / .9) * Math.PI) : 0
    const impact = skill === 'ultimate' && motion ? Math.sin(smooth((p.phase - .72) / .88) * Math.PI) : 0
    const counter = skill === 'riposte' && motion ? Math.sin(smooth(p.phase / 1.28) * Math.PI) : 0
    const spell = skill === 'starfall' ? .69 : skill === 'solstice' ? .36 : 0
    const distance = Math.abs(gap)
    const separation = smooth((distance - 2.2) / 4.8)
    const finish = game.over ? smooth((f.dead ? f.phase : p.phase) / 1.48) : 0
    const spreading = f.style === 'eruption' && f.attack > .5
    const edge = game.lastMark ?? (spreading ? foe + (game.eruptionEnd - foe) * smooth((1.12 - f.attack) / .47) : foe)
    const left = Math.min(p.x, foe), right = Math.max(p.x, foe)
    const lo = Math.min(left, edge), hi = Math.max(right, edge)
    const bias = clamp((edge - clamp(edge, left, right)) * .26, -1.28, 1.28)
    const fight = (lo + hi) / 2 - bias - p.x + p.speed * .035
    const travel = game.room === 1 ? smooth((f.phase - .16) / .68) : 0
    this.drift += (p.speed / 4.4 - this.drift) * (1 - Math.exp(-dt * 5))
    const lead = game.over ? clamp(gap * .43, -2.5, 2.5) * (1 - finish) :
      fight * (1 - travel) + (.92 + 1.32 * this.drift) * travel
    const tx = clamp(p.x + lead, -3.34, 44.2)
    const base = game.room === 1 ? 6.27 : (game.furious ? 6.22 : boss ? 5.98 : f.beetle ? 5.61 : 5.35) + separation * 1.02
    const h = base + bridge * .38 + air * .74 + spell - .82 * charge - .56 * counter +
      impact * 1.32 - finish * (motion ? 1.21 : 0)
    const w = game.room === 1 ? 8.92 + 2.52 * smooth((p.x - 25) / 3.5) :
      (hi - lo) * (1 - finish) + Math.abs(bias) * .72 + (boss ? 5.28 : 4.85)
    const ty = base * .25 + air * .63 + bridge * 1.54 + spell * .37 + impact * .12 -
      lift * (1 - smooth(air * .62)) - finish * .25
    if (this.first) {
      this.x = tx
      this.y = ty
      this.height = h
      this.width = w
      this.first = false
    }
    const tracking = 1 - Math.exp(-dt * (game.room === 1 ? 6.4 : 8))
    this.x += (tx - this.x) * tracking
    const reach = Math.max(3.62, this.width * .5 - 1.9)
    this.x = clamp(this.x, p.x - reach, p.x + reach)
    this.y += (ty - this.y) * (1 - Math.exp(-dt * (bridge ? 5.2 : 8.7)))
    this.height += (h - this.height) * (1 - Math.exp(-dt * (impact ? 13 : 7)))
    this.width += (w - this.width) * (1 - Math.exp(-dt * (w > this.width ? 8 : 4.8)))
    const slope = (lane(this.x + .22) - lane(this.x - .22)) / .44
    const angle = slope * .52 - .039 * facing + (charge * .15 - counter * .11) * facing + (motion ? .13 * finish : 0)
    this.angle += (angle - this.angle) * (1 - Math.exp(-dt * 4.5))
    const kick = motion ? this.kick * Math.exp(-this.age * 14) : 0
    const x = this.x + this.dir * Math.cos(this.age * 44) * kick
    const y = this.y + Math.sin(this.age * 37) * kick * .52
    const z = lane(this.x)
    const height = Math.max(this.height - kick * .8, this.width / aspect)
    const d = Math.max(this.height * 1.57, height * .84)
    camera.fov = 2 * Math.atan(height / (2 * d))
    camera.position.set(x - Math.sin(this.angle) * d, y + d * .118, z + Math.cos(this.angle) * d)
    camera.setTarget(this.focus.set(x, y, z))
    this.age += dt
  }
}

export async function createView(element: HTMLCanvasElement, settings: Options, report: (percent: number) => void) {
  const runtime = await boot(element, false)
  const { api, gpuName, canvas } = runtime
  const scene: BABYLON.Scene = runtime.scene
  const engine: BABYLON.Engine | BABYLON.WebGPUEngine = runtime.engine
  const camera: BABYLON.FreeCamera = runtime.camera
  const software = /swiftshader|llvmpipe|software|lavapipe/i.test(gpuName)
  const adapter = /swiftshader/i.test(gpuName) ? 'SwiftShader' : /llvmpipe/i.test(gpuName) ? 'llvmpipe' : gpuName
  camera.maxZ = 180
  report(16)
  const stage = createStage(B, scene, true, { islands, lane })
  const effects = createEffects(B, scene, lane, islands)
  report(35)
  let progress = 35
  async function load(id: string): Promise<Model> {
    const model = await actor(scene, id, id === 'arka-langit')
    report(progress += 12)
    return model as unknown as Model
  }
  const [hero, wolf, lion, beetle] = await Promise.all([load('arka-langit'), load('mistfang'), load('beast'), load('cinderhorn')])
  const guardians = { mistfang: wolf, beast: lion, cinderhorn: beetle }
  const motion = animateArka(hero)
  for (const { clip } of Object.values(moves)) {
    if (!hero.clips[clip]?.tracks.length) throw new Error(`Klip ${clip} tidak ada di rig Arka.`)
  }
  if (!hero.socket('BladeTip') || !hero.socket('WeaponSocket.R')) throw new Error('Soket Orison tidak lengkap.')
  const trails = bladeEffects(scene, hero)
  const viewport = new B.Viewport(0, 0, 1, 1)
  const point = new B.Vector3()
  let aspect = 16 / 9
  let lift = 0
  let lens = new Lens()
  const cues: Cue[] = []
  let time = 0
  let dusk = 0, darkness = 0
  let foeTurn = 0, lastFoe: Model | null = null
  const pipeline = new B.DefaultRenderingPipeline('Pendar langit', false, scene, [camera], false)
  pipeline.imageProcessingEnabled = false
  pipeline.bloomWeight = .118
  pipeline.bloomThreshold = .90
  pipeline.bloomScale = .4
  pipeline.bloomKernel = 40

  function resize() {
    viewport.width = Math.max(1, canvas.clientWidth)
    viewport.height = Math.max(1, canvas.clientHeight)
    aspect = viewport.width / viewport.height
    lift = document.body.classList.contains('touch') && innerWidth > innerHeight * 1.17 ? .94 : 0
    const limit = { low: Math.min(1080, 540 / Math.min(aspect, 1)), high: 1440, ultra: 2160 }[settings.quality]
    const scale = settings.quality !== 'low' && !software ? Math.max(1.16, devicePixelRatio) : devicePixelRatio
    const auto = Math.min(limit, software ? 720 / Math.min(aspect, 1) : Infinity, canvas.clientHeight * scale)
    const height = Math.round(Math.min(4096 / aspect, settings.resolution || Math.max(270, auto)))
    engine.setSize(Math.max(1, Math.round(height * aspect)), height)
  }
  function quality() {
    const ultra = settings.quality === 'ultra'
    stage.quality(settings.quality !== 'low')
    resize()
    pipeline.fxaaEnabled = settings.quality !== 'low'
    pipeline.bloomEnabled = ultra
    pipeline.samples = ultra && engine.getCaps().maxMSAASamples >= 4 ? 4 : 1
    pipeline.prepare()
  }
  quality()

  function emit(cue: Cue) {
    if (cue.event === 'hit') lens.hit(cue)
    cues.push(cue)
  }
  function draw(game: Dungeon, dt: number, advanced: number, title = false) {
    time += dt
    if (title) lens.title(camera, aspect, settings.motion ? time : 0, smooth(dusk))
    else lens.track(camera, game, dt, settings.motion, aspect, lift)
    const p = game.hero, f = game.enemy
    dusk += ((game.trial ? 1 : smooth((lens.x - 17) / 14)) - dusk) * (1 - Math.exp(-dt * 4))
    motion.draw(game, advanced, title, aspect <= 1.17)
    const energy = p.immune ? .46 : p.riposte ? .34 + .12 * Math.cos(time * 17) : p.action ? .15 : 0
    hero.tint(energy, p.hit / .27, dusk, p.floor)
    const visible = !title && game.enemyVisible
    const foe = guardians[f.kind]
    for (const model of Object.values(guardians)) model.root.setEnabled(visible && model === foe)
    if (visible) {
      foe.pose(f, advanced)
      const size = (f.boss ? 1.19 : f.beetle ? 1 : .92) * (f.dead ? 1 - smooth((f.phase - 1.04) / .41) : 1)
      const turn = f.face > 0 ? Math.PI : 0
      foeTurn = foe === lastFoe ? foeTurn + clamp(turn - foeTurn, -19 * advanced, 19 * advanced) : turn
      lastFoe = foe
      foe.root.rotation.y = foeTurn
      foe.root.scaling.setAll(size)
      const aura = game.furious && !f.dead ? .2 + .072 * Math.sin(time * 7) : 0
      foe.tint(f.attack > .5 ? .26 + .48 * f.phase / f.windup : aura, f.hit / .245, dusk, 0)
    }
    const veil = p.action?.id === 'ultimate' ? .7 * (1 - smooth((p.phase - .89) / .49)) :
      p.action?.id === 'starfall' ? .34 : p.action?.id === 'riposte' ? .27 : game.furious && !game.over ? .105 : 0
    darkness += (veil - darkness) * (1 - Math.exp(-dt * 14))
    stage.update(dt, time, lens.x, dusk, darkness)
    trails.update(game, advanced)
    for (const cue of cues) {
      const { event, skill, x, y, dir, amount } = cue
      const blade = event === 'hit' && /^(z[1-4]|air[23]?|dash|rise|heavy|riposte|solstice)$/.test(skill)
      const hit = blade ? trails.contact(x, y) : cue
      effects.emit(event, skill, hit.x, hit.y, dir, amount, !p.grounded)
    }
    cues.length = 0
    effects.update(advanced, game, hero, visible ? foe : null)
    scene.render()
    if (canvas.dataset.clip !== p.clip) canvas.dataset.clip = p.clip
    if (canvas.dataset.stage !== String(game.room)) canvas.dataset.stage = String(game.room)
  }
  function screen(x: number, y: number, offset = 0) {
    return B.Vector3.Project(point.set(x, y, lane(x) + offset), B.Matrix.IdentityReadOnly, scene.getTransformMatrix(), viewport)
  }
  function reset(game: Dungeon, switching = false) {
    lens = new Lens()
    if (!switching) {
      motion.reset()
      time = 0
      dusk = game.trial || game.room === 2 ? 1 : 0
    }
    lastFoe = null
    darkness = 0
    wolf.pose(game.enemy, .1)
    effects.clear()
    trails.clear()
    cues.length = 0
  }
  async function prepare(game: Dungeon) {
    report(86)
    engine.beginFrame()
    draw(game, 0, 0)
    engine.endFrame()
    lion.root.setEnabled(true)
    beetle.root.setEnabled(true)
    await Promise.all([scene.whenReadyAsync(), document.fonts.ready])
    lion.root.setEnabled(false)
    beetle.root.setEnabled(false)
    report(100)
    canvas.dataset.renderer = api
    canvas.dataset.adapter = adapter
  }
  const dimensions = () => `${engine.getRenderWidth(true)}×${engine.getRenderHeight(true)}`
  return { api, adapter, engine, canvas, quality, resize, draw, emit, screen, prepare, reset, dimensions }
}

export type View = Awaited<ReturnType<typeof createView>>
