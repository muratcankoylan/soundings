// Safari goes back to the page before when two fingers cross a touchpad, or one comes in
// from the edge of an iPhone, unless the page has taken that for itself.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {body} from '../walk/body.js'

test('nobody leaves the museum with two fingers on a touchpad or one from the edge of the glass',()=>{
  const win=new EventTarget(),doc=new EventTarget(),canvas=new EventTarget(),how={},add=canvas.addEventListener.bind(canvas)
  canvas.addEventListener=(type,run,options)=>{how[type]=options;add(type,run,options)}
  Object.assign(win,{matchMedia:()=>({matches:false,addEventListener(){}}),navigator:{getGamepads:()=>[]}});Object.assign(doc,{defaultView:win,hasFocus:()=>true})
  Object.assign(canvas,{ownerDocument:doc,style:{},focus(){},setPointerCapture(){},hasPointerCapture:()=>false,getBoundingClientRect:()=>({left:0,top:0,width:390})})
  const walker=body(T,new T.PerspectiveCamera(60,1.6,.05,100),canvas,{constrain(){},reduced:false,onStep(){}})
  const taken=(type,data)=>{const e=Object.assign(new Event(type,{cancelable:true}),data);canvas.dispatchEvent(e);return e.defaultPrevented},finger=x=>taken('touchstart',{touches:[{clientX:x}]})
  assert.equal(taken('wheel',{deltaX:40}),true);assert.equal(taken('wheel',{deltaY:3,ctrlKey:true}),false,'two fingers that enlarge the page still do')
  assert.equal(finger(9),true);assert.equal(finger(200),false,'a finger elsewhere is a pointer as before')
  for(const type of ['wheel','touchstart'])assert.equal(how[type]?.passive,false,type+' could not be taken otherwise')
  walker.setEnabled(false);assert.equal(taken('wheel',{deltaX:40}),false);assert.equal(finger(9),false);walker.setEnabled(true)
  walker.dispose();assert.equal(taken('wheel',{deltaX:40}),false)
  assert.match(readFileSync(new URL('../walk/dark.css',import.meta.url),'utf8'),/html,body\{overscroll-behavior:none\}/)
})
