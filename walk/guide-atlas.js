import {isFrame,rooms} from './guide-intent.js'

// The print, the study and the wall all use the same catalogue index. Resolve
// the permanent mount here even while a search has lifted a copy into the air.
const suffixPattern=/^(?:\d{4,5}|5882A)$/
const ordinal=['first','second','third','fourth','fifth','sixth','seventh','eighth']

function position(index,y){
  if(index===1360)return {bay:null,column:null,row:null,location:'The large print hangs above the far end of the aisle.'}
  // Five columns per bay. Facing the opposite wall reverses the columns.
  // The installation alternates up and down, so take the row from its height.
  const bay=1+Math.floor(index/40),c=Math.floor(index%40/8)
  const column=bay<=17?1+c:5-c
  const row=1+Math.round((y-.5)/.45)
  const vertical=row===1?'bottom':row===8?'top':ordinal[row-1]
  const location='Bay '+bay+', '+ordinal[column-1]+' column from the left, '+vertical+' row'+(row===1||row===8?'.':' from the bottom.')
  return {bay,column,row,location}
}

function unique(map,key,index){
  map.set(key,map.has(key)?null:index)
}

export function createAtlas(vault){
  const rows=vault?.asked?.rows??[]
  const frames=new Map(),ids=new Map(),points=new Map()
  for(const [i,row] of rows.entries()){
    if(!isFrame(row?.frame)||typeof row.id!=='string'||!row.id)continue
    unique(ids,row.id,i)
    unique(frames,row.frame,i)
    const suffix=row.frame.split('-').at(-1)
    if(suffixPattern.test(suffix))unique(frames,suffix,i)
  }
  const indexed=i=>Number.isInteger(i)&&!!rows[i]&&ids.get(rows[i].id)===i&&frames.get(rows[i].frame)===i

  // Never borrow the next mount on the wall or step across a magazine gap.
  // NASA's S69 identifiers, 5882A and the Navy splashdown image have no
  // unambiguous next exposure in this installation.
  function adjacent(i,delta){
    const parts=rows[i].frame.match(/^(AS11-\d{2}-)(\d{4})$/)
    return parts?frames.get(parts[1]+(Number(parts[2])+delta)):null
  }

  // The display case skips repeated candidates. Only the study stores first
  // results, including the rank in each method and the identity of each scan.
  function shelf(i){
    const study=vault.asked.study?.atlas,row=rows[i],s=study?.shelves?.[i]
    return indexed(i)&&row.sha&&s?.id===row.id&&s.sha===row.sha&&study.cells?.[i]?.[0]===row.frame?s:null
  }
  function nearest(i,mode){
    const s=shelf(i),image=mode==='image'
    if(!s||!image&&vault.asked.study.atlas.captionQuery!==true)return null
    const match=image?s.image:s.mixed
    if(!Array.isArray(match)||match[image?2:3]!==1||match[0]===i||!shelf(match[0]))return null
    return match[0]
  }

  function comparison(i){
    const {partner:j,reason,support}=rows[i]
    if(!indexed(j)||j===i)return null
    const frame=rows[j].frame
    if(reason==='overlap'&&Number.isInteger(support)&&support>0){
      return {reason,support,partner:frame,relation:'This scan shares '+support+' matched points with '+frame+'.'}
    }
    if(reason==='next'&&support===0&&adjacent(i,1)===j){
      return {reason,support,partner:frame,relation:'The next frame number on this roll is '+frame+'.'}
    }
    if(reason==='visual'&&support===0){
      return {reason,support,partner:frame,relation:'The display case pairs this print with '+frame+' by visual similarity.'}
    }
    return null
  }

  function get(i){
    if(!indexed(i))return null
    if(points.has(i))return points.get(i)
    const {id,frame,label}=rows[i]
    const mount=vault.point?.(i)
    if(mount?.id!==id||!mount.point||typeof label!=='string'||!label.trim())return null
    const {x,y,z}=mount.point
    if(![x,y,z].every(Number.isFinite)||x<8||x>56||Math.abs(z-3.6)>5||y<.5||y>4.24)return null
    const address=position(i,y)
    const match=comparison(i)
    const facts=[]
    if(frame==='AS11-40-5930')facts.push('Follow the horizon to the right edge. That sliver of gold is part of Eagle. One exposure later, you can see the whole lander.')
    if(frame==='AS11-40-5903')facts.push('Look in Aldrin’s visor. The photographer is in the picture too.')
    if(match)facts.push(match.relation)
    if(rows[i].note)facts.push(rows[i].note)
    facts.push(address.location)
    const image=nearest(i,'image'),title=nearest(i,'title')
    if(image!=null&&rows[image].frame!==match?.partner)facts.push('DINOv2 puts '+rows[image].frame+' closest to this picture.')
    if(title!=null)facts.push('Searching with the catalogue title in SigLIP 2 brings up '+rows[title].frame+' first.')
    const point=Object.freeze({room:rooms.photographs,stop:'photographs',x,y,z,
      id,frame,name:frame,index:i,detail:label,...address,...match,facts:Object.freeze(facts)})
    points.set(i,point)
    return point
  }
  const byId=id=>get(ids.get(id))
  function find(value){
    if(Number.isSafeInteger(value))value=String(value)
    if(typeof value!=='string')return null
    return get(frames.get(value.trim().toUpperCase()))
  }
  function neighbour(point,mode){
    if(!point||byId(point.id)!==point)return null
    const i=point.index
    if(mode==='next'||mode==='previous')return get(adjacent(i,mode==='next'?1:-1))
    if(mode==='match')return point.partner?find(point.partner):null
    if(mode==='image'||mode==='title')return get(nearest(i,mode))
    return null
  }
  function evidence(a,b){
    if(!a||!b||a===b||byId(a.id)!==a||byId(b.id)!==b)return null
    const s=shelf(a.index)
    if(!s||!shelf(b.index)||!vault.asked.study.atlas.captionQuery)return null
    const entry=[s.image,s.mixed,s.next,...(s.links??[])].find(r=>r?.[0]===b.index)
    if(!entry||!entry.slice(2,4).every(n=>Number.isSafeInteger(n)&&n>0&&n<rows.length)||entry.length!==4)return null
    const points=s.links?.find(r=>r[0]===b.index)?.[1]
    return {image:entry[2],title:entry[3],points:Number.isSafeInteger(points)&&points>0?points:0}
  }
  return Object.freeze({find,byId,neighbour,evidence})
}
