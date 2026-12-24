import test from 'node:test'
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {readFileSync} from 'node:fs'
import {start} from '../site/start.js'

const code=readFileSync(new URL('../site/patience.js',import.meta.url),'utf8')
// Until everything has happened that needs no clock.
const calm=()=>new Promise(setImmediate)
// A page whose clock goes only as far as the test turns it. 'answer(url,n)' says what the host sends the n-th time.
function page(answer){
  const asked=[],timers=[],times=new Map(),told=[],hear={};let now=0
  const world={URL,Map,Math:Object.create(Math,{random:{value:()=>.5}}),AbortSignal,performance:{now:()=>now+1},document:{baseURI:'https://museum.test/soundings/museum/',
      createElement:tag=>part(tag.toUpperCase())},CustomEvent:class{constructor(kind,{detail}){Object.assign(this,{kind,detail})}},dispatchEvent:e=>told.push(e.kind+' '+e.detail),
    setTimeout:(run,ms)=>{timers.push({at:now+ms,run})},addEventListener:(kind,f,capture)=>{assert.equal(!!capture,kind==='error');hear[kind]=f}}
  world.window=world
  world.fetch=async(input,options)=>{
    const url=String(input?.url??input),n=(times.get(url)??0)+1;times.set(url,n);asked.push([+(now/1000).toFixed(2),url,options])
    const a=await answer(url,n,options);return typeof a==='number'?new Response(a===200?'here':null,{status:a}):a
  }
  runInNewContext(code,world)
  const run=async seconds=>{
    const end=now+seconds*1000
    for(await calm();;await calm()){
      const next=timers.filter(t=>t.at<=end).sort((a,b)=>a.at-b.at)[0]
      if(!next){now=end;return}
      timers.splice(timers.indexOf(next),1);now=next.at;next.run()
    }
  }
  return {world,asked,told,run,fail:target=>hear.error({target}),whole:()=>hear.DOMContentLoaded(),get waiting(){return timers.length}}
}
// An element with its attributes. 'src' and 'href' answer with the whole address, as in a page.
function part(tagName,attributes={},more={}){
  const e={tagName,isConnected:true,asked:0,get attributes(){return Object.entries(attributes).map(([name,value])=>({name,value}))},
    getAttribute:name=>attributes[name],setAttribute(name,value){attributes[name]=value;e.asked++},replaceWith(next){e.next=next},...more}
  const whole=name=>({get:()=>attributes[name]&&new URL(attributes[name],'https://museum.test/soundings/').href})
  return Object.defineProperties(e,{src:whole('src'),href:whole('href'),rel:{get:()=>attributes.rel}})
}

