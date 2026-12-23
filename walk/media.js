import * as T from 'three'
import {roomAt} from './view.js'
import {strips} from './strips.js'

// Every photograph, page and scanned surface on a wall comes through here. One
// digest is downloaded, decoded and sent to the graphics card once, however
// many rooms hang it. While the museum opens, every room is built round empty
// mounts of the right size. The pictures of the first view travel meanwhile, and
// nothing is drawn before they are in. The others follow once the visitor can
// walk, nearest door first.
export const shadow='Shadow'
const doors={'The Descent':[0,-8],'The Photographs':[8,3.6],'The First Step':[-8,3.6],Investigations:[0,13.5]}
const hands=3,idle=8,patience=.9,glow=.9
const known=new Map(),queue=[],going=new Set(),rack=[],lamps=[],listeners=[],needed=[]
const stats={fetched:0,hung:0,failed:0}
let told=false,opening=false,begun=false,clock=0,still=0,breath=0,turn=0,gpu=null,world=null,report=()=>{}

export const mediaStats=()=>({...stats,waiting:queue.length+going.size+rack.length,opening})
export function openMedia(renderer){opening=true;gpu=renderer}
// Lettering that was drawn here goes to the graphics card at once.
export const send=texture=>{gpu?.initTexture(texture)}
// The first view has everything it needs. The line is idle now, so the next
// pictures may start.
export function beginMedia(camera){begun=true;look(camera);dispatch()}
// Called on the first frame. From here on the deferred pictures come in.
export function opened(scene,issue=()=>{}){opening=false;world=scene;report=issue}

// 'read' returns bytes that have passed their digest check, and 'avif' the same
// picture in fewer of them. A picture that belongs to one passing moment has a
// signal. It is neither shared nor put off.
function picture(sha,read,{width,height,room=shadow,first=false,small=0,avif,signal}={}){
  const shared=sha&&!signal,prior=shared?known.get(sha)?.deref():null
  if(prior){
    prior.rooms.add(room)
    return prior
  }
  const image=new Image(width,height),{source}=new T.Texture(image)
  const p={sha,read,avif,signal,image,source,width,height,rooms:new Set([room]),hung:new Set(),small,
    first:opening&&first,later:opening&&!first&&!signal,
    hang({tiles=0,linear=false}={}){
      const t=new T.Texture(image)
      t.source=source
      if(!linear)t.colorSpace=T.SRGBColorSpace
      if(tiles){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(tiles,tiles)}
      t.anisotropy=4
      // A copy hangs on the same picture, even if that is still on its way. It has
      // nothing new to send, whatever its owner says.
      t.clone=()=>Object.defineProperty(p.hang({tiles,linear}),'needsUpdate',{set(){}})
      if(p.hung){p.hung.add(t);mount(t)}
      else{
        // The source keeps its version, so a second wall borrows the pixels
        // that are on the card already.
        t.version++
        if(p.turned)borrow(t)
        else if(opening)gpu?.initTexture(t)
      }
      return t
    }}
  // The pixels live exactly as long as the last texture that shows them.
  source.picture=p
  if(shared)known.set(sha,new WeakRef(p))
  p.ready=p.later
    ?later(p.rooms,()=>collect(p)).then(()=>new Promise(resolve=>rack.push({p,since:clock,resolve})))
    :collect(p).then(()=>place(p))
  // What failed once is asked for again by the next wall that needs it.
  p.ready.catch(()=>{if(shared&&known.get(sha)?.deref()===p)known.delete(sha)})
  if(p.first)needed.push(p.ready)
  return p
}

// What hangs there until a picture comes: grey card. Without it the graphics card would draw
// nothing at all, and that is a black hole in the wall.
let card=null
function mount(t){
  const all=gpu?.properties;if(!all?.get)return
  card??=Object.assign(new T.DataTexture(new Uint8Array([40,47,46,255]),1,1),{colorSpace:T.SRGBColorSpace,needsUpdate:true})
  if(!all.get(card).__webglTexture)gpu.initTexture(card)
  all.get(t).__webglTexture=all.get(card).__webglTexture
}
// The finished picture, or, while the museum opens, its empty mount.
export async function print(sha,read,options){
  const p=picture(sha,read,options)
  if(!opening||!p.first&&!p.later)await p.ready
  return p
}
// Resolves once every picture of the first view is on the graphics card.
export const firstView=()=>Promise.all(needed.splice(0))

