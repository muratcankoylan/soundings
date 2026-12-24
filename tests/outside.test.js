// The way out of the museum before the Moon is there: lost requests, links, the
// pictures of an earlier visit, and the page that all the words are written on.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {PerspectiveCamera} from 'three'
import {whole} from '../walk/moon/magazine.js'
import {read as spelled,write} from '../walk/moon/tour.js'
import {createRoute} from '../walk/guide-route.js'

const read=name=>readFileSync(new URL('../walk/'+name,import.meta.url),'utf8')
Object.assign(globalThis,{location:{hash:'',search:'',href:'http://localhost/museum/'},matchMedia:()=>({matches:false}),document:{body:{classList:{toggle(){}}}}})
console.warn=()=>{}
// outside.js as it is. Only the request for the Moon is answered here.
const {wayOut,carried}=await import('data:text/javascript,'+encodeURIComponent(read('outside.js').replace(/from '\.\//g,`from '${new URL('../walk/',import.meta.url)}`).replace("import('./moon/index.js')",'globalThis.fetchMoon()').replace("import('./moon/tour.js')",`import('${new URL('../walk/moon/tour.js',import.meta.url)}')`)))
const lost=()=>Promise.reject(new TypeError('Failed to fetch dynamically imported module')),here={active:false,open:0,step(){},live(){},snapshot:()=>({}),shots:()=>[],landed:()=>''}
function door(more={}){
  const told=[],asked=[],camera=new PerspectiveCamera(),d={told,asked,camera,net:lost,stands:''}
  camera.position.set(4.38,1.64,-5.6)
  globalThis.fetchMoon=()=>{asked.push(1);return d.net()}
  d.out=wayOut({camera,renderer:{getContext:()=>({getExtension:()=>null,getParameter:()=>'a card'})},wings:{},record(){},read:async()=>new ArrayBuffer(0),issue(){},stand(t){d.stands=t;if(t)told.push(t)},
    running:()=>true,inside:()=>true,calm:()=>true,storage:null,...more})
  d.run=async seconds=>{for(let t=0;t<seconds;t+=.1){d.out.step(.1);await new Promise(setImmediate)}}
  return d
}
const works=()=>Promise.resolve({openMoon:async()=>here})

test('one lost request does not keep the photograph closed, and whoever stands there reads that it is on its way',async()=>{
  const d=door();await d.run(5);assert.equal(d.asked.length,1);assert.equal(d.out.ready,false);assert.deepEqual(d.told,['This photograph has not opened yet. The museum is loading it once more.'])
  d.net=works;await d.run(5);assert.equal(d.asked.length,2);assert.ok(d.out.ready);assert.equal(d.told.length,1,'and is not told so again and again')
  assert.equal(d.stands,'','and the line goes when the photograph opens')
})
test('whoever is at the photograph before the Moon is reads that it is on its way, and nobody who only passes',async()=>{
  const d=door();let come;d.net=()=>new Promise(done=>{come=done})
  await d.run(1.5);d.camera.position.z=0;await d.run(1);d.camera.position.z=-5.6;await d.run(1.5);assert.deepEqual(d.told,[])
  await d.run(60);assert.equal(d.told.length,1);assert.match(d.stands,/opens in a moment/,'it stands there as long as they do');assert.equal(d.asked.length,1)
  d.camera.position.z=0;await d.run(1);assert.equal(d.stands,'','whoever walks away takes it along');d.camera.position.z=-5.6;await d.run(3);assert.match(d.stands,/opens in a moment/)
  come({openMoon:async()=>here});await d.run(5);assert.ok(d.out.ready);assert.equal(d.stands,'');assert.equal(d.told.length,2)
})
test('whoever the guide has led to the photograph reads it as well',async()=>{
  const route=createRoute({body:{pose:()=>({x:4.38,z:0,yaw:0,pitch:0,reduced:true}),passable:()=>true,assist(){}}});assert.ok(route.lead('outside','walk'))
  const d=door();d.net=()=>new Promise(()=>{});Object.assign(d.camera.position,(({x,z})=>({x,z}))(route.land()));await d.run(4);assert.match(d.stands,/opens in a moment/)
})
test('a line that stays down is given up after four tries, and the visitor reads what helps',async()=>{
  const d=door();await d.run(90);assert.equal(d.asked.length,4);assert.match(d.told.at(-1),/could not be opened. Reload the museum/);assert.equal(d.told.length,2)
  // A button that somebody presses asks at once.
  d.net=works;await d.out.call();assert.equal(d.out.ready,false);await d.out.call(true);assert.ok(d.out.ready);assert.equal(d.asked.length,5)
})
test('the scripts of the Moon are fetched before they run, and one that does not come only costs its own try',async()=>{
  const {querySelector}=document,order=[];document.querySelector=()=>({textContent:JSON.stringify({imports:{'./walk.js':'./walk.js?v=1','./moon/index.js':'./moon/index.js?v=2','./moon/ground.js':'./moon/ground.js?v=3'}})})
  let answer=async()=>new Response('here');globalThis.fetch=file=>{order.push(file);return answer()}
  try{
    const d=door();d.net=()=>{order.push('runs');return works()};await d.run(5)
    assert.ok(d.out.ready);assert.deepEqual(order,['./moon/index.js?v=2','./moon/ground.js?v=3','runs'])
    answer=async()=>{throw new TypeError('Failed to fetch')};const e=door();e.net=works;await e.run(5);assert.ok(e.out.ready)
  }finally{document.querySelector=querySelector;delete globalThis.fetch}
})
test('what the rooms need only later is fetched before it runs as well, with everything that it needs itself',()=>{
  const needs=file=>[...read(file).matchAll(/(?:^|\n)(?:import|export)[^'\n]*from ?'(\.[^']+)'|\} from '(\.[^']+)'/g)].map(m=>new URL(m[1]??m[2],'http://x/'+file).pathname.slice(1))
  const all=file=>{const seen=new Set(),todo=[file];while(todo.length){const f=todo.pop();if(seen.has(f)||!/\.js$/.test(f))continue;seen.add(f);try{todo.push(...needs(f))}catch{}}return seen}
  const page=all('walk.js'),later=[...read('walk.js').matchAll(/bring\(\[([^\]]+)\]\)\)?\.then\(\(\)=>import\('\.\/([a-z]+\.js)'\)\)/g)]
  assert.deepEqual(later.map(m=>m[2]),['letter.js','given.js','drying.js','music.js']);assert.equal(read('walk.js').match(/import\('/g).length,later.length)
  for(const [,names,file] of later)assert.deepEqual(names.replace(/'/g,'').split(','),[...all(file)].filter(f=>!page.has(f)).sort((a,b)=>(a!==file)-(b!==file)||(a<b?-1:1)),file)
})
test('the Moon is asked to hurry from the moment that somebody presses the button, also when it is already being built',async()=>{
  const d=door();let kit,come;d.camera.position.z=0;d.net=()=>Promise.resolve({openMoon:k=>{kit=k;return new Promise(done=>{come=done})}})
  await d.run(5);assert.equal(d.out.loading,true);assert.equal(kit.hurry(),false);d.camera.position.z=-5.6;await d.run(1);assert.equal(kit.hurry(),false);await d.run(2);assert.equal(kit.hurry(),true,'who stands before it waits')
  d.camera.position.z=0;await d.run(.3);assert.equal(kit.hurry(),false);d.out.call(true);assert.equal(kit.hurry(),true);assert.equal(d.asked.length,1)
  // There is no worker here, so the page has to do the sums.
  assert.deepEqual(await kit.site,{list:[],left:['land','soil']});come(here);await d.run(.2);assert.ok(d.out.ready);assert.equal(d.out.loading,false)
})
test('scripts that are on their way do not count as building, however long they take',async()=>{
  // pace.js forgives slow pictures for as long as the Moon is built. A line that hangs would keep help from a weak card.
  const d=door();let come;d.net=()=>new Promise(done=>{come=done});await d.run(60);assert.equal(d.out.snapshot().state,'loading');assert.equal(d.out.loading,false)
  let built;come({openMoon:()=>new Promise(done=>{built=done})});await d.run(.2);assert.equal(d.out.loading,true);built(here);await d.run(.2);assert.deepEqual([d.out.ready,d.out.loading],[true,false])
})
test('an error in the files themselves would only come back',async()=>{
  const d=door();d.net=()=>Promise.resolve({openMoon:async()=>{throw Error('no such thing')}});await d.run(60)
  assert.equal(d.asked.length,1);assert.equal(d.out.snapshot().state,'failed');assert.match(d.told[0],/Reload the museum/)
})
test('the pictures of an earlier visit are there before the Moon is, but only what the Moon will show as well',async()=>{
  const good={clock:398580,position:[1,1.7,-9],quaternion:[0,0,0,1],image:'data:image/jpeg;base64,AAAA'}
  const list=[good,null,7,{...good,clock:null},{...good,position:[1,2]},{...good,quaternion:[0,0,0,'1']},{...good,image:'data:text/html,x'},{clock:1,image:good.image}],kept={'soundings.magazine':JSON.stringify(list)}
  const storage={getItem:k=>kept[k]??null,removeItem(k){delete kept[k]}},d=door({storage})
  assert.deepEqual(d.out.prints,list.filter(whole));assert.equal(d.out.prints.length,2);assert.deepEqual(d.out.shots,[])
  // A new film before that throws away also what the Moon has only just found.
  let come,thrown=0;d.net=()=>new Promise(done=>{come=done});const wait=d.out.call();d.out.fresh();assert.deepEqual(d.out.prints,[]);assert.deepEqual(kept,{})
  await new Promise(setImmediate);come({openMoon:async()=>({...here,fresh(){++thrown}})});await wait;await d.run(.2);assert.equal(thrown,1)
})
test('the crew’s photographs for the ground come from beside the map page, with their digests, and only when the Moon asks',async()=>{
  // The map stands in for its page wherever the museum lies, also in a copy at another address.
  for(const home of ['http://localhost/soundings/tranquility/','https://elsewhere.test/a/b/tranquility/index.html']){
    const asked=[],read=async(url,sha)=>{asked.push([String(url),sha]);return new ArrayBuffer(4)};let kit=null,answer={ok:true,status:200,json:async()=>({whole:1})}
    Object.assign(globalThis,{fetch:async (url,{cache})=>{asked.push([String(url),cache]);return answer},createImageBitmap:async(blob,how)=>({blob,how})})
    const d=door({read,el:id=>id==='map'?{href:home+'#t=1&at=2,3'}:null});d.net=()=>Promise.resolve({openMoon:async k=>{kit=k;return here}});await d.run(5)
    assert.ok(d.out.ready);assert.deepEqual(asked,[],'nothing is asked for ahead of time');assert.equal(kit.flat.lean,false)
    assert.deepEqual(await kit.flat.table(),{whole:1});const {blob,how}=await kit.flat.picture({file:'above.webp',sha:'abc'})
    const folder=home.replace(/[^/]*$/,'');assert.deepEqual(asked,[[folder+'above.json','no-cache'],[folder+'above.webp','abc']]);assert.ok(blob.type==='image/webp'&&blob.size===4&&how.colorSpaceConversion==='none')
    answer={ok:false,status:404};await assert.rejects(kit.flat.table(),/404/)
  }
  delete globalThis.fetch;delete globalThis.createImageBitmap
})
test('a link takes along what the page says, and nothing of the address that the sender came by',async()=>{
  const d=door(),moon={...here,trail:()=>'AbC_-9123',landed:()=>'',card:()=>({photo:'A'.repeat(20),walk:'AbC_-9123'})};d.net=()=>Promise.resolve({openMoon:async()=>moon});await d.out.call(true)
  const before=location.href;location.href='http://localhost/museum/?fbclid=IwAR0&moon=low#photo=x'
  try{assert.equal(d.out.link(),'http://localhost/museum/#walk=AbC_-9123');assert.equal(d.out.card(0),'http://localhost/museum/#photo='+'A'.repeat(20)+'&walk=AbC_-9123')}finally{location.href=before}
  assert.match(read('index.html'),/id="shots"[^]*?copy a link[^<]*your last steps[^<]*landed/)
})
test('a link is read although a letter put something behind it',()=>{
  const photo='A'.repeat(20),walk='AbC_-9123'
  for(const end of ['.',',',')','>','”','%E2%80%8B','.%C2%A0','…'])assert.deepEqual(carried(`#photo=${photo}&walk=${walk}${end}`),{photo,walk},end)
  assert.deepEqual(carried('#frame=as11-40-5874.'),{frame:'as11-40-5874'});assert.deepEqual(carried('#photo='+photo.slice(3)),{},'one that lost letters opens the museum as usual')
})
test('a link that was made to be slow does not hold the museum up',()=>{
  const since=performance.now()
  assert.deepEqual(carried('#x='+'!'.repeat(60000)+'a&frame=as11-40-5874'),{frame:'as11-40-5874'});assert.deepEqual(carried('#frame=as11-40-5874'+'.'.repeat(60000)),{frame:'as11-40-5874'})
  assert.ok(performance.now()-since<1000)
})
// A walk that somebody laid out for somebody else: see walk/moon/tour.js.
const WALK={title:'For Ben',by:'Anna',stops:[{at:'as11-40-5874',words:'Look at the ground.'},{at:'AAAAAAAAAAAAAAAAAAAA',words:''}]}
function sent(letters,more='',kit={}){location.hash='#tour='+letters+more;try{return door({inside:()=>false,calm:()=>false,...kit})}finally{location.hash=''}}
const soon=()=>new Promise(done=>setTimeout(done,20))
test('a walk that came with a link is read at once, its first picture is there, and the Moon is fetched without a question',async()=>{
  const letters=write(WALK),d=sent(letters,'&from=plan');assert.equal(d.out.letter.tour,null,'nobody has read the letters yet');await soon()
  assert.deepEqual(d.out.letter,{from:'plan',tour:spelled(letters),id:'as11-40-5874',scan:true,state:'ready'});assert.deepEqual(d.out.tour,{...WALK,letters})
  // The Moon gets the walk, and tells from then on where in it the visitor is.
  let got;const state={n:2,phase:'way',begun:true,places:[]},went=[],moon={...here,tour:state,letter:{id:'stop-2',n:2,state:'waiting'},stop:async i=>went.push(i)>0,unfollow(){went.push('off')}}
  d.net=()=>Promise.resolve({openMoon:async kit=>{got=kit.tour;return moon}});await d.run(.5);assert.equal(d.asked.length,1);assert.ok(d.out.ready);assert.deepEqual(got,spelled(letters))
  assert.deepEqual(d.out.tour,{...WALK,letters,...state});assert.equal(d.out.letter.id,'stop-2');assert.equal(d.out.letter.from,'plan')
  assert.ok(await d.out.stop(1));d.out.unfollow();assert.deepEqual(went,[1,'off'])
  // Where all the places are ones that nobody can stand at, there is no walk either.
  moon.tour=null;moon.letter=null;assert.equal(d.out.tour,null);assert.equal(d.out.letter.state,'broken')
})
test('a view that the first place needs is waited for, and a link that lost letters says so',async()=>{
  const d=sent(write({stops:[WALK.stops[1]]}));await soon();assert.equal(d.out.letter.state,'waiting');assert.equal(d.out.letter.id,'')
  await d.run(90);assert.equal(d.asked.length,4);assert.equal(d.out.letter.state,'failed');assert.equal(await d.out.stop(0),false);d.out.unfollow()
  const cut=sent(write(WALK).slice(0,-9));await soon();assert.deepEqual(cut.out.letter,{from:'',tour:false,id:'',state:'broken'});assert.equal(cut.out.tour,null)
  let got;cut.net=()=>Promise.resolve({openMoon:async kit=>{got=kit.tour;return here}});await cut.run(.5);assert.equal(got,false)
  assert.equal(door().out.letter,null);assert.equal(door().out.tour,null)
  // A photograph in the same link is there, and the easel still says what is wrong with the walk.
  const both=sent(write(WALK).slice(0,-9),'&photo='+'A'.repeat(20));both.net=()=>Promise.resolve({openMoon:async()=>({...here,letter:{canvas:{},t:1}})});await both.run(.5)
  assert.ok(both.out.ready);assert.deepEqual(both.out.letter,{from:'',tour:false,id:'',state:'broken'})
})
// The last minutes of the landing have a link of their own: see walk/moon/ride.js.
function aboard(more='',kit={}){location.hash='#ride=eagle'+more;try{return door({inside:()=>false,calm:()=>false,...kit})}finally{location.hash=''}}
test('a link leads straight to Eagle’s window, and whoever waits for it reads that it is on its way',async()=>{
  assert.deepEqual(carried('#ride=eagle.'),{ride:'eagle'});assert.deepEqual(carried('#ride=moon'),{});assert.deepEqual(carried('#ride='),{})
  const d=aboard();let come,went=0,riding='';const moon={...here,board:async()=>{++went;moon.active=true;riding='waiting';return true},get riding(){return riding}}
  d.net=()=>new Promise(done=>{come=done});await d.run(20);assert.equal(d.asked.length,1);assert.match(d.stands,/^You are on the way to Eagle’s window\. It opens in a moment\./);assert.equal(d.told.length,1)
  // The radio of the museum would tell them the landing before they fly it. It waits as well.
  assert.equal(d.out.ahead,true);assert.equal(door().out.ahead,false);assert.match(code,/allow:\(\)=>running&&!outside\.ahead&&/)
  come({openMoon:async()=>moon});await d.run(9);assert.equal(went,1);assert.equal(d.stands,'');assert.equal(d.out.ahead,false);assert.equal(d.out.riding,'waiting')
  // Back in the museum nobody is taken there a second time.
  moon.active=false;riding='';await d.run(30);assert.equal(went,1)
})
test('the way to Eagle’s window is tried three times, and nobody is called back from the Moon or out of a pause for it',async()=>{
  let went=0,running=true;const moon={...here,board:async()=>{++went;return false}},d=aboard('',{running:()=>running});d.net=()=>Promise.resolve({openMoon:async()=>moon})
  await d.run(2);assert.equal(went,1);running=false;await d.run(20);assert.equal(went,1);running=true;await d.run(60);assert.equal(went,3);assert.equal(d.stands,'')
  const own=aboard(),out={...here,active:true,board:async()=>assert.fail('they are out already')};own.net=()=>Promise.resolve({openMoon:async()=>out});await own.run(5);assert.equal(own.stands,'')
  const broken=aboard();await broken.run(90);assert.equal(broken.asked.length,4);assert.match(broken.told.at(-1),/^Eagle’s window could not be opened\. Reload the museum/);assert.equal(broken.stands,'','and one day the line is gone');assert.equal(broken.out.ahead,false)
})
test('a walk or a photograph in the same link is there as well, and lies on its easel until they are back',async()=>{
  const letters=write(WALK),d=aboard('&tour='+letters);await soon();assert.deepEqual(d.out.tour,{...WALK,letters});assert.equal(d.out.letter.id,'as11-40-5874')
  let went=0,got;const moon={...here,tour:{n:0},letter:{id:'stop-1'},board:async()=>{++went;return true}};d.net=()=>Promise.resolve({openMoon:async kit=>{got=kit;return moon}});await d.run(2);assert.equal(went,1);assert.deepEqual(got.tour,spelled(letters))
  const photo='A'.repeat(20),b=aboard('&photo='+photo+'&walk=AbC_-9123');assert.equal(b.out.letter.id,'for-you');b.net=()=>Promise.resolve({openMoon:async kit=>{got=kit;return moon}});await b.run(2);assert.equal(got.card,photo);assert.equal(got.guest,'AbC_-9123')
  assert.equal(door().out.letter,null)
})
test('whoever has stood at Eagle’s window can send somebody there, with their own landing',async()=>{
  const d=door();let riding='',put='';const moon={...here,get riding(){return riding},landed:()=>put};d.net=()=>Promise.resolve({openMoon:async()=>moon});assert.equal(d.out.flight(),'');await d.run(5);assert.equal(d.out.flight(),'')
  riding='tape';await d.run(.2);assert.equal(d.out.flight(),'http://localhost/museum/#ride=eagle');riding='';await d.run(.2);put='1abcdefghijk';const link=d.out.flight()
  assert.equal(link,'http://localhost/museum/#ride=eagle&eagle=1abcdefghijk');assert.deepEqual(carried(new URL(link).hash),{ride:'eagle',eagle:put})
  // The page behind Escape has a button for it, and the first page says what waits inside.
  assert.match(read('index.html'),/<button type="button" id="flight" hidden>/);assert.match(code,/el\('flight'\)\.hidden=!outside\.flight\(\)/)
  const line=code.split('\n').find(l=>l.startsWith('if(carried(location.hash).ride)')),first={};new Function('carried','location','el',line)(carried,{hash:'#ride=eagle'},()=>first);assert.match(first.textContent,/^Eagle’s window is waiting for you/)
})
// A tablet that is short of room throws a page away and loads it anew when somebody comes back to it.
test('this tab remembers for an hour where somebody is on a walk, and only on this walk',async()=>{
  const kept=new Map(),was=globalThis.window,clock=Date.now,tab={getItem:k=>kept.get(k)??null,setItem(k,v){kept.set(k,v)}};globalThis.window={sessionStorage:tab}
  const mark=async letters=>{let got;const d=sent(letters);d.net=()=>Promise.resolve({openMoon:async kit=>{got=kit.mark;return here}});await soon();await d.run(.5);return got},letters=write(WALK)
  try{
    const first=await mark(letters);assert.deepEqual(first.at,[]);first.at=[2,1,2];assert.deepEqual((await mark(letters)).at,[2,1,2]);assert.deepEqual((await mark(write({...WALK,title:'For Eva'}))).at,[])
    Date.now=()=>clock()+3_700_000;assert.deepEqual((await mark(letters)).at,[]);Date.now=clock
    for(const odd of ['','{','null','7','[]','{"a":1}']){kept.set('soundings.tour',odd);assert.deepEqual((await mark(letters)).at,[],odd)}
    globalThis.window={get sessionStorage(){throw Error('forbidden')}};const none=await mark(letters);none.at=[1];assert.deepEqual(none.at,[])
  }finally{globalThis.window=was;Date.now=clock}
})
test('who comes with a walk reads while they wait that one is there, and whose it is not',()=>{
  const line=code.split('\n').find(l=>l.startsWith('if(carried(location.hash).tour)'));assert.ok(line)
  for(const [end,said] of [['',/^Somebody made a walk on the Moon for you\./],['&from=plan',/^The walk is waiting inside, on an easel\.$/]]){
    const meanwhile={};new Function('carried','location','el',line)(carried,{hash:'#tour='+write(WALK)+end},()=>meanwhile);assert.match(meanwhile.textContent,said);assert.doesNotMatch(meanwhile.textContent,/Ben|Anna/)
  }
})
test('every place that the words are written into stands on the page, and a screen reader hears the words and not the clock',()=>{
  const page=read('index.html'),ids=[...page.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]),files=['walk.js','outside.js',...readdirSync(new URL('../walk/moon/',import.meta.url)).filter(n=>n.endsWith('.js')).map(n=>'moon/'+n)]
  assert.equal(new Set(ids).size,ids.length)
  for(const file of files)for(const [,id] of read(file).matchAll(/\bel\('([\w-]+)'\)/g))assert.ok(ids.includes(id),file+' writes into #'+id)
  assert.match(page,/<output id="hour" aria-live="off">/);assert.match(page,/<p id="told" role="status">/);assert.doesNotMatch(page,/id="dispatch"[^>]*role/)
  // The answer to a button of the pause page stands right below the buttons.
  assert.deepEqual(ids.slice(ids.indexOf('fresh'),ids.indexOf('fresh')+2),['fresh','reason'])
})
// The next four carry out the very lines of walk.js and of the page.
const code=read('walk.js')
test('the finger that opens the pause page from the corner does not close it again',()=>{
  const from=code.indexOf("addEventListener('pointerdown',e=>{pressed"),begin=code.lastIndexOf('\n',from)+1,to=code.indexOf('\n  })',from)+5;assert.ok(from>0)
  const on={},page={addEventListener:(type,run)=>{on[type]=run},getBoundingClientRect:()=>({left:22,right:338,top:60,bottom:580})},canvas={},words={};let left=0
  new Function('addEventListener','pause','enter',code.slice(begin,to))((type,run)=>{on[type]=run},page,()=>left++)
  // A browser sends the click of a finger after the page has opened over the picture.
  const finger=(down,up,clientX,clientY)=>{on.pointerdown({target:down});on.click({target:up,clientX,clientY})}
  finger(canvas,page,30,30);assert.equal(left,0)
  finger(words,page,30,30);assert.equal(left,0,'nor does somebody who draws the mouse out of it over the words')
  finger(page,page,180,300);assert.equal(left,0)
  finger(page,page,30,30);assert.equal(left,1,'a press beside the page leaves it')
})
test('a link that is opened in the window of a running museum is followed, and Retry does not lose it',()=>{
  const from=code.indexOf("  addEventListener('hashchange'"),to=code.indexOf('\n  })',from)+5;assert.ok(from>0)
  const did=[],link={hash:'',reload(){did.push('reload')}};let turned
  new Function('addEventListener','window','carried','outside',code.slice(from,to))((_,f)=>{turned=f},{location:link},carried,{rest(){did.push('keep')}})
  turned();link.hash='#tour';turned();assert.deepEqual(did,[]);link.hash='#photo='+'A'.repeat(20);turned();assert.deepEqual(did,['keep','reload'])
  const retry=new Function('event','location',/id="recovery"[^>]*onclick="([^"]+)"/.exec(read('index.html'))?.[1]??'')
  const press=(href,hash)=>{const did=[];retry({target:{getAttribute:()=>href},preventDefault(){did.push('stay')}},{hash,reload(){did.push('reload')}});return did.join()}
  assert.equal(press('./','#photo=x'),'stay,reload');assert.equal(press('./',''),'stay,reload');assert.equal(press('../#tour','#photo=x'),'')
})
test('an old page that meets new scripts is asked for once more, and never twice',()=>{
  const from=code.indexOf("const PAGE=''"),to=code.indexOf('main().catch(',from);assert.ok(from>0&&to>from)
  const open=(script,page,type)=>{
    const did=[],run=new Function('performance','document','location','main',code.slice(from,to).replace("PAGE=''",`PAGE='${script}'`)+'main()')
    run({getEntriesByType:()=>type?[{type}]:[]},{documentElement:{dataset:{page}}},{reload(){did.push('again')}},()=>did.push('open'));return did.join()
  }
  assert.equal(open('new','new','navigate'),'open');assert.equal(open('new','old','navigate'),'again');assert.equal(open('new',undefined,'back_forward'),'again')
  // Whoever has asked already gets what there is. So does somebody whose browser cannot tell.
  assert.equal(open('new','old','reload'),'open');assert.equal(open('new','old'),'open');assert.equal(open('',undefined,'navigate'),'open')
})
test('nobody writes over the photograph while it opens, and whoever comes home out of it reads at once',()=>{
  const free=new Function('moon','camera','kit','return '+/const free=([^\n]+)/.exec(read('outside.js'))[1]),looks=yaw=>({matrixWorld:{elements:[0,0,0,0,0,0,0,0,0,0,Math.cos(yaw)]}})
  // It hangs at the end of the room where a yaw of 0 looks.
  assert.equal(free({active:false,open:1},looks(.5),{}),false);assert.equal(free({active:false,open:1},looks(Math.PI-.5),{}),true)
  assert.equal(free({active:true,open:1},looks(0),{}),true);assert.equal(free({active:false,open:0},looks(0),{}),true);assert.equal(free(null,looks(0),{}),true)
  // Whatever is heard can be read, and on the second visit nothing is hidden any more.
  assert.equal(free({active:false,open:1,trips:0},looks(0),{heard:()=>true}),true);assert.equal(free({active:false,open:1,trips:0},looks(0),{heard:()=>false}),false);assert.equal(free({active:false,open:1,trips:1},looks(0),{}),true)
})
test('one click on the pause page throws nothing away, and the button says first what would go',()=>{
  const from=code.indexOf("  el('fresh').onclick="),to=code.indexOf('  pause.onchange',from);assert.ok(from>0&&to>from)
  const page=new Map(),el=id=>page.get(id)??page.set(id,{value:'',textContent:'',focus(){}}).get(id),gone=[]
  const outside={prints:[1,2],done:'Done outside: jump.',landed:true,snapshot:()=>({prints:12}),film:()=>({name:'film.mp4'}),fresh(){gone.push('pictures')},forget(){gone.push('footprints')}}
  new Function('el','outside','friend','tidy','pictures','keep',code.slice(from,to))(el,outside,null,()=>el('start-guide'),()=>{},()=>{})
  for(const [id,said,what] of [['fresh','Throw these 2 pictures away','pictures'],['smooth','Erase my footprints, my list, my own landing and the television film','footprints']]){
    const b=el(id);b.onclick({target:b});assert.equal(b.textContent,said);assert.deepEqual(gone,[]);b.onclick({target:b});assert.deepEqual(gone.splice(0),[what])
  }
  // Only what there is.
  Object.assign(outside,{done:'',landed:false,film:()=>null});const b=el('smooth');b.value='';b.onclick({target:b});assert.equal(b.textContent,'Erase my footprints')
})
test('who comes with a view from the plan is not told that somebody sent it',()=>{
  const line=code.split('\n').find(l=>l.startsWith('if(carried(location.hash).photo)'));assert.ok(line)
  for(const [end,said] of [['',/^Somebody took a photograph on the Moon and sent it to you/],['&from=plan',/^The view you chose is waiting/]]){
    const meanwhile={};new Function('carried','location','el',line)(carried,{hash:'#photo='+'A'.repeat(20)+end},()=>meanwhile);assert.match(meanwhile.textContent,said)
  }
})
test('the rooms are not blamed for frames in which the Moon is drawn as well',async()=>{
  // Whoever stood before the open photograph for ten seconds with a slow card had fewer smooth edges in every room from
  // then on, and no step was left that could have helped: none of them is taken while it stands open.
  const {pace}=await import('../walk/pace.js'),line=/\n\s*(if\(running&&\(outside\.active\?.+)\n/.exec(code)[1]
  const paint=new Function('running','outside','afar','speed','now','previous','least','grain','let stale=false;'+line+';return stale')
  const rooms=pace({spare:true}),moon=pace({slow:21}),steps=outside=>{let n=0;for(let i=1;i<1200;i++)if(paint(true,outside,moon,rooms,i*40,i*40-40,.5,.7))n++;return n}
  assert.equal(steps({active:false,open:1}),0);assert.deepEqual([rooms.lean,rooms.scale],[false,1])
  assert.ok(steps({active:false,open:0})>0);assert.ok(steps({active:true,open:1})>0)
})
