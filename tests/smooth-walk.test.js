import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {gates,openings,roomAt,seen} from '../walk/view.js'
import {merge,still} from '../walk/merge.js'
import {practical} from '../walk/practical.js'
import {strips} from '../walk/strips.js'

const dice=(seed=>()=>(seed=seed*16807%2147483647)/2147483647)(7)
const between=(a,b)=>a+(b-a)*dice()
const skin=new T.MeshBasicMaterial()

// Shadow as a heap of beams and boards, and the other rooms as bare groups.
function museum(){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1.6,.035,105),rooms=new Map()
  for(const name of ['Shadow','The Photographs','The First Step','The Descent','Investigations']){
    rooms.set(name,new T.Group());scene.add(rooms.get(name))
  }
  const things=Array.from({length:90},()=>{
    const mesh=new T.Mesh(new T.BoxGeometry(between(.05,6),between(.05,1),between(.05,.6)),skin)
    mesh.position.set(between(-7.5,7.5),between(0,5),between(-7,7));mesh.rotation.set(between(0,3),between(0,3),0)
    rooms.get('Shadow').add(mesh)
    return mesh
  })
  const visible=openings(scene,rooms,camera),to={target:null,getRenderTarget(){return this.target}}
  // The meshes that one drawing leaves out.
  const absent=(eye=camera)=>{
    scene.updateMatrixWorld(true);scene.onBeforeRender(to,scene,eye)
    const out=things.filter(o=>!o.layers.mask)
    scene.onAfterRender()
    assert.ok(things.every(o=>o.layers.mask===1),'every mesh is back after the drawing')
    return out
  }
  return {scene,camera,rooms,things,visible,absent,to}
}
const look=(camera,x,z,yaw,pitch=0)=>{
  camera.position.set(x,1.64,z);camera.rotation.set(pitch,yaw,0,'YXZ');camera.updateMatrixWorld()
}
// Points all over the six faces of a board, as they fall on the picture.
function*points(mesh,camera){
  const {parameters:{width:w,height:h,depth:d}}=mesh.geometry,p=new T.Vector3(),steps=[-.5,-.3,-.1,.1,.3,.5]
  for(const a of steps)for(const b of steps)for(const [x,y,z] of [[a,b,.5],[a,b,-.5],[a,.5,b],[a,-.5,b],[.5,a,b],[-.5,a,b]]){
    p.set(x*w,y*h,z*d).applyMatrix4(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
    if(p.z<-camera.near)yield p.applyMatrix4(camera.projectionMatrix)
  }
}

test('of the room behind a door only what the opening may show is drawn',()=>{
  const {camera,visible,absent,things}=museum()
  let left=0,views=0
  const places=[...gates.slice(0,3),gates[4]].flatMap(({box})=>{
    const c=box.getCenter(new T.Vector3()),out=c.clone().setY(0).normalize()
    return [1,3,7,14].map(far=>[c.x+out.x*far+between(-.5,.5),c.z+out.z*far+between(-.5,.5)])
  })
  for(const [x,z] of places)for(let k=0;k<9;k++){
    look(camera,x,z,Math.atan2(x,z)+between(-.9,.9),between(-.4,.4))
    visible()
    const shapes=new Map(),found=seen(camera,new Set(),undefined,shapes)
    if(!found.has('Shadow'))continue
    const [l,b,r,t]=shapes.get('Shadow'),gone=absent()
    ++views;left+=gone.length
    for(const mesh of gone)for(const p of points(mesh,camera))
      assert.ok(p.x<l||p.x>r||p.y<b||p.y>t||Math.abs(p.x)>1||Math.abs(p.y)>1,`from ${x.toFixed(1)}, ${z.toFixed(1)}`)
  }
  assert.ok(views>60,`${views} views`)
  // About a third stands beside the opening. Fewer would mean that nobody asks any more.
  assert.ok(left/views>things.length*.3,`${(left/views).toFixed(1)} of ${things.length} left out`)
})

test('inside its own room, for another eye and for moving points nothing is held back by a door',()=>{
  const {camera,visible,absent,things}=museum()
  look(camera,2,2,1);visible()
  assert.equal(roomAt(camera.position),'Shadow')
  assert.equal(absent().length,0)
  look(camera,14,3.6,Math.PI/2);visible()
  assert.ok(absent().length>20)
  assert.equal(absent(camera.clone()).length,0)
  for(const o of things)o.frustumCulled=false
  assert.equal(absent().length,0)
})

test('from the Moon the museum is drawn only as far as the photograph is open',()=>{
  const {camera,visible,absent,to}=museum()
  // An eye on the Moon stands behind the north wall and looks into Shadow.
  look(camera,4.4,-9,Math.PI);visible(camera,'Shadow')
  assert.equal(absent().length,0)
  to.target=new T.WebGLRenderTarget(800,500)
  to.target.scissor.set(300,150,200,200);to.target.scissorTest=true
  const gone=absent()
  assert.ok(gone.length>20,`${gone.length} left out`)
  for(const mesh of gone)for(const p of points(mesh,camera)){
    const x=(p.x+1)*400,y=(p.y+1)*250
    assert.ok(x<300||x>500||y<150||y>350,`${mesh.id} shows at ${x.toFixed()}, ${y.toFixed()}`)
  }
})

test('the lit air round a lamp belongs to the lamp when a door asks what can be seen',()=>{
  const {layout}=JSON.parse(readFileSync(new URL('../museum/room/room.json',import.meta.url)))
  const scene=new T.Scene(),screen=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial())
  screen.material.uniforms={}
  for(const name of ['iron','bronze','steel','wood','soot']){
    const mesh=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({normalMap:new T.Texture()}))
    mesh.name=name;scene.add(mesh)
  }
  practical(T,scene,layout,merge,{screen},{},{})
  const {attributes:{position,axis,width},boundingBox,boundingSphere}=scene.getObjectByName('Light scatter').geometry
  const seat=new T.Vector3(),along=new T.Vector3(),eye=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3(),p=new T.Vector3()
  assert.ok(position.count>40)
  for(let i=0;i<position.count;i+=4)for(let k=0;k<60;k++){
    // The corners of the sheet of light, as the shader turns it to this eye.
    eye.set(between(-30,30),between(1,2),between(-30,30)).sub(seat.fromBufferAttribute(position,i)).normalize()
    along.fromBufferAttribute(axis,i)
    v.crossVectors(u.crossVectors(eye,along).normalize(),eye).normalize()
    for(const s of [-1,1])for(const t of [-1,1]){
      p.copy(seat).addScaledVector(along,s*width.getX(i)).addScaledVector(v,s*width.getY(i)).addScaledVector(u,t*width.getY(i))
      assert.ok(boundingBox.distanceToPoint(p)<1e-6&&boundingSphere.distanceToPoint(p)<1e-6,p.toArray().join(' '))
    }
  }
})

