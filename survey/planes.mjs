// For each photograph the even ground that lies best under what it shows nearby. The map page
// lays the photograph on it (site/plan-laid.js). Three numbers: how high the lens is over that
// ground, and how much the ground rises for each metre to the east and to the south.
//   node survey/planes.mjs   writes site/laid.json from the ground in walk/moon, and says how far
//                            from their places the points of the photographs lie on it
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createGround} from '../walk/moon/ground.js'
import {RADIUS} from '../walk/moon/frame.js'
import {enough,onGround,reach} from '../site/plan-laid.js'

const site=new URL('../site/',import.meta.url),det=m=>m[0][0]*(m[1][1]*m[2][2]-m[1][2]*m[2][1])-m[0][1]*(m[1][0]*m[2][2]-m[1][2]*m[2][0])+m[0][2]*(m[1][0]*m[2][1]-m[1][1]*m[2][0])
export const cameras=()=>JSON.parse(readFileSync(new URL('tranquility.json',site))).cameras
export function ground(){const g=createGround();return (x,z)=>g.height(x,z)-(x*x+z*z)/(2*RADIUS)}

// Where the lines of sight of 1,200 points of the picture meet the ground: east, south and down, seen from the lens.
export function met(photo,height){
  const {east,south,up,focal}=photo,y=height(east,south)+up,far=reach(photo,[up]),spots=[]
  // The matrix for a plane one metre under the lens gives the direction of each line.
  const m=onGround({...photo,east:0,south:0},[1,0,0])
  for(let j=0;j<40;j++)for(let i=0;i<30;i++){
    const u=50+i*(1070/29),v=104+j*(1080/39),down=m[2][0]*u+m[2][1]*v+m[2][2];if(down<.02)continue
    const a=(m[0][0]*u+m[0][1]*v+m[0][2])/down,b=(m[1][0]*u+m[1][1]*v+m[1][2])/down,l=Math.hypot(a,b)
    for(let s=.2;s*l<far&&s<4;s+=.01)if(y-s<height(east+a*s,south+b*s)){spots.push([a*s,b*s,height(east+a*s,south+b*s)-y]);break}
  }
  return spots
}
// Least squares. A height that is off moves its spot on the chart by its distance for each metre of depth.
export function plane(photo,height){
  const spots=met(photo,height);if(spots.length<60)return null
  const A=[[0,0,0],[0,0,0],[0,0,0]],B=[0,0,0]
  for(const [x,z,e] of spots){const w=(x*x+z*z)/(e*e),row=[1,x,z];for(let a=0;a<3;a++){B[a]+=w*row[a]*e;for(let b=0;b<3;b++)A[a][b]+=w*row[a]*row[b]}}
  const all=det(A),[h,a,b]=[0,1,2].map(k=>det(A.map((row,i)=>row.map((n,j)=>j===k?B[i]:n)))/all),found=[+(-h).toFixed(3),+a.toFixed(4),+b.toFixed(4)]
  return enough(photo,found)?found:null
}
if(import.meta.url===pathToFileURL(process.argv[1]??'').href){
  const height=ground(),list={},off=[]
  for(const c of cameras()){
    const p=plane(c,height);if(!p){console.log(c.id,'shows no ground from near by');continue}
    list[c.id]=p;for(const [x,z,e] of met(c,height))off.push(Math.abs(p[0]/(p[1]*x+p[2]*z-e)-1)*Math.hypot(x,z))
  }
  off.sort((a,b)=>a-b);const share=f=>off[Math.floor(off.length*f)].toFixed(2)
  writeFileSync(new URL('laid.json',site),JSON.stringify(list)+'\n');console.log(`${Object.keys(list).length} photographs can be laid flat. Half of ${off.length} points lie within ${share(.5)} m of their place, nine of ten within ${share(.9)}, the worst ${off.at(-1).toFixed(2)} off`)
}
