// The Earth as a small map: land, cloud and ice. Coastlines come from Natural
// Earth (public domain). The clouds over the Pacific were measured on the two
// photographs that show it, 5923 and 5924. The rest of the weather is invented.
const land=
  'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfgP8AAAAAAAAAAAAAAAD/v//ADQAAAYAAAAAAAAB8f/+AAAAAADgAAAAAAaq4B/+AAA'+
  'AgH/9BAAA8AXm/g/8AAMAD////+Af/////////+AcAAAAAAAA////7weBgHv///////+B///+DAMAAPf//////98AYP/+D4AACPP/////+BAAAD/'+
  '/j8AACGf/////8DAAAB//7+AAFP//////+CAAAA///5AAB////////AAAAAf//4AAB///////8AAAAAf//gAAF14d////5AAAAAf//AAAHB/8///'+
  '/gAAAAAf/+AAAHAX+///8iAAAAAP/8AAAD8A////8MAAAAAH/4AAAH+Z////8AAAAAAD8IAAAP//9///+AAAAAAA8AAAAf//+P//8AAAAAAAYAAA'+
  'Af//fx//wAAAAAAAcggAAf//Pg8eAAAAAAAAHgAAA///vA4PCAAAAAAAAwAAA///8AYHAAAAAAAAABQAAf//+AYBAAAAAAAAAD8AAP//+AAABAAA'+
  'AAAAAD/gAAP/8AAAIAAAAAAAAD/gAAH/4AAEYAAAAAAAAH/4AAH/wAACYAAAAAAAAH/+AAD/gAACAHAAAAAAAH//AAD/gAAAADgAAAAAAD//AAD/'+
  'gAAAAAAAAAAAAB/+AAD/wAAAAZAAAAAAAB/+AAD/mAAAB/gAAAAAAAf+AAD/EAAAD/gAAAAAAAf8AAB/MAAAP/wAAAAAAA/wAAB+AAAAP/4AAAAA'+
  'AA/wAAB+AAAAP/4AAAAAAA/gAAA8AAAAH/4AAAAAAA/AAAAgAAAAEDwAAAAAAA+AAAAAAAAAABwAAAAAAB4AAAAAAAAAAAACAAAAAB4AAAAAAAAA'+
  'AAAEAAAAABwAAAAAAAAAAAAIAAAAABgAAAAAAAAAAAAAAAAAABgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'+
  'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAAAAADwH///gAAAAAAA4AAALv/+/////AAAAAL08AAf/////////wAB////gAH//////////g'+
  '////////////////////////////////////////////////////////////////////////////////'
const weather=
  '........12344556655667788......0134567777655467899.....00234677777654466799....223234567777666666799...234444456'+
  '5667777767899..02354434565668888888999..01443334556678877777678.013442355333567676323455.01233224310122356312234'+
  '6.01122222000000144125545.011103321000000000026656.012223320001000000024455.03334321012321100000135..25432312366'+
  '532111211134..3565444468622622222224...3455544677734633201225...2455433467653311000033...223222445763110131113..'+
  '..120000025674101468643....00000000235420144663.....10000111310124666786.....10002211200035689999.....2211212343'+
  '102434687......321122234552223334.......444444444675222234.......67765555679843223........7876666578998554......'+
  '...899888766779999..........99987776679999...........8876677888999............89999999999..............'
let bits
export function isLand(lon,lat){
  bits??=Uint8Array.from(atob(land),c=>c.charCodeAt(0))
  const row=Math.min(59,Math.max(0,Math.floor((90-lat)/3))),column=Math.floor((((lon+180)%360+360)%360)/3)%120
  const i=row*120+column
  return (bits[i>>3]>>(7-(i&7))&1)===1
}
// 0 is open sea and 1 thick cloud. Null where the photographs show nothing.
export function seenCloud(lon,lat){
  const u=((lon-112)%360+360)%360/4-.5,v=(66-lat)/4-.5,i=Math.floor(u),j=Math.floor(v)
  let sum=0,weight=0
  for(let q=0;q<2;q++)for(let p=0;p<2;p++){
    const column=i+p,row=j+q
    if(column<0||column>24||row<0||row>30)continue
    const c=weather[row*25+column],w=(1-Math.abs(u-column))*(1-Math.abs(v-row))
    if(c!=='.'){sum+=w*Number(c)/9;weight+=w}
  }
  return weight>.25?sum/weight:null
}
const at=(x,y,z)=>{
  let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,2147483647)|0
  h=Math.imul(h^h>>>13,1274126177)
  return ((h^h>>>16)>>>0)/4294967296
}
function noise(x,y,z){
  const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),ease=t=>t*t*(3-2*t),u=ease(x-i),v=ease(y-j),w=ease(z-k)
  const mix=(a,b,t)=>a+(b-a)*t
  return mix(mix(mix(at(i,j,k),at(i+1,j,k),u),mix(at(i,j+1,k),at(i+1,j+1,k),u),v),mix(mix(at(i,j,k+1),at(i+1,j,k+1),u),mix(at(i,j+1,k+1),at(i+1,j+1,k+1),u),v),w)
}
const cloudy=(x,y,z,octaves)=>{let sum=0,gain=.5;for(let i=0;i<octaves;i++){sum+=gain*noise(x,y,z);x=x*2.1+3.7;y=y*2.1-1.9;z=z*2.1+5.3;gain*=.5}return sum}
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}

// Red is land, green cloud, blue snow and ice. Longitude runs from 180 W.
export function paintEarth(width=512){
  const height=width/2,out=new Uint8Array(width*height*4)
  for(let j=0,k=0;j<height;j++){
    const lat=90-(j+.5)/height*180,c=Math.cos(lat*Math.PI/180),y=Math.sin(lat*Math.PI/180)
    for(let i=0;i<width;i++,k+=4){
      const lon=(i+.5)/width*360-180,x=c*Math.cos(lon*Math.PI/180),z=c*Math.sin(lon*Math.PI/180)
      // Cells of three degrees, melted together and frayed by noise.
      const u=lon/3-.5,v=lat/3-.5,a=u-Math.floor(u),b=v-Math.floor(v),lo=Math.floor(u)*3+1.5,la=Math.floor(v)*3+1.5
      const solid=(isLand(lo,la)*(1-a)+isLand(lo+3,la)*a)*(1-b)+(isLand(lo,la+3)*(1-a)+isLand(lo+3,la+3)*a)*b
      const fray=cloudy(x*17,y*17,z*17,3)-.44
      const ground=smooth(.42,.58,solid+fray*.55)
      const wisp=cloudy(x*5.5+cloudy(x*3,y*3,z*3,2)*2,y*9,z*5.5+4,5),fine=cloudy(x*22,y*30,z*22,3)
      const measured=seenCloud(lon,lat),belts=.30+.22*Math.exp(-(((lat-7)/9)**2))+.34*smooth(28,58,Math.abs(lat+4))
      const cover=measured===null?belts:.10+.92*measured
      const cloud=smooth(.30,.78,cover*.95+(wisp-.47)*1.05+(fine-.44)*.45)
      out[k]=ground*255;out[k+1]=cloud*255
      out[k+2]=255*Math.max(smooth(-66,-74,lat),smooth(76,84,lat),ground*smooth(60,74,lat)*.7)
      out[k+3]=255
    }
  }
  return {width,height,data:out}
}
