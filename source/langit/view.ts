import { boot } from '../src/visual.js'
import { actor } from '../src/actor.js'
import { createStage } from '../src/forest-stage/stage.js'
import { createEffects } from '../src/effects.js'
import { bladeEffects, type Model } from './trails.ts'
import { clamp, islands, lane, smooth } from './route.ts'
import { moves } from './moves.ts'
import type { Cue, Dungeon } from './dungeon.ts'

const B = BABYLON

export interface Options {
  quality: 'low' | 'high' | 'ultra'
  resolution: 0 | 540 | 720 | 1080 | 1440
  sound: number
  music: number
  muted: boolean
  motion: boolean
  stats: boolean
}

class Lens {
  x = 2.16
  y = 1.52
  height = 6.12
  angle = -.034
  shake = 0
  private focus = new B.Vector3()

  title(camera: BABYLON.FreeCamera, aspect: number, time: number) {
    const portrait = aspect <= 1.17
    const h = portrait ? 3.68 : Math.max(2.72, 4.16 / aspect)
    const offset = portrait ? .08 : -.237 * h * Math.min(2.2, aspect)
    const d = 4.35 + Math.cos(time*.3)*.044
    this.x = offset
    this.y = portrait ? .25 : 1.03
    camera.fov = 2 * Math.atan(h / (2*d))
    camera.position.set(this.x + Math.sin(time*.23)*.09, this.y - .12, d)
    camera.setTarget(this.focus.set(this.x, this.y, 0))
  }

