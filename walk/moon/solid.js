// What boots cannot walk through. Each obstacle is a post {x,z,r} or a rail
// {from:[x,z],to:[x,z],r}. One with a 'top' can be cleared by leaping over it.
export const GIRTH=.24 // half the width of a visitor in a suit
export function blocker(list,height){
  // The nearest free place to (x,z) for boots that were at last=[x,z,y].
  return function block(x,z,last){
    // Twice, because leaving one obstacle can lead into its neighbour.
    for(let round=0;round<2;round++)for(const s of list()){
      const a=s.from??[s.x,s.z],b=s.to??a,ux=b[0]-a[0],uz=b[1]-a[1],l=ux*ux+uz*uz
      const k=l?Math.max(0,Math.min(1,((x-a[0])*ux+(z-a[1])*uz)/l)):0
      const dx=x-a[0]-ux*k,dz=z-a[1]-uz*k,d=Math.hypot(dx,dz),r=s.r+GIRTH
      if(d>=r||s.top!==undefined&&last[2]-height(x,z)>=s.top)continue
      if(d<1e-6)return [last[0],last[1]]
      x=a[0]+ux*k+dx/d*r;z=a[1]+uz*k+dz/d*r
    }
    return [x,z]
  }
}