async function collect(p){
  if(!p.avif||!await smaller(p))await unpack(p,await p.read())
  stats.fetched++
}
// If a browser can read AVIF and then stumbles over ours, the JPEG comes instead.
async function smaller(p){
  if(!await modern())return false
  try{
    await unpack(p,await p.avif(),'image/avif')
    return true
  }catch(error){
    console.warn('Soundings: taking the JPEG instead.',error.message)
    return false
  }
}
async function unpack(p,bytes,type='image/jpeg'){
  const {image,signal}=p
  const blob=new Blob([bytes],{type})
  const url=URL.createObjectURL(blob)
  try{
    image.src=url
    // Whatever was hung while the museum opened is decoded off the main thread,
    // the way up the graphics card wants it. The element itself stays packed
    // until a label or the guide draws from it.
    if((p.first||p.later)&&await upright())[p.bitmap]=await Promise.all([createImageBitmap(blob,flipped),loaded(image)])
    else await image.decode()
    // A little copy for a sign that shows the whole sheet at once.
    if(p.small&&typeof createImageBitmap==='function')p.copy=await createImageBitmap(blob,{resizeWidth:p.small,resizeHeight:p.small,resizeQuality:'high'}).catch(()=>null)
  }finally{URL.revokeObjectURL(url)}
  if(p.width&&(image.naturalWidth!==p.width||image.naturalHeight!==p.height))throw Error('Image bounds '+p.sha)
  signal?.throwIfAborted()
}
const loaded=image=>new Promise((resolve,reject)=>{
  if(image.complete&&image.naturalWidth)return resolve()
  image.onload=resolve
  image.onerror=()=>reject(Error('Unreadable picture'))
}).finally(()=>{image.onload=image.onerror=null})

// AVIF takes less than half the bytes. Ask once, with a red picture of two by two
// points that is packed the way ours are, and unpack it the way ours will be.
const red='AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUEAAADrbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAAAAAAAOcGl0bQAAAAAAAQAAAB5pbG9jAAAAAEQAAAEAAQAAAAEAAAETAAAAJwAAAChpaW5mAAAAAAABAAAAGmluZmUCAAAAAAEAAGF2MDFDb2xvcgAAAABqaXBycAAAAEtpcGNvAAAAFGlzcGUAAAAAAAAAAgAAAAIAAAAQcGl4aQAAAAADCAgIAAAADGF2MUOBIAAAAAAAE2NvbHJuY2x4AAEADQAGgAAAABdpcG1hAAAAAAAAAAEAAQQBAoMEAAAAL21kYXQSAAoHOAA2kBDQaTIaF4JjBMJJJJMoAAAASFQ2Yaxia6k2v/Kx90A='
// The museum asks before it builds anything. Later on nobody has time to answer.
let able
export function modern(){
  return able??=(async()=>{
    const probe={image:new Image(),width:2,height:2,first:true}
    await unpack(probe,Uint8Array.from(atob(red),c=>c.charCodeAt(0)),'image/avif')
    probe.bitmap?.close()
    return true
  })().catch(()=>false)
}

