import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {LAMP,PAINTED,developer} from '../walk/develop.js'
import {atlas,finish} from '../walk/finish.js'
import {opening} from '../walk/moon/gate.js'
import {merge} from '../walk/merge.js'
import {beside,lamp} from '../walk/objects.js'
import {seam} from '../walk/light.js'
import {grounds} from '../walk/practical.js'
import {worktops} from '../walk/reading.js'
import {burn,glow,row} from '../walk/shadow-lamps.js'
import {box,joined,ware} from '../walk/shadow-ware.js'
import {field,ways,waysAt} from '../walk/shadow-ways.js'
import {gates} from '../walk/view.js'

const {layout}=JSON.parse(readFileSync(new URL('../museum/room/room.json',import.meta.url))),{parts,emitters}=worktops(layout)
const named=end=>parts.filter(b=>b.name.endsWith(end))

test('the floor is worn before every door and table, and dull where nobody goes',()=>{
  const used=field(),at=(x,z)=>used[Math.round(4*(z+8))*65+Math.round(4*(x+8))]
  assert.ok(used.every(v=>v>=-1&&v<=1))
  const doors=gates.filter(g=>g.room==='Shadow').map(g=>g.box.getCenter(new T.Vector3()))
  assert.equal(doors.length,4)
  for(const {x,z} of doors)assert.ok(at(x&&Math.sign(x)*7.2,x?z:Math.sign(z)*6.5)>.5,`the door at ${x} ${z}`)
  for(const {name,p:[x,,z],d} of named(' top')){
    assert.ok(at(x,z+d[2]/2+.45)>.5,name)
    assert.ok(at(x,z)<0,'under the '+name)
  }
  for(const x of [-7.6,7.6])for(const z of [-5.9,7.2])assert.ok(at(x,z)<-.6,`the corner at ${x} ${z}`)
  // From door to door there is no board that nobody ever walked on.
  for(let k=-28;k<=28;k++)assert.ok(at(0,k/4)>.5&&at(k/4,3.6)>.5,`the ways ${k/4} m from their middle`)
})

test('the floor reads its wear where it was written',()=>{
  const texture=atlas(new Uint8Array(4*1024**2)),{data,width}=texture.image,used=field()
  ways(texture)
  const [per,left,top,side]=waysAt.match(/\*(\d+)\.\+vec2\((\d+\.\d+),(\.\d+)\)\)\/(\d+)\./).slice(1).map(Number)
  assert.equal(side,width)
  for(const [x,z] of [[0,0],[0,-7],[7.5,3.5],[-7.5,7],[2.25,1.25]]){
    // In the middle of a texel stands exactly what was written there.
    const i=(x+8)*per+left-.5,j=(z+8)*per+top-.5
    assert.ok(Math.abs(data[4*(j*width+i)+3]/127.5-1-used[(z+8)*4*65+(x+8)*4])<.01,`${x} ${z}`)
  }
})

// The shader knows the tables by number. Whoever moves one in room.json has to move its shade.
test('the shade of a foot lies where the foot stands',()=>{
  const pair='vec2\\((-?[\\d.]+),(-?[\\d.]+)\\)',feet=named(' ferrule')
  for(const word of ['bench','aside']){
    const seats=[...grounds.matchAll(RegExp(word+'\\(p(?:\\.xz)?,'+pair+','+pair+'\\)','g'))].map(m=>m.slice(1).map(Number))
    assert.equal(4*seats.length,feet.length,word)
    for(const {name,p:[x,,z]} of feet)
      assert.ok(seats.some(([a,b,c,d])=>Math.abs(Math.abs(x-a)-c)<.003&&Math.abs(Math.abs(z-b)-d)<.003),`${word}: ${name} at ${x} ${z}`)
  }
})

