// After the Pages build. Run node tests/way-out.mjs [_site].
// Somebody stands among the tapes of Investigations and goes out to the Moon with one key. From
// then on walk.js draws nothing but the Moon, so nothing in the hall may go on without them.
import assert from 'node:assert/strict'
import {museum} from './robot-museum.mjs'
import {pathRecord} from '../walk/lab/trail.js'

const heard=[],asked=[],nodes=[]
globalThis.addEventListener=(type,run)=>{if(type==='keydown')heard.push(run)}
globalThis.window=globalThis
const press=(key,code)=>{const e={key,code,target:null,preventDefault(){}};for(const run of heard)run(e);return asked.splice(0).join()}
// They came with somebody's recorded walk through the hall in the address.
const path=pathRecord('');path.begin()
for(let i=0;i<300;i++)path.record(.1,{position:{x:i*.01,z:4},rotation:{x:0,y:0},zoom:1},i*.05)
globalThis.location={hash:'#'+path.finish(),search:'',host:'localhost',pathname:'/',href:'http://localhost/'}
const {annex,view:camera}=await museum(process.argv[2]||'_site',{rest:()=>asked.push('pause'),speak:()=>{asked.push('photographs');return true}})

// A clock, and tapes that end when their time has come. A cut may be of any length here.
const param=()=>({value:0,setTargetAtTime(){},setValueAtTime(){},linearRampToValueAtTime(){}}),node=()=>({connect(){},disconnect(){},gain:param(),pan:param()})
const ctx={currentTime:1,state:'running',destination:{},createGain:node,createStereoPanner:node,
  createBufferSource(){const n=Object.assign(node(),{ends:[],addEventListener:(type,f)=>n.ends.push(f),start(at,from,long){n.end=at+long;nodes.push(n)},stop(at){n.end=Math.min(n.end,at)}});return n},
  decodeAudioData:async()=>({numberOfChannels:1,duration:NaN,getChannelData:()=>new Float32Array(1600).fill(.1)})}
const wait=()=>new Promise(done=>setTimeout(done,2))
function pass(){ctx.currentTime+=1/30;for(const n of [...nodes])if(!n.done&&n.end<=ctx.currentTime){n.done=true;n.onended?.();for(const f of n.ends)f()}}
const walk=async frames=>{for(let i=0;i<frames;i++){pass();annex.update(1/30);await wait()}}
annex.init(ctx)
await walk(30)
assert.equal(annex.replay,true)
annex.leave()
assert.equal(annex.replay,false,'a recorded walk would hold the visitor for ever')

camera.rotation.set(0,Math.PI,0,'YXZ')
camera.position.set(-4.3,1.64,20.5);await walk(200)
camera.position.set(-4.3,1.64,21.9);await walk(90)
assert.equal(annex.name,'Twenty-three seconds');assert.ok(nodes.length>0,'the tapes run')
press('r','KeyR');assert.equal(annex.snapshot().recording,true)
annex.leave()
const before=nodes.length
for(let i=0;i<30*60;i++){pass();if(i%30===0)await wait()}
assert.equal(nodes.length,before,'a tape of the hall goes on, on the Moon')
assert.equal(annex.snapshot().recording,false);assert.equal(document.getElementById('guide').hidden,true)
// The keys belong to the Moon.
assert.equal(press('/','Slash'),'photographs');assert.equal(press('i','KeyI'),'');press('r','KeyR');assert.equal(annex.snapshot().recording,false)
// Home again, the hall goes on where they stand.
await walk(60);assert.equal(annex.name,'Twenty-three seconds');assert.ok(nodes.length>before)
console.log('Way out: the hall is silent without its visitor, and goes on when they are back')
process.exit()
