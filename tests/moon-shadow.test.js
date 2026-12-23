// The Sun's shadow map has a coarse half for the whole site and a fine half round the
// visitor. Here are its measures. What it looks like is seen in a browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createSun} from '../walk/moon/sun.js'

function stage(quality='medium'){
  const drawn=[],renderer={autoClear:false,getRenderTarget:()=>null,setRenderTarget(t){if(t)this.target=t},render(){drawn.push(this.target.scissor.clone())}}
  const sun=createSun({T,renderer,quality}),things=new T.Group()
  return {sun,drawn,things,u:sun.uniforms,at:(m,x,y,z)=>new T.Vector3(x,y,z).applyMatrix4(m.value)}
}
const suns=[[91,3],[92,10.7],[93,14],[96,22.4],[120,45],[182,77],[267,60],[269,1.5]]

test('near the boots a shadow is at least three times as fine as over the site',()=>{
  for(const quality of ['low','medium','high'])for(const [a,e] of suns){
    const {sun,things,u}=stage(quality);sun.set(a,e);sun.cast(things,{x:-6,y:.3,z:2})
    const near=u.moonCloseSize.value,site=u.moonStillSize.value
    assert.ok(near.w*3<site.w,`${quality}, Sun ${e} degrees high: ${near.w} beside ${site.w}`)
    // One dot along the light, as long as it lies on the ground.
    const {height}=sun.still.target,long=near.y/height/Math.sin(e*Math.PI/180)
    if(quality!=='low'&&e>10)assert.ok(long<.04,`Sun ${e} degrees high: a dot is ${long} m long`)
  }
})

test('whatever lies within five metres of the visitor is in the fine half',()=>{
  for(const [a,e] of suns)for(const [x,y,z] of [[0,.07,0],[-6,.4,3],[1,-1.4,27],[-15,.7,-18]]){
    const {sun,things,u,at}=stage();sun.set(a,e);sun.cast(things,{x,y,z})
    for(let turn=0;turn<12;turn++)for(const up of [-.7,0,1.6,2.3]){
      const px=x+Math.sin(turn)*5,pz=z+Math.cos(turn)*5,p=at(u.moonCloseFrom,px,y+up,pz),s=at(u.moonStillFrom,px,y+up,pz)
      const e2=Math.min(p.x,1-p.x,2*p.y-1,2-2*p.y)
      assert.ok(e2>.02,`Sun at ${a}, ${e}: ${px},${y+up},${pz} lies at ${p.x},${p.y}`)
      // The lower half never reaches into the upper one, and both know the same depth.
      if(up>=0&&Math.hypot(px-sun.site.x,pz-sun.site.z)<18)assert.ok(s.x>0&&s.x<1&&s.y>0&&s.y<.49,`Sun at ${a}, ${e}: ${px},${pz} lies at ${s.x},${s.y} in the coarse half`)
      assert.ok(Math.abs(p.z-s.z)<1e-6&&p.z>0&&p.z<1)
    }
  }
})

test('it is drawn again when the visitor has gone a way or the light has moved, and not before',()=>{
  const {sun,things,drawn,u}=stage(),size=sun.still.target.width;sun.set(92,10.7)
  sun.cast(things,{x:-6,y:.3,z:2});assert.equal(drawn.length,2,'both halves')
  assert.deepEqual(drawn.map(s=>[s.x,s.y,s.z,s.w]),[[0,0,size,size/2],[0,size/2,size,size/2]])
  for(let i=0;i<20;i++)sun.cast(things,{x:-6+i*.05,y:.3,z:2})
  assert.equal(drawn.length,2,'a metre is not enough')
  sun.cast(things,{x:-4,y:.3,z:2});assert.equal(drawn.length,3);assert.equal(drawn[2].y,size/2)
  sun.cast(things,{x:90,y:.3,z:2});assert.equal(drawn.length,3,'nothing stands out there')
  sun.set(92,11);sun.cast(things,{x:90,y:.3,z:2});assert.equal(drawn.length,5)
  sun.touch();sun.cast(things);assert.equal(drawn.length,7,'without a visitor it stays where it was')
  assert.ok(u.moonCloseSize.value.w<.01)
})

test('it follows by whole dots, so that no edge trembles',()=>{
  const {sun,things,u,at}=stage(),{width,height}=sun.still.target;sun.set(93,12)
  const part=()=>{const p=at(u.moonCloseFrom,-3,.2,1);return [p.x*width%1,p.y*height%1]}
  sun.cast(things,{x:-6,y:.3,z:2});const [x,y]=part()
  for(let i=1;i<12;i++){
    sun.cast(things,{x:-6+i*.31*(i%2?1:-1),y:.3+.07*i,z:2+i*.47});const [p,q]=part(),far=(a,b)=>Math.min(Math.abs(a-b),1-Math.abs(a-b))
    assert.ok(far(p,x)<.01&&far(q,y)<.01,`after ${i} moves the grid lies ${far(p,x)} and ${far(q,y)} of a dot beside itself`)
  }
})