test('a slow card paints the seam that a fast one gets from its shade, along the walls that stand there',()=>{
  const heavy=Function('gap','alone','return '+seam.match(/return (.*?);/)[1].replace('exp','Math.exp').replace(/(\d)\.(?!\d)/g,'$1'))
  assert.equal(heavy(0,0),1,'nothing twice')
  assert.ok(heavy(0,1)<.4&&heavy(.15,1)>.8&&heavy(.15,1)<.95&&heavy(.3,1)>.99,'dark at the wall and gone after a hand')
  const short=n=>n.toFixed(2).replace(/^0/,'').replace(/0+$/,''),{sheets}=layout,at=name=>sheets.find(s=>s.name===name).p[2]
  const [stop]=named('floor stop'),pier=named('Return pier'),wall=sheets.find(s=>s.name==='Side 1')
  for(const words of [
    `max(0.,min(p.y-${short(wall.p[2]+wall.u[2])},${short(at('Pillar 1'))}-p.y))`,
    `vec2(${short(Math.abs(stop.p[0])-stop.d[0]/2)}-x,p.y+${short(-stop.p[2]-stop.d[2]/2)})`,
    `abs(x-${short(Math.abs(pier[0].p[0]))}),abs(abs(p.y-${short((pier[0].p[2]+pier[1].p[2])/2)})-${short(Math.abs(pier[1].p[2]-pier[0].p[2])/2)}))-vec2(${short(pier[0].d[0]/2)},${short(pier[0].d[2]/2)})`
  ])assert.ok(grounds.includes(words),words)
})

// develop.js shades the corners for a fast card only.
test('the floor makes the whole shade of a foot by itself on a slow card',()=>{
  const scene=new T.Scene(),stuff={diff:null,arm:null,nor_gl:null}
  const sheets=['wood','stone','soot'].map(mat=>({mat,name:mat,rect:[0,0,9,9],p:[0,0,0],u:[1,0,0],v:[0,0,-1]}))
  finish(scene,{sheets},{surfaces:{wood:stuff,stone:stuff,metal:stuff},bounce:atlas(new Uint8Array(4*1024**2)),gate:{}},{})
  const floor=scene.getObjectByName('wood'),pen=developer({extensions:{has:()=>true},info:{render:{}}})
  const alone=()=>{floor.onBeforeRender({getRenderTarget:()=>pen.target});return floor.material.uniforms.alone.value}
  assert.equal(alone(),0)
  pen.lean=true
  assert.equal(alone(),1)
})
test('the picture of the depth is handed over only where the shade in the corners reads it',()=>{
  const taken=[],room=new T.Scene(),renderer=new Proxy({extensions:{has:()=>true},info:{render:{}},getDrawingBufferSize:v=>v.set(64,40),getPixelRatio:()=>1,getClearColor:c=>c,getClearAlpha:()=>1},
    {get:(o,k)=>k in o?o[k]:k==='render'?from=>{if(from===room)taken.push(pen.target.resolveDepthBuffer)}:()=>{},set:(o,k,v)=>(o[k]=v,true)})
  const pen=developer(renderer),eye=new T.PerspectiveCamera()
  pen.render(room,eye);pen.render(room,eye,{box:[0,0,9,9]});pen.lean=true;pen.render(room,eye);pen.lean=false;pen.render(room,eye)
  assert.deepEqual(taken,[true,false,false,true])
})

test('a tube burns in its middle, is dark in its holders, and nothing beside it is brighter than paper',()=>{
  assert.ok(burn(.5)===1&&burn(.03)<.6&&burn(0)<.01&&burn(1)<.01)
  const {finished}=developer({extensions:{has:()=>true},info:{render:{}}})
  let tubes=0
  for(const lamp of emitters){
    const kind=row(lamp),{position,color}=glow([lamp]).attributes
    const u='xyz'.indexOf(kind?.axis),p=new T.Vector3()
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i)
      const light=Math.max(color.getX(i),color.getY(i),color.getZ(i)),c=p.toArray()
      const seat=kind?.seats.find(s=>Math.abs(c[u]-s[u])<kind.length/2+1e-6&&Math.hypot(...c.map((v,k)=>k===u?0:v-s[k]))<kind.r*1.01)
      // The mark that develop.js knows takes the glow away, so no tube may have it.
      // The trays beside the tubes have their shade in their colours.
      assert.equal(color.getW(i),lamp.name==='Floor wash'?finished:seat?1:PAINTED,lamp.name)
      if(!seat){assert.ok(light<1,lamp.name+' beside its tubes');continue}
      const end=.5-Math.abs(c[u]-seat[u])/kind.length
      assert.ok(light<=LAMP)
      if(end<1e-6)assert.ok(light<.5,lamp.name+' in its holder')
      if(end>.45){assert.ok(light>1,lamp.name+' in the middle');tubes++}
    }
  }
  assert.ok(tubes>100)
})

