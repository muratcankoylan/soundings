import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {acoustics,trace} from '../walk/acoustics.js'
import {createHelmet} from '../walk/moon/sound.js'
import {balance,placed,roll,soon} from '../walk/programme.js'
import {oneReel} from '../walk/transport.js'

// Nobody who writes this museum can hear it. These are the faults that a visitor with
// headphones finds within a minute, as numbers. A recorded walk showed all of them once.
const rate=48000
function desk(){
  const loops=[],nodes=[]
  const ctx={sampleRate:rate,currentTime:0,state:'running'}
  const param=(v=0)=>{const p={value:v,list:[],
    setValueAtTime(x,t){p.value=x;p.list.push([t,x,'set'])},linearRampToValueAtTime(x,t){p.value=x;p.list.push([t,x,'line'])},
    exponentialRampToValueAtTime(x,t){p.value=x;p.list.push([t,x,'curve'])},setTargetAtTime(x,t,tau){p.value=x;p.list.push([t,x,'near',tau])},
    cancelScheduledValues(t){p.list=p.list.filter(e=>e[0]<t)}};return p}
  const node=kind=>{const n={kind,to:[],connect(x){n.to.push(x);return x},disconnect(){n.to=[]},start(t=0){n.begun=t},stop(t){n.ended=t}
    ,gain:param(1),pan:param(),frequency:param(),Q:param(),delayTime:param(),playbackRate:param(1)};nodes.push(n);return n}
  for(const k of ['Gain','BiquadFilter','Delay','StereoPanner','Convolver','BufferSource','Oscillator'])ctx['create'+k]=()=>node(k)
  ctx.createBuffer=(channels,length,at)=>{
    const data=Array.from({length:channels},()=>new Float32Array(length))
    const b={length,sampleRate:at,duration:length/at,numberOfChannels:channels,getChannelData:c=>data[c]};loops.push(b);return b}
  ctx.destination=node('out')
  return {ctx,loops,nodes,param}
}
const rms=(x,a=0,b=x.length)=>{let s=0;for(let i=a;i<b;i++)s+=x[i]*x[i];return Math.sqrt(s/(b-a))}
// What is left above a frequency, by a simple filter twice.
function above(x,hz,at=rate){
  const k=1-Math.exp(-2*Math.PI*hz/at),out=new Float32Array(x.length);let a=0,b=0
  for(let i=0;i<x.length;i++){a+=k*(x[i]-a);const y=x[i]-a;b+=k*(y-b);out[i]=y-b}
  return out
}
const db=x=>20*Math.log10(x)

test('nothing that runs without an end has a seam, a gap or a hum in front',()=>{
  const {ctx,nodes}=desk(),room=acoustics(ctx)
  room.update({position:{x:0,y:1.64,z:5},quaternion:{x:0,y:0,z:0,w:1}})
  room.motor(true);room.capstan(true);room.paper(1,1)
  const running=nodes.filter(n=>n.kind==='BufferSource'&&n.loop)
  assert.equal(running.length,5,'the air, the projector, the deck and two kinds of paper')
  for(const [i,{buffer:b,loopEnd=b.duration}] of running.entries())for(let c=0;c<b.numberOfChannels;c++){
    const at=b.sampleRate,x=b.getChannelData(c).subarray(0,Math.round(loopEnd*at)),all=rms(x),n=x.length
    // Leaves rustle for a few seconds. What never stops needs a longer loop.
    assert.ok(loopEnd>=(i<3?3.5:1.5),'an ear finds a short loop out')
    assert.ok(Math.abs(x.reduce((s,v)=>s+v,0)/n)<.02*all,'no constant pressure')
    // The step from the last sample to the first is like any other step.
    let step=0;for(let i=1;i<n;i++)step+=(x[i]-x[i-1])**2
    assert.ok(Math.abs(x[0]-x[n-1])<6*Math.sqrt(step/n),'the end runs into the beginning')
    // Two whole pictures of film before the seam and two after it are as loud as the rest.
    const w=Math.round(at/12),round=Float32Array.from({length:2*w},(_,i)=>x[(n-w+i)%n])
    assert.ok(Math.abs(db(rms(round)/all))<(i<4?3:9),'nobody can count the turns of the loop')
  }
  // A film projector ticks 24 times a second. It does not hum.
  const {sampleRate:at,...reel}=running.map(n=>n.buffer).find(b=>b.duration===3.5),film=reel.getChannelData(0),bright=above(film,350,at),ms=at/1000
  assert.ok(rms(bright)>.5*rms(film),'more claw than motor')
  const loud=Float32Array.from({length:Math.floor(film.length/ms)},(_,i)=>rms(bright,i*ms,i*ms+ms)),mean=loud.reduce((a,b)=>a+b)/loud.length
  const like=later=>{let s=0,e=0;for(let i=0;i<loud.length;i++){s+=(loud[i]-mean)*(loud[(i+Math.round(later))%loud.length]-mean);e+=(loud[i]-mean)**2}return s/e}
  assert.ok(like(1000/24)>.35&&like(1000/48)<.2,'one blow for every picture')
})

