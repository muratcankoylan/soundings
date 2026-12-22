import * as T from 'three'
import {roomAt} from './view.js'

// Every photograph, page and scanned surface on a wall comes through here. One
// digest is downloaded, decoded and sent to the graphics card once, however
// many rooms hang it. While the museum opens, only the first view waits for
// its pictures. The other rooms are built round empty mounts of the right size
// and theirs follow once the visitor can walk, nearest door first.
export const shadow='Shadow'
const doors={'The Descent':[0,-8],'The Photographs':[8,3.6],'The First Step':[-8,3.6],Investigations:[0,13.5]}
const hands=3,idle=8,patience=.9,glow=.9
const known=new Map(),queue=[],going=new Set(),rack=[],lamps=[],listeners=[]
const stats={fetched:0,hung:0,failed:0}
let told=false,opening=false,begun=false,clock=0,still=0,breath=0,turn=0,gpu=null,world=null,report=()=>{}

export const mediaStats=()=>({...stats,waiting:queue.length+going.size+rack.length,opening})
export function openMedia(renderer){opening=true;gpu=renderer}
// The first view has everything it needs. While it is being built the line is
// idle, so the next pictures may start.
export function beginMedia(camera){begun=true;look(camera);dispatch()}
// Called on the first frame. From here on the deferred pictures come in.
export function opened(scene,issue=()=>{}){opening=false;world=scene;report=issue}

// 'read' returns bytes that have passed their digest check. A picture that
// belongs to one passing moment has a signal. It is neither shared nor put off.
function picture(sha,read,{width,height,room=shadow,first=false,small=0,signal}={}){
  const shared=sha&&!signal,prior=shared?known.get(sha)?.deref():null
  if(prior){
    prior.rooms.add(room)
    return prior
  }
  const image=new Image(width,height),{source}=new T.Texture(image)
  const p={sha,read,signal,image,source,width,height,rooms:new Set([room]),hung:new Set(),small,later:opening&&!first&&!signal,
    hang({tiles=0,linear=false}={}){
      const t=new T.Texture(image)
      t.source=source
      if(!linear)t.colorSpace=T.SRGBColorSpace
      if(tiles){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(tiles,tiles)}
      t.anisotropy=4
      if(p.hung)p.hung.add(t)
      else{
        // The source keeps its version, so a second wall borrows the pixels
        // that are on the card already.
        t.version++
        if(opening)gpu?.initTexture(t)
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
  return p
}

// The finished picture, or, while the museum opens, its empty mount.
export async function print(sha,read,options){
  const p=picture(sha,read,options)
  if(!p.later||!opening)await p.ready
  return p
}

async function collect(p){
  const {image,signal}=p
  const blob=new Blob([await p.read()],{type:'image/jpeg'})
  const url=URL.createObjectURL(blob)
  stats.fetched++
  try{
    image.src=url
    // A picture that arrives during a walk is decoded off the main thread, the
    // way up the graphics card wants it. The element itself stays packed until
    // a label or the guide draws from it.
    if(p.later&&await upright())[p.bitmap]=await Promise.all([createImageBitmap(blob,flipped),loaded(image)])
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

// Some browsers accept these options and ignore them. Ask once, with a small
// picture that is white above and black below.
const flipped={imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'}
let answer
function upright(){
  return answer??=(async()=>{
    if(!gpu||typeof createImageBitmap!=='function')return false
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

function place(p){
  const {hung,source,bitmap,image}=p
  p.hung=null
  stats.hung++
  source.needsUpdate=true
  if(bitmap)source.data=bitmap
  for(const t of hung){
    t.version++
    if(bitmap)t.flipY=false
    gpu?.initTexture(t)
    // Labels, the guide and a lost graphics context go back to the element.
    t.flipY=true
  }
  source.data=image
  bitmap?.close()
  p.bitmap=null
  return hung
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
      // A tunnel, or a dropped line. Ask again, each time a little later, and
      // go on asking. The visitor hears about it once.
      const away=error?.cause instanceof TypeError||/HTTP 5/.test(error?.message)
      if(++next.tries<5||away){
        next.after=clock+Math.min(48,3*2**next.tries);queue.push(next)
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
  rack.shift()
  breath=.06
  develop(place(next.p))
  next.resolve()
}
