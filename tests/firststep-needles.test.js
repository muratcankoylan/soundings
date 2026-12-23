// The dark hand of a dial has to say what the archive says about its tape.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {level,lean,swing,scale,blade} from '../walk/firststep-needles.js'
import {held} from '../walk/sentence.js'

const degree=Math.PI/180
// Marks 96 to 107 of the minute, four to a second, copied from firststep.json. The
// last number is the loudest mark of the second that begins where the red hand
// rests. That is 24.6 or 25.978 s, so the quarters 98 to 101 or 103 to 106.
const tapes=[
  [24,'HR1.03',[0,0,8,19,20,10,20,20,19,17,19,19],20],
  [38,'HR2.15',[20,21,22,24,23,23,22,17,16,25,24,24],24],
  [3,'HR1.26',[-7,-7,-7,-7,-7,-7,-7,-8,14,14,13,13],14],
  // No speech was found on this one, but the tape isn't silent.
  [40,'HR1.13',[-8,-8,-8,-7,-7,-7,-7,-7,-13,-12,-10,-10],13],
  [5,'HR1.21',[0,0,0,8,15,6,15,15,15,13,15,14],15],
  // Nothing was kept of this second.
  [4,'HR1.15',[0,0,0,0,0,0,0,0,0,0,0,0],0]
]
const minute=quarters=>[...Array(96).fill(0),...quarters,...Array(132).fill(0)]

test('at rest the dark hand of a dial stands at the level of its own tape',()=>{
  for(const [i,code,quarters,loud] of tapes){
    const marks=minute(quarters),{from}=held(i)
    assert.equal(marks.length,240)
    for(const calm of [false,true]){
      const angle=swing(marks,from,from,calm)/degree
      assert.ok(Math.abs(angle-(235+3.75*loud))<1,code+' stands at '+angle)
    }
  }
})

test('where the archive kept nothing the hand lies at zero',()=>{
  assert.equal(lean(level(Array(240).fill(0),24.6)),scale.zero)
  assert.equal(lean(level([],0)),scale.zero)
  assert.equal(lean(level(minute([]),59.9)),scale.zero,'and the end of the minute holds nothing')
})

test('while a tape runs the hand goes from level to level and never past them',()=>{
  const marks=minute(tapes[0][2]),low=scale.zero,high=lean(20)
  let before=swing(marks,24),most=0
  for(let t=24;t<29;t+=1/60){
    const at=swing(marks,t)
    assert.ok(at>=low-1e-9&&at<=high+1e-9,'at '+t)
    most=Math.max(most,Math.abs(at-before));before=at
  }
  // The drawn frames follow each other without a jump.
  assert.ok(most<15*degree,most/degree+' degrees in one frame')
  assert.ok(Math.abs(swing(marks,24.99)-lean(level(marks,24.75)))<1e-9,'and it has arrived before the next quarter')
})

test('for a visitor who wants no motion it takes one step a second',()=>{
  const marks=minute(tapes[0][2]),from=24.6,seen=[]
  for(let t=from;t<from+3;t+=1/60){
    const at=swing(marks,t,from,true)
    if(at!==seen.at(-1))seen.push(at)
  }
  assert.ok(seen.length<=3)
  assert.equal(seen[0],lean(20))
})

test('the scale ends before the numbers of the seconds and the hand points along it',()=>{
  assert.ok(lean(99)===lean(scale.top)&&lean(scale.top)<360*degree)
  const g=blade(T),p=g.attributes.position
  const wide=y=>{const x=[];for(let i=0;i<p.count;i++)if(Math.sign(p.getY(i))===y)x.push(p.getX(i));return Math.max(...x)-Math.min(...x)}
  assert.ok(wide(1)<.5*wide(-1),'the tip is the narrow end')
})

test('no shader of the room takes a power of a number that can fall below zero',()=>{
  // GLSL doesn't say what comes out. The software renderer that draws our checks gives
  // a number. A graphics card may give none, and the glow would spread that everywhere.
  const sure=/^(?:max\(|tube\(|1\.-clamp\(|1\.-facing,|\.5\+\.5\*cos\(|\.72\+\.28\*cos\()/
  for(const name of ['firststep.js','firststep-glass.js']){
    const code=readFileSync(new URL('../walk/'+name,import.meta.url),'utf8')
    for(const [,base] of code.matchAll(/(?<![.\w])pow\((.{0,40})/g))assert.match(base,sure,name)
  }
})
