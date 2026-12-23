import test from 'node:test'
import assert from 'node:assert/strict'
import {schedule,createLine,TONES} from '../walk/guide-line.js'

const within=(a,b,tolerance,what)=>assert(Math.abs(a-b)<=tolerance,`${what}: ${a} is not ${b}`)
// Plays a conversation through the line. 'talk' lists [from, to] at home and
// 'tapes' lists [from, to] out there. Returns what the visitor hears as
// [start, end, second in which it was said], and everything else that happened.
function play({talk=[],tapes=[],notes=[],trip=2.6,rate=60,start=10,end=60,cross=start,plan=schedule(cross,typeof trip==='function'?trip(cross):trip)}){
  const inside=(list,t)=>list.some(([a,b])=>t>=a&&t<b)
  const heard=[],tones=[],texts=[],behind=[]
  let open=null,due=0
  const left=[...notes]
  for(let i=0;i<=(end-start)*rate;i++){
    const t=start+i/rate,way=typeof trip==='function'?trip(t):trip
    // The meter looks back over a short window, as the real one does.
    if(t>=cross&&(inside(talk,t)||inside(talk,t-.04)))plan.hear(t)
    while(left.length&&left[0][0]<=t){const [at,text]=left.shift();if(at>=cross)plan.note(t,text)}
    const now=plan.update(t,inside(tapes,t),way)
    open=now.open;behind.push([t,plan.behind])
    tones.push(...now.tones.map(o=>({...o,said:t})))
    if(now.text!==null)texts.push([t,now.text])
    // The gate of the ear, the delay, and the voice that went in at home.
    const said=t-plan.behind,sound=open!==null&&t>=open&&said>=cross&&inside(talk,said)
    const last=heard.at(-1)
    if(sound){
      assert(!inside(tapes,t),`a voice over a tape at ${t}`)
      if(last&&last.live&&Math.abs(last.said+(t-last.start)-said)<.05)last.end=t
      else heard.push({start:t,end:t,said,live:true})
    }else if(last)last.live=false
    due=t
  }
  return {heard,tones,texts,behind,plan,at:due}
}

test('every word arrives as late as light needs for question and answer, at any frame rate',()=>{
  for(const rate of [120,60,24,10])for(const trip of [2.56,2.62]){
    const {heard,behind}=play({talk:[[12,13.5],[20,22]],trip,rate})
    assert.equal(heard.length,2,'at '+rate)
    for(const [i,[a,b]] of [[12,13.5],[20,22]].entries()){
      within(heard[i].start,a+trip,1.5/rate+.001,'first word');within(heard[i].end,b+trip,1.5/rate+.001,'last word')
      within(heard[i].said,a,1.5/rate+.001,'the word that is heard')
    }
    assert(behind.every(([,b])=>b===trip))
  }
})

test('two soft tones open and close a transmission, not every phrase',()=>{
  const {tones}=play({talk:[[12,13],[13.5,14.2],[14.9,16],[30,31]]})
  assert.deepEqual(tones.map(o=>o.hz),[TONES.open,TONES.close,TONES.open,TONES.close])
  assert(TONES.open>TONES.close&&TONES.seconds===.25,'the voice of a line goes down at the end')
  // The first ends before the first word, the second begins after the last.
  assert(tones[0].at+TONES.seconds<12+2.6&&tones[0].at>12+2.6-.5)
  assert(tones[1].at>16+2.6&&tones[1].at<16+2.6+.4)
  assert(tones[2].at+TONES.seconds<30+2.6);assert(tones[3].at>31+2.6)
  for(const o of tones)assert(o.at>=o.said&&o.at-o.said<=.11,'handed over shortly before')
})

test('captions come with their sound and not with their words at home',()=>{
  const {texts}=play({talk:[[12,15]],notes:[[12.3,'It is'],[13,'It is quiet'],[14.6,'It is quiet out there.']]})
  assert.deepEqual(texts.map(([,text])=>text),['It is','It is quiet','It is quiet out there.'])
  for(const [i,at] of [12.3,13,14.6].entries())within(texts[i][0],at+2.6,.04,'caption '+i)
})

test('who walks out in the middle of a sentence hears a gap, and then the rest of it by radio',()=>{
  const {heard,tones}=play({talk:[[11,16]],cross:13})
  assert.equal(heard.length,1)
  within(heard[0].start,13+2.6,.12,'the rest begins');within(heard[0].said,13,.12,'with the word of the crossing')
  within(heard[0].end,16+2.6,.03,'and ends')
  assert.equal(tones[0].hz,TONES.open)
})

