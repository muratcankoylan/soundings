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
  // A dozen pixels to either side, as with a mouse that hardly moves on the desk: then it takes a third nod.
  const small=t=>during(t,1,2.8)?.03*Math.sin((t-1)*2*Math.PI*1.7):0
  assert.deepEqual(read(t=>[small(t),0]),['yes'])
  // Large, as most hands do it: a third of a turn there and back.
  assert.deepEqual(read(t=>[wave(t,.35),wave(t,.06)]),['yes'])
  assert.deepEqual(read(t=>[wave(t,.05),wave(t,.55)]),['no'])
})

// What a hand sends: strokes in pixels with a pause between them, .0026 rad for each,
// drawn a little to the side, and the eye that follows a moment later.
let seed=7
const chance=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648,mix=(a,b)=>a+(b-a)*chance()
function hand(strokes,{down=true,slant=.1}={}){
  const head=gesture(),said=[];let t=0,to=[0,0],at=[0,0],half=0,way=1
  const tick=(d,off=0)=>{
    to=down?[to[0]+d,to[1]+off]:[to[0]+off,to[1]+d]
    at=at.map((x,i)=>x+(to[i]-x)*(1-Math.exp(-14/60)))
    const answer=head.update(t,...at);if(answer)said.push(answer);if(head.half)half++
    t+=1/60
  }
  for(let i=0;i<30;i++)tick(0)
  for(const [px,seconds,pause] of strokes){
    const n=Math.max(2,Math.round(seconds*60));let done=0
    for(let i=1;i<=n;i++){const u=i/n,s=u*u*(3-2*u),d=(s-done)*px*.0026;done=s;tick(d,Math.abs(d)*slant*way)}
    for(let i=0;i<pause*60;i++)tick(0)
    way=-way
  }
  for(let i=0;i<48;i++)tick(0)
  return {said,half}
}
const nods=(times,px,seconds,pause)=>Array.from({length:times*2},(_,i)=>[(i%2?-1:1)*px*mix(.8,1.2),seconds*mix(.85,1.15),pause])

test('two nods with a mouse, a trackpad or a finger are understood, small or large',()=>{
  let seen=0,all=0
  for(const [what,px,seconds,pause] of [['mouse, small',[60,110],[.16,.26],[0,.05]],['mouse, usual',[110,260],[.18,.32],[0,.08]],
    ['mouse, large',[260,520],[.22,.4],[0,.1]],['trackpad',[80,240],[.2,.38],[.03,.16]],['trackpad, slow',[100,300],[.35,.55],[.05,.2]],['finger',[30,80],[.2,.4],[.02,.12]]])
    for(const down of [true,false])for(let i=0;i<40;i++){
      const made=nods(2,mix(...px),mix(...seconds),mix(...pause)),{said,half}=hand(made,{down,slant:mix(0,.3)})
      assert.deepEqual(said,[down?'yes':'no'],what+' '+JSON.stringify(made))
      // Before that it has said that it sees something.
      seen+=half>3?1:0;all++
    }
  assert.ok(seen>all*.97,seen+' of '+all)
})

test('what hands do while they look about is no answer',()=>{
  const wrong={}
  const others={
    'aim, overshoot and correct':()=>{const a=mix(150,700);return [[a,mix(.25,.6),mix(0,.05)],[-a*mix(.05,.25),mix(.12,.25),mix(0,.06)],[a*mix(.02,.1),.12,.3]]},
    'compare two prints':()=>{const a=mix(150,600);return [1,-1,1,-1].map(s=>[s*a*mix(.85,1.15),mix(.3,.6),mix(.35,1.2)])},
    'look down at the floor and back':()=>{const a=mix(150,500);return [[a,mix(.25,.5),mix(.4,1.5)],[-a*mix(.8,1.1),mix(.25,.5),.3]]},
    'look about':()=>Array.from({length:8},()=>[mix(-500,500),mix(.25,.7),mix(.1,.9)]),
    'a hand that trembles':()=>Array.from({length:24},()=>[mix(-14,14),mix(.08,.2),0])}
  for(const [what,make] of Object.entries(others)){
    wrong[what]=0
    for(let i=0;i<200;i++)if(hand(make(),{down:chance()<.4,slant:mix(0,.5)}).said.length)wrong[what]++
  }
  for(const [what,n] of Object.entries(wrong))assert.ok(n<=3,what+': '+n+' of 200')
})

test('looking around is not an answer',()=>{
  assert.deepEqual(read(()=>[0,0]),[])
  // Across the room, then back.
  assert.deepEqual(read(t=>[0,during(t,1,1.6)?.9*Math.sin((t-1)*Math.PI/.6):0]),[])
  // A slow sweep from print to print.
  assert.deepEqual(read(t=>[.06*Math.sin(t*1.1),.3*Math.sin(t*1.3)],12),[])
  // Wide and slow, as one looks along a wall and back again.
  assert.deepEqual(read(t=>[0,.9*Math.sin(t*2.4)],12),[])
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
