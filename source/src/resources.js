export const artwork = file => `./assets/${file}`
export const forestTexture = file => new URL(`./forest-stage/forest/${file}`, import.meta.url).href

export function loadModel(scene, asset) {
  return BABYLON.SceneLoader.ImportMeshAsync('', './assets/', asset + '.glb', scene)
}