test('an interruption travels: what is under way still arrives, and nothing after it',()=>{
  // The gate at home closes at 14. The meter then hears nothing any more.
  const {heard}=play({talk:[[12,14]]})
  within(heard[0].end,14+2.6,.03,'last word under way')
})

test('a tape that starts in the middle of a sentence has the word, and the sentence begins again after it',()=>{
  const {heard,tones,texts}=play({talk:[[12,13],[13.4,15]],tapes:[[16.8,20]],notes:[[12.2,'First.'],[13.6,'First. Second'],[14.8,'First. Second half.']]})
  // The second phrase was cut after 0.8 seconds. After the tape it is heard whole.
  assert.equal(heard.length,3)
  within(heard[1].said,13.4,.03,'the phrase that is cut');within(heard[1].end,16.8,.03,'silence with the tape')
  within(heard[2].said,13.4,.03,'the same phrase again');assert(heard[2].start>20.4&&heard[2].start<21)
  within(heard[2].end-heard[2].start,1.6,.05,'to its end')
  assert.equal(tones.filter(o=>o.hz===TONES.open).length,2,'the line opens again')
  assert(!tones.some(o=>o.at>16.5&&o.at<20.3),'no tone over the tape')
  assert.deepEqual(texts.map(([,text])=>text),['First.','First. Second','First. Second','First. Second half.'])
  assert(texts[2][0]>20.4)
})

test('words that waited too long for a tape are dropped, in sound and in writing',()=>{
  const {heard,texts,behind}=play({talk:[[12,14]],tapes:[[14,40]],notes:[[12.5,'Look at the ladder.']]})
  assert.deepEqual(heard,[]);assert.deepEqual(texts,[])
  assert.equal(behind.at(-1)[1],2.6)
  // Fresh ones after it are heard, and the old ones before them are not.
  const later=play({talk:[[12,14],[38,39.5]],tapes:[[14,41]],notes:[[12.5,'Old.'],[38.4,'New.']]})
  assert.equal(later.heard.length,1);within(later.heard[0].said,38,.03,'the new one')
  assert.deepEqual(later.texts.map(([,text])=>text),['New.'])
})

test('a line that was held up catches up in the pauses and never overtakes the light',()=>{
  const talk=[[12,14],[14.5,16],[16.6,18],[18.7,20],[23,24],[30,31]]
  const {heard,behind}=play({talk,tapes:[[14,19]]})
  // Everything is heard once, in its order.
  assert.deepEqual(heard.map(h=>Math.round(h.said*10)/10),talk.map(([a])=>a))
  for(const [i,h] of heard.entries())within(h.end-h.start,talk[i][1]-talk[i][0],.05,'whole phrase '+i)
  assert(behind.every(([,b])=>b>=2.6-1e-9),'nothing is faster than light')
  assert(Math.max(...behind.map(([,b])=>b))>6)
  within(heard.at(-1).start,30+2.6,.03,'back to the true delay')
  const gaps=heard.slice(1).map((h,i)=>h.start-heard[i].end)
  assert(gaps.slice(0,3).every(g=>g>.15&&g<.45),'pauses are shorter, not gone: '+gaps)
})

test('the way changes with the hour, and nobody hears it change',()=>{
  const trip=t=>t<20?2.56:t<30?2.61:2.55
  const {heard,behind}=play({trip,talk:[[12,13],[17,19.5],[25,29],[29.5,33],[36,37]]})
  assert.equal(heard.length,5)
  for(const [i,h] of heard.entries())within(h.end-h.start,[1,2.5,4,3.5,1][i],.05,'phrase '+i)
  within(heard[4].start,36+2.55,.03,'the new way');assert.equal(behind.at(-1)[1],2.55)
})

