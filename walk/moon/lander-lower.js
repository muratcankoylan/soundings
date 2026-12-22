// The lower half of Eagle: the descent stage and its engine, the four legs it
// stands on, the ladder with its plaque, and what the crew folded out of its sides.
//
// The frame is the lander's own, in metres: +y up from the underside of the
// foot pads, +z to the ladder leg, +x to the crew's left. The ground is at .08.
//
// Measured on photographs with solved cameras: the body, the legs, every rung, the
// bands of tape on the ladder strut, the plaque, the pads (AS11-40-5862, 5863,
// 5866, 5869, 5897, 5899, 5900, 5914 to 5931). They agree within 5 cm, the bands
// within 2. The outlines of the shining leaves of film were read off 5862, 5863,
// 5866, 5872, 5915, 5922, 5927 and 5929, each drawn flat onto its wall first. The
// open bay is set out after 5927 and 5931, the grey side after 5922.
// Published: the pads are 37 inches wide (LM News Reference, Grumman, 1969,
// https://apollojournals.org/alsj/LM04_Lunar_Module_ppLV1-17.pdf) and the plaque
// 9 by 7 5/8 inches (https://airandspace.si.edu/multimedia-gallery/image/5515hjpg).
// The sinking of the pads and how each one pushed the soil: Apollo 11 Mission
// Report, sections 5.5 and 11
// (https://www.nasa.gov/wp-content/uploads/static/apollo50th/pdf/A11_MissionReport.pdf).
// Reconstructed: the small creases between those leaves, how deep things stand in
// the bay, what lies under the film of the equipment table, the hidden side of the
// table, and how both looked while they were shut.
import {clamp,smooth,parse} from './frame.js'
import {soilCode,SOIL} from './regolith.js'

const mix=(a,b,t)=>a+(b-a)*t,add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=a=>{const l=1/Math.sqrt(dot(a,a));return [a[0]*l,a[1]*l,a[2]*l]},blend=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]
const apart=(a,b)=>{const x=a[0]-b[0],y=a[1]-b[1],z=a[2]-b[2];return Math.sqrt(x*x+y*y+z*z)}
// A number from -1 to 1 that belongs to a place in a grid, always the same.
const spot=(i,j,s)=>{
  let h=Math.imul(i+7,374761393)^Math.imul(j+3,668265263)^Math.imul(s+1,1442695041)
  h=Math.imul(h^h>>>13,1274126177);h=Math.imul(h^h>>>15,1911520717)
  return ((h^h>>>16)>>>0)/2147483648-1
}
// The same without steps between the places.
const soft=(x,y,s)=>{
  const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b)
  return mix(mix(spot(i,j,s),spot(i+1,j,s),u),mix(spot(i,j+1,s),spot(i+1,j+1,s),u),v)
}

// Room for the film that is being folded, used again and again. For each knot: P
// is where it lies, S its soft normal, A its place on the film. F holds the flat
// faces of the triangles.
let P=new Float32Array(9000),S=new Float32Array(9000),A=new Float32Array(6000),F=new Float32Array(18000)
const Q=[0,0,0] // one knot on its way there
// Collects triangles for each covering. gather() in shapes.js does the same, but
// copies each corner three times, and there is too much film here for that.
// 'same' names coverings that are drawn as another one, to save draw calls.
function workshop(T,fine,same={}){
  const bins=new Map()
  let c=1,s=0
  const room=(name,more)=>{
    name=same[name]??name
    let b=bins.get(name)
    if(!b)bins.set(name,b={p:new Float32Array(9216),n:new Float32Array(9216),t:new Float32Array(6144),at:0})
    if((b.at+more)*3>b.p.length)for(const [k,size] of [['p',3],['n',3],['t',2]]){const old=b[k];b[k]=new Float32Array(Math.max(b.at+more,b.at*3)*size);b[k].set(old)}
    return b
  }
  function corner(b,x,y,z,nx,ny,nz,u,v){
    const k=b.at++,i=k*3
    b.p[i]=c*x+s*z;b.p[i+1]=y;b.p[i+2]=c*z-s*x
    b.n[i]=c*nx+s*nz;b.n[i+1]=ny;b.n[i+2]=c*nz-s*nx
    b.t[k*2]=u;b.t[k*2+1]=v
  }
  // The six corners of a cell. The diagonal changes, or all creases would lean one way.
  const cell=new Int32Array(6)
  function corners(i,j,w){
    const a=j*w+i
    cell[0]=a;cell[1]=a+1;cell[5]=a+w
    if(i*7+j*3&1){cell[2]=a+w+1;cell[3]=a;cell[4]=a+w+1}else{cell[2]=a+w;cell[3]=a+1;cell[4]=a+w+1}
  }
  // A film of nu by nv cells. place(u,v,i,j) says where each knot lies. Every
  // triangle keeps 'crisp' of its own flat face, so a crease has a sharp edge
  // and the film still bends between two creases. 'back' leans all of it back a
  // little, so that it mirrors more of the black sky.
  function skin(name,nu,nv,place,{crisp=.7,wide=1,tall=1,base=0,ring=false,pick,both=false,back=0}={}){
    const w=nu+1,size=w*(nv+1)*3
    if(size>P.length){P=new Float32Array(size*2);S=new Float32Array(size*2);A=new Float32Array(size*2)}
    if(nu*nv*6>F.length)F=new Float32Array(nu*nv*12)
    for(let j=0,e=0,k=0;j<=nv;j++)for(let i=0;i<=nu;i++,e+=3,k+=2){
      const q=place(i/nu,j/nv,i,j),x=q[0],z=q[2]
      P[e]=c*x+s*z;P[e+1]=q[1];P[e+2]=c*z-s*x;S[e]=S[e+1]=S[e+2]=0;A[k]=i/nu*wide;A[k+1]=base+j/nv*tall
    }
    let f=0
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
      corners(i,j,w)
      for(let t=0;t<6;t+=3,f+=3){
        const a=cell[t]*3,b=cell[t+1]*3,d=cell[t+2]*3
        const ax=P[b]-P[a],ay=P[b+1]-P[a+1],az=P[b+2]-P[a+2],bx=P[d]-P[a],by=P[d+1]-P[a+1],bz=P[d+2]-P[a+2]
        const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,l=crisp/(Math.sqrt(x*x+y*y+z*z)||1)
        F[f]=x*l;F[f+1]=y*l;F[f+2]=z*l
        S[a]+=x;S[a+1]+=y;S[a+2]+=z;S[b]+=x;S[b+1]+=y;S[b+2]+=z;S[d]+=x;S[d+1]+=y;S[d+2]+=z
      }
    }
    if(ring)for(let j=0;j<=nv;j++)for(let q=0;q<3;q++){const a=j*w*3+q,b=(j*w+nu)*3+q;S[a]+=S[b];S[b]=S[a]}
    for(let k=0;k<size;k+=3){const l=(1-crisp)/(Math.sqrt(S[k]*S[k]+S[k+1]*S[k+1]+S[k+2]*S[k+2])||1);S[k]*=l;S[k+1]=S[k+1]*l+back;S[k+2]*=l}
    const sides=both?2:1
    let last=name,b=room(name,pick?6:nu*nv*6*sides),{p,n,t:uv}=b,at=b.at
    f=0
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
      corners(i,j,w)
      for(let t=0;t<6;t+=3,f+=3){
        if(pick){
          const as=pick((i+(t?.67:.33))/nu,(j+(t?.67:.33))/nv,i,j)
          if(as!==last||(at+6)*3>p.length){b.at=at;b=room(as,6);p=b.p;n=b.n;uv=b.t;at=b.at;last=as}
        }
        for(let side=0;side<sides;side++)for(let q=0;q<3;q++,at++){
          const k=cell[t+(side?2-q:q)],e=k*3,o=at*3,x=F[f]+S[e],y=F[f+1]+S[e+1],z=F[f+2]+S[e+2],l=(side?-1:1)/(Math.sqrt(x*x+y*y+z*z)||1)
          p[o]=P[e];p[o+1]=P[e+1];p[o+2]=P[e+2];n[o]=x*l;n[o+1]=y*l;n[o+2]=z*l;uv[at*2]=A[k*2];uv[at*2+1]=A[k*2+1]
        }
      }
    }
    b.at=at
  }
  const knots=(length,cell)=>Math.max(1,Math.round(length/cell*fine))
  // Cloth or film between four corners: below left, below right, above right and
  // above left as seen from outside. Folds hang, so their undersides are steep:
  // that is why most of a foil wall mirrors the sky and only slivers the ground.
  function cloth(name,[a,b,d,e],{cell=.12,rise=cell,deep=.03,big=0,sag=.9,crisp=.75,seed=1,hem=.12,shape,pick,both,back}={}){
    const wide=(apart(a,b)+apart(e,d))/2,tall=(apart(a,e)+apart(b,d))/2,nu=knots(wide,cell),nv=knots(tall,rise)
    const right=unit(add(b,a,-1)),out=unit(cross(right,add(e,a,-1))),up=cross(out,right)
    skin(name,nu,nv,(u,v,i,j)=>{
      const m=Math.min(u*wide,(1-u)*wide,v*tall,(1-v)*tall),loose=hem?clamp(m/hem,0,1):1
      const lift=loose?(spot(i,j,seed)*deep+soft(u*wide/cell/2.7,v*tall/rise/2.7,seed+5)*big)*loose:0
      const x=spot(i,j,seed+1)*.36*wide/nu*loose,y=spot(i,j,seed+2)*.36*tall/nv*loose-sag*lift,z=lift+(shape?shape(u*wide,v*tall):0)
      const A0=(1-u)*(1-v),A1=u*(1-v),A2=u*v,A3=(1-u)*v
      for(let q=0;q<3;q++)Q[q]=a[q]*A0+b[q]*A1+d[q]*A2+e[q]*A3+right[q]*x+up[q]*y+out[q]*z
      return Q
    },{crisp,wide,tall,pick,both,back})
  }
  // A straight line with a front. on(s,x,r) is s along it, x to the side and r to the front.
  function line(from,to,front=[0,0,1]){
    const way=unit(add(to,from,-1)),side=unit(cross(front,way)),face=cross(way,side)
    return {from,to,way,side,face,length:apart(from,to),on(s,x=0,r=0,to=[]){
      for(let q=0;q<3;q++)to[q]=from[q]+way[q]*s+side[q]*x+face[q]*r
      return to
    }}
  }
  // Foil wound round a line. Each row is [where it begins, covering, manner,
  // radius at its edges, how far it stands off between them]; the last row only
  // says where it ends. hull(s,turn,r) may push it out over something it covers,
  // grain draws the creases of the covering out along the line.
  // Manner: length of a cell in metres, sharpness, grain.
  const HOW={tight:[.024,.5],bunch:[.022,.72],crushed:[.034,.66,[1.4,.8]],satin:[.02,.5],smooth:[.035,.45],loose:[.06,.72],sleeve:[.075,.7,[2,.42]]}
  function wind(l,rows,{around=16,seed=1,oval=[1,1],coarse=1,grain,hull,pick,back}={}){
    const nu=Math.max(5,Math.round(around*Math.sqrt(fine)))
    for(let k=0;k<rows.length-1;k++){
      const [s0,name,how,edge,puff]=rows[k],s1=rows[k+1][0],long=s1-s0,sd=seed*31+k
      if(!name)continue
      const [cell,crisp,own=[1,1]]=HOW[how],nv=knots(long,cell*coarse),[gu,gv]=grain??own
      skin(name,nu,nv,(u,v,i,j)=>{
        const n=i%nu,t=1-v,mid=Math.sin(Math.PI*t),end=1-mid
        let turn=(n/nu*2-1)*Math.PI,r=edge+puff*Math.sqrt(mid),step=Math.PI*2/nu
        if(how==='tight')r+=spot(n,j,sd)*.0018
        else if(how==='bunch'||how==='satin'){r+=(spot(n,j,sd)*.0085+spot(n>>1,j>>1,sd+9)*.005)*(j&&j<nv?1:.35);turn+=spot(n,j,sd+1)*.3*step}
        else if(how==='crushed'){r+=((n&1?.5:-.5)+spot(n,j,sd))*.004*(j&&j<nv?1:.3);turn+=spot(n,j,sd+1)*.36*step}
        else if(how==='smooth'){r+=spot(n,0,sd)*.0042*end*end+spot(n,j,sd)*.0014*mid;turn+=spot(n,1,sd)*.25*step}
        else{r+=((n&1?.55:-.55)+soft(n*.9,t*long*5,sd)*.9)*puff*(how==='sleeve'?.24:.42)*(.3+.7*mid);turn+=soft(n+.5,t*long*3.4,sd+2)*.42*step}
        const s=s0+long*t
        if(hull)r=hull(s,turn,r)
        return l.on(s,Math.sin(turn)*r*oval[0],Math.cos(turn)*r*oval[1],Q)
      },{crisp,wide:Math.PI*2*edge*gu,tall:long*gv,ring:true,back,pick:pick&&((u,v)=>pick(s0+long*(1-v),(u*2-1)*Math.PI,name))})
    }
  }
  // Something turned on a lathe: rows of [along the line, radius]. Edges sharper
  // than some forty degrees stay edges.
  function turned(name,l,rows,{sides=14,flat=false,inside=false,start=-Math.PI,sweep=Math.PI*2}={}){
    const n=flat?sides:Math.max(5,Math.round(sides*Math.sqrt(fine))),b=room(name,rows.length*n*6),slope=[],{from,side,face,way}=l,sign=inside?-1:1
    for(let k=1;k<rows.length;k++){const a=rows[k][0]-rows[k-1][0],r=rows[k][1]-rows[k-1][1],q=Math.hypot(a,r)||1;slope.push([a/q,-r/q])}
    const joined=(k,m)=>{const a=slope[k],e=slope[m];if(!e||a[0]*e[0]+a[1]*e[1]<.75)return a;const x=a[0]+e[0],y=a[1]+e[1],q=Math.hypot(x,y);return [x/q,y/q]}
    // Sine and cosine of each corner, and of the way its face looks.
    const round=Array.from({length:n+1},(_,i)=>{const a=start+sweep*i/n;return [Math.sin(a),Math.cos(a),a]}),half=flat&&round.map((_,i)=>{const a=start+sweep*(i+.5)/n;return [Math.sin(a),Math.cos(a)]})
    const knot=(k,i,at,slant)=>{
      const s=rows[k][0],r=rows[k][1],e=round[i],f=half?half[at]:e,x=e[0]*r,z=e[1]*r,nx=slant[0]*f[0]*sign,nz=slant[0]*f[1]*sign,w=slant[1]*sign
      corner(b,from[0]+way[0]*s+side[0]*x+face[0]*z,from[1]+way[1]*s+side[1]*x+face[1]*z,from[2]+way[2]*s+side[2]*x+face[2]*z,
        side[0]*nx+face[0]*nz+way[0]*w,side[1]*nx+face[1]*nz+way[1]*w,side[2]*nx+face[2]*nz+way[2]*w,e[2]*Math.max(r,.02),s)
    }
    for(let k=0;k<slope.length;k++){
      const up=joined(k,k-1),down=joined(k,k+1),m=k+1
      for(let i=0;i<n;i++)if(inside){knot(m,i,i,down);knot(k,i+1,i,up);knot(m,i+1,i,down);knot(m,i,i,down);knot(k,i,i,up);knot(k,i+1,i,up)}
        else{knot(m,i,i,down);knot(m,i+1,i,down);knot(k,i+1,i,up);knot(m,i,i,down);knot(k,i+1,i,up);knot(k,i,i,up)}
    }
  }
  const rod=(name,a,b,r,o)=>{const l=line(a,b,Math.abs(b[1]-a[1])>.9*apart(a,b)?[0,0,1]:[0,1,0]);turned(name,l,[[0,r],[l.length,r]],{sides:7,...o})}
  // A cord through some points, bent softly from one to the next.
  function cord(name,points,r,n=10){
    const last=points.length-1,sides=fine<.6?3:5
    const along=t=>{
      const k=Math.min(last-1,Math.floor(t)),f=t-k,a=points[Math.max(0,k-1)],b=points[k],d=points[k+1],e=points[Math.min(last,k+2)]
      return [0,1,2].map(q=>.5*(2*b[q]+(d[q]-a[q])*f+(2*a[q]-5*b[q]+4*d[q]-e[q])*f*f+(3*b[q]-a[q]-3*d[q]+e[q])*f*f*f))
    }
    let side=null // each ring turns as little as it can against the one before
    if(fine<.6)n=Math.ceil(n/2)
    const rings=Array.from({length:n+1},(_,i)=>{
      const t=i/n*last,w=unit(add(along(Math.min(last,t+.02)),along(Math.max(0,t-.02)),-1)),x=side??(Math.abs(w[1])>.9?[1,0,0]:[0,1,0])
      side=unit(add(x,w,-dot(x,w)));return [along(t),side,cross(w,side)]
    })
    skin(name,sides,n,(u,v,i,j)=>{const a=(i%sides)/sides*Math.PI*2,[p,x,y]=rings[j];return add(add(p,x,Math.cos(a)*r),y,Math.sin(a)*r)},{ring:true,crisp:0,wide:Math.PI*2*r,tall:last*.3})
  }
  // One flat piece between four corners.
  function flat4(b,a,e,g,h){
    const n=unit(cross(add(e,a,-1),add(h,a,-1))),u=apart(a,e),v=apart(a,h),put=(p,x,y)=>corner(b,p[0],p[1],p[2],n[0],n[1],n[2],x,y)
    put(a,0,0);put(e,u,0);put(g,u,v);put(a,0,0);put(g,u,v);put(h,0,v)
  }
  const quad=(name,a,b,d,e)=>flat4(room(name,6),a,b,d,e)
  // Triangles between knots [x,y,z,u,v], given three by three. They are flat,
  // unless facing(knot, number of the triangle) says where each corner looks.
  function facets(name,knots,list,facing){
    const b=room(name,list.length)
    for(let k=0;k<list.length;k+=3){
      const a=knots[list[k]],e=knots[list[k+1]],g=knots[list[k+2]],n=facing?null:unit(cross(add(e,a,-1),add(g,a,-1)))
      for(const q of [a,e,g]){const m=n??facing(q,k/3);corner(b,q[0],q[1],q[2],m[0],m[1],m[2],q[3],q[4])}
    }
  }
  // The three directions of something that was turned by a quaternion.
  function axes([x,y,z,w]=[0,0,0,1]){
    const l=1/Math.hypot(x,y,z,w);x*=l;y*=l;z*=l;w*=l
    return [[1-2*(y*y+z*z),2*(x*y+w*z),2*(x*z-w*y)],[2*(x*y-w*z),1-2*(x*x+z*z),2*(y*z+w*x)],[2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y)]]
  }
  function box(name,[w,h,d],at,q){
    const [X,Y,Z]=axes(q),b=room(name,36),p=(x,y,z)=>add(add(add(at,X,x*w/2),Y,y*h/2),Z,z*d/2)
    for(const g of [-1,1]){
      flat4(b,p(-g,-1,g),p(g,-1,g),p(g,1,g),p(-g,1,g))
      flat4(b,p(g,-1,g),p(g,-1,-g),p(g,1,-g),p(g,1,g))
      flat4(b,p(-1,g,g),p(1,g,g),p(1,g,-g),p(-1,g,-g))
    }
  }
  // A pebble of eight faces, not one of them the same.
  function pebble(name,at,size,seed){
    const b=room(name,24),k=(i,m)=>size*m*(1+.3*spot(i,seed,3)),tip=[[k(0,1),0,0],[0,0,k(1,.8)],[-k(2,1),0,0],[0,0,-k(3,.85)]],q=axes([spot(4,seed,3)*.2,spot(5,seed,3),spot(6,seed,3)*.2,1])
    const p=a=>add(add(add(at,q[0],a[0]),q[1],a[1]),q[2],a[2]),up=p([k(7,.3),k(8,.7),k(9,.2)]),down=p([0,-size*.6,0])
    const face3=(a,e,g)=>{const n=unit(cross(add(e,a,-1),add(g,a,-1)));for(const v of [a,e,g])corner(b,v[0],v[1],v[2],n[0],n[1],n[2],v[0],v[2])}
    for(let i=0;i<4;i++){const a=p(tip[i]),e=p(tip[(i+1)&3]);face3(e,a,up);face3(a,e,down)}
  }
  // A beam of one section along a bent path. 'side' stays level all the way.
  function beam(name,path,section,side=[1,0,0]){
    const rows=path.map((p,k)=>{
      const a=k?unit(add(p,path[k-1],-1)):null,b=k<path.length-1?unit(add(path[k+1],p,-1)):null,w=unit(add(a??b,b??a)),n=cross(side,w),long=a&&b?1/Math.max(.5,dot(w,b)):1
      return section.map(([x,y])=>add(add(p,side,x),n,y*long))
    })
    const m=section.length,t=room(name,rows.length*m*6+12)
    for(let k=1;k<rows.length;k++)for(let i=0;i<m;i++)flat4(t,rows[k][i],rows[k][(i+1)%m],rows[k-1][(i+1)%m],rows[k-1][i])
    for(let i=1;i<m-1;i+=2){const a=rows[0],b=rows.at(-1);flat4(t,a[0],a[i],a[i+1],a[(i+2)%m]);flat4(t,b[0],b[(i+2)%m],b[i+1],b[i])}
  }
  return {
    skin,cloth,line,wind,turned,cord,quad,facets,box,rod,beam,pebble,knots,
    // Everything that follows is turned this many quarters round the lander.
    face(k){c=[1,0,-1,0][k&3];s=[0,1,0,-1][k&3]},
    build(group,cover,shape=T.Mesh){
      const made=[]
      for(const [name,b] of bins){
        const g=new T.BufferGeometry()
        g.setAttribute('position',new T.BufferAttribute(b.p.subarray(0,b.at*3),3));g.setAttribute('normal',new T.BufferAttribute(b.n.subarray(0,b.at*3),3));g.setAttribute('uv',new T.BufferAttribute(b.t.subarray(0,b.at*2),2))
        const mesh=new shape(g,cover(name));mesh.name=name;group.add(mesh);made.push(mesh)
      }
      bins.clear()
      return made
    }
  }
}

