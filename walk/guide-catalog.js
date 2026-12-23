import * as T from 'three'
import {subjects,isSearch} from './guide-intent.js'
import {searchPrints} from './guide-search.js'
import {facing} from './develop.js'

// Membership comes from the reviewed catalogue. Order comes from the same
// search used in the room, including its restrictions on recognisable people.
const controllers=['S69-39817','S69-39601']
const groups={
  houston:['Houston',['mission control','controllers'],['S69-39600',...controllers]],
  controllers:['Flight controllers',['controllers'],controllers],
  crew:['Inside the spacecraft',['crew'],['AS11-36-5291','AS11-36-5393','AS11-36-5396']]
}
// A literal search for “first step” leads to an orbital rendezvous. Retrieve
// one detail from each of three distinct sets of Magazine 40 exposures.
const firstSteps=[
  ['Ladder','astronaut ladder',['AS11-40-5866','AS11-40-5867','AS11-40-5868']],
  ['Boot print','footprint',['AS11-40-5877','AS11-40-5878','AS11-40-5879']],
  ['Boot','boot',['AS11-40-5880']]
]

function reviewedRanks(book,rows,words,frames){
  const q=book.find(words)
  if(!q?.parts.length||q.text!==words||q.claim)return []
  const answer=book.ask(q)
  while(answer.consult());
  const scores=answer.p.map((p,i)=>frames.includes(rows[i]?.frame)?p:0)
  return book.choose(scores,answer.feeling)
}

export function selectPrints(kind,book,rows,study){
  if(isSearch(kind))return searchPrints(kind.slice(7),book,rows)
  if(kind==='first_steps'){
    const seats=firstSteps.map(([,words,frames])=>reviewedRanks(book,rows,words,frames)[0])
    if(seats.includes(undefined))return null
    return {label:'First steps on the Moon',seats,roles:firstSteps.map(([role])=>role),
      note:'Look at the astronaut coming down the ladder, then compare the boot with the mark in the dust. These are separate exposures. None shows Armstrong’s first step.'}
  }
  // Give an ambiguous team request a useful first view. Each seat has
  // to pass the same reviewed group search as a subsequent narrow query.
  if(kind==='team'){
    const seats=['crew','controllers','houston'].map(group=>selectPrints(group,book,rows)?.seats[0])
    if(seats.includes(undefined)||new Set(seats).size!==3)return null
    return {label:'Flight crew and Houston',seats}
  }
  if(subjects.includes(kind)){
    const q=book.find(kind)
    if(q?.claim||q?.text!==kind||q.parts.length!==1)return null
    const answer=book.ask(q)
    while(answer.consult());
    const seats=book.choose(answer.p,answer.feeling,3)
    return seats.length&&seats.every(i=>rows[i])?{label:kind,seats}:null
  }
  if(Object.hasOwn(groups,kind)){
    const [label,words,frames]=groups[kind]
    const lists=words.map(word=>reviewedRanks(book,rows,word,frames))
    const seats=new Set()
    for(let rank=0;rank<frames.length;rank++)for(const list of lists)
      if(list[rank]!=null)seats.add(list[rank])
    return seats.size?{label,seats:[...seats]}:null
  }
  // The comparison table's first results are not the de-duplicated
  // companions on the ordinary easel. Keep the anchor fixed across changes.
  const {atlas,photo}=study??{}
  if(!atlas?.captionQuery||!['image','title','next','overlap'].includes(kind))return null
  const a=atlas.a,shelf=atlas.shelves[a]
  const b=kind==='image'?shelf.image?.[0]:kind==='title'?shelf.mixed?.[0]:shelf.next?.[0]
  if(rows[a]?.frame!=='AS11-40-5930'||b===a)return null
  for(const i of [a,b]){
    const row=rows[i]
    if(!row||row.id!==atlas.shelves[i]?.id||row.sha!==atlas.shelves[i]?.sha||row.frame!==atlas.cells[i]?.[0])return null
  }
  if(kind==='image'&&shelf.image[2]===1)return {label:'DINOv2 · closest image',seats:[a,b]}
  if(kind==='title'&&shelf.mixed[3]===1)return {label:'SigLIP 2 · closest to the title',seats:[a,b]}
  if(!['next','overlap'].includes(kind)||b!==atlas.b||rows[b].frame!=='AS11-40-5931')return null
  const count=shelf.links.find(([i])=>i===b)?.[1]
  if(photo?.a?.sha!==rows[a].sha||photo?.b?.sha!==rows[b].sha||!count||count!==photo.points?.length)return null
  const pair=photo.points[0]
  if(pair?.length!==4||pair.some(x=>!Number.isFinite(x)||x<0||x>1))return null
  return {label:kind==='next'?'Next on the roll':count+' shared points',seats:[a,b],pair}
}