test('until a file is refused, a page asks as it always did',async()=>{
  const p=page(()=>200),options={cache:'no-cache'},all=Array.from({length:50},(_,i)=>p.world.fetch('./'+i,options))
  await calm();assert.equal(p.asked.length,50);assert.ok(p.asked.every(([at,,how])=>at===0&&how===options))
  for(const answer of await Promise.all(all))assert.equal(await answer.text(),'here')
  assert.equal(p.waiting,0)
})
test('what a host refuses is asked for again, later each time, and comes in the end',async()=>{
  const p=page((url,n)=>n<5?[429,503,502,504][n-1]:200),answer=p.world.fetch('./a.json');await p.run(20)
  assert.equal((await answer).status,200);assert.deepEqual(p.asked.map(([at])=>at),[0,.5,1.5,3.5,7.5])
  // The browser may have kept the refusal, so from the second time on it does not look into its own store.
  assert.deepEqual(p.asked.map(([,,how])=>how?.cache),[undefined,'reload','reload','reload','reload']);assert.deepEqual(p.told,['busy 0','busy 0.5','busy 1.5','busy 3.5'])
  // A host that says how long gets that long, but nobody waits for an hour.
  const q=page((url,n)=>n<2?new Response(null,{status:429,headers:{'Retry-After':url.includes('long')?'3600':'7'}}):200)
  const short=q.world.fetch('./short');await q.run(20);assert.equal((await short).status,200);assert.deepEqual(q.asked.map(([at])=>at),[0,7])
  const long=q.world.fetch('./long');await q.run(100);assert.equal((await long).status,200);assert.equal(q.asked.at(-1)[0],80)
})
test('it gives up after two and a half minutes, and says what the host said',async()=>{
  const p=page(()=>429),answer=p.world.fetch('./a.json');await p.run(300)
  assert.equal((await answer).status,429);assert.equal(p.asked.length,11);assert.ok(p.asked.at(-1)[0]>140&&p.asked.at(-1)[0]<160,String(p.asked.at(-1)[0]))
})
test('whoever asks after a long refusal does not wait for a page that sleeps',async()=>{
  let well=false;const p=page(()=>well?200:429);p.world.fetch('./a');await p.run(70);well=true
  const late=p.world.fetch('./b');await p.run(13);assert.equal((await late).status,200)
})
test('a host that refuses every second file for twenty seconds costs no file',async()=>{
  // One good answer is a sign for the host and not for the file that was refused next to it.
  let now=()=>0;const p=page((url,n)=>now()<20&&(Number(url.slice(2))+n)%2?503:now()<20&&n<9?429:200),since=p.asked;now=()=>since.at(-1)[0]
  const all=Array.from({length:60},(_,i)=>p.world.fetch('./'+i));await p.run(90);for(const answer of await Promise.all(all))assert.equal(answer.status,200)
})
test('where nothing at all comes for four minutes, many files give up as one does',async()=>{
  const p=page(()=>429),all=Array.from({length:139},(_,i)=>p.world.fetch('./'+i)),gone=[];let n=0
  for(const one of all)one.then(()=>{n||=p.asked.length;gone.push(p.asked.at(-1)[0])})
  await p.run(320);assert.ok(gone[0]>200&&gone[0]<300,'the first gave up after '+gone[0]);assert.ok(n<139+25*6,n+' questions')
  // The first one to go does not start the four minutes anew for all the others.
  assert.equal(gone.length,139);assert.ok(gone.at(-1)-gone[0]<45,`the last gave up ${gone.at(-1)-gone[0]} s after the first`)
  // Whoever asks later does begin anew.
  const asked=p.asked.length,late=p.world.fetch('./late');await p.run(200);assert.equal((await late).status,429);assert.equal(p.asked.length-asked,11)
})
test('whoever has touched a tape hears within seconds that it does not come, and every time',async()=>{
  const p=page(()=>503)
  for(const url of ['./voice/a.mp3','https://tapes.test/radio/0001.bin']){
    const since=p.asked.length;for(let i=0;i<2;i++){const answer=p.world.fetch(url);await p.run(8);assert.equal((await answer).status,503)}
    assert.equal(p.asked.length-since,10)
  }
})
test('whoever refuses the companion its voice holds nobody up',async()=>{
  const p=page((url,n)=>url.includes('/companion/')&&(url.includes('never')||n<3)?503:200),done=[]
  const get=name=>p.world.fetch(name).then(a=>done.push([name,a.status]))
  get('./companion/late.mp3');get('./companion/never.mp3');await calm()
  for(let i=0;i<12;i++)get('./rooms/'+i)
  await calm();assert.equal(done.filter(([name])=>name.includes('rooms')).length,12,'the rooms come at once, all together')
  await p.run(4);assert.deepEqual(done.slice(12).sort(),[['./companion/late.mp3',200],['./companion/never.mp3',503]])
  assert.deepEqual(p.told,[],'and nobody reads that the archive is busy')
})