test('an exhibit in fewer pieces keeps every corner in place, and what moves stays apart',()=>{
  const group=new T.Group(),brass=new T.MeshBasicMaterial(),glass=new T.MeshBasicMaterial({transparent:true}),named={}
  group.position.set(3,1,-2);group.rotation.set(.2,1,.1)
  const add=(name,material,parent=group)=>{
    const mesh=new T.Mesh(dice()<.5?new T.BoxGeometry(1,.2,.4):new T.BoxGeometry(.3,.3,.3).toNonIndexed(),material)
    mesh.name=name;mesh.position.set(between(-1,1),between(-1,1),between(-1,1));mesh.rotation.y=between(0,3)
    parent.add(mesh)
    return named[name]=mesh
  }
  const drawer=new T.Group();drawer.position.x=.4;group.add(drawer)
  for(const n of ['a','b','c'])add(n,skin)
  add('d',brass);add('e',brass,drawer);add('pane',glass);add('second pane',glass);add('reel',skin)
  add('button',skin).userData.contact='tape'
  const corners=()=>{
    const out=[]
    group.updateMatrixWorld(true)
    group.traverse(o=>{
      if(!o.isMesh)return
      const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry,a=g.attributes.position
      for(let i=0;i<a.count;i++)out.push(new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld))
    })
    return out
  }
  const before=corners()
  still(group,[named.reel])
  const left=corners()
  for(const p of before){
    const i=left.findIndex(q=>p.distanceTo(q)<1e-5)
    assert.ok(i>=0,p.toArray().join(' '))
    left.splice(i,1)
  }
  assert.equal(left.length,0)
  assert.deepEqual(group.children.filter(o=>o.isMesh).map(o=>o.name).sort(),['','','button','pane','reel','second pane'])
  assert.equal(merge([new T.BoxGeometry(),new T.BoxGeometry().toNonIndexed()]).attributes.position.count,72)
})

