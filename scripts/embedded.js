const assets = JSON.parse(document.getElementById('assets').textContent)
export const artwork = file => assets.artwork[file]
export const forestTexture = file => assets.textures[file]

export async function loadModel(scene, asset) {
  const zipped = Uint8Array.from(atob(assets.models[asset]), c => c.charCodeAt(0))
  const stream = new Blob([zipped]).stream().pipeThrough(new DecompressionStream('gzip'))
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer())
  return BABYLON.SceneLoader.ImportMeshAsync('', '', bytes, scene, undefined, '.glb')
}
