import test from 'node:test'
import assert from 'node:assert/strict'
import {createList,high,TASKS} from '../walk/moon/checklist.js'

const box=(start={})=>{const kept={...start};return {kept,getItem:k=>kept[k]??null,setItem(k,v){kept[k]=v},removeItem(k){delete kept[k]}}}
test('the list ticks itself off, keeps the best, and remembers it',()=>{
  const storage=box(),events=[],list=createList({storage,of:{match:14},record:(...e)=>events.push(e)})
  assert.equal(list.done,0);assert.match(list.sentence(),/^To do outside: jump, see what a camera saw/)
  assert.equal(list.mark('leap',1.84),true);assert.equal(list.mark('leap',1.2),false);assert.equal(list.mark('leap',2.31),false)
  assert.equal(list.lines().find(l=>l.id==='leap').value,'1.1 m, 2.3 s')
  assert.equal(list.mark('stone',31.4),true);assert.equal(list.lines().find(l=>l.id==='stone').value,'31 m')
  assert.equal(list.mark('match',1),true);assert.equal(list.lines().find(l=>l.id==='match').value,'1 of 14')
  // Six things have to be looked at before this one counts.
  assert.equal(list.mark('label',5),false);assert.equal(list.done,3);assert.equal(list.mark('label',6),true)
  assert.equal(list.mark('call'),true);assert.equal(list.lines().find(l=>l.id==='call').value,'')
  assert.deepEqual(events.map(e=>e[1]),['leap','stone','match','label','call'])
  const later=createList({storage,of:{match:14}})
  assert.equal(later.done,5);assert.match(later.sentence(),/^Done outside: jump \(1\.1 m, 2\.3 s\).*Still open: /)
  // How high: up for half of the time, and slower by 1.622 metres a second in each second.
  assert.ok(Math.abs(high(3.11)-(1.622*(3.11/2)**2/2))<1e-9);assert.equal(high(3.11).toFixed(1),'2.0')
  // The landing says where it begins, until it is done.
  assert.equal(list.lines().find(l=>l.id==='land').value,'at the ladder');assert.match(list.sentence(),/land Eagle yourself \(at the ladder\)\.$/)
  list.mark('land',30);assert.equal(list.lines().find(l=>l.id==='land').value,'')
  later.clear();assert.equal(createList({storage}).done,0)
})
test('a list that was damaged, or is not there, starts empty',()=>{
  for(const text of ['{','null','[1,2]','{"leap":"x","other":4,"stone":-3,"call":1e99}']){
    const list=createList({storage:box({'soundings.outside':text})});assert.ok(list.done<=1,text);assert.equal(list.lines().length,TASKS.length)
  }
  const shut=createList({storage:{getItem(){throw Error('shut')},setItem(){throw Error('shut')},removeItem(){throw Error('shut')}}})
  assert.equal(shut.mark('call'),true);assert.equal(shut.done,1);shut.clear();assert.equal(shut.done,0)
  assert.equal(shut.mark('nothing'),false);assert.equal(shut.mark('leap',NaN),false)
})
test('two windows of the museum keep one list, and the better of the two counts',()=>{
  const storage=box(),a=createList({storage}),b=createList({storage})
  a.mark('leap',2.4);b.mark('leap',1.9);b.mark('call');a.mark('stone',12)
  const later=createList({storage});assert.deepEqual(later.story().done,['leap','stone','call']);assert.equal(later.story().best.leap,2.4)
})
