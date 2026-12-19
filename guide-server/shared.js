import {createServer} from 'node:http'
import {isAbsolute,join,sep} from 'node:path'
import {realpathSync,statSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {WebSocketServer} from 'ws'
import OpenAI from 'openai'
import {pilot,allowance} from './pilot.js'
import {invitations} from './invitations.js'

const root=realpathSync(fileURLToPath(new URL('../',import.meta.url)))
function host(origin){
  const url=new URL(origin)
  const name=url.hostname
  if(url.protocol!=='https:'||origin!==url.origin||url.port||name.length>253||!name.includes('.')||
     name.endsWith('.localhost')||!/^[a-z]{2,63}$/.test(name.split('.').at(-1))||
     name.split('.').some(label=>!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)))
    throw Error('Use a canonical HTTPS origin with a DNS name and no path or port')
  return name
}

// This process serves no files. A local TLS proxy owns the public socket.
// Never trust forwarded headers from a directly exposed HTTP listener.
export function gateway({voiceOrigin,museumOrigin,service}){
  const authority=host(voiceOrigin)
  host(museumOrigin)
  const server=createServer((_req,res)=>{res.writeHead(404);res.end()})
  const wss=new WebSocketServer({noServer:true,maxPayload:40000,perMessageDeflate:false})
  const attempts=[]
  server.on('upgrade',(req,socket,head)=>{
    const h=req.headers,now=Date.now()
    while(attempts.length&&now-attempts[0]>=60000)attempts.shift()
    if(req.method!=='GET'||req.url!=='/visit'||h.host!==authority||h.origin!==museumOrigin||
       h['x-forwarded-proto']!=='https'||wss.clients.size>=8||attempts.length>=30)return socket.destroy()
    attempts.push(now)
    wss.handleUpgrade(req,socket,head,ws=>service.accept(ws))
  })
  return server
}

export function sharedConfig(env){
  const {SOUNDINGS_VOICE_ORIGIN:voiceOrigin,SOUNDINGS_MUSEUM_ORIGIN:museumOrigin,
    SOUNDINGS_STATE_DIR:dir,SOUNDINGS_VISITS:count,PORT='8080'}=env
  host(voiceOrigin)
  host(museumOrigin)
  if(!dir||!isAbsolute(dir)||!/^([1-9]|1\d|20)$/.test(count)||!/^\d+$/.test(PORT)||+PORT<1||+PORT>65535)
    throw Error('Set an absolute state directory, 1–20 visits and a valid port')
  const state=realpathSync(dir)
  if(state===root||state.startsWith(root+sep)||!statSync(state).isDirectory()||(statSync(state).mode&0o777)!==0o700)
    throw Error('Use a private persistent directory outside the checkout with mode 0700')
  return {voiceOrigin,museumOrigin,state,limit:Number(count),port:Number(PORT)}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const config=sharedConfig(process.env)
  const client=new OpenAI({maxRetries:0,baseURL:'https://api.openai.com/v1',logLevel:'off'})
  const reserve=allowance(join(config.state,'visits'),config.limit,{requireSettled:true})
  const invites=invitations(join(config.state,'invitations'))
  const service=pilot({client,reserve,invites})
  const server=gateway({...config,service})
  server.listen(config.port,'127.0.0.1',()=>console.log('Invitation service listening behind TLS proxy'))
  for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{
    service.stop()
    server.close()
    setTimeout(()=>process.exit(),25000).unref()
  })
}
