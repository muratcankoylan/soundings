// Signed depth increases from Shadow into each wing. A portal is a tunnel,
// not a plane. Clip the ray to each reveal, including an eye already inside it.
const side=[[7.74,8.07,1.57,3.2]]
const north=[[6.53,6.65,1.431,3.52],[6.65,8,1.45,3.52],
             [7.26,7.30,1.4155,3.52],[8,8.14,1.45,3.5],[8.0825,8.2775,1.433,3.5]]
export function through(ray,axis,sign,limit){
  const {origin:o,direction:d}=ray
  const speed=sign*d[axis], depth=sign*o[axis]
  if(Math.abs(speed)<1e-7||!(limit>=0))return false
  const gate=(8-depth)/speed
  if(gate<0||gate>limit)return false
  const lateral=axis==='z'?o.x:o.z-3.6, tilt=axis==='z'?d.x:d.z
  for(const [a,b,w,h] of axis==='z'?north:side){
    const x=(a-depth)/speed,y=(b-depth)/speed
    const start=Math.max(0,Math.min(x,y)),end=Math.min(limit,Math.max(x,y))
    if(start>end)continue
    for(const t of [start,end]){
      const elevation=o.y+d.y*t
      if(elevation<=0||elevation>=h||Math.abs(lateral+tilt*t)>=w)return false
    }
  }
  return true
}

export function connections(dark,vault,clock,bank,clear){
  const doors=[[vault,'x',1],[clock,'x',-1],[bank,'z',-1]]
  function pick(active,cast){
    let best=active.pick(cast)
    let limit=Math.min(4.5,cast.far??Infinity,best?.distance??Infinity)
    if(best&&best.distance>limit)best=null
    const {origin,direction}=cast.ray
    for(const [wing,axis,sign] of doors){
      if(active!==dark&&active!==wing)continue
      if((active===dark?1:-1)*direction[axis]*sign<=0)continue
      const gap=(8*sign-origin[axis])/direction[axis]
      if(gap<0||gap>=limit)continue
      const hit=(active===dark?wing:dark).pick(cast)
      if(hit?.id==null||hit.distance<gap||hit.distance>limit)continue
      if(!through(cast.ray,axis,sign,hit.distance)||!clear(cast,hit.distance))continue
      best=hit
      limit=hit.distance
    }
    return best
  }
  function use(hit){
    if(hit?.id==null)return false
    return (hit.descent?bank:hit.photo?vault:hit.step?clock:dark).use(hit)
  }
  return {pick,use}
}
