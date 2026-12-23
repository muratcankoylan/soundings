// What a visitor can see and bump into: every triangle of a scene, kept in
// squares as seen from above. The robot compares it with the floor rules, which
// know nothing about meshes, and the other way round. Light that is drawn as a
// mesh is nothing, glass can carry somebody, and the rest is solid. So is a mesh
// that only the Sun sees nothing to the eye.
const weight=(T,m)=>!m.visible||m.blending===T.AdditiveBlending?0:m.transparent||!m.depthWrite?1:2

// 'open' says where a doorway is. Some walls have theirs cut by the shader, and
// 'cut' names others that have one. 'signs' names what one may walk through,
// because it only marks a place. 'level' is the height of the ground.
export function things(T,root,{square=.5,open=()=>false,signs,cut,level=()=>0}={}){
  root.updateMatrixWorld(true)
  const names=[],parts=[]
  let count=0
  root.traverseVisible(o=>{
    const skins=[o.material].flat(),solid=o.isMesh&&o.layers.mask&1?Math.max(...skins.map(m=>weight(T,m))):0
    if(!solid||signs?.test(title(o)))return
    const {position,index}={position:o.geometry.attributes.position,index:o.geometry.index}
    // A crowd of copies belongs to each copy's own place.
    const from=o.geometry.drawRange,n=Math.min(index?.count??position.count,from.start+from.count)-from.start
    parts.push({o,position,index,solid,holes:cut?.test(title(o))?2:skins.some(m=>/discard|void main\(\)\{gl_FragColor=vec4\(0\.,0\.,0\.,-1\.\)/.test(m.fragmentShader)),from:from.start,n:Math.floor(n/3)})
    count+=Math.floor(n/3)*(o.isInstancedMesh?o.count:1)
  })
  const at=new Float32Array(count*9),owner=new Uint16Array(count),solid=new Uint8Array(count),holey=new Uint8Array(count),p=new T.Vector3(),place=new T.Matrix4()
  const box=[Infinity,Infinity,-Infinity,-Infinity]
  let t=0
  for(const {o,position,index,solid:heavy,holes,from,n} of parts){
    names.push(title(o))
    for(let copy=0;copy<(o.isInstancedMesh?o.count:1);copy++){
      if(o.isInstancedMesh){o.getMatrixAt(copy,place);place.premultiply(o.matrixWorld)}else place.copy(o.matrixWorld)
      for(let i=0;i<n;i++,t++){
        owner[t]=names.length-1;solid[t]=heavy;holey[t]=holes
        for(let k=0;k<3;k++){
          p.fromBufferAttribute(position,index?index.getX(from+i*3+k):from+i*3+k).applyMatrix4(place)
          at[t*9+k*3]=p.x;at[t*9+k*3+1]=p.y;at[t*9+k*3+2]=p.z
          box[0]=Math.min(box[0],p.x);box[1]=Math.min(box[1],p.z);box[2]=Math.max(box[2],p.x);box[3]=Math.max(box[3],p.z)
        }
      }
    }
  }
  if(!count)box.fill(0)
  const wide=Math.floor((box[2]-box[0])/square)+1,deep=Math.floor((box[3]-box[1])/square)+1
  const column=x=>Math.max(0,Math.min(wide-1,Math.floor((x-box[0])/square))),row=z=>Math.max(0,Math.min(deep-1,Math.floor((z-box[1])/square)))
  // Two passes, first to count and then to fill, keep a million entries small.
  const first=new Uint32Array(wide*deep+1)
  const each=run=>{
    for(let i=0;i<count;i++){
      const o=i*9,x=[at[o],at[o+3],at[o+6]],z=[at[o+2],at[o+5],at[o+8]]
      const a=column(Math.min(...x)),b=column(Math.max(...x)),c=row(Math.min(...z)),d=row(Math.max(...z))
      for(let j=c;j<=d;j++)for(let q=a;q<=b;q++)run(j*wide+q,i)
    }
  }
  each(s=>{first[s+1]++})
  for(let s=0;s<wide*deep;s++)first[s+1]+=first[s]
  const list=new Uint32Array(first[wide*deep]),filled=first.slice()
  each((s,i)=>{list[filled[s]++]=i})
  const outside=(x,z)=>x<box[0]||x>box[2]||z<box[1]||z>box[3]

  // Where the segment from a to b first meets something. Null when it is clear.
  function hit(ax,ay,az,bx,by,bz,least=2){
    if(!count)return null
    const dx=bx-ax,dy=by-ay,dz=bz-az
    let best=1,found=-1
    // Square by square along the way, so that a long look stays cheap.
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/square*2)),seen=new Set()
    for(let i=0;i<=steps&&(i-1)/steps<=best;i++){
      const x=ax+dx*i/steps,z=az+dz*i/steps
      for(const [u,v] of [[0,0],[-.01,0],[.01,0],[0,-.01],[0,.01]]){
        const s=row(z+v)*wide+column(x+u)
        if(seen.has(s))continue
        seen.add(s)
        for(let k=first[s];k<first[s+1];k++){
          const f=solid[list[k]]<least?Infinity:cross(list[k]*9,ax,ay,az,dx,dy,dz)
          if(f<best&&!(least>1&&holey[list[k]]&&open(ax+dx*f,ay+dy*f,az+dz*f))){best=f;found=list[k]}
        }
      }
    }
    return found<0?null:{at:best,name:names[owner[found]],x:ax+dx*best,y:ay+dy*best,z:az+dz*best}
  }
  function cross(o,ax,ay,az,dx,dy,dz){
    const x=at[o],y=at[o+1],z=at[o+2]
    const ux=at[o+3]-x,uy=at[o+4]-y,uz=at[o+5]-z,vx=at[o+6]-x,vy=at[o+7]-y,vz=at[o+8]-z
    const px=dy*vz-dz*vy,py=dz*vx-dx*vz,pz=dx*vy-dy*vx,det=ux*px+uy*py+uz*pz
    if(Math.abs(det)<1e-12)return Infinity
    const sx=ax-x,sy=ay-y,sz=az-z,u=(sx*px+sy*py+sz*pz)/det
    if(u<-1e-6||u>1+1e-6)return Infinity
    const qx=sy*uz-sz*uy,qy=sz*ux-sx*uz,qz=sx*uy-sy*ux,v=(dx*qx+dy*qy+dz*qz)/det
    if(v<-1e-6||u+v>1+1e-6)return Infinity
    const f=(vx*qx+vy*qy+vz*qz)/det
    return f<0?Infinity:f
  }
  // Does somebody at (x,z), facing (dx,dz), see what stops them? As wide as a
  // visitor, from the ankles to over the eyes. A thin rod counts as well.
  const marks=new Set(),marked=new Uint8Array(wide*deep),drawn=new Uint8Array(count),mark=(x,z)=>Math.round(x/.05)*1e5+Math.round(z/.05)
  function shown(x,z,dx,dz,far=1.75){
    for(let a=0;a<=far;a+=.04)for(let b=-.26;b<=.26;b+=.04){
      const u=x+dx*a-dz*b,v=z+dz*a+dx*b
      if(outside(u,v))continue
      const s=row(v)*wide+column(u)
      // Marks are made square by square, when somebody looks there.
      if(!marked[s]){
        marked[s]=1
        for(let k=first[s];k<first[s+1];k++)if(!drawn[list[k]]){
          drawn[list[k]]=1
          raster(list[k],.05,2,.05,holey[list[k]]===1,(p,q)=>marks.add(mark(p,q)))
        }
      }
      if(marks.has(mark(u,v)))return true
    }
    return false
  }
  // The height of the surface under the feet. Null where there is no floor.
  function ground(x,z,below=.6){
    if(outside(x,z))return null
    const h=hit(x,below,z,x,-1,z,1)
    return h?h.y:null
  }
  // Gives the places that triangle i covers between two heights above the ground,
  // closer to each other than 'cell', so that nothing slips between two squares.
  function raster(i,low,high,cell,holes,put){
    const o=i*9
    if(solid[i]<2)return
    const h=level(at[o],at[o+2]),corners=[0,3,6].map(k=>[at[o+k],at[o+k+1]-h,at[o+k+2]])
    if(corners.every(c=>c[1]<low)||corners.every(c=>c[1]>high))return
    const part=slice(slice(corners,low,1),high,-1),y=part.map(c=>c[1]),a=Math.min(...y),b=Math.max(...y),step=cell*.8
    for(let k=2;k<part.length;k++){
      const [px,,pz]=part[0],[qx,,qz]=part[k-1],[rx,,rz]=part[k]
      const n=Math.max(1,Math.ceil(Math.max(Math.hypot(qx-px,qz-pz),Math.hypot(rx-px,rz-pz))/step))
      for(let t=0;t<=n;t++){
        const ux=px+(qx-px)*t/n,uz=pz+(qz-pz)*t/n,vx=px+(rx-px)*t/n,vz=pz+(rz-pz)*t/n,m=Math.max(1,Math.ceil(Math.hypot(vx-ux,vz-uz)/step))
        for(let s=0;s<=m;s++){
          const x=ux+(vx-ux)*s/m,z=uz+(vz-uz)*s/m
          if(!holes||!open(x,(a+b)/2,z))put(x,z,a,b)
        }
      }
    }
  }
  // Squares of 'cell' metres that hold something between two heights. 'part' is
  // the piece of the plan to look at.
  function footprint({low,high,cell=.05,part=box}){
    const [x0,z0,x1,z1]=[Math.max(part[0],box[0]),Math.max(part[1],box[1]),Math.min(part[2],box[2]),Math.min(part[3],box[3])]
    if(!count||x0>x1||z0>z1)return {cell,each(){}}
    const left=Math.floor(x0/cell)*cell,top=Math.floor(z0/cell)*cell,w=Math.ceil((x1-left)/cell)+2,d=Math.ceil((z1-top)/cell)+2
    const who=new Int32Array(w*d).fill(-1),from=new Float32Array(w*d),to=new Float32Array(w*d),done=new Uint8Array(count)
    for(let j=row(z0);j<=row(z1);j++)for(let q=column(x0);q<=column(x1);q++)for(let k=first[j*wide+q];k<first[j*wide+q+1];k++){
      const i=list[k]
      if(done[i])continue
      done[i]=1
      raster(i,low,high,cell,holey[i]>0,(x,z,a,b)=>{
        const u=Math.round((x-left)/cell),v=Math.round((z-top)/cell),c=v*w+u
        if(u<0||v<0||u>=w||v>=d)return
        if(who[c]<0){who[c]=i;from[c]=a;to[c]=b}
        else{from[c]=Math.min(from[c],a);to[c]=Math.max(to[c],b)}
      })
    }
    return {cell,
      each(run){for(let c=0;c<w*d;c++)if(who[c]>=0)run({x:left+c%w*cell,z:top+Math.floor(c/w)*cell,low:from[c],high:to[c],name:names[owner[who[c]]]})}}
  }
  return {count,box,hit,shown,ground,footprint}
}

// The part of a polygon that lies above a height (side 1) or below it (side -1).
function slice(corners,height,side){
  const kept=[]
  corners.forEach((c,i)=>{
    const n=corners[(i+1)%corners.length],a=(c[1]-height)*side,b=(n[1]-height)*side
    if(a>=0)kept.push(c)
    if(a*b<0)kept.push(c.map((v,k)=>v+(n[k]-v)*a/(a-b)))
  })
  return kept
}
// A mesh often has no name of its own. Then its nearest named parent will do.
function title(o){
  const kind=o.name||o.material?.name||''
  for(let p=o.parent;p;p=p.parent)if(p.name&&p.name!==kind)return kind?p.name+' / '+kind:p.name+' / a mesh without a name'
  return kind||'a mesh without a name'
}