// The door onto the Moon shows the photograph itself, so a dimmer print would jump.
test('the big photograph has its full light before it opens',()=>{
  const way=opening();let far=12
  while(!way.value&&far>0)way.update(1,far-=.05)
  assert.ok(far>1&&lamp(far)===1,`it opens from ${far} m`)
  // From the start it draws the visitor. At half its light it was the weakest picture there.
  assert.ok(lamp(11)>.7&&lamp(11)<.85)
})

// The guide leads people right before the photograph, and there they wait for the Moon. The glass
// is .71 m in radius and hung in front of their whole view, with a dark blur in it.
test('the magnifier leaves whoever stands right before the photograph, also while the Moon is still on its way',()=>{
  assert.equal(beside({x:4.38,z:-5.2}),1);assert.equal(beside({x:5.5,z:-4.4}),1)
  // Whoever looks for the visor stands farther off, and has it.
  for(const z of [-3.9,-3.4,-2.8])assert.equal(beside({x:4.38,z}),0,`${z}`)
  assert.equal(beside({x:0,z:-6}),0,'and nobody at the desk beside it takes it away')
  // It goes where the photograph opens, so the Moon that arrives meanwhile moves nothing.
  for(let d=1.2;d<3;d+=.05){
    const way=opening();way.update(1,d,true,true);const t=Math.min(1,way.value/.25)
    assert.ok(Math.abs(beside({x:4.38,z:-6.36+d})-t*t*(3-2*t))<.3,`${d.toFixed(2)} m`)
  }
  assert.match(readFileSync(new URL('../walk/objects.js',import.meta.url),'utf8'),/const gone=Math\.max\(away,aside\)\s+movement\.portrait=reading\.lens\*\(1-gone\)/)
})

test('pieces that share their corners are the same triangles as loose ones',()=>{
  const pieces=()=>[new T.BoxGeometry(.3,.1,.2),new T.CylinderGeometry(.1,.2,.3,6).toNonIndexed(),new T.BoxGeometry().translate(2,0,0)]
  const whole=joined(pieces()),loose=merge(pieces()),again=whole.toNonIndexed()
  for(const name of ['position','normal','uv'])assert.deepEqual(again.attributes[name].array,loose.attributes[name].array,name)
  assert.ok(whole.attributes.position.count<loose.attributes.position.count)
})

test('a table of one piece still answers to a finger, and what slides on it stays free',()=>{
  const {finish,gather,skin}=ware({nor_gl:null,arm:null}),steel=finish(0x808080,1,.4),root=new T.Group(),carriage=new T.Group()
  const add=(group,x)=>{const m=new T.Mesh(box(.2,.2,.2,.01),steel);m.position.x=x;group.add(m);return m}
  const key=add(root,1);key.userData.contact={kind:'play'}
  add(root,2);root.add(carriage);root.position.y=1;carriage.position.z=1
  const needle=add(carriage,3),piece=gather(root,[carriage]),shown=[]
  root.traverse(o=>o.isMesh&&o.visible&&shown.push(o))
  assert.deepEqual(new Set(shown),new Set([needle,piece]));assert.equal(piece.material,skin)
  const {min,max}=new T.Box3().setFromObject(piece)
  assert.ok(Math.abs(min.x-.9)<1e-6&&Math.abs(max.x-2.1)<1e-6&&Math.abs(min.y-.9)<1e-6)
  const hits=new T.Raycaster(new T.Vector3(1,1,5),new T.Vector3(0,0,-1)).intersectObject(root)
  assert.ok(hits.some(h=>h.object===key),'the key under the finger')
})
