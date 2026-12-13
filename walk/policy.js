// One immutable recording per activation. All times are seconds on one
// monotonic playback clock. Positions are metres in the joined installation.
export const rooms={rail:'Shadow',wall:'Shadow',rack:'The Photographs',
  sleeve:'The Descent',desk:'The First Step'}
export const radii={rail:7,wall:3.5,rack:5.8,sleeve:2.9,desk:4.5}
export const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
export const railPoint=t=>[-2.84+((t-369844)/77-.5)*3852*8.66/4096,4.28,-6.395]
export function mounted(r,room,p,eye){
  if(room!==rooms[r.kind]||distance(p,eye)>radii[r.kind])return false
  // The far side of the solid recorder cannot address a listener.
  return r.kind!=='desk'||(eye[0]-p[0])*(p[0]+17.6)+(eye[2]-p[2])*(p[2]-3.6)>0
}

export function selector(rows){
  const issued=new Set(),known=new Set()
  const engaged=new Map()
  let priorX=null,inbound=false
  let earliest=0,prior=0
  function reserve(now,gap){
    if(!Number.isFinite(now)||!Number.isFinite(gap)||now<prior||gap<0)throw Error('Clock reversal')
    prior=now
    earliest=Math.max(earliest,now+gap)
  }
  function recognize(id){
    if(typeof id==='string'&&id.startsWith('radio-'))known.add(id)
  }
  function ready(now){return now>=earliest}
  function leave(room,eye){
    if(room==='The Photographs'){
      if(priorX===null)priorX=eye[0]
      else if(Math.abs(priorX-eye[0])>.20){
        inbound=eye[0]<priorX
        priorX=eye[0]
      }
    }else{priorX=null;inbound=false}
    for(const [anchor,r] of engaged)
      if(rooms[r.kind]!==room||distance(eye,r.p)>radii[r.kind]+.6)engaged.delete(anchor)
  }
  function select(now,room,eye,position){
    if(!ready(now))return null
    reserve(now,.16)
    let result=null,best=Infinity,rail=false
    for(const r of rows){
      if(rooms[r.kind]!==room||issued.has(r.id)||known.has(r.id)||
          r.anchor&&(!known.has(r.anchor)||engaged.has(r.anchor)))continue
      if(r.kind==='rack'&&!!r.before!==inbound)continue
      if(r.kind==='rail'){
        if(rail)continue
        rail=true
      }
      const p=position(r)
      if(!p||p.length!==3||!p.every(Number.isFinite))throw Error('Unbound source')
      if(!mounted(r,room,p,eye))continue
      const d=distance(p,eye)
      // Ties preserve the order outwards from the mounted cut.
      const score=d
      if(score<best){
        best=score
        result={...r,p}
      }
    }
    return result
  }
  function issue(row){
    issued.add(row.id)
    if(row.kind==='wall'||row.kind==='rack')engaged.set(row.anchor,row)
  }
  return {recognize,ready,reserve,select,issue,leave}
}
