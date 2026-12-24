// Everything that is worked out once before anybody can walk here: the relief,
// two tiles of soil, where the Sun clears each of them, and a picture of the
// Earth. Together it is more than a second of sums, so a worker does it.
import {makeGround,horizon,lens,SPAN,CELLS,WIDE,WIDECELLS,FAR,FARCELLS} from './ground.js'
import {coarse,fine,half} from './tiles.js'
import {paintEarth} from './earth.js'

// Height, the Sun's horizon and the two slopes, side by side.
function pack(grid,n,cell,seen=grid){
  const rise=horizon(seen,n,cell),out=new Float32Array(n*n*4)
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){
    const l=j*n+Math.max(0,i-1),r=j*n+Math.min(n-1,i+1),u=Math.max(0,j-1)*n+i,d=Math.min(n-1,j+1)*n+i
    out[k*4]=grid[k];out[k*4+1]=rise[k]
    out[k*4+2]=(seen[r]-seen[l])/((r-l)*cell);out[k*4+3]=(seen[d]-seen[u])/((d-u)/n*cell)
  }
  return half(out)
}
const small=({size,span,shape,shade})=>({size,span,shape:half(shape),shade:half(shade)})
// One piece at a time, so that whoever has no worker can breathe in between. 'group' is 'land' or
// 'soil', two halves that take about as long and know nothing of each other. Without it all are made.
export function* pieces(group){
  if(group!=='soil'){
    const ground=makeGround()
    yield ['ground',ground]
    yield ['near',pack(ground.near,CELLS,SPAN/CELLS,lens(ground.near,CELLS))]
    yield ['wide',pack(ground.wide,WIDECELLS,WIDE/WIDECELLS)]
    yield ['far',pack(ground.far,FARCELLS,FAR/FARCELLS)]
  }
  if(group!=='land'){
    yield ['coarse',small(coarse())]
    yield ['fine',small(fine())]
  }
  if(group!=='soil')yield ['earth',paintEarth()]
}
export const collect=list=>{
  const p=Object.fromEntries(list)
  return {ground:p.ground,maps:{near:p.near,wide:p.wide,far:p.far,tiles:[p.coarse,p.fine]},earth:p.earth}
}