test('whatever happens, a visitor hears whole phrases in their order and never over a tape',()=>{
  let seed=7;const die=()=>(seed=seed*48271%2147483647)/2147483647
  for(let run=0;run<150;run++){
    const talk=[],tapes=[]
    for(let t=11;t<50;){const a=t+.3+die()*4,b=a+.3+die()*3;talk.push([a,b]);t=b}
    for(let t=12;t<50;){const a=t+die()*14,b=a+1+die()*(die()<.2?25:6);tapes.push([a,b]);t=b+.5}
    const {heard,behind}=play({talk,tapes,rate:[60,30,15][run%3],end:75})
    let prior=0
    for(const h of heard){
      const phrase=talk.find(([a,b])=>h.said>=a-.12&&h.said<b)
      assert(phrase,'a sound that nobody made')
      const from=h.said-phrase[0],whole=Math.abs(h.end-h.start-(phrase[1]-phrase[0]))<.2
      const cut=tapes.some(([a])=>Math.abs(h.end-a)<.15)
      assert(from<.2,`run ${run}: a phrase begins ${from.toFixed(2)} s after its first word`)
      assert(whole||cut,`run ${run}: a phrase of ${(phrase[1]-phrase[0]).toFixed(2)} s lasts ${(h.end-h.start).toFixed(2)} s`)
      assert(phrase[0]>=prior,`run ${run}: out of order`)
      prior=phrase[0]
    }
    assert(behind.every(([,b])=>b>=2.6-1e-9&&b<=12),'run '+run)
  }
})

test('a stalled computer rings no tone into a word',()=>{
  const plan=schedule(10,2.6)
  for(let t=12;t<13;t+=.016)plan.hear(t)
  // No frame between 13 and 15.2.
  const now=plan.update(15.2,false,2.6)
  assert.deepEqual(now.tones,[]);assert.equal(plan.talking,true)
})

test('whoever comes home gets the words in writing that were still in the air',()=>{
  const {plan}=play({talk:[[12,20]],notes:[[12.5,'The flag'],[15,'The flag stands ten metres'],[15.8,'The flag stands ten metres from you.']],end:16})
  assert.equal(plan.rest(),'The flag stands ten metres from you.')
  const {plan:done}=play({talk:[[12,13]],notes:[[12.5,'It is up.']],end:20})
  assert.equal(done.rest(),'','what was heard is not printed again')
})

// The same with the nodes of the browser, without a browser.
function sound(){
  const nodes=[],param=(value,name)=>({value,name,events:[],cancelScheduledValues(t){this.events.push(['cancel',t])},setValueAtTime(v,t){this.value=v;this.events.push(['set',v,t])},
    linearRampToValueAtTime(v,t){this.value=v;this.events.push(['ramp',v,t])},setTargetAtTime(v,t){this.value=v;this.events.push(['target',v,t])}})
  const node=(kind,rest={})=>{const n={kind,to:[],connect(next){this.to.push(next);return next},disconnect(next){this.to=next?this.to.filter(o=>o!==next):[]},...rest};nodes.push(n);return n}
  return {nodes,currentTime:10,state:'running',destination:{kind:'speakers'},
    createGain:()=>node('gain',{gain:param(1)}),createDelay:longest=>node('delay',{longest,delayTime:param(0)}),
    createBiquadFilter:()=>node('filter',{frequency:param(350),Q:param(1)}),
    createOscillator:()=>node('tone',{frequency:param(440),start(t){this.from=t},stop(t){this.until=t}})}
}
function stand(){
  const input={kind:'helmet',gain:{value:.5}},breath=[]
  return {way:1.3,tape:false,bus:{input,active:on=>breath.push(on)},breath}
}
const path=node=>{const kinds=[];while(node?.to?.length){node=node.to[0];kinds.push(node.type??node.kind)}return kinds}

test('the voice goes through a long enough delay and the narrow band of a radio into the helmet',()=>{
  const ctx=sound(),place=stand(),line=createLine({ctx,place})
  assert(line.input.longest>=11,'the longest delay is given when the node is made')
  assert.equal(line.input.delayTime.value,2.6)
  const filters=ctx.nodes.filter(n=>n.kind==='filter')
  assert.deepEqual(filters.map(f=>[f.type,f.frequency.value]),[['highpass',300],['highpass',300],['lowpass',3000],['lowpass',3000]])
  line.update(10,false)
  assert.deepEqual(path(line.input),['highpass','highpass','lowpass','lowpass','gain','gain','helmet'])
  const out=ctx.nodes.filter(n=>n.kind==='gain')[1]
  assert.equal(out.gain.value,.9/.5,'the loudspeaker was set for a tape, and the friend is as loud as ever')
})

