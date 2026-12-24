import {createServer} from 'node:http'
import {createReadStream} from 'node:fs'
import {stat} from 'node:fs/promises'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {extname,resolve,sep} from 'node:path'

const root=fileURLToPath(new URL('.',import.meta.url))
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.glb':'model/gltf-binary','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.wav':'audio/wav','.json':'application/json','.svg':'image/svg+xml'}
let port=Number(process.argv[2]||4187)
const launch=process.argv.includes('--open')&&process.platform==='win32'
const server=createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://127.0.0.1')
    const route=url.pathname==='/'?'index.html':decodeURIComponent(url.pathname.slice(1))
    const file=resolve(root,route),type=mime[extname(file)]
    if(!['GET','HEAD'].includes(req.method)||!file.startsWith(root)||!type||file.includes(sep+'art'+sep))throw Error()
    const info=await stat(file)
    if(!info.isFile())throw Error()
    res.writeHead(200,{'Content-Type':type,'Content-Length':info.size,'Cache-Control':route.startsWith('vendor/')?'private,max-age=86400':'no-store','X-Content-Type-Options':'nosniff'})
    if(req.method==='HEAD')res.end()
    else createReadStream(file).on('error',()=>res.destroy()).pipe(res)
  }catch{res.writeHead(404);res.end()}
})
server.on('error',error=>{
  if(launch&&error.code==='EADDRINUSE'&&port<4199)server.listen(++port,'127.0.0.1')
  else throw error
})
server.on('listening',()=>{
  const url=`http://127.0.0.1:${port}/`
  console.log(`Silvershard: ${url}\nTekan Ctrl+C untuk menutup server.`)
  if(launch)spawn('explorer.exe',[url]).on('error',()=>console.log('Buka alamat di atas di browser.'))
})
server.listen(port,'127.0.0.1')
