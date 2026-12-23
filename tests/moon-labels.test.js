import test from 'node:test'
import assert from 'node:assert/strict'
import {gazed,short,createLabels} from '../walk/moon/labels.js'
import {createWords} from '../walk/moon/words.js'

const eye={x:0,y:1.64,z:0},north={x:0,y:0,z:-1}
const spot=(id,z,r,rest)=>({id,x:0,y:1.64,z,r,name:id,line:'A line.',source:'AS11-40-5952. https://example.org/a',kind:'photographed',...rest})
test('the eye finds what it looks at, the small before the large, and only while it is there',()=>{
  const whole=spot('whole',-5,1),detail=spot('detail',-4.2,.2)
  assert.equal(gazed([whole,detail],eye,north,0),detail)
  assert.equal(gazed([whole],eye,{x:0,y:0,z:1},0),null,'behind the visitor')
  assert.equal(gazed([detail],{...eye,z:6},north,0),null,'too far for something small')
  assert.equal(gazed([spot('later',-3,.5,{from:100})],eye,north,99),null)
  assert.equal(gazed([spot('gone',-3,.5,{until:100})],eye,north,100),null)
  assert.equal(gazed([spot('aside',-3,.3)],{...eye,x:1},north,0),null)
})
test('a source fits on one line and loses its addresses',()=>{
  assert.equal(short('AS11-40-5952. https://ilrs.example/x.html'),'AS11-40-5952')
  assert.ok(short('word '.repeat(60)).length<=86)
  assert.doesNotMatch(short('Measured: https://a.example/b. The rest.'),/http/)
})
test('a label comes after a moment of rest, once, and goes when the eye leaves',()=>{
  const said=[],hushed=[],view={...north}
  const labels=createLabels({T:{Vector3:class{}},world:{parts:[{spots:[spot('flag',-4,.7)]},{}]},
    eye:{position:eye,getWorldDirection:v=>Object.assign(v,view)},
    words:{say:w=>said.push(w),hush:r=>hushed.push(r)},record(){}})
  const run=s=>{for(let i=0;i<s*20;i++)labels.update(.05,0)}
  run(.3);assert.equal(said.length,0)
  run(1);assert.equal(said.length,1);assert.match(said[0].source,/^In the photographs · AS11-40-5952$/)
  run(8);assert.equal(said.length,1)
  view.z=1;run(2);assert.deepEqual(hushed,[1.5])
  view.z=-1;run(2);assert.equal(said.length,1,'not again at once')
  run(26);assert.equal(said.length,2)
})
test('a thing that the visitor has just moved is told anew at once, and then as before',()=>{
  const said=[],view={...north};let swings=false
  const labels=createLabels({T:{Vector3:class{}},world:{parts:[{spots:[spot('flag',-4,.7,{line:()=>swings?'It swings on.':'It hangs still.'})]}]},
    eye:{position:eye,getWorldDirection:v=>Object.assign(v,view)},words:{say:w=>said.push(w.line),hush(){},stay(){}},record(){}})
  const run=s=>{for(let i=0;i<s*20;i++)labels.update(.05,0)}
  run(3);swings=true;run(.2);assert.deepEqual(said,['It hangs still.','It swings on.']);run(8);assert.equal(said.length,2)
  // Whoever looks away and back while it still swings hears nothing twice.
  view.z=1;run(2);view.z=-1;run(2);assert.equal(said.length,2);swings=false;run(.2);assert.equal(said.at(-1),'It hangs still.');assert.equal(said.length,3)
})
test('the words stay for as long as slow eyes need, and nothing else is held by them',()=>{
  globalThis.document??={};const made=new Map(),el=id=>made.get(id)??made.set(id,{hidden:true,textContent:'',dataset:{},style:{setProperty(){}}}).get(id),view={...north}
  const words=createWords({el}),labels=createLabels({T:{Vector3:class{}},world:{parts:[{spots:[spot('flag',-4,.7)]}]},eye:{position:eye,getWorldDirection:v=>Object.assign(v,view)},words,record(){}})
  const run=s=>{for(let i=0;i<s*20;i++){labels.update(.05,0);words.update(.05)}},shown=()=>el('dispatch').hidden?'':el('line').textContent
  run(1);assert.equal(shown(),'A line.');run(20);assert.equal(shown(),'A line.');run(9);assert.equal(shown(),'','but not for ever')
  view.z=1;run(3);view.z=-1;run(1);assert.equal(shown(),'A line.');view.z=1;run(2);assert.equal(shown(),'','and they go when the eye leaves')
  view.z=-1;run(27);words.hush();labels.update(.05,0);run(.6);view.z=1;run(3);view.z=-1;run(26);view.z=1;run(3);view.z=-1;run(1)
  words.say({title:'Your camera',line:'Picture 1.'},3,2);run(2.5);assert.equal(shown(),'','the words of somebody else go when they would')
})
test('how a thing is known is said once, also where its source begins with the same word',()=>{
  const said=[],labels=createLabels({T:{Vector3:class{}},world:{parts:[{spots:[spot('ladder',-4,.7,{kind:'measured',source:'Measured on AS11-40-5862'}),spot('bag',-30,3,{kind:'measured',source:'AS11-40-5850'})]}]},
    eye:{position:eye,getWorldDirection:v=>Object.assign(v,north)},words:{say:w=>said.push(w.source),hush(){},stay(){}},record(){}})
  for(let i=0;i<40;i++)labels.update(.05,0)
  assert.deepEqual(said,['Measured on AS11-40-5862'])
})
test('a source keeps its sentences apart when the addresses go',()=>{
  assert.equal(short('AS11-40-5948: https://a.example/x.html. A round thing lies on the lid'),'AS11-40-5948. A round thing lies on the lid')
  assert.equal(short('Power https://a.example/p.pdf. Size, 7.6 cm https://b.example/s.pdf. Two cans'),'Power. Size, 7.6 cm. Two cans')
  assert.equal(short('It rings between .07 and 1 Hz: https://a.example/q'),'It rings between .07 and 1 Hz')
})