  track(camera: BABYLON.FreeCamera, game: Dungeon, dt: number, time: number, motion: boolean, aspect: number, lift: number) {
    const p = game.hero, f = game.enemy
    const boss = f.boss, gap = f.x - p.x
    const facing = f.dead ? 1 : Math.sign(gap)
    const bridge = smooth((p.x - 8) * .2) * smooth((30 - p.x) * .215)
    const skill = p.action?.id
    const air = Math.max(0, p.y - bridge, f.y * .67)
    const charge = skill === 'ultimate' && motion ? Math.sin(Math.min(1, p.phase / .9) * Math.PI) : 0
    const impact = skill === 'ultimate' && motion ? Math.sin(smooth((p.phase - .72) / .88) * Math.PI) : 0
    const spell = skill === 'starfall' || skill === 'solstice' ? .46 : 0
    const distant = !f.dead && Math.abs(gap) > 7
    const lead = f.dead || distant ? (game.move || facing) * 1.98 :
      clamp(gap * .45, -3.16, 3.16)
    const tx = clamp(p.x + lead, -3.34, 44.2)
    const h = (boss ? 6.92 : 6.12) + bridge * 1.05 + air * .74 + spell - .63 * charge + impact * 1.69
    const ty = (boss ? 1.71 : 1.52) + air * .46 + bridge * 1.18 + spell * .32 + impact * .12 - lift * (1 - smooth(air * .45))
    const tracking = 1 - Math.exp(-dt * 7.4)
    this.x += (tx - this.x) * tracking
    this.x = clamp(this.x, p.x - 3.82, p.x + 3.82)
    this.y += (ty - this.y) * tracking
    this.height += (h - this.height) * (1 - Math.exp(-dt * (impact ? 13 : 7)))
    const slope = (lane(this.x + .22) - lane(this.x - .22)) / .44
    const angle = slope * .77 - .034 * facing + charge * .109 * facing
    this.angle += (angle - this.angle) * (1 - Math.exp(-dt * 4.5))
    const kick = motion ? this.shake : 0
    const x = this.x + Math.sin(time * 97) * kick
    const y = this.y + Math.cos(time * 121) * kick * .69
    const z = lane(this.x)
    const height = this.height * Math.max(1, 1.62 / aspect)
    const d = height * 1.57
    camera.fov = 2 * Math.atan(height / (2 * d))
    camera.position.set(x - Math.sin(this.angle) * d, y + d * .118, z + Math.cos(this.angle) * d)
    camera.setTarget(this.focus.set(x, y, z))
    this.shake *= Math.exp(-dt * 17)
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
  const effects = createEffects(B, scene, lane)
  report(35)
  let progress = 35
  async function load(id: string): Promise<Model> {
    const model = await actor(scene, id, id === 'arka-langit')
    report(progress += 15)
    return model as unknown as Model
  }
  const [hero, wolf, lion] = await Promise.all([load('arka-langit'), load('mistfang'), load('beast')])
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
  const pipeline = new B.DefaultRenderingPipeline('Pendar langit', false, scene, [camera], false)
  pipeline.imageProcessingEnabled = false
  pipeline.bloomWeight = .105
  pipeline.bloomThreshold = .90
  pipeline.bloomScale = .4
  pipeline.bloomKernel = 40

  function resize() {
    viewport.width = Math.max(1, canvas.clientWidth)
    viewport.height = Math.max(1, canvas.clientHeight)
    aspect = viewport.width / viewport.height
    lift = document.body.classList.contains('touch') && innerWidth > innerHeight * 1.17 ? .86 : 0
    const limit = { low: 540, high: 1080, ultra: 2160 }[settings.quality]
    const auto = Math.min(limit, software ? 720 : Infinity, canvas.clientHeight * devicePixelRatio)
    const height = Math.round(Math.min(4096 / aspect, settings.resolution || Math.max(270, auto)))
    engine.setSize(Math.round(height * aspect), height)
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
    if (cue.event === 'hit') {
      lens.shake = cue.skill === 'ultimate' ? .164 : cue.amount >= 1100 ? .096 : .049
    }
    cues.push(cue)
  }
  function draw(game: Dungeon, dt: number, advanced: number, title = false) {
    time += dt
    if (title) lens.title(camera, aspect, settings.motion ? time : 0)
    else lens.track(camera, game, dt, time, settings.motion, aspect, lift)
    const p = game.hero, f = game.enemy
    hero.pose(p, advanced)
    if (title) hero.root.rotation.y = -.59
    hero.root.position.z += lane(p.x)
    hero.tint(p.immune ? .49 : p.action ? .18 : 0, p.hit / .19)
    const visible = !title && game.enemyVisible
    wolf.root.setEnabled(!f.boss && visible)
    lion.root.setEnabled(f.boss && visible)
    const foe = f.boss ? lion : wolf
    if (visible) {
      foe.pose(f, advanced)
      const size = (f.boss ? 1.19 : .92) * (f.dead ? 1 - smooth((f.phase - 1.04) / .41) : 1)
      foe.root.scaling.set(-f.face * size, size, size)
      foe.tint(f.attack > .5 ? .26 + .48 * f.phase / f.windup : 0, f.hit / .146)
    }
    stage.update(dt, time, lens.x)
    trails.update(game, advanced)
    for (const cue of cues) {
      const { event, skill, x, y, dir, amount } = cue
      const blade = event === 'hit' && /^(z[1-4]|air[23]?|dash|rise|heavy|solstice)$/.test(skill)
      const hit = blade ? trails.contact(x, y) : cue
      effects.emit(event, skill, hit.x, hit.y, dir, amount)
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
  function reset(game: Dungeon) {
    lens = new Lens()
    hero.pose(game.hero, .1)
    wolf.pose(game.enemy, .1)
    effects.clear()
    trails.update(game, 0)
    cues.length = 0
    time = 0
  }
  async function prepare(game: Dungeon) {
    report(86)
    engine.beginFrame()
    draw(game, 0, 0)
    engine.endFrame()
    lion.root.setEnabled(true)
    await Promise.all([scene.whenReadyAsync(), document.fonts.ready])
    lion.root.setEnabled(false)
    report(100)
    canvas.dataset.renderer = api
    canvas.dataset.adapter = adapter
  }
  const dimensions = () => `${engine.getRenderWidth(true)}×${engine.getRenderHeight(true)}`
  return { api, adapter, engine, canvas, quality, resize, draw, emit, screen, prepare, reset, dimensions }
}

export type View = Awaited<ReturnType<typeof createView>>
