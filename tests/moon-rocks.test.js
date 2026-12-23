import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createRocks} from '../walk/moon/rocks.js'

// One stone, half a metre wide, twenty metres to the west, with the Sun behind the visitor.
function lay(slope,elevation=10,s={x:-20,z:0,d:.5,yaw:0,wide:.8,tall:.6,sunk:.2,tone:1,shape:0,id:'a'}){
  const e=elevation*Math.PI/180,uniform=()=>({value:null})
  const sun={direction:new T.Vector3(Math.cos(e),Math.sin(e),0),tangent:Math.tan(e),uniforms:{moonSun:uniform(),moonSunTangent:uniform(),moonShare:uniform()}}
  const rocks=createRocks({T,sun,regolith:{uniforms:{}},ground:{height:x=>Math.max(0,-20-x)*slope},stones:{within:()=>[s]},quality:'low'})
  rocks.update(0,0)
  const strips=rocks.group.children.find(m=>m.geometry.attributes.from),stones=rocks.group.children.filter(m=>m!==strips)
  return {strips,stones,long:strips.geometry.attributes.from.array[2],many:strips.geometry.instanceCount}
}
test('a stone is drawn after its own shadow, or the shadow lies across its foot',()=>{
  const {strips,stones,many}=lay(0)
  assert.equal(many,1);assert.ok(stones.length>1)
  for(const m of stones){assert.ok(m.renderOrder>strips.renderOrder);assert.equal(m.material.transparent,strips.material.transparent)}
})
test('the shadow of a stone ends where the ground meets it',()=>{
  const high=.5*.6*.8,level=high/Math.tan(10*Math.PI/180)
  assert.ok(Math.abs(lay(0).long-level)<.01)
  assert.ok(Math.abs(lay(.2).long-high/(Math.tan(10*Math.PI/180)+.2))<.01,'sooner on a wall that rises')
  assert.ok(Math.abs(lay(-.08).long-high/(Math.tan(10*Math.PI/180)-.08))<.05,'later on land that falls')
})