test('a step is short, soft at its beginning, never the same twice and never sharp',()=>{
  const {ctx,nodes}=desk(),room=acoustics(ctx)
  for(const floor of ['wood','stone','metal','fabric']){
    nodes.length=0
    for(let i=0;i<4;i++)room.step([0,0,0],1.6,i%2?1:-1,floor)
    const steps=nodes.filter(n=>n.kind==='BufferSource');assert.equal(steps.length,4)
    assert.equal(new Set(steps.map(n=>n.playbackRate.value)).size,4,floor)
    assert.equal(new Set(steps.map(n=>n.buffer)).size,4,floor+' has three takes of each foot')
    for(const {buffer,onended} of steps){
      const x=buffer.getChannelData(0),peak=Math.max(...x.map(Math.abs))
      assert.ok(Math.abs(x[0])<.002&&Math.abs(x.at(-1))<.01*peak,floor+' begins and ends with nothing')
      assert.ok(x.findIndex(v=>Math.abs(v)>.5*peak)>.0006*rate,floor+' has no edge')
      assert.ok(rms(above(x,6000))<.2*rms(x),floor+' is no sheet of paper')
      onended()
    }
  }
})

test('the companion is heard as somebody else, a moment after the visitor',()=>{
  const {ctx,nodes}=desk(),room=acoustics(ctx),late=new Set();ctx.currentTime=5
  for(let i=0;i<4;i++){
    nodes.length=0
    room.step([0,0,0],1.6,1,'wood');room.step([1,0,4],1.6,-1,'wood',0)
    const [mine,its]=nodes.filter(n=>n.kind==='BufferSource')
    assert.ok(!mine.begun&&its.begun>5.05&&its.begun<5.15);late.add(its.begun)
    mine.onended();its.onended()
  }
  assert.equal(late.size,4)
})

test('every tape in the rooms is as loud as the others, and none goes over the top',async()=>{
  const tone=(level,crack=0)=>{const x=Float32Array.from({length:rate},(_,i)=>level*Math.SQRT2*Math.sin(i*.09));if(crack)x[500]=crack;return x}
  for(const level of [.02,.05,.1,.2,.3])assert.ok(Math.abs(rms(tone(level))*placed(tone(level))-1.5*.071)<.002)
  assert.ok(balance(tone(.02,.9))*.9<=.7001);assert.equal(balance(new Float32Array(9)),0)
  // Whoever decodes a tape sets its level. These three do it in their own way.
  const own={'walk/pickup.js':'bus.balance','walk/reel.js':'bus.balance','walk/guide-floor.js':'balance(job'}
  for(const file of ['walk.js','relay.js','descent.js','point.js','contact.js','pickup.js','reel.js','chorus.js','guide-floor.js']){
    const text=await readFile(new URL('../walk/'+file,import.meta.url),'utf8')
    assert.ok(text.includes(own['walk/'+file]??'placed('),file)
    // Whoever has planned the last fade of a tape takes the plan back when the visitor leaves in the middle of it.
    if(/end-\.\d|duration-\.\d|end-edge/.test(text))assert.ok(text.includes('cancelScheduledValues('),file)
    // A tape that starts "now" starts without the beginning of its fade: the loudspeaker is past that moment.
    assert.ok(!/\.start\(\)/.test(text),file+' starts a tape at once')
    // To weigh a tape takes longer than the moment ahead. So the clock is read after that.
    for(const [,between] of text.matchAll(/(?:soon\(\w+\)|t=ctx\.currentTime\+)([^]*?)\.start\(/g))assert.ok(!between.includes('getChannelData'),file+' weighs a tape after it has read the clock')
  }
  assert.ok(soon({currentTime:3})>3.01&&soon({currentTime:3})<3.05)
  const {ctx}=desk(),room=acoustics(ctx),speaker=room.source({id:'one',point:[0,1,0],level:1}),quiet=tone(.02),cracked=tone(.02,.9)
  speaker.balance(quiet);assert.equal(speaker.input.gain.value,placed(quiet))
  speaker.balance(cracked);speaker.active(true);room.dry(true)
  assert.ok(.9*speaker.input.gain.value*room.snapshot().voices[0].gain<=.7001,'the original channel without the room')
})

test('a tape fades where it begins and ends itself, not in the silence that the coder left around it',async()=>{
  const head=1105/16000,near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' is not '+b)
  for(const [file,tape,from] of [[3.132,3.04,head],[2.988,2.912,head],[3.04,3.04,0],[3.07,3.04,0],[8.448,8.448,0]]){
    const calls=[],{ctx}=desk(),level=ctx.createGain().gain;ctx.currentTime=9
    const began=roll(ctx,{buffer:{duration:file},start:(...a)=>calls.push(a)},level,.4,tape),[[at,offset,long]]=calls
    assert.ok(at>9.01&&at<9.05);near(offset,from);near(long,tape);near(began,at-from)
    assert.deepEqual(level.list.map(e=>e[1]),[0,.4,.4,0])
    level.list.map(e=>e[0]).forEach((t,i)=>near(t,[at,at+.012,at+tape-.012,at+tape][i]))
  }
  // Whoever plays a whole tape by itself lets this one function do it.
  for(const file of ['walk.js','relay.js','descent.js','point.js','contact.js'])
    assert.ok((await readFile(new URL('../walk/'+file,import.meta.url),'utf8')).includes('roll('),file)
})

