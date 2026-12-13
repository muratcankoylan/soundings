// The playback surface reads this clock. No DOM, render loop, or hardware clock.
export const frameMs=16, span=98
function frame(seconds){
  const n=Math.round(seconds*1000/frameMs)
  if(!Number.isSafeInteger(n)||Math.abs(seconds*1000-n*frameMs)>.001)throw Error('Off tape grid')
  return n
}
export function review(rows,seed=0,log=null){
  if(!rows.length||!Number.isSafeInteger(seed)||seed<0)throw Error('Invalid reel')
  const index=new Map()
  const cells=rows.map((r,i)=>{
    const a=frame(r.begin), b=frame(r.end)
    const peak=atob(r.envelope)
    if(!r.id||index.has(r.id)||a>=b||peak.length!==96||typeof r.match!=='boolean')
      throw Error('Invalid recording')
    index.set(r.id,i)
    const onset=r.match?a+frame(r.sync):null
    if(r.match?(!Number.isFinite(r.sync)||onset<a||onset+span>b):r.sync!==null)
      throw Error('Invalid alignment')
    return {a,b,onset,peak}
  })
  const first=Math.min(...cells.map(r=>r.a))-32, last=Math.max(...cells.map(r=>r.b))+32
  const period=last-first
  const events=new Map()
  function at(time,i,rule){
    if(!events.has(time))events.set(time,[])
    events.get(time).push([rule,i])
  }
  cells.forEach(({a,b,onset},i)=>{
    at(a,i,'enter');at(b,i,'leave')
    if(onset!==null){at(onset,i,'match');at(onset+span,i,'release')}
  })
  let tick=0, carry=0, retained=null
  const now=()=>first+(tick+seed%period)%period
  function advance(seconds){
    if(!Number.isFinite(seconds)||seconds<0||seconds>3600)throw Error('Invalid elapsed time')
    carry+=seconds*1000
    const steps=Math.floor((carry+1e-7)/frameMs)
    carry-=steps*frameMs
    if(!log){tick+=steps;return steps}
    for(let f=0;f<steps;f++){
      tick++
      const n=now()
      if(n===first)log(tick,'rewind',null)
      const edge=events.get(n)
      if(edge)for(const [rule,i] of edge)log(tick,rule,rows[i].id)
    }
    return steps
  }
  // A trigger releases only after a successful decode. Changing slots never
  // rewrites the identity. Retention lasts until the next play in this visit.
  function mark(id){
    if(!index.has(id))throw Error('Unknown tape')
    retained=id
    if(log)log(tick,'retain',id)
  }
  // x sweep fraction, y envelope energy, z match lamp, w retained catch.
  // Values stay indexed by ID. Slot assignment belongs to the carriage.
  function sample(out,still=false){
    if(out.length!==4*cells.length)throw Error('Wrong strip length')
    const t=now()
    for(let i=0;i<cells.length;i++){
      const j=i*4, {a,b,onset,peak}=cells[i]
      const x=(t-a)/(b-a)
      const live=!still&&x>=0&&x<1
      out[j]=live?x:-1
      out[j+1]=live?peak.charCodeAt(Math.floor(x*96))/255:0
      let light=0
      if(onset!==null){
        if(still)light=.33
        else if(t>=onset&&t<onset+span)
          light=Math.min(1,(t-onset+1)/12,(onset+span-t)/15)
      }
      out[j+2]=light
      out[j+3]=rows[i].id===retained?1:0
    }
    return t*frameMs
  }
  return {advance,mark,sample,period,get retained(){return retained},get tick(){return tick}}
}
