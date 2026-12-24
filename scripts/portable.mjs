import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { extname, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { build } from 'esbuild'
import { skills } from '../source/langit/moves.ts'

const file = path => readFileSync(`source/${path}`)
const text = path => file(path).toString('utf8')
const mime = { '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' }
const uri = path => `data:${mime[extname(path)]};base64,${file(path).toString('base64')}`
const images = (dir, paths) => Object.fromEntries(paths.map(path => [path, uri(`${dir}/${path}`)]))
const forest = 'src/forest-stage/forest'
const assets = {
  artwork: images('assets', [...skills.map(s => s.icon), 'mistfang.webp', 'cinderhorn.webp', 'sunwarden.webp']),
  textures: images(forest, readdirSync(`source/${forest}`).filter(f => extname(f) in mime)),
  models: Object.fromEntries(['arka-langit', 'beast', 'mistfang', 'cinderhorn'].map(name =>
    [name, gzipSync(file(`assets/${name}.glb`), { level: 9 }).toString('base64')]))
}

const { outputFiles } = await build({
  entryPoints: ['source/langit/main.ts'], bundle: true, write: false, minify: true, target: 'es2022',
  format: 'iife', plugins: [{
    name: 'embedded-resources',
    setup(builder) {
      builder.onResolve({ filter: /\/resources\.js$/ }, () => ({ path: resolve('scripts/embedded.js') }))
    }
  }]
})

const css = text('langit/game.css')
  .replaceAll('font-display:swap', 'font-display:block')
  .replace(/url\(\.\.\/(vendor\/[^)]+)\)/g, (_, path) => `url(${uri(path)})`)
const js = [text('vendor/babylon.js'), text('vendor/loaders.js'), outputFiles[0].text]
  .join('\n;\n').replace(/<\/script/gi, '<\\/script')
const licenses = readdirSync('source/vendor').filter(name => /LICENSE|NOTICE/.test(name))
  .map(name => `${name}\n${text(`vendor/${name}`)}`).join('\n\n')
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;')
const html = text('index.html')
  .replace('<html lang="id">', '<html lang="id" data-theme="dark">')
  .replace(/\s*<link rel="preload"[^>]+>/g, '')
  .replace(/<link rel="stylesheet"[^>]+>/, () => `<style>${css}</style>`)
  .replace(/\s*<script [^>]*src="[^"]+"><\/script>/g, '')
  .replace(/\s*<a id="classic".*?<\/a>/, '')
  .replace(/"\.\/(assets\/[^"]+)"/g, (_, path) => `"${uri(path)}"`)
  .replace('</body>', () => `<template id="licenses"><pre>${licenses}</pre></template>
<script id="assets" type="application/json">${JSON.stringify(assets)}</script>
<script>${js}</script>
</body>`)
mkdirSync('dist', { recursive: true })
writeFileSync('dist/taman-langit.html', html)
console.log(`dist/taman-langit.html · ${(Buffer.byteLength(html) / 1048576).toFixed(1)} MiB`)
