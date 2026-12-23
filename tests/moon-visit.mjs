// Somebody on their first visit outside, on the whole Moon, with the feet and hands of
// walk/body.js. 'read' has every line that stood at the top, 'notes' those beside it.
import assert from 'node:assert/strict'
import {moon} from './robot-moon.mjs'
import {visitor} from './robot-body.mjs'
import {EYE} from './robot-flood.mjs'
import {apply} from '../walk/moon/gate.js'

globalThis.Image??=class{decode(){return Promise.resolve()}}
export const el=id=>document.getElementById(id),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))

export async function visit({still=false,coarse=false,kept={},...link}={}){
  const memory=new Map(Object.entries(kept)),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>void memory.set(k,v),removeItem:k=>void memory.delete(k)}
  const m=await moon('_site',{walk:new URL('../walk',import.meta.url).pathname,link:{reduced:()=>still,device:{coarse},storage,...link}}),{outside}=m,{scenes}=outside,{words}=scenes,read=[],notes=[]
  let clock=0
  m.lively=true
  const say=words.say.bind(words),aside=words.aside.bind(words)
  words.say=(w,rank,seconds)=>{const ok=say(w,rank,seconds);if(ok)read.push({...w,seconds,at:clock});return ok}
  words.aside=(text,...more)=>{if(text)notes.push(text);return aside(text,...more)}
  const v=visitor({...m,arrive:body=>m.wear(body)},{x:0,z:0,rate:20,yaw:m.turn})
  async function run(seconds,until=()=>false){let t=0;for(;t<seconds&&!until();t+=v.dt){v.step();clock+=v.dt;await new Promise(setImmediate)}return t}
  // Through the large photograph, as everybody goes the first time.
  m.camera.position.set(m.print[0],EYE,m.print[1]-.01);outside.step(0);assert.ok(outside.active)
  return {m,v,outside,scenes,world:outside.world,gait:outside.gait,read,notes,memory,run,cuff:()=>scenes.snapshot().cuff,offer:()=>el('act').hidden?'':el('act').lastElementChild.textContent,
    text:()=>read.map(w=>w.title+': '+w.line).join('\n')}
}

export const put=(a,x,z)=>{const [u,,w]=apply(a.outside.door.outside,[6,0,1]);for(const p of [[u,w],[x,z]]){a.gait.place(...p);a.outside.step(0)}}
// Turns the head to a place, as a hand on the mouse would.
export function face(a,x,y,z){
  const {eye}=a.outside,f=new a.m.T.Vector3()
  for(let i=0;i<6;i++){
    a.v.step();eye.getWorldDirection(f);const dx=x-eye.position.x,dy=y-eye.position.y,dz=z-eye.position.z
    a.v.look(wrap(Math.atan2(-dx,-dz)-Math.atan2(-f.x,-f.z)),Math.atan2(dy,Math.hypot(dx,dz))-Math.asin(f.y))
  }
}
