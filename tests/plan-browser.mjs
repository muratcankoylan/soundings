// A visitor at the plan of Tranquility Base, with a real browser, at three sizes: turns the
// time, chooses a photograph and a place, copies the link, lets time run, hears a tape, lays
// the crew's photographs on the ground, and makes a walk for somebody else.
//
//   node tests/plan-browser.mjs [_site] [--shots folder]
//
// Needs Playwright with Chromium (NODE_PATH may point to it). Every request stays in the
// built site. Exit 1: something went wrong, and the list says what.
import {createServer} from 'node:http'
import {createRequire} from 'node:module'
import {existsSync,readFileSync,statSync} from 'node:fs'
import {extname,join,resolve} from 'node:path'
import {pack,unpack} from '../walk/moon/postcard.js'
import {read as opened,write} from '../walk/moon/tour.js'
import {carried} from '../walk/outside.js'
import {best,clock,parse,whereabouts} from '../site/plan.js'
import {fall,onGround,part} from '../site/plan-laid.js'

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
const WALK={title:'Five places',by:'',stops:[['as11-40-5850','What did he throw down first?'],['as11-40-5875','Who took this picture?'],['as11-40-5903','Look into his visor.'],['as11-40-5921','There is no crater. Why?'],['as11-40-5961','Would you have gone so far?']].map(([at,words])=>({at,words}))}
const faults=[];let where='',checks=0
const ok=(good,what)=>{checks++;if(!good){faults.push(where+': '+what);console.log('  WRONG',what)}}
const near=(a,b,far)=>Math.abs(a-b)<=far