test('a sound that is ordered ahead does not let one sample through before its fade',async()=>{
  // A gain stands at 1 until its first order, and a tape may start one sample earlier than that.
  for(const file of ['programme.js','pickup.js','reel.js','chorus.js','sentence.js','guide-floor.js','guide-line.js','lab/audio.js']){
    const text=await readFile(new URL('../walk/'+file,import.meta.url),'utf8'),fades=[...text.matchAll(/([\w.]+)\.setValueAtTime\(0,\w+\)/g)]
    assert.ok(fades.length,file)
    for(const {1:gain,index} of fades)assert.match(text.slice(0,index),RegExp(gain.replaceAll('.','\\.')+'\\.value ?= ?0\\s*$'),file)
  }
})

test('going from one tape to its neighbour does not tear the last word of the first',()=>{
  const {ctx,nodes}=desk(),room=acoustics(ctx),speaker=room.source({id:'one',point:[-1,1,0],level:1})
  const places=nodes.filter(n=>n.kind==='StereoPanner'||n.kind==='Delay').map(n=>n.kind==='Delay'?n.delayTime:n.pan)
  const at=t=>places.flatMap(p=>p.list).filter(e=>e[0]===t).map(e=>e[2])
  ctx.currentTime=5;speaker.active(true);assert.ok(at(5).includes('set'),'the first one stands in its place at once')
  ctx.currentTime=7;speaker.active(false);ctx.currentTime=7.02;speaker.move([4,1,2]);speaker.active(true)
  assert.ok(at(7.02).length&&at(7.02).every(how=>how==='near'),'the next one comes while the first still fades')
  ctx.currentTime=9;speaker.active(false);ctx.currentTime=9.2;speaker.move([-1,1,0]);speaker.active(true)
  assert.ok(at(9.2).includes('set')&&!at(9.2).includes('near'),'after a pause it starts in its own place')
})

test('a tape that runs on keeps one gain, and its pauses never get as loud as its voices',()=>{
  const {ctx}=desk(),room=acoustics(ctx),reel=oneReel(room.source({id:'log',point:[0,1,0],level:1}))
  const fill=v=>new Float32Array(999).fill(v),gain=()=>reel.input.gain.value
  const voice=fill(.06),hiss=fill(.018)
  const run=(silent,...cuts)=>{reel.fresh(silent);return cuts.map(([pcm,status])=>{reel.balance(pcm,{status});return gain()})}
  assert.deepEqual(run(false,[voice,'speech'],[hiss,'noise'],[hiss,'unclear'],[fill(.05),'speech'],[hiss,'noise']),
    [placed(voice),placed(voice),placed(voice),placed(fill(.05)),placed(fill(.05))])
  assert.deepEqual(run(false,[voice,'unclear'],[hiss,'noise'],[hiss,'unclear']),Array(3).fill(placed(voice)),'the machine could not read the sentence')
  assert.deepEqual(run(true,[hiss,'noise'],[hiss,'unclear'],[voice,'speech'],[hiss,'silence']),[1,1,placed(voice),placed(voice)],'nobody has spoken yet')
  assert.ok(placed(hiss)>2*placed(voice),'each cut for itself would raise the hiss')
})

