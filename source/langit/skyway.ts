import { lane, skyway } from './route.ts'

const B = BABYLON

export function createSkyway(scene: BABYLON.Scene) {
  const road = new B.TransformNode('Lintasan atas', scene)
  const chest = new B.TransformNode('Peti Serpih Fajar', scene)
  chest.parent = road
  const pieces = new Map<string, BABYLON.Mesh[]>()
  const ink = '#243855', gold = '#e79a37', sun = '#fff4b1', blue = '#28b8cf', light = '#a5fffa'

  function box(color: string, x: number, y: number, z: number, width: number, height: number, depth: number, tilt = 0) {
    const mesh = B.MeshBuilder.CreateBox('Ukiran', { width, height, depth }, scene)
    mesh.position.set(x, y, z)
    mesh.rotation.z = tilt
    if (!pieces.has(color)) pieces.set(color, [])
    pieces.get(color)!.push(mesh)
  }

  function combine(root: BABYLON.TransformNode) {
    for (const [color, meshes] of pieces) {
      const surface = B.Mesh.MergeMeshes(meshes, true)!
      const material = new B.StandardMaterial(root.name + color, scene)
      material.disableLighting = true
      material.emissiveColor = B.Color3.FromHexString(color)
      surface.material = material
      surface.isPickable = false
      surface.parent = root
    }
    pieces.clear()
  }

  for (const { left, right, top } of skyway) {
    const x = (left + right) / 2, width = right - left, z = lane(x) - .65
    box(ink, x, top - .11, z, width, .19, .8)
    box(blue, x, top - .065, z, width, .115, .85)
    box(light, x, top - .014, z, width, .035, .89)
    box(gold, x, top - .16, z, width + .07, .048, .92)
    for (const side of [-1, 1]) {
      const edge = x + side * (width / 2 - .15)
      box(ink, edge, top - .12, z, .35, .35, .93, Math.PI / 4)
      box(gold, edge, top - .12, z, .29, .29, .95, Math.PI / 4)
      box(light, edge, top - .12, z, .17, .17, .97, Math.PI / 4)
      box(sun, edge - side * .33, top - .23, z, .5, .035, .38, side * .24)
    }
    for (let i = -2; i <= 2; i++) box(light, x + i * .26, top - .275, z, .085, .085, .09, Math.PI / 4)
  }
  combine(road)

  box(ink, 0, .26, 0, .94, .57, .55)
  box('#ae4d22', 0, .26, .015, .83, .49, .55)
  for (const y of [.03, .34, .53]) box(gold, 0, y, 0, .96, .065, .64)
  for (const x of [-.37, .37]) box(sun, x, .27, 0, .066, .58, .66)
  box(gold, 0, .32, .34, .27, .27, .08, Math.PI / 4)
  box(light, 0, .32, .39, .14, .14, .07, Math.PI / 4)
  box(sun, 0, .97, 0, .24, .24, .12, Math.PI / 4)
  box(blue, 0, .97, .07, .16, .16, .12, Math.PI / 4)
  combine(chest)
  const middle = skyway[1]
  const x = (middle.left + middle.right) / 2
  chest.position.set(x, middle.top, lane(x) - .3)
  road.setEnabled(false)
  return (active: boolean, collected: boolean, time: number) => {
    road.setEnabled(active)
    if (!active) return
    chest.setEnabled(!collected)
    chest.position.y = middle.top + .06 + .041 * Math.sin(time * 3)
  }
}
