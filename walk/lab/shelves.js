import * as T from 'three'
import {clamp,box,plane,ink,screen,label,amber,mint,paper,texture} from './stage.js'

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
export const linkAt=(edge,count)=>clamp(Math.floor((2.75-edge)*count/1.99),0,Math.max(0,count-1))

export function shelves(g,kit,atlas){
  const rows=atlas.shelves
  if(!rows)return null
  const names=atlas.cells.map(cell=>cell[0])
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
        status.line=names[hit]+'   ·   '+rows[hit].links.length+(rows[hit].links.length===1?' geometric link':' geometric links')+'   ·   '+(picked===hit?'S   step back with this print':'Hold your gaze')
        status.ids=[rows[hit].id]
        status.evidence=names[hit]+'   '+rows[hit].label+'\nRank from 5930 by mixed score and image alone   '+atlas.ranks[hit].join(' / ')+'. Zero denotes the original print.'
        status.cell=hit
      }else status.line='Look at a print. A gold mark means another exposure shares features.'
      status.hint='Image rank from 5930   /   gold marks a link   /   S   bring the print out'
    }else{
      watch=null;still=0
      if(picked==null)return
      desk.visible=true
      desk.position.set(clamp(x,-3.51,3.51),2.24,.87)
      const anchor=rows[picked]
      // Spend the inward end of lateral travel on the available geometry.
      // Even the most connected frame has only eleven neighbours.
      const count=anchor.links.length
      const pick=linkAt(edge,count)
      const [title,peer]=edge>4.73?['MIXED',anchor.mixed]:edge>3.74?['IMAGE',anchor.image]:
        edge>2.75?['NEXT NUMBER',anchor.next]:['GEOMETRY',anchor.links[pick]]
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
          label(c,title+(title==='GEOMETRY'&&count?'  '+(pick+1)+'/'+count:''),w/2,55,40,mint,'center',588)
          label(c,peer?names[peer[0]]:'NO LINK',w-35,55,57,paper,'right')
        })
        foot.paint((c,w,h)=>{
          c.fillStyle='#152021';c.fillRect(0,0,w,h)
          label(c,peer?'IMAGE RANK   '+peer[2]+'      /      MIXED RANK   '+peer[3]+(peer[1]?'      /      '+peer[1]+' TIES':''):'NO CORRESPONDING RECORD IN THIS TEST',w/2,38,45,amber,'center',1640)
          label(c,'GEOMETRY        /        NEXT NUMBER        /        IMAGE        /        MIXED',w/2,93,29,mint,'center')
        })
      }
      status.mode='compare';status.comparison=title
      status.line=issue||(loading?'Checking the scans…':peer?anchor.label:'This search has no result here. Absence of a match cannot rule out overlap.')
      status.hint='Move inward for geometry, outward for rankings   /   S   return the print'
      status.ids=[anchor.id,...(peer?[rows[peer[0]].id]:[])]
      status.evidence=names[picked]+'   '+anchor.label+'\n'+title+'   '+(peer?names[peer[0]]+'   '+rows[peer[0]].label:'No eligible match.')+
        '\n'+anchor.links.length+' accepted links. Walking inward visits the links in descending order of local ties from projective or epipolar tests. No independent depth or timing follows.'+
        '\nThe sequence check uses the next number on the same Apollo magazine. Mixed and image ranks exclude the anchor.'
      status.loaded=panels.map(p=>p.visible)
    }
    status.picked=picked
    if(prev&&!desk.visible)retire()
  }
  return {reset,update}
}
