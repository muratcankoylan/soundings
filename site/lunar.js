// A relief print of an imaginary moon. No mission pixels or measured heights.
// Compute it once, off the main thread. Surface slopes light the crater walls.
let seed = 11473
function random() {
  seed = (Math.imul(1664525,seed)+1013904223)>>>0
  return seed / 4294967296
}
const grid = Float32Array.from({length:65536}, () => random() * 2 - 1)
function value(x,y) {
  const i=Math.floor(x), j=Math.floor(y)
  const a=i&255, b=(i+1)&255, c=(j&255)<<8, d=((j+1)&255)<<8
  let u=x-i, v=y-j
  u*=u*(3-2*u)
  v*=v*(3-2*v)
  return (1-v)*((1-u)*grid[c+a]+u*grid[c+b]) + v*((1-u)*grid[d+a]+u*grid[d+b])
}
function field(x,y,octaves,decay) {
  let total=0, size=1
  for(let i=0;i<octaves;i++){
    total += value(x,y)*size
    const next=1.71*x+1.06*y+27
    y=1.71*y-1.06*x+64
    x=next
    size*=decay
  }
  return total
}
function lunar(size) {
  const r=size/2, count=size*size
  const bed=new Float32Array(count), tint=new Float32Array(count)
  // Compress the outer highlands towards the limb of the sphere.
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const x=i/r-1,y=j/r-1,q=1-x*x-y*y
    if(q<=0)continue
    const k=j*size+i, scale=6/(1+Math.sqrt(q))
    const u=x*scale+11,v=y*scale+37
    const ridge=field(u*3,v*3,6,.62)
    const plain=Math.min(1, Math.max(0, .45-field(u+ridge*.11,v,5,.56)*1.5-y*.4))
    const soil=field(u*19,v*19,4,.68)
    tint[k]=.96-.35*plain+.1*ridge+.055*soil
    bed[k]=(.28*ridge+.084*soil+.053*(random()-.5))*(1.1-.76*plain)
  }
  for(let n=0;n<12200;n++){
    const x=random()*2-1,y=random()*2-1,z=Math.sqrt(1-x*x-y*y)
    if(!(z>.02)) continue
    const cx=(1+x)*r,cy=(1+y)*r
    const radius=r*(.002+.123*Math.pow(1+n/27,-1.22))*(.45+random()*.85)
    const angle=Math.atan2(y,x),ca=Math.cos(angle),sa=Math.sin(angle)
    const reach=radius*1.65
    const first=Math.floor(cx-reach), top=Math.floor(cy-reach)
    const depth=radius*(.095+random()*.18)
    const young=random()>.94
    for(let j=Math.max(0,top);j<Math.min(size,cy+reach);j++){
      for(let i=Math.max(0,first);i<Math.min(size,cx+reach);i++){
        const dx=i-cx,dy=j-cy,k=j*size+i
        const a=(dx*ca+dy*sa)/z,b=dx*sa-dy*ca
        const d=Math.sqrt(a*a+b*b)/radius+.021*value(i*.23,j*.23)
        if(d>1.53)continue
        const base=Math.max(-.72,Math.min(0,d*d-1))
        const rim=Math.exp(-Math.pow((d-.97)*6.8,2))
        const peak=radius>7 ? .31*Math.exp(-d*d*37):0
        bed[k]+=depth*(base+.32*rim+peak)
        tint[k]+=rim*.14+(young ? .12:0)-.04
      }
    }
  }
  const pixels=new Uint8ClampedArray(count*4)
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const x=(i+.5)/r-1,y=(j+.5)/r-1,z=Math.sqrt(1-x*x-y*y)
    if(!(z>0))continue
    const k=j*size+i
    const dx=((bed[k+1]||0)-(bed[k-1]||0))*.5
    const dy=((bed[k+size]||0)-(bed[k-size]||0))*.5
    const sun=-.81*x-.526*y+.263*z
    const shade=Math.max(0, sun+(.81*dx+.526*dy)*.94)
    const diffuse=Math.pow(shade,.63)*Math.min(1,Math.max(0,1+sun*5))
    const light=tint[k]*(219*diffuse+13)+4*(random()-.5)
    pixels[k*4]=light*1.04+1
    pixels[k*4+1]=light+7
    pixels[k*4+2]=light*.914+10
    pixels[k*4+3]=255
  }
  return pixels
}

self.onmessage = ({data:size})=>{
  const data=lunar(size)
  self.postMessage(data,[data.buffer])
}
