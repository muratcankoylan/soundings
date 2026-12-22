// Tools for making things out of code. Lengths are metres, and so are texture
// coordinates, so that a foil or a cloth has the same grain on every part.
import {dice} from './frame.js'

// Collects geometry and turns it into one mesh for each material, because a
// graphics card would rather draw one thing with many parts than many things.
export function gather(T){
  const batches=new Map(),point=new T.Vector3(),normal=new T.Matrix3()
  function add(geometry,material,matrix){
    const {position,normal:n,uv,color}=geometry.attributes
    if(!batches.has(material))batches.set(material,[])
    const p=new Float32Array(position.count*3),q=new Float32Array(position.count*3),t=new Float32Array(position.count*2)
    if(matrix)normal.getNormalMatrix(matrix)
    for(let i=0;i<position.count;i++){
      point.fromBufferAttribute(position,i);if(matrix)point.applyMatrix4(matrix)
      point.toArray(p,i*3)
      if(n){point.fromBufferAttribute(n,i);if(matrix)point.applyMatrix3(normal);point.normalize().toArray(q,i*3)}
      if(uv){t[i*2]=uv.getX(i);t[i*2+1]=uv.getY(i)}
    }
    let index=geometry.index?Array.from(geometry.index.array):Array.from({length:position.count},(_,i)=>i)
    // A mirrored part has its front on the other side.
    if(matrix&&matrix.determinant()<0)for(let i=0;i<index.length;i+=3)[index[i+1],index[i+2]]=[index[i+2],index[i+1]]
    batches.get(material).push({p,q,t,c:color?Float32Array.from({length:position.count*3},(_,i)=>color.array[(i/3|0)*color.itemSize+i%3]):null,index})
    geometry.dispose()
  }
  return {
    add,
    // Puts the meshes into a group and returns them.
    build(group,{shadow=true}={}){
      const meshes=[]
      for(const [material,parts] of batches){
        const total=parts.reduce((s,b)=>s+b.p.length/3,0),size=parts.reduce((s,b)=>s+b.index.length,0),coloured=parts.some(b=>b.c)
        const p=new Float32Array(total*3),q=new Float32Array(total*3),t=new Float32Array(total*2),c=coloured?new Float32Array(total*3).fill(1):null
        const index=total>65535?new Uint32Array(size):new Uint16Array(size)
        let from=0,at=0
        for(const b of parts){
          p.set(b.p,from*3);q.set(b.q,from*3);t.set(b.t,from*2);if(b.c)c.set(b.c,from*3)
          for(const i of b.index)index[at++]=i+from
          from+=b.p.length/3
        }
        const g=new T.BufferGeometry()
        g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(q,3));g.setAttribute('uv',new T.BufferAttribute(t,2))
        if(c)g.setAttribute('color',new T.BufferAttribute(c,3))
        g.setIndex(new T.BufferAttribute(index,1))
        const mesh=new T.Mesh(g,material)
        // Some things are too thin or too clear to keep the Sun out.
        if(!shadow)mesh.userData.clear=true
        group.add(mesh);meshes.push(mesh)
      }
      batches.clear()
      return meshes
    }
  }
}

