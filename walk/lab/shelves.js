import * as T from 'three'
import {clamp,box,plane,ink,screen,label,amber,mint,paper,texture} from './stage.js'
import {steps} from '../keys.js'

// Reverse the alternating contact-sheet order. Zero is the print itself.
export function slot(rank){
  const j=Math.floor(rank/2)
  return [(rank%2?1:-1)*(3.36+j%17*.132),4.46-Math.floor(j/17)*.099]
}
export function rankAt(u,v){
  const col=Math.round((Math.abs(u)-3.36)/.132),row=Math.round((4.46-v)/.099)
  if(col<0||col>=17||row<0)return -1
  return (row*17+col)*2+(u>0?1:0)
}
export const tile={width:.121,height:.096,z:.27}
// Near the racks the prints have settled in DINOv2 order. Invert the
// installation transform once per request instead of testing 1,361 meshes.
function contactHit(ray,world){
  const inverse=new T.Matrix4().copy(world).invert()
  const eye=ray.ray.origin.clone().applyMatrix4(inverse)
  // One metre of the world ray in local coordinates. Keeping its length
  // makes the parameter t a world distance even under a scaled parent.
  const dir=ray.ray.at(1,new T.Vector3()).applyMatrix4(inverse).sub(eye)
  if(dir.z>=0)return null
  const t=(tile.z-eye.z)/dir.z
  if(!Number.isFinite(t)||t<ray.near||t>ray.far)return null
  const x=eye.x+t*dir.x,y=eye.y+t*dir.y
  const rank=rankAt(x,y)
  if(rank<0)return null
  const [u,v]=slot(rank)
  return Math.abs(u-x)<=tile.width/2&&Math.abs(v-y)<=tile.height/2?{rank,distance:t}:null
}
export const contactRank=(ray,world)=>contactHit(ray,world)?.rank??-1
export const nth=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]??'th')
export const linkAt=(edge,count)=>clamp(Math.floor((2.75-edge)*count/1.99),0,Math.max(0,count-1))

