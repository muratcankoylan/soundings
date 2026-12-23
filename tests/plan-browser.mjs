// A visitor at the plan of Tranquility Base, with a real browser, at three sizes: turns the
// time, chooses a photograph and a place, copies the link, lets time run, hears a tape, and lays
// the crew's photographs on the ground.
//
//   node tests/plan-browser.mjs [_site] [--shots folder]
//
// Needs Playwright with Chromium (NODE_PATH may point to it). Every request stays in the
// built site. Exit 1: something went wrong, and the list says what.
import {createServer} from 'node:http'
import {createRequire} from 'node:module'
import {existsSync,readFileSync,statSync} from 'node:fs'
import {extname,join,resolve} from 'node:path'
import {unpack} from '../walk/moon/postcard.js'
import {carried} from '../walk/outside.js'
import {best,clock,parse,whereabouts} from '../site/plan.js'

const {chromium}=createRequire(import.meta.url)('playwright')
const args=process.argv.slice(2),shots=args.includes('--shots')?args[args.indexOf('--shots')+1]:'',site=resolve(args.find((a,i)=>!a.startsWith('--')&&args[i-1]!=='--shots')??'_site')
if(!existsSync(join(site,'tranquility/index.html')))throw Error(`${site} has no plan. Build it with: npm run pages`)
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.jpg':'image/jpeg','.mp3':'audio/mpeg','.webp':'image/webp'}
const server=createServer((q,r)=>{
  let path=decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/^\/soundings/,'');if(path.endsWith('/'))path+='index.html'
  const file=join(site,path)
  if(!file.startsWith(site)||!existsSync(file)||!statSync(file).isFile()){r.writeHead(404);return r.end()}
  r.writeHead(200,{'content-type':TYPES[extname(file)]??'application/octet-stream','cache-control':'no-store'});r.end(readFileSync(file))
})
await new Promise(done=>server.listen(0,'127.0.0.1',done))
const url=`http://127.0.0.1:${server.address().port}/soundings/tranquility/`
const data=JSON.parse(readFileSync(join(site,'tranquility/tranquility.json'))),tapes=JSON.parse(readFileSync(join(site,'tranquility/tapes.json'))),squares=JSON.parse(readFileSync(join(site,'tranquility/above.json')))
const faults=[];let where='',checks=0
const ok=(good,what)=>{checks++;if(!good){faults.push(where+': '+what);console.log('  WRONG',what)}}
const near=(a,b,far)=>Math.abs(a-b)<=far

const browser=await chromium.launch()
// 'spoilt': a file that arrives broken. Then the browser may complain, and the page must not.
async function visit(name,{spoilt,...options},steps,hash=''){
  where=name;console.log(name)
  const context=await browser.newContext({permissions:['clipboard-read','clipboard-write'],...options}),page=await context.newPage(),asked=[]
  page.on('console',m=>{if(!spoilt&&['error','warning'].includes(m.type()))ok(false,`${m.type()} in the console: ${m.text()}`)})
  page.on('pageerror',e=>spoilt||ok(false,'an exception: '+e.message))
  // Nothing leaves the site. What would is written down.
  await context.route(u=>!u.href.startsWith(url.replace('tranquility/','')),r=>{asked.push(r.request().url());return r.abort()})
  if(spoilt)await context.route('**/tranquility/'+spoilt,r=>r.fulfill({body:'const a=',contentType:TYPES[extname(spoilt)]}))
  page.on('request',r=>asked.push(r.url()))
  try{await page.goto(url+hash);if(options.javaScriptEnabled!==false&&!spoilt)await page.waitForSelector('html.ready',{timeout:8000});await steps(page,asked)}
  catch(e){ok(false,e.message.split('\n')[0])}
  if(shots)await page.screenshot({path:join(shots,name.replaceAll(' ','-')+'.png')})
  await context.close()
}
const now=page=>page.$eval('#clock',e=>e.textContent).then(parse)
const door=page=>page.$eval('#door',e=>new URL(e.href).hash).then(carried)
const view=page=>page.$eval('#map',e=>{const g=e.querySelector('#ground').style.transform.match(/-?[\d.]+/g).map(Number),b=e.getBoundingClientRect();return {left:b.left,top:b.top,x:g[0],y:g[1],k:g[2]}})
const pixel=(v,x,z)=>[v.left+v.x+x*v.k,v.top+v.y+z*v.k]
const metre=(v,px,py)=>[(px-v.left-v.x)/v.k,(py-v.top-v.y)/v.k]
const free=page=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)

