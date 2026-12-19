import test from 'node:test'
import assert from 'node:assert/strict'
import {intent,isIntent,rooms} from '../walk/guide-intent.js'
import {visit} from '../walk/guide.js'

test('voice and keyboard share a bounded catalogue address, distinct from a comparison or an alarm',()=>{
  for(const [request,expected] of [
    ['Find frame five nine three zero','locate_5930'],['Show me fifty nine thirty','bring_5930'],
    ['Can you take me to frame 59 30?','locate_5930'],['I want to see frame 5930','locate_5930'],
    ['Locate AS11-40-5882A','locate_AS11-40-5882A'],['Find S69-39601','locate_S69-39601'],
    ['Tell me about print 5930','info_5930'],['Where is frame 5930?','info_5930'],
    ['Find frame 5930 or 5931','clarify'],['Do not take me to 5930','refuse'],
    ['Show me the 1202 timeline','go_alarm'],['Compare 5930','show_image'],
    ['Show me what you see','scan'],['Dismiss the labels','unscan'],['Read the labels','marks'],
    ['What’s marked on our right?','mark_right'],['What can I see on my left?','look_left'],
    ['Go back to the original print','origin'],['Take me to the one we just passed','return_passed'],
    ['How far to go?','progress'],['Show the connections','links'],['Show me the visual match','image_peer'],
    ['DINO v2','image_peer'],['Take me to the title match','title_peer'],['Find the geometric match','overlapping']
  ]){
    assert.equal(intent(request,{frames:[]}),expected,request)
    assert.ok(isIntent(expected))
  }
  for(const action of ['locate_','locate_120','locate_999999','locate_../5930','locate_5930?x','info_https://x'])assert.ok(!isIntent(action))
  assert.notEqual(intent('Show me 1202'),'locate_1202')
})

function setup(){
  const rows=Array.from({length:5},(_,i)=>({
    frame:'AS11-40-'+(5930+i),id:'p'+i,name:'print '+i,detail:'detail '+i,
    facts:['fact '+i,'next fact '+i],x:9,y:.5+i*.45,z:1,location:'Bay one.'
  }))
  Object.assign(rows[0],{reason:'overlap',support:41,relation:'41 shared points.'})
  const atlas={
    byId:id=>rows.find(p=>p.id===id)??null,
    find:n=>rows.find(p=>p.frame===n||p.frame.endsWith('-'+n))??null,
    neighbour(p,mode){
      const i=rows.indexOf(p)
      return rows[i+({image:3,title:4,next:1,previous:-1,match:1})[mode]]??null
    },
    evidence:(a,b)=>a===rows[0]&&b===rows[1]?{image:725,title:292,points:41}:null
  }
  let room=rooms.photographs,centre=rows[0],answer='',state='idle',dest
  const tour=visit({room:()=>room,atlas,display:t=>answer=t,
    pose:()=>({x:12,y:1.64,z:3.6,yaw:-Math.PI/2,pitch:0}),
    read:(_,side)=>{const p=side==='left'?rows[1]:centre;return p?{id:p.id,kind:'photo'}:null},
    floor:{stop(){},leave(){},snapshot:()=>({})},
    catalog:{snapshot:()=>({frames:[]}),update(){},stop(){},steer(){}},
    route:{
      snapshot:()=>({state,distance:state==='moving'?3.2:0,waypoint:state==='moving'?[9,3.6]:null}),
      lead(d,m,p){state='moving';dest=p;return true},
      face(p){state='turning';dest=p;return true},cancel(){state='cancelled'}
    }})
  function look(i,ticks=4){
    centre=rows[i]
    for(let k=0;k<ticks;k++)tour.after(.17)
  }
  look(0)
  return {tour,rows,look,ask(s){tour.ask(s);return answer},get dest(){return dest},
    room(name){room=name;look(-1)},arrive(){state='arrived';centre=dest;tour.after(.17);return answer}}
}

test('a passing glimpse does not replace a sustained look or a specific side question',()=>{
  const f=setup(),s=()=>f.tour.view().sight
  const before=f.tour.view().revision
  f.look(2,1)
  f.look(0)
  assert.equal(s().last,null)
  f.look(1)
  assert.ok(f.tour.view().revision>before)
  f.look(-1)
  assert.equal(s().last,f.rows[1].frame)
  f.look(1)
  assert.equal(s().last,f.rows[0].frame)
  f.look(0)
  assert.match(f.ask('What’s the photo on my left?'),/5931/)
  f.look(0)
  assert.equal(f.ask('Tell me more'),'fact 1')
  f.look(0)
  assert.equal(f.ask('More'),'next fact 1')
  f.ask('Take me there')
  assert.equal(f.dest,f.rows[1])
  f.look(4)
  assert.equal(s().tracking,f.rows[1].frame)
  assert.match(f.ask('How far to go?'),/4 metres/)
  f.arrive()
  f.ask('What did we just pass?')
  f.look(1)
  assert.equal(s().tracking,f.rows[4].frame)
  f.ask('Take me back to the one we just passed')
  assert.equal(f.dest,f.rows[4])
  f.tour.leave()
  assert.deepEqual(s(),{frame:null,last:null,tracking:null,distance:null,scanning:false})
})

test('inspect in place, hold the source across model changes, step along the roll and respect gaps',()=>{
  const f=setup()
  assert.match(f.ask('Where is frame 5930?'),/Bay one/)
  assert.equal(f.dest,undefined)
  assert.match(f.ask('Show me the connections'),/41 matched points/)
  f.ask('Take me to the visual match')
  assert.equal(f.dest,f.rows[3])
  f.arrive()
  f.ask('Use the title')
  assert.equal(f.dest,f.rows[4])
  f.arrive()
  f.ask('Next frame')
  assert.equal(f.dest,f.rows[1])
  f.arrive()
  assert.match(f.ask('Why that one?'),/725.*292.*41.*0\.45/)
  f.ask('Next frame')
  assert.equal(f.dest,f.rows[2])
  f.arrive()
  f.ask('Previous frame')
  assert.equal(f.dest,f.rows[1])
  f.arrive()
  f.ask('Find frame 5934')
  f.arrive()
  assert.match(f.ask('Next frame'),/no verified/)
  assert.match(f.ask('Find the geometric match'),/no verified overlap/)
  assert.equal(f.tour.view().destination,null)
  f.room(rooms.shadow)
  assert.equal(f.tour.view().sight.tracking,null)
  assert.equal(f.tour.view().sight.anchor,undefined)
})

test('an explicit turn releases the old reference and hiding labels does not cancel a walk',()=>{
  const f=setup()
  f.ask('What am I looking at?')
  f.ask('Turn to my left')
  assert.equal(f.tour.view().sight.tracking,null)
  f.ask('Find frame 5930')
  f.ask('Hide labels')
  assert.equal(f.tour.visual().approach,null)
  assert.equal(f.tour.view().destination,'photographs')
  f.arrive()
  assert.equal(f.tour.visual().selected,null)
  assert.equal(f.tour.view().sight.frame,'AS11-40-5930')
})

test('sustained focus makes rank-one peers available without opening or moving the chart',()=>{
  const f=setup()
  const {sight}=f.tour.view()
  assert.deepEqual(sight.peers,{source:f.rows[0].frame,image:f.rows[3].frame,title:f.rows[4].frame,
    next:f.rows[1].frame,points:41})
  assert.equal(sight.anchor,undefined)
  assert.equal(f.dest,undefined)
  f.look(3)
  assert.equal(f.tour.view().sight.peers,undefined)
})
