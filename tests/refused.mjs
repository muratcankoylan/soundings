// GitHub Pages refuses whoever asks for too many files at once. Does the museum open all the same? This plays such a
// host six times: it refuses one script once, or the style of the page, or one file in fifty, or every second file for
// 20 seconds, or whatever comes after 150 files in 12 seconds, or one script as often as the first page asks for it.
// The last is what browsers do that remember a refusal.
// Where the page itself is refused, no script can help. That does not happen here.
//
//   node tests/refused.mjs [_site]
//
// Needs Playwright with Chromium (NODE_PATH may point to it). Exit 1: somebody stood before a shut museum.
import {createServer} from 'node:http'
import {createRequire} from 'node:module'
import {existsSync,readFileSync,statSync} from 'node:fs'
import {extname,join,resolve} from 'node:path'

const {chromium}=createRequire(import.meta.url)('playwright'),site=resolve(process.argv[2]??'_site'),SCRIPT='lab/investigate.js'
if(!existsSync(join(site,'museum/index.html')))throw Error(`${site} has no museum. Build it with: npm run pages`)
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.jpg':'image/jpeg','.avif':'image/avif','.mp3':'audio/mpeg','.webp':'image/webp'}
let seed=12345;const dice=()=>(seed=(seed*16807)%2147483647)/2147483647
const HOSTS={
  'one script, refused once':()=>{let n=0;return ({url})=>url.includes(SCRIPT)&&!n++&&503},
  'the style of the page, refused once':()=>{let n=0;return ({url})=>url.includes('dark.css')&&!n++&&429},
  'one file in fifty, refused':()=>()=>dice()<.02&&503,
  'every second file for 20 seconds, refused':()=>{let since=0;return ()=>{since||=performance.now();return performance.now()-since<20e3&&dice()<.5&&503}},
  '150 files in 12 seconds, and no more':()=>{let since=0,n=0;return ()=>{const now=performance.now();if(now-since>12e3){since=now;n=0}return ++n>150&&429}},
  'one script, refused and remembered':()=>{let anew=false;const refuse=({url,headers})=>{anew||=url.includes('?again=');return url.includes(SCRIPT)&&headers['sec-fetch-dest']==='script'&&!anew&&503};refuse.keep=url=>anew||!url.includes(SCRIPT);return refuse}
}
let refuse=()=>false,asked=0,refused=0
const server=createServer((q,r)=>{
  let path=decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/^\/soundings/,'');if(path.endsWith('/'))path+='index.html'
  const file=join(site,path),no=(asked++,q.headers['sec-fetch-dest']!=='document'&&refuse(q))
  // A real host is farther away. Until its answer is there, whoever else needs the file waits for the same one.
  if(no){refused++;return void setTimeout(()=>{r.writeHead(no,{'content-type':'text/html'});r.end('Too many requests')},250)}
  if(!file.startsWith(site)||!existsSync(file)||!statSync(file).isFile()){r.writeHead(404);return r.end()}
  r.writeHead(200,{'content-type':TYPES[extname(file)]??'application/octet-stream','cache-control':refuse.keep?.(q.url)===false?'no-store':'max-age=600'});r.end(readFileSync(file))
})
await new Promise(done=>server.listen(0,'127.0.0.1',done))
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});let shut=0
for(const [name,host] of Object.entries(HOSTS)){
  refuse=host();asked=refused=0
  const context=await browser.newContext({viewport:{width:640,height:400}}),page=await context.newPage(),since=performance.now()
  await page.goto(`http://127.0.0.1:${server.address().port}/soundings/museum/#frame=as11-40-5874`,{waitUntil:'commit'})
  const open=await page.waitForFunction(()=>window.house?.snapshot().running||document.getElementById('recovery')?.hidden===false&&'shut',null,{timeout:100e3}).then(h=>h.jsonValue(),()=>'late')
  // A museum without its style is a small picture in the corner of a page.
  const whole=await page.waitForFunction(()=>document.getElementById('room').getBoundingClientRect().width===innerWidth,null,{timeout:20e3}).then(()=>true,()=>false)
  const good=open===true&&whole&&refused>0&&page.url().endsWith('/museum/#frame=as11-40-5874')
  if(!good)shut++;console.log(good?'open ':'SHUT ',name+':',((performance.now()-since)/1000).toFixed(1),'s,',refused,'of',asked,'files refused',good?'':open+(whole?' ':' without its style ')+page.url())
  await context.close()
}
await browser.close();server.close();process.exitCode=shut?1:0