test('the helmet may come later, and breath makes way for a friend as for a tape',()=>{
  const ctx=sound(),place={...stand(),bus:null},line=createLine({ctx,place})
  const tick=(t,speaking)=>{ctx.currentTime=t;line.update(t,speaking)}
  tick(10,false);assert.equal(path(line.input).at(-1),'speakers')
  const {bus,breath}=stand();place.bus=bus
  for(let t=10.1;t<20;t+=.05)tick(t,t<11)
  assert.equal(path(line.input).at(-1),'helmet')
  assert.deepEqual(breath,[true,false])
  const tones=ctx.nodes.filter(n=>n.kind==='tone')
  assert.deepEqual(tones.map(o=>o.frequency.value),[TONES.open,TONES.close])
  for(const o of tones)within(o.until-o.from,.26,.001,'a quarter of a second')
  const levels=tones.map(o=>Math.max(...o.to[0].gain.events.filter(e=>e[0]==='ramp').map(e=>e[1])))
  assert(levels.every(v=>v<=.02),'very soft')
})

test('a tape closes the ear within a hundredth of a second and takes a tone along',()=>{
  const ctx=sound(),place=stand(),texts=[],line=createLine({ctx,place,caption:text=>texts.push(text)})
  const tick=(t,speaking)=>{ctx.currentTime=t;line.update(t,speaking)}
  const ear=ctx.nodes.filter(n=>n.kind==='gain')[0].gain
  for(let t=10;t<12.4;t+=.02){tick(t,t<12);if(t<10.02)line.carry('It is quiet.')}
  const bell=ctx.nodes.find(n=>n.kind==='tone').to[0].gain
  place.tape=true;tick(12.42,false)
  assert.equal(ear.value,0);assert(ear.events.at(-1)[2]-12.42<=.0121)
  assert.equal(bell.events.at(-1)[1],0,'the tone stops as well')
  assert.deepEqual(texts,[])
  line.ring();assert.equal(ctx.nodes.filter(n=>n.kind==='tone').length,1,'and nothing rings over a tape')
  place.tape=false
  for(let t=12.44;t<17;t+=.02)tick(t,false)
  assert.deepEqual(texts,['It is quiet.'])
})

test('breath makes way again when the friend goes on after a tape',()=>{
  const ctx=sound(),place=stand(),line=createLine({ctx,place}),{breath}=place
  const tick=(t,speaking)=>{ctx.currentTime=t;line.update(t,speaking)}
  for(let t=10;t<13;t+=.02)tick(t,t<13)
  assert.deepEqual(breath,[true])
  // The player of the tape has the breath for itself, and gives it back.
  place.tape=true;for(let t=13;t<14;t+=.02)tick(t,false)
  assert.deepEqual(breath,[true]);breath.push(false);place.tape=false
  for(let t=14;t<22;t+=.02)tick(t,false)
  assert.deepEqual(breath,[true,false,true,false])
})

test('nobody takes the friend for Houston, and no tone comes along through the photograph',()=>{
  // On the tapes a tone of about 2520 Hz opens the words of Houston, and one of
  // about 2475 Hz closes them. Measured on the cuts of the walk.
  for(const hz of [TONES.open,TONES.close])assert(hz<2000&&hz>600)
  const ctx=sound(),place=stand(),line=createLine({ctx,place})
  line.ring();const bell=ctx.nodes.find(n=>n.kind==='tone').to[0].gain
  ctx.currentTime=10.1;line.close()
  const [kind,value,at]=bell.events.at(-1);assert.deepEqual([kind,value],['ramp',0]);assert(at<10.13)
})

test('at home nothing of the line is left, not even one node that feeds another',t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const ctx=sound(),place=stand(),line=createLine({ctx,place})
  line.update(10,true);const made=ctx.nodes.filter(n=>n.kind!=='tone')
  assert.equal(made.length,7);assert(made.every(n=>n.to.length))
  line.close();t.mock.timers.tick(300)
  assert.deepEqual(made.filter(n=>n.to.length).map(n=>n.type??n.kind),[])
})

test('without room effects or machinery the line has no tones, and home cuts it at once',()=>{
  const ctx=sound(),place=stand(),line=createLine({ctx,place,plain:()=>true})
  for(let t=10;t<16;t+=.02){ctx.currentTime=t;line.update(t,t<11)}
  line.ring();assert(!ctx.nodes.some(n=>n.kind==='tone'))
  line.carry('Still on its way.');line.update(16.1,false)
  assert.equal(line.close(),'Still on its way.')
  assert.equal(ctx.nodes.filter(n=>n.kind==='gain')[0].gain.value,0)
  assert.equal(line.close(),'','once');line.update(17,true);line.carry('late')
})