test('while a host refuses, the page does not crowd it, and other hosts are not held up',async()=>{
  let open=false,most=0,under=0
  const p=page(async url=>{if(url.startsWith('https://tapes'))return 200;if(!open)return 429;most=Math.max(most,++under);await new Promise(go=>p.world.setTimeout(go,100));under--;return 200})
  const all=Array.from({length:40},(_,i)=>p.world.fetch('./'+i));await calm();assert.equal(p.asked.length,40)
  const late=p.world.fetch('./late'),tape=await p.world.fetch('https://tapes.test/1.bin');assert.equal(tape.status,200);assert.ok(!p.asked.some(([,url])=>url==='./late'))
  await p.run(3);const tries=p.asked.length;assert.ok(tries<=41+4*6,'the forty do not all ask again at once: '+tries)
  open=true;await p.run(30);for(const answer of await Promise.all([...all,late]))assert.equal(answer.status,200)
  assert.equal(most,6)
  // It stays careful for the rest of the opening. After two hundred good answers everything goes at once again.
  most=0;const many=Array.from({length:159},(_,i)=>p.world.fetch('./many'+i));await p.run(30);await Promise.all(many);assert.equal(most,6)
  const more=Array.from({length:20},(_,i)=>p.world.fetch('./more'+i));await p.run(5);await Promise.all(more);assert.equal(most,20)
})
test('a script that the browser itself was refused makes the page careful too',async()=>{
  let most=0,under=0;const p=page(async()=>{most=Math.max(most,++under);await new Promise(go=>p.world.setTimeout(go,100));under--;return 200})
  p.fail(part('LINK',{rel:'modulepreload',href:'walk.js'}));const all=Array.from({length:30},(_,i)=>p.world.fetch('./'+i));await p.run(5)
  for(const answer of await Promise.all(all))assert.equal(answer.status,200)
  assert.equal(most,6)
})
test('a missing file, a broken server, a lost line and a question that is sent are not repeated',async()=>{
  for(const status of [404,403,500]){const p=page(()=>status);assert.equal((await p.world.fetch('./a')).status,status);assert.equal(p.asked.length,1)}
  const lost=page(()=>{throw new TypeError('Failed to fetch')});await assert.rejects(lost.world.fetch('./a'),/Failed to fetch/);assert.equal(lost.asked.length,1);assert.equal(lost.waiting,0)
  const sent=page(()=>503);assert.equal((await sent.world.fetch('./a',{method:'POST'})).status,503);assert.equal(sent.asked.length,1)
})
test('a visitor who walks away waits no longer, and whoever stays gets the file',async()=>{
  const p=page((url,n)=>n<4?429:200),gone=new AbortController(),left=p.world.fetch('./a',{signal:gone.signal}),stays=p.world.fetch('./b')
  await p.run(1);gone.abort();await assert.rejects(left,{name:'AbortError'});await p.run(30);assert.equal((await stays).status,200)
  const never=p.world.fetch('./c',{signal:AbortSignal.abort()}).then(()=>true,e=>e.name==='AbortError');await p.run(1);assert.ok(await never)
})
test('a style, a script and a picture of the page are asked for again, and nothing else',async()=>{
  const p=page(()=>200),style=part('LINK',{rel:'stylesheet',href:'a.css?v=1'}),picture=part('IMG',{src:'a.jpg'}),script=part('SCRIPT',{type:'module',src:'./film.js?v=1'})
  for(const one of [style,picture,script])p.fail(one);await p.run(1)
  assert.equal(picture.asked,1);assert.equal(picture.getAttribute('src'),'a.jpg','the page finds its own words again')
  // A style that is told its own address again fetches nothing. A new one takes its place, under an address that nobody was refused yet.
  assert.equal(style.asked,0);assert.deepEqual([style.next.rel,style.next.href],['stylesheet','https://museum.test/soundings/a.css?v=1&again=1'])
  // A script finds the whole page, as it would have at the first time.
  assert.ok(!script.next);p.whole();await calm();assert.deepEqual([script.next.getAttribute('type'),script.next.src],['module','https://museum.test/soundings/film.js?v=1&again=1']);assert.equal(script.asked,0)
  // Six times, later each time.
  p.fail(script.next);await p.run(.9);assert.ok(!script.next.next);await p.run(.2);assert.match(script.next.next.src,/film\.js\?v=1&again=2$/)
  for(const [first,n] of [[script.next.next,2],[style.next,1]]){let last=first,times=n;while(p.fail(last),await p.run(40),last.next){last=last.next;times++}assert.equal(times,6)}
  for(let i=0;i<9;i++){p.fail(picture);await p.run(40)}assert.equal(picture.asked,6)
  picture.setAttribute('src','b.jpg');p.fail(picture);await p.run(40);assert.equal(picture.asked,8)
  // Ten pictures out of one file are lost together, and each comes back.
  const ten=Array.from({length:10},()=>part('IMG',{src:'walks.webp'}));for(const one of ten)p.fail(one);await p.run(1);assert.ok(ten.every(one=>one.asked===1))
  // A picture that has come in the meantime is left alone, and one that has given its place to another too.
  const come=part('IMG',{src:'b.jpg'},{naturalWidth:5}),gone=part('IMG',{src:'c.jpg'},{isConnected:false}),other=part('IMG',{src:'d.jpg'})
  for(const one of [come,gone,other])p.fail(one);other.setAttribute('src','e.jpg');await p.run(40);assert.deepEqual([come.asked,gone.asked,other.asked],[0,0,1])
  const rest=[part('LINK',{rel:'modulepreload',href:'a.js'}),part('SCRIPT'),part('IMG',{src:'blob:x'}),part('IMG',{src:'data:,'}),part('VIDEO',{src:'a.mp4'})]
  for(const one of [...rest,p.world,null,undefined])p.fail(one);await p.run(40);assert.deepEqual(rest.map(e=>e.asked),[0,0,0,0,0]);assert.ok(rest.every(e=>!e.next));assert.equal(p.waiting,0)
})