// A graphics card that only keeps a list of what it was told. Like three.js it takes
// a picture again when its source has a newer version than the one it knows.
function card(){
  const known=new WeakMap(),told=[],given=[]
  const get=t=>{if(!known.has(t))known.set(t,{});return known.get(t)}
  return {told,given,capabilities:{maxTextureSize:4096},properties:{get},
    initTexture(t){
      const {source}=t,here=get(source)
      told.push(here.__version===source.version?'found':source.dataReady?'whole':'room')
      here.__version=source.version;get(t).__version=t.version
    },
    copyTextureToTexture(from,to,part,at){given.push([at.y,from.image.height,to.mipmapsAutoUpdate])}}
}
const sheet=(width,height)=>{
  const map=new T.Texture({width,height,getContext(){}})
  map.needsUpdate=true
  return map
}

test('a large sheet goes to the graphics card in strips and its smaller copies are made once',t=>{
  const drawn=[],pen={drawImage(image,x,y){drawn.push(-y)}}
  globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>pen})}
  t.after(()=>{delete globalThis.document})

  for(const [width,height] of [[3072,3072],[2870,2716],[4096,785]]){
    const gpu=card(),map=sheet(width,height),steps=strips(gpu,map),rows=new Set()
    let done=0
    map.onUpdate=()=>{++done}
    drawn.length=0
    for(let n=0;!steps.next().done;n++){
      assert.ok(gpu.given.length<=n,'one strip in a step')
      assert.notEqual(gpu.properties.get(map).__version,map.version,'nobody takes half a sheet for a whole one')
    }
    // The first row of the picture lies at the top of the texture.
    gpu.given.forEach(([y,high],i)=>{
      assert.equal(y,height-high-drawn[i])
      for(let k=0;k<high;k++)rows.add(y+k)
    })
    assert.equal(rows.size,height)
    assert.deepEqual(gpu.given.map(g=>g[2]),gpu.given.map((g,i)=>i===gpu.given.length-1))
    assert.deepEqual([gpu.told,done,map.source.dataReady],[['room','found'],1,true])
  }

  // Too small to matter, too large for the card, or a picture that is still packed.
  for(const map of [sheet(900,900),sheet(5000,3000),Object.assign(new T.Texture({width:3000,height:3000}),{version:1})]){
    const gpu=card()
    assert.equal(strips(gpu,map).next().done,true)
    assert.deepEqual([gpu.told,gpu.given],[['whole'],[]])
  }
})

test('a sheet that is wanted early goes whole, and one that is given up leaves nothing behind',t=>{
  globalThis.document={createElement:()=>({getContext:()=>({drawImage(){}})})}
  t.after(()=>{delete globalThis.document})
  const freed=[],{clone}=T.Texture.prototype
  T.Texture.prototype.clone=function(){
    const twin=clone.call(this)
    twin.addEventListener('dispose',()=>freed.push(twin))
    return twin
  }
  t.after(()=>{T.Texture.prototype.clone=clone})

  const gpu=card(),map=sheet(3072,3072),steps=strips(gpu,map)
  steps.next();steps.next();steps.next()
  gpu.initTexture(map)
  assert.equal(steps.next().done,true)
  assert.deepEqual(gpu.told,['room','whole'])
  assert.equal(gpu.given.length,2)
  assert.equal(freed.length,1)

  const other=sheet(3072,3072),rest=strips(gpu,other)
  rest.next();rest.next()
  rest.return()
  assert.equal(freed.length,2)
  assert.equal(other.source.dataReady,true)

  // A card that has no room for it may still take the picture another time.
  const full=Object.assign(card(),{initTexture(){throw Error('Full')}}),third=sheet(3072,3072)
  assert.throws(()=>strips(full,third).next(),/Full/)
  assert.deepEqual([freed.length,third.source.dataReady],[3,true])
})
