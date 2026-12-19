import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createPath} from '../walk/guide-path.js'
import {createRoute} from '../walk/guide-route.js'

function setup(){
  const camera=new T.PerspectiveCamera(60,1.5,.035,105)
  camera.position.set(0,1.64,0)
  const scene=new T.Scene()
  const preference={reduced:false}
  const draw=createPath(scene,camera,()=>preference.reduced)
  const mesh=scene.children[0]
  const {position,uv}=mesh.geometry.attributes
  function station(i){
    const a=i*2,b=a+1
    return [(position.getX(a)+position.getX(b))/2,(position.getZ(a)+position.getZ(b))/2,uv.getY(a)]
  }
  return {camera,scene,draw,mesh,position,uv,station,preference}
}
function close(a,b){
  assert.ok(a.every((v,i)=>Math.abs(b[i]-v)<1e-5),a+' vs '+b)
}

test('the strip follows the tested aisle around a corner instead of cutting through the wall',()=>{
  const {camera,draw,mesh,station}=setup()
  camera.position.set(4,1.64,18.5)
  const route=createRoute({body:{
    pose:()=>({x:camera.position.x,z:camera.position.z,yaw:0}),
    passable:(a,b)=>a[0]===b[0]||a[1]===b[1],assist(){}
  }})
  assert.ok(route.lead('shadow','point'))
  draw(route.snapshot())
  assert.equal(mesh.geometry.drawRange.count,12)
  close(station(0),[4,18.5,0])
  close(station(1),[0,18.5,4])
  close(station(2),[0,10.5,12])
  camera.position.set(0,1.64,18.5)
  route.update(.02)
  draw(route.snapshot())
  assert.equal(mesh.geometry.drawRange.count,6)
  close(station(1),[0,6.5,12])
  route.cancel()
  draw(route.snapshot())
  assert.equal(mesh.visible,false)
})

test('standing and crouching visitors see the same depth-tested floor, with no route past the stop',()=>{
  const {draw,mesh,station,camera}=setup()
  draw({waypoint:[0,-8]})
  assert.ok(mesh.visible&&mesh.material.depthTest&&!mesh.material.depthWrite)
  close(station(1),[0,-8,8])
  assert.equal(mesh.material.uniforms.extent.value,8)
  for(const height of [1.64,.92]){
    camera.position.y=height
    camera.updateMatrixWorld()
    const ray=new T.Raycaster()
    ray.setFromCamera({x:0,y:-.5},camera)
    const hit=ray.intersectObjects([mesh],false)[0]
    assert.ok(hit&&hit.point.y>.012&&hit.point.y<.025)
    assert.ok(hit.point.z> -8&&hit.point.z<0)
    ray.setFromCamera({x:0,y:-.1},camera)
    assert.equal(ray.intersectObjects([mesh],false).length,0)
  }
})

test('stationary directions avoid buffer uploads and reduced motion suppresses the travelling light',()=>{
  const {camera,draw,scene,mesh,position,uv,preference}=setup()
  const route={state:'pointing',waypoints:[[0,-4],[3,-4]]}
  const phase=mesh.material.uniforms.phase
  draw(route,0)
  const start=phase.value,version=position.version
  camera.rotation.y=Math.PI/2
  draw(route,1200)
  assert.notEqual(phase.value,start)
  preference.reduced=true
  draw(route,1450)
  const still=phase.value
  draw(route,2050)
  assert.equal(phase.value,still)
  assert.ok(still<0&&mesh.visible)
  assert.equal(position.version,version)
  assert.equal(uv.version,version)
  const vertices=position.array,coordinates=uv.array,indices=mesh.geometry.index.array
  for(let i=0;i<10000;i++){
    camera.position.z=-i/3000
    draw(route,i)
  }
  assert.equal(scene.children.length,1)
  assert.equal(mesh.geometry.attributes.position.array,vertices)
  assert.equal(mesh.geometry.attributes.uv.array,coordinates)
  assert.equal(mesh.geometry.index.array,indices)
})

test('pause, arrival and invalid points clear the previous route, and a fresh leg can resume',()=>{
  const {draw,mesh,station}=setup()
  assert.equal(mesh.visible,false)
  for(const halt of [null,{paused:true},{state:'turning'},{state:'arrived'},{state:'blocked'},
    {state:'cancelled'},{waypoint:null},{waypoint:[0,0]},{waypoints:[[2,1],[NaN,2]]}]){
    draw({state:'moving',waypoint:[0,5],waypoints:[]})
    assert.ok(mesh.visible)
    close(station(1),[0,5,5])
    draw(halt&&{waypoint:[0,5],...halt})
    assert.equal(mesh.visible,false)
    assert.equal(mesh.geometry.drawRange.count,0)
  }
})

test('duplicates and hairpins do not create spikes or reverse the winding of a tight turn',()=>{
  const {draw,mesh,station,position}=setup()
  draw({waypoints:[[0,0],[0,-2],[0,-2],[.02,-2],[.02,-1]]})
  close(station(1),[0,-2,2])
  close(station(2),[.02,-2,2.02])
  assert.equal(mesh.geometry.drawRange.count,18)
  const index=mesh.geometry.index.array
  for(let i=0;i<18;i+=3){
    const a=index[i],b=index[i+1],c=index[i+2]
    const x=j=>position.getX(j)-position.getX(a),z=j=>position.getZ(j)-position.getZ(a)
    assert.ok(z(b)*x(c)-x(b)*z(c)>0)
  }
  draw({waypoints:[[0,-2],[.0001,0]]})
  assert.ok(Math.abs(position.getX(2))<.001&&Math.abs(position.getZ(2)+2)<.001)
  assert.ok(position.array.every(Number.isFinite))
})

test('only the next doorway lights up, then hands off at the opposite end of the passage',()=>{
  const {camera,draw,mesh,preference}=setup()
  const lamp=mesh.getObjectByName('Guide · next threshold')
  preference.reduced=true
  camera.position.set(0,1.64,3.6)
  const route={state:'moving',waypoint:[0,18.5]}
  draw(route)
  assert.ok(lamp.visible && lamp.material.depthTest && !lamp.material.depthWrite)
  close([lamp.position.z],[7.58-.045])
  camera.position.z=8.5
  draw(route)
  close([lamp.position.z],[13.18-.045])
  draw({...route,paused:true})
  assert.equal(lamp.visible,false)
  draw({waypoint:[0,3.6]})
  close([lamp.position.z],[8+.045])
  camera.position.set(0,1.64,18.5)
  draw({waypoints:[[0,3.6],[12,3.6]]})
  close([lamp.position.z],[13.55+.045])
  draw({state:'arrived'})
  assert.equal(lamp.visible,false)
})

test('a turn lights the right door, a near miss or a short same-room walk lights none',()=>{
  const {camera,draw,mesh}=setup()
  const lamp=mesh.getObjectByName('Guide · next threshold')
  draw({waypoints:[[0,3.6],[12,3.6]]})
  assert.ok(lamp.visible)
  close(lamp.position.toArray().filter((_,i)=>i!==1),[7.76-.045,3.6])
  draw({waypoint:[10,0]})
  assert.equal(lamp.visible,false)
  camera.position.set(21,1.64,3.6)
  draw({waypoint:[0,3.6]})
  assert.equal(lamp.visible,false) // Beyond the visible 12 m of floor.
  camera.position.x=17
  draw({waypoint:[0,3.6]})
  assert.ok(lamp.visible)
  close([lamp.position.x],[8.33+.045])
  draw({waypoint:[16,3.6]})
  assert.equal(lamp.visible,false)
})