// A school class behind one address. Everybody has the real lines and a browser that keeps what it got. They share
// one clock and one host, which answers 'host(second)'. Tells when each of them had all of the museum.
async function lesson(host,visitors=30){
  let now=0,order=0,seed=7;const timers=[],random=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648
  const later=(run,ms)=>{timers.push({at:now+ms,n:order++,run})}
  const seats=Array.from({length:visitors},(_,i)=>{
    const kept=new Set(),hear={},ask=url=>new Promise(go=>{
      const good=kept.has(url)||host(now/1000);later(()=>{if(good)kept.add(url);go(new Response(null,{status:good?200:429}))},60+60*random())
    })
    const world={URL,Map,AbortSignal,Math:Object.create(Math,{random:{value:random}}),performance:{now:()=>now+1},document:{baseURI:'https://museum.test/'},CustomEvent:class{},dispatchEvent(){},setTimeout:later,addEventListener:(kind,f)=>{hear[kind]=f},fetch:ask}
    world.window=world;runInNewContext(code,world);const seat={at:0,lost:0}
    const all=(name,n)=>Promise.all(Array.from({length:n},async(_,k)=>{if((await world.fetch(name+k)).status!==200)seat.lost++}))
    later(async()=>{
      // The browser fetches the scripts by itself, all at once. Whatever it was refused, the page asks for again.
      const first=await Promise.all(Array.from({length:144},async(_,k)=>(await ask('script'+k)).status===200))
      if(first.includes(false)){hear.error({target:part('LINK',{rel:'modulepreload',href:'script'})});await all('script',144)}
      await all('picture',138);seat.at=now/1000
    },1e4*i/visitors)
    return seat
  })
  for(;;){
    await new Promise(setImmediate);if(!timers.length)break
    timers.sort((a,b)=>a.at-b.at||a.n-b.n);now=timers[0].at
    while(timers.length&&timers[0].at===now)timers.shift().run()
  }
  return seats
}
test('a class of thirty that opens the museum within ten seconds comes in whole',async()=>{
  // As GitHub did on 23 December 2026: some 3,200 answers in one go, then nothing but refusals. They were over within 100 seconds.
  for(const shut of [60,100]){
    let past=[],until=0;const host=t=>{if(t<until)return false;past=past.filter(x=>x>t-15);past.push(t);if(past.length<=3200)return true;until=t+shut;past=[];return false}
    const seats=await lesson(host),last=Math.max(...seats.map(one=>one.at))
    assert.equal(seats.reduce((n,one)=>n+one.lost,0),0);assert.ok(seats.every(one=>one.at));assert.ok(last>shut&&last<300,`the last came in after ${last} s`)
  }
})

