// The signs over the bays may say no more than the catalogue does, can be read before
// one stands under them, and never hang before a print. The floor mirrors every print
// under the place where it hangs, and no print has holes from afar.
import test,{after} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {SIGN,bays,hours,letter} from '../walk/photographs-signs.js'
import {stone,traces} from '../walk/photographs-surface.js'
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
const written=[],painted=[]
async function room(){
  if(vault)return vault
  const {root}=await import('./installed-museum.mjs'),T=await import('three'),pen=document.createElement().getContext()
  pen.fillText=(...word)=>written.push(word)
  pen.fillRect=(...rect)=>painted.push([pen.fillStyle,...rect])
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

// Every inscription is four corners on one sheet of lettering.
async function inscriptions(wide){
  const T=await import('three'),{root}=await room(),found=[]
  root.traverse(o=>{
    if(o.material?.uniforms?.map?.value?.image?.height!==2144)return
    const {position:p,uv}=o.geometry.attributes,corner=i=>new T.Vector3().fromBufferAttribute(p,i)
    for(let i=0;i<p.count;i+=4){
      const a=corner(i),b=corner(i+1)
      if(Math.abs(a.distanceTo(b)-wide)<1e-5)found.push({a,b,middle:a.clone().add(corner(i+2)).multiplyScalar(.5),left:uv.getX(i)*2048,top:(1-uv.getY(i+2))*2144})
    }
  })
  return found
}

test('a sign hangs at the bay it names, for whoever walks in and for whoever walks back',{skip},async()=>{
  const {root,point}=await room(),signs=await inscriptions(SIGN.width),cell=(x,y)=>Math.floor(x/256+.01)+8*Math.floor((y-1088)/208+.01)
  for(const [text,x,y] of written)if(/^BAY \d/.test(text))assert.equal(text,'BAY '+String(cell(x,y)+1).padStart(2,'0'))
  assert.equal(signs.length,68)
  for(const {a,b,left,top} of signs){
    const bay=cell(left,top),way=Math.sign(b.x-a.x),at=root.worldToLocal(point(bay*40+18).point),ahead=(a.z-at.z)*way
    assert.equal(Math.sign(a.x),Math.sign(at.x),'bay '+(bay+1))
    // The first bay has nothing before it, so its sign says the same on both sides.
    assert.ok(ahead>0&&ahead<2.6||way<0&&bay%17===0,`bay ${bay+1} is ${ahead.toFixed(1)} m on`)
  }
})

test('the card at the end gives the hours of the Earth beside it, and one can walk up to it',{skip},async()=>{
  const {root,constrain}=await room(),{rows}=JSON.parse(readFileSync(built+'plates.json')),when=hours([rows[1360]])
  assert.ok(written.some(([text])=>text===`${when.hours} ${when.from}–${when.to}`))
  const [card,...more]=await inscriptions(1.31)
  assert.equal(more.length,0)
  // From afar a sign that touches the cream paper would get a pale edge from it.
  const [[,x,y,w,h]]=painted.filter(([ink,,top])=>ink==='#e6d4ab'&&top>1088),signs=painted.filter(([,,,wide,high])=>wide===256&&high===208)
  assert.equal(signs.length,34)
  for(const [,a,b,c,d] of signs)assert.ok(Math.max(a-x-w,x-a-c,b-y-h,y-b-d)>=16,`${a} ${b}`)
  const goal=root.localToWorld(card.middle),at=root.localToWorld(goal.clone().set(0,1.64,-44))
  for(let i=0;i<40;i++){
    const next=at.clone().add(goal.clone().sub(at).setY(0).clampLength(0,.1))
    constrain(next,at);at.copy(next)
  }
  assert.ok(at.distanceTo(goal)<1,`${at.distanceTo(goal).toFixed(2)} m is too far for the small print`)
})

test('the light along the foot of the cases is as long as its lamps',{skip},async()=>{
  const T=await import('three'),bones=(await room()).root.getObjectByName('Gallery structure'),m=new T.Matrix4(),ends=[]
  for(let i=0;i<bones.count;i++){
    bones.getMatrixAt(i,m)
    const e=m.elements
    if(bones.instanceColor.getX(i)>1.5&&Math.abs(e[13]-.105)<1e-5)ends.push(e[14]-e[2]/2,e[14]+e[2]/2)
  }
  assert.equal(ends.length,68)
  const [far,near]=/clamp\(P\.z,(-[\d.]+),(-[\d.]+)\)/.exec(stone).slice(1).map(Number)
  assert.ok(Math.abs(Math.min(...ends)-far)<.05&&Math.abs(Math.max(...ends)-near)<.05)
})

// A frame of light all round it burned as bright as the prints, and said no more.
const older=!skip&&!readFileSync(built+'photographs.js','utf8').includes('chosen')&&'the installed room is older'
test('of the chosen bay only the lamp along its foot burns red, and its light falls on the floor',{skip:skip||older},async()=>{
  const T=await import('three'),vault=await room(),{rows}=vault.asked,bones=vault.root.getObjectByName('Gallery structure'),m=new T.Matrix4(),place=new T.Vector3(),span=new T.Vector3()
  assert.ok(vault.use({photo:true,index:203,id:rows[203].id}))
  const red=[]
  for(let i=0;i<bones.count;i++)if(bones.instanceColor.getX(i)>1.6&&bones.instanceColor.getY(i)<.3){
    bones.getMatrixAt(i,m);m.decompose(place,new T.Quaternion(),span)
    if(Math.max(...span)>1)red.push(place.clone())
  }
  assert.equal(red.length,1);assert.ok(red[0].y<.2,'it lies at the foot')
  const {x,y}=bones.material.uniforms.chosen.value
  assert.equal(x,Math.sign(red[0].x));assert.ok(Math.abs(red[0].z+2.4+2.6*y)<.3,`bay ${y} is not at ${red[0].z}`)
})

// Their lamps are painted by number among some twenty thousand pieces of furniture.
test('a receiver that speaks lights the lamp on its own lid and no other',{skip},async()=>{
  const T=await import('three'),vault=await room(),{panel:{voices}}=JSON.parse(readFileSync(built+'room.json'))
  const {contacts}=await import(new URL('contact.js',(await import('./installed-museum.mjs')).root))
  // Nobody reads the lettering here.
  document.createElement=()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})
  const wire=()=>({connect(){},disconnect(){},start(){},stop(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){}}})
  // They stay quiet for whoever is still in Shadow, west of here.
  vault.root.position.x=60;vault.root.updateMatrixWorld(true)
  const nodes=[],ctx={currentTime:0,state:'running',createGain:wire,createBufferSource:()=>(nodes.push(wire()),nodes.at(-1)),
    decodeAudioData:async v=>({duration:v.end-v.start,getChannelData:()=>[1]})}
  const links=contacts(vault,voices,{describe(){},record(){},issue:assert.fail,read:async url=>voices.voices.find(v=>url.endsWith(v.id))})
  links.init(ctx,{source:()=>({move(){},active(){}})})
  links.interrupt=links.complete=()=>{}
  const bones=vault.root.getObjectByName('Gallery structure'),m=new T.Matrix4(),at=new T.Vector3()
  const lit=()=>Array.from({length:bones.count},(_,i)=>i).filter(i=>bones.instanceColor.getX(i)===1.5)
  for(const {anchor} of voices.voices){
    const position=vault.point(anchor).point
    for(let i=0;i<2;i++){links.update({position},true);ctx.currentTime+=1.3}
    await new Promise(setImmediate)
    const v=voices.voices.find(v=>v.id===links.stats.playing)
    links.indicate({anchor:v.id,mount:v.anchor,channel:v.channel,start:v.start})
    assert.equal(lit().length,1,v.id)
    bones.getMatrixAt(lit()[0],m)
    const pane=vault.root.getObjectByName('Secondary channel counter')
    pane.updateWorldMatrix(true,false)
    pane.worldToLocal(at.setFromMatrixPosition(m).applyMatrix4(bones.matrixWorld))
    assert.ok(at.distanceTo(new T.Vector3(.982,0,.007))<.001,v.id+' lights a lamp at '+at.toArray().map(n=>n.toFixed(2)))
    nodes.at(-1).onended();ctx.currentTime+=9
    assert.deepEqual(lit(),[])
  }
  assert.equal(links.stats.count,voices.voices.length)
})