// The end-wall enlargement stays where it is. When the two searches
// agree, lift a single copy and keep both decisions on its label.
export function relatedPrints(atlas,source){
  if(!source||atlas.byId(source.id)!==source)return null
  const image=atlas.neighbour(source,'image'),title=atlas.neighbour(source,'title')
  if(!image||!title||atlas.evidence(source,image)?.image!==1||atlas.evidence(source,title)?.title!==1)return null
  const prints=[...new Set([source,image,title])]
  const movable=prints.filter(p=>p.index!==1360)
  const roles=movable.map(p=>p===source?'Source':p===image&&p===title?'Image + title':p===image?'DINOv2':'SigLIP 2')
  const short=p=>p.frame.split('-').at(-1)
  const note=image===title?'Both searches chose '+short(image)+' for '+short(source)+'.':
    'For '+short(source)+', DINOv2 chose '+short(image)+' by image. SigLIP 2 chose '+short(title)+' by catalogue title.'
  return {label:'Image and title matches for '+short(source),seats:movable.map(p=>p.index),roles,
    note:note+(prints.length!==movable.length?' Frame 6674 stays on the end wall.':'')}
}

export function matchingMount(row,mounts){
  const m=mounts.get(row.id)
  return m&&m.id===row.id&&m.frame===row.frame&&m.hash===row.sha?m:null
}

// The enlarged print is a moving quad. Its vertices run from lower left
// counterclockwise. The registered scans use top-left image coordinates.
export function onPrint(mesh,x,y){
  const pos=mesh.geometry.attributes.position
  const point=new T.Vector3().fromBufferAttribute(pos,0)
  const right=new T.Vector3().fromBufferAttribute(pos,1).sub(point)
  const up=new T.Vector3().fromBufferAttribute(pos,3).sub(point)
  const n=new T.Vector3().crossVectors(right,up).normalize()
  return point.addScaledVector(right,x).addScaledVector(up,1-y).addScaledVector(n,.003).applyMatrix4(mesh.matrixWorld)
}

function visible(p,camera){
  const v=p.clone().project(camera)
  return Math.abs(v.x)<1&&Math.abs(v.y)<1&&Math.abs(v.z)<1?v:null
}

function connection(scene){
  const group=new T.Group(),color=0xffcf80
  const line=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]),
    new T.LineBasicMaterial({color}))
  line.frustumCulled=false
  const rings=[0,1].map(()=>new T.Mesh(new T.RingGeometry(.009,.011,28),new T.MeshBasicMaterial({color})))
  group.add(line,...rings);scene.add(group)
  return {
    update(camera,meshes,pair){
      const {position}=line.geometry.attributes
      for(let i=0;i<2;i++){
        const point=onPrint(meshes[i],pair[2*i],pair[2*i+1])
        rings[i].position.copy(point)
        rings[i].quaternion.copy(camera.quaternion)
        position.setXYZ(i,point.x,point.y,point.z)
      }
      position.needsUpdate=true
    },
    close(){
      group.removeFromParent()
      for(const o of group.children){o.geometry.dispose();o.material.dispose()}
    }
  }
}

function travel(scene,camera,row,wall,atlas){
  // The copy borrows an already verified texture. Neither its lifetime nor
  // its transform affects the wall print. The copy never covers the horizon.
  const geometry=new T.PlaneGeometry(1,1)
  if(!wall){
    const uv=geometry.attributes.uv,[x,y,w,h]=row.crop
    for(let i=0;i<4;i++)uv.setXY(i,(x+(i%2)*w)/atlas.image.width,1-(y+Math.floor(i/2)*h)/atlas.image.height)
  }
  const page=new T.Mesh(geometry,new T.MeshBasicMaterial({
    map:wall?.mesh.material.map??atlas,transparent:true,depthWrite:false,toneMapped:false
  }))
  const border=new T.Group()
  const brass=new T.MeshBasicMaterial({color:0xffd591,toneMapped:false})
  const strip=new T.BoxGeometry(1,1,1)
  let drawn=false,delivered=false
  if(wall){
    const {width:w,height:h}=wall.mesh.geometry.parameters
    for(const s of [-1,1])for(const t of [-1,1]){
      const horizontal=new T.Mesh(strip,brass),vertical=new T.Mesh(strip,brass)
      horizontal.scale.set(.39,.032,.01);vertical.scale.set(.032,.29,.01)
      horizontal.position.set((w/2-.195)*s,h/2*t,.058)
      vertical.position.set(w/2*s,(h/2-.145)*t,.058)
      border.add(horizontal,vertical)
    }
    border.children[0].onAfterRender=(renderer,scene,cam)=>{
      if(cam===camera&&facing(renderer))drawn=true
    }
    wall.mesh.add(border)
  }
  scene.add(page)
  function update(dt){
    const size=2*.46*Math.tan(camera.fov*Math.PI/360)/camera.zoom
    const width=size*Math.min(.19,camera.aspect*.19),height=width*row.h/row.w
    page.position.set(-.43*size*camera.aspect+width*.5,-.31*size+height*.5,-.46).applyMatrix4(camera.matrixWorld)
    page.scale.set(width,height,1)
    page.quaternion.copy(camera.quaternion)
    const centre=drawn&&wall.mesh.getWorldPosition(new T.Vector3())
    const view=centre&&camera.position.z< -8&&centre.distanceTo(camera.position)<7&&visible(centre,camera)
    const matched=!!view&&Math.abs(view.x)<.8&&Math.abs(view.y)<.8
    drawn=false
    if(matched)delivered=true
    if(delivered)page.material.opacity=Math.max(0,page.material.opacity-dt*3)
    page.visible=page.material.opacity>0
    return matched
  }
  update(0)
  return {row,update,close(){
    border.removeFromParent();strip.dispose();brass.dispose()
    page.removeFromParent();page.material.dispose();geometry.dispose()
  }}
}

