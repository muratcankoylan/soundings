import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {readFileSync} from 'node:fs'
import {batch} from '../walk/descent.js'
import {fittings,lamp} from '../walk/descent-fittings.js'

// Every colour gets a number of its own, so that a part can be told from another.
const paint=Object.fromEntries(['steel','brass','iron','slate','black','apron','mint','ivory','gold'].map((k,i)=>[k,i+1]))
const kit=batch(T)
fittings(kit,paint)
const {geometry}=kit.finish(new T.Group(),new T.MeshBasicMaterial(),'')
const {position:P,coating}=geometry.attributes,spots=Array.from({length:P.count},(_,i)=>({x:P.getX(i),y:P.getY(i),z:P.getZ(i),finish:coating.getX(i)}))
const inside=(a,b)=>spots.filter(p=>p.x>a[0]&&p.x<b[0]&&p.y>a[1]&&p.y<b[1]&&p.z>a[2]&&p.z<b[2])

test('what was built round the tapes leaves the ways and the pictures free',()=>{
  assert.deepEqual(inside([-1.3,.004,-26.3],[1.3,2.4,-.24]),[],'something stands in the aisle')
  assert.deepEqual(inside([-3.1,.3,-26.7],[3.1,6.5,-26.1]),[],'something hangs before the large photograph')
  // The slip of paper that asks people to walk on hangs on the far console.
  assert.deepEqual(inside([-.45,.80,-24.6],[.45,1.0,-24.2]),[])
  for(const {x,y,z} of spots)assert.ok(Number.isFinite(x+y+z)&&Math.abs(x)<7&&y>-.01&&y<7)
})
test('a tube is seen from the bank under it and not from the middle of the aisle',()=>{
  const tubes=spots.filter(p=>p.finish===1&&p.y>3),shades=spots.filter(p=>p.finish===0&&p.y>3.4&&p.y<3.55&&Math.abs(p.x)<1.8)
  assert.equal(new Set(tubes.map(p=>Math.sign(p.x)+Math.round(p.z*10))).size>=16,true)
  // How steeply somebody looks up, 1.64 m tall and `from` metres off the middle.
  const slope=(p,from)=>(p.y-1.64)/(Math.abs(p.x)-from),lip=from=>Math.min(...shades.map(p=>slope(p,from)))
  assert.ok(Math.min(...tubes.map(p=>slope(p,0)))>lip(0),'the first thing at the door would be a row of bare tubes')
  assert.ok(Math.min(...tubes.map(p=>slope(p,.9)))<lip(.9))
})
test('the lamps hang one behind the other, and all of it stays small',()=>{
  for(let j=1;j<8;j++)assert.ok(lamp(j).z-lamp(j).half>lamp(j-1).z+lamp(j-1).half+.15)
  assert.ok(lamp(7).z+lamp(7).half<26.1)
  assert.ok(geometry.index.count/3<24000,String(geometry.index.count/3))
})
test('the strip along the deck does not share a place with the plate under it',()=>{
  // Two faces in one plane flicker as soon as somebody walks.
  const plate=+readFileSync(new URL('../walk/descent.js',import.meta.url),'utf8').match(/^const deckEdge=([\d.]+)$/m)[1]
  const strip=Math.min(...spots.filter(p=>p.finish===0&&p.y>.036&&p.y<.049&&Math.abs(p.x)<1.4).map(p=>Math.abs(p.x)))
  assert.ok(plate-strip>.001&&plate-strip<.004,`${strip} before ${plate}`)
})
test('no shader of the room takes a power below zero or the logarithm of zero',()=>{
  // GLSL leaves both open, and a graphics card may answer with no number at all.
  for(const name of ['descent.js','descent-wear.js']){
    const code=readFileSync(new URL('../walk/'+name,import.meta.url),'utf8')
    for(const [call,,base] of code.matchAll(/(?<![.\w])(pow|log2)\((.{0,24})/g))
      assert.match(base,call.startsWith('pow')?/^max\(0\.,/:/^max\(1\.,/,name+': '+call)
  }
})
test('the lit enamel tells the picture to leave it alone, in the number the picture knows',()=>{
  const text=name=>readFileSync(new URL('../walk/'+name,import.meta.url),'utf8')
  const [,mark]=text('develop.js').match(/^const FINISHED=(\d+)$/m)
  assert.ok(text('descent.js').includes(`finish==5.?${mark}.:1.`))
})

test('the words about the Earth hang free over the stands before them',()=>{
  const code=readFileSync(new URL('../walk/descent.js',import.meta.url),'utf8'),read=pattern=>+code.match(pattern)[1]
  const middle=read(/plaques=batch\(T\),eyes=([\d.]+)/),tall=read(/plaques\.box\(iron,1\.163,eyes,-24\.928,1\.135,([\d.]+)/)
  // The long magnifier is the highest thing next to it.
  const bar=read(/bar\.position\.set\(0,([\d.]+),/)+(.1155+.058)/2
  assert.ok(middle-tall/2>bar,`${middle-tall/2} is not above ${bar}`)
  assert.match(code,/flat\(T,parent,label\(T,\['AS11-44-6549 [^\n]+,1\.163,eyes,-24\.865,/,'the paper is on the plate')
})
