import {readRecord} from '../records.js'
import {print} from '../media.js'
import * as T from 'three'
import {amber,mint,paper,exposure} from '../room-print.js'
import {galleryNames} from '../guide-doors.js'
import {LAMP} from '../develop.js'
import {hall} from './hall.js'
export const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
export const smooth=u=>{u=clamp(u);return u*u*(3-2*u)}
export {amber,mint,paper}
export const fields={voice:-13,time:0,photo:13}
export const floorAt=x=>x< -6.5?'voice':x>6.5?'photo':'time'
export const ink=c=>new T.MeshBasicMaterial({color:c})
export function label(c,s,x,y,size,color=paper,align='left',width=2000,font='Menlo,monospace'){
  c.font=size+'px '+font;c.textAlign=align;c.fillStyle=color;c.textBaseline='middle';c.fillText(s,x,y,width)
}
// The digest decides whether a file is ours, whatever address it comes from.
export function checked(path,sha){
  return readRecord(path,sha)
}
export async function texture(path,hashes,tiles=1){
  const picture=await print(hashes[path],()=>checked('/walk/lab'+path,hashes[path]),{room:'Investigations'})
  return picture.hang({tiles:tiles===1?0:tiles})
}
export function plane(g,w,h,x,y,z,material){
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material)
  mesh.position.set(x,y,z);g.add(mesh);return mesh
}
export function screen(g,w,h,x,y,z,W,H,draw,dynamic=false){
  const map=document.createElement('canvas');map.width=W;map.height=H
  const c=map.getContext('2d'), t=new T.CanvasTexture(map)
  t.colorSpace=T.SRGBColorSpace
  if(dynamic){t.generateMipmaps=false;t.minFilter=T.LinearFilter}else t.anisotropy=4
  const mesh=plane(g,w,h,x,y,z,new T.MeshBasicMaterial({map:t}))
  function paint(fn){fn(c,W,H);t.needsUpdate=true}
  paint(draw)
  return {mesh,paint}
}
// All three study headers sit in the same brass reveal under the lights.
export function studyHeader(g,W,H,dynamic=false){
  return screen(g,9.50,.55,0,5.54,.46,W,H,()=>{},dynamic)
}
const unit=new T.BoxGeometry()
export function box(g,w,h,d,x,y,z,mat){
  const m=new T.Mesh(unit,mat)
  m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m
}
export function bank(g,mat,items){
  const mesh=new T.InstancedMesh(unit,mat,items.length),o=new T.Object3D()
  items.forEach(([w,h,d,x,y,z],i)=>{o.position.set(x,y,z);o.scale.set(w,h,d);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)})
  mesh.instanceMatrix.needsUpdate=true;g.add(mesh);return mesh
}
export function fade(g,w,h,x,y,z,tint,amount=.4){
  const cv=document.createElement('canvas');cv.width=cv.height=128
  const c=cv.getContext('2d'),grad=c.createRadialGradient(64,64,1,64,64,63)
  grad.addColorStop(0,'white');grad.addColorStop(.4,'#555');grad.addColorStop(1,'black')
  c.fillStyle=grad;c.fillRect(0,0,128,128)
  return plane(g,w,h,x,y,z,new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),transparent:true,color:tint,
    opacity:amount,depthWrite:false,blending:T.AdditiveBlending}))
}
// 'scans' are the pictures of wood, metal and stone that Shadow has loaded.
export async function architecture(scene,hashes,scans=null){
  const [wood,metal,stony]=scans?[scans.wood.diff,scans.metal.diff,scans.stone.diff]:
    await Promise.all(['dark_wooden_planks','metal_plate_02','sandstone_blocks_04'].map(s=>texture('/'+s+'/diff_1k.jpg',hashes,2)))
  const {oak,brass,black,stone}=hall({wood,metal,stone:stony},scans)
  const strip=ink(0xffda97),lamp=ink(0xfff1ca)
  strip.color.multiplyScalar(1.4);lamp.color.multiplyScalar(LAMP)
  plane(scene,41,14,0,0,5,oak).rotation.x=-Math.PI/2
  // Everything here is a box and none of them moves, so each finish is drawn at one
  // go: a row of [w,h,d,x,y,z] in the hall's own metres.
  const night=ink(0x091312),sets=new Map([stone,black,night,brass,strip,lamp].map(m=>[m,[]]))
  let left=0
  const put=(mat,w,h,d,x,y,z)=>sets.get(mat).push([w,h,d,left+x,y,z])
  put(black,41,.1,14,0,6.53,5)
  for(let i=-49;i<=49;i++)put(brass,.055,.19,12,i*.4,6.42,5.5)
  for(const s of [-1,1]){
    // Lap the end walls by 10 mm at both corners.
    put(stone,.28,7,13,s*19.63,3,5)
    for(let i=0;i<48;i++)put(brass,.08,5.9,.065,s*19.48,3,.15+i*.23)
  }
  const groups={}
  const titles={voice:['01','102:38:20    /    98 CUTS'],time:['02','102:38:30  —  102:38:53'],photo:['03','MAGAZINE 40 S    /    EVA']}
  for(const [name,x] of Object.entries(fields)){
    const g=new T.Group();scene.add(g);g.position.x=left=x;groups[name]=g
    const [num,tag]=titles[name]
    put(stone,13,7,.25,0,3,-.24)
    put(black,11.56,4.98,.32,0,2.98,.02)
    put(night,11.4,4.8,.06,0,2.98,.185)
    for(const s of [-1,1]){
      for(let i=0;i<9;i++)put(brass,.037,6.45,.36+i*.01,s*(5.96+i*.061),3.22,.1)
      put(brass,.046,4.99,.17,s*5.79,2.98,.18)
      put(strip,.019,4.95,.019,s*5.744,2.98,.26)
    }
    for(const y of [.46,5.5])put(brass,11.72,.07,.3,0,y,.22)
    put(brass,11.18,.60,.04,0,4.945,.222);put(brass,9.54,.58,.116,0,5.54,.397)
    put(black,11.72,.44,.4,0,.22,.12)
    put(strip,11.2,.027,.028,0,.15,.35)
    screen(g,11.15,.58,0,4.945,.246,2400,132,c=>{
      c.fillStyle='#101b1b';c.fillRect(0,0,2400,132)
      c.save();c.translate(-480,0);c.scale(.40,.42)
      exposure(c,name);c.restore()
      label(c,num,26,62,43,amber)
      label(c,galleryNames[name],408,63,81,paper,'left',1190,'Georgia,serif')
      label(c,tag,2360,70,38,mint,'right',755)
    })
    for(let j=0;j<5;j++){
      const x=(j-2)*2.34
      // Two drops per lamp connect its top at 6.005 to the 6.48 m soffit.
      for(const s of [-1,1])put(brass,.028,.50,.028,x+s*.86,6.243,.65)
      put(brass,2.2,.15,.42,x,5.93,.65)
      put(lamp,2.11,.042,.22,x,5.846,.7)
    }
    for(let i=-25;i<=25;i++)put(strip,.012,.005,i%5===0?.2:.081,i*.219,.012,6.95)
    // One reads this line while walking over it.
    const fine=1.75,edge=screen(g,11,.52,0,.013,7.38,2048*fine,98*fine,(c,w,h)=>{
      c.fillStyle='#17201e';c.fillRect(0,0,w,h);c.scale(fine,fine)
      label(c,name==='time'?'←    The missing voice              Walk forward and the tapes start              Beyond the photograph    →':name==='voice'?'captions                    clocks                    sound                    one voice, maybe':'found by title                    found by picture                    5930                    the next picture    →',1024,49,34,amber,'center',1930)
    })
    edge.mesh.rotation.x=-Math.PI/2
    if(name==='time'){
      for(const sign of [-1,1])put(stone,4.94,6.52,.22,sign*4.03,3.24,11.36)
      put(stone,3.12,2.55,.22,0,5.225,11.36)
      continue
    }
    put(stone,13,6.52,.22,0,3.24,11.36)
  }
  for(const [mat,rows] of sets)bank(scene,mat,rows)
  return {groups,brass,black,strip,oak,stone}
}
