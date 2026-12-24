// One picture that fails must not be the last one. The very lines of walk.js and of
// moon/world.js run here, with everything round them left empty.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=name=>readFileSync(new URL('../walk/'+name,import.meta.url),'utf8')
const any=new Proxy(function(){},{get:(o,k)=>k===Symbol.toPrimitive?()=>0:k==='then'?undefined:any,apply:()=>any,set:()=>true})

test('a picture that fails is not the last one, in the museum and outside, and the visitor reads of it once',()=>{
  const code=read('walk.js'),from=code.indexOf('  function moonlit(dt'),to=code.indexOf('  const snapshot=()=>({running,first',from);assert.ok(from>0&&to>from)
  for(const active of [false,true])for(const bad of [[],[100],[100,101,102,300]]){
    const asked=[],told=[],reported=[];let n=0
    const outside={active,open:+active,name:'Tranquility Base',place:null,step(){},draw:()=>true,live(){if(bad.includes(++n))throw Error('one bad moment')}}
    const names={outside,tell:line=>told.push(line),globalThis:{reportError:error=>reported.push(error.message)},requestAnimationFrame:f=>asked.push(f),performance,document:{},
      running:true,started:true,least:1,grain:.7,plain:false,mark:0,camera:any,scene:null,score:null,friend:null,audio:null,escort:null,letter:null,drying:null,current:null,activeChannel:null,
      afar:{frame:()=>false},speed:{frame:()=>false},annex:{replay:false,name:'',update(){},guide(){}},walker:{update(){},pose:()=>({}),pressing:0,inspecting:false},state:{reduced:false},questions:{busy:false},nearby:{busy:false},
      ...Object.fromEntries(['picture','wings','inward','signs','transport','printer','listening','visits','bench','links','wish','continuation','touched'].map(name=>[name,any])),el:()=>({checked:false}),
      resize(){},watch(){},updateMedia(){},record(){},opened(){},interrupted(){},enter(){},hang:async()=>{},musicRoom:()=>'',musicLevel:()=>1,entry:{}}
    const paint=new Function(...Object.keys(names),`let stale=false,cleared=false,previous=0,location='',drawn=0,held=false,repeat=null,unhung=0,first=1,spoken='';${code.slice(from,to)};return paint`)(...Object.values(names))
    asked.push(paint);let frames=0
    for(let now=0;asked.length&&frames<600;now+=16.7,++frames)try{asked.shift()(now)}catch{}
    const where=(active?'outside ':'inside ')+bad;assert.equal(frames,600,where);assert.equal(asked.length,1,where)
    assert.equal(told.length,bad.length?1:0,where);assert.deepEqual(reported,bad.length?['one bad moment']:[],where)
  }
})
test('a part of the Moon that fails when the clock turns loses its clock, and nothing else stops',()=>{
  const code=read('moon/world.js'),from=code.indexOf('    time(t){'),to=code.indexOf('\n    },',from);assert.ok(from>0&&to>from)
  const seen=[],issues=[],parts=[{name:'flag',time(){throw Error('one bad moment')}},{name:'lander',time:t=>seen.push(t)}]
  const world=new Function('parts','issue','parse','sky','regolith','sun','rocks','prints','drawn','field',`let clock=0;return {${code.slice(from,to)}\n}}`)(parts,line=>issues.push(line),any,any,any,any,null,{time:t=>seen.push(-t)},any,null)
  world.time(5);world.time(6);assert.deepEqual(seen,[5,-5,6,-6]);assert.equal(issues.length,1);assert.match(issues[0],/^flag: .*one bad moment/s)
})