const vector=(T,v)=>Array.isArray(v)?new T.Vector3(...v):v
// A round bar from one point to another. u runs round it and v along it.
export function bar(T,from,to,radius,{sides=10,end=radius,rings=1,closed=true}={}){
  const a=vector(T,from),b=vector(T,to),way=new T.Vector3().subVectors(b,a),length=way.length()
  const g=new T.CylinderGeometry(end,radius,length,sides,rings,!closed),uv=g.attributes.uv,body=(sides+1)*(rings+1)
  for(let i=0;i<uv.count;i++)if(i<body)uv.setXY(i,uv.getX(i)*Math.PI*2*radius,uv.getY(i)*length);else uv.setXY(i,uv.getX(i)*radius*2,uv.getY(i)*radius*2)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),way.normalize()))
  g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2)
  return g
}
// A box with its own scale of texture on every side.
export function block(T,w,h,d,x=0,y=0,z=0){
  const g=new T.BoxGeometry(w,h,d),{position:p,normal:n,uv}=g.attributes
  for(let i=0;i<uv.count;i++){
    const X=Math.abs(n.getX(i)),Y=Math.abs(n.getY(i))
    uv.setXY(i,X>.5?p.getZ(i):p.getX(i),Y>.5?p.getZ(i):p.getY(i))
  }
  return g.translate(x,y,z)
}
// A flat panel from its corners, counter-clockwise as seen from the front.
export function panel(T,corners,{back=false}={}){
  const v=corners.map(c=>vector(T,c)),n=new T.Vector3()
  for(let i=0;i<v.length;i++){const a=v[i],b=v[(i+1)%v.length];n.x+=(a.y-b.y)*(a.z+b.z);n.y+=(a.z-b.z)*(a.x+b.x);n.z+=(a.x-b.x)*(a.y+b.y)}
  n.normalize()
  const u=new T.Vector3().crossVectors(Math.abs(n.y)>.9?new T.Vector3(0,0,-1):new T.Vector3(0,1,0),n).normalize(),w=new T.Vector3().crossVectors(n,u)
  const g=new T.BufferGeometry(),index=[]
  g.setAttribute('position',new T.Float32BufferAttribute(v.flatMap(p=>p.toArray()),3))
  g.setAttribute('normal',new T.Float32BufferAttribute(v.flatMap(()=>n.toArray()),3))
  g.setAttribute('uv',new T.Float32BufferAttribute(v.flatMap(p=>[p.dot(u),p.dot(w)]),2))
  for(let i=2;i<v.length;i++){index.push(0,i-1,i);if(back)index.push(0,i,i-1)}
  g.setIndex(index)
  return g
}
// A sheet stretched between four corners, bent along its normal by lift(u,v) in
// metres, where u and v are metres from the first corner. With facets every
// triangle keeps its own flat face, which is how stiff foil creases.
export function sheet(T,corners,{nx=16,ny=16,lift=()=>0,facets=true}={}){
  const [a,b,c,d]=corners.map(v=>vector(T,v)),wide=(a.distanceTo(b)+d.distanceTo(c))/2,tall=(a.distanceTo(d)+b.distanceTo(c))/2
  const n=new T.Vector3().crossVectors(new T.Vector3().subVectors(b,a),new T.Vector3().subVectors(d,a)).normalize()
  const p=[],uv=[],index=[],q=new T.Vector3(),r=new T.Vector3()
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const u=i/nx,v=j/ny
    q.lerpVectors(a,b,u).lerp(r.lerpVectors(d,c,u),v).addScaledVector(n,lift(u*wide,v*tall))
    p.push(q.x,q.y,q.z);uv.push(u*wide,v*tall)
  }
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const k=j*(nx+1)+i
    // Alternate the diagonal, or every crease would lean the same way.
    if(i*7+j*3&1)index.push(k,k+1,k+nx+2,k,k+nx+2,k+nx+1);else index.push(k,k+1,k+nx+1,k+1,k+nx+2,k+nx+1)
  }
  let g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index)
  if(facets){const flat=g.toNonIndexed();g.dispose();g=flat}
  g.computeVertexNormals()
  return g
}
// Folds for sheet(): flat faces about 'size' across that meet in straight edges.
export function folds(seed,{size=.25,depth=.02}={}){
  const cells=new Map()
  const at=(i,j)=>{
    const k=i*4099+j
    if(!cells.has(k)){const roll=dice((Math.imul(i,73856093)^Math.imul(j,19349663)^Math.imul(seed+1,83492791))>>>0);cells.set(k,[i+.15+.7*roll(),j+.15+.7*roll(),roll()*2-1,roll()*2-1,roll()*2-1])}
    return cells.get(k)
  }
  return (u,v)=>{
    const x=u/size,z=v/size,i=Math.floor(x),j=Math.floor(z)
    let high=-1e9,next=-1e9
    // Of all the tilted planes near this spot the topmost one is the surface.
    for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){
      const [px,pz,sx,sz,h]=at(i+a,j+b),dx=x-px,dz=z-pz
      const y=h*.35+(sx*dx+sz*dz)*.8-(dx*dx+dz*dz)*.9
      if(y>high){next=high;high=y}else if(y>next)next=y
    }
    return depth*Math.max(-1,Math.min(1.2,high))
  }
}
// Moves every corner of a finished geometry a little, the same way each time.
export function dent(T,geometry,depth,{size=.12,seed=1}={}){
  const {position:p,normal:n}=geometry.attributes,f=folds(seed,{size,depth}),g=folds(seed+7,{size:size*1.7,depth})
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=f(x+z*.7,y+z*.3)+g(z-x*.4,y-x*.2)
    p.setXYZ(i,x+n.getX(i)*k,y+n.getY(i)*k,z+n.getZ(i)*k)
  }
  geometry.computeVertexNormals()
  return geometry
}
