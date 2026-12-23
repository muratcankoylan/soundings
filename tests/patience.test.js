import test from 'node:test'
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {readFileSync} from 'node:fs'
import {start} from '../site/start.js'

const code=readFileSync(new URL('../site/patience.js',import.meta.url),'utf8')
const calm=async()=>{for(let i=0;i<30;i++)await null}
// A page whose clock goes only as far as the test turns it. 'answer(url,n)' says what the host sends the n-th time.
function page(answer){
  const asked=[],timers=[],times=new Map();let now=0,hear=null
  const world={URL,Map,Math:Object.create(Math,{random:{value:()=>.5}}),AbortSignal,document:{baseURI:'https://museum.test/soundings/museum/',
      createElement:tag=>part(tag.toUpperCase())},
    setTimeout:(run,ms)=>{timers.push({at:now+ms,run})},addEventListener:(kind,f,capture)=>{assert.deepEqual([kind,capture],['error',true]);hear=f}}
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
  return {world,asked,run,fail:target=>hear({target}),get waiting(){return timers.length}}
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
  // A host that says how long gets that long, but nobody waits for an hour.
  const q=page((url,n)=>n<2?new Response(null,{status:429,headers:{'Retry-After':url.includes('long')?'3600':'7'}}):200)
  const short=q.world.fetch('./short');await q.run(20);assert.equal((await short).status,200);assert.deepEqual(q.asked.map(([at])=>at),[0,7])
  const long=q.world.fetch('./long');await q.run(100);assert.equal((await long).status,200);assert.equal(q.asked.at(-1)[0],80)
})
test('it gives up after a minute and a half, and says what the host said',async()=>{
  const p=page(()=>429),answer=p.world.fetch('./a.json');await p.run(300)
  assert.equal((await answer).status,429);assert.equal(p.asked.length,9);assert.ok(p.asked.at(-1)[0]>60&&p.asked.at(-1)[0]<100,String(p.asked.at(-1)[0]))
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
  const never=p.world.fetch('./c',{signal:AbortSignal.abort()});await p.run(1);assert.ok(await never.then(()=>true,e=>e.name==='AbortError'))
})
test('a style, a script and a picture of the page are asked for again, and nothing else',async()=>{
  const p=page(()=>200),style=part('LINK',{rel:'stylesheet',href:'a.css?v=1'}),picture=part('IMG',{src:'a.jpg'}),script=part('SCRIPT',{type:'module',src:'./film.js?v=1'})
  for(const one of [style,picture,script])p.fail(one);await p.run(1)
  assert.deepEqual([style.asked,picture.asked,script.asked],[1,1,0]);assert.equal(picture.getAttribute('src'),'a.jpg','the page finds its own words again')
  assert.deepEqual(script.next.attributes,script.attributes);assert.notEqual(script.next,script)
  // Six times, later each time.
  p.fail(script.next);await p.run(.9);assert.ok(!script.next.next);await p.run(.2);assert.ok(script.next.next)
  let last=script.next.next,n=2;while(p.fail(last),await p.run(40),last.next){last=last.next;n++}assert.equal(n,6)
  for(let i=0;i<9;i++){p.fail(style);await p.run(40)}assert.equal(style.asked,6)
  style.setAttribute('href','b.css');p.fail(style);await p.run(40);assert.equal(style.asked,8)
  // Ten pictures out of one file are lost together, and each comes back.
  const ten=Array.from({length:10},()=>part('IMG',{src:'walks.webp'}));for(const one of ten)p.fail(one);await p.run(1);assert.ok(ten.every(one=>one.asked===1))
  // A picture that has come in the meantime is left alone, and one that has given its place to another too.
  const come=part('IMG',{src:'b.jpg'},{naturalWidth:5}),gone=part('IMG',{src:'c.jpg'},{isConnected:false}),other=part('IMG',{src:'d.jpg'})
  for(const one of [come,gone,other])p.fail(one);other.setAttribute('src','e.jpg');await p.run(40);assert.deepEqual([come.asked,gone.asked,other.asked],[0,0,1])
  const rest=[part('LINK',{rel:'modulepreload',href:'a.js'}),part('SCRIPT'),part('IMG',{src:'blob:x'}),part('IMG',{src:'data:,'}),part('VIDEO',{src:'a.mp4'})]
  for(const one of [...rest,p.world,null,undefined])p.fail(one);await p.run(40);assert.deepEqual(rest.map(e=>e.asked),[0,0,0,0,0]);assert.equal(p.waiting,0)
})

// The museum's own page. 'tries' says how each try to open it ends.
function museum(tries,{href='https://museum.test/soundings/museum/#frame=as11-40-5874',status=200,itself=status}={}){
  const parts={opening:{textContent:'Opening the archive…'},recovery:{hidden:true}},said=[],went=[],got=[]
  const kit={page:{getElementById:id=>parts[id],querySelectorAll:()=>['walk.js?v=1','media.js?v=2'].map(name=>({href:name}))},place:{href,replace:to=>went.push(to)},
    past:{state:null,replaceState:(...a)=>said.push(a[2])},get:async url=>{got.push(url);parts.told??=parts.opening.textContent;const s=url.includes('again=')?itself:status;return new Response(s===200?'x':null,{status:s})}}
  let n=0;return {parts,said,went,got,run:()=>start(async()=>{if(tries[Math.min(n++,tries.length-1)])return 'open';throw new TypeError('Failed to fetch dynamically imported module')},kit),get tries(){return n}}
}
test('one script that did not arrive no longer keeps the museum shut',async t=>{
  t.mock.method(console,'warn',()=>{});const loud=t.mock.method(console,'error',()=>{})
  const good=museum([true]);assert.equal(await good.run(),'open');assert.deepEqual([good.got,good.went,good.said,good.parts.opening.textContent],[[],[],[],'Opening the archive…'])
  const m=museum([false,true]);assert.equal(await m.run(),'open');assert.deepEqual(m.got,['walk.js?v=1','media.js?v=2']);assert.match(m.parts.told,/busy.*by itself/)
  assert.equal(m.parts.opening.textContent,'Opening the archive…');assert.ok(m.parts.recovery.hidden&&!m.went.length&&!loud.mock.callCount())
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
  const m=museum([false],{status:429});await m.run();assert.equal(m.tries,1);assert.deepEqual(m.went,[]);assert.ok(!m.parts.recovery.hidden);assert.match(m.parts.opening.textContent,/Check your connection/)
})
