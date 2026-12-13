import {test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {preview} from '../serve.js'

test('only the local demo and its dependencies are served',async t=>{
  const server=preview().listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>server.close())
  const origin='http://127.0.0.1:'+server.address().port
  const home=await fetch(origin)
  assert.equal(home.url,origin+'/demo/')
  assert.match(await home.text(),/room\.js/)
  for(const file of ['demo/score.js','walk/body.js','node_modules/three/build/three.module.js']){
    const head=await fetch(origin+'/'+file,{method:'HEAD'})
    assert.equal(head.status,200)
    assert.match(head.headers.get('content-type'),/javascript/)
  }
  for(const file of ['.git/config','.env','data/catalogue.json','walk/index.html','serve.js','package.json'])
    assert.equal((await fetch(origin+'/'+file)).status,404)
  assert.equal((await fetch(origin+'/demo/',{method:'POST'})).status,405)
})
