// The Sun dazzles whoever looks its way, as it did the crew's camera, and nobody else.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createFilm} from '../walk/moon/film.js'
import {createSun} from '../walk/moon/sun.js'
import {moon} from './robot-moon.mjs'
import {visitor} from './robot-body.mjs'
import {EYE} from './robot-flood.mjs'

globalThis.Image??=class{decode(){return Promise.resolve()}}
console.warn=()=>{}
const rad=Math.PI/180

test('the glare is strongest toward the Sun, gone when it stands behind, and none without a Sun',()=>{
  const film=createFilm({T,renderer:{},quality:'medium',sun:createSun({T,quality:'medium'})}),u=film.uniforms,way=new T.Vector3(1,.25,0).normalize()
  const eye=new T.PerspectiveCamera(60,1.6,.06,9000),turned=deg=>{eye.rotation.set(0,deg*rad,0,'YXZ');eye.updateMatrixWorld();film.dazzle(eye,{way,share:1,ghosts:1});return u.veil.value}
  // The Sun stands in the east, 14 degrees high.
  assert.equal(turned(-90),1);const [x,y,z]=u.sunWay.value;assert.ok(Math.abs(x)<1e-9&&Math.abs(y-Math.sin(14.036*rad))<1e-3&&z<-.9,'straight ahead and a little up')
  assert.equal(turned(-55),1,'still in the picture');let last=1
  for(const deg of [-45,-38,-33,-28]){const v=turned(deg);assert.ok(v<=last&&v>0,`${deg}: ${v}`);last=v}
  assert.ok(last<.3)
  for(const deg of [-10,0,45,90,180])assert.equal(turned(deg),0,`at ${deg}`)
  eye.rotation.set(0,-90*rad,0);eye.updateMatrixWorld();film.dazzle(eye,{way,share:0});assert.equal(u.veil.value,0)
  film.dazzle(eye,{way,share:.5});assert.equal(u.veil.value,.5);assert.equal(u.ghosts.value,0,'an eye has no iris of five blades')
  // The place of every point of the picture is worked out from the projection. The doorway has a crooked one.
  eye.setViewOffset(1600,1000,300,-120,1600,1000);film.dazzle(eye,{way,share:1});const [a,b,c,d]=u.glass.value
  for(const [px,py] of [[-1,-1],[.3,.8],[1,0]]){
    const p=new T.Vector3(px,py,.5).applyMatrix4(eye.projectionMatrixInverse);p.divideScalar(-p.z)
    assert.ok(Math.hypot((px+c)*a-p.x,(py+d)*b-p.y)<1e-6)
  }
  // Television has a film of its own, and no Sun in it.
  assert.doesNotMatch(createFilm({T,renderer:{}}).passes[0].material.fragmentShader,/moonStill/)
})
test('an eye is dazzled a little, the raised camera as the crew’s was, and nobody at home',async()=>{
  const m=await moon('_site',{walk:new URL('../walk',import.meta.url).pathname}),{outside,world}=m,v=visitor({...m,arrive:body=>m.wear(body)},{x:0,z:0,rate:30,yaw:m.turn})
  const run=async s=>{for(let t=0;t<s;t+=v.dt){v.step();outside.live(v.dt);outside.draw(v.dt);await new Promise(setImmediate)}},film=world.film.uniforms
  assert.equal(world.glare,0);m.camera.position.set(m.print[0],EYE,m.print[1]-.01);outside.step(0);assert.ok(outside.active);await run(1.2)
  assert.ok(world.glare>.4&&world.glare<=.5);assert.equal(world.lens,0)
  v.look(-35*rad,.2);await run(.2);assert.ok(Math.abs(film.veil.value-world.glare)<.02,`with the Sun in view ${film.veil.value}`)
  v.hold(['KeyF']);await run(2);assert.ok(world.glare>.95&&world.lens===1)
  // What the visitor takes home has all of it, also when nobody looks through the camera.
  const render=world.render,seen=[];world.render=(...a)=>{seen.push([world.glare,world.lens]);return render(...a)}
  v.hold([]);await run(3);seen.length=0;outside.scenes.magazine.from(outside.eye);world.render=render
  assert.deepEqual(seen,[[1,1]]);assert.ok(world.glare<.6&&world.lens===0,'and the eye has its own back')
  v.look(180*rad);await run(.3);assert.equal(film.veil.value,0)
  // After sunset there is nothing to dazzle anybody, and in the museum neither.
  v.look(180*rad);world.time(1813086057+1e5);outside.draw(.1);assert.equal(film.veil.value,0)
  outside.home();assert.equal(world.glare,0);assert.equal(world.lens,0)
})
