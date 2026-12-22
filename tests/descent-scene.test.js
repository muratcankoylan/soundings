import test from 'node:test'
import assert from 'node:assert/strict'
import {scene} from '../walk/scene-descent.js'
import {shelve,neighbour} from '../walk/chorus.js'
import {lines} from '../walk/friend-lines.js'

// A page small enough for one form.
class Element extends EventTarget{
  constructor(){super();Object.assign(this,{style:{},hidden:false,value:'',children:[],checked:false})}
  append(...kids){this.children.push(...kids)}
  setAttribute(){}
  focus(){globalThis.document.activeElement=this}
  closest(){return null}
}
function rig(t){
  const nodes=new Map(),el=id=>nodes.get(id)??nodes.set(id,new Element()).get(id)
  const old=[globalThis.document,globalThis.window,globalThis.matchMedia]
  globalThis.document={createElement:()=>new Element(),activeElement:null}
  globalThis.window=new EventTarget()
  globalThis.matchMedia=()=>({matches:false})
  t.after(()=>{[globalThis.document,globalThis.window,globalThis.matchMedia]=old})
  // Six sleeves by sound. The third says nothing in the machine's book.
  const names=['a','b','c','d','e','f'],words={a:'at the earth right out our front window',b:'radar out of front window',d:'our personal car',e:'2,900',f:'2,900'}
  const rows=names.map((id,i)=>({id,channel:'HR1.0'+i+' DESK',match:i<4,captioned:id in words,line:id==='c'?0:.9-i*.1}))
  const line=[...rows].sort((a,b)=>b.line-a.line),notes=new Map(),log=[]
  const state={at:null,row:null,passes:0,stay:0,sounding:false,phase:0}
  let order=rows,pinned=false
  const sing={state,notes,resting:false,turning:false,uncut:{at:null,pending:false},z:0,
    get order(){return order},caption:r=>words[r.id]??null,
    spot:id=>{const index=order.findIndex(r=>r.id===id);return {index,side:index%2?1:-1,x:0,z:-11.22-(index>>1)*.399}},
    hush(_,then){log.push('hush');then?.()},speak(){},wake(){},limit(){},hold(v){log.push('hold '+v)},
    pin(v){pinned=v},carry(id){log.push('carry '+id)},draft(id,text){log.push('draft '+text)},
    write(id,text){
      const row=rows.find(r=>r.id===id),{id:mate,shared}=neighbour(text,line.filter(r=>r!==row),r=>words[r.id])
      const note={text,hung:false,beside:mate,shared};notes.set(id,note);return note
    },
    drop(){order=shelve(line,notes);bank.stats.mode='line'},
    hang(){for(const n of notes.values())n.hung=true},
    refile(){this.hang();order=shelve(line,notes)},
    sort(){return true}}
  const bank={sing,stats:{mode:'sound',runs:0},use:async()=>true}
  const friend={said:[],walk:{said:new Set()},question:null,asking:null,speaking:false,
    line:id=>lines[id].text,say(id){friend.said.push(id);friend.walk.said.add(id)},unsay(){},wave(){},hold(v){log.push('radio')},
    ask(q){friend.question=q;friend.asking={id:q.id}},dismiss(){friend.question=friend.asking=null},go(){},lead(){}}
  const room=scene({friend,wings:{bank},el,reduced:false,record(){},walker:{pose:()=>me}})
  const me={x:.2,z:-11.2,yaw:0,still:2,busy:false}
  const run=(seconds,step=.05)=>{for(let t=0;t<seconds;t+=step){state.stay+=step;room.update(step,me)}}
  const face=i=>Object.assign(state,{at:i,row:order[i],stay:0,passes:0,sounding:!!order[i]?.match})
  return {room,friend,sing,bank,state,me,run,face,log,rows,el,get order(){return order},get pinned(){return pinned}}
}