export function createCatalog({asking,photos,descent,camera,scene,atlas}){
  const gallery=photos.asked,rows=gallery.rows
  let kind=null,request=0,selection=null,shown=[],failed=[],locked=null,held=null,copy=null,matched=false,line
  const wallFor=row=>matchingMount(row,descent.mounts)
  function clear(){
    kind=selection=locked=held=null
    shown=[];failed=[]
    gallery.mark(null)
    line?.close();line=null
  }
  function release(){
    if(copy){gallery.study.selectPhoto(null);copy.close();copy=null}
    matched=false
  }
  function stop(){
    ++request
    if(selection&&gallery.selection===selection.seats)asking.dismiss()
    clear();release()
  }
  async function present(name,signal,source){
    const ticket=++request
    if(signal?.aborted)return false
    const book=gallery.book??await gallery.load()
    if(!book||signal?.aborted||ticket!==request)return false
    const result=name==='related'?relatedPrints(atlas,source):selectPrints(name,book,rows,gallery.study)
    if(!result||!asking.present(result.label,result.seats,result.roles))return false
    clear();release()
    kind=name;selection=result
    return true
  }
  function focus(frame=held){
    if(!selection||gallery.selection!==selection.seats)return null
    const item=shown.find(s=>s.row.frame===frame)
    if(!item)return null
    const {row,index}=item
    locked=held=row.frame
    gallery.mark(index)
    return {frame:row.frame,id:row.id,detail:row.label,wall:!!wallFor(row)}
  }
  function carry(frame=held){
    const item=focus(frame)
    if(!item)return null
    const row=shown.find(s=>s.row.frame===frame).row
    if(!gallery.study?.selectPhoto(row))return null
    copy=travel(scene,camera,row,wallFor(row),photos.contactSheet)
    asking.dismiss()
    clear()
    return item
  }
  function update(dt){
    if(copy){
      if(gallery.study.selected==null)release()
      else matched=copy.update(dt)
    }
    if(!selection)return
    if(gallery.selection!==selection.seats){clear();return}
    shown=[];failed=[]
    const meshes=[]
    for(const index of selection.seats){
      const row=rows[index],{failed:missing,mesh}=gallery.display(index)
      if(missing)failed.push(row.frame)
      if(!mesh)continue
      const centre=visible(onPrint(mesh,.5,.5),camera)
      if(!centre||!visible(onPrint(mesh,.08,.08),camera)||!visible(onPrint(mesh,.92,.92),camera)||
         !visible(onPrint(mesh,.08,.92),camera)||!visible(onPrint(mesh,.92,.08),camera))continue
      shown.push({index,row,x:centre.x,y:centre.y});meshes.push(mesh)
    }
    if(selection.pair&&meshes.length===2){
      line??=connection(scene)
      line.update(camera,meshes,selection.pair)
    }else if(line){line.close();line=null}
    shown.sort((a,b)=>camera.aspect<1?b.y-a.y:a.x-b.x)
    const inView=frame=>shown.find(s=>s.row.frame===frame)
    if(!inView(locked))locked=null
    const target=inView(locked??gallery.held?.frame)
    held=target?.row.frame??null
    gallery.mark(target?.index)
  }
  function snapshot(){
    const target=shown.find(s=>s.row.frame===held)?.row??copy?.row
    return {kind,ready:!!selection&&shown.length===selection.seats.length,note:selection?.note,
      frames:shown.map(s=>s.row.frame),held,failed:[...failed],carried:copy?.row.frame??null,
      matched,mounted:matched?copy.row.frame:null,detail:target?.label??null}
  }
  return {present,focus,carry,stop,snapshot,update,steer:asking.steer}
}