// The coverings of the ladder strut from its top down, in metres along it, as
// they follow each other in 5862, 5866, 5869, 5897, 5899 and 5900.
const LADDER=[
  [.335,'tape','tight',.0835,.002],[.365],[.42,'satin','satin',.085,.007],[.51,'kapton_gold','bunch',.087,.003],[.55,'tape','tight',.087,.003],
  [.585,'satin','satin',.085,.007],[.7,'tape','tight',.085,.003],[.75,'foil_silver','smooth',.085,.006],[.89,'satin','satin',.086,.005],
  [.95,'tape','tight',.085,.003],[1.005,'foil_silver','smooth',.086,.005],[1.04,'satin','satin',.09,.008],[1.14,'kapton_gold','bunch',.089,.004],
  [1.165,'tape','tight',.089,.003],[1.2,'foil_silver','smooth',.088,.004],[1.5,'foil_silver','smooth',.087,.007],[1.635,'tape','tight',.085,.003],
  [1.675,'foil_silver','smooth',.086,.004],[1.71,'satin','satin',.09,.008],[1.8,'kapton_gold','bunch',.088,.004],[1.82,'foil_silver','smooth',.087,.006],
  [1.875,'tape','tight',.083,.003],[1.925,'foil_silver','smooth',.083,.004],[1.955,'kapton_gold','bunch',.084,.003],
  [1.985,'pad_gold','sleeve',.082,.02],[2.44,'tape','tight',.083,.003],[2.485,'pad_gold','sleeve',.082,.02],[2.965,'tape','tight',.08,.003],[2.99]]
// The other three as in 5917 to 5920, 5925 and 5927: silver with tape about
// every quarter of a metre, then two sleeves of loose gold foil.
const OTHERS=[
  [.335,'tape','tight',.0835,.002],[.365,'foil_silver','crushed',.085,.004],[.56,'tape','tight',.085,.003],[.6,'foil_silver','crushed',.085,.004],
  [.82,'tape','tight',.085,.003],[.86,'foil_silver','crushed',.085,.004],[1.1,'tape','tight',.085,.003],[1.14,'foil_silver','crushed',.085,.004],
  [1.37,'tape','tight',.085,.003],[1.41,'foil_silver','crushed',.085,.005],[1.65,'tape','tight',.085,.003],[1.69,'foil_silver','crushed',.085,.005],
  [1.94,'tape','tight',.084,.003],[1.985,'pad_gold','sleeve',.082,.02],[2.43,'tape','tight',.083,.003],[2.47,'pad_gold','sleeve',.082,.02],[2.93,'tape','tight',.08,.003],[2.955]]
// The nine rungs: height and distance to the front. Published are 9 inches from
// rung to rung. The photographs give 8.5, and they win here.
const RUNGS=[[2.615,3.01],[2.459,3.14],[2.304,3.28],[2.116,3.38],[1.928,3.479],[1.74,3.584],[1.552,3.689],[1.364,3.794],[1.176,3.898]]
const RAIL=.251
// Leaves of film that shine in 5862, 5863 and 5866: their corners in centimetres,
// to the right of the left end of a wall and up from the pads. Read off the
// photographs after they had been drawn flat onto the wall. First the golden ones
// of the forward face, then the salmon ones below its tape, then those beside it.
const leaves=text=>text.split('/').map(row=>row.trim().split(' ').map(Number))
const GOLDEN=leaves(`58.5 180.5 57 184 58.5 193 60 199 65.5 205 67 204 64 196 62 188 60 182/65 190 66 192.5 68 197 72 203.5 77.5 208.5 79 209 78.5 206.5 74 201 70 194.5 68 190
  /66.5 187 69 187 68 180/80 192 84 200 90 207 94.5 212 94 207.5 87 200 82.5 194.5/104 194.5 101.5 185.5 106 187/36 193.5 42.5 194.5 47 188 43.5 190/53 199.5 56.5 199 56 195.5/30 189.5 31 180.5 35 183 39.5 182.5 34 187
  /102 271.5 107 269.5 112 266.5 127 267 121 263 113 261 110.5 261 112 264.5 107 266/92 277.5 98 275.5 104 272.5 109.5 267.5 107.5 260.5 103 266.5 97 272/127.5 263.5 132.5 264.5 136 260.5 131 262/133.5 265.5 136 266 136 264.5
  /117 251 122 255.5 129 257.5 134.5 254 126.5 252.5/121.5 260.5 127 261.5 129 258 126.5 259.5/125 245.5 128 245.5 131.5 248.5 136 249 132 246 129 243.5/131.5 249 136 253.5 136 251/121 231 126.5 237.5 132 240.5 135.5 242 136 236.5 128 234.5
  /117 221.5 119 225.5 121.5 228.5 126.5 227.5 122 224.5/121.5 204 126.5 211.5 129 212 134 208.5 134.5 204 128 205.5/117 203.5 121.5 204 125.5 198.5 130.5 196 134 197 133.5 191.5 129 194.5 123 197/110 215.5 114 216 116 212.5 112 213.5/113.5 217 116 219.5 119 219 117 217/131.5 213.5 134.5 215 134.5 213
  /49 228.5 52.5 226 55.5 220.5 53.5 220 52 223.5/54 222 57.5 225 57 221/42.5 214 44.5 218 49 223 50.5 221 47 218/44.5 213 48 217.5 53.5 218.5 50 216/83.5 221 86 230 87.5 229.5 85.5 223/72 220.5 76 221.5 80 220 75 219.5/78.5 223.5 82 222.5 83 219.5 80 221
  /24.5 228.5 29.5 229 33.5 226 34.5 218.5 29.5 222 25.5 225.5/34.5 222 35 230 38 237.5 38 234 36 226/60.5 283 65 285.5 69.5 286 66.5 282/26.5 251.5 28 262 29.5 270 35 277 40.5 284.5 41 282 35.5 272 31 266/39 262 43 259.5 43.5 253 46 253.5 47.5 257 54.5 260.5 50 261 45.5 259.5 44 262.5/130 285.5 135.5 286 135.5 284.5`)
const SALMON=leaves(`33.5 178.5 40.5 178.5 44 173 48.5 167.5 40.5 165.5 36 162.5 32.5 158 29.5 161.5 29 167 30.5 173 33.5 175/22.5 168.5 27.5 168.5 28.5 163/60.5 178.5 70.5 178 72.5 173 77.5 162.5 75 163 67 175/84 174.5 84.5 178.5 93.5 178.5 93 176/16 173 20 178.5 22 175 20 162 15 162
  /107 173 112 176.5 112 171/117 172 123 178 124 172.5/125 291.5 130 293 137 291.5 134 290/120 296 124.5 292 122 290`)
const BESIDE=leaves(`-2 210.5 12 224 21 229 35 211.5 25 213.5 5 202 -2 203/22 229.5 28 234 33 227 34.5 217.5 28.5 225/-2 231 7 229.5 11.5 222.5 5.5 225 -2 226/-2 237 6 236 0 233.5 -2 233/6.5 199 27 195 28 178.5 17 183 7 188.5/-2 198 0 199.5 5 198.5 4.5 189 -2 188.5
  /-2 258.5 5 256.5 -2 252.5/1 250 7 250.5 15 246.5 8 246/0 173.5 23 173.5 22 171 0 170/43 199 46.5 202 46 197`)
// The other three legs hang before film in broad dull bands: on the left after
// 5927 and 5929, at the back after 5922, on the right after 5872 and 5922. The
// last one is the wall with the painted flag, after 5872 and 5915.
const LEFT=leaves(`20 262 36 265 55 256 42 256/35 271 51 268.5 65 257 53.5 261/70 266 83 274 111 265 123 258 95 257 71 259.5/93 287 114 290 111 276 96 278/41 197 45 197 55 191 44 192/84 241 89 246 87 225/84 223 98 223 90 210/116 219 125 216 132 209 120 211
  /12 150 17 163 23 166 20 150/26 150 31 160 42 162 34 150/52 176 70 184 96 178 88 168 60 168`)
const BACK=leaves(`0 280 27 274 32 251 30 230 12 219 0 220/31 272 61 260 52 239 34 235/59 236 82 249 85 230 75 205 58 208/82 226 100 236 100 211/85 266 113 269 117 251 103 214 96 248/52 303 88 297 55 293`)
const RIGHT=leaves(`55 264.5 61 269 74.5 283 70 272/79 271 88 272 86 250 87 233 82 245/97 272 107 258 117 229 110 238/93 242 103 248 107 229 117 204 103 211/108 287 116 286 129 263 125 264/117 260 125 251 134 217 125 229/116 296 134 292 119 290
  /30 190 41 203 60 200 57 176 49 170 30 173/60 175 63 202 83 204 79 181/82 182 86 201 101 203 97 185/15 266 24 277 40 255 15 255/61 264.5 98 269 79 255 52 254`)
const FLAGGED=leaves(`13.5 280 25.5 284 30.5 272 37.5 260.5 44 251 50.5 249.5 57 243 59.5 233 55.5 225 49 230 41 239.5 31 254 21.5 267/7 276 10.5 274.5 20 257.5 29.5 242 25 241 17 256/23 238 29.5 239.5 39.5 233 50.5 223.5 29.5 222 32 230/-3 301 5 306 22 309 10 302/2 284 10 297 14 288 8 283.5
  /17 302 26 306 32 293 24 295/-3 291 0 293 5 288 -3 288/30 291 36 284 45 268 43 267 34 280/5.5 223 12 232.5 20 222/-3 222 -2.5 235 4 231.5 -1 230/1.5 244.5 5 244.5 12 235 8 233/96 252.5 99 256 118.5 255 130 252.5 131 235 126.5 228.5 119 231.5 120 244.5 107 247.5
  /133 241.5 144 259 150.5 268.5 148 254 141 239.5/135 235 147.5 239 138 233/166 298 170 304 176 305 174 286 168 284/178 304 188 306 192 298 190 284 181 285/186 215.5 193 228 197 226 197 218.5 191 210.5/25 183 60 183 57 171 42.5 173.5/9.5 176.5 23 175 25 171 13 172.5
  /4 170 20 167 43.5 157 28 156 15 154/65 182 68 185 73 175 69 172/62 247 80 263 103 268 98 260 76 249/64 240 82 243 97 243 84 236`)
