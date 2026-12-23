// The way to the Moon for whoever does not know that a photograph is a door.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {moonButton} from '../walk/moon-button.js'

const node=()=>{const set=new Set(),span={textContent:'Walk on the Moon'};return {hidden:true,style:{},offsetWidth:220,querySelector:()=>span,span,set,focus(){},
  classList:{contains:c=>set.has(c),toggle(c,on){on?set.add(c):set.delete(c)}}}}
function museum({ready=true,loads=true,room='Shadow'}={}){
  const nodes={'moon-open':node(),'moon-pin':node(),moon:node(),room:node()},log=[],heard=[]
  globalThis.window={addEventListener:(type,run)=>heard.push(run)};globalThis.innerWidth=830;globalThis.innerHeight=505
  const camera=new T.PerspectiveCamera(60,830/505,.035,105),outside={ready,active:false,open:0,trips:0,call:async now=>{log.push('call '+now);if(loads)outside.ready=true}}
  const at={running:true,room}
  const button=moonButton({T,el:id=>nodes[id],camera,outside,out(){log.push('out');outside.active=true;return true},tell:t=>log.push('tell '+t),stand:t=>log.push('stand '+t),running:()=>at.running,enter:()=>{log.push('enter');at.running=true},room:()=>at.room})
  const look=(x,z,yaw=0)=>{camera.position.set(x,1.64,z);camera.rotation.set(0,yaw,0);camera.updateMatrixWorld()}
  look(1.25,4.11,.267)
  return {nodes,log,camera,outside,at,button,look,press:(key,more={})=>heard.forEach(run=>run({key,code:'Key'+key.toUpperCase(),preventDefault(){log.push('kept')},...more}))}
}
const soon=()=>new Promise(setImmediate)

test('from the first picture on a button and the photograph itself say where the Moon is',()=>{
  const m=museum();m.button.update()
  assert.equal(m.nodes['moon-open'].hidden,false);assert.equal(m.nodes['moon-pin'].hidden,false);assert.equal(m.nodes.moon.hidden,false);assert.ok(m.nodes['moon-open'].set.has('new'))
  const [x,y]=m.nodes['moon-pin'].style.transform.match(/-?\d+(?=px)/g).map(Number)
  assert.ok(x>500&&x<720&&y>250&&y<330,`the label stands at ${x}, ${y}`)
  m.look(1.25,4.11,Math.PI);m.button.update();assert.equal(m.nodes['moon-pin'].hidden,true,'not behind the back')
  m.look(4.38,-3.2);m.button.update();assert.equal(m.nodes['moon-pin'].hidden,true,'nor where it opens by itself')
  m.look(1.25,4.11,.267);m.at.room='The Descent';m.button.update();assert.equal(m.nodes['moon-pin'].hidden,true);assert.equal(m.nodes['moon-open'].hidden,false,'the button is in every room')
  // Whoever has been there knows the photograph.
  m.at.room='Shadow';m.outside.trips=1;m.button.update();assert.equal(m.nodes['moon-pin'].hidden,true);assert.equal(m.nodes['moon-open'].hidden,false);assert.ok(!m.nodes['moon-open'].set.has('new'))
})
test('the button, the label, the page behind Escape and the key M lead out, once',async()=>{
  for(const go of [m=>m.nodes['moon-open'].onclick(),m=>m.nodes['moon-pin'].onclick(),m=>{m.at.running=false;m.nodes.moon.onclick()},m=>m.press('m'),m=>m.press('M')]){
    const m=museum();go(m);m.button.update();await soon();m.button.update();m.button.update()
    assert.equal(m.log.filter(l=>l==='out').length,1);assert.equal(m.nodes['moon-open'].hidden,true);assert.equal(m.button.wanted,false)
  }
  const m=museum();for(const more of [{ctrlKey:true},{metaKey:true},{repeat:true},{target:{closest:()=>true}}])m.press('m',more)
  m.at.running=false;m.press('m');m.button.update();assert.deepEqual(m.log,[],'not while somebody types, or behind the pause')
})
test('while the Moon is on its way the button says so, and goes out as soon as it is there',async()=>{
  let come;const m=museum({ready:false});m.outside.call=()=>new Promise(done=>{come=()=>{m.outside.ready=true;done()}})
  m.nodes['moon-open'].onclick();m.button.update()
  assert.equal(m.nodes['moon-open'].span.textContent,'Loading the Moon…');assert.deepEqual(m.log,['stand The Moon is loading. You will be there in a moment.']);assert.equal(m.nodes['moon-pin'].hidden,true)
  m.nodes['moon-open'].onclick();m.button.update();assert.equal(m.log.length,1,'a second press changes nothing')
  come();await soon();m.button.update();assert.deepEqual(m.log.slice(1),['out','stand '])
})
test('when the Moon does not come, the visitor reads it, and may try again',async()=>{
  const m=museum({ready:false,loads:false});m.press('m');m.button.update();await soon();m.button.update()
  assert.match(m.log.at(-1),/^tell The Moon could not be loaded\. Check the connection/);assert.equal(m.button.wanted,false);m.button.update();assert.equal(m.nodes['moon-open'].span.textContent,'Walk on the Moon')
  m.press('m');assert.equal(m.log.filter(l=>l==='call true').length,2)
})
