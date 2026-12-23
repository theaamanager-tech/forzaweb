import {build} from 'esbuild'
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs'
import {Buffer} from 'node:buffer'

const out=process.env.DEST || 'game'
const gameName='index.html'
const read=f=>readFileSync(f,'utf8')
const test=process.argv.includes('--test')
const js=(await build({entryPoints:['src/main.js'],write:false,format:'iife',bundle:true,target:'es2020',
  define:{__TEST__:String(test)},minify:!test,legalComments:'none'})).outputFiles[0].text
const fonts={
  REGULAR:['barlow','600-normal'],CONDENSED:['barlow-condensed','800-normal'],
  RACE:['barlow','900-italic'],DIGITS:['barlow-condensed','800-italic']
}
const css=read('src/style.css').replace(/__(\w+)__/g,(_,key)=>{
  const [name,style]=fonts[key]
  return 'data:font/woff2;base64,'+readFileSync(`node_modules/@fontsource/${name}/files/${name}-latin-${style}.woff2`).toString('base64')
})
const license=read('node_modules/@fontsource/barlow/LICENSE')
const base=read('src/index.html').replace('__STYLE__',()=>css)
  .replace('__GAME__',()=>js.replace(/<\/script/gi,'<\\/script'))
  .replace('</body>',()=>`<template id="font-license">${license.replaceAll('&','&amp;').replaceAll('<','&lt;')}</template></body>`)

const media=['cabin','wheel','objects','materials','horizon','road','rain','island','views','garage','raster','nusa']
const formats={raster:['.wasm','application/wasm'],nusa:['.glb','model/gltf-binary']}
const web={},local={}
if(!test)mkdirSync(out+'/data',{recursive:true})
for(const key of media) {
  const [ext,type]=formats[key] || ['.webp','image/webp']
  const file=key+ext
  const buf=readFileSync('media/'+file)
  local[key]=`data:${type};base64,`+buf.toString('base64')
  web[key]='./data/'+file+'?rev='+buf.length
  if(!test)copyFileSync('media/'+file,out+'/data/'+file)
}
const html=assets=>base.replace('__CONFIG__',()=>`window.NUSA_ASSETS=${JSON.stringify(assets)}`)
const offline=html(local)
if(!test)writeFileSync(out+'/index.html',html(web))
mkdirSync('build',{recursive:true})
writeFileSync(test?'build/qa.html':gameName,offline)
console.log(`Bundle: ${(Buffer.byteLength(offline)/1048576).toFixed(1)} MB`)