const browser=await chromium.launch()
// 'spoilt': a file that arrives broken. Then the browser may complain, and the page must not.
// 'refused': files that the host refuses once, as GitHub does when too many are asked for.
async function visit(name,{spoilt,refused=[],...options},steps,hash=''){
  where=name;console.log(name)
  const context=await browser.newContext({permissions:['clipboard-read','clipboard-write'],...options}),page=await context.newPage(),asked=[]
  page.on('console',m=>{if(!spoilt&&!refused.length&&['error','warning'].includes(m.type()))ok(false,`${m.type()} in the console: ${m.text()}`)})
  page.on('pageerror',e=>spoilt||ok(false,'an exception: '+e.message))
  // Nothing leaves the site. What would is written down.
  await context.route(u=>!u.href.startsWith(url.replace('tranquility/','')),r=>{asked.push(r.request().url());return r.abort()})
  if(spoilt)await context.route('**/tranquility/'+spoilt+'*',r=>r.fulfill({body:'const a=',contentType:TYPES[extname(spoilt)]}))
  for(const file of refused){let n=0;await context.route('**/'+file+'*',r=>n++?r.continue():r.fulfill({status:503,body:'busy'}))}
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
  ok(asked.every(a=>!a.includes('three')&&!a.includes('tapes.json')&&!a.includes('.mp3')&&!a.includes('above')&&!/plan-walk|prints|tour\.js/.test(a)),'loads what nobody asked for')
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
  ok(await page.evaluate(()=>navigator.clipboard.readText())===(await page.$eval('#door',e=>e.href)).replace('&from=plan',''),'the copied link is another one');ok((await page.$eval('#copy',e=>e.textContent))==='Copied','nobody says that the link was copied')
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
  ok(await page.$eval('#hear',e=>e.disabled),'a minute without tape can be played');const none=await page.$eval('#tape',e=>e.textContent);ok(/The museum has no tape of this minute/.test(none),'nobody says that the museum has no tape: '+none)
  ok(await page.$eval('#tape a',a=>a.href)==='https://apolloinrealtime.org/11/?t='+clock(await now(page)),'the way to other people’s tapes is '+await page.$eval('#tape a',a=>a.href))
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
  await page.context().unroute('**/tranquility/above.webp*');await page.click('#coming button');await real(page);ok(await lies(page)<1&&!await page.isVisible('#coming'),'nobody can ask a second time')
})
await visit('real ground that takes its time',{viewport:{width:390,height:664},hasTouch:true,isMobile:true},async page=>{
  let let_go;const wait=new Promise(done=>{let_go=done});await page.route('**/tranquility/above.webp',async r=>{await wait;await r.continue()})
  await page.tap('#real');await page.waitForTimeout(400);ok(/on their way/.test(await page.$eval('#coming',e=>e.textContent))&&await page.isVisible('#coming'),'nobody says that something is on its way')
  // Nothing waits for it: not the time, not the chart, and not a reader who has changed his mind.
  const t=await now(page),v=await view(page);await page.evaluate(()=>{const r=document.querySelector('#time');r.value=+r.value+600;r.dispatchEvent(new Event('input'));document.querySelector('#closer').click()});await page.waitForTimeout(500)
  ok(near(await now(page),t+600,1)&&(await view(page)).k>v.k*1.4,'the page waits for the photographs');await page.tap('#real');let_go();await page.waitForTimeout(700);ok(!await page.$('html.real')&&!await page.isVisible('#coming')&&!await page.isVisible('#plate'),'photographs come that nobody wants any more')
})
// One photograph, laid flat. Each point of it has to lie where the survey has the ground that it shows.
const lain=async(page,id)=>{
  const {laid}=await page.$eval('#shape',e=>JSON.parse(e.textContent)),shot=data.cameras.find(c=>c.id===id),way=onGround(shot,laid[id]),points=part(shot,laid[id]).filter((p,i)=>i%4===0),v=await view(page)
  const seen=await page.evaluate(points=>{
    const m=new DOMMatrix(getComputedStyle(document.querySelector('.roll img')).transform),r=document.querySelector('.roll').getBoundingClientRect()
    return points.map(([x,y])=>{const q=m.transformPoint(new DOMPoint(x,y));return [r.left+q.x/q.w,r.top+q.y/q.w]})
  },points)
  return Math.max(...points.map((p,i)=>{const [x,y]=pixel(v,...fall(way,...p));return Math.hypot(x-seen[i][0],y-seen[i][1])}))
}
await visit('one photograph laid flat',{viewport:{width:1280,height:800}},async(page,asked)=>{
  const lies=async(id,what)=>{const far=await page.waitForFunction(id=>document.querySelector('.roll img')?.src.includes(id),id,{timeout:8000}).then(()=>page.waitForTimeout(2300)).then(()=>lain(page,id));ok(far<1,`${id}, ${what}, lies ${far} pixels from its place`)}
  const gone=async()=>!await page.$('.roll')&&!(await page.evaluate(()=>location.hash)).includes('laid'),pick=id=>page.evaluate(id=>{const s=document.querySelector('#pick');s.value=id;s.dispatchEvent(new Event('change'))},id)
  ok(await page.isVisible('#unroll')&&!asked.some(a=>a.includes('plan-laid')),'nobody can lay it flat, or its way is loaded before anybody asks')
  await page.focus('#unroll');await page.keyboard.press('Enter');await lies('as11-40-5903','unrolled with the keys')
  ok(await page.$eval('#unroll',e=>e.textContent)==='Take it off the chart'&&(await page.evaluate(()=>location.hash)).endsWith('&laid=flat'),'neither the key nor the address says that it lies there')
  ok(/seen from straight above/.test(await page.$eval('#live',e=>e.textContent))&&/5903, laid flat/.test(await page.$eval('#coming',e=>e.textContent)),'nobody says what lies there')
  for(let i=0;i<40&&(await view(page)).k!==340;i++){await page.click('#closer');await page.waitForTimeout(120)}await page.waitForTimeout(700);ok((await view(page)).k===340&&await lain(page,'as11-40-5903')<1,`close by, at ${(await view(page)).k}, it lies ${await lain(page,'as11-40-5903')} pixels from its place`)
  // On the real ground it lies on top, and its own words stand there.
  await page.click('#real');await real(page);await page.waitForTimeout(400);ok(await page.evaluate(()=>document.querySelector('.bed').nextElementSibling.className==='roll')&&!await page.isVisible('#plate')&&await lain(page,'as11-40-5903')<1,'the real ground hides it')
  await page.click('#real');await page.waitForTimeout(400)
  // The next photograph takes its place. Anything else takes it away, and the chart goes back as far as its lines are good.
  await pick('as11-40-5872');await lies('as11-40-5872','after another one');ok((await page.$$('.roll')).length===1,'two photographs lie there')
  await pick('thing-flag');await page.waitForTimeout(900);ok(await gone()&&!await page.isVisible('#unroll')&&(await view(page)).k<=140,'it stays when something else is chosen')
  await page.evaluate(()=>{location.hash='#photo=as11-40-5874&laid=flat'});await lies('as11-40-5874','from an address on an open page')
  await page.click('#unroll');await page.waitForTimeout(600);ok(await gone(),'nobody can take it off again')
  // A camera that shows no ground from near by has nothing to lay.
  await pick('as11-40-5863');await page.waitForTimeout(300);ok(!await page.isVisible('#unroll'),'the page promises to lay a photograph without ground')
},'#photo=as11-40-5903')
await visit('a photograph laid flat, sent as a link',{viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'},async page=>{
  await page.waitForSelector('.roll img',{timeout:8000});await page.waitForTimeout(300);ok(await lain(page,'as11-40-5901')<1,`it lies ${await lain(page,'as11-40-5901')} pixels from its place`)
  ok(await free(page)<=0,'the page is wider than the window')
  const covered=await page.evaluate(()=>{const [a,b,c]=['#coming','.zoom','#chosen'].map(s=>document.querySelector(s).getBoundingClientRect()),on=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2;return on(a,b)||on(a,c)});ok(!covered,'its words lie on the keys')
},'#photo=as11-40-5901&laid=flat')
await visit('a photograph that does not come',{viewport:{width:1280,height:800},spoilt:'none'},async page=>{
  await page.waitForSelector('html.ready');await page.route('**/record-as11-40-5874.jpg',r=>r.abort());await page.evaluate(()=>{const s=document.querySelector('#pick');s.value='as11-40-5874';s.dispatchEvent(new Event('change'))});await page.click('#unroll');await page.waitForTimeout(700)
  ok(!await page.$('.roll')&&/did not come through/.test(await page.$eval('#live',e=>e.textContent))&&await page.isEnabled('#unroll'),'a lost photograph leaves the page silent')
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
// The chart of a phone and of a laptop, as it opens and closer. Every five minutes of the walk nothing lies over the
// names of the two men, and no number of the edge over a name.
for(const [width,height] of [[360,640],[1366,768]])await visit(`names on a chart, ${width}`,{viewport:{width,height},...width<600&&{hasTouch:true,isMobile:true}},async page=>{
  await page.evaluate(()=>document.querySelector('#shut').click())
  for(const closer of [0,1,2]){
    if(closer){await page.evaluate(()=>document.querySelector('#closer').click());await page.waitForTimeout(500)}
    const [men,over]=await page.evaluate(()=>{
      const time=document.querySelector('#time'),glass=document.querySelector('#stage').getBoundingClientRect(),over=[];let men=0
      const words=s=>[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length&&!e.classList.contains('waits')).map(e=>{const b=e.getBoundingClientRect(),d=b.height*.18;return {text:e.textContent,l:b.left,r:b.right,t:b.top+d,b:b.bottom-d}}).filter(b=>b.r>glass.left+3&&b.l<glass.right-3&&b.b>glass.top+3&&b.t<glass.bottom-3)
      for(let t=+time.min;t<=+time.max;t+=300){
        time.value=t;time.dispatchEvent(new Event('input'));const names=words('#men .name,#rim .off text'),places=words('.names text'),edge=words('#rim .numbers text'),all=[...names,...places,...edge,...words('#rim .light text,#rim .north text')];men+=names.length
        for(const [i,a] of [...names,...places].entries())(i<names.length?all.slice(i+1):edge).forEach(b=>{if(Math.min(a.r,b.r)-Math.max(a.l,b.l)>1.5&&Math.min(a.b,b.b)-Math.max(a.t,b.t)>1.5)over.push(`${a.text} over ${b.text} at ${t}`)})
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
await visit('files that the host refuses once',{viewport:{width:1280,height:800},refused:['plan.js','plan.css','tranquility.json','frame.js','record-as11-40-5874.jpg']},async page=>{
  ok(await page.evaluate(()=>['js','live','ready'].every(c=>document.documentElement.classList.contains(c))),'the page has stayed on paper')
  ok(await page.evaluate(()=>[...document.querySelectorAll('link[rel=stylesheet]')].every(l=>l.sheet?.cssRules.length))&&await page.isVisible('#time')&&await page.isVisible('#play'),'the style or the keys are missing')
  await page.focus('#time');const t=await now(page);await page.keyboard.press('ArrowRight');ok(near(await now(page),t+10,1),'the time does not turn')
  await page.evaluate(()=>{const s=document.querySelector('#pick');s.value='as11-40-5874';s.dispatchEvent(new Event('change'))});await page.waitForSelector('#print:not([hidden])',{timeout:8000});ok(!/did not come/.test(await page.textContent('#facts')),'the photograph is there, and the page says that it is not')
})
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
// A walk for somebody else: up to eight places, a few words for each, all of it in one link. See site/plan-walk.js.
const KEPT='soundings.walk',tale=(n,more={})=>({title:'What is not in the picture?',by:'Ms Brandt',stops:['5850','5875','5903','5921','5961','5949','5963','5970'].slice(0,n).map((id,i)=>({at:'as11-40-'+id,words:'Sentence '+(i+1)})),...more})
const owns=walk=>({storageState:{cookies:[],origins:[{origin:new URL(url).origin,localStorage:[{name:KEPT,value:JSON.stringify(walk)}]}]}}),kept=page=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),KEPT)
const words=page=>page.$$eval('.stop',l=>l.map(e=>(e.querySelector('textarea')?.value??e.querySelector('.words').textContent))),discs=page=>page.$$eval('#numbers text',l=>l.map(e=>e.textContent).join())
const focus=page=>page.evaluate(()=>{const e=document.activeElement;return e.id||e.getAttribute('aria-label')||e.textContent.trim()}),said=async page=>{await page.waitForTimeout(120);return page.$eval('#live',e=>e.textContent)},text=(page,s)=>page.$eval(s,e=>e.innerText.replace(/\s+/g,' ').trim())
const place=page=>door(page).then(d=>d.frame??d.photo),key=(page,name)=>page.getByRole('button',{name,exact:true}).click(),there=(page,hash)=>page.evaluate(h=>{location.hash=h},hash).then(()=>page.waitForTimeout(200))
// A photograph keeps its own second. When the clock leaves it the way in says so, and the place can be had at the time on the clock.
await visit('the clock leaves a photograph',{viewport:{width:1280,height:800}},async page=>{
  const step=data.events.find(e=>e.id==='first-step').t,first=await place(page),shot=data.cameras.find(c=>c.id===first);ok(await text(page,'#door')==='Walk in here →'&&!await page.isVisible('#then'),'at the second of the photograph the way in says '+await text(page,'#door'))
  await page.evaluate(t=>{const r=document.querySelector('#time');r.value=t;r.dispatchEvent(new Event('input'))},step);await page.waitForTimeout(150)
  ok(await text(page,'#door')==='Walk in at '+clock(shot.t).slice(0,-3)&&await place(page)===first&&await text(page,'#then')==='This place at '+clock(step),'at the first step the page says '+await text(page,'#door')+', '+await text(page,'#then'))
  await page.click('#copy');await page.waitForTimeout(150);ok((await text(page,'#sent')).includes('leads to '+clock(shot.t)),'whoever copies the link is not told where it leads: '+await text(page,'#sent'))
  // The moment itself has a way in as well, beside its words.
  ok(await page.$eval('#just a',a=>a.href)===await page.$eval(`#t-${step} .in`,a=>a.href),'the moment on the clock has no way in')
  await page.click('#meanwhile');await page.waitForTimeout(100);const p=unpack(await place(page),()=>0);ok(near(p.t,step,1)&&near(await now(page),step,1)&&Math.hypot(p.position[0]-shot.east,p.position[2]-shot.south)<1.5,`the place at the first step is ${p.position} at ${clock(p.t)}`)
  ok(await text(page,'#door')==='Walk in here →'&&!await page.isVisible('#then')&&await focus(page)==='door','then the way in says '+await text(page,'#door')+', and the focus is on '+await focus(page))
  // The link that is copied leads there too, and what comes next stands below it.
  await page.click('#copy');await page.waitForTimeout(150);ok(carried(new URL(await page.evaluate(()=>navigator.clipboard.readText())).hash).photo===await place(page)&&/paste it into a message/.test(await text(page,'#sent')),'nobody says what to do with the copied link');await page.waitForTimeout(2500);ok(await page.isVisible('#sent'),'the sentence about the link goes away')
})
// While time runs, the sentences about the two men grow and shrink. Nothing around them hops.
await visit('time that runs in a low window',{viewport:{width:1280,height:640}},async page=>{
  const tops=s=>page.$$eval(s,l=>l.map(e=>Math.round(e.getBoundingClientRect().top+scrollY)).join()),still=await tops('#ruler,#closer'),seen=new Set(),ruler=new Set(),card=new Set()
  await page.click('#play');for(let i=0;i<80&&seen.size<5;i++){await page.waitForTimeout(100);seen.add(await page.$$eval('.men p',l=>l.map(e=>e.innerText).join().replace(/For \w+ minutes?/g,'')));ruler.add(await tops('#ruler,#closer'));card.add(await tops('#chosen,#door'))}
  await page.click('#play');ruler.add(await tops('#ruler,#closer'));ok(seen.size>2,'nothing happens on the way');ok(ruler.size===1&&ruler.has(still),`the ruler and the keys of the chart hop from ${still} to ${[...ruler].join(' and ')}`);ok(card.size===1,`the card and the way in hop: ${[...card].join(' and ')}`)
  ok(await page.$$eval('.men p',l=>l.every(e=>!e.style.minHeight)),'when time stands still, there is empty room between the sentences')
  const holes=await page.evaluate(()=>{const l=['.when','.men','.chosen'].map(s=>document.querySelector(s)),r=l.map(e=>e.getBoundingClientRect()),s=l.map(e=>getComputedStyle(e));return [1,2].map(i=>Math.round(r[i].top-parseFloat(s[i].marginTop)-r[i-1].bottom-parseFloat(s[i-1].marginBottom)))});ok(holes.every(h=>h===0),`beside the chart there are holes of ${holes} pixels`)
},'#at=109:50:00&photo=as11-40-5875')
// In a narrow window the chart is out of sight above the key that lays a photograph on it. And no key takes the focus away with it.
await visit('keys that keep the focus',{viewport:{width:800,height:700}},async page=>{
  await page.focus('#unroll');await page.keyboard.press('Enter');await page.waitForSelector('.roll img');await page.waitForTimeout(900)
  const part=await page.$eval('#stage',e=>{const r=e.getBoundingClientRect();return (Math.min(innerHeight,r.bottom)-Math.max(0,r.top))/r.height});ok(part>.9,`of the chart with the photograph ${(part*100).toFixed()} percent can be seen`)
  ok(await focus(page)==='unroll','after “Lay it flat” the focus is on '+await focus(page));await page.keyboard.press('Enter');await page.waitForTimeout(200);ok(!await page.$('.roll'),'the same key does not take it off')
  await page.evaluate(t=>{const r=document.querySelector('#time');r.value=t;r.dispatchEvent(new Event('input'))},data.radio[0].until+400);await page.waitForTimeout(300);await page.focus('#tape button');await page.keyboard.press('Enter');await page.waitForTimeout(100)
  ok(await focus(page)==='hear'&&await page.isEnabled('#hear'),'after “Next voices” the focus is on '+await focus(page))
},'#photo=as11-40-5903')
// A telephone hands a link on itself. Where it cannot, the page copies it.
await visit('a link from a telephone',{viewport:{width:390,height:844},hasTouch:true,isMobile:true,...owns(tale(2))},async page=>{
  await page.addInitScript(()=>{window.sent=[];navigator.share=async({url})=>{window.sent.push(url);if(window.fault)throw new DOMException('',window.fault)}});await page.reload();await page.waitForSelector('.stop')
  const link=(await page.$eval('#door',e=>e.href)).replace('&from=plan',''),sent=()=>page.evaluate(()=>window.sent.splice(0).join()),tap=async(s,fault)=>{await page.evaluate(f=>{window.fault=f;window.sent=[];return navigator.clipboard.writeText('nothing')},fault);await page.locator(s).scrollIntoViewIfNeeded();await page.tap(s);await page.waitForTimeout(150);return page.evaluate(()=>navigator.clipboard.readText())}
  ok(/^Send (the )?link$/.test(await text(page,'#copy')),'the key says '+await text(page,'#copy'));let copied=await tap('#copy');ok(await sent()===link&&copied==='nothing'&&!await page.isVisible('#sent'),'the telephone does not get the link')
  copied=await tap('#copy','AbortError');ok(await sent()===link&&copied==='nothing'&&!await page.isVisible('#sent'),'whoever puts the sheet away finds the link copied');copied=await tap('#copy','NotAllowedError');ok(copied===link&&/paste it/.test(await text(page,'#sent')),'where the telephone refuses, the link is lost')
  ok(await free(page)<=0,'the page is wider than the window');const walk=()=>sent().then(l=>opened(carried(new URL(l).hash).tour)?.stops.length);ok(await text(page,'#tour-sheet .door')==='Send the link'&&await tap('#tour-sheet .door')==='nothing'&&await walk()===2&&!await page.$('.sent'),'the telephone does not get the walk')
  await tap('#tour-sheet .door','NotAllowedError');ok(/paste it into a message/.test(await text(page,'.sent')),'nobody says what to do with the walk')
})
// A thumb comes down anywhere to move the page, also on the ruler. And on a tablet that stands upright the answer to a press on the chart can be seen.
for(const [width,height] of [[390,844],[820,1106],[810,1006],[768,954]])await visit(`a thumb on glass, ${width}`,{viewport:{width,height},hasTouch:true,isMobile:true},async page=>{
  const cdp=await page.context().newCDPSession(page),touch=(type,...l)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:l.map(([x,y],id)=>({x,y,id}))}),top=()=>page.evaluate(()=>scrollTo(0,0)).then(()=>page.waitForTimeout(150))
  const draw=async(x,y,dx,dy)=>{await touch('touchStart',[x,y]);for(let i=1;i<=10;i++){await touch('touchMove',[x+dx*i/10,y+dy*i/10]);await page.waitForTimeout(30)}await touch('touchEnd');await page.waitForTimeout(500)}
  const b=await page.locator('#time').boundingBox(),y=b.y+b.height/2,t=await now(page);await draw(width*.7,y,-8,-300);ok(await now(page)===t&&await page.evaluate(()=>scrollY)>150,`a thumb that wants the page to move turns the clock from ${clock(t)} to ${clock(await now(page))}`)
  await top();await draw(width*.5,y,width*.25,4);ok(await now(page)>t+600,'along the ruler the thumb turns nothing');await top()
  const tiny=await page.$$eval('#map text',l=>l.filter(e=>e.getClientRects().length&&!e.closest('.numbers,.bar,.fixed')).map(e=>[e.textContent,parseFloat(getComputedStyle(e).fontSize)]).filter(([,s])=>s<12));ok(!tiny.length,'too small for glass: '+tiny)
  const g=await page.locator('#stage').boundingBox();await page.touchscreen.tap(g.x+g.width*.25,g.y+g.height*.75);await page.waitForTimeout(1300);const d=await page.locator('.doors').boundingBox(),v=await page.locator('#stage').boundingBox()
  ok(!await page.$eval('#chosen',e=>e.hidden)&&d.y>=0&&d.y+d.height<=height+1,`the way in ends ${Math.round(d.y+d.height-height)} pixels below the glass`);ok(v.y+v.height>height*.3,'the chart has gone away');ok(await free(page)<=0,'the page is wider than the window')
})
// A school's laptop, and what its browser leaves of the glass.
for(const [width,height] of [[1280,720],[1366,657]])await visit(`a low window, ${width}`,{viewport:{width,height}},async page=>{
  const low=await page.$$eval('#door,#add',l=>l.map(e=>Math.round(e.getBoundingClientRect().bottom-innerHeight)));ok(low.length===2&&low.every(b=>b<=0),`“Walk in here” and “Add to a walk” lie ${low} pixels below the window`)
})
await visit('a walk that somebody makes',{viewport:{width:1280,height:800}},async(page,asked)=>{
  const title=await page.title();ok(!await page.isVisible('#tour-sheet')&&!await page.$('#numbers'),'a list is there before anybody asks for it')
  // The photograph of the first view, with the keys alone. The same key then leads to the field for its sentence.
  await page.focus('#door');await page.keyboard.press('Tab');ok(await focus(page)==='add','after the way in comes '+await focus(page));await page.keyboard.press('Enter');await page.waitForSelector('.stop')
  const first=await place(page);ok(await text(page,'#add')==='Place 1 Write a sentence','the key says '+await text(page,'#add'));ok(/^Place 1 of your walk/.test(await said(page)),'nobody hears that the place is in the list')
  await page.keyboard.press('Enter');ok(/^Your sentence for place 1, AS11-40-5903/.test(await focus(page)),'the key leads to '+await focus(page));await page.keyboard.type('Who took this picture?');ok(await text(page,'#add')==='Place 1 Your sentence','the key does not know that there is a sentence')
  // A spot at another second, and a photograph far out.
  await there(page,'#at=110:12:00&spot=-14,-3,95');await page.click('#add');const spot=await place(page);await there(page,'#photo=as11-40-5961');await page.click('#add');await page.waitForTimeout(100)
  ok(await discs(page)==='1,2,3'&&(await page.$eval('#steps path:last-child',e=>e.getAttribute('d'))).split('L').length===3,'the chart does not show three numbers and the way between them')
  const v=await view(page),c=data.cameras.find(c=>c.id==='as11-40-5961'),[px,py]=pixel(v,c.east,c.south),b=await page.locator('#numbers circle').nth(2).boundingBox();ok(Math.hypot(b.x+b.width/2-px,b.y+b.height/2-py)<60,'number 3 is not beside its camera')
  // The room for the words. It is said when it comes to its end.
  const field=page.locator('.stop textarea').nth(2),rest=page.locator('.stop>small').nth(2);await field.fill('w'.repeat(139));ok(!await rest.isVisible(),'the page counts the words too early');await field.press('End');await field.pressSequentially('w')
  ok(await rest.isVisible()&&await rest.textContent()==='20 characters left','at 140 characters the page says '+await rest.textContent());await field.fill('w'.repeat(160));ok(await rest.textContent()==='No characters left','at 160 characters the page says '+await rest.textContent())
  // Too long: nothing is cut off, and no link leaves with half a sentence.
  await field.fill('w'.repeat(184));ok((await field.inputValue()).length===184&&await rest.textContent()==='24 characters too many','of 184 characters stay '+(await field.inputValue()).length+', and the page says '+await rest.textContent())
  await page.evaluate(()=>navigator.clipboard.writeText('nothing'));await page.click('#tour-sheet .door');await page.waitForTimeout(150);ok(await page.evaluate(()=>navigator.clipboard.readText())==='nothing'&&await page.evaluate(()=>{const e=document.activeElement;return e.value.slice(e.selectionStart,e.selectionEnd).length})===24&&/^24 characters too many\. The link waits/.test(await said(page)),'a sentence that is too long goes into the link')
  await page.click('#tour-sheet .tour-go');ok(page.url().startsWith(url),'“Try it” leads away with half a sentence')
  await field.fill('<b>Look</b> back\nto Eagle.');ok(await field.inputValue()==='<b>Look</b> back to Eagle.','the field holds '+await field.inputValue())
  // Order. The focus goes along with the place.
  await key(page,'Place 1 later');ok((await words(page)).join('|')==='|Who took this picture?|<b>Look</b> back to Eagle.'&&await focus(page)==='Place 2 later','after “Later” the list is '+await words(page)+', and the focus is on '+await focus(page));await key(page,'Place 2 earlier');ok(await focus(page)==='Place 1 later','the focus is on '+await focus(page))
  await key(page,'Remove place 3');ok((await words(page)).length===2&&await discs(page)==='1,2'&&await focus(page)==='Remove place 2','a place that was taken out is still there');await key(page,'Bring back place 3');ok((await words(page))[2]==='<b>Look</b> back to Eagle.','what was taken out does not come back as it was')
  // The link. Whoever gets it did not choose it on the map, and whoever tries it did.
  await page.fill('#tour-title','Drei Fragen');await page.fill('#tour-by','Ms Brandt');const want={title:'Drei Fragen',by:'Ms Brandt',stops:[{at:first,words:'Who took this picture?'},{at:spot,words:''},{at:'as11-40-5961',words:'<b>Look</b> back to Eagle.'}]}
  await page.click('#tour-sheet .door');await page.waitForTimeout(150);const link=await page.evaluate(()=>navigator.clipboard.readText()),sent=carried(new URL(link).hash);ok(new URL(link).pathname==='/soundings/museum/'&&!sent.from&&JSON.stringify(opened(sent.tour))===JSON.stringify(want),'the copied link leads to '+JSON.stringify(opened(sent.tour)))
  ok(await text(page,'#tour-sheet .door')==='Copied'&&/The link is copied/.test(await said(page)),'nobody says that the link was copied');const tried=carried(await page.$eval('#tour-sheet .tour-go',e=>new URL(e.href).hash));ok(tried.tour===sent.tour&&tried.from==='plan','“Try it” leads somewhere else')
  ok(await page.title()===title,'the title of the page is now '+await page.title());ok(await free(page)<=0,'the page has become wider than the window')
  // The list stays in this browser. The page comes up as always, and nobody is led anywhere.
  await page.goto('about:blank');await page.goto(url);await page.waitForSelector('.stop');ok((await words(page)).join('|')===want.stops.map(s=>s.words).join('|')&&await page.inputValue('#tour-title')==='Drei Fragen'&&await page.evaluate(()=>scrollY)===0,'next time the list is '+await words(page)+' and the page begins at '+await page.evaluate(()=>scrollY))
  await page.keyboard.press('Escape');await there(page,'#photo=as11-40-5961');ok(await text(page,'#add')==='Place 3 Your sentence','a place of the list is not known again')
  // Asks once more. The answer that changes nothing has the focus.
  await key(page,'Start again');ok(await focus(page)==='No, keep them'&&/all three places/.test(await text(page,'.keys-of .ask')),'nobody is asked');await page.keyboard.press('Enter');ok((await words(page)).length===3&&await focus(page)==='Copy the link','“No” throws the list away')
  await key(page,'Start again');await key(page,'Yes, throw them away');ok(!await page.isVisible('.stop')&&await kept(page)===null&&!await page.$('#numbers g')&&await page.isVisible('#tour-hint')&&await text(page,'#add')==='Add to a walk','something is left of the list')
  ok(asked.filter(a=>a.endsWith('prints.webp')).length===2,'the small pictures were loaded '+asked.filter(a=>a.endsWith('prints.webp')).length+' times on two pages')
})
// Whoever turns the arrow of a place in their walk turns that place: on the chart, in the list and in the link.
await visit('the arrow of a place in the walk',{viewport:{width:1280,height:800},...owns(tale(1))},async page=>{
  await page.waitForSelector('.stop');await there(page,'#at=110:12:00&spot=12,6,270');await page.click('#add');await page.waitForTimeout(500)
  const before=await place(page),at=()=>text(page,'.stop:nth-child(2) .at'),was=await at(),middle=async s=>{const b=await page.locator(s).boundingBox();return [b.x+b.width/2,b.y+b.height/2]},turn=async(dx,dy)=>{await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(150);await page.mouse.move(...await middle('#you .grip'));await page.mouse.down();const [x,y]=await middle('#you .here');await page.mouse.move(x+dx,y+dy,{steps:6})}
  await turn(80,0);await page.mouse.up();const turned=await place(page),[p,q]=[before,turned].map(s=>unpack(s,()=>0));ok(/^110:12:00.*looking west/.test(was)&&/^110:12:00.*looking east/.test(await at()),`the list says ${was} and then ${await at()}`)
  ok(turned!==before&&(await kept(page)).stops[1].at===turned&&p.t===q.t&&Math.hypot(p.position[0]-q.position[0],p.position[2]-q.position[2])<.02,'the turned place is kept as '+JSON.stringify((await kept(page)).stops[1]))
  ok(await text(page,'#add')==='Place 2 Write a sentence'&&await discs(page)==='1,2','the key says '+await text(page,'#add'));await page.waitForTimeout(400);ok(/^Place 2 of your walk\. .*looking east/.test(await said(page)),'nobody hears that the place was turned: '+await said(page))
  await page.click('#tour-sheet .door');await page.waitForTimeout(150);ok(opened(carried(new URL(await page.evaluate(()=>navigator.clipboard.readText())).hash).tour).stops[1].at===turned,'the link leads the old way')
  // Escape, with the arrow still in the hand.
  await turn(0,-80);await page.keyboard.press('Escape');await page.mouse.up();ok(/looking north/.test(await at())&&(await kept(page)).stops[1].at!==turned,'after Escape the list says '+await at())
  // A place that is in no walk is turned as always, and joins none.
  await there(page,'#at=110:12:00&spot=-9,8,90');await page.waitForTimeout(400);await turn(-80,0);await page.mouse.up();ok((await words(page)).length===2&&await text(page,'#add')==='Add to a walk'&&/looking west/.test(await text(page,'#line')),'a place outside the walk says '+await text(page,'#line'))
})
// The keys cannot point at a slice of the chart. A list can, and it is near.
await visit('a walk made with the keys alone',{viewport:{width:1280,height:800}},async page=>{
  const press=k=>page.keyboard.press(k),to=async(name,most)=>{for(let i=0;i<most;i++){await press('Tab');if(await focus(page)===name)return}ok(false,`“${name}” is more than ${most} steps away, and the focus is on ${await focus(page)}`)}
  await page.focus('#add');await press('Enter');await page.waitForSelector('.stop');await press('Enter');await page.keyboard.type('Sentence 1')
  for(const n of [2,3]){
    await to('Choose from a list',6);await press('Enter');ok(await focus(page)==='pick','the key leads to '+await focus(page));for(let i=0;i<n;i++)await press('ArrowDown')
    const chosen=await place(page);await to('add-too',8);await press('Enter');ok((await words(page)).length===n&&(await kept(page)).stops[n-1].at===chosen,`place ${n} is not in the list`);ok(new RegExp(`^Place ${n} of your walk`).test(await said(page)),'nobody hears of place '+n)
    if(!/^Your sentence/.test(await focus(page)))await press('Enter');ok((await focus(page)).startsWith('Your sentence for place '+n),'then the focus is on '+await focus(page));await page.keyboard.type('Sentence '+n)
  }
  ok((await words(page)).join('|')==='Sentence 1|Sentence 2|Sentence 3','the list is '+await words(page))
})
await visit('a ninth place',{viewport:{width:1280,height:800},...owns(tale(8))},async page=>{
  await page.waitForSelector('.stop');await there(page,'#photo=as11-40-5872');ok(await text(page,'#add')==='Walk is full Eight at most'&&await page.$eval('#add',e=>e.getAttribute('aria-disabled'))==='true','the key says '+await text(page,'#add'))
  await page.click('#add',{force:true});await page.waitForTimeout(50);ok(/Your walk is full\. It has eight places/.test(await said(page))&&(await words(page)).length===8,'nobody hears why no ninth place goes in');ok(!await page.isVisible('.more'),'the list still asks for a place')
  await key(page,'Remove place 2');await page.click('#add');ok((await words(page)).length===8&&(await words(page))[7]==='','after one is gone no other goes in')
  // A photograph out of Eagle's window is no place where somebody can stand.
  await there(page,'#photo=as11-40-5847');ok(!await page.isVisible('#add'),'the page offers a photograph from the window for a walk');await there(page,'#photo=as11-40-5872');ok(await page.isVisible('#add'),'the key does not come back')
})
await visit('a walk that somebody was sent',{viewport:{width:1280,height:800}},async(page,asked)=>{
  // Whatever is in it stays words. A name loses its quotation marks: the page puts it into some.
  const title=await page.title(),live='<img src=x onerror="document.title=1">',tour=tale(3,{title:'<b>Look</b>',by:live}),open=t=>page.goto('about:blank').then(()=>page.goto(url+'#tour='+t)).then(()=>page.waitForSelector('html.given'));tour.stops[1].words=live
  const letters=write(tour);await open(letters);await page.waitForTimeout(500);ok(await text(page,'#tour-band h2')==='<b>Look</b>'&&(await text(page,'#tour-band .by')).replace(/[\u2068\u2069]/g,'')===`Three places. Written by a visitor, signed “${live.replaceAll('"','')}”.`,'the head says '+await text(page,'#tour-band'))
  ok((await words(page)).join('|')===`Sentence 1|${live}|Sentence 3`&&!await page.$('img[src="x"]')&&!asked.some(a=>a.endsWith('/x'))&&await page.title()===title,'words became more than words')
  const goes=async()=>carried(await page.$eval('#tour-band .tour-go',e=>new URL(e.href).hash));ok((await goes()).tour===letters&&(await goes()).from==='plan','“Walk it” leads somewhere else');ok(!await page.isVisible('#add')&&!await page.isVisible('textarea'),'somebody else’s walk can be changed at once')
  // From place to place. The chart, the clock and the way in go along.
  const slip=()=>text(page,'#slip .head').then(async t=>t+' '+await text(page,'#slip .words .on')+' '+await text(page,'#slip button')),at=n=>data.cameras.find(c=>c.id===tour.stops[n-1].at)
  ok(await slip()===`1 of 3 ${clock(at(1).t)} Sentence 1 On to 2`&&await place(page)===at(1).id,'at first the slip says '+await slip());const low=(await page.locator('#slip button').boundingBox()).y
  await key(page,'On to 2');ok((await slip()).includes(live)&&near(await now(page),at(2).t,1)&&await place(page)===at(2).id&&await page.$eval('#numbers .on text',e=>e.textContent)==='2','at place 2 the slip says '+await slip());const heard=await said(page).then(()=>page.waitForTimeout(300)).then(()=>said(page));ok(/^2 of 3\. <img.*\. Written by a visitor, signed “/.test(heard),'at place 2 somebody hears '+heard)
  // Far below the slip the same sentences stand in a list. There as well it is said who wrote them.
  ok(/^Written by a visitor, signed “/.test(await text(page,'#tour-sheet .note')),'the list does not say who wrote the sentences')
  ok(near((await page.locator('#slip button').boundingBox()).y,low,1),'the key to the next place slides away under the hand');await key(page,'On to 3');await key(page,'Back to 1');ok(/^1 of 3/.test(await slip()),'from the last place no way leads back')
  // The address holds it. So a reload, and whoever gets the address, sees the same.
  await key(page,'On to 2');await page.waitForTimeout(600);ok(carried(await page.evaluate(()=>location.hash)).tour===letters,'the address does not keep the walk');await page.reload();await page.waitForSelector('html.given');ok(/^2 of 3/.test(await slip()),'after a reload the slip says '+await slip())
  // Nobody has a list of their own here, so nobody is asked. The other name does not stay on the changed words.
  await key(page,'Change it');ok(!await page.isVisible('#tour-band')&&(await kept(page)).by===''&&(await kept(page)).stops[1].words===live&&await page.locator('.stop textarea').nth(1).inputValue()===live&&await focus(page)==='tour-name','“Change it” does not make a list of it');await page.waitForTimeout(600);ok(!(await page.evaluate(()=>location.hash)).includes('tour='),'the address still says that it is somebody else’s')
  // One's own walk, as the museum's page behind Escape gives it back, is still one's own. A link can end with a full stop.
  const mine=write(await kept(page));await page.evaluate(h=>{location.hash=h},'#tour='+mine);await page.waitForTimeout(300);ok(!await page.isVisible('#tour-band')&&await page.isVisible('textarea'),'one’s own walk comes back as somebody else’s');await open(write(WALK)+'.');ok(await text(page,'#tour-band h2')===WALK.title,'a full stop behind the link breaks it')
})
await visit('a walk that leads to our own years',{viewport:{width:1280,height:800}},async page=>{
  await page.waitForSelector('html.given');const card=()=>text(page,'#name').then(async n=>n+' | '+await text(page,'#facts')),day='16 April 2096'
  ok((await card()).startsWith('A place on this walk | '+day+', with your eye')&&await text(page,'#slip .hour')===day,'the page says '+await card());ok(!await page.isVisible('#add-too'),'the list below adds a place to a walk of somebody else’s')
},'#tour='+write({stops:[{at:pack({clock:4e9,position:[-9,1.64,4],quaternion:[0,0,0,1]},()=>0),words:'Is anybody there?'}]}))
await visit('a walk that comes to somebody who has one',{viewport:{width:1280,height:800},...owns(tale(3))},async page=>{
  await page.waitForSelector('html.given');ok(await discs(page)==='1,2,3,4,5'&&(await words(page))[0]===WALK.stops[0].words,'the chart shows '+await discs(page));await key(page,'Change it')
  ok(await focus(page)==='No, keep mine'&&/You have a walk of your own here, with three places/.test(await text(page,'#tour-band .ask')),'one list takes the place of the other and nobody is asked');await page.keyboard.press('Enter');ok(await page.isVisible('#tour-band')&&(await kept(page)).stops.length===3,'“No” changes the list')
  await key(page,'Back to your own');ok((await words(page)).join()==='Sentence 1,Sentence 2,Sentence 3'&&await discs(page)==='1,2,3'&&await page.isVisible('#add'),'one’s own list does not come back')
  // One of the museum's own, from the examples on the page.
  await page.locator('.on-map').first().click();await page.waitForSelector('html.given');await page.waitForTimeout(700);ok(/Made by Soundings\.$/.test(await text(page,'#tour-band .by'))&&await page.evaluate(()=>scrollY)<9&&await focus(page)===await text(page,'#tour-band h2'),'an example does not open on the map')
  await key(page,'Change it');await key(page,'Yes, replace mine');ok((await kept(page)).stops.length===5&&await page.locator('.stop textarea').count()===5,'“Yes” does not replace the list')
  // The same list in a second window.
  const other=await page.context().newPage();await other.goto(url);await other.waitForSelector('.stop');await key(other,'Remove place 1');await page.waitForTimeout(300);ok((await words(page)).length===4,'a second window does not hear of it');await other.close()
},'#tour='+write(WALK))
await visit('a walk that lost some letters',{viewport:{width:1280,height:800}},async page=>{
  for(const hash of ['#tour=1abc','#tour='+write(WALK).slice(0,-30),'#tour=2'+write(WALK).slice(1),'#tour=%00']){
    await page.goto('about:blank');await page.goto(url+hash);await page.waitForSelector('#tour-band:not([hidden])',{timeout:8000});ok(/^This link is not complete/.test(await text(page,'#tour-band'))&&!await page.$('#numbers g'),hash.slice(0,12)+' shows '+await text(page,'#tour-band'));ok(await page.isVisible('#door')&&near(await now(page),parse('110:42:33'),1),'the page does not come up as always')
  }
  await key(page,'Close');ok(await page.isVisible('.title>p')&&!await page.isVisible('#tour-band'),'the page does not go back to its own words')
  // Two walks in one link: the same one as in the museum. And nobody can hold the page up with a long row of odd signs.
  const twice='#tour='+write(tale(2))+'&tour='+write(WALK)+'&tour=1abc',odd='#tour='+write(WALK)+'.'.repeat(60000);ok(opened(carried(twice).tour).title===WALK.title,'the museum reads another walk')
  for(const hash of [twice,odd]){const t=Date.now();await page.goto('about:blank');await page.goto(url+hash);await page.waitForSelector('html.given',{timeout:8000});ok(await text(page,'#tour-band h2')===WALK.title,hash.slice(-9)+' shows '+await text(page,'#tour-band h2'));ok(Date.now()-t<6000,hash.slice(-9)+' takes '+(Date.now()-t)+' ms')}
})
await visit('a browser that keeps nothing',{viewport:{width:1280,height:800}},async page=>{
  await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('no','SecurityError')}}));await page.reload();await page.waitForSelector('html.ready')
  await page.click('#add');await page.waitForSelector('.stop');await page.click('#add');await page.keyboard.type('Here.');ok((await words(page)).join()==='Here.'&&/This browser keeps nothing/.test(await text(page,'#tour-sheet .note')),`without a memory the list is “${await words(page)}”, and the page says “${await text(page,'#tour-sheet .note')}”`);ok(!!opened(carried(await page.$eval('#tour-sheet .tour-go',e=>new URL(e.href).hash)).tour),'the link is empty')
})
await visit('a list that does not come through',{viewport:{width:1280,height:800},spoilt:'plan-walk.js'},async page=>{
  await page.waitForSelector('html.ready');await page.click('#add');await page.waitForTimeout(500);ok(/did not come through/.test(await said(page)),'nobody says that the list does not come');const t=await now(page);await page.focus('#time');await page.keyboard.press('ArrowRight');ok(near(await now(page),t+10,1),'the rest of the page stops working')
})
await visit('a walk on a phone',{viewport:{width:360,height:640},hasTouch:true,isMobile:true},async page=>{
  await page.tap('#add');await page.waitForSelector('.stop');await page.waitForTimeout(700);const box=await page.locator('.stop textarea').boundingBox();ok(box.y>0&&box.y+box.height<640&&await page.evaluate(()=>document.activeElement.tagName)==='TEXTAREA','the key does not lead to the field');await page.keyboard.type('Look into his visor.')
  await there(page,'#photo=as11-40-5875');await page.locator('#add').scrollIntoViewIfNeeded();await page.tap('#add');await page.waitForTimeout(300)
  // A finger on a number chooses that place.
  await page.locator('#stage').scrollIntoViewIfNeeded();const b=await page.locator('#numbers circle').first().boundingBox();await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);await page.waitForTimeout(300);ok(await place(page)==='as11-40-5903'&&/^Place 1/.test(await text(page,'#add')),'a finger on number 1 chooses '+await place(page))
  await page.locator('.see').nth(1).tap();await page.waitForTimeout(700);ok(await place(page)==='as11-40-5875'&&(await page.locator('#stage').boundingBox()).y>-1,'the small picture does not lead to its place on the chart');ok(await free(page)<=0,'the page is wider than the window')
  const small=await page.$$eval('.tour button,.tour a,.tour input,.tour textarea,#add',l=>l.filter(e=>e.getClientRects().length).map(e=>{const b=e.getBoundingClientRect();return [e.getAttribute('aria-label')||e.textContent||e.id,b.width,b.height]}).filter(([,w,h])=>w<24||h<24));ok(!small.length,'too small for a finger: '+JSON.stringify(small))
  const found=await page.evaluate(()=>['add','copy'].map(id=>{const b=document.getElementById(id).getBoundingClientRect();return document.elementFromPoint(b.x+b.width/2,b.bottom+6)?.id}));ok(found.join()==='add,copy','a finger just below the two small keys finds '+found)
})
// Every key of it at every size, with the longest words: the list that somebody makes, the question, and a walk that was sent.
const long=tale(8,{title:'W'.repeat(60),by:'M'.repeat(40)});for(const s of long.stops)s.words='A sentence of one hundred and sixty characters goes in here. '.repeat(3).slice(0,160)
const SIZES=[[320,568],[360,640],[600,900],[640,360],[844,390],[1021,768],[1180,820],[1280,720],[1366,768],[1920,1080]],spills=()=>[...document.querySelectorAll('.tour button:not(.see),.tour a,.band button,.band a,.slip button,#add,#copy,.walks a,.walks button')].filter(b=>b.getClientRects().length).filter(b=>{
  const words=document.createRange(),a=b.getBoundingClientRect();words.selectNodeContents(b);const c=words.getBoundingClientRect();return c.width&&Math.max(a.left-c.left,c.right-a.right,a.top-c.top,c.bottom-a.bottom)>.5}).map(b=>b.id||b.textContent.trim())
