import {readRecord} from '../records.js'
import * as T from 'three'
import {amber,mint,paper,exposure} from '../room-print.js'
import {galleryNames} from '../guide-doors.js'
export const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
export const smooth=u=>{u=clamp(u);return u*u*(3-2*u)}
export {amber,mint,paper}
export const fields={voice:-13,time:0,photo:13}
export const floorAt=x=>x< -6.5?'voice':x>6.5?'photo':'time'
export const ink=c=>new T.MeshBasicMaterial({color:c})
export function label(c,s,x,y,size,color=paper,align='left',width=2000,font='Menlo,monospace'){
  c.font=size+'px '+font;c.textAlign=align;c.fillStyle=color;c.textBaseline='middle';c.fillText(s,x,y,width)
}
export function checked(path,sha){
  return readRecord(path,sha,{redirect:'error'})
}
export async function texture(path,hashes,tiles=1){
  const img=new Image(),url=URL.createObjectURL(new Blob([await checked('/walk/lab'+path,hashes[path])],{type:'image/jpeg'}))
  try{img.src=url;await img.decode()}finally{URL.revokeObjectURL(url)}
  const t=new T.Texture(img)
  if(tiles!==1){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(tiles,tiles)}
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.needsUpdate=true
  return t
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
export async function architecture(scene,hashes){
  const [wood,metal,rock]=await Promise.all(['dark_wooden_planks','metal_plate_02','sandstone_blocks_04'].map(s=>texture('/'+s+'/diff_1k.jpg',hashes,2)))
  wood.repeat.set(9,3)
  const oak=new T.MeshStandardMaterial({map:wood,roughness:.64,color:0xcbb497})
  const brass=new T.MeshStandardMaterial({map:metal,roughness:.5,color:0xd7a678,metalness:.28})
  const black=new T.MeshStandardMaterial({color:0x334046,map:metal})
  const stone=new T.MeshStandardMaterial({map:rock,color:0x667176})
  const strip=ink(0xffda97),lamp=ink(0xfff1ca)
  plane(scene,41,14,0,0,5,oak).rotation.x=-Math.PI/2
  box(scene,41,.1,14,0,6.53,5,black)
  const fins=[]
  for(let i=-49;i<=49;i++)fins.push([.055,.19,12,i*.4,6.42,5.5])
  bank(scene,brass,fins)
  for(const s of [-1,1]){
    // Lap the end walls by 10 mm at both corners.
    box(scene,.28,7,13,s*19.63,3,5,stone)
    const rows=[]
    for(let i=0;i<48;i++)rows.push([.08,5.9,.065,s*19.48,3,.15+i*.23])
    bank(scene,brass,rows)
  }
  const groups={}
  const titles={voice:['01','102:38:20    /    98 CUTS'],time:['02','102:38:30  —  102:38:53'],photo:['03','MAGAZINE 40 S    /    EVA']}
  for(const [name,x] of Object.entries(fields)){
    const g=new T.Group();scene.add(g);g.position.x=x;groups[name]=g
    const [num,tag]=titles[name]
    box(g,13,7,.25,0,3,-.24,stone)
    box(g,11.56,4.98,.32,0,2.98,.02,black)
    box(g,11.4,4.8,.06,0,2.98,.185,ink(0x091312))
    const housing=[]
    for(const s of [-1,1]){
      for(let i=0;i<9;i++)housing.push([.037,6.45,.36+i*.01,s*(5.96+i*.061),3.22,.1])
      housing.push([.046,4.99,.17,s*5.79,2.98,.18])
      box(g,.019,4.95,.019,s*5.744,2.98,.26,strip)
      fade(g,1,6,s*5.744,3,.3,0xffad55,.29)
    }
    for(const y of [.46,5.5])housing.push([11.72,.07,.3,0,y,.22])
    housing.push([11.18,.60,.04,0,4.945,.222],[9.54,.58,.116,0,5.54,.397])
    box(g,11.72,.44,.4,0,.22,.12,black)
    box(g,11.2,.027,.028,0,.15,.35,strip)
    const pool=fade(g,16,7,0,.01,1.1,0xffbb75,.45);pool.rotation.x=-Math.PI/2
    const glow=fade(g,13,5,0,.012,3.5,0x5cadba,.19);glow.rotation.x=-Math.PI/2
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
      for(const s of [-1,1])housing.push([.028,.50,.028,x+s*.86,6.243,.65])
      box(g,2.2,.15,.42,x,5.93,.65,brass)
      box(g,2.11,.042,.22,x,5.846,.7,lamp)
      fade(g,3.1,.98,x,5.79,.88,0xffc270,.62)
    }
    bank(g,brass,housing)
    const light=new T.PointLight(0xffcc91,24,11);light.position.set(0,4.35,2.9);g.add(light)
    const marks=[]
    for(let i=-25;i<=25;i++)marks.push([.012,.005,i%5===0?.2:.081,i*.219,.012,6.95])
    bank(g,strip,marks)
    const edge=screen(g,11,.52,0,.013,7.38,2048,98,(c,w,h)=>{
      c.fillStyle='#17201e';c.fillRect(0,0,w,h)
      label(c,name==='time'?'←    The missing voice              Walk forward and the tapes start              Beyond the photograph    →':name==='voice'?'captions                    clocks                    sound                    one voice, maybe':'found by title                    found by picture                    5930                    the next picture    →',w/2,h/2,34,amber,'center',1930)
    })
    edge.mesh.rotation.x=-Math.PI/2
    if(name==='time'){
      for(const sign of [-1,1])box(g,4.94,6.52,.22,sign*4.03,3.24,11.36,stone)
      box(g,3.12,2.55,.22,0,5.225,11.36,stone)
      continue
    }
    box(g,13,6.52,.22,0,3.24,11.36,stone)
  }
  return {groups,brass,black,strip,oak,stone}
}