// The museum's own page. 'tries' says how each try to open it ends.
function museum(tries,{href='https://museum.test/soundings/museum/#frame=as11-40-5874',status=200,itself=status,lost=new TypeError('Failed to fetch dynamically imported module')}={}){
  const parts={opening:{textContent:'Opening the archive…'},recovery:{hidden:true},status:{hidden:false}},said=[],went=[],got=[],hear={}
  const kit={page:{getElementById:id=>parts[id],querySelectorAll:()=>['walk.js?v=1','media.js?v=2'].map(name=>({href:name}))},place:{href,replace:to=>went.push(to)},
    past:{state:null,replaceState:(...a)=>said.push(a[2])},hear:(kind,f)=>{hear[kind]=f},get:async(url,{signal})=>{got.push(url);kit.signal=signal;parts.told??=parts.opening.textContent;const s=url.includes('again=')?itself:status;return new Response(s===200?'x':null,{status:s})}}
  let n=0;return {parts,said,went,got,kit,busy:seconds=>hear.busy({detail:seconds}),run:()=>start(async()=>{if(tries[Math.min(n++,tries.length-1)])return 'open';throw lost},kit),get tries(){return n}}
}
test('one script that did not arrive no longer keeps the museum shut',async t=>{
  t.mock.method(console,'warn',()=>{});const loud=t.mock.method(console,'error',()=>{})
  const good=museum([true]);assert.equal(await good.run(),'open');assert.deepEqual([good.got,good.went,good.said,good.parts.opening.textContent],[[],[],[],'Opening the archive…'])
  const m=museum([false,true]);assert.equal(await m.run(),'open');assert.deepEqual(m.got,['walk.js?v=1','media.js?v=2']);assert.match(m.parts.told,/busy.*by itself/)
  assert.equal(m.parts.opening.textContent,'Opening the archive…');assert.ok(m.parts.recovery.hidden&&!m.went.length&&!loud.mock.callCount())
  // The plans and pictures can be refused too. As long as the museum is not open, the page says that it waits, and for how long it can be.
  m.busy(.5);assert.match(m.parts.opening.textContent,/busy.*in a moment/);m.busy(15);assert.match(m.parts.opening.textContent,/still busy.*by itself.*few minutes/)
  m.parts.opening.textContent='The graphics card dropped out.';m.parts.recovery.hidden=false;m.busy(1);m.parts.recovery.hidden=m.parts.status.hidden=true;m.busy(1);assert.match(m.parts.opening.textContent,/graphics card/)
})
test('a browser that remembers the refusal opens the page anew, once, with everything that the link brought',async t=>{
  t.mock.method(console,'warn',()=>{});t.mock.method(console,'error',()=>{})
  const m=museum([false],{href:'https://museum.test/soundings/museum/?moon=low#frame=as11-40-5874'});await m.run()
  assert.deepEqual(m.went,['https://museum.test/soundings/museum/?moon=low&again=1#frame=as11-40-5874']);assert.ok(m.parts.recovery.hidden)
  assert.equal(m.got.at(-1),m.went[0],'the page is there before the visitor goes to it')
  const refused=museum([false],{itself:429});await refused.run();assert.deepEqual(refused.went,[]);assert.ok(!refused.parts.recovery.hidden)
  const again=museum([true],{href:m.went[0]});assert.equal(await again.run(),'open');assert.deepEqual(again.said,['https://museum.test/soundings/museum/?moon=low#frame=as11-40-5874'])
  const never=museum([false],{href:m.went[0]});await never.run();assert.deepEqual(never.went,[]);assert.ok(!never.parts.recovery.hidden);assert.match(never.parts.opening.textContent,/couldn’t load/)
})
test('where the scripts never come, the page says so and offers another try',async t=>{
  t.mock.method(console,'warn',()=>{});t.mock.method(console,'error',()=>{})
  const m=museum([false],{status:429});await m.run();assert.equal(m.tries,1);assert.deepEqual(m.went,[]);assert.ok(!m.parts.recovery.hidden);assert.match(m.parts.opening.textContent,/too busy.*in a few minutes/);assert.ok(m.kit.signal.aborted,'nobody waits for the others')
  // A browser that cannot read a script is not told that the archive is busy.
  const old=museum([false],{lost:new SyntaxError('Unexpected token')});await old.run();assert.deepEqual([old.tries,old.got.length,old.went.length,old.parts.recovery.hidden],[1,0,0,false]);assert.match(old.parts.opening.textContent,/newer browser/)
  const line=museum([false]);line.kit.get=async()=>{throw new TypeError('Failed to fetch')};await line.run();assert.deepEqual([line.tries,line.went.length],[1,0]);assert.match(line.parts.opening.textContent,/Check your connection/)
})
