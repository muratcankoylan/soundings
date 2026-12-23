// The signs over the bays may say no more than the catalogue does, can be read before
// one stands under them, and never hang before a print. The floor mirrors every print
// under the place where it hangs, and no print has holes from afar.
import test,{after} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {SIGN,bays,hours,letter} from '../walk/photographs-signs.js'
import {traces} from '../walk/photographs-surface.js'
import {evidence} from '../walk/mission.js'

const print=(id,film)=>({id:'record-photo-as11-'+id,note:`Moonwalk · Magazine ${film} · color`})

test('a sign names the film most of a bay was taken on, and where the hour is not known it says so',()=>{
  // The moonwalk took two and a half hours. What hangs for days in lunar orbit has no hour.
  assert.deepEqual(hours([print('40-5850')]),{from:109,to:112,hours:'MISSION HOURS'})
  assert.deepEqual(hours([print('38-5556')]),{from:75,to:136,hours:'SOMETIME IN HOURS'})
  const bay=[...Array(28).fill(print('40-5850','40 S')),...Array(12).fill(print('38-5556','38 O'))]
  const signs=bays(Array.from({length:34},()=>bay).flat())
  assert.equal(signs.length,34)
  assert.deepEqual(signs[33],{place:'BAY 34',film:'40 S',count:28,from:109,to:112,hours:'MISSION HOURS',also:['38 O']})
})

test('the letters are 24 pixels high as soon as the whole sign can be seen, and no print is ever behind it',()=>{
  // A level look from eye height, sixty degrees, 720 pixels.
  const slope=Math.tan(Math.PI/6),away=(SIGN.bottom+SIGN.height-1.64)/slope
  assert.ok(SIGN.letter*360/slope/away>=24,'letters '+(SIGN.letter*360/slope/away).toFixed(1)+' px')
  // The highest print ends at 3.85 m, over every eye. Whatever hangs higher covers none.
  assert.ok(SIGN.bottom>3.85)
  const words=[],sheet={measureText:()=>({actualBoundingBoxAscent:73}),fillRect(){},
    fillText(text,x,y,width){words.push(text);assert.ok(x>=0&&x<=256&&y>0&&y<208&&width<=256,text+' leaves the sign')}}
  letter(sheet,{place:'BAY 27',film:'44 V',from:75,to:101,hours:'SOMETIME IN HOURS',also:['43 T']},0,0,256,208)
  assert.deepEqual(words,['BAY 27','MAGAZINE','44 V','SOMETIME IN HOURS','75–101','ALSO 43 T'])
})

// A museum that was built before this room had its own surfaces cannot answer.
const built='_site/museum/',skip=!existsSync(built+'photographs-surface.js')&&'this room is not built yet'
test('every sign in the installed room agrees with the prints under it',{skip},()=>{
  const {rows}=JSON.parse(readFileSync(built+'plates.json'))
  for(const [i,sign] of bays(rows).entries()){
    const on=film=>rows.slice(i*40,i*40+40).filter(r=>r.note.includes('Magazine '+film)),mine=on(sign.film)
    assert.equal(mine.length,sign.count,sign.place)
    for(const other of sign.also)assert.ok(on(other).length<=sign.count,sign.place)
    for(const {id} of mine){
      const [from,to]=evidence({},id).event
      assert.ok(from>=sign.from*3600&&to<=sign.to*3600,`${sign.place}: ${id}`)
    }
  }
})

let vault
async function room(){
  if(vault)return vault
  const {root}=await import('./installed-museum.mjs'),T=await import('three')
  vault=await (await import(new URL('photographs.js',root))).photographs(T)
  vault.root.updateMatrixWorld(true)
  return vault
}
after(()=>vault?.dispose())

test('the floor shows every print under the place where it hangs',{skip},async()=>{
  const T=await import('three'),{rows}=(await room()).asked
  // A contact sheet on which every cell has its own column and row for a colour.
  const cells=Uint8ClampedArray.from({length:37*37*4},(_,i)=>i%4?i%4===1?Math.floor(i/4/37):0:i/4%37)
  document.createElement=()=>({getContext:()=>({drawImage(){},getImageData:()=>({data:cells})})})
  const {map,read}=traces(T,rows),floor=map.image.data
  read.call({map},null,37*108)
  for(let i=0;i<1360;i++){
    const p=vault.root.worldToLocal(vault.point(i).point),[x,y,w,h]=rows[i].crop
    const at=4*((Math.round((p.y-.5)/.45)+(p.x<0?0:8))*85+Math.floor((-p.z-1.1)/2.6*5))
    assert.deepEqual([floor[at],floor[at+1]],[Math.floor((x+w/2)/108),Math.floor((y+h/2)/108)],rows[i].frame)
  }
})

test('from either end of the room no card shows through the print before it',{skip},async()=>{
  const T=await import('three'),{root,point}=await room()
  const bones=root.getObjectByName('Gallery structure'),{polygonOffset,polygonOffsetUnits}=bones.material
  // The museum tells 2^24 depths apart between 3.5 centimetres and 105 metres. To
  // draw a flat sheet costs one or two of them, for the print and for the card.
  const step=w=>2**24*105/(105-.035)*(1-.035/w)
  const cards=[],m=new T.Matrix4()
  for(let i=0;i<bones.count;i++)if(bones.instanceColor.getX(i)===-1){
    bones.getMatrixAt(i,m)
    const middle=new T.Vector3().setFromMatrixPosition(m),out=new T.Vector3().setFromMatrixColumn(m,2)
    cards.push([middle.addScaledVector(out,.5),out.normalize()])
  }
  assert.equal(cards.length,1360)
  let least=Infinity
  for(const z of [-1,-46.5]){
    const eye=new T.Vector3(0,1.64,z)
    for(const [i,[front,out]] of cards.entries()){
      const ray=root.worldToLocal(point(i).point).sub(eye),facing=ray.dot(out)
      if(facing>=0)continue
      const far=Math.abs(ray.z),behind=front.clone().sub(eye).dot(out)/facing
      least=Math.min(least,step(behind*far)-step(far)+(polygonOffset?polygonOffsetUnits:0))
    }
  }
  assert.ok(least>3,'only '+least.toFixed(2)+' steps')
})