await visit('the keys of a walk',{viewport:{width:1280,height:800},...owns(long)},async page=>{
  const all=async what=>{for(const [width,height] of SIZES){await page.setViewportSize({width,height});await page.waitForTimeout(150);const out=await page.evaluate(spills);ok(!out.length,`${what}: in a window of ${width} pixels the words run out of ${out}`);ok(await free(page)<=0,`${what}: the page is wider than a window of ${width} pixels`)
    ok(await page.evaluate(()=>{const line=document.createRange(),note=document.querySelector('.given #tour-sheet .note'),keys=[...document.querySelectorAll('.given #tour-sheet .keys-of button')].map(b=>b.getBoundingClientRect());if(!note)return true;line.selectNodeContents(note);return ![...line.getClientRects()].some(a=>keys.some(b=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>3))}),`${what}: in a window of ${width} pixels the line about the writer lies under a key`)
    ok(await page.evaluate(()=>document.querySelector('.zoom').getBoundingClientRect().bottom<document.querySelector('#stage').getBoundingClientRect().bottom-8),`${what}: in a window of ${width} pixels the keys hang over the edge of the chart`)}}
  await page.waitForSelector('.stop');await all('the list');await key(page,'Start again');await all('the question');await page.keyboard.press('Enter');await there(page,'#tour='+write({...long,title:'M'.repeat(60)}));await page.waitForSelector('html.given');await all('a walk that was sent');await key(page,'Change it');await all('the other question')
})
// The numbers lie on no name and under no key, on the drawn ground and on the real one.
for(const [width,height,touch] of [[1280,800,false],[390,844,true],[844,390,true]])for(const more of ['','&ground=real'])await visit(`numbers on a chart, ${width}${more&&', real ground'}`,{viewport:{width,height},hasTouch:touch,isMobile:touch},async page=>{
  await page.waitForSelector('#numbers circle');if(more)await real(page);await page.waitForTimeout(700)
  const over=()=>page.evaluate(()=>{
    const glass=document.querySelector('#stage').getBoundingClientRect(),box=e=>{const b=e.getBoundingClientRect(),d=e.closest('text')?b.height*.18:0;return {name:(e.textContent.trim()||e.id||e.tagName).slice(0,24),l:b.left,r:b.right,t:b.top+d,b:b.bottom-d}},seen=e=>e.getClientRects().length&&!e.classList.contains('waits')
    const discs=[...document.querySelectorAll('#numbers circle')].map((e,i)=>({...box(e),name:'number '+(i+1)})),rest=[...document.querySelectorAll('#men .name,#rim :is(.off,.beyond,.light,.north,.bar) text,.names text,.zoom button,.stage~.plate,#key')].filter(seen).map(box)
    const lost=discs.filter(d=>d.l<glass.left||d.r>glass.right||d.t<glass.top||d.b>glass.bottom).map(d=>d.name+' is off the chart');return [...lost,...discs.flatMap(a=>rest.filter(b=>Math.min(a.r,b.r)-Math.max(a.l,b.l)>4&&Math.min(a.b,b.b)-Math.max(a.t,b.t)>4).map(b=>a.name+' on '+b.name))]
  })
  const out=await over();ok(!out.length,'as it opens: '+out);for(const n of [2,3,4,5]){await page.evaluate(()=>document.querySelector('#slip button').click());await page.waitForTimeout(400);const out=(await over()).filter(o=>!/off the chart/.test(o));ok(!out.length,`at place ${n}: ${out}`)}
},'#tour='+write(WALK)+more)
await visit('a walk on paper',{viewport:{width:1280,height:800},...owns(long)},async page=>{
  await page.waitForSelector('.stop');const sheets=async(name,options)=>{const pdf=await page.pdf({landscape:true,...options,...(shots?{path:join(shots,name+'.pdf')}:{})});return pdf.toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g)?.length}
  for(const format of ['Letter','A4'])ok(await sheets('walk-on-paper-'+format,{format})===2,`eight long sentences take ${await sheets('x',{format})} sheets of ${format} with the chart`)
  await page.emulateMedia({media:'print'});await page.evaluate(()=>dispatchEvent(new Event('beforeprint')));ok(!await page.locator('.tour :is(textarea,input,button:not(.see)):visible').count()&&await page.locator('.stop .words:visible').count()===8,'the sheet has fields and keys, and not the sentences');ok(await page.isVisible('.title .tour-paper')&&await page.isVisible('.tour .tour-paper'),'no title stands on the sheets')
  // Every number is on the printed chart, none on another.
  // Whoever has only this sheet finds the way into the walk on it. In a file it can be pressed.
  ok(await page.isVisible('#tour-open')&&JSON.stringify(opened(carried(await page.$eval('#tour-open',a=>new URL(a.href).hash)).tour))===JSON.stringify(long),'no way leads from the sheet into the walk')
  const lost=await page.evaluate(()=>{const glass=document.querySelector('.stage').getBoundingClientRect(),l=[...document.querySelectorAll('#numbers circle')].map(e=>e.getBoundingClientRect());return l.flatMap((a,i)=>[a.left<glass.left||a.right>glass.right||a.top<glass.top||a.bottom>glass.bottom?`${i+1} is off the paper`:'',...l.slice(0,i).map((b,j)=>Math.hypot(a.x-b.x,a.y-b.y)<a.width*.9?`${j+1} on ${i+1}`:'')]).filter(Boolean)});ok(!lost.length,'on paper: '+lost)
  await page.emulateMedia({media:'screen'});await page.evaluate(()=>dispatchEvent(new Event('afterprint')))
  const at=()=>page.$$eval('#numbers circle',l=>l.map(e=>Math.round(e.getBoundingClientRect().x)).join()),was=await at();await page.reload();await page.waitForSelector('.stop');await page.waitForTimeout(300);ok(await at()===was,'after printing the numbers lie somewhere else')
})
await browser.close();server.close()
console.log(faults.length?`${faults.length} of ${checks} checks failed`:`${checks} checks, nothing wrong`);process.exitCode=faults.length?1:0