// Some browsers accept these options and ignore them. Ask once, with a small
// picture that is white above and black below.
const flipped={imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'}
let answer
function upright(){
  return answer??=(async()=>{
    if(typeof createImageBitmap!=='function')return false
    try{
      const card=document.createElement('canvas');card.width=8;card.height=16
      const c=card.getContext('2d',{willReadFrequently:true})
      c.fillStyle='#fff';c.fillRect(0,0,8,8);c.fillStyle='#000';c.fillRect(0,8,8,8)
      const blob=await new Promise(resolve=>card.toBlob(resolve,'image/jpeg',.9))
      const bitmap=await createImageBitmap(blob,flipped)
      c.drawImage(bitmap,0,0);bitmap.close()
      return c.getImageData(4,2,1,1).data[0]<40&&c.getImageData(4,13,1,1).data[0]>215
    }catch{return false}
  })()
}

// A phone keeps the pictures of some rooms only: see keep() in crossing.js. What arrives for another room meanwhile
// is hung, and goes to the graphics card when somebody looks at it.
let kept=null
export const ration=names=>{kept=names}
const wanted=p=>!kept||[...p.rooms].some(room=>kept.includes(room))
// A sheet of many photographs goes up in strips before it is hung, one in a frame.
// Until then its textures have no version, so nobody looks at it. True while there
// is something left to send.
function ahead(p){
  if(!wanted(p))return false
  const {source,bitmap,image,hung}=p
  if(!p.strips){
    if(!gpu||!bitmap||bitmap.width*bitmap.height<2**22||!hung.size)return false
    const [like]=hung,proof=p.proof=new T.Texture()
    proof.source=source
    for(const k of ['colorSpace','wrapS','wrapT','anisotropy'])proof[k]=like[k]
    proof.flipY=false;proof.needsUpdate=true
    p.strips=strips(gpu,proof)
  }
  source.data=bitmap
  p.sent=p.strips.next().done
  source.data=image
  return !p.sent
}
function place(p){
  const {hung,source,bitmap,image}=p
  p.hung=null
  stats.hung++
  if(!p.sent)source.needsUpdate=true
  if(bitmap)source.data=bitmap
  for(const t of hung){
    t.version++
    if(bitmap)t.flipY=false
    if(wanted(p))gpu?.initTexture(t)
    // Labels, the guide and a lost graphics context go back to the element.
    t.flipY=true
  }
  if(p.sent)p.proof.dispose()
  source.data=image
  bitmap?.close()
  p.bitmap=null
  p.turned=!!bitmap
  return hung
}
// Pixels that went up as a bitmap are found again only by a texture that asks for
// them in the same way. If they have been let go, the element is sent as usual.
function borrow(t){
  let sent=false
  t.flipY=false;t.onUpdate=()=>{sent=true}
  gpu.initTexture(t)
  t.flipY=true;t.onUpdate=null
  if(sent)t.version++
}

// A picture that arrives while somebody is in the room comes up like a print
// in the tray. It never blinks on.
function develop(textures){
  const seen=new Set()
  world?.traverse(({material})=>{
    for(const m of material?[material].flat():[]){
      if(seen.has(m))continue
      seen.add(m)
      const uniform=m.uniforms?.developed
      if(textures.has(m.map)&&m.color)lamps.push({at:0,set:k=>m.color.copy(full).multiplyScalar(k)})
      else if(uniform&&textures.has(m.uniforms.map?.value))lamps.push({at:0,set:k=>{uniform.value=k}})
      else continue
      const full=m.color?.clone()
      lamps.at(-1).set(0)
    }
  })
}

// Anything else that can wait until the visitor is walking.
export function later(rooms,run){
  return new Promise((resolve,reject)=>{
    queue.push({rooms:typeof rooms==='string'?[rooms]:rooms,run,resolve,reject,tries:0,after:0,turn:turn++})
    if(begun&&opening)dispatch()
  })
}
// The line is back. Nobody has to sit out the rest of a long pause.
globalThis.window?.addEventListener?.('online',()=>{for(const job of queue)job.after=0;told=false})
// Resolves once nothing is on its way any more.
export const furnished=()=>new Promise(resolve=>listeners.push(resolve))

// Metres to the nearest of these rooms. A door behind the visitor is further.
export function rank(rooms,{x,z},yaw){
  let least=Infinity
  const here=roomAt({x,z})
  for(const room of rooms){
    const door=doors[room]
    if(room===here||room==='Investigations'&&here==='passage')return -1
    const dx=(door?.[0]??0)-x,dz=(door?.[1]??0)-z,away=Math.hypot(dx,dz)||1
    least=Math.min(least,away+3*(1+(dx*Math.sin(yaw)+dz*Math.cos(yaw))/away))
  }
  return least
}

const at=new T.Vector3(),facing=new T.Quaternion(),angle=new T.Euler(0,0,0,'YXZ')
function look(camera){
  at.copy(camera.position);facing.copy(camera.quaternion);angle.setFromQuaternion(facing)
}
function dispatch(){
  while(going.size<(opening?idle:hands)){
    let next=null,least=Infinity,ahead=Infinity
    for(const job of queue){
      if(job.after>clock)continue
      const score=rank(job.rooms,at,angle.y)+job.turn*1e-4
      if(score<least){least=score;next=job}
    }
    // During the walk the nearest room has the line to itself until its pictures
    // are here.
    if(!opening)for(const job of going)ahead=Math.min(ahead,rank(job.rooms,at,angle.y))
    if(!next||least>ahead+.5)return
    queue.splice(queue.indexOf(next),1)
    going.add(next)
    next.run().then(next.resolve,error=>{
      // A tunnel, a dropped line, or a server that has too much to do. Ask again,
      // each time a little later, and go on asking. The visitor hears about it once.
      const away=error?.cause instanceof TypeError||/HTTP (?:5|408|425|429)/.test(error?.message)
      if(++next.tries<5||away){
        next.after=clock+Math.min(48,1.5*2**next.tries);queue.push(next)
        if(next.tries===5&&!told){told=true;report(error)}
        return
      }
      stats.failed++
      report(error)
      next.reject(error)
    }).finally(()=>{going.delete(next);dispatch()})
  }
}

// Once a frame. Pictures go up one at a time and, if the visitor stops for a
// moment, while they stand still, so that no step has to wait for one.
export function updateMedia(dt,camera){
  if(opening)return
  clock+=dt
  for(let i=lamps.length;i--;){
    const lamp=lamps[i],u=Math.min(1,(lamp.at+=dt)/glow)
    lamp.set(u*u*(3-2*u))
    if(u===1)lamps.splice(i,1)
  }
  const moved=at.distanceToSquared(camera.position)>4e-6||facing.angleTo(camera.quaternion)>.002
  still=moved?0:still+dt
  breath-=dt
  look(camera)
  if(queue.length)dispatch()
  const next=rack[0]
  if(!next){
    if(listeners.length&&!queue.length&&!going.size)for(const done of listeners.splice(0))done()
    return
  }
  if(breath>0||still<.12&&clock-next.since<patience)return
  if(ahead(next.p))return
  rack.shift()
  breath=.06
  develop(place(next.p))
  next.resolve()
}
