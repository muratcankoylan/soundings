import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {portrait,poses,sheet,hung,azimuth,known,REACH} from '../walk/moon/poses.js'
import {createGround} from '../walk/moon/ground.js'
import {LANDING,HATCH,INSIDE} from '../walk/moon/frame.js'

const lens=pose=>{
  // A camera with the photograph's own angles: x right and y down in pixels.
  const place=new T.Vector3(...pose.position),turn=new T.Quaternion(...pose.quaternion).invert()
  return p=>{const v=p.clone().sub(place).applyQuaternion(turn);return [pose.centre[0]+pose.focal*v.x/-v.z,pose.centre[1]-pose.focal*v.y/-v.z]}
}
test('from the place of the lens a hung photograph covers exactly what it shows',()=>{
  for(const pose of [portrait,...poses]){
    const see=lens(pose),s=sheet(pose),q=new T.Quaternion(...pose.quaternion),m=new T.Vector3(...s.middle)
    for(const [u,v] of [[0,0],[1,0],[0,1],[1,1],[.5,.5],[.2,.7]]){
      const [px,py]=see(new T.Vector3((u-.5)*s.width,(.5-v)*s.height,0).applyQuaternion(q).add(m))
      assert.ok(Math.hypot(px-u*pose.width,py-v*pose.height)<.01,pose.id+' '+[u,v,px,py])
    }
    assert.ok(Math.abs(new T.Vector3(0,0,-1).applyQuaternion(q).dot(m.sub(new T.Vector3(...pose.position)))-REACH)<1e-4)
  }
})
test('how well a place is known is said in centimetres, or in metres',()=>{
  assert.equal(known(portrait),'Good to 7 cm');assert.equal(portrait.shares,500);assert.equal(known({sure:.995}),'Good to 1.0 m');assert.equal(known({sure:.5}),'Good to 50 cm')
  for(const p of poses)assert.ok(p.sure>0&&p.sure<5&&Number.isInteger(p.shares)&&/^Good to (?:\d\d? cm|\d\.\d m)$/.test(known(p)),p.id+' '+known(p))
})
test('every pose is a real camera on this ground',()=>{
  const ground=createGround()
  assert.equal(new Set(poses.map(p=>p.id)).size,poses.length)
  // One roll of film: a higher number was taken later.
  for(const [i,p] of poses.entries())if(i)assert.ok(p.id>poses[i-1].id&&p.t>poses[i-1].t,p.id)
  for(const p of [portrait,...poses]){
    assert.match(p.id,/^as11-40-5[89]\d\d$/)
    assert.ok(Math.abs(Math.hypot(...p.quaternion)-1)<1e-4,p.id+' turn')
    // In somebody's hands on the ground, or before the walk at Eagle's window.
    const [low,high]=p.t<HATCH?[4.4,6]:[.9,1.9],[x,y,z]=p.position,up=y-ground.height(x,z)
    assert.ok(Math.hypot(x,z)<90&&up>low&&up<high,`${p.id} is ${up.toFixed(2)} m above the ground`)
    assert.ok(p.t>LANDING&&p.t<INSIDE,p.id+' '+p.t);assert.ok(p.t<HATCH||/^[AB]$/.test(p.by),p.id+' '+p.by)
    const a=azimuth(p),f=new T.Vector3(0,0,-1).applyQuaternion(new T.Quaternion(...p.quaternion))
    assert.ok(Math.abs(((Math.atan2(f.x,-f.z)*180/Math.PI-a)%360+540)%360-180)<1e-6,p.id+' bearing')
  }
  assert.ok(hung(portrait,4.69).distance>4.5)
  // The door: the photographer stood two metres west of the north foot pad.
  const [x,,z]=portrait.position;assert.ok(portrait.id==='as11-40-5903'&&Math.hypot(x+3.2,z+4)<.05&&Math.abs(azimuth(portrait)-53.9)<.2)
})