// Thin bright folds, as [width, corner, corner ...], and shapes that stay dim.
const FOLDS=leaves(`1 68 181 78 189.5 84 190 91 192 98 197 102.5 199.5/1.3 91 181 102 197.5/1 90 180.5 99 185 108 187/1.2 39 194 47 196 55 196/1.4 45 192.5 55 185.5/1.2 37.5 219.5 40 224.5 44 226/1.4 44.5 262 52.5 266/1 126 289.5 136 280/1 128 289 134.5 280.5/1.2 133 271 138 278/1.2 65.5 190 68 181/1 43 188 58 181`)
const STREAKS=leaves(`1.6 170 217 181 249 184 260 191 254/1.4 169 167 183 197/1.2 169 167 197 204/1.2 169 167 198 193/2 160 190 168 230 170 268/1.4 126 218 134 205 139 190`)
const CREASES=leaves(`1.2 78 162.5 90.5 170.5 96 169.5/1.3 71.5 177 76 173.5 80 172.5 83 174.5/1 103 177.5 124 157/1 100 172 105 164 112 162/1 57 174.5 66.5 162/1 49 169.5 64 159`)
const DIM=leaves(`27.5 195 42 191.5 36 189 28.5 179.5/36 211 42 206.5 40 200 26 197/29.5 177 36 181 41 167 35 168/28 175 42 179 47.5 196 46 187 42 177`)
// How far that film reaches over the black panel, in centimetres, by height.
const REACH=[[150,47],[180,47],[200,46],[210,42],[221,37],[230,33],[236,29],[244,20],[249,12],[257,5],[261,0]]
// Mission time at which something here changed, from the crew's own words.
const TABLE=parse('109:21:18'),UNVEILED=parse('109:52:19'),FLAG=parse('110:06:00'),BAY=parse('110:53:38')

// Colours are given as linear reflectance and painted the way a screen counts.
const ink=(r,g=r,b=g)=>`rgb(${[r,g,b].map(v=>Math.round(255*(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055))).join()})`
function board(T,renderer,w,h,draw){
  const c=typeof document==='undefined'?new OffscreenCanvas(w,h):Object.assign(document.createElement('canvas'),{width:w,height:h})
  draw(c.getContext('2d'))
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t
}
// Block letters with cut corners, as on the side of the lander: strokes on a
// field one wide and one high.
const LETTERS={
  U:[[0,0,0,.86,.2,1,.8,1,1,.86,1,0]],N:[[0,1,0,0,1,1,1,0]],I:[[.5,0,.5,1]],T:[[0,0,1,0],[.5,0,.5,1]],E:[[1,0,0,0,0,1,1,1],[0,.5,.85,.5]],
  D:[[0,0,.72,0,1,.17,1,.83,.72,1,0,1],[.09,0,.09,1]],S:[[1,.2,.8,0,.2,0,0,.15,0,.36,.2,.5,.8,.5,1,.64,1,.85,.8,1,.2,1,0,.8]],A:[[0,1,.3,0,.7,0,1,1],[.16,.66,.84,.66]]
}
// Where each letter begins and ends across the plate, measured on 5894.
const NAME=[['UNITED',.072,[.038,.174,.2,.347,.376,.42,.44,.59,.62,.78,.807,.96]],['STATES',.54,[.03,.166,.186,.327,.322,.464,.46,.602,.632,.788,.8,.96]]]
// The name of the country above, the flag below, each .66 by .38 m.
const paintPlates=(T,renderer,w)=>board(T,renderer,w,Math.round(w*.38/.66)*2,g=>{
  const h=Math.round(w*.38/.66),e=w*.016
  g.fillStyle=ink(.42,.27,.09);g.fillRect(0,0,w,h*2)
  g.fillStyle=ink(.72,.71,.67);g.fillRect(e,e,w-2*e,h-2*e)
  const thick=w*.037
  g.strokeStyle=ink(.02);g.lineWidth=thick;g.lineJoin='bevel'
  for(const [word,top,across] of NAME)[...word].forEach((letter,i)=>{
    const x=w*across[i*2]+thick/2,a=w*across[i*2+1]-thick/2-x,y=h*top+thick/2,b=h*.395-thick
    for(const s of LETTERS[letter]){g.beginPath();for(let k=0;k<s.length;k+=2)g[k?'lineTo':'moveTo'](x+s[k]*a,y+s[k+1]*b);g.stroke()}
  })
  // Fifty stars and thirteen stripes.
  g.fillStyle=ink(.72,.71,.67);g.fillRect(e,h+e,w-2*e,h-2*e)
  const x=e*1.6,y=h+e*1.6,W=w-2*x,H=h-e*3.2,bar=H/13
  g.fillStyle=ink(.46,.035,.04);for(let i=0;i<13;i+=2)g.fillRect(x,y+i*bar,W,bar)
  g.fillStyle=ink(.022,.032,.12);g.fillRect(x,y,W*.4,bar*7)
  g.fillStyle=ink(.74)
  for(let r=0;r<9;r++)for(let i=0;i<(r&1?5:6);i++){
    const cx=x+W*.4*(i*2+(r&1?2:1))/12,cy=y+bar*7*(r+1)/10,o=bar*.31
    g.beginPath();for(let k=0;k<10;k++){const a=k*Math.PI/5,q=k&1?o*.4:o;g.lineTo(cx+Math.sin(a)*q,cy-Math.cos(a)*q)}g.fill()
  }
})
// Coasts as longitude and latitude, coarse, for two globes three centimetres high.
const COASTS=[
  [-168,66,-156,71,-128,70,-95,69,-93,60,-82,55,-79,52,-78,62,-70,61,-64,58,-56,52,-65,47,-70,43,-76,36,-81,31,-80,25,-83,29,-90,30,-97,27,-97,20,-91,18,-87,21,-88,16,-83,11,-78,8,-85,10,-95,16,-105,20,-110,24,-113,31,-118,34,-124,41,-124,48,-132,55,-145,60,-158,57,-165,62],
  [-122,73,-100,74,-85,74,-80,69,-65,66,-75,78,-90,81,-112,78],[-45,60,-53,67,-58,75,-70,78,-35,83,-20,80,-22,72,-35,66],
  [-78,8,-72,12,-62,10,-51,4,-44,-2,-35,-6,-39,-15,-41,-22,-48,-27,-54,-34,-58,-38,-65,-42,-66,-48,-69,-54,-74,-50,-73,-40,-71,-30,-70,-18,-76,-13,-81,-5,-80,1],
  [173,-35,178,-38,174,-41,167,-46,172,-43],
  [-9,43,-9,37,-2,37,3,42,8,44,12,42,16,38,18,40,13,45,19,42,23,37,26,40,30,41,36,37,35,31,40,20,43,13,52,17,59,22,56,26,50,29,57,26,66,25,72,20,77,8,80,14,88,22,94,17,98,9,103,2,102,12,109,12,107,20,117,24,122,30,120,37,126,35,129,37,128,41,135,44,141,53,155,59,163,60,170,62,178,66,178,69,160,70,140,73,112,74,100,78,80,73,68,69,40,67,28,71,15,68,5,61,8,58,17,61,24,66,22,60,28,60,20,55,10,54,4,52,-2,48],
  [-6,36,10,37,11,34,20,31,32,31,35,27,38,18,43,12,51,12,47,4,40,-4,40,-15,35,-21,33,-27,27,-34,19,-34,15,-27,12,-17,13,-6,9,1,9,4,4,6,-8,4,-13,8,-17,14,-17,21,-10,30],
  [114,-24,122,-20,130,-14,136,-14,139,-19,142,-13,146,-21,153,-28,150,-39,140,-40,131,-34,118,-37],
  [-5,50,1,52,-3,58,-6,55],[44,-25,50,-15,47,-25],[131,-1,141,-3,150,-10,140,-8],[109,1,117,7,117,-3,110,-3],[95,5,105,-5,100,0],[130,32,140,36,141,43,137,37]
]
// What is engraved on it, set out as in 5899. Names nobody could read at this
// size are thin lines here, and so are the signatures.
const paintPlaque=(T,renderer,w)=>board(T,renderer,w,Math.round(w*.194/.2286),g=>{
  const h=Math.round(w*.194/.2286),X=m=>w/2+m/.2286*w,Y=t=>t*h,m=w/.2286,dark=ink(.016,.014,.014)
  g.fillStyle=ink(.55,.54,.52);g.fillRect(0,0,w,h)
  // Brushed steel: faint streaks from top to bottom.
  for(let i=0;i<w;i+=2){g.fillStyle=spot(i,1,7)>0?'rgba(255,255,255,.05)':'rgba(0,0,0,.06)';g.fillRect(i,0,1+(spot(i,2,7)>0),h)}
  g.strokeStyle=g.fillStyle=dark;g.lineJoin='round';g.lineCap='round'
  for(const [e,l] of [[.0118,.0011],[.0141,.0005]]){
    const x=e*m,y=(e+.0052)*m,r=.004*m;g.lineWidth=l*m;g.beginPath()
    g.moveTo(x+r,y);g.arcTo(w-x,y,w-x,h-y,r);g.arcTo(w-x,h-y,x,h-y,r);g.arcTo(x,h-y,x,y,r);g.arcTo(x,y,w-x,y,r);g.closePath();g.stroke()
  }
  // Cut corners with their screws.
  for(const sx of [-1,1])for(const sy of [-1,1]){
    const x=w/2+sx*(w/2-.0035*m),y=h/2+sy*(h/2-.0035*m);g.lineWidth=.0007*m
    g.beginPath();g.moveTo(x,y-sy*.019*m);g.lineTo(x-sx*.019*m,y);g.stroke()
    for(const [a,b] of [[.004,.004],[.0095,.0035],[.0035,.0095]]){g.beginPath();g.arc(x-sx*a*m,y-sy*b*m,.0009*m,0,7);g.fill()}
  }
  for(const [cx,middle] of [[-.0345,-110],[.0335,70]]){
    const R=.0304*m,x=X(cx),y=Y(.29)
    g.save();g.beginPath();g.arc(x,y,R,0,7);g.lineWidth=.0009*m;g.stroke();g.clip()
    for(const c of COASTS){
      const p=[];let seen=0
      for(let k=0;k<c.length;k+=2){
        let d=((c[k]-middle+540)%360-180);if(Math.abs(d)<88)seen++;d=clamp(d,-91,91)*Math.PI/180
        const f=c[k+1]*Math.PI/180,q=1+Math.cos(f)*Math.cos(d);p.push(x+Math.cos(f)*Math.sin(d)/q*R,y-Math.sin(f)/q*R)
      }
      if(seen*4<c.length)continue
      g.beginPath();for(let k=0;k<p.length;k+=2)g.lineTo(p[k],p[k+1]);g.closePath();g.fill()
    }
    g.beginPath();const s=cx<0?.12:-.05;for(let k=0;k<=12;k++)g.lineTo(x+(s+(k/12-.5)*(cx<0?.62:.74))*R,y+(.98-.23*Math.sin(k/12*Math.PI)-.05*spot(k,cx<0?1:2,8))*R);g.closePath();g.fill()
    g.restore()
  }
  // Each line is stretched to its measured width, whatever type the reader has.
  g.textAlign='center';g.textBaseline='alphabetic';g.font=`600 ${Math.round(.0074*m)}px Futura,Arial,sans-serif`
  for(const [text,t,wide] of [['HERE MEN FROM THE PLANET EARTH',.498,.140],['FIRST SET FOOT UPON THE MOON',.536,.134],['JULY 1969, A. D.',.577,.062],['WE CAME IN PEACE FOR ALL MANKIND',.630,.154]]){
    g.save();g.translate(X(0),Y(t));g.scale(wide*m/Math.max(1,g.measureText(text).width),1);g.fillText(text,0,0);g.restore()
  }
  const scrawl=(x0,x1,t,tall,seed)=>{
    g.lineWidth=.00055*m;g.beginPath();const n=Math.round((x1-x0)/.0011)
    for(let k=0;k<=n;k++){const f=k/n,big=k%9===0?1.9:1;g.lineTo(X(mix(x0,x1,f)+.0012*spot(k,seed,9)),Y(t)+(k&1?-1:.35)*tall*m*big*(.45+.4*spot(k,seed,10))*(.7+.3*Math.cos(f*5)))}
    g.stroke()
  }
  const name=(x,t,wide)=>{g.fillRect(X(x-wide/2),Y(t),wide*m,.0008*m)}
  scrawl(-.084,-.062,.705,.0042,1);scrawl(-.024,.027,.702,.0028,2);scrawl(.046,.084,.700,.0028,3);scrawl(-.034,.036,.828,.0042,4)
  for(const [x,t,wide] of [[-.073,.752,.026],[-.073,.773,.016],[0,.752,.032],[0,.773,.022],[.066,.752,.028],[.066,.773,.019],[0,.867,.03],[0,.889,.07]])name(x,t,wide)
})

