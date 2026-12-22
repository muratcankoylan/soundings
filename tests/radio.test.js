import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync, readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {script} from '../walk/script.js'
import {history,itinerary} from '../walk/programme.js'

test('exported client matches the reviewed source manifest',()=>{
  const hashes=JSON.parse(readFileSync(new URL('./walk-hashes.json',import.meta.url)))
  const client=readdirSync(new URL('../walk/',import.meta.url),{recursive:true})
    .filter(name=>/\.(?:js|css|html)$/.test(name)).map(name=>name.replaceAll('\\','/'))
  assert.deepEqual(Object.keys(hashes).sort(),client.sort())
  for(const [file,hash] of Object.entries(hashes)){
    const bytes=readFileSync(new URL('../walk/'+file,import.meta.url))
    assert.equal(createHash('sha256').update(bytes).digest('hex'),hash,file)
  }
})

function session(){
  let stored
  return {getItem:()=>stored,setItem:(_,value)=>{stored=value}}
}

test('six chapters play in order with a fresh visitor on every cut',()=>{
  const storage=session()
  assert.equal(new Set(script.map(r=>r.chapter)).size,6)
  assert.equal(script.length,26)
  let end=0
  for(const r of script){
    assert.ok(r.start>=end)
    end=r.start+r.duration
    const plan=itinerary(script,history(storage,'test'),[],77)
    const item=plan.next()
    assert.equal(item.id,r.id)
    plan.commit(item,true)
  }
  assert.equal(itinerary(script,history(storage,'test'),[],77).next(),null)
})

test('the open archive stays with a desk until the exchange is over',()=>{
  const desks=['HR1.01 Fixture A','HR2.02 Fixture B']
  // One desk asks at 0:50, hears the answer in the next minute and talks on.
  const survey={count:8,minutes:[
    [0,[[0,50000,4000,1],[1,51000,900,2]]],
    [60,[[0,1000,2000,3],[0,4000,1000,4],[0,6000,1000,5],[0,8000,1000,6],[1,30000,1000,7]]],
    [120,[[1,1000,1000,8]]]]}
  const plan=itinerary([],history(session(),'test'),desks,77)
  plan.load(survey)
  const heard=[]
  let r
  while(r=plan.next()){heard.push(r.phrase);plan.commit(r,true);if(heard.length===2)assert.equal(plan.reply().wait,1)}
  // Four turns at most, then somewhere else.
  assert.deepEqual(heard.slice(0,4),[1,3,4,5])
  assert.ok(![6].includes(heard[4]))
  const cut=itinerary([],history(session(),'test'),desks,77)
  cut.load(survey);r=cut.next();cut.commit(r,true)
  assert.equal(cut.reply().phrase,3)
  cut.leave()
  assert.equal(cut.reply(),null)
})

test('a failed cut is bypassed, a heard phrase survives reload, and the survey ends',()=>{
  const store=session()
  const desks=['HR1.01 Fixture A','HR2.02 Fixture B']
  const survey={count:4,minutes:[[0,[[0,0,1200,1],[1,12000,3100,2]]],[60,[[1,1000,900,3],[0,22000,900,3]]]]}
  const plan=itinerary([],history(store,'test'),desks,77)
  assert.throws(()=>plan.load({...survey,count:1}))
  plan.load(survey)
  const failed=plan.next()
  plan.commit(failed,false)
  const played=plan.next()
  assert.equal(played.phrase,3)
  plan.commit(played,true)
  const last=plan.next()
  assert.notEqual(last.phrase,failed.phrase)
  plan.commit(last,true)
  assert.equal(plan.next(),null)
  const other=itinerary([],history(store,'test'),desks,77)
  other.load(survey)
  assert.equal(other.next().phrase,failed.phrase)
})
