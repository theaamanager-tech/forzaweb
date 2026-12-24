import { moves } from './moves.ts'
import { clamp } from './route.ts'
import type { Dungeon } from './dungeon.ts'

const B = BABYLON
type Point = BABYLON.Vector3

export interface Model {
  root: BABYLON.TransformNode
  nodes: Record<string, BABYLON.TransformNode>
  meshes: BABYLON.AbstractMesh[]
  clips: Record<string, { tracks: unknown[] }>
  skeleton: BABYLON.Skeleton
  pose: (body: Dungeon['hero'] | Dungeon['enemy'], dt: number) => void
  sample: (clip: string, seconds: number, dt: number, fade: number, loop: boolean) => void
  tint: (a: number, h: number, dusk: number, floor: number) => void
  socket: (name: string) => Point | null
}

function lightMesh(scene: BABYLON.Scene, name: string) {
  const mesh = new B.Mesh(name, scene)
  const mat = new B.StandardMaterial(name, scene)
  mat.disableLighting = true
  mat.emissiveColor = B.Color3.White()
  mat.backFaceCulling = false
  mat.transparencyMode = B.Material.MATERIAL_ALPHABLEND
  mat.disableDepthWrite = true
  mesh.material = mat
  mesh.isPickable = mesh.isVisible = false
  mesh.alwaysSelectAsActiveMesh = true
  mesh.applyFog = false
  mesh.alphaIndex = 49
  return { mesh, mat }
}

function echoes(scene: BABYLON.Scene, arka: Model) {
  const indices: number[] = []
  let count = 0
  for (const m of arka.meshes) {
    for (const i of m.getIndices()!) indices.push(count + i)
    count += m.getTotalVertices()
  }
  const snapshots = Array.from({ length: 3 }, () => {
    const { mesh, mat } = lightMesh(scene, 'Jejak Arka')
    const xyz = new Float32Array(count * 3)
    mesh.setVerticesData('position', xyz, true)
    mesh.setIndices(indices)
    mat.emissiveColor = new B.Color3(.22, .92, 1)
    return { mesh, mat, xyz, age: 1 }
  })
  let index = 0, last = -Infinity
  const world = new B.Vector3()
  function remember() {
    const snap = snapshots[index++ % snapshots.length]
    snap.age = 0
    let j = 0
    arka.skeleton.prepare(true)
    for (const m of arka.meshes) {
      const data = m.getPositionData(true)!
      const transform = m.computeWorldMatrix(true)
      for (let i = 0; i < data.length; i += 3) {
        B.Vector3.TransformCoordinatesFromFloatsToRef(data[i], data[i + 1], data[i + 2], transform, world)
        world.toArray(snap.xyz, j)
        j += 3
      }
    }
    snap.mesh.updateVerticesData('position', snap.xyz)
  }
  function update(game: Dungeon, dt: number) {
    const p = game.hero
    const lunging = p.action?.id === 'dash' && p.phase < .31 ||
      p.action?.id === 'riposte' && p.phase > .6 && p.phase < 1.18
    if (dt && (p.evade > .042 || lunging) && game.clock - last >= .067) {
      remember()
      last = game.clock
    }
    for (const s of snapshots) {
      s.age += dt
      s.mesh.isVisible = s.age < .227
      s.mat.alpha = .24 * Math.max(0, 1 - s.age / .227) ** 1.4
    }
  }
  function clear() {
    last = -Infinity
    for (const s of snapshots) {
      s.age = 1
      s.mesh.isVisible = false
    }
  }
  return { update, clear }
}

export function bladeEffects(scene: BABYLON.Scene, arka: Model) {
  const { mesh } = lightMesh(scene, 'Jejak Orison')
  mesh.hasVertexAlpha = true
  mesh.alphaIndex = 50
  const history: { hand: Point, blade: Point, at: number }[] = []
  const size = 28
  const pos = new Float32Array(size * 9)
  const rgba = new Float32Array(size * 12)
  const indices: number[] = []
  for (let i = 0; i < size - 1; i++) {
    for (let j = i * 3; j < i * 3 + 2; j++) indices.push(j, j + 3, j + 1, j + 1, j + 3, j + 4)
  }
  mesh.setVerticesData('position', pos, true)
  mesh.setVerticesData('color', rgba, true)
  mesh.setIndices(indices)
  mesh.subMeshes[0].setBoundingInfo(mesh.getBoundingInfo())
  const afterimage = echoes(scene, arka)
  const lerp = new B.Vector3()
  let last = -1

  function update(game: Dungeon, dt: number) {
    afterimage.update(game, dt)
    const { action, phase, serial } = game.hero
    if (last !== serial || !game.clock) history.length = 0
    last = serial
    const id = action?.id
    const rate = id === 'riposte' ? 2.5 : 1
    if (dt && id && moves[id].hits.some(t => phase >= t - .113 * rate && phase < t + .142 * rate)) {
      const hand = arka.socket('WeaponSocket.R')!, blade = arka.socket('BladeTip')!.subtractInPlace(hand)
      const prior = history.at(-1)
      if (prior) {
        const span = game.clock - prior.at
        const steps = Math.min(10, Math.round(span * 120))
        const dot = B.Vector3.Dot(prior.blade, blade) / (prior.blade.length() * blade.length())
        if (dot < -.985 || span > .12) history.length = 0
        else for (let i = 1; i < steps; i++) {
          const t = i / steps
          const shaft = new B.Vector3()
          B.Vector3.SlerpToRef(prior.blade, blade, t, shaft)
          history.push({ hand: B.Vector3.Lerp(prior.hand, hand, t), blade: shaft, at: prior.at + span*t })
        }
      }
      history.push({ hand, blade, at: game.clock })
    }
    const lifetime = id === 'riposte' ? .092 : .148
    while (history.length > size || history[0]?.at < game.clock - lifetime) history.shift()
    mesh.isVisible = history.length >= 2
    if (!mesh.isVisible) return
    const warm = id === 'solstice' || id === 'ultimate' || id === 'riposte'
    for (let i = 0; i < history.length; i++) {
      const { hand, blade, at } = history[i]
      const alpha = (1 - (game.clock - at) / lifetime) ** 2
      for (let j = 0; j < 3; j++) {
        const index = i * 3 + j
        blade.scaleToRef(j === 0 ? .28 : j === 1 ? .93 : 1.02, lerp)
        lerp.addInPlace(hand)
        lerp.toArray(pos, index * 3)
        const k = index * 4
        rgba[k] = warm || j === 2 ? 1 : .054
        rgba[k + 1] = j === 2 ? 1 : warm ? .58 : .86
        rgba[k + 2] = warm ? j === 2 ? .74 : .08 : 1
        rgba[k + 3] = alpha * (j === 0 ? .02 : j === 1 ? .61 : 1)
      }
    }
    mesh.subMeshes[0].indexCount = (history.length - 1) * 12
    mesh.updateVerticesData('position', pos)
    mesh.updateVerticesData('color', rgba)
  }

  function contact(x: number, y: number) {
    const base = arka.socket('WeaponSocket.R')!, tip = arka.socket('BladeTip')!
    const dx = tip.x - base.x, dy = tip.y - base.y
    const t = clamp(((x - base.x) * dx + (y - base.y) * dy) / Math.max(.001, dx * dx + dy * dy), .2, 1)
    const u = base.x + t * dx, v = base.y + t * dy
    return Math.hypot(x - u, y - v) < .82 ? { x: u, y: v } : { x, y }
  }
  function clear() {
    afterimage.clear()
    history.length = 0
    mesh.isVisible = false
  }
  return { update, contact, clear }
}
