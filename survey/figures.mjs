// The pictures of figures 9 and 10 in the paper, drawn by the museum's own Moon.
//
//   npm run pages
//   node survey/figures.mjs _site
//
// Figure 9: our copy of three photographs of the crew. The camera stands where theirs stood, looks through the same
// lens, and the clock stands at the same second. The scans are teal where the film is black (walk/moon/scan.js). Ours
// get the same tint, so the photographs can stay as they are. Written to docs/ours-5930.webp and so on.
//
// Figure 10: what Eagle's window shows at each second that site/descent.js asks for, on one sheet, docs/descent.webp,
// and one of these pictures larger, for paper and for a page without scripts, docs/window.webp. The chart beside them is
// site/descent.html.
//
// It needs Playwright with Chromium, and about six minutes without a graphics card. A second run differs by a few grains.
import {createServer} from 'node:http'
import {createRequire} from 'node:module'
import {existsSync,readFileSync,statSync,writeFileSync} from 'node:fs'
import {extname,join,resolve} from 'node:path'
import {SHEET,STILL,chart,seconds} from '../site/descent.js'

const {chromium}=createRequire(import.meta.url)('playwright'),site=resolve(process.argv[2]??'_site'),docs=resolve(import.meta.dirname,'../docs')
const only=process.argv[3] // 'crossing' or 'descent' for one of the two
const PRINTS=['5930','5931','5874']

const page=`<!doctype html><meta charset="utf-8"><style>body{margin:0}canvas{display:block}</style><canvas id="film"></canvas><script type="module">
import * as T from './vendor/three.module.js'
import {createOutside} from './museum/moon/world.js'
import {poses} from './museum/moon/poses.js'
import {createSeat,WEST} from './museum/moon/ride.js'
import {course} from './museum/moon/pilot.js'
import {stir} from './museum/moon/approach.js'
import {CONTACT,STOP,LAST} from './museum/moon/landing.js'
const canvas=document.getElementById('film'),renderer=new T.WebGLRenderer({canvas,context:canvas.getContext('webgl2',{antialias:false,alpha:false,preserveDrawingBuffer:true})})
const camera=new T.PerspectiveCamera(60,1,.05,6000),faults=[]
const world=await createOutside({T,renderer,parts:(await import('./museum/moon/parts.js')).parts,quality:'high',issue:text=>faults.push(text)})
world.settle=true
const draw=dt=>{renderer.setPixelRatio(1);world.update(dt,{camera,here:null});world.render(camera,null)}
const sheet=document.createElement('canvas'),c=sheet.getContext('2d',{willReadFrequently:true})
// The camera of a photograph, as the survey found it.
window.crossing=(id,wide,high)=>{
  const {position,quaternion,focal:f,centre:[u,v],t}=poses.find(p=>p.id.endsWith(id))
  renderer.setSize(wide,high,false);world.time(t)
  camera.position.set(...position);camera.quaternion.set(...quaternion);camera.aspect=wide/high;camera.updateProjectionMatrix()
  const m=camera.projectionMatrix.elements;m[0]=2*f/wide;m[5]=2*f/high;m[8]=1-2*u/wide;m[9]=2*v/high-1
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();camera.updateMatrixWorld()
  for(let i=0;i<3;i++)draw(1/60)
  sheet.width=wide;sheet.height=high;c.drawImage(canvas,0,0)
  const picture=c.getImageData(0,0,wide,high),d=picture.data,tint=[[1.045,175.7,38.2],[.72,172,66],[.772,178.4,65.1]].map(([g,k,o])=>Uint8ClampedArray.from({length:256},(_,i)=>(i/255)**(1/g)*k+o))
  for(let i=0;i<d.length;i++)if(i%4<3)d[i]=tint[i%4][d[i]]
  c.putImageData(picture,0,0)
  return sheet.toDataURL('image/webp',.84)
}
let seat=null
window.landing=(t,{wide,high,across,fov,yaw,pitch},i,rows)=>{
  // Begun anew for every picture, or the shadow keeps the outline that Eagle had some pictures ago: see pose() in approach.js.
  seat??=createSeat({T,renderer,world,camera,quality:'high'});seat.begin()
  if(!i){sheet.width=across*wide;sheet.height=rows*high}
  const f=course(t),after=t-STOP,within=(v,a,b)=>Math.min(b,Math.max(a,v))
  renderer.setSize(2*wide,2*high,false);world.time(t)
  for(let k=0;k<3;k++){
    seat.pose({x:f.x,z:f.z,height:f.height,above:f.height,heading:f.heading,lean:f.lean,roll:f.roll,descent:f.down,forward:f.forward,right:f.right,thrust:after<0?1:0,
      dust:stir(f.height)*within(1-after/1.3,0,1),program:t<369804?'64':'66',contact:t>=CONTACT,low:t>369869,left:LAST-t,since:after,wreck:-1,fore:0,aside:0,ahead:null,rest:0,seconds:t%4096},1/60)
    camera.fov=fov;camera.aspect=wide/high;camera.updateProjectionMatrix();seat.hold(camera,{yaw:WEST+yaw,pitch});camera.updateMatrixWorld()
    draw(1/60)
  }
  c.imageSmoothingQuality='high';c.drawImage(canvas,i%across*wide,Math.floor(i/across)*high,wide,high)
}
window.whole=()=>sheet.toDataURL('image/webp',.8)
window.faults=faults;window.ready=true
</script>`

const kinds={'.js':'text/javascript','.html':'text/html; charset=utf-8','.json':'application/json','.css':'text/css'}
const server=createServer((ask,answer)=>{
  const name=decodeURIComponent(ask.url.split('?')[0]),file=join(site,name)
  if(name==='/figures.html'){answer.writeHead(200,{'content-type':kinds['.html']});return answer.end(page)}
  if(!file.startsWith(site)||!existsSync(file)||statSync(file).isDirectory()){answer.writeHead(404);return answer.end()}
  answer.writeHead(200,{'content-type':kinds[extname(file)]??'application/octet-stream'});answer.end(readFileSync(file))
})
await new Promise(go=>server.listen(0,'127.0.0.1',go))
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const save=(name,url)=>{const bytes=Buffer.from(url.split(',')[1],'base64');writeFileSync(join(docs,name),bytes);console.log(name,Math.round(bytes.length/1000)+' kB')}
try{
  const tab=await browser.newPage({viewport:{width:1300,height:1300}});let broken=null
  tab.on('pageerror',error=>{broken=error})
  await tab.goto(`http://127.0.0.1:${server.address().port}/figures.html`)
  await tab.waitForFunction('window.ready',null,{timeout:180000}).catch(()=>{throw broken??Error('The Moon does not come up')})
  writeFileSync(new URL('../site/descent.html',import.meta.url),chart())
  if(only!=='descent')for(const id of PRINTS)save(`ours-${id}.webp`,await tab.evaluate(id=>crossing(id,1224,1280),id))
  if(only!=='crossing'){
    const all=seconds(),rows=Math.ceil(all.length/SHEET.across)
    for(const [i,t] of all.entries())await tab.evaluate(([t,shape,i,rows])=>landing(t,shape,i,rows),[t,SHEET,i,rows])
    save('descent.webp',await tab.evaluate('whole()'))
    await tab.evaluate(([t,shape])=>landing(t,shape,0,1),[STILL,{...SHEET,wide:1280,high:800,across:1}])
    save('window.webp',await tab.evaluate('whole()'))
  }
  const faults=await tab.evaluate('faults');if(broken||faults.length)throw broken??Error(faults.join('\n'))
}finally{await browser.close();server.close()}
