// The museum as it is installed, put together without a graphics card. The rooms,
// their floor rules and every mesh come from the installed modules, in the order
// of walk.js. Only the browser is a stand-in: pictures, lettering, sound, page.
import {existsSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {EYE} from './robot-flood.mjs'

export const installed=site=>existsSync(resolve(site,'museum','room.json'))
// Where walk.js puts a visitor, on a wide screen and on a narrow one.
export const entrances=[[1.25,4.11],[-.6,5.10]]

// Accepts any drawing and forgets it.
const pen=new Proxy({
  measureText:text=>({width:String(text).length*8}),
  getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(4*w*h),width:w,height:h}),
  createImageData:(w,h)=>({data:new Uint8ClampedArray(4*w*h),width:w,height:h})
},{get:(o,k)=>o[k]??(()=>({addColorStop(){}})),set:()=>true})
export function browser(){
  const page=globalThis.document??=Object.assign(new EventTarget(),{defaultView:new EventTarget()}),things=new Map()
  const element=()=>{
    const o=Object.assign(new EventTarget(),{width:1,height:1,offsetWidth:1,style:{setProperty(){}},dataset:{},checked:false,hidden:false,textContent:'',
      classList:{add(){},remove(){},toggle(){},contains:()=>false},append(){},replaceChildren(){},remove(){},focus(){},blur(){},
      setAttribute(){},removeAttribute(){},toggleAttribute(){},getAttribute:()=>null,hasAttribute:()=>false,querySelector:()=>null,querySelectorAll:()=>[],
      getBoundingClientRect:()=>({left:0,top:0,right:1,bottom:1,width:1,height:1}),getContext:()=>pen,toDataURL:()=>'data:image/jpeg;base64,',toBlob:done=>done(null),captureStream:()=>({getTracks:()=>[]})})
    let last=null
    return Object.defineProperty(o,'lastElementChild',{get:()=>last??=element()})
  }
  page.createElement=element
  page.getElementById=id=>{if(!things.has(id))things.set(id,element());return things.get(id)}
  globalThis.Path2D??=function(){return new Proxy({},{get:()=>()=>{}})}
  globalThis.matchMedia??=()=>({matches:false})
  globalThis.location??={hash:'',search:'',host:'localhost',pathname:'/',href:'http://localhost/'}
  globalThis.addEventListener??=()=>{}
  globalThis.innerWidth??=1280;globalThis.innerHeight??=800
}

// 'hooks' are what walk.js hands to the hall.
export async function museum(site='_site',hooks={}){
  // The shared loader reads the site from the command line.
  process.argv[2]=site
  const {root}=await import('./installed-museum.mjs')
  browser()
  const from=file=>import(new URL(file,root)),json=file=>JSON.parse(readFileSync(new URL(file,root)))
  const T=await from('../vendor/three.module.js')
  const [{darkroom},{join},hall,{relay},{atlas},{body},{gates,roomAt},{landmarks},{createRoute}]=await Promise.all(
    ['room.js','crossing.js','museum.js','relay.js','finish.js','body.js','view.js','guide-map.js','guide-route.js'].map(from))
  const description=json('room.json')
  const sheet=(width,height)=>new T.Texture({width,height,naturalWidth:width,naturalHeight:height})
  const light=name=>atlas(readFileSync(new URL('light-'+name+'.bin',root)))
  const reel=Object.assign(new EventTarget(),{videoWidth:640,videoHeight:298,currentTime:0,duration:96,playbackRate:1,loop:true,paused:true,readyState:4})
  const video=new T.VideoTexture(reel)
  video.colorSpace=T.SRGBColorSpace
  const print=()=>sheet(1224,1280),page=()=>sheet(1025,1280)
  const media={video,gate:{texture:{value:video},fit:{value:new T.Vector2(1,1)}},filmCredit:description.film.plate,
    portrait:print(),shadow:print(),earth:print(),pages:[page(),page()],register:[page(),page(),print(),print(),print()],
    surfaces:Object.fromEntries(['wood','metal','stone'].map(k=>[k,{diff:sheet(1024,1024),arm:sheet(1024,1024),nor_gl:sheet(1024,1024)}])),
    direct:light('DIRECT'),bounce:light('INDIRECT')}
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1.6,.035,105),nothing=()=>{}
  camera.position.set(entrances[0][0],EYE,entrances[0][1])
  const listening=await relay(scene,{read:async()=>new ArrayBuffer(0),media,levels:description.levels,record:nothing,issue:nothing,describe:nothing})
  const room=darkroom(scene,description.layout,media,{state:()=>({reduced:false,playing:false}),play:nothing,listening,recordings:description.recordings})
  const wings=await join(scene,room,camera,{compileAsync:async()=>{}},media,{reduced:false,notify:()=>null,credits:description.panel.credits})
  const annex=await hall.museum(scene,camera,wings,media,{rest:nothing,enter:nothing,reset:nothing,interrupt:nothing,running:()=>true,...hooks})
  // One picture puts everything that moves in its place. It also hides the rooms
  // that this camera cannot see.
  const shown=scene.children.map(o=>[o,o.visible])
  wings.update(1/60,0)
  for(const [o,visible] of shown)o.visible=visible
  const rooms=['Shadow','The Photographs','The First Step','The Descent','passage','Investigations']
  // A place lends its 'camera' to whoever walks in it. Here they bring their own, so this one is the 'view'.
  return {name:'museum',T,body,scene,view:camera,annex,gates,landmarks,createRoute,entrances,rooms,
    step:hall.boundary(wings.constrain),
    room:(x,z)=>roomAt({x,z}),
    // Around exhibits there is more to go wrong than in the open.
    targets:room=>Object.values(landmarks).filter(p=>roomAt(p)===room),
    names:()=>[['Shadow',-4.7,-6.75],['The Photographs',30,7.9],['The First Step',-17.6,-6.2],['The Descent',4.6,-20],['passage',3.2,10.4],['Investigations',0,25.8]].map(([name,x,z])=>({name,x,z})),
    // Some walls have their doorway cut by a shader. In a doorway a mesh is no wall.
    doorway:(x,y,z)=>gates.some(({box:{min:a,max:b}})=>x>a.x&&x<b.x&&y>a.y&&y<b.y&&z>a.z&&z<b.z)}
}