// The work in steps, for whoever wants to let a frame pass between them: run it
// until it is done, the last value is the part. lower() does all of it at once.
export function* steps({T,matter,patch:light,quality,renderer,ground,regolith,group,foil,at,sun,reduced}){
  const low=quality==='low',fine=low?.33:quality==='high'?1.5:1
  // On a small computer coverings that look alike are drawn as one.
  const same=low?{tape:'kapton_amber',pad_gold:'film',inconel_dark:'inconel_black',strut_sleeve_grey:'inconel_black',panel_lavender:'blanket_grey_q2',blanket_grey_q3:'blanket_grey_q2',rack:'aluminium_grey',crushed_film:'kapton_copper',satin:'ladder',sack:'inconel_black',panel_pale:'aluminium_grey'}:{}
  const still=workshop(T,fine,same),{skin,cloth,line,wind,turned,cord,quad,facets,box,rod,beam,pebble,knots,face}=still
  // Where a place of this frame lies on the site, and how high the ground is there.
  const o=at(0,0,0),ex=at(1,0,0).sub(o),ez=at(0,0,1).sub(o),site=(x,z)=>[o.x+ex.x*x+ez.x*z,o.z+ex.z*x+ez.z*z]
  const high=(x,z)=>ground.height(...site(x,z))-o.y

  // ---- the body: an octagon, corner after corner as seen from outside ----
  const ring=(a,b)=>[[-a,b],[a,b],[b,a],[b,-a],[a,-b],[-a,-b],[-b,-a],[-b,a]]
  const BODY=ring(.704,2.112),SKIRT=ring(.529,1.586),TOP=3.277,TAPE=1.8,FOLD=1.6,HEM=1.5,DOWN=1.2
  const wall=(k,y0,y1,p=BODY,q=BODY)=>{const a=p[k],b=p[(k+1)&7],c=q[(k+1)&7],d=q[k];return [[a[0],y0,a[1]],[b[0],y0,b[1]],[c[0],y1,c[1]],[d[0],y1,d[1]]]}
  // A place on wall k: x from its left end, y up, z out of it.
  const on=k=>{
    const [a,b]=wall(k,0,1),right=unit(add(b,a,-1)),out=[-right[2],0,right[0]],turn=Math.atan2(out[0],out[2])/2
    return Object.assign((x,y,z=0)=>[a[0]+right[0]*x+out[0]*z,y,a[2]+right[2]*x+out[2]*z],{right,out,q:[0,Math.sin(turn),0,Math.cos(turn)]})
  }
  const patch=(k,x0,y0,x1,y1,z=.02)=>{const p=on(k);return [p(x0,y0,z),p(x1,y0,z),p(x1,y1,z),p(x0,y1,z)]}
  // Folds that stand up from a line of tape like petals. Those that lean out
  // see the sunlit ground and shine, those that lean in see the black sky.
  function petals(name,k,x,y,n,{spread=1,long=.3,wide=.05,seed=1,lean=.16,turn=0,fall=.09,off=0,bag=still}={}){
    const p=on(k)
    for(let q=0;q<n;q++){
      const r=i=>spot(q,i,seed),a=turn+((q+.5)/n*2-1)*spread+r(1)*.16,l=long*(.72+.36*r(2)),w=wide*(1+.5*r(3)),foot=x+a*fall+r(4)*.02,ca=Math.cos(a),sa=Math.sin(a),bend=r(5)*.5,tilt=lean+.24*r(6),roll=r(7)*.5
      const half=[.16,.62,1,.72,.05]
      bag.skin(name,2,4,(u,v,i,j)=>{
        const c=i-1,h=w*half[j],s=c*h+bend*l*v*v*.3,t=v*l,z=.01+t*tilt+(c?-.28:.34)*h+c*h*roll+.05*l*Math.sin(v*3)*r(8)
        return p(foot+s*ca+t*sa,y+t*ca-s*sa,off+Math.max(.004,z))
      },{crisp:.6,wide:w*2,tall:l,both:!low})
    }
  }
  // A leaf with an outline from the tables above. How it leans decides what it
  // mirrors: upright the black sky, a few degrees forward the lit plain beyond the
  // shadow of the lander, more than that the shadow itself. 'lean' is that slope at
  // y 1.8 and 'more' what each metre of height adds: with these numbers the leaves
  // of the forward face shine from all three places where they were photographed.
  // Blunt corners are bent, not cut. A leaf is a little curved, a large one has
  // creases, and its upper edges shine.
  const RIM={kapton_amber:'film',kapton_copper:'kapton_amber'}
  function leaf(name,k,q,seed,{lean=.036,more=.112,turn=.05,off=.02,rim=!low,bow=1,aside=0}={}){
    const p=on(k)
    let c=[],area=0,foot=9,mx=0,my=0
    for(let i=0;i<q.length;i+=2)c.push([q[i]/100,q[i+1]/100])
    if(rim)c=c.flatMap((b,i)=>{
      const a=c.at(i-1),d=c[(i+1)%c.length],ax=a[0]-b[0],ay=a[1]-b[1],dx=d[0]-b[0],dy=d[1]-b[1]
      return ax*dx+ay*dy>.35*Math.hypot(ax,ay)*Math.hypot(dx,dy)?[b]:[[b[0]+ax*.2,b[1]+ay*.2],[b[0]+dx*.2,b[1]+dy*.2]]
    })
    const n=c.length
    c.forEach(([x,y],i)=>{const [a,b]=c[(i+1)%n];area+=x*b-a*y;mx+=x/n;my+=y/n;foot=Math.min(foot,y)})
    if(area<0)c.reverse()
    const s=lean+more*(my-1.8)+.012*spot(seed,1,401),w=turn*spot(seed,2,401)+aside,cx=rim?1.2*spot(seed,3,401):0,cy=.25*bow*spot(seed,4,401),split=Math.abs(area)>.012?.035:0
    const put=(x,y)=>[...p(x,y,off+s*(y-foot)+w*(x-mx)+Math.abs(w)*.08),x,y],knots=c.map(([x,y])=>put(x,y)),edge=[]
    const list=T.ShapeUtils.triangulateShape(c.map(([x,y])=>new T.Vector2(x,y)),[]).flat()
    if(rim)for(let i=0;i<n;i++){
      const a=i,b=(i+1)%n,[ax,ay]=c[a],[bx,by]=c[b],l=Math.hypot(bx-ax,by-ay)
      if(ax-bx>.2*l){const o=knots.length,h=.0035*(ax-bx)/l,g=.0035*(by-ay)/l;knots.push(put(bx+g,by+h),put(ax+g,ay+h));edge.push(a,o+1,o,a,o,b)}
    }
    const face=(q,h)=>{const x=cx*(q[3]-mx)-w+h,y=cy*(q[4]-my)-s+h*.3;return unit([p.right[0]*x+p.out[0],y,p.right[2]*x+p.out[2]])}
    facets(name,knots,list,(q,t)=>face(q,split*spot(t,seed,402)));if(edge.length)facets(RIM[name]??name,knots,edge,q=>face(q,0))
  }
  // A crease that stands up: a bright line with some bends.
  function fold(name,k,[wide,...q],seed,o){
    const put=(i,d)=>{const j=Math.min(i,q.length-4),x=q[j+2]-q[j],y=q[j+3]-q[j+1],l=Math.hypot(x,y),w=wide/2*d*(i&&i<q.length-2?1:.4);return [q[i]-y/l*w,q[i+1]+x/l*w]}
    for(let i=0;i<q.length-2;i+=2)leaf(name,k,[...put(i,-1),...put(i+2,-1),...put(i+2,1),...put(i,1)],seed,{rim:false,...o})
  }
  // Several of them that stand up from one place.
  function spray(name,k,x,y,n,{turn=0,spread=.4,long=.3,wide=1,seed=1,fall=.07,...o}={}){
    for(let i=0;i<n;i++){
      const r=j=>spot(i,j,seed),a=turn+((i+.5)/n*2-1)*spread+r(1)*.12,l=long*(72+36*r(2)),b=a+r(3)*.35,x0=(x+a*fall+r(4)*.02)*100,x1=x0+Math.sin(a)*l*.55,y1=y*100+Math.cos(a)*l*.55
      fold(name,k,[wide*(1+.4*r(5)),x0,y*100,x1,y1,x1+Math.sin(b)*l*.45,y1+Math.cos(b)*l*.45],seed+i,o)
    }
  }
  // The forward face is amber film and lies quite flat. The others are crushed film
  // that hangs in long upright folds.
  for(const [n,k] of [[0,0],[1,2],[2,4],[3,6]]){
    const low1=n?HEM:FOLD
    cloth('crushed_film',wall(k,TAPE,TOP),n?{cell:.085,rise:.24,deep:.026,big:.05,sag:.6,crisp:.6,back:.2,seed:11+n*7}:{cell:.12,rise:.15,deep:.01,big:.022,sag:1.2,crisp:.65,back:.1,seed:11})
    // Below the tape a strip hangs in pleats like a short curtain, and the skirt turns in.
    const p=on(k),folds=knots(1.41,.115)
    quad('inconel_black',...wall(k,low1-.02,TAPE))
    if(n)skin('crushed_film',folds,3,(u,v,i,j)=>{
      const loose=i%folds?1:0,off=(i&1?.058:.02)*(.62+.13*j)+.008*spot(i,j,19+n)
      return p(u*1.408+loose*.032*spot(i,j,17+n),TAPE+.02-(1-v)*.33+loose*.024*spot(i,j,20+n),.01+loose*off)
    },{crisp:.8,wide:1.41,tall:.33})
    cloth('crushed_film',wall(k,DOWN,low1,SKIRT,BODY),{cell:.11,rise:.12,deep:.032,big:.06,sag:.3,crisp:.7,seed:13+n*7})
    if(!n){
      cloth('kapton_copper',wall(0,FOLD-.02,TAPE).map(([x,y,z])=>[x,y,z+.006]),{cell:.1,rise:.1,deep:.006,big:.012,sag:1,crisp:.7,back:.16,seed:12})
      GOLDEN.forEach((q,i)=>leaf('kapton_amber',0,q,i));FOLDS.forEach((q,i)=>fold('kapton_amber',0,q,i+50))
      SALMON.forEach((q,i)=>leaf('kapton_copper',0,q,i+70,{bow:3}));CREASES.forEach((q,i)=>fold('kapton_copper',0,q,i+90))
      // Between them stand hair-thin folds. They mirror the shadow and are dark red.
      for(const [x,y,m,long,turn,spread] of [[.54,2.17,7,.3,.02,.2],[.74,2.2,11,.4,-.04,.2],[1.08,2.2,7,.36,.0,.4],[.98,2.6,7,.24,3.2,.3],[.5,2.61,4,.2,1.35,.2],[.9,1.86,6,.26,.7,.35]])spray('kapton_copper',0,x,y,low?m>>1:m,{long,turn,spread,wide:.7,seed:51+x*100|0,lean:.36,more:.1})
      continue
    }
    const back=n===2
    ;[,LEFT,BACK,RIGHT][n].forEach((q,i)=>leaf(n<3&&q[1]+q[5]<410?'kapton_copper':'kapton_amber',k,q,i+n*150,{lean:back?.24:.16,more:.05,turn:.14,off:.034}))
    // Narrow folds between the bands, most of them upright.
    for(const [x,y,m,long,turn,spread] of [[.3,2.05,7,.4,.1,.3],[.86,2.1,8,.36,.05,.36],[1.24,1.95,6,.5,-.1,.25],[.5,1.62,6,.2,.2,.9],[1.05,1.62,6,.2,-.2,.9]])petals('kapton_copper',k,x+.06*spot(n,x*10|0,29),y,low?m>>1:m,{long,turn,spread,wide:.024,seed:31+n*9+x*100|0,lean:.2,fall:.07,off:.012})
  }
  // Quad 1: a black panel with rows of rivets. The film of the leg bay runs over
  // its left edge in large sharp folds and ends in a curve.
  cloth('inconel_black',wall(1,HEM,TOP),{cell:.33,rise:.3,deep:.003,sag:0,seed:5})
  cloth('crushed_film',wall(1,DOWN,HEM,SKIRT,BODY),{cell:.11,rise:.1,deep:.034,big:.07,sag:.3,crisp:.7,seed:17})
  {
    const p=on(1),reach=y=>{let k=1;while(k<REACH.length-1&&REACH[k][0]<y*100)k++;const [a,b]=REACH[k-1],[c,d]=REACH[k];return Math.max(.004,mix(b,d,clamp((y*100-a)/(c-a),0,1))/100)}
    skin('kapton_copper',knots(.5,.17),knots(1.1,.13),(u,v,i,j)=>{
      const y=mix(1.51,2.61,v),m=Math.min(1,5*Math.min(u,1-u,1-v))
      return p(u*reach(y),y,.006+.014*(2.61-y)*m+.004*(spot(i,j,19)+1)*m)
    },{crisp:.6,wide:.5,tall:1.1,back:.06})
    BESIDE.forEach((q,i)=>leaf('kapton_copper',1,q,i+110,{lean:.2,more:.06,turn:.08,off:.03,bow:3}));DIM.forEach((q,i)=>leaf('kapton_copper',1,q,i+130,{lean:.62,more:0,turn:.2,off:.028,rim:false}))
    fold('kapton_copper',1,[.9,0,170,23,173,28,165],140,{lean:.2,off:.03})
    // The hem of the forward face goes on round the corner as a rolled band.
    skin('kapton_copper',knots(.47,.08),2,(u,v,i,j)=>p(u*.47,mix(HEM-.01,1.62,v)+spot(i,j,28)*.01,j===1?.045+.02*spot(i,1,29):.008),{crisp:.6,wide:.47,tall:.16})
    const rivet=(x,y)=>quad('aluminium_grey',p(x-.006,y-.006,.004),p(x+.006,y-.006,.004),p(x+.006,y+.006,.004),p(x-.006,y+.006,.004))
    if(!low){
      for(let y=1.98;y<TOP-.03;y+=.036)if(spot(y*100|0,1,23)>-.5)rivet(.5,y)
      for(let x=.52;x<1.97;x+=.036)if(spot(x*100|0,2,23)>-.5)rivet(x,2.07)
      for(let x=.1;x<1.97;x+=.036)if(spot(x*100|0,3,23)>-.4)rivet(x,3.01)
    }
    for(const [x,y,a,w] of [[.645,1.59,.1,.19],[1.33,1.68,.5,.06],[1.3,1.56,-.7,.05],[1.27,2.0,.4,.05],[.24,2.86,-1.1,.07]]){const q=p(x,y,.012);cloth('kapton_gold',[add(add(q,p.right,-w/2),[0,1,0],-.012-a*.01),add(add(q,p.right,w/2),[0,1,0],-.012+a*.01),add(add(q,p.right,w/2),[0,1,0],.014+a*.01),add(add(q,p.right,-w/2),[0,1,0],.014-a*.01)],{cell:.03,deep:.004,hem:0})}
  }

  // Quad 2: the equipment bay, with everything round it under grey blanket. What
  // stands in it is set out by 5927 and 5931, how deep it goes is a guess.
  {
    const p=on(3),x0=.144,x1=1.7,y0=1.49,y1=2.33,D=-.62
    for(const [a,b,c,d,s] of [[0,HEM,x0,TOP,1],[x1,2.0,1.991,TOP,2],[x0,y1,x1,TOP,3]])cloth('blanket_grey_q2',patch(3,a,b,c,d,0),{cell:.11,rise:.13,deep:.012,big:.02,seed:70+s,hem:.05})
    // At its lower right corner the film of the leg bay comes round instead, and
    // crumpled gold tape runs up that corner.
    cloth('kapton_copper',patch(3,x1,y0,1.991,2.02,.004),{cell:.08,rise:.1,deep:.02,big:.02,seed:78,hem:.03})
    cloth('kapton_gold',patch(3,1.955,2.12,2.005,2.98,.014),{cell:.03,rise:.06,deep:.012,big:.012,hem:0,crisp:.8,seed:79,both:true})
    // Below the bay a lip of silver, then copper film like all round the foot of the body.
    cloth('crushed_film',[...wall(3,DOWN,FOLD,SKIRT,BODY).slice(0,2),p(1.991,1.4,-.12),p(0,1.4,-.12)],{cell:.12,rise:.11,deep:.03,big:.05,sag:.3,crisp:.7,seed:75})
    cloth('foil_silver',[p(0,1.387,-.11),p(1.991,1.387,-.11),p(1.991,y0,.01),p(0,y0,.01)],{cell:.06,rise:.05,deep:.018,big:.02,seed:76,hem:.02,both:true})
    for(const [e,k] of [[0,3],[1.991,4]])cloth('kapton_copper',[[SKIRT[k][0],DOWN,SKIRT[k][1]],p(e,y0),p(e,FOLD),p(e,FOLD)],{cell:.2,deep:.004,both:true})
    // The room behind the door is dark but for its right half.
    for(const [a,b,c,d,n] of [[[x0,y0,D],[x1,y0,D],[x1,y1,D],[x0,y1,D]],[[x0,y0,0],[x1,y0,0],[x1,y0,D],[x0,y0,D]],[[x0,y1,D],[x1,y1,D],[x1,y1,0],[x0,y1,0]],[[x0,y0,0],[x0,y0,D],[x0,y1,D],[x0,y1,0]],[[x1,y0,D],[x1,y0,0],[x1,y1,0],[x1,y1,D]],[[1.02,y0,-.45],[x1,y0,-.45],[x1,2.1,-.45],[1.02,2.1,-.45],'blanket_grey_q3']])quad(n??'inconel_black',p(...a),p(...b),p(...c),p(...d))
    // The frame that held the two instruments: [covering, middle, size].
    for(const [n,x,y,z,w,h,d] of [
      ['rack',.2,1.955,-.03,.11,.69,.02],['rack',.262,1.83,-.05,.012,.46,.03],['rack',.943,2.107,-.1,1.39,.065,.05],['rack',.98,1.9,-.05,.026,.82,.04],['rack',1.012,1.9,-.07,.014,.82,.05],
      ['rack',.811,2.185,-.03,.02,.18,.02],['rack',1.19,2.185,-.03,.02,.2,.02],['rack',.95,1.522,-.08,1.4,.022,.05],['panel_lavender',1.62,1.82,-.25,.13,.52,.05],
      ['blanket_grey_q2',.345,1.7,-.2,.13,.33,.2],['panel_pale',1.32,1.765,-.27,.5,.1,.32],['panel_pale',1.41,1.583,-.1,.5,.035,.05],['panel_pale',1.2,1.645,-.12,.045,.1,.05],['panel_pale',1.463,1.645,-.12,.045,.1,.05],
      ['inconel_black',1.3,2.12,-.03,.05,.09,.05]
    ])box(n,[w,h,d],p(x,y,z),p.q)
    rod('panel_pale',p(1.355,1.55,-.05),p(1.35,1.96,-.05),.008)
    beam('rack',[p(1.13,1.835,-.35),p(1.19,1.93,-.35),p(1.36,1.93,-.35)],[[-.008,-.012],[.008,-.012],[.008,.012],[-.008,.012]],p.out)
    // Crumpled silver under its upper edge, and gold tape that holds the blankets.
    cloth('foil_silver',patch(3,x0,2.17,x1,2.315,-.05),{cell:.05,deep:.03,big:.03,hem:.01,seed:77,crisp:.8})
    for(const [a,b,c,d,s] of [[.087,1.45,x0,2.35,3],[x1-.007,1.47,1.826,2.36,4],[.1,2.3,1.8,2.352,2]])cloth('kapton_gold',patch(3,a,b,c,d,.014),{cell:.04,rise:.07,deep:.013,big:.012,hem:0,crisp:.8,seed:80+s,both:true})
    cloth('kapton_gold',patch(3,1.256,1.437,1.441,1.457,.005),{cell:.09,deep:.001,hem:0})
    cloth('blanket_grey_q2',patch(3,.66,2.42,1.8,2.86,.05),{cell:.16,deep:.012,big:.02,seed:85,both:true})
    cloth('kapton_gold',patch(3,.35,2.35,.61,2.8,.04),{cell:.06,deep:.014,hem:.02,seed:86,both:true});quad('inconel_black',p(.24,2.36,.024),p(.36,2.36,.024),p(.36,2.6,.024),p(.24,2.58,.024))
    // Thin lines of tape round the patches at its right.
    for(const [a,b,c,d] of [[1.85,2.62,1.98,2.6],[1.84,2.3,1.97,2.33],[1.85,2.28,1.85,2.05],[1.86,1.9,1.98,1.98],[.66,2.425,1.8,2.425],[.66,2.86,1.8,2.86]]){const s=p(a,b,.056),e=p(c,d,.056),up=cross(p.out,unit(add(e,s,-1)));cloth('kapton_gold',[add(s,up,-.006),add(e,up,-.006),add(e,up,.006),add(s,up,.006)],{cell:.04,rise:.02,deep:.004,hem:0,seed:a*100|0,both:true})}
  }

  // Quad 3: grey blanket like thick paper, in overlapping sheets, set out by 5922.
  {
    const p=on(5),paper={cell:.085,rise:.09,deep:.005,big:.028,sag:.2,crisp:.5}
    // Low down something round pushes the blanket out, two hands deep.
    const dome=(x,y)=>{const a=Math.hypot((x-.93)/.32,(y-1.92)/.31);return a<1?.26*Math.pow(1-a*a,.55):0}
    cloth('blanket_grey_q3',wall(5,HEM-.02,TOP),{...paper,seed:90,shape:(x,y)=>dome(x,y+HEM-.02)})
    cloth('crushed_film',wall(5,DOWN,HEM,SKIRT,BODY),{cell:.12,rise:.11,deep:.032,big:.06,sag:.3,crisp:.7,seed:91})
    const over=(a,b,c,d,s,z=.03)=>cloth('blanket_grey_q3',[p(...a,z),p(...b,z),p(...c,z*.6),p(...d,z*.6)],{...paper,seed:s,hem:.05,both:true})
    over([.5,2.487],[1.985,2.4],[1.97,3.25],[.52,3.25],92,.022);over([-.03,2.54],[.465,2.548],[.47,3.22],[-.01,3.22],93,.028);over([.08,1.99],[.295,1.985],[.38,2.27],[-.03,2.262],94,.016)
    // Gold tape along the edges, and short bits of it where a crease was closed.
    const tape=(x0,y0,x1,y1,w,z=.035,s=1)=>{const a=p(x0,y0,z),b=p(x1,y1,z),up=cross(p.out,unit(add(b,a,-1)));cloth('kapton_gold',[add(a,up,-w/2),add(b,up,-w/2),add(b,up,w/2),add(a,up,w/2)],{cell:.03,rise:.02,deep:.004,hem:0,seed:s,both:true})}
    tape(-.012,3.2,-.012,1.5,.03,.02,95);tape(-.03,2.27,.38,2.28,.018,.034,96);tape(.385,2.27,.3,1.985,.016,.034,97);tape(-.02,2.545,.45,2.55,.012,.036,98)
    for(let q=0;q<(low?6:20);q++){
      const x=.08+1.84*(spot(q,1,95)*.5+.5),y=1.65+1.55*(spot(q,2,95)*.5+.5),l=.018+.012*(spot(q,3,95)+1),a=spot(q,5,95)*1.5,z=.018+dome(x,y)+(y>2.5?.03:0)
      tape(x-Math.cos(a)*l,y-Math.sin(a)*l,x+Math.cos(a)*l,y+Math.sin(a)*l,.016,z,q+300)
    }
    // Beside it, at the corner of the leg bay, stand long folds of loose film.
    petals('kapton_copper',4,1.2,1.84,2,{spread:.09,long:.74,wide:.07,seed:112,lean:.12,fall:.3})
    petals('kapton_copper',4,1.34,1.82,low?1:3,{spread:.05,long:.84,wide:.045,seed:113,lean:.1,fall:.3})
  }

  // Quad 4: the equipment table folds down out of it. Long folds of gold hang at
  // both upper corners, and crumpled columns stand in the opening.
  {
    const p=on(7)
    cloth('crushed_film',wall(7,HEM,TOP),{cell:.09,rise:.24,deep:.02,big:.04,sag:.9,crisp:.6,back:.26,seed:101})
    cloth('crushed_film',wall(7,DOWN,HEM,SKIRT,BODY),{cell:.12,rise:.11,deep:.032,big:.06,sag:.3,crisp:.7,seed:102})
    cloth('inconel_black',patch(7,.46,2.7,1.64,TOP,.03),{cell:.22,deep:.012,big:.03,seed:103,both:true})
    cloth('inconel_black',patch(7,.6,1.62,.75,2.72,.03),{cell:.12,rise:.24,deep:.01,big:.02,seed:110,both:true})
    for(const [a,b,c,d,i] of [[.73,1.45,.94,2.27,1],[.93,1.45,1.24,2.54,2],[1.24,1.45,1.52,2.3,3],[1.52,1.45,1.92,1.95,4]])cloth('kapton_gold',patch(7,a,b,c,d,.02),{cell:.055,rise:.13,deep:.034,big:.03,sag:.3,crisp:.75,seed:106+i,pick:(u,v,i)=>['kapton_gold','kapton_gold','inconel_black','kapton_amber','inconel_black'][i%5]})
    cloth('kapton_copper',patch(7,.76,2.56,1.6,2.7,.04),{cell:.12,rise:.06,deep:.02,big:.02,hem:0,seed:107,both:true})
    FLAGGED.forEach((q,i)=>leaf('kapton_amber',7,q,i+700,{lean:.1,more:.08,turn:.08,off:.05,aside:.3}));STREAKS.forEach((q,i)=>fold('kapton_amber',7,q,i+740,{lean:.12,off:.05,aside:.3}))
    petals('crushed_film',7,1.74,1.75,low?3:6,{turn:.24,spread:.4,long:.55,wide:.022,seed:105,lean:-.02})
  }

  // Deck, underside and the hollow above the engine.
  const flat=(name,y,p,up)=>{for(let k=0;k<8;k++){const a=p[k],b=p[(k+1)&7];cloth(name,up?[[a[0],y,a[1]],[b[0],y,b[1]],[0,y,0],[0,y,0]]:[[b[0],y,b[1]],[a[0],y,a[1]],[0,y,0],[0,y,0]],{cell:9,hem:0,deep:0})}}
  flat('inconel_dark',TOP,BODY,true)
  {
    const reach=a=>{let r=9;for(let k=0;k<8;k++){const c=Math.cos(a-k*Math.PI/4);if(c>.1)r=Math.min(r,(k&1?1.4955:1.586)/c)}return r}
    const n=low?16:32
    skin('kapton_copper',n,3,(u,v,i,j)=>{const a=-u*Math.PI*2,r=mix(reach(a),.64,v),e=j%3?1:0;return [Math.sin(a)*r,DOWN+.004+e*(.02+.02*spot(i%n,j,110)),Math.cos(a)*r]},{ring:true,crisp:.65,wide:8,tall:.9})
    turned('inconel_black',line([0,1.95,0],[0,DOWN,0]),[[0,.3],[.3,.6],[.75,.64]],{sides:24,inside:true})
    turned('inconel_black',line([0,1.96,0],[0,1.95,0]),[[0,.3],[0,0]],{sides:24})
  }
  // The engine bell, .61 m above the pads' undersides, thin and matt.
  {
    const l=line([0,2.02,0],[0,.61,0]),bell=[[0,.35],[.3,.424],[.57,.5],[.8,.563],[1.02,.62],[1.2,.67],[1.33,.712],[1.352,.72],[1.354,.752],[1.372,.752],[1.374,.728],[1.41,.75]]
    turned('columbium_bell',l,bell,{sides:40});turned('columbium_bell',l,[[0,.345],[.3,.419],[.57,.495],[1.02,.615],[1.41,.747]],{sides:40,inside:true})
    turned('columbium_bell',l,[[1.41,.75],[1.411,.747]],{sides:40})
  }

  // ---- the four legs ----
  // What hides the ball at the end of a strut: a ring of honeycomb round a cup.
  function pad(k,z){
    const l=line([0,.3,z],[0,0,z]),[cs,sn]=[[1,0],[0,1],[-1,0],[0,-1]][k]
    const level=(a,r)=>{const x=Math.sin(a)*r,y=z+Math.cos(a)*r;return high(cs*x+sn*y,cs*y-sn*x)} // the ground beside this pad
    const lay=(name,from,to,n,rows,bend,o)=>skin(name,n,rows.length-1,(u,v,i,j)=>{
      const a=mix(from,to,u),q=bend(a,rows[j][0],rows[j][1],i,j),t=q[2]??a
      Q[0]=Math.sin(t)*q[0];Q[1]=q[1];Q[2]=z+Math.cos(t)*q[0];return Q
    },{wide:(to-from)*.45,tall:.4,crisp:.7,...o})
    turned('panel_lavender',l,[[.092,.473],[.17,.462],[.24,.43],[.288,.385],[.3,.34],[.3,0]],{sides:34})
    // Inside, foil with creases that run to the middle.
    const n=low?15:Math.round(38*Math.sqrt(fine))
    lay('film',0,Math.PI*2,n,[[.455,.196],[.41,.158],[.35,.12],[.27,.096],[.18,.084],[.06,.078]],(a,r,y,i,j)=>{
      const w=i%n,m=j&&j<5?1:0
      return [r+m*spot(w,j,k+121)*.02,y+m*((w&1?.011:-.007)*(1.2-r)+spot(w,j>>1,k+122)*.012+soft(w/4,j/2,k+123)*.012),a+m*spot(w,j,k+124)*.08]
    },{ring:true,crisp:.8})
    // Toward the lander a pale blanket covers the rim, in strips held with tape.
    const open=1.72,bn=low?12:30
    lay('panel_lavender',open,Math.PI*2-open,bn,[[.474,.105],[.483,.19],[.477,.214],[.452,.212],[.418,.176],[.375,.138]],(a,r,y,i,j)=>[r+spot(i,j,k+131)*.0035,y+.002+spot(i,j,k+132)*.0035],{crisp:.5})
    for(let q=0;q<5;q++){const a=open+.12+q*.66+spot(q,k,133)*.1,w=.035+.02*spot(q,k,134);lay(q&1?'film':'kapton_amber',a-w,a+w,2,[[.489,.17],[.484,.217],[.452,.217],[.41,.176]],(b,r,y,i,j)=>[r+spot(i,j,q+135)*.003,y+.002],{crisp:.8})}
    // Away from it the foil hangs over the rim in flat faces, almost to the soil.
    const faces=6,m=low?2:4,step=(open*2+.1)/faces,down=level(0,.4)
    lay('film',-open-.05,open+.05,faces*m,[[.45,down-.025],[.468,mix(down,.2,.45)],[.489,.184],[.484,.22],[.455,.219],[.41,.172],[.38,.146]],(a,r,y,i,j)=>{
      const q=((i%m)/m-.5)*step,edge=i%m?0:1,fold=j<3?Math.cos(step/2)/Math.cos(i%m?q:step/2)*1.035:1
      return [r*fold+spot(i,j,k+141)*(j<2?.003:.007),y+(j?spot(i,j,k+142)*(j<2?.004:.008):spot(i,j,k+143)*.012)-(edge&&j===3?.008:0),a+spot(i,j,k+144)*.02]
    },{crisp:.62,both:!low})
    turned('lid',line([0,.15,z],[0,0,z]),[[0,0],[0,.402]],{sides:20})
    // The ring stands upright like a paper frill, with a cup and a dark ball in it.
    const rn=low?12:36
    lay('ladder',0,Math.PI*2,rn,[[.093,.074],[.093,.122],[.084,.122],[.08,.09]],(a,r,y,i,j)=>[r+((i%rn)&1?.0035:-.0035)*(j<2?1:.6),y-(j&&j<3&&(i%rn>>1)%5===2?.011:0)],{ring:true,crisp:.95})
    turned('ladder',l,[[.206,.081],[.212,.052],[.222,.046]],{sides:16,inside:true})
    turned('inconel_black',l,[[.216,.0],[.217,.02],[.222,.047]],{sides:12,inside:false})
    for(const a of [.5,2.5,4.5])rod('panel_pale',[Math.sin(a)*.05,.095,z+Math.cos(a)*.05],[Math.sin(a+2)*.012,.086,z+Math.cos(a+2)*.012],.0022)
    // The soil it pushed aside. The report says where: outboard on the left,
    // inboard on the right, on the crew's left at the back.
    const heap=[[0,.012],[0,.04],[-Math.PI/2,.034],[Math.PI,.042]][k],n2=low?18:44
    lay('soil',0,Math.PI*2,n2,[[.98,-.02],[.8,.0],[.66,.35],[.555,.85],[.5,1],[.44,.7],[.36,-.4]],(a,r,y,i,j)=>{
      const w=i%n2,more=Math.pow(Math.max(0,Math.cos(a-heap[0])),1.5)*heap[1],rough=j>0&&j<6?spot(w,j,k+151)*.006+soft(w/3,j/2,k+152)*.007:0,q=r+spot(w,j,k+153)*.03+soft(w/5,1,k+154)*.05
      return [q,level(a,q)+(.017+more)*y+rough*Math.max(.3,y)-(j?0:.012)]
    },{ring:true,crisp:.4})
    for(let q=0;q<(low?7:22);q++){
      const a=heap[0]+spot(q,1,k+161)*(q&1?1.2:3),r=.53+.3*Math.abs(spot(q,2,k+161)),d=.007+.017*Math.pow(Math.abs(spot(q,3,k+161)),2)
      pebble('soil',[Math.sin(a)*r,level(a,r)+.012+d*.4,z+Math.cos(a)*r],d*1.15,q+k*50)
    }
    // A few crumbs that rolled onto the foil. The photographs show hardly any.
    if(!low)for(let q=0;q<14;q++){const a=spot(q,1,k+171)*3.1,r=.3+.13*spot(q,2,k+171);pebble('soil',[Math.sin(a)*r,.102+Math.max(0,r-.3)*.45,z+Math.cos(a)*r],.004+.004*Math.abs(spot(q,3,k+171)),q+k*50+30)}
  }
  const shin=line([0,2.85,2.9],[0,.14,4.24])
  function leg(k){
    face(k)
    const foot=k?4.17:4.24,l=k?line([0,2.85,2.9],[0,.14,foot]):shin,joint=2.9+1.69*(foot-2.9)/2.71
    pad(k,foot+.06)
    // The strut: a fitting, a cone, a collar, and from there on wound in foil.
    turned('aluminium_grey',l,[[.055,.02],[.056,.03],[.1,.037],[.19,.0655],[.245,.081],[.335,.082]],{sides:22})
    if(!low)turned('inconel_dark',l,[[.186,.064],[.188,.071],[.2,.073],[.202,.068]],{sides:22})
    turned('aluminium_grey',l,low?[[.364,.0855],[.42,.086]]:[[.364,.08],[.366,.0855],[.38,.0855],[.382,.081],[.39,.081],[.392,.0855],[.42,.086]],{sides:22})
    // Where a rung crosses the foil, the foil was wrapped over the rung as well.
    const over=(s,turn,r,at,far,wide)=>{
      const near=Math.exp(-(((s-at)/.034)**2)),a=Math.abs(turn),c=Math.atan2(wide,far)
      const out=a<c?far/Math.cos(a):mix(Math.hypot(far,wide),r,smooth(c,1.75,a));return Math.max(r,mix(r,out+(r-.094)*.8,near))
    }
    wind(l,k?OTHERS:LADDER,{around:k?16:low?24:30,coarse:k?1.35:1,seed:k+1,hull:k?null:(s,turn,r)=>s>1&&s<1.17?over(s,turn,r,1.083,.137,.105):s>1.66&&s<1.83?over(s,turn,r,1.733,.17,.115):r,
      pick:k?null:(s,turn,name)=>(name==='foil_silver'||name==='satin')&&(Math.abs((s-1.075)*1.1-turn*.09+.012)<.012&&s>1.02&&s<1.12||Math.abs(s-.47-turn*.05)<.013&&Math.abs(turn)<.7)?'inconel_black':name})
    turned('film',l,[[l.length-.05,.081],[l.length-.022,.077],[l.length-.012,.06],[l.length-.01,0]],{sides:16})
    // Behind it a flat channel of smooth copper film runs all the way down.
    const f=k?.036:-.02,cx=[.1,.083,.07,.024,-.024,-.07,-.083,-.1],cr=[f,-.08,-.117,-.123,-.123,-.117,-.08,f],rows=knots(2.5,.15)
    skin('kapton_copper',7,rows,(u,v,i,j)=>l.on(mix(2.94,.37,v),cx[i]*(1+.05*soft(j*.7,i,k+181)),cr[i]*(1+.1*soft(j*.8,3,k+182))-spot(i,j,k+183)*.004*(i>0&&i<7?1:0)),{crisp:.42,wide:.4,tall:2.57})
    shreds(l,k)
    // Two struts stiffen it from below, each hidden in a sleeve of film with long
    // creases. Two more come from the deck.
    for(const e of [-1,1]){
      // The sleeve is a blade, thin from the front and a hand and a half deep from
      // the side, as 5863 and 5922 show it. At the ladder its sides mirror the dark
      // wall beside them. A mirror here knows only sky and ground, so they are
      // leaned toward the sky, the left one more, as far as 5863 has it dark.
      const brace=line([e*.606,1.62,2.092],[e*.045,2.845,2.922],[0,-.57,.82])
      wind(brace,[[0,k?'crushed_film':'kapton_copper','loose',.062,.032],[brace.length-.03]],{around:21,seed:k*2+e+60,oval:[.74,.62],coarse:3.8,grain:[1.7,.42],back:k?.06:.66,
        hull:(s,turn,r)=>r*(1+1.35*smooth(brace.length,brace.length*.55,s)*Math.cos(turn)**2)/(k?Math.pow(Math.cos(turn)**4+Math.sin(turn)**4,.25)*1.12:1)})
      // One long fold of the brace beside the name faces the lit plain: a band of
      // salmon in 5862, 5863 and 5866.
      if(!k&&e>0){
        const n=low?4:10,band=[],list=[]
        for(let i=0;i<=n;i++)for(const d of [-1,1]){
          const t=i/n,s=mix(.05,.7,t)*brace.length,a=-.68+d*(.02+.2*Math.sqrt(Math.sin(Math.PI*Math.min(1,.1+t*.9)))+.05*spot(i,d,65)),q=.106*(1+1.35*smooth(brace.length,brace.length*.55,s)*Math.cos(a)**2)
          band.push([...brace.on(s,Math.sin(a)*q*.74,Math.cos(a)*q*.62),d*.03,s])
          if(i&&d>0)list.push(i*2-2,i*2,i*2-1,i*2-1,i*2,i*2+1)
        }
        facets('kapton_copper',band,list,q=>unit([.1+q[3]*2+.05*soft(q[4]*5,1,66),-.08+.02*soft(q[4]*4,2,66),1]))
      }
      const arm=line([e*.6,3.152,2.0],[e*.05,2.925,2.89],[0,1,.3])
      // At the ladder they are hidden in a black shroud, its hem taped.
      if(!k){
        const hem=[[e*.05,2.893,2.87],[e*.259,2.862,2.554],[e*.458,2.834,2.255]],top=[[e*.61,3.25,2.12],[e*.06,3.045,2.88]],four=[hem[0],hem[2],...top]
        cloth('inconel_black',e>0?four:[four[1],four[0],four[3],four[2]],{cell:.14,deep:.012,big:.03,sag:.2,seed:3+e,hem:.06,both:true})
        beam('panel_pale',[hem[1],hem[2]],[[-.0015,-.006],[.0015,-.006],[.0015,.006],[-.0015,.006]],[.83,0,e*.555])
      }else{
        // Elsewhere grey blanket lies over them like a saddle cloth, taped at both ends.
        const lap=[[-.115,-.19],[-.112,-.1],[-.1,-.02],[-.06,.06],[0,.088],[.06,.06],[.1,-.02],[.112,-.1],[.115,-.19]],n=knots(arm.length-.1,.07),sd=k*2+e+70
        wind(arm,[[0,'kapton_amber','bunch',.1,.006],[.06,'kapton_copper','smooth',.05,.004],[arm.length-.08,'kapton_amber','bunch',.085,.008],[arm.length-.02]],{around:9,seed:sd,coarse:4})
        skin('blanket_grey_q2',8,n,(u,v,i,j)=>{
          const [x,h]=lap[8-i],edge=i%8?0:1,m=j&&j<n?1:.4
          return arm.on(.05+(v+(j%n?spot(0,j,sd+12)*.4/n:0))*(arm.length-.1),x+m*(spot(i,j,sd)*.012+soft(i/2,j/2,sd+9)*.022),h+m*(spot(i,j,sd+3)*(edge?.03:.014)-edge*.075*soft(j/2.3,i,sd+6)))
        },{crisp:.7,wide:.55,tall:arm.length,both:true})
      }
      // The lower side strut: a clevis, a bright joint, foil, then a boxy sleeve to
      // the knee. At the ladder the foil is dark film that was bunched up by hand,
      // with torn edges that glint silver, gold and dark orange (5866, 5899). On the
      // left it is smooth blanket, at the others silver (5927, 5915).
      const side=line([e*.1,1.16,joint],[e*1.03,1.36,2.92],[0,1,0]),n=side.length,sd=k*2+e+80
      box('inconel_dark',[.05,.1,.075],[e*.098,1.165,joint-.01],[0,e*.36,0,.93])
      turned('aluminium_grey',side,[[.02,.028],[.05,.044],[.11,.055],[.112,.046]],{sides:14})
      const scrap=(s,turn)=>{const m=spot(Math.round(s*30),Math.round(turn*1.6),sd);return s<.17&&m>.1?'kapton_gold':m>.72?'foil_silver':m>.2?'crushed_film':'inconel_black'}
      if(k===1)wind(side,[[.09,'blanket_grey_q2','loose',.042,.02],[.27,'blanket_grey_q2','smooth',.058,.008],[.46]],{around:11,seed:sd,coarse:1.5,hull:(s,turn,r)=>r+.02*smooth(.1,.4,s)})
      else wind(side,[[.09,k?'foil_silver':'inconel_black','bunch',.05,.02],[.27,k?'foil_silver':'inconel_black','bunch',.06,.018],[.47]],{around:k?10:13,seed:sd,coarse:k?1.6:1.3,pick:k?(s,turn,name)=>spot(Math.round(s*12),Math.round(turn),sd)>.55?'tape':name:scrap})
      // The torn end of that film stands off the sleeve like a cuff.
      if(!k)skin('inconel_black',low?6:11,2,(u,v,i,j)=>{const m=low?6:11,c=i%m,a=(c/m*2-1)*Math.PI+spot(c,j,sd+2)*.2,r=[.098,.092,.066][j]+(j<2?spot(c,j,sd+3)*.016:0);return side.on([.5,.46,.37][j]+(j?0:.05*spot(c,9,sd+4)),Math.sin(a)*r,Math.cos(a)*r)},{ring:true,crisp:.8,both:true,wide:.55,tall:.13,pick:(u,v,i,j)=>['inconel_black','crushed_film','inconel_black','foil_silver'][Math.floor((spot(i,j,sd+5)*.5+.5)*3.99)]})
      turned('strut_sleeve_grey',side,[[.45,.05],[.451,.084],[n-.13,.084],[n-.129,.05]],{sides:8,flat:true,start:Math.PI/8})
      for(const s of k?[.448,n-.15]:[n-.15])turned('panel_pale',side,low?[[s,.0895],[s+.012,.0895]]:[[s,.08],[s+.001,.0885],[s+.012,.0885],[s+.013,.08]],{sides:8,flat:true,start:Math.PI/8})
      beam('strut_sleeve_grey',[side.on(.47,0,.083),side.on(n-.15,0,.083)],[[-.006,-.012],[.006,-.012],[.006,.014],[-.006,.014]],side.side)
      turned('strut_sleeve_grey',line([e*.96,1.36,2.92],[e*1.1,1.36,2.92]),[[.005,0],[.012,.03],[.035,.055],[.07,.064],[.105,.055],[.128,.03],[.135,0]],{sides:9})
      for(const [a,b,q] of [[[e*1.0,1.375,2.85],[e*.69,1.49,2.1],.036],[[e*.98,1.43,2.8],[e*.7,1.82,2.13],.034]]){rod('strut_sleeve_grey',a,b,q,{sides:6});if(k&&!low){const t=line(a,b,[0,1,0]);wind(t,[[-.05,'foil_silver','bunch',.034,.014],[.04]],{around:7,seed:k*2+e+100});wind(t,[[t.length-.05,'foil_silver','bunch',.034,.014],[t.length+.05]],{around:7,seed:k*2+e+110})}}
      // Rods run across to the other side. At the ladder they are wrapped in dark film.
      const across=line([-e*.68,1.49,2.06],[e*.826,1.4,2.8],[0,1,0])
      if(k||low)turned('inconel_dark',across,[[0,.036],[across.length,.036]],{sides:7})
      else wind(across,[[0,'inconel_black','bunch',.036,.01],[across.length]],{around:7,seed:e+90,coarse:3.2,pick:(s,turn)=>spot(Math.round(s*7),Math.round(turn),e+91)>.5?'crushed_film':'inconel_black'})
      // A dark post in silver foil stands at each lower corner, a pale plate on it.
      box('panel_pale',[.11,.014,.09],[e*.725,1.815,2.19],[.32,0,.03*e,.947]);cloth('inconel_black',[[-.075,1.4,.055],[.075,1.4,.055],[.052,1.78,.052],[-.052,1.78,.052]].map(([x,y,z])=>[e*.715+x,y,2.19+z]),{cell:.08,deep:.012,hem:0,seed:k*2+e+95})
      box('inconel_black',[.1,.42,.09],[e*.715,1.57,2.185])
      wind(line([e*.7,1.42,2.17],[e*.69,1.17,2.15]),[[0,'foil_silver','bunch',.055,.02],[.25]],{around:8,seed:k*2+e+90,coarse:1.6})
    }
    box('panel_pale',[.15,.1,.016],l.on(-.005,0,.0),[-.24,0,0,.97]);box('inconel_black',[.045,.12,.035],l.on(.03,0,.028),[-.22,0,0,.975])
  }
  // Torn ends of tape and foil that stand off the strut and catch the light.
  function shreds(l,k){
    for(let q=0;q<(low?5:14);q++){
      const s=[.55,.72,.98,1.17,1.65,1.9,1.96,2.45][q%8]+spot(q,1,k+191)*.02,a=spot(q,2,k+191)*2.6,w=.007+.006*Math.abs(spot(q,3,k+191)),h=.03+.03*Math.abs(spot(q,4,k+191)),r=.092,t=spot(q,5,k+191)*.03
      const at=(x,y,z)=>l.on(s-y,Math.sin(a)*(r+z)+Math.cos(a)*x,Math.cos(a)*(r+z)-Math.sin(a)*x)
      skin(q&1?'kapton_gold':q&2?'foil_silver':'kapton_copper',1,2,(u,v,i,j)=>at((u*2-1)*w*(1-.6*v)+t*v*v,h*v,.018*v*v+.004*(i^j&1)),{crisp:.7,wide:w,tall:h,both:true})
    }
  }
  yield
  for(let k=0;k<4;k++){leg(k);if(k&1)yield}
  face(0)

  // ---- the ladder and what hangs on its leg ----
  {
    const section=[[-.005,-.021],[.005,-.021],[.008,-.018],[.008,.018],[.005,.021],[-.005,.021],[-.008,.018],[-.008,-.018]]
    for(const e of [-1,1]){
      beam('ladder',[[e*RAIL,2.637,2.991],[e*RAIL,2.304,3.28],[e*RAIL,1.15,3.912]],section)
      for(const [y,z] of RUNGS)turned('panel_pale',line([e*(RAIL+.007),y,z],[e*(RAIL+.013),y,z]),[[0,.0072],[.0045,.0066],[.006,0]],{sides:6})
    }
    RUNGS.forEach(([y,z],i)=>{
      // The two highest end at the strut, one half on each side.
      if(i<2)for(const e of [-1,1])turned('ladder',line([e*.244,y,z],[e*.07,y,z]),[[0,.0066],[.012,.0068],[.075,.012],[.13,.012],[.131,.0165],[.152,.0165],[.153,.0118],[.174,.0118]],{sides:12})
      else turned('ladder',line([-.244,y,z],[.244,y,z]),[[0,.0066],[.012,.0068],[.085,.012],[.403,.012],[.476,.0068],[.488,.0066]],{sides:12})
      // Dark clamps hold the plaque to the rungs above and below it.
      if(i===5||i===6)for(const e of [-1,1]){
        turned('inconel_dark',line([e*.0602,y,z],[e*.0748,y,z]),[[0,.012],[.0002,.0133],[.0144,.0133],[.0146,.012]],{sides:12})
        const a=e*.0675/.0957,s=i===5?1.316:1.494;box('inconel_dark',[.0135,.03,.0016],blend(shin.on(s,Math.sin(a)*.097,Math.cos(a)*.097),[e*.067,y,z],.45),[-.24,a*.35,0,.95])
      }
    })
    box('ladder',[.05,.036,.056],[-RAIL,1.243,3.858],[.24,0,0,.97])
    // A small bright tab of tape on the black foil above the plaque.
    box('foil_silver',[.018,.011,.002],shin.on(1.256,.004,.0945),[-.05,0,0,1])
  }
  // The plaque is bent round the strut.
  const plate=(name,bag,r,s0,s1,wide)=>bag.skin(name,low?12:22,1,(u,v)=>{const a=(u-.5)*wide/r;return shin.on(mix(s1,s0,v),Math.sin(a)*r,Math.cos(a)*r)},{crisp:0})
  plate('plaque',still,.0957,1.308,1.502,.2286)
  // Before the crew took them away: the plaque's steel cover, the flag in its
  // case beside the strut, the equipment table shut, the door of the bay shut.
  const before=[UNVEILED,FLAG,TABLE,BAY].map(()=>workshop(T,fine,same)),[cover,flag,shut,door]=before
  plate('aluminium_grey',cover,.101,1.306,1.504,.222);cover.rod('panel_pale',shin.on(1.36,-.02,.104),shin.on(1.385,.055,.09),.004)
  flag.beam('panel_tan',[shin.on(.8,-.214,.0),shin.on(2.03,-.214,.0)],[[-.058,-.036],[.058,-.036],[.066,-.028],[.066,.028],[.058,.036],[-.058,.036],[-.066,.028],[-.066,-.028]])
  for(const t of [.86,1.42,1.97])flag.beam('panel_tan',[shin.on(t-.014,-.214,0),shin.on(t+.014,-.214,0)],[[-.068,-.038],[.068,-.038],[.068,.038],[-.068,.038]])
  flag.beam('panel_tan',[[-.36,2.246,3.245],[-.25,2.2,3.262],[-.16,2.155,3.275]],[[-.002,-.02],[.002,-.02],[.002,.02],[-.002,.02]],[0,.6,.8])
  shut.cloth('crushed_film',patch(7,.7,1.4,1.94,2.16,.075),{cell:.12,deep:.018,big:.04,seed:301})
  door.cloth('blanket_grey_q2',patch(3,.1,1.4,1.89,2.39,.03),{cell:.13,deep:.01,big:.02,seed:302})

  // ---- the porch: its rails were fitted to 5862, 5863 and 5866 ----
  beam('inconel_dark',[[0,3.274,1.846],[0,3.062,2.79]],[[-.385,-.02],[.385,-.02],[.385,.018],[-.385,.018]])
  for(let i=0;i<(low?6:13);i++){const t=(i+.5)/(low?6:13);box('panel_pale',[.75,.012,low?.05:.026],[0,mix(3.302,3.09,t),mix(1.846,2.79,t)],[.11,0,0,.994])}
  for(const e of [-1,1]){
    rod('panel_pale',[e*.385,3.297,1.846],[e*.385,3.085,2.79],.013)
    cord('panel_pale',[[3.28,1.88],[3.4,1.93],[3.55,2.05],[3.63,2.17],[3.575,2.39],[3.5,2.6],[3.42,2.69],[3.25,2.73],[3.1,2.78]].map(([y,z])=>[e*.392,y,z]),.012,18)
  }
  rod('panel_pale',[-.4,3.092,2.787],[.4,3.092,2.787],.018)

  // ---- the equipment table, folded down, and everything tied to it ----
  // A soft bundle: a box with round corners, crumpled all over.
  function bundle(name,[x,y,z],turn,[w,h,d],{cell=.09,deep=.035,big=.05,crisp=.8,seed=1,pick,bag=still}={}){
    const q=new T.Quaternion(...turn).normalize(),v3=new T.Vector3(),nu=Math.max(8,knots((w+d)*2,cell)),nv=Math.max(5,knots(h+d,cell))
    const place=(a,b,c)=>{v3.set(a,b,c).applyQuaternion(q);return [v3.x+x,v3.y+y,v3.z+z]}
    bag.skin(name,nu,nv,(u,v,i,j)=>{
      const n=i%nu,a=(n/nu*2-1)*Math.PI+spot(n,j,seed)*.8/nu*(j&&j<nv?1:0),b=(v-.5)*Math.PI,X=Math.cos(b)*Math.sin(a),Y=Math.sin(b),Z=Math.cos(b)*Math.cos(a)
      const k=1/Math.pow(X**6+Y**6+Z**6,1/6),m=(spot(j&&j<nv?n:0,j,seed+1)*deep+soft(n/2.6,j/2.6,seed+2)*big)
      return place(X*(k*w/2+m),Y*(k*h/2+m)-Math.abs(m)*.4,Z*(k*d/2+m))
    },{ring:true,crisp,wide:(w+d)*2,tall:h+d,pick})
    return place
  }
  // The table is a tray that hangs at a slant, with one edge pointing down. These
  // are its edges in its own frame, as [out, up, left end, right end]. The same
  // shape fits 5866, 5872, 5900 and 5915, each taken from another side. What lies
  // under the dark blankets is not known.
  const TRAY=[[-.12,-.62,-.66,.87],[.1,-.32,-.66,.66],[.36,.03,-.66,.42],[.27,.28,-.62,.33],[.14,.5,-.58,.21],[-.1,.58,-.58,.3],[-.5,.58,-.6,.47],[-.55,-.2,-.66,.88]]
  const table=workshop(T,fine,same),tail=workshop(T,fine,same),TILT=[.081,-.381,.033,.92],tilt=new T.Quaternion(...TILT).normalize(),v3=new T.Vector3()
  const hung=(x,y,z)=>{v3.set(x,y,z).applyQuaternion(tilt);return [v3.x-1.662,v3.y+1.14,v3.z+2.058]},way=(x,y,z)=>add(hung(x,y,z),hung(0,0,0),-1)
  const mostly=(seed,...some)=>(u,v)=>{const m=soft(u*17,v*9,seed);return some[m>.3?0:m<-.45?1:2]},heap=(name,at,size,o)=>bundle(name,at,TILT,size,{bag:table,cell:.08,deep:.012,big:.025,crisp:.65,...o})
  {
    const m=low?2:3,n=m*8,along=(i,t)=>{const k=i%n/m|0,f=i%n/m-k,a=TRAY[k],b=TRAY[(k+1)&7];return [mix(mix(a[3],b[3],f),mix(a[2],b[2],f),t),mix(a[1],b[1],f),mix(a[0],b[0],f)]}
    table.skin('sack',n,low?6:12,(u,v,i,j)=>{
      const [x,y,z]=along(i,v),c=i%n,d=1+(spot(c,j,201)*.03+soft(c/2.2,j/2.2,202)*.07);return hung(x+.03*spot(c,j,203)*(j%(low?6:12)?1:0),y*d,(z+.1)*d-.1)
    },{ring:true,crisp:.6,wide:3.6,tall:1.4})
    // Its ends are covered with crumpled film: gold on one side, silver with dark
    // red toward the ladder, as in 5915 and 5900.
    for(const [t,name,o] of [[1,'kapton_gold',{pick:mostly(222,'foil_silver','sack','kapton_gold')}],[0,'foil_silver',{pick:mostly(226,'kapton_copper','inconel_black','foil_silver')}]])table.skin(name,n,4,(u,v,i,j)=>{
      const c=t?i%n:(n-i%n)%n,q=along(c,t),s=1-[0,.24,.5,.76,1][j],e=j&&j<4?1:0;return hung(mix(t?-.63:.56,q[0],s)+(t?-1:1)*(.012+e*(.03*spot(c,j,227)+.03*soft(c/2,j,228))),q[1]*s+e*.04*spot(c,j,229),(q[2]+.1)*s-.1+e*.04*spot(c,j,230))
    },{ring:true,crisp:.8,wide:3.2,tall:.5,...o})
    // Toward the ladder a dark board closes its back, with gold tape on both edges.
    // Gold tape follows the lower edge too, and under that a pale panel looks out.
    const slab=(name,a,b,side,w,h,d=0)=>table.beam(name,[hung(...a),hung(...b)],[[d-w,-h],[d+w,-h],[d+w,h],[d-w,h]],side),up=way(0,.69,.72),out=way(0,-.59,.8)
    slab('inconel_black',[.9,-.16,-.58],[.89,-.67,-.09],up,.019,.012);for(const e of [-1,1])slab('kapton_gold',[.903,-.16,-.58],[.893,-.67,-.09],up,.003,.0135,e*.018)
    table.cloth('kapton_gold',[hung(.895,-.64,-.12),hung(.44,.04,.37),hung(.43,.1,.31),hung(.89,-.58,-.18)],{cell:.05,rise:.03,deep:.02,big:.02,hem:0,crisp:.8,seed:225,both:true})
    slab('panel_lavender',[.74,-.42,.06],[.45,.03,.4],out,.009,.03)
  }
  // Packages lie and hang on it.
  heap('sack',hung(-.09,.13,.24),[.32,.44,.26],{seed:211,cell:.06});heap('sack',hung(.12,-.27,.25),[.8,.33,.3],{seed:212,big:.035});heap('sack',hung(.2,.24,.12),[.24,.3,.24],{seed:213})
  heap('foil_silver',hung(-.64,-.03,-.24),[.14,.2,.16],{seed:231,cell:.045,deep:.014,crisp:.8});heap('foil_silver',hung(-.29,-.28,.36),[.2,.17,.12],{seed:232,cell:.05,crisp:.8})
  {
    // At its near end a plate with two holes ties it to the lander.
    const rim=[[-.39,.42],[-.36,.5],[-.3,.52],[-.2,.42],[-.07,.29],[.16,.1],[.35,-.01],[.28,-.06],[.06,-.06],[-.17,.06],[-.39,.2]],m=low?7:12,hole=(z,y,r)=>Array.from({length:m},(_,i)=>[z+Math.sin(i/m*Math.PI*2)*r,y+Math.cos(i/m*Math.PI*2)*r]),holes=[hole(-.28,.3,.088),hole(-.05,.09,.07)]
    const as=a=>a.map(q=>new T.Vector2(...q)),list=T.ShapeUtils.triangulateShape(as(rim),holes.map(as)).flat(),knots=[...rim,...holes.flat()].map(([z,y])=>[...hung(-.72,y,z),z,y])
    table.facets('strut_sleeve_grey',knots,list);table.facets('strut_sleeve_grey',knots,list.reverse())
    // Thin straps cross the packages, no two of them alike.
    const strap=(...points)=>table.beam('strut_sleeve_grey',points.map(q=>hung(...q)),[[-.008,-.0015],[.008,-.0015],[.008,.0015],[-.008,.0015]],way(0,1,0))
    strap([-.27,.31,.3],[-.22,.31,.375],[.04,.32,.375],[.09,.33,.24]);strap([-.29,-.2,.32],[-.24,-.19,.405],[.46,-.17,.405],[.53,-.17,.3]);strap([-.72,-.02,.3],[-.5,-.12,.34],[-.28,-.14,.4]);strap([.05,.13,.3],[.2,.15,.27],[.33,.16,.2])
  }
  {
    const p=on(7)
    // Torn ends of film look out below its edge, and straps hang beside them.
    for(const [x,z,l,w,turn] of [[1.02,.9,.2,.05,2.9],[1.12,.92,.24,.06,3.3],[1.24,.9,.17,.04,3.1],[1.56,.86,.22,.05,3.4],[1.68,.84,.25,.07,2.8],[1.8,.8,.18,.05,3.2]])petals('film',7,x,.7,1,{long:l,wide:w,turn,lean:.05,fall:0,seed:240+x*10|0,off:z,bag:table})
    for(const [x,z,l] of [[1.05,1.07,.2],[1.36,1.08,.16],[1.66,1.05,.22]])table.beam('sack',[p(x,.95,z),p(x+.01,.95-l*.6,z+.03),p(x+.03,.95-l*1.4,z+.02)],[[-.013,-.001],[.013,-.001],[.013,.001],[-.013,.001]],p.right)
    table.rod('panel_pale',[-1.73,2.2,1.09],[-1.95,1.66,1.5],.005);table.rod('panel_pale',[-1.03,2.2,1.79],[-1.25,1.66,2.2],.005)
    // A sheet of gold film with a notch hangs from its near end. It is drawn about
    // the line it hangs from, because it swings when somebody touches it.
    const half=(q,seed)=>tail.cloth('kapton_gold',q,{cell:.07,deep:.014,big:.03,seed,hem:.03,both:true})
    half([[-.123,-.45,.12],[.1,-.24,.045],[.02,.02,0],[-.365,0,0]],231);half([[.1,-.24,.045],[.275,-.32,-.05],[.365,0,0],[.02,.02,0]],232)
  }
  // The landing radar under the bay: a white plate, measured on 5929 and 5931,
  // with crumpled silver above it.
  {
    const p=on(3)
    box('panel_pale',[.575,.35,.016],p(1.097,.84,-.631),p.q);box('panel_pale',[.022,.16,.05],p(1.375,1.08,-.65),p.q)
    bundle('foil_silver',p(1.06,1.13,-.72),p.q,[.44,.2,.3],{seed:241,cell:.07,deep:.008,big:.01})
    rod('aluminium_grey',p(.9,1.0,-.65),p(.86,1.3,-.8),.014);rod('aluminium_grey',p(1.3,1.0,-.65),p(1.34,1.3,-.8),.014)
  }

  // ---- probes: rods of 1.7 m that touched first. The ladder leg had none ----
  {
    const stub=line([3.45,.02,.2],[3.45,.74,.25],[1,0,0])
    wind(stub,[[0,'tape','bunch',.016,.004],[.2,'kapton_gold','tight',.018,.002],[.23,'tape','bunch',.016,.004],[.63,'kapton_gold','tight',.018,.002],[.66]],{around:8,seed:251,pick:(s,turn,name)=>name==='tape'&&spot(Math.round(s*20),Math.round(turn),252)>.6?'kapton_gold':name})
    turned('rack',stub,[[.65,.019],[.655,.024],[.69,.026],[.71,.02],[.722,0]],{sides:12})
    const back=line([-.42,.13,-4.6],[-1.77,.49,-4.95],[0,1,0])
    turned('rack',back,[[0,.018],[back.length-.09,.018],[back.length-.089,.021]],{sides:9});turned('panel_pale',back,[[back.length-.09,.021],[back.length-.01,.021],[back.length,.012],[back.length+.001,0]],{sides:9})
    beam('kapton_gold',[back.on(.05,0,-.019),back.on(back.length-.12,0,-.019)],[[-.014,-.003],[.014,-.003],[.014,.003],[-.014,.003]],back.side)
    turned('rack',back,[[.92,.018],[.921,.028],[.97,.028],[.971,.018]],{sides:9})
    // Of the one on the right only the end shows. The rest lies under a furrow.
    const end=line([-5.185,high(-5.185,-.14)+.024,-.14],[-5.455,high(-5.455,-.205)+.03,-.205],[0,1,0]),tray=[[-.036,-.012],[.036,-.012],[.041,.012],[.035,.012],[.031,-.005],[-.031,-.005],[-.035,.012],[-.041,.012]]
    wind(end,[[0,'kapton_gold','bunch',.034,.006],[.1,'kapton_copper','bunch',.035,.006],[.17,'kapton_gold','bunch',.034,.008],[.272]],{around:10,seed:254,oval:[1,.85],hull:(s,turn,r)=>r*(.4+.6*smooth(0,.12,s))})
    beam('panel_lavender',[end.on(.07,0,-.014),end.on(.288,0,-.014)],tray,end.side)
    skin('soil',5,low?6:12,(u,v,i,j)=>{const x=mix(-4.72,-5.24,v),z=mix(-.055,-.15,v)+(u-.5)*.36+.02*spot(i,j,255),end=Math.min(1,4*Math.min(v,1-v));return [x+.015*spot(i,j,256),high(x,z)-.014+end*([0,.03,.05,.022,.034,0][i]+.012*spot(i,j,257)*(i%5?1:0)),z]},{crisp:.4,wide:.36,tall:.6})
    if(!low)for(let q=0;q<16;q++){const x=-4.75-.5*(spot(q,1,258)*.5+.5),z=mix(-.055,-.15,(-4.72-x)/.52)+.13*(q&1?1:-1)+.05*spot(q,2,258),d=.006+.012*Math.pow(Math.abs(spot(q,3,258)),2);pebble('soil',[x,high(x,z)+.006+d*.4,z],d,q+400)}
  }

  // Lines that hang loose: a strap from the ladder leg, a cable loop, and once
  // the bay was open the white tapes with which its door had been raised.
  cord('inconel_black',[[.12,1.17,3.72],[.2,.8,3.86],[.24,.4,3.96],[.3,high(.3,4.02)+.006,4.02],[.42,high(.42,4.2)+.006,4.2],[.38,high(.38,4.5)+.006,4.5]],.006,16)
  cord('inconel_dark',[[.1,1.2,3.74],[.19,1.08,3.79],[.2,.92,3.86],[.13,.93,3.87],[.105,1.1,3.8]],.006,14)
  // Where they lie: 5927 and 5929. Some have black marks every three centimetres.
  const tapes=workshop(T,fine,same),strip=(name,wide,...points)=>tapes.beam(name,points,[[-wide/2,-.0015],[wide/2,-.0015],[wide/2,.0015],[-wide/2,.0015]],[.8,0,.6])
  const marked=(a,b,wide)=>{const n=Math.max(2,Math.round(apart(a,b)/(low?.06:.03)));for(let q=0;q<n;q++)strip(q&1?'panel_pale':'inconel_black',wide,blend(a,b,q/n),blend(a,b,(q+1)/n))}
  strip('panel_pale',.022,[.36,1.43,-2.98],[.42,1.445,-3.06],[.43,1.32,-3.15],[.43,1.27,-3.13]);marked([.43,1.27,-3.13],[.43,.94,-3.108],.022)
  strip('panel_pale',.022,[.43,.94,-3.108],[.44,.5,-3.08],[.44,high(.44,-3.06)+.01,-3.06],[.6,high(.6,-3.16)+.006,-3.16],[.95,high(.95,-3.24)+.008,-3.24],[1.2,high(1.2,-2.88)+.006,-2.88])
  strip('panel_pale',.04,[1.76,high(1.76,-1.8)+.006,-1.8],[1.63,high(1.63,-2.02)+.02,-2.02])
  {const p=on(3);marked(p(1.364,2.227,.01),p(1.482,1.5,.02),.02);marked(p(.617,2.236,.01),p(.63,1.72,.02),.018);marked(p(.685,2.2,.0),p(.72,1.78,.02),.016)}
  tapes.cord('panel_pale',[[.86,1.72,-1.99],[.93,1.5,-2.09],[.95,1,-2.15],[.97,.62,-2.2]],.004,10)
  tapes.cord('panel_pale',[[.97,.63,-2.2],[.98,.48,-2.23],[1.0,.3,-2.32],[1.07,high(1.07,-2.48)+.006,-2.48]],.0095,10)
  // Dark packing with copper film was left beside the rear pad.
  bundle('sack',[.18,.21,-3.62],[.03,.22,-.02,.97],[.34,.24,.26],{seed:261,cell:.075,deep:.012,big:.014,crisp:.9,pick:(u,v)=>v>.74?'panel_lavender':'sack',bag:tapes});bundle('kapton_copper',[-.08,.17,-3.68],[.1,.2,.16,.95],[.22,.19,.24],{seed:262,cell:.05,deep:.03,big:.02,bag:tapes})

  yield

  // ---- what it is made of ----
  // Pushed soil is lit by the same rule as the ground beside it, and carries the
  // same grain, or there would be an edge round each pad.
  const soil=matter({color:new T.Color().setRGB(...SOIL),roughness:1}),plain=soil.onBeforeCompile
  if(regolith){
    soil.onBeforeCompile=(shader,r)=>{
      plain.call(soil,shader,r)
      const {shapeA,shadeA,shapeB,shadeB,spans,sunLight,moonSunTangent}=regolith.uniforms
      Object.assign(shader.uniforms,{shapeA,shadeA,shapeB,shadeB,spans,sunLight,moonSunTangent})
      shader.fragmentShader=shader.fragmentShader.replace('void main() {',`${soilCode}
        uniform sampler2D shapeA,shadeA,shapeB,shadeB;uniform vec2 spans;uniform vec3 sunLight;uniform float moonSunTangent;
        float clears(vec2 h,float rise){return smoothstep(-1.15,1.15,(moonSunTangent-h.x-rise)/(sqrt(max(h.y-h.x*h.x,0.))+.0047));}
        void main() {`).replace('#include <opaque_fragment>',`
        vec3 level=inverseTransformDirection(normalize(vNormal),viewMatrix),toEye=normalize(cameraPosition-moonAt);
        vec2 sunWay=normalize(moonSun.xz),tilt=-level.xz/max(level.y,.35),A=moonAt.xz/spans.x,B=moonAt.xz/spans.y;
        vec4 a=texture2D(shapeA,A),b=texture2D(shapeB,B);
        float reached=clears(texture2D(shadeA,A).rg,dot(tilt,sunWay));tilt+=a.yz;
        reached*=clears(texture2D(shadeB,B).rg,dot(tilt,sunWay));tilt+=b.yz;
        if(reached>.002)reached*=moonEclipse(moonAt,level,moonSun);
        vec3 face=normalize(vec3(-tilt.x,1.,-tilt.y));
        float a0=max(dot(level,moonSun),.02),a1=max(dot(level,toEye),.03),b0=max(dot(face,moonSun),0.),b1=max(dot(face,toEye),a1*.35);
        float glow=moonSoil(a0,a1,acos(clamp(dot(moonSun,toEye),-1.,1.)))*min(pow(b0/(b0+b1)*(a0+a1)/a0,.9),2.6);
        float bounce=.0016+.003*max(0.,-dot(face.xz,sunWay))+.0012*(1.-face.y);
        outgoingLight=diffuseColor.rgb*(1.+a.w+b.w*.6)*sunLight*(glow*reached+bounce*6.*(1.-.8*reached));
        #include <opaque_fragment>`)
    }
    soil.customProgramCacheKey=()=>'pushed soil|moon'
  }
  // Coverings that differ from one in foil.js by little more than their colour.
  // 'film' names what only film does. The film in the pads is the same gold foil,
  // but duller and clean: hardly any soil lies on it in 5917 to 5920. Inside a dish
  // each fold sees its lit neighbours, and light that met gold twice is copper: how
  // much of that glow was matched to 5918. In full sunlight all film is a little dull (5927),
  // and in the shade it is only a mirror.
  const like=(a,color,roughness,metalness=1,film)=>{
    const m=light(new T.MeshStandardMaterial({color:new T.Color().setRGB(...color),metalness,roughness,normalMap:a.normalMap,normalScale:a.normalScale.clone().multiplyScalar(film?.calm??1)}))
    m.defines={...a.defines,...m.defines};m.customProgramCacheKey=film?()=>a.customProgramCacheKey()+'|film':a.customProgramCacheKey
    m.onBeforeCompile=(shader,r)=>{
      a.onBeforeCompile(shader,r)
      if(!film)return
      const u=shader.uniforms
      if(u.coverMore&&film.deep!==undefined)u.coverMore={value:u.coverMore.value.clone().setY(film.deep)}
      if(u.coverSoil&&film.clean)u.coverSoil={value:new T.Vector4()}
      if(u.coverFold&&film.bend!==undefined)u.coverFold={value:u.coverFold.value.clone().setY(film.bend)}
      u.filmGlow={value:new T.Vector2(film.glow??0,film.dusk??0)}
      shader.fragmentShader=shader.fragmentShader.replace('void main() {','uniform vec2 filmGlow;\nvoid main() {').replace('#include <opaque_fragment>',`
        vec2 toLeg=vec2(${Math.sin(257*Math.PI/180).toFixed(4)},${(-Math.cos(257*Math.PI/180)).toFixed(4)});
        vec3 fold=inverseTransformDirection(normal,viewMatrix),lie=inverseTransformDirection(normalize(vNormal),viewMatrix);
        float deep=clamp(dot(fold,normalize(vec3(-moonSun.x,.45,-moonSun.z))),0.,1.)*smoothstep(-.1,.6,lie.y)*(1.-smoothstep(2.4,3.2,dot(moonAt.xz,toLeg)));
        outgoingLight+=vec3(.092,.029,.0105)*deep*deep*filmGlow.x+vec3(1.,.15,.10)*filmGlow.y*(1.-.6*fold.y)-reflectedLight.indirectDiffuse*.8;
        #include <opaque_fragment>`)
    }
    return m
  }
  const silver=foil('foil_silver')
  const engraved=paintPlaque(T,renderer,low?512:quality==='high'?1024:768),painted=paintPlates(T,renderer,low?256:512)
  yield
  const lid=new T.MeshBasicMaterial({colorWrite:false})
  // The film on the faces. With the curve of the slide film taken off, salmon film
  // has .34 of its red in green and .24 in blue, golden film .41 and .22, and both
  // hardly change with brightness (5862, 5863, 5866). Its leaves are smooth.
  const own={lid,soil,film:like(foil('pad_gold'),[.92,.62,.27],.24,.95,{clean:true,glow:1}),
    kapton_amber:like(foil('kapton_amber'),[.84,.37,.19],.075,.95,{deep:.25,calm:.2,bend:.004}),kapton_copper:like(foil('kapton_copper'),[.8,.33,.24],.11,.94,{deep:.25,calm:.26,bend:.006}),crushed_film:like(foil('kapton_copper'),[.82,.35,.22],.1,.95,{deep:.8,calm:.9,bend:.03,dusk:.008}),
    rack:matter({color:new T.Color().setRGB(.085,.084,.087),roughness:.6}),tape:like(foil('kapton_gold'),[.5,.2,.06],.28,.7),satin:like(silver,[.8,.8,.86],.3,.8),sack:like(foil('blanket_grey_q3'),[.075,.07,.08],.75,0),ladder:matter({color:new T.Color().setRGB(.44,.41,.41),metalness:.35,roughness:.55}),blanket_grey_q3:like(foil('blanket_grey_q3'),[.0275,.027,.0285],.78,0),plaque:matter({map:engraved,metalness:.35,roughness:.5}),plates:matter({map:painted,roughness:.6})},skinOf=name=>own[name]??foil(name)
  // The two plates share one picture: the name in its upper half, the flag below.
  {
    const lay=(k,x,y,tall,base)=>{const p=on(k);box('panel_pale',[.66,tall,.006],p(x,y,.016),p.q);skin('plates',1,1,(u,v)=>p(x+(u-.5)*.66,y+(v-.5)*tall,.0205),{tall:.5,base})}
    lay(1,.915,1.83,.36,.5);lay(7,.275,2.035,.375,0)
    // The box in the bay has a red line. It is cut from the lowest stripe of the flag.
    const p=on(3);skin('plates',1,1,(u,v)=>p(1.09+.42*u,1.803+.011*v,-.108),{wide:.9,tall:.02,base:.03})
  }
  // The pads have sunk so far that the floor of each dish lies below the ground,
  // and the ground has no holes. So the lander is drawn before the ground, and a
  // lid that only the depth buffer sees keeps the ground out of the dishes.
  for(const m of still.build(group,skinOf)){
    // The soil lies flat on the ground. It would only throw shadows on itself.
    m.userData.clear=m.name==='soil'||m.name==='lid'
    m.renderOrder=m.name==='lid'?-2:-3
  }
  const asGroup=bag=>{const g=new T.Group();bag.build(g,skinOf);group.add(g);return g}
  const [covered,rolled,folded,closed]=before.map(asGroup),loose=asGroup(tapes),open=asGroup(table)
  // The loose sheet hangs from its upper edge: a pendulum that weighs a sixth of
  // what it would on Earth, and no air slows it. On one side the table stops it.
  const hinge=asGroup(tail),LONG=.3 // two thirds of its length
  hinge.position.set(-2.05,1.02,1.52);hinge.rotation.order='YXZ';hinge.rotation.y=Math.atan2(-.85,-.53);open.add(hinge)
  let lean=0,rate=0,flicked=false

  // ---- where nobody walks through, and what there is to look at ----
  const post=(x,z,r,o)=>{const [a,b]=site(x,z);return {x:a,z:b,r,...o}},rail=(a,b,r,o)=>({from:site(...a),to:site(...b),r,...o})
  const solid=[post(0,0,2.08),rail([0,3.3],[0,3.78],.26)]
  for(let k=0;k<4;k++){
    const t=(x,z)=>[[x,z],[z,-x],[-x,-z],[-z,x]][k]
    solid.push(post(...t(0,k?4.23:4.3),k?.42:.34,{top:.16}));if(k)solid.push(rail(t(0,3.2),t(0,3.95),.12))
    for(const e of [-1,1])solid.push(rail(t(e*.1,3.72),t(e*1.03,2.92),.09),rail(t(e*1.03,2.92),t(e*.69,2.1),.07))
  }
  solid.push(rail([-2.1,1.52],[-1.33,2.33],.3),post(3.45,.2,.05,{top:.68}),rail([-.8,-4.7],[-1.77,-4.95],.04,{top:.5}))
  const see=(id,x,y,z,r,name,line,source,kind,o)=>{const p=at(x,y,z);return {id,x:p.x,y:p.y,z:p.z,r,name,line,source,kind,...o}}
  const spots=[
    see('ladder',0,2,3.45,.5,'The ladder','Nine rungs lead down, and the lowest still hangs about a metre above the ground.','Measured on AS11-40-5862, 5863, 5866, 5869, 5897, 5899 and 5900','measured'),
    see('plaque',0,1.63,3.6,.16,'The plaque','Here men from the planet Earth first set foot upon the Moon, it says, and it is still there.','AS11-40-5899. Read aloud at 109:52:40 of the flight','photographed',{from:UNVEILED}),
    see('pad',-4.23,.15,0,.5,'A foot pad','The pads sank only a few centimetres into the soil.','AS11-40-5917 to 5920. Apollo 11 Mission Report, section 11. Said from the ladder at 109:23:38','photographed'),
    see('bare-leg',0,.2,4.3,.45,'The leg without a probe','Three legs carried a rod to feel for the ground, and the one under the ladder had none.','Apollo 11 Mission Report, appendix A.2.1. AS11-40-5866','photographed'),
    see('probe',3.45,.4,.22,.3,'A broken probe','This rod touched the Moon first, broke off and was bent back up.','Described from the ground at 109:46:30. AS11-40-5850 and 5865','photographed'),
    see('table',-1.75,1.05,2.0,.6,'The equipment table',()=>flicked?'With a sixth of its weight and no air around it, the loose film swings slowly and for long.':'Tools, sample boxes and the television camera travelled on this table, which folded down from the side.','AS11-40-5872 and 5900. Reported down at 109:21:18. The bundle is reconstructed in its details','photographed',{from:TABLE,act:{name:'Flick the loose film',run(){rate=reduced?.()?-.4:-1;flicked=true}}}),
    see('bell',0,.3,0,.7,'Under the engine','The engine left no crater here, only ground swept clean by its exhaust.','AS11-40-5921. Described at 109:25:45','photographed'),
    see('united-states',1.35,1.78,1.48,.35,'The name on the side','The name of the country stands beside the ladder in black letters on white.','AS11-40-5863 and 5894','photographed'),
    see('flag-plate',-1.93,2.03,.91,.35,'The painted flag','This flag is painted on the half of the lander that stayed behind.','AS11-40-5872','photographed'),
    see('flag-case',-.21,1.6,3.5,.2,'A long case','The flag flew here rolled up in this case beside the ladder.','NASA CR-188251, Where No Flag Has Gone Before. AS11-40-5866','photographed',{until:FLAG})
  ]
  const shown=[[covered,t=>t<UNVEILED],[rolled,t=>t<FLAG],[folded,t=>t<TABLE],[open,t=>t>=TABLE],[closed,t=>t<BAY],[loose,t=>t>=BAY]]
  return {
    solid,spots,
    time(t){
      let changed=false
      for(const [g,when] of shown){const v=when(t);if(g.visible!==v){g.visible=v;changed=true}}
      if(changed)sun.touch()
    },
    update(dt){
      if(!lean&&!rate)return
      for(let left=Math.min(dt,.1);left>0;left-=.01){
        const d=Math.min(left,.01);rate-=(1.62/LONG*Math.sin(lean)+.2*rate)*d;lean+=rate*d
        if(lean>.07){lean=.07;rate*=-.45}
      }
      if(Math.abs(lean)<.004&&Math.abs(rate)<.008)lean=rate=0
      hinge.rotation.x=lean
    },
    dispose(){engraved.dispose();painted.dispose();lid.dispose()}
  }
}
export function lower(tools){
  for(const work=steps(tools);;){const {done,value}=work.next();if(done)return value}
}
