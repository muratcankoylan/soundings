import {connections} from './portal.js'
import * as T from 'three'
import {photographs} from './photographs.js'
import {descent} from './descent.js'
import {firststep} from './firststep.js'

// Rooms share a metre grid. No teleportation, camera switches or audio
// resets at a threshold. Across a door the visible item owns its own interaction.
export async function join(scene,shadow,camera,renderer,media,options){
  const [vault,clock,bank]=await Promise.all([
    photographs(T,{reduced:options.reduced,credits:options.credits,metal:media.surfaces.metal.diff}),
    firststep(T,{...options,surfaces:media.surfaces}),
    descent(T,{...options,adaptation:shadow.control.adaptation,metal:media.surfaces.metal})
  ])
  clock.loadContactSheet(vault.contactSheet)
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
// Insert after all four sectors are attached. Use generous boxes beyond
// jamb faces so numerical edge changes keep the entire gallery submitted.
  const frustum=new T.Frustum(),pv=new T.Matrix4()
  const opening=(x,y,z,dx,dy,dz)=>new T.Box3(
    new T.Vector3(x-dx,y-dy,z-dz),new T.Vector3(x+dx,y+dy,z+dz))
  const gates=[
    [vault,opening(8,1.6,3.6,.49,1.78,1.82)],
    [clock,opening(-8,1.6,3.6,.49,1.78,1.82)],
    [bank,opening(0,3.1,-7.29,1.76,3.34,1.06)]
  ]
  function visible(filter=true){
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const active=at()
    let mask=0
    for(let i=0;i<3;i++){
      const [wing,box]=gates[i]
      const open=!filter||wing===active||frustum.intersectsBox(box)
      wing.root.visible=open
      if(open)mask|=1<<i
    }
    return mask
  }
  function update(dt,now){
    shadow.update(dt,now,camera)
    vault.update(dt,camera)
    bank.update(dt,camera)
    clock.update(dt,camera)
    visible()
  }
  function motion(value){vault.setReduced(value);bank.setReduced(value);clock.setReduced(value)}
  // Run the actual render path on all three approaches. Shader compilation
  // alone does not charge the driver for transferring the contact sheet.
  function prime(){
    const test=new T.PerspectiveCamera(75,1,.035,105)
    const tiny=new T.WebGLRenderTarget(48,48)
    const original=renderer.getRenderTarget()
    renderer.setRenderTarget(tiny)
    try{
      for(const dir of [-1,1]){
        test.position.set(dir*8.3,1.64,3.6)
        test.lookAt(dir*16,1.4,3.6)
        renderer.render(scene,test)
      }
      test.position.set(0,1.64,-9)
      test.lookAt(0,1.4,-24)
      renderer.render(scene,test)
    }finally{renderer.setRenderTarget(original);tiny.dispose()}
  }
  return {vault,clock,bank,focus,pick:ray=>reach.pick(at(),ray),use:reach.use,constrain,update,motion,name,
    floor:()=>at()===vault?'metal':at()===clock?'stone':at()===bank?'metal':'wood',prime}
}
