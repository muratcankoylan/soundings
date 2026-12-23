// The few words on the screen outside: what may stand in front of what.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createWords} from '../walk/moon/words.js'

function page(plain=false,voices=false){
  const things={},el=id=>things[id]??={textContent:'',hidden:true,dataset:{},style:{setProperty(){}},classList:{add(){},remove(){}}}
  return {el,words:createWords({el,plain:()=>plain,voices:()=>voices}),low:()=>el('aside').hidden?'':el('aside').textContent,line:()=>el('dispatch').hidden?'':el('line').textContent}
}
test('what the visitor has just done stands before a voice, and a voice before a hint',()=>{
  const {words,line}=page()
  assert.ok(words.say({line:'a hint'},1,9));assert.ok(words.say({line:'a voice'},2,3));assert.equal(words.say({line:'a hint'},1,9),false);assert.equal(line(),'a voice')
  assert.ok(words.say({line:'done'},3,2));assert.equal(words.say({line:'a voice'},2),false);words.update(2.1);assert.equal(line(),'')
  assert.ok(words.say({line:'a voice'},2));assert.equal(line(),'a voice')
})
test('whoever hides the notes and asks for captions reads the voices, whatever hidden words would stand there',()=>{
  const {words,line}=page(true,true)
  words.say({line:'done'},3,60);assert.equal(line(),'');assert.ok(words.say({line:'“Okay.”'},2,3));assert.equal(line(),'“Okay.”')
  assert.equal(words.say({line:'a hint'},1),false,'and nothing hidden takes a voice away');assert.equal(line(),'“Okay.”')
  // Without captions there is nothing to read at all.
  const none=page(true);none.words.say({line:'“Okay.”'},2);assert.equal(none.line(),'');none.words.aside('Ticked off.');assert.equal(none.low(),'')
})
test('while the first line is taken a voice stands in the second one, and nothing smaller replaces it',()=>{
  const {words,low}=page()
  words.aside('Ticked off.',8);words.aside('Houston: “Roger.”',4,2);assert.equal(low(),'Houston: “Roger.”')
  words.aside('Ticked off.',8);assert.equal(low(),'Houston: “Roger.”');words.update(4.1);assert.equal(low(),'')
  words.aside('Ticked off.',8);assert.equal(low(),'Ticked off.');words.aside();assert.equal(low(),'')
})
test('words about something before the eyes go when it does',()=>{
  const {words,line}=page();let there=true
  words.say({line:'Your eye is where the lens was.',only:()=>there},3,30);words.update(5);assert.notEqual(line(),'')
  there=false;words.update(.05);assert.equal(line(),'');assert.ok(words.say({line:'a hint'},1))
})
test('a screen reader hears what E would do once that stands still, and each offer once',()=>{
  const {el,words}=page(),told=()=>el('told').textContent;el('act').lastElementChild={}
  for(let i=0;i<20;i++){words.prompt(i%2?'Pick up the stone':'');words.update(.1)}
  assert.equal(told(),'','nothing while it only flickers past');words.prompt('Pick up the stone');words.update(1.3);assert.equal(told(),'E: Pick up the stone.')
  words.say({title:'Your stone',line:'It is in your hand.'},3);words.prompt();words.update(1);words.prompt('Pick up the stone');words.update(2);assert.equal(told(),'Your stone. It is in your hand.')
  words.prompt('Throw it');words.update(2);assert.equal(told(),'E: Throw it.')
})
test('a screen reader hears everything but the voices',()=>{
  const {el,words}=page()
  words.say({title:'At the flag',source:'110:10:01 mission time',line:'It is up.'},3);assert.equal(el('told').textContent,'At the flag. It is up.')
  words.say({title:'Houston',line:'“Roger.”'},3);words.update(99);words.say({title:'Buzz Aldrin',line:'“Beautiful view.”'},2);assert.doesNotMatch(el('told').textContent,/Beautiful/)
})
