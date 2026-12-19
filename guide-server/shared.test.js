import test from 'node:test'
import assert from 'node:assert/strict'
import {chmodSync,mkdtempSync,realpathSync,rmSync,symlinkSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {WebSocketServer} from 'ws'
import {gateway,sharedConfig} from './shared.js'

const host='voice.example.org',voiceOrigin='https://'+host,museumOrigin='https://museum.example.org'
const origins={voiceOrigin,museumOrigin}

test('both origins require canonical HTTPS DNS names without paths or ports',()=>{
  const label='a'.repeat(63)
  assert.doesNotThrow(()=>gateway({voiceOrigin:'https://voice.io',museumOrigin:'https://museum.'+label}))
  for(const origin of [undefined,'null','http://museum.example.org','https://localhost','https://node.localhost',
    'https://127.0.0.1','https://[::1]','https://a.b','https://host.a1','https://host.x-y',
    'https://host.'+label+'a','https://'+[label,label,label,label].join('.'),
    'https://-host.org','https://a..org','https://a_b.org','https://A.org',
    'https://user@'+host,voiceOrigin+':443',voiceOrigin+':8080',voiceOrigin+'/',voiceOrigin+'/visit',
    voiceOrigin+'?invite',voiceOrigin+'#section']){
    for(const key of ['voiceOrigin','museumOrigin'])
      assert.throws(()=>gateway({...origins,[key]:origin}),undefined,key+' '+origin)
  }
})

test('the shared server requires a bounded visit allowance and private state outside the checkout',t=>{
  const dir=mkdtempSync(join(tmpdir(),'soundings-state-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const env={SOUNDINGS_VOICE_ORIGIN:voiceOrigin,SOUNDINGS_MUSEUM_ORIGIN:museumOrigin,
    SOUNDINGS_STATE_DIR:dir,SOUNDINGS_VISITS:'1'}
  const config={...origins,state:realpathSync(dir),port:8080,limit:1}
  assert.deepEqual(sharedConfig(env),config)
  assert.deepEqual(sharedConfig({...env,PORT:'65535',SOUNDINGS_VISITS:'20'}),{...config,port:65535,limit:20})
  for(const SOUNDINGS_VISITS of [undefined,'','0','-1','1.5','21','Infinity'])
    assert.throws(()=>sharedConfig({...env,SOUNDINGS_VISITS}))
  for(const PORT of ['','0','65536','8e3','8079.1'])
    assert.throws(()=>sharedConfig({...env,PORT}))
  for(const key of ['SOUNDINGS_VOICE_ORIGIN','SOUNDINGS_MUSEUM_ORIGIN'])
    assert.throws(()=>sharedConfig({...env,[key]:undefined}))

  const root=fileURLToPath(new URL('../',import.meta.url))
  const inside=mkdtempSync(join(root,'guide-server','.shared-test-'))
  t.after(()=>rmSync(inside,{recursive:true,force:true}))
  const file=join(dir,'file'),link=join(dir,'checkout')
  writeFileSync(file,'',{mode:0o600})
  symlinkSync(inside,link,'dir')
  for(const SOUNDINGS_STATE_DIR of [undefined,'.',root,inside,link,file,join(dir,'missing')])
    assert.throws(()=>sharedConfig({...env,SOUNDINGS_STATE_DIR}))
  try{
    for(const mode of [0o750,0o701,0o500,0o600]){
      chmodSync(dir,mode)
      assert.throws(()=>sharedConfig(env))
    }
  }finally{chmodSync(dir,0o700)}
})

// Keep the real upgrade policy and simulate only ws connection tracking.
function fixture(t){
  const accept=t.mock.fn()
  const upgrade=t.mock.method(WebSocketServer.prototype,'handleUpgrade',function(req,socket,head,done){
    const ws={close:()=>this.clients.delete(ws)}
    this.clients.add(ws)
    done(ws)
  })
  const server=gateway({...origins,service:{accept}})
  assert.equal(server.listening,false)
  function attempt({url='/visit',method='GET',...headers}={},allowed=true){
    const destroy=t.mock.fn(),before=accept.mock.callCount()
    server.emit('upgrade',{url,method,headers:{host,origin:museumOrigin,'x-forwarded-proto':'https',...headers}},
      {destroy},Buffer.alloc(0))
    assert.equal(destroy.mock.callCount(),allowed?0:1)
    assert.equal(upgrade.mock.callCount(),before+Number(allowed))
    assert.equal(accept.mock.callCount(),before+Number(allowed))
    return accept.mock.calls[before]?.arguments[0]
  }
  return {server,attempt}
}

test('only the exact museum, voice host, TLS proxy and /visit can reach the pilot',t=>{
  const {server,attempt}=fixture(t)
  for(const url of ['/','/visit','/sdk/live/webrtc.mjs','/invitations']){
    const res={writeHead:t.mock.fn(),end:t.mock.fn()}
    server.emit('request',{url,method:'GET',headers:{host}},res)
    assert.deepEqual(res.writeHead.mock.calls[0].arguments,[404])
    assert.deepEqual(res.end.mock.calls[0].arguments,[])
  }
  for(const req of [{method:'POST'},{url:'/visit/'},{url:'/visit?code=test'},{url:'/other'},
    {origin:undefined},{origin:'null'},{origin:voiceOrigin},{origin:museumOrigin+'.example.net'},
    {origin:'http://museum.example.org'},{host:undefined},{host:host+':443'},{host:'other.org','x-forwarded-host':host},
    {'x-forwarded-proto':undefined},{'x-forwarded-proto':'http'},{'x-forwarded-proto':'https,http'}])
    attempt(req,false)
  attempt().close()
})

test('eight concurrent connections occupy all slots until one closes',t=>{
  const {attempt}=fixture(t)
  const sockets=Array.from({length:8},()=>attempt())
  attempt({},false)
  sockets[0].close()
  attempt().close()
})

test('the 30-upgrade limit uses a rolling minute across closed connections',t=>{
  t.mock.timers.enable({apis:['Date'],now:1000})
  const {attempt}=fixture(t)
  attempt({origin:'null'},false)
  attempt().close()
  t.mock.timers.tick(1000)
  for(let i=1;i<30;i++)attempt().close()
  attempt({},false)
  t.mock.timers.tick(58999)
  attempt({},false)
  t.mock.timers.tick(1)
  attempt().close()
  attempt({},false)
  t.mock.timers.tick(1000)
  attempt().close()
})