test('a turned head hears the same thing on the other side, and never with one ear alone',()=>{
  const here=[-4.35,1.64,1.9],film=[-4.35,1.36,.15],side=yaw=>{const a=(trace(here,film,yaw).pan+1)*Math.PI/4;return db(Math.sin(a)/Math.cos(a))}
  assert.ok(Math.abs(side(0))<.1,'in front');assert.ok(side(Math.PI/2)>6,'on the right after a turn to the left')
  assert.ok(Math.abs(side(Math.PI/2)+side(-Math.PI/2))<.1)
  for(let yaw=0;yaw<6.3;yaw+=.1)assert.ok(Math.abs(side(yaw))<14,'a head is no wall')
})

test('the Moon is the most silent place, and the first thing in it is a breath',()=>{
  const {ctx,loops,nodes}=desk(),ear=createHelmet(ctx)
  assert.ok(loops[0].duration>=7)
  const into=n=>nodes.filter(k=>k.kind==='Gain'&&k.to.includes(n)),steady=nodes.filter(n=>n.kind==='Oscillator'||n.kind==='BufferSource')
  assert.ok(steady.length===2&&steady.every(n=>n.begun===0))
  // The fan and the pump hang on fixed gains, far below a breath and further below a voice.
  const fixed=nodes.filter(n=>n.kind==='Gain'&&n.gain.value>0&&n.gain.value<.5&&!n.gain.list.length).map(n=>n.gain.value)
  assert.ok(fixed.length===2&&fixed.every(v=>v<.004),'fan and pump')
  for(let i=0;i<60;i++){ctx.currentTime=i/30;ear.level(0,.6);ear.update(1/30,{})}
  const breaths=()=>nodes.filter(n=>n.kind==='Gain'&&n.gain.list.filter(e=>e[2]==='line').length>8)
  assert.equal(breaths().length,0,'nobody breathes in the doorway')
  const over=ctx.currentTime=2
  for(let i=0;i<30*24;i++){ctx.currentTime=over+i/30;ear.level(1,0);ear.update(1/30,{speed:i>400?2.4:0})}
  const [drawn,given]=breaths();assert.equal(breaths().length,2)
  const all=[...drawn.gain.list,...given.gain.list].filter(e=>e[2]!=='near').sort((a,b)=>a[0]-b[0])
  assert.ok(all.find(e=>e[1]>.001)[0]-over>.7,'first nothing at all')
  for(const {gain:{list}} of [drawn,given]){
    let last=-1;for(const [t,v,how] of list){assert.ok(t>=last-1e-9&&v>=0&&v<.06);assert.ok(how==='line'||v===0,'a breath never jumps');last=t}
    assert.ok(new Set(list.map(e=>e[1].toFixed(5))).size>30,'no two are alike')
  }
  // Two boots come down one after the other, and both start from silence. They are ordered a
  // moment ahead, because the loudspeaker is already past the time that the clock shows.
  const bands=nodes.filter(n=>n.kind==='BiquadFilter')
  nodes.length=0;ear.step({impact:1.6,leap:true});ear.step({impact:1.6,leap:true})
  const boots=nodes.filter(n=>n.kind==='Oscillator').map(n=>n.begun)
  assert.ok(boots[0]-ctx.currentTime>.015)
  assert.ok(boots[1]-boots[0]>.02&&boots[1]-boots[0]<.08)
  for(const n of nodes.filter(n=>n.kind==='Gain'))assert.deepEqual(n.gain.list[0].slice(1,2),[0])
  // A telephone plays nothing below 400 Hz. Something of a boot is left there as well.
  const cloth=bands.filter(b=>b.frequency.value>400).flatMap(b=>b.to).filter(g=>nodes.includes(g))
  assert.ok(cloth.length===2&&cloth.every(g=>Math.max(...g.gain.list.map(e=>e[1]))>.03),'a telephone')
  // A crack on a quiet tape stays below the top.
  const tape=new Float32Array(16000).fill(.004);tape[99]=.6
  ear.bus.balance(tape);assert.ok(ear.bus.input.gain.value*.6<=.8001)
})