for(const [name,width,height,touch] of [['a phone',360,640,true],['a desk',1440,900,false],['a wide wall',2560,1300,false]])await visit(name,{viewport:{width,height},hasTouch:touch,isMobile:touch},async(page,asked)=>{
  ok(await free(page)<=0,'the page is wider than the window')
  ok(asked.every(a=>!a.includes('three')&&!a.includes('tapes.json')&&!a.includes('.mp3')&&!a.includes('above')),'loads what nobody asked for')
  ok(await page.$eval('#map',e=>e.getBoundingClientRect().bottom<=innerHeight+2||e.getBoundingClientRect().height>innerHeight*.4),'the chart is not in the first view')
  // Time, by hand.
  const box=await page.locator('#time').boundingBox(),at=f=>[box.x+15+(box.width-30)*f,box.y+60]
  const press=async([x,y])=>touch?page.touchscreen.tap(x,y):page.mouse.click(x,y)
  await page.locator('#time').scrollIntoViewIfNeeded()
  const men=()=>page.$$eval('#men>g',l=>l.map(g=>g.getAttribute('transform'))),dark=()=>page.$eval('#shadow',e=>e.getAttribute('d'))
  const [t0,men0,dark0]=[await now(page),await men(),await dark()]
  const again=await page.locator('#time').boundingBox(),y=again.y+60;await press([at(.4)[0],y]);await page.waitForTimeout(120)
  const t1=await now(page);ok(near(t1,data.from+.4*(data.to-data.from),200),'the ruler leads to '+clock(t1));ok(t1!==t0,'the time does not turn')
  ok((await men())[0]!==men0[0]&&await dark()!==dark0,'nobody walks and no shadow moves')
  if(!touch){
    await page.mouse.move(at(.4)[0],y);await page.mouse.down();await page.mouse.move(at(.7)[0],y,{steps:9});await page.mouse.up();await page.waitForTimeout(60)
    ok(near(await now(page),data.from+.7*(data.to-data.from),200),'the ruler does not follow the hand')
  }
  // And with the keys.
  await page.focus('#time');const t2=await now(page);await page.keyboard.press('ArrowRight');ok(near(await now(page),t2+10,1),'an arrow is not ten seconds')
  await page.keyboard.press('PageDown');const next=data.events.find(e=>e.t>t2+10.5);ok(!next||near(await now(page),next.t,1),'Page Down does not lead to the next moment')
  ok(await page.$eval('#time',e=>e.getAttribute('aria-valuetext'))===await page.$eval('#clock',e=>e.textContent),'the ruler tells a listener another time')
  await page.waitForTimeout(1000);ok((await page.$eval('#live',e=>e.textContent)).includes('Aldrin'),'nothing is said aloud after a turn of the time')
  // A photograph on the chart, with its own way in: at the end of the walk, the one that lies most by itself.
  await page.evaluate(()=>{const r=document.querySelector('#time');r.value=r.max;r.dispatchEvent(new Event('input'));document.querySelector('#shut').click()});await page.waitForTimeout(600)
  await page.locator('#stage').scrollIntoViewIfNeeded();const w=await view(page),room=await page.$eval('#stage',e=>{const r=e.getBoundingClientRect();return [r.left+30,r.top+40,r.right-90,r.bottom-70]})
  const slice=c=>pixel(w,c.east,c.south).map((p,i)=>p+(i?-1:1)*8*(i?Math.cos:Math.sin)(c.heading*Math.PI/180)),apart=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
  const alone=c=>Math.min(...data.cameras.filter(o=>o!==c).map(o=>apart(slice(o),slice(c))),...data.things.map(o=>apart(pixel(w,o.east,o.south),slice(c))),...Object.values(data.paths).map(l=>apart(pixel(w,l.at(-1).east,l.at(-1).south),slice(c))))
  const shot=data.cameras.filter(c=>{const [x,y]=slice(c);return x>room[0]&&x<room[2]&&y>room[1]&&y<room[3]}).sort((a,b)=>alone(b)-alone(a))[0]
  await press(slice(shot));await page.waitForTimeout(900);const chose=await page.$eval('#name',e=>e.textContent)
  ok(chose===shot.id.toUpperCase(),`a press on ${shot.id} chose ${chose}`);ok(asked.some(a=>a.endsWith(`record-${shot.id}.jpg`)),'the photograph was not loaded')
  ok(near(await now(page),Math.max(data.from,shot.t),1),'the clock does not stand at the second of the photograph')
  ok(await page.$eval('#door',e=>e.href)===await page.$eval(`#${shot.id} a`,a=>a.href),'the door of the photograph is not the one in the list')
  ok(await page.$eval('#picture',e=>e.complete&&e.naturalWidth>1000&&!!e.alt),'the photograph is not shown')
  // Any place, any direction.
  await page.evaluate(()=>document.querySelector('#shut').click());await page.waitForTimeout(500);ok(await page.$eval('#chosen',e=>e.hidden),'what was put away is still there')
  const u=await view(page),spot=metre(u,u.left+(touch?120:300),u.top+(touch?170:260)),[px,py]=pixel(u,...spot),men1=Object.values(data.paths).map(l=>whereabouts(l,t2))
  if(touch)await page.touchscreen.tap(px,py)
  else{await page.mouse.move(px,py);await page.mouse.down();await page.mouse.move(px+60,py-60,{steps:6});await page.mouse.up()}
  await page.waitForTimeout(150);const link=await door(page),p=unpack(link.photo,()=>0),t3=await now(page)
  if((await page.$eval('#name',e=>e.textContent)).startsWith('Your')){
    ok(link.from==='plan'&&Math.hypot(p.position[0]-spot[0],p.position[2]-spot[1])<1.5,`the door leads to ${p.position} and not to ${spot}`);ok(near(p.t,t3,.6),'the door leads to another second')
    ok(near(p.position[1],1.64,.001),'the eye is not at its height')
    if(!touch){const h=(Math.atan2(2*(p.quaternion[1]*p.quaternion[3]),1-2*p.quaternion[1]**2)*-180/Math.PI+360)%360;ok(near(h,45,4),'the visitor looks to '+h)}
  }else ok(touch,'a press on free ground chose '+await page.$eval('#name',e=>e.textContent))
  await page.evaluate(()=>document.querySelector('#copy').click());await page.waitForTimeout(150)
  ok(await page.evaluate(()=>navigator.clipboard.readText())===await page.$eval('#door',e=>e.href),'the copied link is another one');ok((await page.$eval('#copy',e=>e.textContent))==='Copied','nobody says that the link was copied')
  // Closer. What is chosen keeps its place on the glass.
  await page.waitForTimeout(400);const v0=await view(page);await page.evaluate(()=>document.querySelector('#closer').click());await page.waitForTimeout(500);const v1=await view(page),k1=v1.k;ok(k1>v0.k*1.4,'the chart does not come closer')
  if(p){const [a,b]=[v0,v1].map(v=>pixel(v,p.position[0],p.position[2]));ok(apart(a,b)<2,`what was chosen slips away by ${apart(a,b).toFixed()} pixels`)}
  if(!touch){
    const b=await page.locator('#stage').boundingBox();await page.mouse.move(b.x+200,b.y+200);await page.waitForTimeout(400);const a=metre(await view(page),b.x+200,b.y+200);await page.mouse.wheel(0,-240);await page.waitForTimeout(200)
    const c=await view(page),d=metre(c,b.x+200,b.y+200);ok(c.k>k1*1.1,'the wheel does nothing');ok(Math.hypot(a[0]-d[0],a[1]-d[1])<.05,'the ground slips away under the wheel')
  }
  // Time that runs by itself.
  await page.evaluate(()=>document.querySelector('.shut').click());const t4=await now(page);await page.click('#play');await page.waitForTimeout(1500);await page.click('#play');const t5=await now(page)
  ok(t5-t4>40&&t5-t4<240||t5>=data.to-1,`in a second and a half ${t5-t4} seconds went by`);await page.waitForTimeout(200);ok(await now(page)===t5,'time does not stop')
  // A time in the list sets the chart.
  const e=data.events[12];await page.evaluate(id=>{document.getElementById(id).closest('details').open=true},`t-${e.t}`);await page.click(`#t-${e.t} .time`);await page.waitForTimeout(120);ok(near(await now(page),e.t,1),'a time in the list does not turn the clock');ok(await free(page)<=0,'the page has become wider than the window')
  await page.waitForTimeout(600);ok((await page.evaluate(()=>location.hash)).includes('at='+clock(e.t)),'the address does not keep the second')
})
await visit('the tape of a minute',{viewport:{width:1280,height:800}},async(page,asked)=>{
  // A stretch whose cuts are all on the site itself: the archive is somewhere else.
  const rows=tapes.stretches.map(([title,desk,segment,shift,seconds,cuts])=>({title,seconds,at:segment+cuts[0]/16000+shift,ids:cuts.map(n=>`radio-${desk.slice(2).replace('.','-')}-${segment}-${n}`)}))
  const s=rows.filter(s=>s.ids.every(id=>tapes.cuts[id][4])).sort((a,b)=>b.seconds-a.seconds)[0]
  if(!s)return console.log('  no stretch lies on the site itself')
  await page.evaluate(t=>{const r=document.querySelector('#time');r.value=t;r.dispatchEvent(new Event('input'))},Math.floor(s.at-1));await page.click('#hear');await page.waitForTimeout(2600)
  ok(asked.some(a=>a.endsWith('.mp3')),'no tape was loaded');ok(await page.$eval('#hear',e=>e.getAttribute('aria-pressed'))==='true','the tape does not run');ok(near(await now(page),s.at+1.4,2.6),'the clock does not follow the tape')
  ok(/desk HR/.test(await page.$eval('#tape',e=>e.textContent)),'the tape has no label');await page.click('#hear');ok(await page.$eval('#hear',e=>e.getAttribute('aria-pressed'))==='false','the tape does not stop')
  // Where nothing was kept, nothing is played.
  const silent=data.radio[0].until+400;await page.evaluate(t=>{const r=document.querySelector('#time');r.value=t;r.dispatchEvent(new Event('input'))},silent);await page.waitForTimeout(300)
  ok(await page.$eval('#hear',e=>e.disabled),'a minute without tape can be played');ok(/No tape/.test(await page.$eval('#tape',e=>e.textContent)),'nobody says that no tape was kept')
})
await visit('a link that was sent',{viewport:{width:1280,height:800}},async page=>{
  ok(near(await now(page),parse('110:12:00'),1),'the link opens at another second');const {photo}=await door(page),p=unpack(photo,()=>0);ok(near(p.position[0],-14,.02)&&near(p.position[2],-3,.02)&&near(p.t,parse('110:12:00'),1),'the link opens at another place')
},'#at=110:12:00&spot=-14,-3,95')
await visit('two kinds of doors',{viewport:{width:1280,height:800}},async page=>{
  // Behind one hangs the crew's photograph, behind the other the museum's own picture of the same view.
  const ways=await page.$$eval('#walk li[id^="as11-"]',l=>l.map(e=>[e.id,e.querySelector('a').href]));ok(ways.length===data.cameras.length,'photographs are missing in the list')
  for(const own of [true,false]){
    const [id,href]=ways.find(([,href])=>href.includes('#photo=')===own)??[];if(!id)continue
    await page.evaluate(id=>{location.hash='#photo='+id},id);await page.waitForTimeout(150);const [name,says,way]=await page.evaluate(()=>[document.querySelector('#name').textContent,document.querySelector('#facts').textContent,document.querySelector('#door').href])
    ok(name===id.toUpperCase()&&way===href,`${id} is chosen and ${name} is shown, with the door ${way}`);ok(says.includes('the museum’s own picture')===own,`of the door ${way} the page says: ${says}`)
  }
  // Whoever looks at a photograph closely reads there how well its place is known. On a phone it stands nowhere else.
  await page.waitForSelector('#print:not([hidden])');await page.click('#print');ok(/Taken by .+ good to /.test(await page.$eval('#larger[open] p',e=>e.textContent)),'the large photograph does not say who took it, or how sure its place is')
  await page.keyboard.press('Escape');ok(await page.evaluate(()=>!document.querySelector('#larger').open&&document.activeElement.id==='print'),'Escape does not lead back from the large photograph')
})
await visit('the words on the keys',{viewport:{width:1280,height:800}},async page=>{
  const spills=()=>[...document.querySelectorAll('button,.door,select')].filter(b=>b.getClientRects().length).filter(b=>{
    const words=document.createRange(),a=b.getBoundingClientRect();words.selectNodeContents(b);const c=words.getBoundingClientRect();return c.width&&Math.max(a.left-c.left,c.right-a.right,a.top-c.top,c.bottom-a.bottom)>.5
  }).map(b=>b.id||b.textContent.trim())
  for(const [width,height] of [[320,568],[360,640],[600,900],[640,360],[844,390],[1021,768],[1024,768],[1180,820],[1366,768],[1920,1080]]){
    await page.setViewportSize({width,height});await page.waitForTimeout(150);const out=await page.evaluate(spills);ok(!out.length,`in a window of ${width} pixels the words run out of ${out}`);ok(await free(page)<=0,`the page is wider than a window of ${width} pixels`)
  }
})
// The crew's photographs on the ground. 'lies': how far, in pixels, the picture lies from where the chart has its metres.
const shape=page=>page.$eval('#shape',e=>JSON.parse(e.textContent).flat),real=page=>page.waitForSelector('html.real .bed img',{state:'attached',timeout:8000})
const lies=async(page,part='whole')=>{
  const {file,box:[a,b,c,d]}=(await shape(page))[part],v=await view(page),p=await page.$eval(`.bed img[src$="/${file}"]`,e=>{const b=e.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom]})
  return Math.max(...[...pixel(v,a,b),...pixel(v,c,d)].map((n,i)=>Math.abs(n-p[i])))
}
await visit('the real ground',{viewport:{width:1280,height:800}},async(page,asked)=>{
  const {whole,near:fine}=await shape(page),times=file=>asked.filter(a=>a.endsWith('/'+file)).length,seen=s=>page.isVisible(s),pressed=()=>page.$eval('#real',e=>e.getAttribute('aria-pressed')),live=()=>page.$eval('#live',e=>e.textContent)
  ok(await seen('#shadow')&&await pressed()==='false'&&!await seen('#plate')&&!await page.$('.bed'),'the photographs lie on the ground before anybody asks for them')
  // Asked for with the keys alone.
  await page.focus('#hand');await page.keyboard.press('Tab');ok(await page.evaluate(()=>document.activeElement.id)==='real','the switch does not follow the other keys');await page.keyboard.press('Space');await real(page);await page.waitForTimeout(900)
  ok(await pressed()==='true'&&times(whole.file)===1&&!times(fine.file)&&!times('above.json'),`loaded for the first look: ${asked.filter(a=>a.includes('above'))}`)
  ok(await lies(page)<1,`the photographs lie ${await lies(page)} pixels from their place`);ok(!await seen('#shadow')&&!await seen('#flag-shadow'),'drawn shadows lie on the real ones')
  const says=await page.$eval('#plate',e=>e.textContent);ok(await seen('#plate')&&/\d{3}:\d\d to \d{3}:\d\d/.test(says)&&(await live()).includes(says.match(/\d{3}:\d\d to \d{3}:\d\d/)?.[0]),`the hours of the photographs are not said: ${says} ${await live()}`)
  ok((await page.evaluate(()=>location.hash)).includes('&ground=real'),'the address does not keep the real ground')
  // The time turns as before, and the ground moves along with the chart.
  const t=await now(page);await page.focus('#time');await page.keyboard.press('ArrowRight');ok(near(await now(page),t+10,1),'the time does not turn on the real ground')
  await page.focus('#stage');await page.keyboard.press('ArrowLeft');await page.keyboard.press('+');await page.waitForTimeout(1000);ok(await lies(page)<1,`a moved chart leaves the photographs ${await lies(page)} pixels behind`)
  // While the scale changes the sheet is only stretched. At rest it is printed anew, point for point.
  ok(!(await page.$eval('.bed>div',e=>e.style.transform)).includes('scale'),'a chart at rest shows a stretched picture')
  // Any spot: which photograph shows it best. That photograph is a way in like all the others.
  const v=await view(page),box=await page.locator('#stage').boundingBox(),spots=[]
  for(let x=-14;x<20;x+=.75)for(let z=-9;z<14;z+=.75){
    const [px,py]=pixel(v,x,z),clear=[...data.cameras,...data.things,...Object.values(data.paths).flat()].every(o=>Math.hypot(o.east-x,o.south-z)*v.k>26)
    if(clear&&px>box.x+130&&px<box.x+box.width-200&&py>box.y+60&&py<box.y+box.height-120&&best(squares,x,z))spots.push([px,py])
  }
  ok(spots.length>20,`only ${spots.length} free spots`);await page.mouse.click(...spots[Math.floor(spots.length/2)]);await page.waitForSelector('#best:not([hidden])',{timeout:4000}).catch(()=>{})
  const {photo}=await door(page),[x,,z]=unpack(photo,()=>0).position,found=best(squares,x,z),told=await page.$eval('#best',e=>e.textContent),size=found.fine<100?found.fine+' mm':found.fine/10+' cm'
  ok(await seen('#best')&&told.includes(`Photograph ${found.id.slice(-4)} shows this spot best`)&&told.includes(size),`at ${x}, ${z} the page says “${told}” and not ${found.id}, ${size}`);ok(times('above.json')===1,'the table was loaded '+times('above.json')+' times')
  await page.waitForTimeout(500);ok((await live()).includes(told),'nobody hears which photograph shows the spot best: '+await live())
  await page.click('#best button');await page.waitForTimeout(500);ok(await page.$eval('#name',e=>e.textContent)===found.id.toUpperCase()&&!await seen('#best'),'the photograph that shows it best is not chosen')
  ok(await page.$eval('#door',e=>e.href)===await page.$eval(`#${found.id} a`,a=>a.href)&&await page.evaluate(()=>document.activeElement.id)==='door','its way in is another one')
  // The finer picture comes when somebody is close enough to see it, and only once.
  await page.click('#near');await page.waitForTimeout(500);while((await view(page)).k<whole.perMetre*2){ok(!times(fine.file)||(await view(page)).k>whole.perMetre*1.4,'the finer picture came too early');await page.click('#closer');await page.waitForTimeout(450)}
  await page.waitForSelector(`.bed img[src$="/${fine.file}"]`,{timeout:8000}).catch(()=>{});ok(times(fine.file)===1,`the finer picture was loaded ${times(fine.file)} times`);ok(await lies(page,'near')<1,'the finer picture lies somewhere else')
  // Off again, and on again, without a second load.
  await page.click('#real');await page.waitForTimeout(500);ok(await seen('#shadow')&&!await page.$('.bed')&&!await seen('#plate')&&!(await page.evaluate(()=>location.hash)).includes('ground')&&/drawn/.test(await live()),'the drawn ground does not come back')
  await page.evaluate(()=>{location.hash='#ground=real'});await real(page);ok(await pressed()==='true'&&times(whole.file)===1&&times(fine.file)===1,'an address on an open page does not lay them again, or loads them twice')
})
await visit('real ground that does not come',{viewport:{width:1280,height:800},spoilt:'above.webp'},async page=>{
  await page.waitForSelector('html.ready');await page.click('#real');await page.waitForSelector('#coming button',{timeout:8000}).catch(()=>{})
  const says=await page.$eval('#coming',e=>e.textContent);ok(/did not come through/.test(says)&&await page.isVisible('#coming button'),'a file that does not arrive leaves the page silent: '+says);ok(await page.isVisible('#shadow'),'the drawn ground went away and nothing came')
  await page.context().unroute('**/tranquility/above.webp');await page.click('#coming button');await real(page);ok(await lies(page)<1&&!await page.isVisible('#coming'),'nobody can ask a second time')
})
await visit('real ground that takes its time',{viewport:{width:390,height:664},hasTouch:true,isMobile:true},async page=>{
  let let_go;const wait=new Promise(done=>{let_go=done});await page.route('**/tranquility/above.webp',async r=>{await wait;await r.continue()})
  await page.tap('#real');await page.waitForTimeout(400);ok(/on their way/.test(await page.$eval('#coming',e=>e.textContent))&&await page.isVisible('#coming'),'nobody says that something is on its way')
  // Nothing waits for it: not the time, not the chart, and not a reader who has changed his mind.
  const t=await now(page),v=await view(page);await page.evaluate(()=>{const r=document.querySelector('#time');r.value=+r.value+600;r.dispatchEvent(new Event('input'));document.querySelector('#closer').click()});await page.waitForTimeout(500)
  ok(near(await now(page),t+600,1)&&(await view(page)).k>v.k*1.4,'the page waits for the photographs');await page.tap('#real');let_go();await page.waitForTimeout(700);ok(!await page.$('html.real')&&!await page.isVisible('#coming')&&!await page.isVisible('#plate'),'photographs come that nobody wants any more')
})
// What lies on the glass of a small chart: the switch, its words, the keys, the signs at the edge and the card. None lies on another.
for(const [width,height] of [[390,664],[360,560],[320,568],[640,360],[844,390]])await visit(`real ground on a phone, ${width}`,{viewport:{width,height},hasTouch:true,isMobile:true},async page=>{
  await real(page);await page.waitForSelector('#best:not([hidden])',{timeout:4000}).catch(()=>{});await page.waitForTimeout(300);ok(await page.isVisible('#best'),'nobody says which photograph shows the spot best')
  const over=()=>page.evaluate(()=>{
    const glass=document.querySelector('#stage').getBoundingClientRect(),card=document.querySelector('#chosen').getBoundingClientRect(),low=card.height&&card.left<glass.right-9?Math.min(glass.bottom,card.top):glass.bottom,boxes=['.zoom button','#plate','#rim .north','#rim .light','#rim .bar','#rim .numbers text','#men .name','#rim .off text','#you .spot text','.names text'].flatMap(s=>[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility==='visible'&&!e.classList.contains('waits')).map(e=>{const b=e.getBoundingClientRect(),d=e.localName==='text'?b.height*.18:0;return {name:e.id||e.textContent.slice(0,20)||s,l:b.left,r:b.right,t:b.top+d,b:b.bottom-d}})).filter(b=>b.r>glass.left+3&&b.l<glass.right-3&&b.b>glass.top+3&&b.t<low-3)
    return boxes.flatMap((a,i)=>boxes.slice(i+1).filter(b=>Math.min(a.r,b.r)-Math.max(a.l,b.l)>1.5&&Math.min(a.b,b.b)-Math.max(a.t,b.t)>1.5).map(b=>`${a.name} over ${b.name}`))
  })
  ok(await free(page)<=0,'the page is wider than the window');let lost=await over();ok(!lost.length,'with a spot: '+lost);await page.evaluate(()=>document.querySelector('#shut').click());await page.waitForTimeout(500);lost=await over();ok(!lost.length,'with nothing chosen: '+lost)
  ok(await lies(page)<1,`the photographs lie ${await lies(page)} pixels from their place`)
},'#at=110:42:33&spot=-9,4,65&ground=real')
// The chart of a phone, as it opens and closer. Every five minutes of the walk nothing lies over the names of the two men.
await visit('names on a small chart',{viewport:{width:360,height:640},hasTouch:true,isMobile:true},async page=>{
  await page.evaluate(()=>document.querySelector('#shut').click())
  for(const closer of [0,1,2]){
    if(closer){await page.evaluate(()=>document.querySelector('#closer').click());await page.waitForTimeout(500)}
    const [men,over]=await page.evaluate(()=>{
      const time=document.querySelector('#time'),glass=document.querySelector('#stage').getBoundingClientRect(),over=[];let men=0
      const words=s=>[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length&&!e.classList.contains('waits')).map(e=>{const b=e.getBoundingClientRect(),d=b.height*.18;return {text:e.textContent,l:b.left,r:b.right,t:b.top+d,b:b.bottom-d}}).filter(b=>b.r>glass.left+3&&b.l<glass.right-3&&b.b>glass.top+3&&b.t<glass.bottom-3)
      for(let t=+time.min;t<=+time.max;t+=300){
        time.value=t;time.dispatchEvent(new Event('input'));const names=words('#men .name,#rim .off text'),all=[...names,...words('#rim .numbers text,#rim .light text,#rim .north text,.names text')];men+=names.length
        names.forEach((a,i)=>all.slice(i+1).forEach(b=>{if(Math.min(a.r,b.r)-Math.max(a.l,b.l)>1.5&&Math.min(a.b,b.b)-Math.max(a.t,b.t)>1.5)over.push(`${a.text} over ${b.text} at ${t}`)}))
      }
      return [men,over]
    })
    ok(men===62,`${men} names of the two men are on the chart in 31 views`);ok(!over.length,`${closer} steps closer: ${over.slice(0,4).join(', ')}`)
  }
})
await visit('what nobody expects',{viewport:{width:1280,height:800}},async page=>{
  await page.route('**/soundings/museum/',r=>r.fulfill({body:'<title>The museum</title>',contentType:TYPES['.html']}))
  const open=async hash=>{await page.goto('about:blank');await page.goto(url+hash);await page.waitForSelector('html.ready',{timeout:8000})},line=()=>page.$eval('#line',e=>e.textContent)
  // Links that were typed wrong. Whatever they say, the page shows a second of the walk and a door that can be read.
  for(const hash of ['#at=999:99:99','#at=soon','#spot=a,b,90','#spot=,,','#spot=1e9,0,0','#photo=x','#thing=__proto__','#beside=toString','#%']){
    await open(hash);const t=await now(page),{photo,frame}=await door(page);ok(t>=data.from&&t<=data.to,`${hash} leads to ${clock(t)}`)
    ok(frame||unpack(photo,()=>0),hash+' leaves a door that leads nowhere');ok(!/NaN|undefined|Infinity/.test(await page.$eval('.sheet',e=>e.innerHTML)),hash+' puts nonsense on the page')
  }
  // Whoever walks in at once and comes back finds everything as it was.
  await open('#at=109:30:00');const b=await page.locator('#stage').boundingBox();await page.mouse.click(b.x+b.width*.4,b.y+b.height*.7);const was=clock(await now(page))+' '+await line()
  await page.click('#door');await page.waitForURL('**/museum/**');await page.goBack();await page.waitForSelector('html.ready');const is=clock(await now(page))+' '+await line();ok(is===was,`Back leads to ${is} and not to ${was}`)
  // An address that is typed while the page is open.
  await page.evaluate(()=>{location.hash='#at=110:00:00'});await page.waitForTimeout(100);ok(near(await now(page),parse('110:00:00'),1)&&await page.$eval('#chosen',e=>e.hidden),'a new second in the address keeps the old place')
  // A window that changes its size while the time runs.
  await page.click('#play');for(const [width,height] of [[900,700],[360,640],[320,480],[1280,800]]){await page.setViewportSize({width,height});await page.waitForTimeout(200);ok(await free(page)<=0,`while the time runs, the page is wider than a window of ${width} pixels`)}
  ok(await page.$eval('#play',e=>e.getAttribute('aria-pressed'))==='true','the time stopped with the size of the window');await page.click('#play')
})
await visit('fingers',{viewport:{width:360,height:640},hasTouch:true,isMobile:true},async page=>{
  const cdp=await page.context().newCDPSession(page),touch=(type,...l)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:l.map(([x,y],id)=>({x,y,id}))}),name=()=>page.$eval('#name',e=>e.textContent)
  const b=await page.locator('#stage').boundingBox(),x=b.x+b.width/2,y=b.y+b.height*.35,v0=await view(page),first=await name()
  // Two of them draw the chart closer. A third one that comes down as well chooses nothing.
  await touch('touchStart',[x-30,y]);await touch('touchStart',[x-30,y],[x+30,y]);await touch('touchStart',[x-30,y],[x+30,y],[x,y+50])
  for(let i=1;i<=6;i++)await touch('touchMove',[x-30-i*8,y],[x+30+i*8,y],[x,y+50+i*2]);await touch('touchEnd');await page.waitForTimeout(150)
  const v1=await view(page);ok(v1.k>v0.k*2,`two fingers bring the chart from ${v0.k} to ${v1.k}`);ok(await name()===first,'a third finger chose '+await name())
  // One thumb moves it to every side once 'Move' is pressed, and still chooses.
  await page.tap('#hand');const v2=await view(page);await touch('touchStart',[x,y]);for(let i=1;i<=8;i++)await touch('touchMove',[x+i*5,y+i*9]);await touch('touchEnd');await page.waitForTimeout(150);const v3=await view(page)
  ok(near(v3.x-v2.x,40,11)&&near(v3.y-v2.y,72,11),`a thumb that went 40 and 72 pixels moved the chart by ${Math.round(v3.x-v2.x)} and ${Math.round(v3.y-v2.y)}`);ok(await page.evaluate(()=>scrollY)===0,'the page went along with the chart')
  await page.evaluate(()=>document.querySelector('#shut').click());await page.touchscreen.tap(x+40,y+10);await page.waitForTimeout(150);ok(!await page.$eval('#chosen',e=>e.hidden),'a tap chooses nothing any more')
})
// The chart, the clock, the way in and the ruler are one view when the phone lies on its side.
for(const [width,height] of [[640,360],[844,390]])await visit(`a phone on its side, ${width}`,{viewport:{width,height},hasTouch:true,isMobile:true},async page=>{
  const box=s=>page.locator(s).boundingBox();await page.locator('.sheet').evaluate(e=>e.scrollIntoView())
  const [chart,chosen,ruler,clock]=await Promise.all(['#stage','#chosen','#ruler','#clock'].map(box));ok(await free(page)<=0,'the page is wider than the window')
  ok(clock.y>=0&&ruler.y+ruler.height<=height+1,`the ruler ends ${Math.round(ruler.y+ruler.height-height)} pixels below the glass`);ok(chart.height>200&&chosen.x>=chart.x+chart.width-1&&chosen.y+chosen.height<=ruler.y+1,'the way in lies over the chart or the ruler')
})
const printed=async page=>{
  await page.waitForTimeout(500);const b=await page.locator('.stage').boundingBox();ok(b.width>300&&b.height>300,`of the printed chart ${Math.round(b.width)} by ${Math.round(b.height)} pixels can be seen`)
  ok(await page.isVisible('#map')&&await page.isVisible('#walk')&&await page.isVisible('#door')&&await page.isVisible('#aldrin'),'the chart, the list, a man or the door is missing');ok(!await page.isVisible('#play')&&!await page.isVisible('#time')&&!await page.isVisible('#hear')&&!await page.isVisible('#real'),'keys that do nothing are shown')
  ok(!await page.locator('.flat:visible').count()&&!await page.isVisible('#plate'),'the page explains photographs on the ground, and nobody can lay them there')
  // Nobody can choose here, so every photograph has a link of its own. Only without any script the first one is on the page as well.
  const [see]=await page.$$eval('.ten[open] .bare',l=>l.filter(e=>e.getClientRects().length).map(e=>e.href)),r=see&&await page.request.get(see);ok(r?.ok()&&/^image/.test(r.headers()['content-type']),`the photograph behind ${see} cannot be seen`)
  return page
}
const bare=async page=>{await printed(page);ok(await page.locator('noscript img').evaluate(async e=>{await e.decode().catch(()=>{});return e.naturalWidth>1000&&e.getBoundingClientRect().width>120}),'the first photograph is not on the page')}
await visit('without its script',{viewport:{width:1280,height:800},javaScriptEnabled:false},bare)
await visit('without its script on a phone',{viewport:{width:360,height:640},javaScriptEnabled:false,hasTouch:true,isMobile:true},bare)
await visit('a script that the browser cannot read',{viewport:{width:1280,height:800},spoilt:'plan.js'},printed)
await visit('numbers that do not arrive',{viewport:{width:1280,height:800},spoilt:'tranquility.json'},printed)
await visit('with less motion',{viewport:{width:1280,height:800},reducedMotion:'reduce'},async page=>{
  const a=await now(page);await page.click('#play');await page.waitForTimeout(2300);await page.click('#play');const b=await now(page);ok((b-a)%60===0&&b-a>=60&&b-a<=180,`time went on by ${b-a} seconds and not by whole minutes`)
  await page.click('#real');await real(page);ok(await page.$eval('.bed img',e=>getComputedStyle(e).animationName)==='none','the photographs fade in for somebody who wants no motion')
})
await visit('colours of the reader',{viewport:{width:1280,height:800},forcedColors:'active',colorScheme:'dark'},async page=>{
  await real(page);const [ink,paper,halo]=await page.evaluate(()=>[['#men .name','fill'],['#plate','backgroundColor'],['#men .name','stroke']].map(([s,p])=>getComputedStyle(document.querySelector(s))[p]))
  const light=c=>{const [r,g,b]=c.match(/[\d.]+/g).map(v=>v/255);return .3*r+.6*g+.1*b};ok(Math.abs(light(ink)-light(halo))>.6&&Math.abs(light(ink)-light(paper))>.6,`names in ${ink} with ${halo} around them, on ${paper}`)
  ok(await page.$eval('.bed span',e=>getComputedStyle(e).mixBlendMode)==='normal','the photographs are multiplied with a black sheet')
},'#at=110:42:33&ground=real')
await visit('on paper',{viewport:{width:1280,height:800}},async page=>{
  for(const format of ['Letter','A4']){
    const pdf=await page.pdf({format,landscape:true,...(shots?{path:join(shots,`on-paper-${format}.pdf`)}:{})}),pages=pdf.toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g)?.length
    ok(pages===1,`the map takes ${pages} sheets of ${format}`)
  }
  await page.emulateMedia({media:'print'});ok(!await page.locator('.if-real:visible').count()&&await page.isVisible('.fixed .light'),'the sheet names photographs that are not on it')
})
await visit('on paper with the real ground',{viewport:{width:1280,height:800}},async page=>{
  await real(page);await page.waitForTimeout(800);const pdf=await page.pdf({format:'A4',landscape:true,...(shots?{path:join(shots,'on-paper-real.pdf')}:{})}),text=pdf.toString('latin1');ok(text.match(/\/Type\s*\/Page\b(?!s)/g)?.length===1,'the map with the real ground takes more than one sheet')
  // The picture lies on the printed chart where its metres are.
  await page.emulateMedia({media:'print'});const {box:[a,b,c,d]}=(await shape(page)).whole,far=await page.evaluate(box=>{
    const m=document.querySelector('#ground').getScreenCTM(),r=document.querySelector('.bed img').getBoundingClientRect(),[a,b,c,d]=box;return Math.max(...[m.a*a+m.e-r.left,m.d*b+m.f-r.top,m.a*c+m.e-r.right,m.d*d+m.f-r.bottom].map(Math.abs))
  },[a,b,c,d]);ok(far<2,`on paper the photographs lie ${far} pixels from their place`);ok(await page.isVisible('.legend .if-real')&&!await page.isVisible('#plate'),'the sheet does not say when the ground was photographed')
  const bare=await page.evaluate(()=>['.fixed .north','.fixed .light'].filter(s=>{const a=document.querySelector(s).getBoundingClientRect();return ![...document.querySelectorAll('.fixed .back')].map(b=>b.getBoundingClientRect()).some(b=>b.left<=a.left&&b.right>=a.right&&b.top<=a.top&&b.bottom>=a.bottom)}));ok(!bare.length,`on paper ${bare} stands on the bare ground of the photographs`)
},'#at=110:42:33&ground=real')
await browser.close();server.close()
console.log(faults.length?`${faults.length} of ${checks} checks failed`:`${checks} checks, nothing wrong`);process.exitCode=faults.length?1:0
