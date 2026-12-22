import assert from 'node:assert/strict'
import test from 'node:test'
import {gesture,memory,pressed} from '../walk/asking.js'

// Sample a head or mouse at 60 Hz. Each path returns [pitch, yaw] in radians.
function read(path,seconds=4){
  const head=gesture(),found=[]
  for(let t=0;t<seconds;t+=1/60){
    const said=head.update(t,...path(t))
    if(said)found.push(said)
  }
  return found
}
const during=(t,a,b)=>t>a&&t<b

test('a nod means yes and a shaken head means no',()=>{
  const wave=(t,size)=>during(t,1,2.2)?size*Math.sin((t-1)*2*Math.PI*1.7):0
  assert.deepEqual(read(t=>[wave(t,.08),wave(t,.01)]),['yes'])
  assert.deepEqual(read(t=>[wave(t,.015),.4+wave(t,.09)]),['no'])
  // Small, as with a mouse on a desk.
  assert.deepEqual(read(t=>[wave(t,.03),0]),['yes'])
})

test('looking around is not an answer',()=>{
  assert.deepEqual(read(()=>[0,0]),[])
  // Across the room, then back.
  assert.deepEqual(read(t=>[0,during(t,1,1.6)?.9*Math.sin((t-1)*Math.PI/.6):0]),[])
  // A slow sweep from print to print.
  assert.deepEqual(read(t=>[.06*Math.sin(t*1.1),.3*Math.sin(t*1.3)],12),[])
  // Wide arcs, however quick.
  assert.deepEqual(read(t=>[0,.5*Math.sin(t*9)]),[])
  // A circle is neither.
  assert.deepEqual(read(t=>[.1*Math.sin(t*9),.1*Math.cos(t*9)]),[])
  // A tremor too small to be meant.
  assert.deepEqual(read(t=>[.008*Math.sin(t*30),.006*Math.sin(t*23)]),[])
})

test('aiming at something, overshooting and coming back is not an answer',()=>{
  // A drag: there, a little back, a little further. Each leg takes a sixth of a second.
  const legs=list=>t=>{
    let at=0,k=(t-1)*6
    for(const leg of list){if(k<=0)break;at+=leg*Math.min(1,k);k--}
    return at
  }
  for(const list of [[.12,-.05,.03],[.2,-.08,.04],[.1,-.1,.06]]){
    const path=legs(list)
    assert.deepEqual(read(t=>[0,-path(t)]),[],'sideways '+list)
    assert.deepEqual(read(t=>[path(t),0]),[],'up '+list)
  }
})

test('a pause after an answer keeps one gesture from counting twice',()=>{
  const nod=(t,from,to)=>during(t,from,to)?.08*Math.sin((t-from)*2*Math.PI*2):0
  assert.deepEqual(read(t=>[nod(t,1,4),0],6),['yes'])
  assert.deepEqual(read(t=>[nod(t,1,2),nod(t,3,4)],6),['yes','no'])
})

test('the keys on the sign follow the letter, whatever the keyboard',()=>{
  assert.ok(pressed({key:'y',code:'KeyY'},'y'))
  assert.ok(pressed({key:'Y',code:'KeyY'},'y'))
  // A German keyboard.
  assert.ok(pressed({key:'y',code:'KeyZ'},'y'))
  assert.ok(!pressed({key:'z',code:'KeyY'},'y'))
  // A Russian one has no Latin letters.
  assert.ok(pressed({key:'н',code:'KeyY'},'y'))
  assert.ok(!pressed({key:'Shift',code:'ShiftLeft'},'n'))
})

function shelf(text=null){
  const saved=new Map(text==null?[]:[['soundings.words',text]])
  return {getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v),saved}
}
test('answers are kept by word and photograph, and can be forgotten',()=>{
  const storage=shelf(),rows=new Map([['AS11-40-5877',12],['AS11-40-5882',30]]),first=memory(storage)
  first.save('footprint','AS11-40-5877',[1,0]);first.save('footprint','AS11-40-5882',[0,1])
  const again=memory(storage)
  assert.deepEqual([...again.recall('footprint',rows)],[[12,[1,0]],[30,[0,1]]])
  assert.equal(again.recall('constructor',rows).size,0)
  assert.equal(again.count,2)
  again.forget()
  assert.equal(memory(storage).count,0)
})

test('damaged or blocked storage starts empty',()=>{
  assert.equal(memory(shelf('{"footprint":{"AS11-40-5877":[1,-4]}}')).count,0)
  assert.equal(memory(shelf('{"footprint":7')).count,0)
  assert.equal(memory(null).count,0)
  const blocked={getItem(){throw Error('denied')},setItem(){throw Error('denied')}}
  const own=memory(blocked);own.save('moon','AS11-44-6674',[1,0])
  assert.equal(own.count,1)
})
