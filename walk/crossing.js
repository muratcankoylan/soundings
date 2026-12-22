import {connections} from './portal.js'
import {seen} from './view.js'
import {rank} from './media.js'
import * as T from 'three'
import {photographs} from './photographs.js'
import {descent} from './descent.js'
import {firststep} from './firststep.js'

// Rooms share a metre grid. No teleportation, camera switches or audio
// resets at a threshold. Across a door the visible item owns its own interaction.
export async function join(scene,shadow,camera,renderer,media,options){
  const hall=new T.Group()
  hall.name='Shadow'
  hall.add(...scene.children.filter(o=>!o.isLight))
  scene.add(hall)
  const [vault,clock,bank]=await Promise.all([
    photographs(T,{reduced:options.reduced,credits:options.credits,metal:media.surfaces.metal.diff}),
    firststep(T,{...options,surfaces:media.surfaces}),
    descent(T,{...options,adaptation:shadow.control.adaptation,metal:media.surfaces.metal})
  ])
  clock.loadContactSheet(vault.contactSheet)
  vault.contactSheet.source.picture.rooms.add('The First Step')
  function attach(g,x,z,yaw){
    g.root.position.set(x,0,z)
    g.root.rotation.y=yaw
    scene.add(g.root)
    g.root.updateMatrixWorld(true)
    g.update(0,camera)
  }
  attach(vault,8,3.6,-Math.PI/2)
  attach(clock,-8,3.6,Math.PI/2)
  attach(bank,0,-8,0)
  const dark={pick:shadow.pick,constrain:shadow.constrain,focus(hit){
      shadow.objects.focus(hit);shadow.listening.focus(hit)
    },use:hit=>hit.relay?shadow.listening.use(hit):shadow.objects.use(hit.id)}
  const sector=p=>p.z>13.52?dark:p.x>8?vault:p.x< -8?clock:p.z< -8?bank:dark
  const at=()=>sector(camera.position)
  const reach=connections(dark,vault,clock,bank,shadow.clear)
  const name=()=>at()===vault?'The Photographs':at()===clock?'The First Step':at()===bank?'The Descent':'Shadow'
  function focus(hit){
    dark.focus(hit&&!hit.photo&&!hit.step&&!hit.descent?hit:null)
    bank.focus(hit?.descent?hit:null)
    vault.focus(hit?.photo?hit:null)
    clock.focus(hit?.step?hit:null)
  }
  function constrain(next,last){sector(last).constrain(next,last)}
  // Investigations is built after this. Its three lamps stay with the scene,
  // because a change in the number of lights would compile every shader again.
  const rooms=new Map([['Shadow',hall],['The Photographs',vault.root],['The First Step',clock.root],['The Descent',bank.root]])
  function enclose(name,root){
    const lamps=[]
    root.traverse(o=>{if(o.isLight)lamps.push(o)})
    for(const lamp of lamps)scene.attach(lamp)
    rooms.set(name,root)
  }
  const found=new Set()
  function visible(){
    camera.updateMatrixWorld()
    seen(camera,found)
    for(const [name,root] of rooms)root.visible=found.has(name)
  }
  function update(dt,now){
    shadow.update(dt,now,camera)
    vault.update(dt,camera)
    bank.update(dt,camera)
    clock.update(dt,camera)
    // The first frames have nothing to do but appear.
    if(chores&&--pause<0){
      const end=performance.now()+dt*80
      do if(chores.next().done)chores=null
      while(chores&&performance.now()<end)
    }
    visible()
  }
  function motion(value){vault.setReduced(value);bank.setReduced(value);clock.setReduced(value)}
  // Compile every material for the canvas before the first frame, off the main
  // thread where the browser can.
  const prime=()=>renderer.compileAsync(scene,camera)
  // Then send the rooms behind the doors to the graphics card while the visitor
  // looks round the first one. One picture in a frame, the nearest room first,
  // and at the end one drawing in a corner that this frame will paint over.
  const doorways={Shadow:[0,0,0,-6],'The Photographs':[8.3,3.6,16,3.6],'The First Step':[-8.3,3.6,-16,3.6],
    'The Descent':[0,-9,0,-24],Investigations:[0,14,0,30]}
  const visitor=new T.PerspectiveCamera(75,1,.035,105),size=new T.Vector2()
  function* furnish(){
    const left=new Set(rooms.keys())
    while(left.size){
      const yaw=new T.Euler().setFromQuaternion(camera.quaternion,'YXZ').y
      const name=[...left].reduce((a,b)=>rank([b],camera.position,yaw)<rank([a],camera.position,yaw)?b:a)
      const root=rooms.get(name),maps=new Set()
      left.delete(name)
      root.traverse(({material})=>{
        for(const m of material?[material].flat():[])
          for(const v of [...Object.values(m),...Object.values(m.uniforms??{}).map(u=>u?.value)])if(v?.isTexture)maps.add(v)
      })
      for(const map of maps){renderer.initTexture(map);yield}
      for(const [other,r] of rooms)r.visible=other===name
      const [x,z,tx,tz]=doorways[name]
      visitor.position.set(x,1.64,z);visitor.lookAt(tx,1.4,tz)
      renderer.getSize(size)
      renderer.setViewport(0,0,32,32);renderer.setScissor(0,0,32,32);renderer.setScissorTest(true)
      try{renderer.render(scene,visitor)}
      finally{renderer.setScissorTest(false);renderer.setViewport(0,0,size.x,size.y)}
      yield
    }
  }
  let chores=furnish(),pause=2
  return {vault,clock,bank,focus,pick:ray=>reach.pick(at(),ray),use:reach.use,constrain,update,motion,name,enclose,
    floor:()=>at()===vault?'metal':at()===clock?'stone':at()===bank?'metal':'wood',prime}
}