test('a silent sleeve gets one question, and the answer finds its place on the rail',t=>{
  const r=rig(t)
  r.room.enter(false);r.run(6)
  assert.deepEqual(r.friend.said,['descent.come'])
  r.face(2);r.run(2)
  assert.equal(r.friend.question,null,'one whole pass comes first')
  r.state.passes=1;r.run(4)
  assert.equal(r.friend.asking?.id,'descent.ask')
  assert.ok(r.pinned)
  // An empty answer keeps the question open.
  assert.equal(r.friend.question.words('  <>  '),false)
  assert.equal(r.friend.question.words('at the earth right out our front window'),'descent.yours')
  r.friend.dismiss()
  assert.equal(r.sing.notes.get('c').beside,'a')
  // Its own line can be read first. Then it drops to the silent ones, and only
  // after that it comes back.
  r.run(4);assert.equal(r.bank.stats.mode,'sound')
  r.run(3)
  assert.equal(r.bank.stats.mode,'line')
  assert.equal(r.order.at(-1).id,'c')
  assert.ok(r.friend.said.includes('descent.fell'))
  r.run(12)
  assert.equal(r.order.findIndex(x=>x.id==='c')-r.order.findIndex(x=>x.id==='a'),2)
  assert.ok(r.friend.said.includes('descent.compare'))
  assert.equal(r.log.filter(s=>s.startsWith('carry')).at(-1),'carry null')
})

test('words like nobody else’s stay with the silent tapes',t=>{
  const r=rig(t)
  r.room.enter(true);r.face(2);r.state.passes=1;r.run(5)
  assert.equal(r.friend.question.words('zebra'),'descent.yours')
  r.friend.dismiss();r.run(14)
  assert.equal(r.order.at(-1).id,'c')
  assert.ok(r.friend.said.includes('descent.alone'))
  assert.ok(!r.friend.said.includes('descent.compare'))
})

test('nobody speaks over the uncut run, and only a finished one earns the last line',t=>{
  const r=rig(t)
  r.room.enter(true);r.run(1)
  r.me.z=-31.3;r.friend.said.length=0
  r.sing.uncut.at=0;r.run(14)
  assert.deepEqual(r.friend.said,[])
  assert.equal(r.room.hear('sort the tapes by sound'),null)
  r.sing.uncut.at=null;r.run(1)
  assert.deepEqual(r.friend.said,[],'walked away early')
  r.sing.uncut.at=0;r.run(1);r.bank.stats.runs=1;r.sing.uncut.at=null;r.run(1)
  assert.deepEqual(r.friend.said,['descent.six'])
})

test('asked for help, the room answers in words',t=>{
  const r=rig(t)
  assert.equal(r.room.hint(),lines['descent.hint'].text)
  let spoken=0
  r.sing.speak=()=>spoken++
  r.room.leave()
  assert.equal(spoken,1,'a line that waited for a gap does not follow the visitor out')
})

test('walking away or walking alone puts the question away',t=>{
  const r=rig(t)
  r.room.enter(true);r.face(2);r.state.passes=1;r.run(5)
  assert.equal(r.friend.asking?.id,'descent.ask')
  r.me.z-=5;r.run(.2)
  assert.equal(r.friend.asking,null)
  assert.ok(!r.pinned)
  r.room.leave()
  assert.ok(r.log.includes('hold false'))
  const q=rig(t)
  q.el('alone').checked=true;q.room.enter(false)
  assert.deepEqual(q.friend.said,[])
  assert.ok(!q.log.includes('hold true'))
})

test('a question about a tape that is sent away gives the tape and the page back',t=>{
  for(const away of [r=>r.friend.dismiss(),r=>r.friend.ask({id:'photographs.walk'})]){
    const r=rig(t)
    r.room.enter(false);r.run(6);r.face(2);r.state.passes=1;r.run(4)
    assert.equal(r.friend.asking?.id,'descent.ask')
    // A nod goes on asking.
    r.friend.question.yes();r.run(.2)
    assert.equal(r.friend.asking?.id,'descent.ask');assert.ok(r.pinned)
    away(r);r.run(.2)
    assert.equal(r.room.snapshot().phase,'walk')
    assert.equal(r.pinned,false)
  }
})
