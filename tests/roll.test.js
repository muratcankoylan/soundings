import assert from 'node:assert/strict'
import test from 'node:test'
import {reels,track,sidestep,split,wanted,reverse,inscription,rest,TALL} from '../walk/roll.js'

// The same shape as the catalogue rows, in a shuffled order.
function shelf(){
  const rows=[]
  for(let n=6643;n>=6565;n--)rows.push({frame:'AS11-44-'+n,label:'Frame '+n,
    note:(n<=6600?'Separation':n<=6620?'Lunar orbit':'Rendezvous')+' · Magazine 44 V · color · Zeiss Sonnar 250 mm f/5.6'})
  for(let n=5443;n<=5448;n++)rows.push({frame:'AS11-37-'+n,label:'Columbia '+n,note:'Eagle before landing · Magazine 37 R · color'})
  return rows
}
const {out,back}=reels(shelf()),film=track(out.map(f=>f.number))

test('the roll is 79 frames in number order, with an undated stretch in the middle',()=>{
  assert.equal(out.length,79)
  assert.deepEqual([out[0].number,out[78].number],[6565,6643])
  assert.ok(out.every((f,i)=>f.number===6565+i&&shelf()[f.index].frame===f.frame))
  assert.deepEqual(out.filter(f=>!f.dated).map(f=>f.number),Array.from({length:20},(_,i)=>6601+i))
  assert.deepEqual(back.map(f=>f.number),[5443,5444,5445,5446,5447,5448])
  assert.throws(()=>reels(shelf().filter(r=>r.frame!=='AS11-44-6610')),/6610/)
})

test('distance walked is the film transport, forwards and back',()=>{
  assert.equal(film.at(0).index,-1)
  let last=-1
  for(let m=0;m<=film.end;m+=.05){
    const {index,slip}=film.at(m)
    assert.ok(index===last||index===last+1,'no frame is skipped at '+m)
    assert.ok(slip>=0&&slip<=1);last=index
  }
  assert.equal(last,79,'the frame is empty again at the end')
  // The same place always shows the same frame, so walking back rewinds.
  for(const m of [3,11.4,27])assert.deepEqual(film.at(m),film.at(m))
  assert.equal(film.at(film.starts[40]+.01).index,40)
  assert.equal(film.at(film.starts[40]-.01).index,39)
  // It has to fit in the aisle from the usual place to stand.
  assert.ok(film.end<37,'the walk is '+film.end+' m')
})

test('the empty frame is left where the Earth on the end wall hangs in it',()=>{
  const earth={x:.15,y:3.16,z:-47.43}
  for(const eye of [{x:0,y:1.64,z:-39},{x:-1.4,y:1.64,z:-39.3},{x:1.2,y:1.64,z:-44}]){
    const p=rest(eye,.05,earth),far=Math.hypot(p.x-eye.x,p.z-eye.z)
    assert.ok(far>1&&far<2.1,'within a few steps '+far)
    // On the line of sight, and turned to the visitor.
    const k=(p.z-eye.z)/(earth.z-eye.z)
    assert.ok(Math.abs(eye.x+(earth.x-eye.x)*k-p.x)+Math.abs(eye.y+(earth.y-eye.y)*k-p.y)<1e-9)
    assert.ok(-Math.sin(p.bearing)*(p.x-eye.x)-Math.cos(p.bearing)*(p.z-eye.z)>.999*far)
    // The lit half is 2.4 m tall on the wall and has to fit the opening.
    assert.ok(2.4*k<TALL,'it fills '+2.4*k)
  }
  assert.equal(rest({x:0,y:1.64,z:-39},Math.PI,earth),null,'walking back to the door')
  assert.equal(rest({x:0,y:1.64,z:-9},0,earth),null,'too far to be seen')
})

test('a frame stands still in the gate between two pulls',()=>{
  assert.equal(film.at(film.starts[12]+.3).slip,1)
  assert.ok(film.at(film.starts[12]+.05).slip<.2)
})

test('steps are read along the window and not along the room',()=>{
  const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' '+b)
  let s=split({x:0,z:-4},{x:0,z:-5},0)
  near(s.forward,1);near(s.across,0)
  s=split({x:0,z:-4},{x:.5,z:-4},0)
  near(s.forward,0);near(s.across,.5)
  // Turned round at the end wall, the way back to the door is forwards.
  s=split({x:0,z:-40},{x:0,z:-39},Math.PI)
  near(s.forward,1);near(s.across,0)
})

test('one deliberate step to the side turns the window, and one back returns it',()=>{
  const lens=sidestep()
  lens.move(0,.2)
  assert.ok(lens.turn>0&&lens.turn<1&&!lens.over,'half a step shows both pictures')
  lens.move(0,.3)
  assert.ok(lens.over&&lens.turn===1)
  for(let i=0;i<20;i++)lens.move(.1,0)
  assert.ok(lens.over,'walking on keeps the other view')
  lens.move(0,-.5)
  assert.ok(!lens.over&&lens.turn===0)
  // A crooked walk is not a step aside.
  const drift=sidestep()
  for(let i=0;i<200;i++)drift.move(.05,.02)
  assert.equal(drift.turn,0)
  assert.equal(drift.over,false)
})

test('three scans ahead and one behind, in the direction of travel',()=>{
  assert.deepEqual(wanted(10,79,1),[10,11,12,13,9])
  assert.deepEqual(wanted(10,79,-1),[10,9,8,7,11])
  assert.deepEqual(wanted(-1,79,1),[0,1,2,3])
  assert.deepEqual(wanted(78,79,1),[78,77])
})

test('the view back from Eagle never claims to belong to a later part of the roll',()=>{
  assert.equal(reverse(0,out,back),0)
  assert.equal(reverse(35,out,back),5)
  for(const i of [36,55,56,78])assert.equal(reverse(i,out,back),5)
  for(let i=1;i<79;i++)assert.ok(reverse(i,out,back)>=reverse(i-1,out,back))
  assert.match(inscription('film',out[60],back[5])[1],/BEFORE LANDING/)
})

test('the plate states how well each frame is dated and never who took it',()=>{
  assert.match(inscription('film',out[5])[1],/SEPARATION, MINUTE UNKNOWN/)
  assert.match(inscription('film',out[40])[1],/HOUR UNKNOWN/)
  assert.match(inscription('film',out[70])[1],/RENDEZVOUS, MINUTE UNKNOWN/)
  assert.match(inscription('film',out[35])[1],/LENS/)
  for(const state of ['empty','tape','ready','after'])
    assert.doesNotMatch(inscription(state).join(' '),/took|taken by|photographer/i)
  for(const f of out)assert.doesNotMatch(inscription('film',f).join(' '),/Collins|took/i)
})
