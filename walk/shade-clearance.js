// Preserve longitudinal input. The current walker clears velocity on a
// constrained coordinate, so stopping Z here would trap a tangential walk.
export function clearShades(parts,constrain){
  const rail=7.29, body=.255
  const lamps=parts.filter(b=>b.name==='Wall shade').map(({p,d})=>({
    sign:Math.sign(p[0]),z:p[2],edge:Math.abs(p[0])-d[0]/2-body
  }))
  if(lamps.length!==6)throw Error('Review projection light clearances')
  const inner=Math.min(...lamps.map(b=>b.edge))
  return (p,q)=>{
    if(Math.max(Math.abs(p.x),Math.abs(q.x))<=inner)return constrain(p,q)
    // Live motion is at most 32.11 mm per substep. Cap an anomalous request
    // whose swept box can hit a lamp. Preserve long moves in the aisles.
    const dx=p.x-q.x,dz=p.z-q.z
    const size=Math.max(Math.abs(dx),Math.abs(dz))
    if(size>.050001){
      for(const lamp of lamps){
        if(Math.max(q.x*lamp.sign,p.x*lamp.sign)<=lamp.edge ||
           Math.max(q.z,p.z)<lamp.z-.4 || Math.min(q.z,p.z)>lamp.z+.4)continue
        p.x=q.x+dx*.05/size
        p.z=q.z+dz*.05/size
        break
      }
    }
    constrain(p,q)
    for(const lamp of lamps){
      if(p.x*lamp.sign<=lamp.edge)continue
      // The folded cover, sockets and projecting lip fit inside 137 mm.
      // Keep the whole 400 mm pocket and one audit substep at full clearance.
      const t=Math.max(0,Math.abs(p.z-lamp.z)-.455)
      if(t>=1)continue
      // A metre-long ramp with continuous slope, at most 0.5 m/m.
      const w=t<.25?8*t*t/3:t>.75?1-8*(1-t)*(1-t)/3:(4*t-.5)/3
      const limit=lamp.edge+(rail-lamp.edge)*w
      if(p.x*lamp.sign>limit)p.x=lamp.sign*limit
    }
  }
}
