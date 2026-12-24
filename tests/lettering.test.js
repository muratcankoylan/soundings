// Every sign in Shadow is as fine as a large screen where people read it, and its letters are large enough.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'

// What is painted: the words, how high the letters are, where they stand and how much room the pen has.
const sheets=[]
globalThis.document={createElement:()=>{
  const pen={fillRect(){},fillText(text,x,y,most){sheet.words.push({text,x,y,most,size:parseFloat(this.font.match(/([\d.]+)px/)[1]),mono:/mono/.test(this.font)})}},sheet={words:[],getContext:()=>pen}
  sheets.push(sheet);return sheet
}}
const {SIGNS,lay}=await import('../walk/objects.js'),{createLetter,halves,SIGN}=await import('../walk/letter.js')
const {read,write}=await import('../walk/moon/tour.js')

// 1920 x 1080, 60 degrees from top to bottom: pixels of a metre that is one metre away.
const SCREEN=1080/2/Math.tan(Math.PI/6)
// In the type of the signs a letter is .602 as wide as its size, and a capital .729 as high.
const WIDE=.602,CAPITAL=.729
const {film:{plate}}=JSON.parse(readFileSync(new URL('../museum/room/room.json',import.meta.url),'utf8'))
// How wide in metres, and from how far it is read.
const READ=[[1.55,1.2],[1.97,1.2],[3.82,2.5],[2.72,2.5],[5.34,3]]

test('no sign in Shadow is stretched where it is read, and all fit on one sheet that every card takes',()=>{
  const signs=SIGNS(plate),{slots,wide,high}=lay(signs)
  assert.equal(signs.length,READ.length);assert.ok(wide<=4096&&high<=1024,`${wide} x ${high}`)
  signs.forEach(([text,w,h],i)=>{
    const [metres,far]=READ[i],{top,wide:W,tall}=slots[i],shown=SCREEN/far
    assert.equal(w,metres);assert.ok(W/w/shown>=1&&tall/h/shown>=.99,`${text[0]??'over the film'}: ${(W/w/shown).toFixed(2)}`)
    if(i)assert.ok(top>=slots[i-1].top+slots[i-1].tall+8,'a sign far away must not mix with the next one')
    // The line over the film is written by filmTitle(), 26 of 1,024 high.
    const size=text.length?h/(text.length+.55)*.74:26/1024*w
    assert.ok(size*CAPITAL*shown>=12,`${(size*CAPITAL*shown).toFixed(1)} pixels`)
    for(const line of text)assert.ok(line.length*WIDE*size<=w*.935,'nothing is squeezed: '+line)
  })
})
const walk=(by,words=['Look.','And here?'])=>read(write({title:'For Ben',by,stops:words.map(w=>({at:'as11-40-5874',words:w}))}))
const photo=async()=>new T.Texture(),green='The green is in the scan. On the film the sky is black.'
const sign=async(letter,later=null)=>{
  sheets.length=0
  const outside={letter},easel=createLetter({T,outside,photo,title:()=>({w:1224,h:1280,label:'Buzz Aldrin on the Moon, the photographer reflected in his visor'}),cast:()=>green})
  const wait=async()=>{for(let i=0;i<4;i++){easel.update(.1);await new Promise(setImmediate)}}
  await wait();if(later){sheets[0].words.length=0;outside.letter=later;await wait()}
  const label=easel.group.children.find(o=>o.material.map);label.geometry.computeBoundingBox()
  return {sheet:sheets[0],box:label.geometry.boundingBox}
}
test('the slip on the easel can be read from two metres, whatever it says, and no line is squeezed',async()=>{
  const scan={id:'as11-40-5903',scan:true,state:'ready'},made={id:'for-you',t:398580}
  for(const [name,letter] of Object.entries({scan:{...scan,from:'plan'},sent:{...scan,from:''},ready:{...made,from:'',state:'ready'},plan:{...made,from:'plan',state:'ready'},waiting:{...made,from:'',state:'waiting'},failed:{...made,from:'',state:'failed'},
    walk:{...scan,from:'',tour:walk('Anna')},own:{...made,from:'',state:'waiting',tour:walk('Anna')},broken:{id:'',from:'',state:'broken',tour:false}})){
    const {sheet,box}=await sign(letter),fine=sheet.width/(box.max.x-box.min.x),shown=SCREEN/SIGN.from
    assert.ok(fine/shown>=1);assert.ok(Math.abs(sheet.height/(box.max.y-box.min.y)/fine-1)<1e-6,'letters keep their shape')
    // Behind it the legs of the easel are held by a bar at .6 metres.
    assert.ok(box.min.y>=.609,`${name} hangs down to ${box.min.y}`);assert.ok(sheet.words.length>1)
    for(const {text,y,size,mono} of sheet.words){
      assert.ok(size/fine*CAPITAL*shown>=12,`${name}, ${text}: ${(size/fine*CAPITAL*shown).toFixed(1)} pixels`)
      if(mono)assert.ok(text.length*WIDE*size<=SIGN.room+1e-6,`${name}, squeezed: ${text}`)
      assert.ok(y-size*.6>=8&&y+size*.6<=sheet.height-8,`${name}, over the edge: ${text}`)
    }
  }
})
test('a walk that begins at a view of a visitor still has room for the line about the green, further on',async()=>{
  const tour=read(write({title:'For Ben',by:'Anna',stops:[{at:'as11-40-5874',words:'Look.'},{at:'as11-40-5903',words:'And here?'}]})),begun={from:'',tour,begun:true,n:2,of:2}
  // The words of such a view do not matter here, only that it is none of the crew's.
  const {sheet}=await sign({id:'made',state:'waiting',...begun},{id:'as11-40-5903',scan:true,state:'ready',...begun})
  assert.ok(sheet.words.some(w=>w.text.startsWith('The green')))
  for(const {text,size} of sheet.words)assert.ok(size/sheet.width*1.06*CAPITAL*SCREEN/SIGN.from>=12,`${text}: ${size.toFixed(1)}`)
})
test('a long line stands on two of about the same length, and a word is never cut',()=>{
  assert.deepEqual(halves('Two men',48),{size:48,lines:['Two men']})
  const {size,lines}=halves('Taken by a visitor at 110:43:00 mission time, in this museum’s reconstruction.',48)
  assert.deepEqual(lines,['Taken by a visitor at 110:43:00 mission','time, in this museum’s reconstruction.']);assert.ok(size>40&&size<41)
  assert.deepEqual(halves('Written by a visitor, signed “A teacher and her class of thirty”',48).lines,['Written by a visitor, signed','“A teacher and her class of thirty”'])
  const one=halves('x'.repeat(80),48);assert.equal(one.lines.length,1);assert.ok(80*WIDE*one.size<=SIGN.room+1e-6)
})
