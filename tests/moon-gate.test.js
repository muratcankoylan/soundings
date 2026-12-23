import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {oblique,doorway,opening,apply,invert,multiply} from '../walk/moon/gate.js'
import {portrait,azimuth,hung} from '../walk/moon/poses.js'

// The large print in Shadow, and the ground under the lens that took it.
const [x,lens,z]=portrait.position
const pose=()=>({room:{x:4.38,z:-6.36},sheet:{width:4.69,height:4.904,y:2.858},
  photo:{...portrait,...hung(portrait,4.69)},moon:{x,y:lens-1.3,z,yaw:-azimuth(portrait)*Math.PI/180}})
const cam=(p,l)=>{const c=new T.PerspectiveCamera(60,16/9,.06,9000);c.position.set(...p);c.lookAt(...l);c.updateMatrixWorld(true);return c}
const ndc=(v,p)=>{const m=multiply(v.projection,invert(v.world)),c=[0,1,2,3].map(i=>m[i]*p[0]+m[4+i]*p[1]+m[8+i]*p[2]+m[12+i]);return [c[0]/c[3],c[1]/c[3],c[2]/c[3],c[3]]}
test('closed, every point outside lands where the photograph shows it',()=>{
  const s=pose(),d=doorway(s),photo=new T.PerspectiveCamera()
  photo.position.fromArray(s.photo.position);photo.quaternion.fromArray(s.photo.quaternion);photo.updateMatrixWorld(true)
  for(const [p,l] of [[[1.4,1.64,4.69],[4,2,-6]],[[4.38,1.64,-4],[4.38,2.3,-6.36]],[[6,1.64,-5.7],[3,2,-6.36]]]){
    const c=cam(p,l),v=d.view(c.matrixWorld.elements,c.projectionMatrix.elements,0)
    for(const q of [[-1,-1,-5],[.3,.2,-3],[2,-3,-40],[0,0,-1000],[-.4,-.5,-1.2]]){
      const moon=new T.Vector3(...q).applyMatrix4(photo.matrixWorld)
      const wall=new T.Vector3(4.38+s.photo.centre[0]+q[0]/-q[2]*s.photo.distance,2.858+s.photo.centre[1]+q[1]/-q[2]*s.photo.distance,-6.36).project(c)
      const got=ndc(v,moon.toArray())
      assert.ok(Math.hypot(got[0]-wall.x,got[1]-wall.y)<1e-9,JSON.stringify([got,wall]))
      assert.ok(got[2]>-1&&got[2]<1)
    }
  }
})
test('open, the view is one rigid step away and the crossing cannot be seen',()=>{
  const s=pose(),d=doorway(s),c=cam([4.9,1.64,-6.36],[5.3,1.2,-9]),v=d.view(c.matrixWorld.elements,c.projectionMatrix.elements,1)
  assert.deepEqual([...v.projection],c.projectionMatrix.elements.map(Number))
  const back=multiply(d.leave,v.world);c.matrixWorld.elements.forEach((x,i)=>assert.ok(Math.abs(x-back[i])<1e-12))
  const near=d.view(c.matrixWorld.elements.map((x,i)=>i===14?-6.355:x),c.projectionMatrix.elements,1-1e-9)
  near.world.forEach((x,i)=>assert.ok(Math.abs(x-v.world[i])<.006,i+' '+x+' '+v.world[i]))
})
test('at any opening the camera is square, the sheet stays put and depth keeps its order',()=>{
  const s=pose(),d=doorway(s);let worst=0,previous=null
  for(let i=0;i<=200;i++){
    const o=i/200,z=-3.96-1.1*o,c=cam([4.5,1.64,z],[4.38,1.9,-6.36]),v=d.view(c.matrixWorld.elements,c.projectionMatrix.elements,o)
    const m=v.world,dot=(a,b)=>m[a*4]*m[b*4]+m[a*4+1]*m[b*4+1]+m[a*4+2]*m[b*4+2]
    // As square as six digits of a quaternion are.
    for(const [a,b,w] of [[0,0,1],[1,1,1],[2,2,1],[0,1,0],[1,2,0],[0,2,0]])assert.ok(Math.abs(dot(a,b)-w)<1e-5)
    const eye=[m[12],m[13],m[14]];if(previous)worst=Math.max(worst,Math.hypot(...eye.map((x,k)=>x-previous[k])));previous=eye
    assert.ok(eye[1]-s.moon.y>.8,'eye above ground '+eye)
    const at=ndc(v,eye.map((x,k)=>x-2*m[8+k])),far=ndc(v,eye.map((x,k)=>x-90*m[8+k]))
    assert.ok(at[3]>0&&far[2]>at[2])
  }
  assert.ok(worst<.2,'largest move of the eye in one of 200 steps '+worst)
})
test('while the print fades, the world stays on its picture',()=>{
  // It is gone at .18 (index.js), and a tenth of it is left at .145.
  const s=pose(),d=doorway(s),photo=new T.PerspectiveCamera()
  photo.position.fromArray(s.photo.position);photo.quaternion.fromArray(s.photo.quaternion);photo.updateMatrixWorld(true)
  for(const [o,most] of [[.05,1e-9],[.1,1e-9],[.145,.04]])for(const q of [[-.6,-.9,-2.2],[.5,-.7,-3.4],[-1.4,.2,-14],[0,0,-900]]){
    const c=cam([4.38,1.64,-4.16],[4.38,1.64,-6.36]),got=ndc(d.view(c.matrixWorld.elements,c.projectionMatrix.elements,o),new T.Vector3(...q).applyMatrix4(photo.matrixWorld).toArray())
    const wall=new T.Vector3(4.38+s.photo.centre[0]+q[0]/-q[2]*s.photo.distance,2.858+s.photo.centre[1]+q[1]/-q[2]*s.photo.distance,-6.36).project(c)
    assert.ok(Math.hypot(got[0]-wall.x,got[1]-wall.y)<most,o+' '+JSON.stringify([got,wall]))
  }
})
test('it opens with the walk, no faster than its own time, and closes again',()=>{
  const o=opening();for(let i=0;i<30;i++)o.update(1/60,3);assert.equal(o.value,0)
  for(let i=0;i<60;i++)o.update(1/60,1);assert.ok(Math.abs(o.value-.625)<1e-9)
  for(let i=0;i<60;i++)o.update(1/60,1);assert.equal(o.value,1);o.update(.016,1,false);assert.ok(o.value<1)
  const r=opening();r.update(.016,1,true,true);assert.equal(r.value,1)
})
test('the box follows the opening',()=>{
  const d=doorway(pose()),c=cam([1.4,1.64,4.69],[4.38,2.2,-6.36]),b=d.box(c.matrixWorld.elements,c.projectionMatrix.elements,1280,720)
  assert.ok(b[2]<500&&b[3]<500);const n=cam([4.38,1.64,-5.72],[4.38,1.64,-6.36]);assert.deepEqual(d.box(n.matrixWorld.elements,n.projectionMatrix.elements,1280,720),[0,0,1280,720])
  const w=cam([4.38,1.64,-2],[4.38,1.64,6]);assert.equal(d.box(w.matrixWorld.elements,w.projectionMatrix.elements,1280,720),null)
  assert.equal(d.crossed([4,1.6,-6.3],[4,1.6,-6.4]),1);assert.equal(d.crossed([4,1.6,-6.4],[4,1.6,-6.3]),-1);assert.equal(d.crossed([4,1.6,-6],[4,1.6,-6.1]),0)
})
test('from outside, nothing between the visitor and the sheet is drawn',()=>{
  const c=cam([2.9,1.64,-10],[4.38,1.6,-6.36]),n=new T.Plane().setFromNormalAndCoplanarPoint(new T.Vector3(0,0,1),new T.Vector3(0,0,-6.3)).applyMatrix4(c.matrixWorldInverse)
  const p=oblique(c.projectionMatrix.elements,[n.normal.x,n.normal.y,n.normal.z,n.constant]),v={world:c.matrixWorld.elements,projection:p}
  assert.ok(ndc(v,[4,1.6,-6.31])[2]<-1);assert.ok(Math.abs(ndc(v,[4,1.6,-6.3])[2]+1)<1e-9);let last=-1
  for(const z of [-6.2,-5,-2,3,7])for(const x of [3,5]){const q=ndc(v,[x,2,z]);assert.ok(q[2]>-1&&q[2]<1,z+' '+q);if(x===3){assert.ok(q[2]>last);last=q[2]}}
})
test('the way back is a picture on an easel from afar, and as large as the print for whoever could touch it',async()=>{
  const {grown}=await import('../walk/moon/pane.js')
  for(const near of [0,.5,1.3])assert.equal(grown(near),1)
  assert.ok(grown(4.5)<.46&&grown(60)>.44)
  for(let d=0;d<8;d+=.1)assert.ok(grown(d+.1)<=grown(d))
})