export function shelves(g,kit,atlas){
  const rows=atlas.shelves
  if(!rows)return null
  const names=atlas.cells.map(cell=>cell[0])
  const siglip=atlas.captionQuery?'SigLIP 2 · TITLE':'SigLIP 2 · IMAGE'
  const order=[]
  atlas.ranks.forEach((pair,i)=>{order[pair[1]]=i})
  const rim=new T.Group(),desk=new T.Group()
  g.add(rim,desk)
  const gold=ink(amber)
  for(const d of [-1,1]){
    box(rim,.134,.004,.004,0,d*.051,0,gold)
    box(rim,.004,.107,.004,d*.065,0,0,gold)
  }
  const grain=new T.InstancedMesh(new T.BoxGeometry(.033,.007,.007),gold,rows.length)
  grain.frustumCulled=false;g.add(grain)
  const m=new T.Matrix4()
  grain.count=0
  rows.forEach((p,i)=>{
      if(!p.links.length)return
      const [x,y]=slot(atlas.ranks[i][1])
      grain.setMatrixAt(grain.count++,m.makeTranslation(x-.039,y+.044,.292))
  })
  grain.instanceMatrix.needsUpdate=true
  box(desk,4.98,3.35,.076,0,0,0,kit.brass)
  box(desk,4.9,3.27,.059,0,0,.05,ink('#081112'))
  const panels=[-1,1].map(d=>plane(desk,1,1,d*1.2,.03,.09,new T.MeshBasicMaterial()))
  const head=screen(desk,4.76,.31,0,1.414,.09,1714,112,()=>{})
  const foot=screen(desk,4.76,.35,0,-1.38,.09,1714,126,()=>{})
  let picked=null,watch=null,still=0,current='',issue='',loading=false,serial=0
  // Keep at most the two photographs on the table. Discard a late fetch on
  // a change of selection so a rank can never accompany a stale image.
  function retire(){
    serial++;current='';issue='';loading=false
    for(const p of panels){
      p.visible=false
      p.material.map?.dispose()
      p.material.map=null
    }
  }
  async function put(i,side,token){
    const row=rows[i],k='/scan/'+i+'.jpg'
    const t=await texture(k,{[k]:row.sha})
    if(token!==serial){t.dispose();return}
    const p=panels[side]
    p.material.map=t;p.material.needsUpdate=true
    p.scale.set(Math.min(2.31,2.27*row.aspect),Math.min(2.27,2.31/row.aspect),1)
    p.visible=true
  }
  function reset(){
    desk.visible=grain.visible=rim.visible=false
    picked=watch=null;still=0
    if(current)retire()
  }
  reset()
  function update(x,z,dt,look,status,forced){
    const edge=Math.abs(x)
    const near=z<3.62&&edge>3.03
    const prev=desk.visible
    grain.visible=near;desk.visible=rim.visible=false
    if(forced!==undefined)picked=forced
    if(z>=7.65||!look){reset();return}
    if(near){
      const u=x-Math.tan(look.y)*(z-.27)
      const v=look.eye+Math.tan(look.x)*(z-.27)/Math.cos(look.y)
      const rank=rankAt(u,v)
      const hit=rank>=0&&rank<rows.length&&Math.cos(look.y)>0?order[rank]:null
      if(hit!==watch){watch=hit;still=0}
      if(hit!=null){
        still+=dt
        if(still>.48&&forced===undefined)picked=hit
        rim.visible=true;rim.position.set(...slot(rank),.32)
        const n=rows[hit].links.length
        status.line=names[hit]+(n?'   ·   shares ground with '+n+(n===1?' other':' others'):'')+'   ·   '+(picked===hit?'Step back and take it along.':'Keep looking and you can take it along.')
        status.ids=[rows[hit].id]
        status.evidence=names[hit]+'   '+rows[hit].label+'\n'+(hit===atlas.a?'This is the reference photograph.':
          'Rank for 5930   /   DINOv2   '+atlas.ranks[hit][1]+'   /   '+siglip+'   '+atlas.ranks[hit][0])
        status.cell=hit
      }else status.line='Look at one small print. A gold mark means another picture shares its ground.'
      status.hint=steps('Closest to 5930 at the top     ↓  step back to compare')
    }else{
      watch=null;still=0
      if(picked==null)return
      desk.visible=true
      desk.position.set(clamp(x,-3.51,3.51),2.24,.87)
      const anchor=rows[picked]
      // Spend the inward end of lateral travel on the available geometry.
      const count=anchor.links.length
      const pick=linkAt(edge,count)
      const [title,peer]=edge>4.73?['MIXED',anchor.mixed]:edge>3.74?['IMAGE',anchor.image]:
        edge>2.75?['NEXT NUMBER',anchor.next]:['GEOMETRY',anchor.links[pick]]
      const heading=title==='MIXED'?siglip:title==='IMAGE'?'DINOv2 · IMAGE':title
      const id=picked+'/'+title+'/'+peer?.[0]
      if(id!==current){
        retire();current=id;loading=true
        const token=serial
        const tasks=[put(picked,0,token)]
        if(peer)tasks.push(put(peer[0],1,token))
        Promise.all(tasks).then(()=>{if(token===serial)loading=false}).catch(()=>{
          if(token===serial){issue='A scan is unavailable. Its position stays blank.';loading=false}
        })
        head.paint((c,w,h)=>{
          c.fillStyle='#172526';c.fillRect(0,0,w,h)
          label(c,names[picked],35,55,57,amber)
          label(c,{MIXED:'found by '+(atlas.captionQuery?'title':'picture'),IMAGE:'found by picture','NEXT NUMBER':'next on the roll'}[title]??'shares ground'+(count?', '+(pick+1)+' of '+count:''),w/2,55,46,mint,'center',588,'Georgia')
          label(c,peer?names[peer[0]]:'nothing found',w-35,55,57,paper,'right')
        })
        foot.paint((c,w,h)=>{
          c.fillStyle='#152021';c.fillRect(0,0,w,h)
          label(c,peer?'By picture it comes '+nth(peer[2])+'. By '+(atlas.captionQuery?'title':'the other search')+' it comes '+nth(peer[3])+'.'+(peer[1]?' '+peer[1]+' points line up.':''):'This test found nothing to put beside it.',w/2,40,47,amber,'center',1640,'Georgia')
          label(c,'Step sideways: shared ground, next on the roll, by picture, by title',w/2,97,34,mint,'center',1640)
        })
      }
      status.mode='compare';status.comparison=title
      const explanation=title==='GEOMETRY'?(peer?`Look for a shared detail. ${peer[1]} points agree with the geometric test.`:
          'No geometric link for this print. The test can miss real overlaps.'):
        title==='NEXT NUMBER'?(peer?'The next number on the same roll. The time between exposures is unknown.':'The next frame number is missing from this collection.'):
        title==='IMAGE'?'DINOv2 looks for a similar view across the whole photograph.':
        atlas.captionQuery?'SigLIP 2 searched for “'+anchor.label+'”.':'SigLIP 2 searched with the photograph on the left.'
      status.line=issue||(loading?'Checking the scans…':explanation)
      status.hint=steps('←  →  another way to compare     ↓  put the print back')
      status.ids=[anchor.id,...(peer?[rows[peer[0]].id]:[])]
      status.evidence=[names[picked]+'   '+anchor.label,heading+'   '+(peer?names[peer[0]]+'   '+rows[peer[0]].label:'No eligible match.'),
        '',explanation,'',...(peer?['DINOv2 rank   '+peer[2]+'   /   SigLIP 2 rank   '+peer[3],
          'Both searches exclude the print on the left. Rank 1 is the closest result.']:[]),
        'The geometric test found '+count+' '+(count===1?'link':'links')+'. Move inward to see matches in order of shared points. A match cannot establish depth or time.'].join('\n')
      status.loaded=panels.map(p=>p.visible)
    }
    status.picked=picked
    if(prev&&!desk.visible)retire()
  }
  function panelAt(ray,ids){
    if(!desk.visible)return null
    const hit=ray.intersectObjects(panels.filter(p=>p.visible),false)[0]
    const id=hit&&ids[panels.indexOf(hit.object)]
    return id?{id,distance:hit.distance}:null
  }
  function contactAt(ray){
    const hit=contactHit(ray,g.matrixWorld)
    const id=hit&&rows[order[hit.rank]]?.id
    return id?{id,distance:hit.distance}:null
  }
  return {reset,update,panelAt,contactAt}
}
