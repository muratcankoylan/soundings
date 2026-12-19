import {createServer} from 'node:http'
import {createReadStream,realpathSync,statSync,readFileSync} from 'node:fs'
import {resolve,sep,extname,join} from 'node:path'
import {randomBytes} from 'node:crypto'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {WebSocketServer} from 'ws'
import OpenAI from 'openai'
import {localTraces} from './trace.js'
import {pilot,allowance} from './pilot.js'

const here=fileURLToPath(new URL('.',import.meta.url))
const sdk=new Set(JSON.parse(readFileSync(join(here,'sdk.json'),'utf8')).map(p=>'/sdk/'+p))
const types={html:'text/html; charset=utf-8',css:'text/css',js:'application/javascript',mjs:'application/javascript',
  webm:'video/webm',mp4:'video/mp4',mp3:'audio/mpeg',json:'application/json',svg:'image/svg+xml',
  jpg:'image/jpeg',png:'image/png',woff2:'font/woff2',vtt:'text/vtt'}

export function serve({port=8079,site=resolve(here,'../_site'),service}){
  const base=realpathSync(site)
  const authority=()=> '127.0.0.1:'+server.address().port
  const server=createServer((req,res)=>{
    const miss=()=>{res.writeHead(404);res.end()}
    if(req.headers.host!==authority()||!['GET','HEAD'].includes(req.method))return miss()
    try{
      const path=decodeURIComponent(new URL(req.url,'http://'+authority()).pathname)
      let file
      if(service&&sdk.has(path))file=join(here,'node_modules/openai',path.slice(5))
      else{
        if(!path.startsWith('/soundings/'))return miss()
        file=realpathSync(resolve(base,path.slice(11)+(path.endsWith('/')?'index.html':'')))
        if(!file.startsWith(base+sep)||!statSync(file).isFile())return miss()
      }
      res.setHeader('Content-Type',types[extname(file).slice(1)]||'application/octet-stream')
      res.setHeader('X-Frame-Options','DENY')
      res.setHeader('Cross-Origin-Resource-Policy','same-origin')
      res.setHeader('Permissions-Policy','camera=(), microphone=(self)')
      res.setHeader('X-Content-Type-Options','nosniff')
      res.setHeader('Cache-Control','no-store')
      if(service&&file===join(base,'museum/index.html')){
        const test=service.testing?'<meta name="soundings-test-trace" content="local">':''
        return res.end(readFileSync(file,'utf8').replace('<head>','<head><meta name="voice-pilot" content="loopback">'+test))
      }
      const {size}=statSync(file)
      const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
      const start=Number(range?.[1]||0),end=range?.[2]?Math.min(Number(range[2]),size-1):size-1
      if(range&&start>end){res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end()}
      res.setHeader('Accept-Ranges','bytes')
      if(range){
        res.statusCode=206
        res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size)
      }
      res.setHeader('Content-Length',end-start+1)
      if(!size||req.method==='HEAD')return res.end()
      const stream=createReadStream(file,{start,end})
      res.on('close',()=>stream.destroy())
      stream.on('error',()=>res.destroy()).pipe(res)
    }catch{return miss()}
  })
  const wss=new WebSocketServer({noServer:true,maxPayload:40000,perMessageDeflate:false})
  server.on('upgrade',(req,socket,head)=>{
    if(!service||req.url!=='/visit'||req.headers.host!==authority()||
       req.headers.origin!=='http://'+authority()||wss.clients.size>=4)return socket.destroy()
    wss.handleUpgrade(req,socket,head,ws=>service.accept(ws))
  })
  return server.listen(port,'127.0.0.1')
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const port=Number(process.env.PORT||8079)
  let service
  if(process.env.SOUNDINGS_VISITS){
    const code=randomBytes(6).toString('hex')
    const client=new OpenAI({maxRetries:0,baseURL:'https://api.openai.com/v1',logLevel:'off'})
    // An operator may assign an independently prepaid local test batch.
    const batch=process.env.SOUNDINGS_TEST_BATCH||''
    if(batch&&!/^[a-z0-9-]{1,64}$/.test(batch))throw Error('Invalid test batch name')
    const reserve=allowance(resolve(here,'.visits',batch),Number(process.env.SOUNDINGS_VISITS))
    const traces=process.env.SOUNDINGS_TRACE_DIR?localTraces(process.env.SOUNDINGS_TRACE_DIR):null
    service=pilot({client,reserve,code,traces})
    console.log('Private access code (expires when you quit)',code)
  }
  const server=serve({port,service})
  server.on('listening',()=>console.log('http://127.0.0.1:'+server.address().port+'/soundings/museum/'))
  for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{
    service?.stop();server.close()
    setTimeout(()=>process.exit(),24000).unref()
  })
}
