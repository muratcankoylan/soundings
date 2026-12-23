// The lower half of Eagle: the descent stage and its engine, the four legs it
// stands on, the ladder with its plaque, and what the crew folded out of its sides.
//
// The frame is the lander's own, in metres: +y up from the underside of the
// foot pads as they hung in flight, +z to the ladder leg, +x to the crew's left. Eagle
// leans, so the ground runs askew through this frame: high(x,z) says where.
//
// Measured on photographs with solved cameras: the body, the legs, every rung, the
// bands of tape on the ladder strut, the plaque, the pads (AS11-40-5862, 5863,
// 5866, 5869, 5897, 5899, 5900, 5914 to 5931). They agree within 5 cm, the bands
// within 2. The outlines of the shining leaves of film were read off 5862, 5863,
// 5866, 5872, 5915, 5922, 5927 and 5929, each drawn flat onto its wall first. The
// open bay is set out after 5927 and 5931, the grey side after 5922. One outline of
// the equipment table was fitted to 5866, 5872, 5900 and 5915 together, one shape of
// the porch rails to 5862, 5863 and 5866.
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
// is where it lies, S its soft normal, A its place on the film, D its tone. F
// holds the flat faces of the triangles.
let P=new Float32Array(9000),S=new Float32Array(9000),A=new Float32Array(6000),D=new Float32Array(3000),F=new Float32Array(18000)
const Q=[0,0,0,1] // one knot on its way there, and its tone
// Deep in a fold light has met the film twice: there it is darker and a little
// redder. These coverings carry that tone at every corner. The numbers say how
// much green and how much blue is left there beside the red.
const TONED={crushed_film:[.84,.93],kapton_copper:[.84,.93],kapton_amber:[.84,.93],film:[.35,0]}
// Collects triangles for each covering. gather() in shapes.js does the same, but
// copies each corner three times, and there is too much film here for that.
// 'same' names coverings that are drawn as another one, to save draw calls.
function workshop(T,fine,same={}){
  const bins=new Map()
  let c=1,s=0
  const room=(name,more)=>{
    name=same[name]??name
    let b=bins.get(name)
    if(!b)bins.set(name,b={p:new Float32Array(9216),n:new Float32Array(9216),t:new Float32Array(6144),d:TONED[name]?new Uint8Array(9216):null,own:TONED[name],at:0})
    if((b.at+more)*3>b.p.length)for(const [k,size] of [['p',3],['n',3],['t',2],['d',3]]){const old=b[k];if(old){b[k]=new old.constructor(Math.max(b.at+more,b.at*3)*size);b[k].set(old)}}
    return b
  }
  const tint=(d,i,t,own)=>{t=clamp(t,0,1);d[i]=255*t;d[i+1]=255*t*(own[0]+(1-own[0])*t);d[i+2]=255*t*(own[1]+(1-own[1])*t)}
  function corner(b,x,y,z,nx,ny,nz,u,v,tone=1){
    const k=b.at++,i=k*3
    if(b.d)tint(b.d,i,tone,b.own)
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
  // little, so that it mirrors more of the black sky. It may depend on u.
  function skin(name,nu,nv,place,{crisp=.7,wide=1,tall=1,base=0,ring=false,pick,both=false,back=0}={}){
    const w=nu+1,size=w*(nv+1)*3
    if(size>P.length){P=new Float32Array(size*2);S=new Float32Array(size*2);A=new Float32Array(size*2);D=new Float32Array(size)}
    if(nu*nv*6>F.length)F=new Float32Array(nu*nv*12)
    for(let j=0,e=0,k=0;j<=nv;j++)for(let i=0;i<=nu;i++,e+=3,k+=2){
      Q[3]=1
      const q=place(i/nu,j/nv,i,j),x=q[0],z=q[2];D[k>>1]=q[3]??1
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
    const bend=typeof back==='function'?Array.from({length:w},(_,i)=>back(i/nu)):null
    for(let k=0,i=0;k<size;k+=3){const l=(1-crisp)/(Math.sqrt(S[k]*S[k]+S[k+1]*S[k+1]+S[k+2]*S[k+2])||1);S[k]*=l;S[k+1]=S[k+1]*l+(bend?bend[i]:back);S[k+2]*=l;if(++i===w)i=0}
    const sides=both?2:1
    let last=name,b=room(name,pick?6:nu*nv*6*sides),{p,n,t:uv,d}=b,at=b.at
    f=0
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
      corners(i,j,w)
      for(let t=0;t<6;t+=3,f+=3){
        if(pick){
          const as=pick((i+(t?.67:.33))/nu,(j+(t?.67:.33))/nv,i,j)
          if(as!==last||(at+6)*3>p.length){b.at=at;b=room(as,6);({p,n,t:uv,d}=b);at=b.at;last=as}
        }
        for(let side=0;side<sides;side++)for(let q=0;q<3;q++,at++){
          const k=cell[t+(side?2-q:q)],e=k*3,o=at*3,x=F[f]+S[e],y=F[f+1]+S[e+1],z=F[f+2]+S[e+2],l=(side?-1:1)/(Math.sqrt(x*x+y*y+z*z)||1)
          p[o]=P[e];p[o+1]=P[e+1];p[o+2]=P[e+2];n[o]=x*l;n[o+1]=y*l;n[o+2]=z*l;uv[at*2]=A[k*2];uv[at*2+1]=A[k*2+1]
          if(d)tint(d,o,D[k],b.own)
        }
      }
    }
    b.at=at
  }
  const knots=(length,cell)=>Math.max(1,Math.round(length/cell*fine))
  // Cloth or film between four corners: below left, below right, above right and
  // above left as seen from outside. Folds hang, so their undersides are steep:
  // that is why most of a foil wall mirrors the sky and only slivers the ground.
  function cloth(name,[a,b,d,e],{cell=.12,rise=cell,deep=.03,big=0,sag=.9,crisp=.75,seed=1,hem=.12,shape,pick,both,back,dark=.4,dull=1}={}){
    const wide=(apart(a,b)+apart(e,d))/2,tall=(apart(a,e)+apart(b,d))/2,nu=knots(wide,cell),nv=knots(tall,rise)
    const right=unit(add(b,a,-1)),out=unit(cross(right,add(e,a,-1))),up=cross(out,right)
    skin(name,nu,nv,(u,v,i,j)=>{
      const m=Math.min(u*wide,(1-u)*wide,v*tall,(1-v)*tall),loose=hem?clamp(m/hem,0,1):1
      const lift=loose?(spot(i,j,seed)*deep+soft(u*wide/cell/2.7,v*tall/rise/2.7,seed+5)*big)*loose:0
      const x=spot(i,j,seed+1)*.36*wide/nu*loose,y=spot(i,j,seed+2)*.36*tall/nv*loose-sag*lift,z=lift+(shape?shape(u*wide,v*tall):0)
      const A0=(1-u)*(1-v),A1=u*(1-v),A2=u*v,A3=(1-u)*v
      for(let q=0;q<3;q++)Q[q]=a[q]*A0+b[q]*A1+d[q]*A2+e[q]*A3+right[q]*x+up[q]*y+out[q]*z
      Q[3]=(dull.call?dull(v,u):dull)*(deep+big?mix(dark,1,smooth(-.6,.7,lift/(deep+big))):1)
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
  // tone(s,turn) may dim it, grain draws the creases out along the line.
  // Manner: length of a cell in metres, sharpness, grain.
  const HOW={tight:[.024,.5,[2.4,2.4]],bunch:[.022,.72,[2.2,2.2]],crushed:[.034,.66,[1.4,.8]],satin:[.02,.7,[2.4,2.4]],collar:[.013,.25,[1.7,1.7]],smooth:[.035,.4,[1.7,1.7]],loose:[.06,.72],sleeve:[.075,.7,[2,.42]],pleat:[.05,.42,[2.3,1.7]]}
  function wind(l,rows,{around=16,seed=1,oval=[1,1],coarse=1,grain,hull,pick,back,tone}={}){
    const plain=Math.max(5,Math.round(around*Math.sqrt(fine)))
    for(let k=0;k<rows.length-1;k++){
      const [s0,name,how,edge,puff]=rows[k],s1=rows[k+1][0],long=s1-s0,sd=seed*31+k,nu=how==='sleeve'&&fine>.6?30:plain
      if(!name)continue
      const [cell,crisp,own=[1,1]]=HOW[how],nv=knots(long,cell*coarse),[gu,gv]=grain??own
      skin(name,nu,nv,(u,v,i,j)=>{
        const n=i%nu,t=1-v,mid=Math.sin(Math.PI*t),end=1-mid
        let turn=(n/nu*2-1)*Math.PI,r=edge+puff*Math.sqrt(mid),step=Math.PI*2/nu
        if(how==='tight')r+=spot(n,j,sd)*.0018
        else if(how==='bunch'||how==='satin'){r+=(spot(n,j,sd)*.0085+spot(n>>1,j>>1,sd+9)*.005)*(j&&j<nv?1:.35);turn+=spot(n,j,sd+1)*.3*step}
        else if(how==='collar'){r+=(spot(n,j,sd)*.0022+soft(n*.8,j*.5,sd+9)*.0045)*(j&&j<nv?1:.4);turn+=spot(n,1,sd+1)*.3*step}
        else if(how==='crushed'){r+=((n&1?.5:-.5)+spot(n,j,sd))*.004*(j&&j<nv?1:.3);turn+=spot(n,j,sd+1)*.36*step}
        else if(how==='pleat'){r+=(spot(n,1,sd)*.0046+spot(n,j,sd)*.0012)*(.3+.7*mid);turn+=spot(n,1,sd+1)*.3*step}
        else if(how==='smooth'){r+=spot(n,0,sd)*.0042*end*end+spot(n,j,sd)*.0014*mid;turn+=spot(n,1,sd)*.25*step}
        // A sleeve hangs straight, and yet its creases are half a centimetre deep.
        else{r+=((n&1?.55:-.55)+soft(n*.9,t*long*5,sd)*.9)*(how==='sleeve'?.0052:puff*.42)*(.3+.7*mid);turn+=soft(n+.5,t*long*3.4,sd+2)*.42*step}
        const s=s0+long*t
        Q[3]=mix(.45,1,smooth(-.7,.6,(r-edge-puff*Math.sqrt(mid))/(puff*.6+.003)))
        if(tone)Q[3]*=tone(s,turn)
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
  function facets(name,knots,list,facing,tone=()=>1){
    const b=room(name,list.length)
    for(let k=0;k<list.length;k+=3){
      const a=knots[list[k]],e=knots[list[k+1]],g=knots[list[k+2]],n=facing?null:unit(cross(add(e,a,-1),add(g,a,-1)))
      for(const q of [a,e,g]){const m=n??facing(q,k/3);corner(b,q[0],q[1],q[2],m[0],m[1],m[2],q[3],q[4],Math.min(1,(q[5]??1)*tone(k/3)))}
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
        g.setAttribute('position',new T.BufferAttribute(b.p.slice(0,b.at*3),3));g.setAttribute('normal',new T.BufferAttribute(b.n.slice(0,b.at*3),3));g.setAttribute('uv',new T.BufferAttribute(b.t.slice(0,b.at*2),2));if(b.d)g.setAttribute('color',new T.BufferAttribute(b.d.slice(0,b.at*3),3,true))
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
  [.95,'tape','tight',.085,.003],[1.005,'foil_silver','smooth',.086,.005],[1.04,'foil_silver','collar',.09,.006],[1.14,'kapton_gold','bunch',.089,.004],
  [1.165,'tape','tight',.089,.003],[1.2,'foil_silver','smooth',.088,.004],[1.5,'foil_silver','smooth',.087,.007],[1.635,'tape','tight',.085,.003],
  [1.675,'foil_silver','smooth',.086,.004],[1.71,'foil_silver','collar',.09,.006],[1.8,'kapton_gold','bunch',.088,.004],[1.82,'foil_silver','smooth',.087,.006],
  [1.875,'tape','tight',.083,.003],[1.925,'foil_silver','smooth',.083,.004],[1.955,'kapton_gold','bunch',.084,.003],
  [1.985,'pad_gold','sleeve',.082,.003],[2.42,'tape','tight',.083,.003],[2.465,'pad_gold','sleeve',.082,.003],[2.83,'tape','tight',.08,.003],[2.855]]
// The other three: silver foil with tape round it, at other places on each leg, then two
// sleeves of loose gold foil. The middles of the tapes were read off 5928 and 5929 (left),
// 5924, 5927 and 5929 (rear) and 5915 (right), to 2 centimetres. On the left leg the foil
// begins right under the cone, on the others a hand lower. The lower end of a strut slid
// into the upper one while it landed, so they are not equally long.
const TAPES=[,[.264,.416,.601,.769,.919,1.081,1.276,1.475,1.623,1.812,1.882],[.314,.511,.727,.985,1.243,1.491,1.759,1.834,1.92],[.345,.62,.9,1.165,1.43,1.68]]
const others=(k,long,few)=>[...TAPES[k].filter((s,i)=>!few||k>2||i%2<1).flatMap((s,i)=>[[s-.012,'tape','tight',i?.085:.0835,i?.003:.002],...i||k<2?[]:[[s+.012]],[i||k<2?s+.012:.42,'foil_silver','smooth',.085,.0075]]),
  [1.995,'tape','tight',.084,.003],[2.02,'pad_gold','sleeve',.082,.003],[2.48,'tape','tight',.083,.003],[2.51,'pad_gold','sleeve',.082,.003],[long-.06,'tape','tight',.08,.003],[long-.035]]
// The nine rungs: height and distance to the front. Published are 9 inches from
// rung to rung. The photographs give 8.5, and they win here.
const RUNGS=[[2.615,3.01],[2.459,3.14],[2.304,3.28],[2.116,3.38],[1.928,3.479],[1.74,3.584],[1.552,3.689],[1.364,3.794],[1.176,3.898]]
const RAIL=.251
// All four legs are turned .8 degrees clockwise against the body. So the ladder does not
// hang quite in the middle: this far aside at each height (5862, 5866, 5869).
const askew=y=>.025*y-.0814
// Where each foot came to rest, as [aside, up, out] for the middle of its metal rim, and
// how high the soil stands against it: ladder, left, rear, right. The right one was read in
// 18 photographs, the rear one in 5914, 5915 and 5925 to 5929, the left one in 5850, 5865
// and 5927, all to 3 cm. The one under the ladder stands in the shade: 5859 to 5861 and
// 5869, to 4 cm.
// UPPER is how far aside the upper end of each strut sits.
const FEET=[[-.06,.355,4.3,.215],[-.05,.3,4.27,.215],[-.045,.322,4.3,.2],[-.062,.247,4.212,.145]],UPPER=[-.012,-.045,-.045,-.07]
// Leaves of film that shine in 5862, 5863 and 5866: their corners in centimetres,
// to the right of the left end of a wall and up from the pads. Read off the
// photographs after they had been drawn flat onto the wall. First the golden ones
// of the forward face. Then the salmon ones below its tape: how bright they are, in
// hundredths, then their corners. Then those on the wall beside it, where each corner
// has a brightness of its own.
const leaves=text=>text.split('/').map(row=>row.trim().split(' ').map(Number))
const GOLDEN=leaves(`58.5 180.5 57 184 58.5 193 60 199 65.5 205 67 204 64 196 62 188 60 182/65 190 66 192.5 68 197 72 203.5 77.5 208.5 79 209 78.5 206.5 74 201 70 194.5 68 190/66.5 187 69 187 68 180/80 192 84 200 90 207 94.5 212 94 207.5 87 200 82.5 194.5
  /104 194.5 101.5 185.5 106 187/36 193.5 42.5 194.5 47 188 43.5 190/53 199.5 56.5 199 56 195.5/30 189.5 31 180.5 35 183 39.5 182.5 34 187/102 271.5 107 269.5 112 266.5 127 267 121 263 113 261 110.5 261 112 264.5 107 266
  /92 277.5 98 275.5 104 272.5 109.5 267.5 107.5 260.5 103 266.5 97 272/127.5 263.5 132.5 264.5 136 260.5 131 262/133.5 265.5 136 266 136 264.5/117 251 122 255.5 129 257.5 134.5 254 126.5 252.5/121.5 260.5 127 261.5 129 258 126.5 259.5
  /125 245.5 128 245.5 131.5 248.5 136 249 132 246 129 243.5/131.5 249 136 253.5 136 251/121 231 126.5 237.5 132 240.5 135.5 242 136 236.5 128 234.5/117 221.5 119 225.5 121.5 228.5 126.5 227.5 122 224.5
  /121.5 204 126.5 211.5 129 212 134 208.5 134.5 204 128 205.5/117 203.5 121.5 204 125.5 198.5 130.5 196 134 197 133.5 191.5 129 194.5 123 197/110 215.5 114 216 116 212.5 112 213.5/113.5 217 116 219.5 119 219 117 217
  /131.5 213.5 134.5 215 134.5 213/49 228.5 52.5 226 55.5 220.5 53.5 220 52 223.5/54 222 57.5 225 57 221/42.5 214 44.5 218 49 223 50.5 221 47 218/44.5 213 48 217.5 53.5 218.5 50 216/83.5 221 86 230 87.5 229.5 85.5 223
  /72 220.5 76 221.5 80 220 75 219.5/78.5 223.5 82 222.5 83 219.5 80 221/24.5 228.5 29.5 229 33.5 226 34.5 218.5 29.5 222 25.5 225.5/34.5 222 35 230 38 237.5 38 234 36 226/60.5 283 65 285.5 69.5 286 66.5 282
  /26.5 251.5 28 262 29.5 270 35 277 40.5 284.5 41 282 35.5 272 31 266/39 262 43 259.5 43.5 253 46 253.5 47.5 257 54.5 260.5 50 261 45.5 259.5 44 262.5/130 285.5 135.5 286 135.5 284.5`)
const SALMON=leaves(`90 15 174.3 16.8 176.9 18.7 178.3 20.3 178 21.3 175.1 21.1 170.1 19.7 168 15.8 168.5 14.7 171.2/70 13.9 168 14.6 167.7 14.1 163 13.2 159.8 12.6 160.4/55 10.8 164.8 11.8 164.6 11.7 160.9 10.8 160.1 10.3 161.9
  /45 3.7 162.7 6.8 162.7 6.3 159.8 5 156.7 3.9 157.2/55 0 160.4 1.1 159.3 2.4 154.6 0 154.1/75 23.2 176.2 27.9 178.5 28.4 178 25.3 174.8
  /85 28.7 165.1 28.7 168.3 30.3 171.7 32.4 175.5 34 173.6 36.6 170.3 38.6 168 40.6 166.8 43.4 167.3 44.7 166.6 41.6 165.1 36.8 163 34.2 160.9 32.1 157.8 31.1 159.3 29.5 162.5
  /80 34.6 176 34.7 178.4 41.6 178.5 43.7 174.3 45.8 171.2 47.9 169.3 48.4 167.9 45 167.4 41.5 169.6 37.8 174.2/60 21.8 168.8 27.4 168.8 27.6 164.6 24.7 165.9 22.6 167.5/50 52.6 178.8 55.8 178.5 55.3 176.2 54.7 175.4
  /40 57.9 176.9 60 176.2 60.5 173 57.4 173.5 57.1 175.6/85 62.1 178.2 70 178.2 68.7 176.5 69.9 173 71.7 170.6 74 167.6 77.4 162.7 76.6 162.5 72.6 167.8 69 171.6 65.8 174/80 83.6 174.8 84.2 178.3 93.4 178.4 92.8 176.2 88 176
  /45 95.5 170.1 97.6 170.9 101.8 173 103.9 170.1 105.5 166.9 107.1 164.1 102.8 165.6 99.7 167.7/75 107.1 174.3 109.7 177.5 111 177.2 111.8 174.6 114.9 172.7 114.7 171.9 110.2 174/80 125 291.5 130 293 137 291.5 134 290
  /70 120 296 124.5 292 122 290`)
const BESIDE=leaves(`-4 209 70 8 217 62 14 226 74 20 228 90 13 220 80 9 213 74 4.5 203 88 2 203 70 -2 205 55 -4 207 60/20.7 228.3 88 29.3 217.8 55 34.3 212.2 62 26.6 213.9 42 15.4 208.3 38 5.4 202.6 80 9.6 212 72 14.5 221.5 80
  /26.2 234.8 70 32.7 227.8 46 34.7 224.4 40 34 218.6 52 29.3 224.4 40 25.4 229.2 62 21 228.6 72/34.3 211.7 44 36 210 34 41.6 206.1 22 42.7 202.8 30 32.7 198.3 36 27.1 197.2 48
  /5.8 199.7 85 10.4 199.4 72 21.6 196.7 78 25 195 88 27 181 90 22.7 183.9 52 18.2 186.7 46 12.7 188.9 60 7.1 190.6 66/26.4 195 66 30.4 192.2 44 41 192.2 30 39.3 188.9 24 32.7 184.4 36 28.2 180.8 62
  /-4 190 62 -1.8 196.1 72 1 198.9 90 3.2 199.4 80 3.8 190 55/-4 258.9 80 4.9 257.2 62 -1.8 252.8 55 -4 252.2 60/2.7 248.9 85 7.7 250.6 80 13.2 247.8 78 10.4 246.7 80 6.6 247.8 85
  /-4 237.8 85 -.7 237.8 85 6 236.7 85 5.4 235.6 85 -.1 233.3 85 -1.2 230.6 85 6.6 230.6 85 9.9 228.3 85 11 223.7 85 6.6 226.7 85 -4 226.1 85/44.9 202.2 50 48 203.3 62 48 198.9 60/27 177 48 33 179 40 37 181 30 36 178 42 33 176.2 55
  /37 178 20 40.4 186 26 45 194 20 47 195.6 14 46.6 190.6 26 41.6 182.8 30/38.8 163.3 22 45 175 28 46.6 178.3 14 47.7 176 22 43.8 167.2 30 40.4 162.2 26/0 172.6 62 15.8 173.4 66 22.7 173.5 80 24 173.1 88 17.8 169.9 76 13.2 169.6 72 0 168.3 64`)
// The lines of light along the folds at the foot of that wall, as [width, x, y, ...].
const CRESTS=leaves(`1 0 168.3 13.2 169.6 17.8 169.9 22.6 172.7 24 173.1 28.3 165.8/.8 2.2 161.1 6.8 163.1 27.2 163.5 38.8 161.3/1.1 .5 153.1 10.2 152.1 21.2 149.8 30.1 148.4
  /.9 33.8 148.8 44.1 151.8/.8 38 158 47.9 160.7/.9 6.6 156.2 9.5 156.5/1 12.9 156.5 16.5 156/.9 19 155.2 21.8 155.5/.9 25 155.6 30.9 155.7/6 1.7 160.7 1.9 153.9`)
// Film on the two rods that cross below the forward face, after 5866: tone and
// corners, then tone, width and corners of its folds. Below zero: the other rod.
const HANGING=leaves(`78 79.7 144 89.1 146.2 84.6 144.5 84.2 143.8 89.3 143.4 80.6 142.3 78.5 140.5 78.3 142.3/84 92.3 146.2 105.1 146.2 103.8 144.7 109.6 142.9 113.9 141.9 108.3 141.4 101.2 142.2 100.4 140.1 99 142 96 138.8 94.1 138.3 93.8 141.8 91.9 144.9
  /70 110.1 145.7 115.3 145.6 114.3 144.1 113.8 141.7 111.9 143.2/90 47.6 149 49.2 149.1 50.9 145.8 49.2 145.3/-80 103.5 149.3 109.5 149.2 111.5 146.3 109.8 146.5 107.7 147.9 104.7 147.7
  /-86 115.5 150.3 117.2 150.3 120.9 148.7 132.7 149.6 132.6 148.3 120.8 147.1 117.5 147.6 116.7 145.6 115.3 146.5/-80 124 144.8 124.8 143.9 125.3 142.6 129.9 142.3 126.3 141.4 124.7 142.4`)
const STRANDS=leaves(`75 1 64.6 150.1 52.6 143.8 46.3 145.4/45 .5 66.8 148.3 57.4 141.8/60 .5 115.2 144.3 124.5 143 134.8 142.3/-60 .6 117.4 145.8 130.5 147.2 135.3 145.1/-70 .7 117.1 144.4 120.2 144.4 121.2 143.5`)
// Thin bright edges and dark creases on those: tone, width, foot of the leaf they
// belong to, corners. Then the hems of the band below the tape. Then dim leaves and
// long narrow pleats between the golden ones: tone, width, corners.
const EDGES=leaves(`100 1.4 202.6 20.7 228.3 15 222 10.4 215 7.7 210 4.5 203/100 .9 180.6 5.8 199.7 10.4 199.4 21.6 196.7 25 195/100 1.1 180.6 25 195 26 189.4 27.5 180.8/85 .7 197.2 34.3 212 31 205 27.1 197.2/75 .6 197.2 27.1 197.2 42 202.8
  /85 .8 218.6 21 228.5 27 234.8/100 .7 190 -4 194.4 -.5 198.6 3.2 199.4/90 .5 202.6 -4 207 5.4 202.6 14.5 208/9 .8 202.6 -1.8 211.1 1.6 210.5 4 209.4 2.1 206.7/8 1 202.6 8.4 207.4 12.7 211.1 18.2 215.5
  /10 .8 202.6 20 213.3 18.2 215.5 27 217.2/10 .9 202.6 27.1 217.2 28.2 214.4 30.4 214.4 33.2 212.8/9 .9 180.6 22.1 191.7 17.7 188.3 24.3 187.2/14 .6 180.6 6.6 198.3 11.6 192.2/10 .7 173 5 172.2 14 172.6 20 172.4
  /60 .6 163.6 7.1 163.6 22.7 164.4 29.3 163.9 38.2 162.8/45 .9 163.9 21.3 170 28.8 163.9/55 .5 179 13.8 184 21 179/60 .7 176 27 176 37 179.5/35 .8 179 37 179 44 192 47 201`)
const HEMS=leaves(`75 1.2 27.4 164.6 30.5 159.6/85 1.2 47.4 168.9 50.5 169.1 52.6 166.9 56.3 164.1 60.5 160.9 63.9 158.5/75 1.1 55.8 174.1 59.5 170.4 62.6 166.2 66.1 161.5/85 1.3 70.5 177.7 75.5 174.1 78.6 172.5 80.7 173 83.1 174.6
  /90 1.2 76.8 162.5 78.6 163.5 86 168.8 89.2 170.4 91.3 170.1 95.5 169.6/70 1 97.6 170.6 100.7 168 103.9 165.4 107.6 163.8/80 1.2 106.3 162.5 109.7 161.9 113.4 160.6 117.6 158.8 123.9 156.7
  /85 1.1 102.8 177.7 109.7 169.8 117.6 161.7 123.9 156.8/75 1.4 116.5 177.2 118.6 175.4 123.6 172.7/35 .8 114.9 171.7 119.2 168.3 127.1 162.2`)
// How far down that band hangs.
const BAND=[[0,155],[5,156.7],[12,160],[17,163],[21.5,167],[27,163],[32.1,157.8],[34.2,160.9],[41.6,165.1],[50.5,168.6],[56.3,163.6],[63.9,158.3],[70,160],[77,162.2],[82.8,166.4],[89.2,170],[95,169],[106.3,162],[113.4,160.2],[123.9,156.5],[141,158]]
const DUSKY=leaves(`26 108.7 272.3 112.4 273.2 120.5 273.2 127.4 270.9 128.7 268.2 123.3 268.6 116.9 269.5/24 96 260 105.5 260 101.5 253.2 99.2 250.9 96 253.2 91.5 254.1/27 115.1 249.5 125.1 250.9 136 253.2 131.5 248.6 124.2 245 117.8 246.8
  /20 123.3 222.3 129.6 226.8 126.5 220.9 120.5 219.5/38 28.7 266.8 30.1 273.2 36.9 279.5 41.9 279.5 32.4 267.7/22 92.4 253.6 99.2 251.4 96 241.4 90.1 229.5 86.9 230.9 89.6 241.4/20 99.2 233.2 105.5 231.4 107.8 221.4 96 222.3
  /24 128.7 243 136 246 136 240 131 236.5/20 43.5 205.5 50 204 47 197 40 199/22 71 209 77 213 83 213 78 205/18 112 199.5 122 202.5 119 196 113 195`)
const PLEATS=leaves(`42 1.1 56.5 239.5 57.4 230.5 57.3 222/36 1.1 56 238 54.2 229.5 52.8 223.2/34 1 61.9 238.6 63.3 226.8 61.9 217.3/26 .9 63.7 239.5 65.5 234.1 69 231/38 1.2 69.6 239.5 70.5 230.5 72.4 221.4/30 1 72.4 237 71.8 230 72.4 222
  /28 1 76 234.1 75.5 226.8 76 222/32 1 67 214 69.5 219 72 226/40 1.3 91.9 253.2 88.7 240.5 87.5 234/44 1.4 94.2 250.9 91.5 236.8 90 231/40 1.2 96 250.5 93.3 235.5 91.5 230/36 1.2 97.8 249.5 94.2 235 92 229
  /42 1.3 99.6 250 97.8 241.4 96 230/34 1 100.5 248.6 99.2 239.5 96.9 228.6/46 1.3 100.5 232.3 103.3 226.8 106.9 220.5/42 1.2 99.6 230.5 105.1 219.5/38 1.1 102.4 230.5 106 225 107.8 219.5/40 1.2 96.9 228.6 101 223.2 106 219.1
  /32 .8 106.9 259.5 109.6 248.6 110.1 230.5 109.6 220/30 .8 114.6 250.5 113.7 239.5 112.4 220/28 .8 121.5 241.4 119 229 113 219.5/30 .9 123.3 245.9 116 234.1/30 .9 118.7 225.9 114 219/26 .8 131 231 122 224 115 220
  /34 1.6 30 202.5 38 201.5 46 202 52.5 203/30 1 47 199.5 50 206 52 212/34 1.3 72.4 255 76 251.4/36 1.4 74.2 248.6 81.5 243.2/30 1.1 78 262 77.5 268.5 81 271/80 1 79.5 266.5 82 261.5 84.5 262.5/70 .9 117 267.3 128.7 267.3 120.5 262.3
  /26 1 44 187.5 50 183.5 57 182.5/34 1 75 183 77 188 82 194/28 .9 86 183 92 190 99 197/30 1 106 184 110 189 116 192/26 .9 58 211 66 209.5 76 211`)
// The film behind the other three legs, each leaf with its brightness: on the left
// and behind the engine after 5927 and 5929, on the right after 5922. First the wide
// dull amber leaves, then the copper ones, then thin folds with their width.
const AMBER=[,leaves(`55 16.7 260.6 22.2 265.2 32.8 265.6 44.4 259.4 51.1 256.7 41.1 256.1 30 258.3/55 31.1 272.2 46.7 272.2 56.7 267.8 61.7 260 60 258.3 50 261.7 38.9 268.9
  /60 68.3 265.6 72.2 271.1 82.2 275.6 86.7 270.6 102.2 266.7 118.9 262.8 130 258.3 111.1 257.8 95.6 257.2 77.8 260.6 69.4 261.7/45 62.2 258.9 66.7 258.3 73.3 255.6 71.1 254.1 65.6 256.1
  /30 91.1 286.1 112.2 288.3 113.3 280.6 100 276.7 92.2 282.8/45 111.1 213.9 120 221.7 132.2 209.4 117.8 208.9/28 96.7 223.9 115.6 230.6 117.8 221.7 106.7 215 97.8 218.3/35 20 206.1 26.7 205 36.7 196.7 34.4 196.1 22.2 201.7
  /55 130.6 253.9 135 252.2 135 237.2 131.1 240.6/34 47.8 186.7 71.1 185.6 97.8 179.4 100 170.6 77.8 166.1 55.6 169.4 33.3 175 31.1 179.4`),
  leaves(`48 32.2 268.3 46.7 268.3 53.3 265 58.9 260.6 52.2 255 42.2 255 33.3 259.4/34 42.2 271.1 55.6 272.8 76.7 282.8 77.8 281.1 65.6 271.1 54.4 265.6/36 71.1 265 80 272.8 86.7 285 92.2 282.8 97.8 271.7 100 267.2 97.8 258.3 77.8 259.4 70 262.8
  /80 105.6 240.6 117.8 253.9 125.6 258.3 132.2 250.6 132.2 232.8 128.9 217.2 123.3 209.4 117.8 217.2 111.1 227.2/28 103.3 227.2 108.9 230.6 115.6 219.4 111.1 213.9 104.4 219.4/60 28.9 255 33.3 253.9 32.2 241.7 29.4 241.7
  /62 36.7 248.3 41.1 250.6 40 232.8 34.4 217.2 30 212.8 34.4 228.3/35 42.2 183.9 57.8 196.1 71.1 201.7 68.9 192.8 62.2 182.8 53.3 179.4/42 82.2 178.3 95.6 180 108.9 177.2 120 175.6 100 175
  /80 18.9 278.3 21.1 280 21.1 273.9 16.7 261.7 11.1 258.3 14.4 270`),
  leaves(`80 57.1 260 62.1 262.5 70 266.8 80 268.8 85.7 268.6 93.6 269.8 90.7 266.4 85.7 261.4 80 252.9 77.5 254.5 73.6 254.9 65 253.7 63.6 255.7 61.4 257.5 50 255 50 256.4 56.4 258.6
  /72 36.1 250.7 37.1 254.3 37.9 261.8 41.4 261.8 45.7 255 50 255.7 42.1 253.6/76 41.8 262.5 54.3 265.4 57.1 264.6 57.1 261.8 52.9 260 49.3 258.6 46.4 255.7 47.9 259.3 43.6 261.8
  /76 7.1 243.6 10.7 247.9 13.6 251.4 22.9 254.5 23.6 253.2 17.9 250 12.1 247.1/66 8.6 222 12.9 222 18.6 219.9 22.1 217 25 212.7 21.4 214.1 16.4 216.3 12.1 219.1/72 7.5 195.6 8.9 198.8 20.7 200 15.7 197 10 194.6
  /55 26 255 31.4 257.1 32.1 265 33.2 265.7 32.5 255.7/55 4.6 212.7 10 213.4 10.7 212.4 5.7 211.6/58 43.6 187.4 50 185.6 50 178.4 45.7 172 42.1 171.3 38.6 179.9 38.9 182
  /50 50 175.6 57.1 182 62.9 188.4 70 194.9 80 199.1 80 197 68.6 190.6 60.7 181.3 56.4 174.9 45.7 171.3/54 57.1 174.1 60.7 180.6 67.1 189.1 70 187.7 74.3 183.4 80 185.6 85.7 186.3 85 179.9 80 175.6 64.3 173.4
  /30 51.1 179.9 52.9 184.9 55.7 193.4 59.3 199.9 57.1 193.4 54.3 184.9/30 40.4 279.3 42.1 279.3 42.1 272.9 40.7 274.6`)]
const COPPER=[,leaves(`100 37.8 196.7 43.3 197.2 52.2 191.1 42.2 192.2/75 27.8 185.6 33.3 187.2 43.3 183.3 30 183.9/38 83.3 243.9 88.3 246.1 86.7 237.2 83.3 230.6 81.7 237.2/42 79.4 222.8 84.4 218.3 92.2 222.8 88.9 215 82.2 212.8 77.8 217.2
  /38 108.9 246.1 112.2 246.1 112.2 237.2 108.3 236.1/42 95 217.2 97.8 218.3 100.6 208.9 96.1 209.4/45 120.6 250.6 124.4 250.6 123.3 246.1 121.1 247.2`),
  leaves(`50 12.2 248.3 22.2 255 31.1 253.9 30 232.8 33.3 217.2 26.7 212.8 14.4 219.4 11.1 232.8/40 41.1 250.6 44.4 239.4 48.9 232.8 44.4 223.9 37.8 213.9 41.1 232.8
  /55 53.9 258.3 62.2 262.8 68.9 259.4 66.7 256.1 62.2 253.9 65.6 246.1 60 248.3 56.7 252.8/80 71.1 195 81.1 209.4 85.6 206.1 80 198.3 73.3 195/60 81.1 218.3 86.7 223.9 93.3 220.6 94.4 212.8 83.3 212.8
  /40 90 198.3 97.8 199.4 104.4 189.4 95.6 186.1 87.8 191.7/45 105.6 187.2 111.1 190.6 116.7 183.9 108.9 182.8/90 27.8 268.3 32.2 273.9 33.3 271.1 30 267.2/30 14 210 25 211 38 205 30 196 16 198/34 72 178 80 172 76 166 66 168
  /32 100 171 116 173 120 164 104 162/36 36 182 46 176 40 168 28 172`),
  leaves(`42 27.5 276.4 32.5 273.6 32.9 262.9 30 258.6 25.7 255 26.4 268.6/65 34.3 272.9 41.4 272.9 41.4 269.3 40 262.5 37.9 261.8 35.7 266.4 34.3 270/75 35.7 228.6 40 229.3 44.3 227.9 47.5 225.4 45.7 222.1 42.9 218.6 40 219.3 37.1 222.9
  /95 46.4 238.6 49.6 239.6 49.3 234.3 47.9 227.9 46.8 232.9/60 15 214.1 19.3 213.4 22.1 212 24.6 209.9 21.4 208.8 18.6 210.6 16.1 212/45 14.6 206.6 17.1 207.7 19.3 204.9 22.9 208.1 20 200.6 15.7 202.7
  /50 5.4 200.6 7.9 203.1 10.7 201.3 6.8 199.9/80 4.3 193.8 6.4 193.4 7.9 191.3 5 192.4/70 80.7 219.9 83.2 219.9 84.6 215.2 84.6 207.7 78.2 209.9 79.3 213.4/36 72.9 216.3 77.5 211.3 70.7 212/30 87.9 214.9 91.4 215.2 91.1 211.6 85.7 212
  /70 82.1 193.4 88.2 198.4 87.9 192 85 190.6/50 34.3 166.3 36.4 168.1 39.3 162.7 37.1 160.9 34.6 161.3/45 21.8 169.1 26.4 169.1 24.6 166.6 22.9 167.4/45 60.7 162 68.6 162.7 74.3 165.6 71.4 163.1 67.9 161.6
  /30 70 169.5 76 169 79 165 72 166.5`)]
const LINES=[,leaves(`35 1.2 70.6 237.2 68.3 223.9/30 1.2 73.3 236.1 73.9 222.8/38 1.3 78.3 240.6 76.7 228.3 77.8 218.3/38 1.4 88.9 229.4 87.8 221.7 85.6 215/42 1.6 93.3 222.8 87.8 213.9/42 1.2 95.6 218.3 100 208.9/32 1.6 96.7 202.8 111.1 202.2
  /40 1 105.6 258.9 122.2 261.7 130 261.1/25 1.4 11.1 199.4 27.8 188.3/30 1 111 214 117 220 120 222/28 1.2 98 250 98.5 238 97 226/26 1.2 102 252 104 238 102 226/30 1.4 60 184 74 181 88 176`),
  leaves(`40 2 55.6 248.3 55.6 232.8/45 2.4 66.7 248.3 65.6 239.4/45 2.2 67.2 178.3 82.2 193.9 92.2 204.4 103.3 213.3/55 1.8 81.7 163.9 98.9 173.3/35 1.6 101.1 206.1 111.1 188.3/50 1.4 14 233 20 230 24 226/42 1.2 16 243 22 241 27 243
  /40 1.2 13 226 20 220 29 216/60 1.2 50 180 56 183 64 181/70 1.4 36 157 44 155 54 156/40 1.6 118 244 122 232 121 218`),
  leaves(`90 .8 26.8 270 25.7 255.7/90 1 26.1 254.6 28.6 255 31.4 253.9 35.7 250.7/90 1 41.4 272.9 40 262.5/80 1.2 26.1 250 27.9 241.4 28.9 232.9 29.3 230.7 27.5 220/95 1.1 6.4 225.7 12.1 227.1 17.5 226.8 21.1 222.5
  /80 .9 5.7 222.9 12.9 223.9 20.7 222.5/52 .9 6.1 215.6 10.7 215.9 16.4 214.9 20.7 212.7/45 1.8 10.7 212.4 15 207.7 16.1 204.1 20 200.6/45 .9 10 193.1 19.3 198.4/72 1.2 5 189.1 7.9 185.6 10.7 182.7/80 1.6 6.4 190.6 12.1 186.3
  /40 .9 19.3 209.1 28.6 207.7 34.3 207.4/75 1.8 36.4 217.7 40 214.1/40 1.1 60.7 199.9 67.1 196.3 70 194.9/35 2 37.9 169.1 44.3 161.3/45 1 52.1 162.4 60.7 162.7 67.1 167/40 1.2 51.4 168.8 57.9 169.9
  /55 .7 5.4 275.7 10.7 277.1 13.6 276.1 10.7 273.6 6.1 274.6/75 1.4 15.4 267.9 17.9 275/70 1 20 267.9 21.4 274.3/30 1.1 15.4 278.2 22.1 287.9/40 2 4.6 247.9 10.7 250/40 1.1 5.4 252.5 8.9 263.6/40 1.2 12.9 250.7 19.3 262.1
  /35 1.1 45.7 274.3 54.3 278.6 61.4 280 66.4 280.1/40 1 7.1 240 7.5 234.3 6.8 227.9/45 1 22.9 208.1 25.7 215.6/35 1 32 247 33.5 236 34 222/30 1 30.5 245 31.5 232 31 217`)]
// The bay of the right leg once more, as it shines from farther away (5872, 5915):
// there the film looks as it does in 5922 only from close by, against the sky.
const FAR=[leaves(`56 27 279 33 279 37 274 42 267 52 263 47 255 42 254 36 258 30 257.5 25 256 10 246 16 253 22 260 26 270/60 30 193 42 192 52 198 63 202 72 200 80 203 88 201 94 193 100 182 101 172 90 170 80 172 68 171 58 172 48 172 40 172 30 179
  /46 38 214 45 220 52 224 55 216 52 210 44 206 40 207/48 42 277 55 281 71 284 64 277 57 268 50 268/58 87 262 99 259.5 100 254 92 250 87 255/46 72 214 80 222 80 230 74 236 70 226/100 55 262.5 62 268 70 271 66 266 58 262
  /96 57 259.5 66 262 72 268 80 269 76 263 70 257.5 66 257.5/100 80 262 84 270 88 271.5 87 267 82 259.5/88 87 266 90 269 92 267 90 262 86.5 262/95 67 250 70 248 71 240 69.5 237 67 242/95 73 253 76 251 76.5 242 73 232 72 233 74.5 243
  /92 41 192 46 186 49 180 48.5 174.5 47 175 45 180 42 187/90 46 187 53 184 51 183 47 185/90 63 190 64 191 65.5 186 62 181 60 181 61.5 186`),
  leaves(`88 80 249 86 248 87 240 86.5 231 84.5 230.5 83.5 238 80.5 244/76 97 270 101 270 108 259 117 247 124 236 119 235 112 244 103 257/96 124 236 130 226 135 220 134 216.5 130 221 122 231 119 235
  /100 108.5 287 111 287.5 117 277 122 270 128 261 127 258.5 122 264 115 273/80 115 268 118 264 124 256 128 247 131 238 130 234 126 242 121 253 116 262/90 116 235 121 228 126 221 127.5 218.5 124.5 217.5 119 226
  /95 102 255 104 251 107.5 239 106 234.5 104 236 103 245/86 94 233 96 233 99 224 103 215.5 101 213.5 96 222 94.5 228/54 98 230 104 233 111 215 116 205 112 203 104 212/60 110 288 120 289 130 288 135 290 130 284 118 285.5
  /52 117 281 125 281 132 278 125 277.5/60 133 249 137 255 140 258 140 253 135 247.5/50 119 202 122 203 129 194 132 190 130 190 124 196/60 124 187 129 186.5 134 186 134 184 125 184
  /68 32 170 36 172 39 166 41 160 40 153 36 153 33 157 34 163/62 75 160 82 165 90 169 96 169 88 163 80 158/46 104 169 110 167 118 160 117 158.5 108 162/72 11 226 17 224 24 228.5 23 222 17 220 11 221/34 28 257 30 256 34 240 34 230 31 240
  /60 63 250 66 253 69 251 70 243 68 238 66 246/68 55 236 58.5 239 60 236 57 231 53 226 53 230/60 36 196 50 202 57 204 56 202 47 198 38 194/76 66 202 72 208 78 212 79 208 72 200/48 55 206 68 210 82 216 82 213 70 207
  /72 33 163 36 170 39.5 174 38 167 35 160.5/34 62 160 70 170 80 171 88 166 78 162/40 3 176 9 190 11 184 8 172`)]
// The wall with the flag, after 5872: leaves with their brightness, and thin folds.
const FLAGGED=leaves(`96 7 276 10 269 14 259 18 250 20.5 244 21.5 241 25 240.5 30 240.5 26.5 247 23 253 20 260 16 267 12 273 9 276.5/74 21.5 240 30.5 239.5 32 236 40 230 47 226 45 222 25 221 26 227 22.5 228 22 234
  /88 15 281 20.5 284.5 21.5 280 22 272 26 265 33 254 40 243 46 234 51 226 46 231 42 238 37 246 32 253 26 261 21 268 17 274
  /58 20.5 284.5 22.5 285 25 276 27.5 268 33 259 40 249 45 240 50 231 50 228 46 234 40 243 33 254 26 265 22 272 21.5 280/98 22.5 285 25 285.5 26.5 284 28 279 30 273 33 267 37 260 42 252 44 250 42 247 40 249 33 259 27.5 268 25 276
  /76 44 250 48 249.5 50 246 55 245 52 242 50 238.5 53 237 54.5 240 57 236 58.5 230 56 226 51 226 50 231 45 240 42 247/84 2 283.5 10 283.5 11.5 287 10.5 293 8.5 297.5 5.5 298 4 294 3 288/58 11.5 287 15 286 13 292 10.5 297 10.5 293
  /60 -2 306 3 306.5 5 305 3 303.5 -2 303.5/68 -2 295 0 296 1 291 -1 286 -2 286/58 6 309 10 308 11 303 8.5 303/62 12 300 14 299.5 20 290 20.5 287.5 18.5 287.5 15.5 293/68 15 304 18 305 22 298 27 292 29 290.5 26.5 290 21 295 17 301
  /58 18 305 23 306.5 27 305 29 300 31 296 32 293 29 295 25 298 22 300/56 29 287.5 32.5 288 35 284 34.5 280 39 275 42 270 45.5 267 45 265.5 43 266.5 38.5 272 34 279 32 285
  /75 -1 244 3 244.5 5 244 7 239.5 8.5 237 11.5 235.5 10 233.5 6.5 233 4.5 237 2 241/72 -2 234.5 0 234 3.5 231 2 230 -2 230.5/70 5 223.5 8 228 11 232 12 226 11 221 5 221/90 11 232 14 232 16.5 228 19.5 224 21 221 11 221 12 226
  /66 15 246.5 16.5 247.5 19 244 20.5 241.5 19 241/88 95 255.5 110 256 119 255.5 117.5 251 107 250 98 249.5 95 250/66 107 250 117.5 251 118.5 246 115 244 112 247 107 248.5
  /82 119.5 253 123 254.5 132 252.5 132.5 250 125.5 249 125.5 230 122.5 229.5 119 231.5 119.5 240/100 125.5 249 131 248 130.5 245 131 238 130 231 127 228.5 125.5 230/100 141 250 142 255 145 261 147 260 147.5 256 147 250
  /70 141 250 147 250 145 246 141 242 137 239 134 238.5 132 241 133.5 245 137 249/52 145 261 148 266 151 270 152 269 149 262 147.5 258/66 133 234.5 140 232.5 144 234.5 147.5 238.5 142 239 137 236.5
  /60 157 270 158 264 159 256 160 254.5 162.5 255 163 262 164 270 160 271.5/18 100 270 120 270 142 270 140 262 128 257 102 257/34 128 260 131 257 141 268 137 269.5/60 166 303 170 306 173 304 173 300 170 295 169 288 166.5 288 165.5 295
  /58 170 286 174 295 176 300 178 298 176.5 292 177 284 173 283.5/72 177 300 180 303 183 303 183 286 180 288 178.5 293/90 183 303 185 303 190 299 192 294 193.5 287 192 283.5 190 282 188 285 183 286
  /58 165 282 170 283 170.5 278 169 271 166.5 267 164.5 268 165 275/70 172 275 175.5 279 179 277 179 274 175.5 270.5 172.5 269/56 191 277 192.5 276.5 195 270 197.5 264 196.5 262 194 265 192 271
  /84 180 260 183 263 185.5 261 189 256.5 191 256 190.5 254 188.5 253.5 185.5 256.5 183.5 256 180 249 176.5 242 174.5 238 173 240 176 247 179 255/62 173 240 174.5 238 172 231 170 226 168.5 225 170.5 232
  /74 165.5 232.5 167 232 169 237 173 239.5 172.5 240.5 169 240 167 237/66 187.5 232 190 235.5 192.5 235 193 231.5 190.5 230/90 185.5 215 187.5 214.5 193 219 195 222 196 228 193 229 189.5 225 186 220
  /72 185.5 212.5 188.5 215 192.5 216 193.5 214 192 211 189 211/82 172 201 173.5 200 175 201.5 177.5 205.5 179.5 209 179 211.5 176.5 211 174 207/95 171 212.5 172 211 174 212 173.5 214 172 214
  /76 169 194 170.5 192.5 172.5 194 172 196.5 170 196.5/58 168 166 170 166 176 177 181 183 185 187 189 190 195 192 195.5 193.5 193 193.5 187 190 182 186 176 180 172 174/76 180 183 183 187 186 194.5 185.5 196 183.5 195 181.5 191 180 187
  /46 186 195.5 192 201 195 205 195.5 203 191 197 187 193/46 168 183 169 187 174 190 178 194 177 191 173 186 170 182/44 161 184 165 185 166 195 166 205 167 213 170 220 169 221 165 216 162 209 160.5 200 160 190
  /50 157.5 205 158 212 158.5 221 160 221 160.5 210 160 203/36 150 220 151.5 229 155 230 155.5 220 154 215 152 214/60 155.5 194 156 199 157.5 199.5 157 196 155 193 152.5 189 152 190
  /82 130 199 133 198 135.5 195 137 192 136 191.5 133.5 193.5 131.5 196/70 128 185.5 130 188 135 189.5 135.5 188.5 132 187.5 130 185/84 136 182 138 181 139.5 185 139.5 190 137 186 135.5 184
  /58 133.5 205 134.5 210 135.5 211 137.5 208 137.5 204 136 203.5/34 131 210 130.5 220 134 221 135 214 134 210/40 120 210 121 208 124 199 126.5 194 125 194 122.5 198 119.5 207
  /78 6 183 14 184 20 182 25 177 26.5 175 24 175 20 177.5 16 180.5 10 181.5/88 10 176.5 13 176.5 20 174.5 24 173.5 25.5 172 23.5 170.5 17 172 12 174
  /72 24.5 180 28 181.5 34 181.5 45 181 55 181 57.5 178 55 177 52 173 47 171.5 39 173 32 175.5/98 52 173 55 177 57.5 178 58.5 176 56.5 171 54 170 47 171.5/70 1.5 180 3 184 4.5 182 5 179 3.5 178.5
  /78 5.5 166 8 168 12.5 168 14.5 163 16 157 15.5 154 13 155 10 160/66 13 168 18 167 25 162.5 24 160 22 157 18 155.5 16 160/60 25 164 32 162.5 39 160 42 157 42.5 155 38 154.5 34 156.5 30 160/44 23 159 30 159.5 35 155.5 30 154 24 155
  /70 60 180 62 184 66 184 69 183.5 71.5 178 72 173 69 171.5 66.5 173 66 177 64 179/74 -2 169 0 168 2 163 0 161 -2 163/50 63 204 66 203.5 68 201.5 66.5 200 64 202`)
const FLAGLINES=leaves(`100 1 7.5 276 13 262 18.5 249 21.5 241/100 1.1 23.5 285 26.5 274 31 264 38 254/92 .9 15.5 280 20 270 27 260.5 34 250 41 239.5 47 230/100 2 31 233 31.3 221/14 .8 17 260 20 252 23.5 244/30 .9 26 272 32 261.5 39 251 44 242
  /60 .9 134.5 253 142 260/34 1 153 265 155 257 156 250 157 240/48 1.5 166 260 165.5 250 163 238 160 220/50 1.2 169 260 166 248/46 1.3 162 242 161 230 159.5 222/50 .9 95 268 101 270 108 270.5/90 .9 2.5 284 4 293 6 298
  /80 .8 178 300 179 290 181 287/92 .9 187 302 188.5 292 188 286/95 .8 186 215 190 220 195 228/80 .8 12.5 184 20 181.5 26 176/85 .8 6 166 11 160 14.5 154.5/60 .8 14 168 18 160 20.5 156/40 1 149 240 147 228 148 216 150 204
  /36 1 142 236 141 222 143 208/44 1.1 118 246 117 236 119 226/70 .7 137 192 133.5 197/80 .8 170 167 177 178.5 187 189 195 193`)
// The same wall as it shines toward the ladder, after 5862.
const ASIDE=leaves(`111 213.5 117 213 121 210 118 207.5 115 209.5/170.5 186.5 174 191 179 197.5 185.5 198.5 185.5 192.5 178 188/178 200.5 180 203 185.5 203 185.5 200.5/131 270 135 268 140 264 147 259 146 257 140 259 136 263
  /157 269 163 270 170 268 178 262 180 261 168 264.5 162 266/183 263 184.5 268 186 280 188 280 187 265/183 286 184 295 188 293 188 284.5/138 228 141 227.5 147 222 148 219.5 142 222.5/117 236.5 123 234.5 127 232.5 121 233
  /111 220 118 218 130 213.5 120 215`)
// Between the leaves the film was gathered like cloth. Each row is one gather, as
// [width, height, x, y, x, y ...] along its crest: the bay of the left leg and the
// one behind the engine after 5927, 5929 and 5931, that of the right leg after 5915
// and 5922, and the corner behind the table after 5872.
const GATHERS=[,leaves(`5 3 83 244 86 234 84 222/6 4 88 252 90 240 92 226/5 3 104 254 106 242 104 228/6 4 126 254 127 240 124 226/6 4 134 250 133 234 130 218/7 4 88 224 92 216 98 208/7 3 104 222 110 214 118 209/6 3 126 222 130 212 136 206
  /8 3 104 288 108 276 112 264/6 3 122 290 124 276 122 262/6 3 134 286 132 272 134 258/4 3 8 231 20 225 34 219/6 4 38 199 46 195 56 191/6 3 96 188 110 180 128 167/5 3 66 236 70 226 76 214`),
  leaves(`14 4 30 264 33 245 34 225 28 205/9 3 42 258 43 240 42 222/7 4 86 226 93 221 100 214/6 4 82 214 90 211 97 207/5 3 84 208 80 198 76 188/7 4 132 252 130 238 131 222/7 4 138 232 134 216 132 200/6 4 137 196 134 184 130 174
  /6 4 136 268 134 258 135 246/6 8 121 262 123 240 125 212 124 183/5 9 133 270 134 244 136 214 135 181/8 3 40 186 44 176 46 164/5 3 75 186 84 194 92 203/6 3 10 246 8 228 9 210`),
  leaves(`7 5 10 227 14 238 19 247/6 5 19 247 23 237 25 224 27 213/5 4 27 253 28.5 238 30 226 31 212/9 6 35 253 36 240 38 229 43 221 49 216/5 4 38 232 41 223 43 215/3.5 3 47 241 47.5 234 47 226/5 3 62 251 65 239 61 222/6 4 70 253 74 240 72 226
  /5 3 118 215 121 200 122 184`),
  leaves(`9 5 78 229 77 211 80 193 78 178/8 4 87 206 89 195 90 181/7 4 117 228 121 209 125 192/6 4 130 234 134 214 138 202 140 188/9 5 161 273 156 250 152 230 150 206 150 181/8 4 172 271 168 247 163 223 160 201 158 181/5 3 168 292 167 278 164 262
  /5 3 184 264 177 245 171 227 166 207/5 3 186 237 190 225 186 213/6 3 186 215 178 203 173 195/5 3 196 207 186 197 175 183/5 3 191 199 180 185 169 167/5 3 196 191 186 181 176 169/6 3 140 268 134 256 131 244/5 3 148 262 144 250 141 238`)]
// Thin bright folds, as [width, corner, corner ...], and shapes that stay dim.
const FOLDS=leaves(`1 68 181 78 189.5 84 190 91 192 98 197 102.5 199.5/1.3 91 181 102 197.5/1 90 180.5 99 185 108 187/1.2 39 194 47 196 55 196/1.4 45 192.5 55 185.5/1.2 37.5 219.5 40 224.5 44 226/1.4 44.5 262 52.5 266/1 126 289.5 136 280
  /1 128 289 134.5 280.5/1.2 133 271 138 278/1.2 65.5 190 68 181/1 43 188 58 181`)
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
  g.fillStyle=ink(.017,.022,.07);g.fillRect(x,y,W*.4,bar*7)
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
// What is engraved on the plaque, set out as in 5899. Names nobody could read at this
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
// until it is done. The last value is the part.
export function* steps({T,matter,patch:light,quality,renderer,ground,regolith,group,foil,at,sun,reduced}){
  const low=quality==='low',fine=low?.32:quality==='high'?1.5:.94
  // On a small computer coverings that look alike are drawn as one.
  const same=low?{tape:'kapton_amber',pad_gold:'film',inconel_dark:'inconel_black',strut_sleeve_grey:'inconel_black',panel_lavender:'blanket_grey_q2',blanket_grey_q3:'blanket_grey_q2',rack:'aluminium_grey',crushed_film:'kapton_copper',satin:'ladder',sack:'inconel_black',panel_pale:'aluminium_grey',steel:'aluminium_grey',case:'rack',rail:'aluminium_grey'}:{}
  const still=workshop(T,fine,same),{skin,cloth,line,wind,turned,cord,quad,facets,box,rod,beam,pebble,knots,face}=still
  // Where a place of this frame lies on the site, and how high the ground is there.
  const o=at(0,0,0),ex=at(1,0,0).sub(o),ey=at(0,1,0).sub(o),ez=at(0,0,1).sub(o)
  const high=(x,z)=>(ground.height(o.x+ex.x*x+ez.x*z,o.z+ex.z*x+ez.z*z)-o.y-ex.y*x-ez.y*z)/ey.y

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
  // A leaf with an outline from the tables above. How it leans decides what it
  // mirrors: upright the black sky, a few degrees forward the lit plain beyond the
  // shadow of the lander, more than that the shadow itself. 'lean' is that slope at
  // y 1.8 and 'more' what each metre of height adds: with these numbers the leaves
  // of the forward face shine from all three places where they were photographed.
  // Creases break a large leaf into pieces of at most 'crack' square metres. All of
  // them stay in one sheet, but each looks another way and is lit a little differently.
  const RIM={kapton_amber:'film',kapton_copper:'kapton_amber'}
  function leaf(name,k,q,seed,{lean=.036,more=.112,turn=.05,off=.02,curl=0,aside=0,from,over,dull=1,bent=1,line=!low,edges=RIM[name]??name,fade=1,crack=9,toned=false}={}){
    const p=on(k),c=[],size=c=>{let a=0;c.forEach(([x,y],i)=>{const [u,v]=c[(i+1)%c.length];a+=x*v-u*y});return a/2},middle=c=>[0,1].map(q=>c.reduce((a,b)=>a+b[q],0)/c.length)
    for(let i=0;i<q.length;i+=toned?3:2)c.push([q[i]/100,q[i+1]/100,toned?q[i+2]/100:1])
    if(size(c)<0)c.reverse()
    // Film has no straight edges. Where there is room for more triangles each one bends.
    if(quality==='high'&&size(c)>.0012){
      const all=c.splice(0),thin=size(all)
      all.forEach((a,i)=>{
        const b=all[(i+1)%all.length],x=b[0]-a[0],y=b[1]-a[1],l=Math.hypot(x,y),m=l>.13?3:l>.045?1:0,h=Math.max(-.35*thin/l,l*(.09*spot(i,seed,409)-.035));c.push(a)
        for(let j=1;j<=m;j++){const t=j/(m+1),g=4*t*(1-t)*h/l*(1+.35*spot(i,j,seed+410));c.push([a[0]+x*t+y*g,a[1]+y*t-x*g,mix(a[2],b[2],t)])}
      })
    }
    const n=c.length,[mx,my]=middle(c),foot=from??Math.min(...c.map(q=>q[1]))
    const s=lean+more*(my-1.8)+(more?.012*spot(seed,1,401):0),w=turn*spot(seed,2,401)+aside,cx=curl*spot(seed,3,401),cy=.3*curl*spot(seed,4,401)
    const way=spot(seed,5,401)*3.1,far=Math.sqrt(size(c))+.01,shade=(x,y)=>mix(1,fade,clamp(.5+.55*(Math.sin(way)*(x-mx)+Math.cos(way)*(y-my))/far,0,1))
    const put=(x,y,t=1,d=0)=>[...p(x,y,d+off+s*(y-foot)+w*(x-mx)+Math.abs(w)*.08+(over?over(x,y):0)),x,y,Math.min(1,dull*t*shade(x,y)*(.78+.22*clamp((y-foot)/.05,0,1)))]
    const face=(q,h,g=h*.3)=>{const x=cx*(q[3]-mx)-w+h,y=cy*(q[4]-my)-s+g;return unit([p.right[0]*x+p.out[0],y,p.right[2]*x+p.out[2]])}
    const parts=[c],bright=[]
    for(let k=0;k<parts.length&&parts.length<14;k++)while(size(parts[k])>crack&&parts.length<14){
      // Cut it across its longer way, not quite through its middle.
      const c=parts[k],r=j=>spot(parts.length,j,seed+405),[x,y]=middle(c),tip=c.reduce((a,b)=>Math.hypot(b[0]-x,b[1]-y)>Math.hypot(a[0]-x,a[1]-y)?b:a),a=Math.atan2(tip[1]-y,tip[0]-x)+.7*r(1),nx=Math.cos(a),ny=Math.sin(a),at=.02*r(2)
      const side=c.map(q=>(q[0]-x)*nx+(q[1]-y)*ny-at),A=[],B=[],cut=[]
      c.forEach((q,i)=>{
        const j=(i+1)%c.length,d=side[i],e=side[j];(d>=0?A:B).push(q)
        if(d>=0!==e>=0){const t=d/(d-e),z=[0,1,2].map(m=>mix(q[m],c[j][m],t));A.push(z);B.push(z);cut.push(z)}
      })
      if(cut.length!==2||size(A)<.0004||size(B)<.0004)break
      parts[k]=A;parts.push(B);if(r(3)>-.2)bright.push(cut)
    }
    parts.forEach((c,k)=>{
      const list=T.ShapeUtils.triangulateShape(c.map(([x,y])=>new T.Vector2(x,y)),[]).flat(),t=parts.length>1?.72+.28*spot(k,seed,406):1,h=.035*bent*(parts.length>1||size(c)>.012?1:0)
      facets(name,c.map(q=>put(q[0],q[1],q[2]*t*(1+.42*spot(q[0]*997|0,q[1]*991|0,seed+411)))),list,(q,j)=>face(q,h*(parts.length>1?spot(k,seed,407):spot(j,seed,402)),h*.6*spot(k,seed,408)),j=>.88+.12*spot(j,seed+k,403))
    })
    // Its upper edges shine, and so do some of the creases.
    const lines=[]
    if(line)for(let i=0;i<n;i++){
      const [ax,ay]=c[i],[bx,by]=c[(i+1)%n],l=Math.hypot(bx-ax,by-ay)
      if(ax-bx>.2*l){const h=.0035*(ax-bx)/l,g=.0035*(by-ay)/l;lines.push([c[i],c[(i+1)%n],[bx+g,by+h,c[(i+1)%n][2]],[ax+g,ay+h,c[i][2]]])}
    }
    for(const [a,b] of bright){const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,g=.0022*(b[1]-a[1])/l,h=.0022*(b[0]-a[0])/l;lines.push([[a[0]-g,a[1]+h,1],[a[0]+g,a[1]-h,1],[b[0]+g*.5,b[1]-h*.5,1],[b[0]-g*.5,b[1]+h*.5,1]])}
    for(const four of lines)facets(edges,four.map(q=>put(q[0],q[1],q[2],.0012)),[0,2,1,0,3,2],q=>face(q,0),()=>1.6)
  }
  // A crease that stands up: a bright line with some bends.
  function fold(name,k,[wide,...q],seed,o){
    const put=(i,d)=>{const j=Math.min(i,q.length-4),x=q[j+2]-q[j],y=q[j+3]-q[j+1],l=Math.hypot(x,y),w=wide/2*d*(i&&i<q.length-2?1:.4);return [q[i]-y/l*w,q[i+1]+x/l*w]}
    for(let i=0;i<q.length-2;i+=2)leaf(name,k,[...put(i,-1),...put(i+2,-1),...put(i+2,1),...put(i,1)],seed,{line:false,...o})
  }
  // A gather: a long soft ridge along a bent line. It stands out most near its upper
  // end and runs out below, so all of it leans over the lit ground. Its flanks are
  // steep, and where one faces the Sun the light runs along it as a thin line.
  function gather(name,k,[wide,tall,...q],seed,{off=.004,dull=1,crisp=.15,over=()=>0}={}){
    const p=on(k),last=q.length/2-1,nv=Math.max(2,Math.round(last*(low?1.4:2.2))),X=k&1?1.985:1.403,down=q.at(-1)<q[1]
    const way=v=>{
      const t=v*last,i=Math.min(last-1,Math.floor(t)),f=t-i,e=[0,0,0,0]
      for(let c=0;c<2;c++){const g=n=>q[Math.max(0,Math.min(last,n))*2+c]/100,a=g(i-1),b=g(i),d=g(i+1),h=g(i+2);e[c]=.5*(2*b+(d-a)*f+(2*a-5*b+4*d-h)*f*f+(3*b-a-3*d+h)*f*f*f);e[c+2]=.5*(d-a+2*(2*a-5*b+4*d-h)*f+3*(3*b-a-3*d+h)*f*f)}
      return e
    }
    skin(name,low?2:4,nv,(u,v,i,j)=>{
      const [x,y,dx,dy]=way(v),l=Math.sqrt(dx*dx+dy*dy)||1,t=down?1-v:v,end=t<.7?Math.pow(t/.7,.85):Math.sqrt(Math.max(0,1-(t-.7)*(t-.7)*10.5)),side=low?i-1:(i-2)/2,crest=1-Math.abs(side),h=crest*(1.9-.9*crest)
      const w=wide/200*(.35+.65*end)*(1+.16*spot(j,1,seed))*side+(i&&i<(low?2:4)?.004*spot(j,2,seed):0)
      return [...p(clamp(x+dy/l*w,.004,X),y-dx/l*w,off+over(x,y)+tall/100*h*end*(1+.22*spot(i,j,seed+1))),dull*(.3+.7*h)]
    },{crisp,wide:wide/100,tall:last*.12,both:false})
  }
  // Below the body a skirt of film turns in. It mirrors the ground close by, and
  // much of that lies in the shadow of the lander. On the side of the table it hung
  // more upright, for in 5872 it shines.
  const skirt=(k,y,seed,back=-.08,dull=.75)=>cloth('crushed_film',wall(k,DOWN,y,SKIRT,BODY),{cell:.17,rise:.1,deep:.016,big:.05,sag:.3,crisp:.4,dark:.25,dull,back,seed})
  // The four walls behind the legs are film. That of the forward face lies quite
  // flat and mirrors the black sky, and on it stand the leaves that shine. On the
  // other three it was gathered, and here and there a large leaf lies flat.
  // In the bay of the right leg the film stands off the wall beside the corner, or
  // the Sun would not reach it there as it does in 5922.
  const swell=(x,y)=>{const a=(x-.24)/.4,b=(y-2.3)/.62,r=a*a+b*b;return r<1?.085*(1-r)*(1-r)*(1+.6*r):0}
  for(const [n,k] of [[0,0],[1,2],[2,4],[3,6]]){
    const over=n===3?swell:undefined,low1=n?HEM:FOLD
    cloth('kapton_copper',wall(k,TAPE,TOP),n?{cell:.1,rise:.13,deep:n===3?.014:.018,big:n===3?.036:.045,sag:.35,crisp:.3,back:n===3?-.075:.04,dark:.25,dull:[,.55,.8,v=>mix(1,.12,smooth(.62,.8,v))][n],seed:11+n*7,shape:over&&((x,y)=>over(x,y+TAPE))}:{cell:.12,rise:.15,deep:.01,big:.022,sag:1.2,crisp:.6,back:.08,dark:.4,dull:.42,seed:11})
    // Below a line of tape hangs a strip of it, one fold beside the other.
    if(n){
      const p=on(k),m=low?14:30
      if(n===3)cloth('kapton_copper',wall(k,low1-.02,TAPE),{cell:.14,rise:.11,deep:.012,big:.02,sag:.3,crisp:.4,back:-.09,dark:.3,dull:.8,seed:27})
      else quad('inconel_black',...wall(k,low1-.02,TAPE))
      skin('crushed_film',m,4,(u,v,i,j)=>{
        const hem=low1+(n===3?.06:-.01)+.07*soft(i*13/m,n,61)+.03*soft(i*30/m,n,62),x=u*1.408+(i&&i<m?.017*spot(i,j,60+n):0),y=mix(hem,TAPE,v)+(j%4?.014*spot(i,j,63):0)
        return [...p(x,y,.014+(1-v)*.012+(j<4?.009*spot(i,j,64+n)+.012*soft(i*14/m,j*.7,67+n):0)),(n===3?.62:.36)+.34*soft(i*12/m,j*.6,65+n)]
      },{crisp:.3,wide:1.41,tall:.24,back:.03})
    }
    else{
      // On the forward face its hem hangs in scallops, and behind it is dark film.
      const p=on(0),hem=x=>{let i=1;while(i<BAND.length-1&&BAND[i][0]<x)i++;const [a,b]=BAND[i-1],[c,d]=BAND[i];return mix(b,d,clamp((x-a)/(c-a),0,1))/100}
      cloth('kapton_copper',wall(0,HEM,TAPE),{cell:.09,rise:.1,deep:.012,big:.02,sag:.6,crisp:.7,back:.06,dark:.2,dull:.3,seed:12})
      skin('kapton_copper',low?12:36,2,(u,v,i,j)=>{const x=u*1.408,m=1-v;return [...p(x,mix(hem(x*100),TAPE,v),.012+m*(.012+.008*spot(i,j,14))),.34+.26*soft(i*.4,j,15)]},{crisp:.6,wide:1.41,tall:.2,back:.12})
    }
    skirt(k,low1,13+n*7,n===3?.5:undefined)
    if(!n){
      const o=t=>({lean:.09,more:0,off:.052,edges:'kapton_copper',crack:.012,fade:.6,dull:Math.abs(t)/100,over:x=>.391*(t<0?1.488-x:x+.08)})
      HANGING.forEach(([t,...q],i)=>leaf('kapton_copper',0,q,i+300,o(t)));if(!low)STRANDS.forEach(([t,...q],i)=>fold('kapton_copper',0,q,i+320,o(t)))
      GOLDEN.forEach((q,i)=>leaf('kapton_amber',0,q,i,{fade:.5,crack:.012}));FOLDS.forEach((q,i)=>fold('kapton_amber',0,q,i+50))
      SALMON.forEach(([t,...q],i)=>leaf('kapton_copper',0,q,i+70,{dull:Math.min(1,t/76),edges:'kapton_copper',fade:.6,off:.03,crack:.012}))
      HEMS.forEach(([t,...q],i)=>fold('kapton_copper',0,q,i+90,{dull:t/100,off:.034}));DUSKY.forEach(([t,...q],i)=>leaf('kapton_amber',0,q,i+240,{dull:t/100,fade:.5,off:.012,crack:.01}));PLEATS.forEach(([t,...q],i)=>fold('kapton_copper',0,q,i+270,{dull:t/100,off:.016}))
    }else{
      GATHERS[n].forEach((q,i)=>low&&i&1||gather('kapton_copper',k,q,n*100+i,{over,dull:n===3?1:.62}))
      const o={lean:n===2?.2:.14,more:.05,turn:.06,over,bent:1.6}
      AMBER[n].forEach(([t,...q],i)=>leaf('kapton_amber',k,q,i+n*150,{...o,off:.03,curl:.4,dull:t/100,line:false,fade:.55,crack:.012,edges:'kapton_amber'}))
      COPPER[n].forEach(([t,...q],i)=>leaf('kapton_copper',k,q,i+n*150+40,{...o,off:.032,curl:.8,dull:t/100,fade:.4,crack:.006,edges:'kapton_copper'}))
      LINES[n].forEach(([t,...q],i)=>fold('kapton_copper',k,q,i+n*150+80,{...o,off:.036,dull:t/100}))
      if(n===3)FAR.forEach((list,m)=>list.forEach(([t,...q],i)=>leaf(m&&t<62?'kapton_copper':'kapton_amber',k,q,i+m*50+900,{lean:.1,more:.03,turn:.05,over,bent:1.2,off:.026,curl:.2,dull:t/62,fade:.6,crack:m?.012:.04,line:!low&&t>70})))
    }
    if(n%2<1)yield
  }
  yield
  // Quad 1: a black panel with rows of rivets. The film of the leg bay runs over
  // its left edge in large sharp folds and ends in a curve.
  cloth('inconel_black',wall(1,HEM,TOP),{cell:.33,rise:.3,deep:.003,sag:0,seed:5})
  cloth('crushed_film',wall(1,DOWN,HEM,SKIRT,BODY),{cell:.09,rise:.08,deep:.018,big:.045,sag:.3,crisp:.45,dark:.15,back:-.08,seed:17,dull:(v,u)=>mix(.2,.62+.34*soft(u*9+v*2,v*1.6,31),smooth(.06,.19,u+.08*v))})
  // The hem of that film is a pale line in 5866.
  beam('panel_pale',[[.55,1.203,1.61],[1.61,1.203,.55]],[[-.003,-.006],[.003,-.006],[.003,.006],[-.003,.006]],[.707,0,.707])
  {
    const p=on(1),reach=y=>{let k=1;while(k<REACH.length-1&&REACH[k][0]<y*100)k++;const [a,b]=REACH[k-1],[c,d]=REACH[k];return Math.max(.004,mix(b,d,clamp((y*100-a)/(c-a),0,1))/100)}
    skin('kapton_copper',knots(.5,.17),knots(1.1,.13),(u,v,i,j)=>{
      const y=mix(1.51,2.61,v),m=Math.min(1,5*Math.min(u,1-u,1-v))
      return [...p(u*reach(y),y,.006+.014*(2.61-y)*m+.004*(spot(i,j,19)+1)*m),.26+.1*soft(i*.8,j*.7,20)]
    },{crisp:.6,wide:.5,tall:1.1,back:.06})
    BESIDE.forEach((q,i)=>leaf('kapton_copper',1,q,i+110,{lean:.21,more:0,turn:0,off:.03,dull:.8,bent:1.4,edges:'kapton_copper',toned:true}));EDGES.forEach(([t,w,from,...q],i)=>fold('kapton_copper',1,[w,...q],i+130,{lean:.21,more:0,turn:0,off:.034,from:from/100,dull:t/100}))
    // The hem of the forward face goes on round the corner as a rolled band. Its front
    // hangs over, or it would mirror the sky.
    skin('kapton_copper',knots(.47,.055),4,(u,v,i,j)=>[...p(.012+u*.47,[1.5,1.545,1.59,1.628,1.638][j]+spot(i,j,28)*(j%4?.007:.003),[.014,.03,.044,.056,.004][j]+(j%4?.009*spot(i,j,29):0)),[.8,.62,.7,.78,.4][j]+.26*spot(i,j,30)],{crisp:.6,wide:.47,tall:.2})
    if(!low)CRESTS.forEach((q,i)=>fold('film',1,q,i+170,{lean:.21,more:0,turn:0,off:.07}))
    const rivet=(x,y,r=.0042+.0014*spot(x*100|0,y*100|0,24))=>quad('aluminium_grey',p(x-r,y-r,.004),p(x+r,y-r,.004),p(x+r,y+r,.004),p(x-r,y+r,.004))
    if(!low){
      for(let y=1.98;y<TOP-.03;y+=.036)if(spot(y*100|0,1,23)>-.5)rivet(.5,y)
      for(let x=.52;x<1.97;x+=.036)if(spot(x*100|0,2,23)>-.5)rivet(x,2.07)
      for(let x=.1;x<1.97;x+=.036)if(spot(x*100|0,3,23)>-.4)rivet(x,3.01)
    }
    for(const [x,y,a,w] of [[.645,1.59,.1,.19],[1.33,1.68,.5,.06],[1.3,1.56,-.7,.05],[1.27,2.0,.4,.05],[.24,2.86,-1.1,.07]]){
      const t=a*.01;cloth('kapton_gold',[p(x-w/2,y-.012-t,.012),p(x+w/2,y-.012+t,.012),p(x+w/2,y+.014+t,.012),p(x-w/2,y+.014-t,.012)],{cell:.03,deep:.004,hem:0})
    }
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
    cloth('kapton_copper',[...wall(3,DOWN,FOLD,SKIRT,BODY).slice(0,2),p(1.991,1.4,-.12),p(0,1.4,-.12)],{cell:.1,rise:.1,deep:.034,big:.05,sag:.3,crisp:.7,dark:.14,dull:.4,seed:75})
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
    for(const [a,b,c,d] of [[1.85,2.62,1.98,2.6],[1.84,2.3,1.97,2.33],[1.85,2.28,1.85,2.05],[1.86,1.9,1.98,1.98],[.66,2.425,1.8,2.425],[.66,2.86,1.8,2.86]]){
      const s=p(a,b,.056),e=p(c,d,.056),up=cross(p.out,unit(add(e,s,-1)));cloth('kapton_gold',[add(s,up,-.006),add(e,up,-.006),add(e,up,.006),add(s,up,.006)],{cell:.04,rise:.02,deep:.004,hem:0,seed:a*100|0,both:true})
    }
  }

  // Quad 3: grey blanket like thick paper, in overlapping sheets, set out by 5922.
  {
    const p=on(5),paper={cell:.085,rise:.09,deep:.005,big:.028,sag:.2,crisp:.5}
    // Low down something round pushes the blanket out, two hands deep.
    const dome=(x,y)=>{const a=Math.hypot((x-.93)/.32,(y-1.92)/.31);return a<1?.26*Math.pow(1-a*a,.55):0}
    cloth('blanket_grey_q3',wall(5,HEM-.02,TOP),{...paper,seed:90,shape:(x,y)=>dome(x,y+HEM-.02)})
    skirt(5,HEM,91)
    const over=(a,b,c,d,s,z=.03)=>cloth('blanket_grey_q3',[p(...a,z),p(...b,z),p(...c,z*.6),p(...d,z*.6)],{...paper,seed:s,hem:.05,both:true})
    over([.5,2.487],[1.985,2.4],[1.97,3.25],[.52,3.25],92,.022);over([-.03,2.54],[.465,2.548],[.47,3.22],[-.01,3.22],93,.028);over([.08,1.99],[.295,1.985],[.38,2.27],[-.03,2.262],94,.016)
    // Gold tape along the edges, and short bits of it where a crease was closed.
    const tape=(x0,y0,x1,y1,w,z=.035,s=1)=>{const a=p(x0,y0,z),b=p(x1,y1,z),up=cross(p.out,unit(add(b,a,-1)));cloth('kapton_gold',[add(a,up,-w/2),add(b,up,-w/2),add(b,up,w/2),add(a,up,w/2)],{cell:.03,rise:.02,deep:.004,hem:0,seed:s,both:true})}
    tape(-.012,3.2,-.012,1.5,.03,.02,95);tape(-.03,2.27,.38,2.28,.018,.034,96);tape(.385,2.27,.3,1.985,.016,.034,97);tape(-.02,2.545,.45,2.55,.012,.036,98)
    for(let q=0;q<(low?6:20);q++){
      const x=.08+1.84*(spot(q,1,95)*.5+.5),y=1.65+1.55*(spot(q,2,95)*.5+.5),l=.018+.012*(spot(q,3,95)+1),a=spot(q,5,95)*1.5,z=.018+dome(x,y)+(y>2.5?.03:0)
      tape(x-Math.cos(a)*l,y-Math.sin(a)*l,x+Math.cos(a)*l,y+Math.sin(a)*l,.016,z,q+300)
    }
  }

  // Quad 4: the equipment table folds down out of it. Long folds of gold hang at
  // both upper corners, and crumpled columns stand in the opening.
  {
    const p=on(7)
    cloth('kapton_copper',wall(7,HEM,TOP),{cell:.1,rise:.24,deep:.02,big:.04,sag:.9,crisp:.6,back:.12,dull:.7,seed:101})
    cloth('kapton_amber',patch(7,.68,1.45,1.97,2.72,.016),{cell:.062,rise:.15,deep:.03,big:.04,sag:.35,crisp:.62,dark:.12,dull:.55,seed:108})
    skirt(7,HEM,102,.7,1)
    cloth('inconel_black',patch(7,.46,2.7,1.64,TOP,.03),{cell:.22,deep:.012,big:.03,seed:103,both:true})
    cloth('inconel_black',patch(7,.6,1.62,.75,2.72,.03),{cell:.12,rise:.24,deep:.01,big:.02,seed:110,both:true})
    for(const [a,b,c,d,s] of [[.74,.92,.87,.76,2],[.95,1.27,1.19,.9,3]])cloth('kapton_amber',[p(a,1.45,.03),p(b,1.45,.03),p(c,2.42,.055),p(d,2.47,.055)],{cell:.04,rise:.075,deep:.034,big:.03,sag:.3,crisp:.7,dark:.1,dull:v=>mix(.3,.62,v),seed:105+s})
    cloth('kapton_copper',patch(7,1.24,1.45,1.94,2.02,.02),{cell:.055,rise:.13,deep:.034,big:.03,sag:.3,crisp:.7,dark:.1,seed:109,pick:(u,v,i,j)=>spot(i>>1,j>>1,126)>.2?'inconel_black':'kapton_copper'})
    // Beside them it is gathered in long folds that draw together toward the leg, and
    // a dark board stands before their far end (5862).
    GATHERS[4].forEach((q,i)=>gather(i<4||i>6?'kapton_amber':'kapton_copper',7,q,400+i,{off:i<4?.03:.02,dull:.7}))
    for(const side of [1,-1]){const e=[p(.93,2.73,.01),p(1.07,1.97,.01),p(1.05,1.97,.12),p(.91,2.73,.12)];quad('inconel_black',...(side>0?e:e.reverse()))}
    const o={lean:.1,more:.08,turn:.04,aside:.12,bent:1.6}
    FLAGGED.forEach(([t,...q],i)=>leaf('kapton_amber',7,q,i+700,{...o,off:.035,curl:.3,dull:t/100,fade:.3,crack:.012,line:!low&&t>80}));FLAGLINES.forEach(([t,...q],i)=>fold('kapton_amber',7,q,i+770,{...o,off:.039,dull:t/100}))
    ASIDE.forEach((q,i)=>leaf('kapton_amber',7,q,i+800,{lean:.09,more:.1,turn:.12,off:.03,curl:.6,aside:-.4,dull:.4,bent:2,line:false,fade:.4,crack:.006}))
  }

  yield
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
  // The engine bell, thin and matt. It hangs about three degrees askew on its gimbal,
  // and its rim .59 m above the pads' undersides: fitted to 5866, 5915 and 5927.
  {
    const l=line([0,2,0],[-.066,.592,.01]),bell=[[0,.35],[.3,.424],[.57,.5],[.8,.563],[1.02,.62],[1.2,.67],[1.33,.712],[1.352,.72],[1.354,.752],[1.372,.752],[1.374,.728],[1.41,.75]]
    turned('columbium_bell',l,bell,{sides:low?30:40});turned('columbium_bell',l,[[0,.345],[.3,.419],[.57,.495],[1.02,.615],[1.41,.747]],{sides:low?30:40,inside:true})
    turned('columbium_bell',l,[[1.41,.75],[1.411,.747]],{sides:low?30:40})
  }

  // ---- the four legs ----
  // What hides the ball at the end of a strut: a ring of honeycomb round a cup.
  function pad(k){
    const [aside,rim,z,soil]=FEET[k],up=rim-.208,l=line([aside,.3+up,z],[aside,up,z]),[cs,sn]=[[1,0],[0,1],[-1,0],[0,-1]][k]
    // The ground beside this pad, from its underside up. The soil it pushed aside: the report
    // says where, outboard on the left, inboard on the right, on the crew's left at the back.
    // On two sides scour.js has drawn the soil of the photographs, and only a narrow edge
    // of soil leans against the foot.
    const level=(a,r)=>{const x=aside+Math.sin(a)*r,y=z+Math.cos(a)*r;return high(cs*x+sn*y,cs*y-sn*x)-up}
    const [way,much]=[[0,.012],[0,.03],[-Math.PI/2,.025],[Math.PI,.02]][k],free={2:.83,3:0}[k],own=a=>free===undefined?0:smooth(.7,.9,Math.cos(a-free))
    const lift=a=>Math.max(.017,soil-up-level(a,.5))+much*Math.pow(Math.max(0,Math.cos(a-way)),1.5)
    const lay=(name,from,to,n,rows,bend,o)=>skin(name,n,rows.length-1,(u,v,i,j)=>{
      const a=mix(from,to,u),q=bend(a,rows[j][0],rows[j][1],i,j),t=q[2]??a
      Q[0]=aside+Math.sin(t)*q[0];Q[1]=up+q[1];Q[2]=z+Math.cos(t)*q[0];Q[3]=q[3]??1;return Q
    },{wide:(to-from)*.45,tall:.4,crisp:.7,...o})
    turned('panel_lavender',l,[[.092,.473],[.17,.462],[.24,.43],[.288,.385],[.3,.34],[.3,0]],{sides:34})
    // Inside, foil with creases that run to the middle.
    const n=low?15:Math.round(38*Math.sqrt(fine))
    lay('film',0,Math.PI*2,n,[[.455,.196],[.41,.158],[.35,.12],[.27,.096],[.18,.084],[.06,.078]],(a,r,y,i,j)=>{
      const w=i%n,m=j&&j<5?1:0
      const d=spot(w,j,k+122);return [r+m*spot(w,j,k+121)*.024,y+m*((w&1?.006:-.004)*(1.2-r)+d*.013+soft(w/4,j/2,k+123)*.012),a+m*spot(w,j,k+124)*.11,m?.75+.25*d:1]
    },{ring:true,crisp:.8})
    // Toward the lander a pale blanket covers the rim, in strips held with tape.
    const open=1.72,bn=low?12:30
    lay('panel_lavender',open,Math.PI*2-open,bn,[[.474,.105],[.483,.19],[.477,.214],[.452,.212],[.418,.176],[.375,.138]],(a,r,y,i,j)=>[r+spot(i,j,k+131)*.0035,y+.002+spot(i,j,k+132)*.0035],{crisp:.5})
    for(let q=0;q<5;q++){const a=open+.12+q*.66+spot(q,k,133)*.1,w=.035+.02*spot(q,k,134);lay(q&1?'film':'kapton_amber',a-w,a+w,2,[[.489,.17],[.484,.217],[.452,.217],[.41,.176]],(b,r,y,i,j)=>[r+spot(i,j,q+135)*.003,y+.002],{crisp:.8})}
    // Away from it the foil hangs over the rim in flat faces, almost to the soil. At the
    // rear foot it stands far out on one side (5925, 5927, 5929), and under the ladder it
    // ends a hand above the soil (5869).
    const faces=6,m=low?2:4,step=(open*2+.1)/faces
    lay('film',-open-.05,open+.05,faces*m,[[.45,-.025],[.479,.45],[.489,.184],[.484,.22],[.455,.219],[.41,.172],[.38,.146]],(a,r,y,i,j)=>{
      const q=((i%m)/m-.5)*step,edge=i%m?0:1,fold=j<3?Math.cos(step/2)/Math.cos(i%m?q:step/2)*1.035:1,down=k?level(a,.5)+lift(a):.1,out=k===2&&j<4?[.1,.15,.1,.04][j]*Math.exp(-(((a-1.5)/.6)**2)):0
      return [r*(fold+out)+spot(i,j,k+141)*(j<2?.003:.007),(j?j>1?y:mix(down,.2,y):down+y)+(j?spot(i,j,k+142)*(j<2?.004:.008):spot(i,j,k+143)*.012)-(edge&&j===3?.008:0),a+spot(i,j,k+144)*.02]
    },{crisp:.62})
    turned('lid',line([aside,.15+up,z],[aside,up,z]),[[0,0],[0,.402]],{sides:20})
    // The ring stands upright like a paper frill, with a cup and a dark ball in it.
    const rn=low?12:36
    lay('ladder',0,Math.PI*2,rn,[[.093,.074],[.093,.122],[.084,.122],[.08,.09]],(a,r,y,i,j)=>[r+((i%rn)&1?.0035:-.0035)*(j<2?1:.6),y-(j&&j<3&&(i%rn>>1)%5===2?.011:0)],{ring:true,crisp:.95})
    turned('ladder',l,[[.206,.081],[.212,.052],[.222,.046]],{sides:16,inside:true})
    turned('inconel_black',l,[[.216,.0],[.217,.02],[.222,.047]],{sides:12,inside:false})
    for(const a of [.5,2.5,4.5])rod('panel_pale',[aside+Math.sin(a)*.05,up+.095,z+Math.cos(a)*.05],[aside+Math.sin(a+2)*.012,up+.086,z+Math.cos(a+2)*.012],.0022)
    // It stands highest against the foot and runs out over the ground, the farther the more
    // there is. Its outer edge lies under the ground, or it would show as a step.
    const n2=low?18:quality==='high'?36:31
    lay('soil',0,Math.PI*2,n2,[[.98,-.02],[.8,.0],[.66,.35],[.555,.85],[.5,1],[.44,.7],[.36,-.4]],(a,r,y,i,j)=>{
      const w=i%n2,tall=lift(a),f=own(a),rough=j>0&&j<6?spot(w,j,k+151)*.006+soft(w/3,j/2,k+152)*.007:0,wide=Math.max(0,tall-.04)*[3.5,2.6,1.2,.3,0,0,0][j]*(1-f),q=r+wide+(spot(w,j,k+153)*.03+soft(w/5,1,k+154)*.05)*(1-.7*f)
      return [q,level(a,q)+tall*mix(y,[-1.2,-1,-.1,.7,1,.7,-.4][j],f)+rough*Math.max(.3,y)*(1-.6*f)-(j?0:.012)]
    },{ring:true,crisp:.4})
    for(let q=0;q<(low?7:22);q++){
      const a=way+spot(q,1,k+161)*(q&1?1.2:3),r=.53+.3*Math.abs(spot(q,2,k+161)),d=.007+.017*Math.pow(Math.abs(spot(q,3,k+161)),2),t=1-smooth(.5,.8,r)
      pebble('soil',[aside+Math.sin(a)*r,up+level(a,r)+lift(a)*t*(own(a)>.5?t:1)+d*.4,z+Math.cos(a)*r],d*1.15,q+k*50)
    }
    // A few crumbs that rolled onto the foil. The photographs show hardly any.
    if(!low)for(let q=0;q<14;q++){const a=spot(q,1,k+171)*3.1,r=.3+.13*spot(q,2,k+171);pebble('soil',[aside+Math.sin(a)*r,up+.102+Math.max(0,r-.3)*.45,z+Math.cos(a)*r],.004+.004*Math.abs(spot(q,3,k+171)),q+k*50+30)}
  }
  const strut=k=>{const [x,y,z]=FEET[k];return line([UPPER[k],2.85,2.9],[x,y-.068,z-.06])},shin=strut(0)
  function leg(k){
    face(k)
    const l=k?strut(k):shin,aside=UPPER[k],by=y=>l.on((2.85-y)/(2.85-l.to[1])*l.length)
    pad(k)
    // The strut: a fitting, a cone, a collar, and from there on wound in foil.
    turned('aluminium_grey',l,k===1?[[.04,.02],[.041,.03],[.08,.037],[.225,.081],[.33,.082]]:[[.055,.02],[.056,.03],[.1,.037],[.19,.0655],[.245,.081],[k?.366:.335,.082]],{sides:22})
    if(!low&&!k)turned('inconel_dark',l,[[.186,.064],[.188,.071],[.2,.073],[.202,.068]],{sides:22})
    // The rear cone has a tape round it (5924, 5927), the right one has it lower (5915).
    if(!low&&k>1)turned('tape',l,k>2?[[.284,.0825],[.306,.083]]:[[.164,.0585],[.186,.0655]],{sides:22})
    if(k!==1)turned('aluminium_grey',l,low?[[.364,.0855],[.42,.086]]:[[.364,.08],[.366,.0855],[.38,.0855],[.382,.081],[.39,.081],[.392,.0855],[.42,.086]],{sides:22})
    // Where a rung crosses the foil, the foil was wrapped over the rung as well.
    const over=(s,turn,r,at,far,wide)=>{
      const near=Math.exp(-(((s-at)/.034)**2)),a=Math.abs(turn),c=Math.atan2(wide,far)
      const out=a<c?far/Math.cos(a):mix(Math.hypot(far,wide),r,smooth(c,1.75,a));return Math.max(r,mix(r,out+(r-.094)*.8,near))
    }
    // The two gold sleeves of the other legs are loose bags. They bulge outward and to the
    // sides: from the axis 11 centimetres, the lower one 13 (5850, 5858, 5919, 5925, 5926).
    const bag=s=>!k||s<2?0:s<2.5?.002+.013*smooth(2,2.16,s)+.013*Math.sin(Math.PI*(s-2)/.5):.015+.03*Math.sin(Math.PI*Math.min(1,(s-2.5)/(l.length-2.535)))
    wind(l,k?others(k,l.length,low):LADDER,{around:k?16:low?24:30,coarse:k?2.3:1,seed:k+1,hull:k?(s,turn,r)=>r+bag(s)*(1+Math.cos(turn))/2:(s,turn,r)=>s>1&&s<1.17?over(s,turn,r,1.083,.137,.08):s>1.66&&s<1.83?over(s,turn,r,1.733,.17,.086):r,
      pick:k?null:(s,turn,name)=>name==='satin'&&Math.abs(s-.47-turn*.05)<.013&&Math.abs(turn)<.7?'inconel_black':name})
    turned('film',l,[[l.length-.05,.081],[l.length-.022,.077],[l.length-.012,.06],[l.length-.01,0]],{sides:16})
    // Behind it a flat channel of smooth copper film runs all the way down. At the ladder
    // only its edge looks out beside the two gold sleeves (5918). On the other legs it is
    // the side of the strut that one sees there, with a golden edge (5850, 5858, 5914). It
    // begins right under the cone (5850, 5858, 5862, 5914, 5928).
    const f=k?.036:-.02,e=k?.1:.087,cx=[e,.083,.07,.024,-.024,-.07,-.083,-e],cr=[f,-.08,-.117,-.123,-.123,-.117,-.08,f],rows=knots(2.5,.15)
    skin('kapton_copper',7,rows,(u,v,i,j)=>{
      const s=mix(l.length-.07,!k?.37:k<2?.24:.265,v),n=smooth(1.8,2.05,s),q=Math.min(i,7-i),x=mix(cx[i],k?Math.sign(cx[i])*[k===1&&i>3||k===3&&i<4?.118:.104,.101,.062,.024][q]:cx[i]*.68,n)*(1+.05*soft(j*.7,i,k+181)),r=mix(cr[i],k?[f,-.05,-.09,-.1][q]:Math.min(-.03,cr[i]*.9),n)*(1+.1*soft(j*.8,3,k+182))-(i&&i<7?spot(i,j,k+183)*.004:0)
      return [...l.on(s,x,r),(k?.48:.36)+.14*soft(j*.6,i*.5,k+184)+.26*soft(j*.12,i*1.7,k+185)]
    },{crisp:.42,wide:.4,tall:2.57})
    shreds(l,k)
    // Two struts stiffen it from below, each hidden in a sleeve of film with long
    // creases. Two more come from the deck.
    for(const e of [-1,1]){
      // The sleeve is a blade, thin from the front and a hand and a half deep from
      // the side, as 5922 shows it. At the ladder it is a tube a hand wide. The side of
      // it that looks at the name on the panel mirrors the lit plain (5863, 5866), the rest
      // the shadow and the dark wall. A mirror here knows neither, so that is leaned
      // toward the sky.
      const brace=line([e*.606,1.62,2.092],[aside+e*.045,2.845,2.922],[0,-.57,.82]),deep=k?.75:.45,half=smooth.bind(null,.35,.65),own=k*2+e+60
      wind(brace,[[0,k?'kapton_copper':'crushed_film',k?'pleat':'loose',k?.073:.056,k?.01:.024],[brace.length-.03]],{around:k?20:24,seed:own,oval:[.74,.62],coarse:k?4.4:3.8,grain:k?null:[1.7,.42],
        back:k?0:e<0?.6:u=>u<.12?.4:.6*smooth(.42,.54,u),pick:k?(s,turn,name)=>soft(turn*2+7,s*3,own+50)>.22?'crushed_film':name:undefined,
        // Long creases, some of them dark, run from one end to the other.
        tone:k?(s,turn)=>mix(.2,1,smooth(-.35,.5,soft(turn*2.4+9,s*1.2,own+40))):e<0?null:(s,turn)=>mix(.95,.36,half(s/brace.length))*mix(.6,1.1,smooth(-.5,.3,soft(turn*2.1+4,s*1.5,own))),
        hull:(s,turn,r)=>r*(1+deep*smooth(brace.length,brace.length*.55,s)*Math.cos(turn)**2)/(k?Math.pow(Math.cos(turn)**4+Math.sin(turn)**4,.25)*1.12:1)})
      // One long fold of the brace beside the name faces the lit plain: a band of
      // salmon in 5862, 5863 and 5866.
      if(!k&&e>0){
        const n=low?4:10,band=[],list=[]
        for(let i=0;i<=n;i++)for(const d of [-1,1]){
          const t=i/n,s=mix(.05,.7,t)*brace.length,a=-.68+d*(.02+.2*Math.sqrt(Math.sin(Math.PI*Math.min(1,.1+t*.9)))+.05*spot(i,d,65)),q=.09*(1+deep*smooth(brace.length,brace.length*.55,s)*Math.cos(a)**2)
          band.push([...brace.on(s,Math.sin(a)*q*.74,Math.cos(a)*q*.62),d*.03,s,.34+.16*soft(s*9,d,67)])
          if(i&&d>0)list.push(i*2-2,i*2,i*2-1,i*2-1,i*2,i*2+1)
        }
        facets('kapton_copper',band,list,q=>unit([.1+q[3]*2+.05*soft(q[4]*5,1,66),-.08+.02*soft(q[4]*4,2,66),1]))
      }
      const arm=line([e*.6,3.152,2.0],[aside+e*.05,2.925,2.89],[0,1,.3])
      // At the ladder they are hidden in a black shroud, its hem taped.
      if(!k){
        const hem=[[e*.05,2.893,2.87],[e*.259,2.862,2.554],[e*.458,2.834,2.255]],top=[[e*.61,3.25,2.12],[e*.06,3.045,2.88]],four=[hem[0],hem[2],...top]
        cloth('inconel_black',e>0?four:[four[1],four[0],four[3],four[2]],{cell:.14,deep:.012,big:.03,sag:.2,seed:3+e,hem:.06,both:true})
        beam('panel_pale',[hem[1],hem[2]],[[-.0015,-.006],[.0015,-.006],[.0015,.006],[-.0015,.006]],[.83,0,e*.555])
      }else{
        // Elsewhere grey blanket lies over them like a saddle cloth, taped at both ends.
        const lap=[[-.115,-.19],[-.112,-.1],[-.1,-.02],[-.06,.06],[0,.088],[.06,.06],[.1,-.02],[.112,-.1],[.115,-.19]],n=knots(arm.length-.1,.08),sd=k*2+e+70
        wind(arm,[[0,'kapton_amber','bunch',.1,.006],[.06,'kapton_copper','smooth',.05,.004],[arm.length-.08,'kapton_amber','bunch',.085,.008],[arm.length-.02]],{around:7,seed:sd,coarse:5})
        skin('blanket_grey_q2',8,n,(u,v,i,j)=>{
          const [x,h]=lap[8-i],edge=i%8?0:1,m=j&&j<n?1:.4
          return arm.on(.05+(v+(j%n?spot(0,j,sd+12)*.4/n:0))*(arm.length-.1),x+m*(spot(i,j,sd)*.014+soft(i/2,j/2,sd+9)*.026),h+m*(spot(i,j,sd+3)*.014-edge*.035*soft(j/2.3,i,sd+6)))
        },{crisp:.7,wide:.55,tall:arm.length,both:!low})
      }
      // The struts of a lower corner: they meet in a knee. Above and beside it stand the
      // pale plate and the corner of the body. On the left, the rear and the right leg they
      // are the same part, so one set of places was read off 5850, 5858, 5865, 5868, 5870,
      // 5892, 5902, 5914, 5915, 5919, 5920 and 5927 to 5929 together: the legs differ by
      // two centimetres. They share the turn of the legs against the body, which puts them
      // three centimetres aside: at the rear leg seven photographs of its shadow, taken from
      // the west and from the north, show that (5864, 5867 to 5869, 5917 to 5919).
      const turn=k?-.03:0,knee=k?[e*.96+turn,1.383,2.8]:[e*.95,1.4,2.775],top=k?[e*.765+turn,1.77,2.242]:[e*.725,1.808,2.19],root=[e*.784+turn,k?1.472:1.447,2.097],sd=k*2+e+80
      // From the main strut a clevis, a bright joint and foil, then a sleeve to the
      // knee. At the ladder the foil is dark film that was bunched up by hand, with
      // torn edges that glint silver, gold and dark orange (5866, 5899). On the left
      // it is smooth blanket, at the others silver and blanket (5915, 5927, 5929).
      // They stand more across than out: 5850 looks along one of them.
      const low1=k?1.188:1.257,[x1,,z1]=by(low1)
      const side=k?line([x1+e*.1,low1,z1],[e*.94+turn,1.317,2.84],[0,1,0]):line([x1+e*.117,low1,z1+.04],[e*.89,1.385,2.775],[0,1,0]),n=side.length,m=n-(k?.7:.73)
      box('inconel_dark',[.05,.1,.075],[x1+e*.098,low1-.011,z1-.01],[0,e*.36,0,.93])
      turned('aluminium_grey',side,[[0,.028],[.05,.044],[.11,.055],[.112,.046]],{sides:12})
      const scrap=(s,turn,name)=>{
        const q=spot(Math.round(s*24),Math.round(turn*2),sd),w=soft(s*9,turn*1.3+5,sd+6)
        if(name==='kapton_gold')return -e*turn>.4&&-e*turn<2.8?'inconel_black':q>.45?'tape':q>-.1?'foil_silver':name
        return s<.2&&w>.1?'kapton_gold':w>.35?'crushed_film':q>.88?'foil_silver':'inconel_black'
      }
      if(k===1)wind(side,[[.09,'blanket_grey_q2','loose',.042,.02],[.31,'blanket_grey_q2','smooth',.058,.008],[m+.01]],{around:11,seed:sd,coarse:1.5,hull:(s,turn,r)=>r+.02*smooth(.1,.4,s)})
      else if(k)wind(side,low?[[.09,'foil_silver','bunch',.056,.02],[m+.01]]:[[.09,'foil_silver','bunch',.05,.02],[.18,'blanket_grey_q2','loose',.056,.014],[.34,'foil_silver','bunch',.06,.018],[m-.05,'tape','tight',.062,.003],[m+.01]],
        {around:10,seed:sd,coarse:1.9,pick:(s,turn,name)=>name==='foil_silver'&&spot(Math.round(s*12),Math.round(turn),sd)>.5?'tape':name})
      else wind(side,[[.1,'inconel_black','loose',.058,.01],[m-.08,'kapton_gold','bunch',.05,.016],[m+.02]],{around:14,seed:sd,coarse:.66,tone:()=>.4,pick:scrap,
        hull:(s,turn,r)=>s>m-.08?r:r+.011*spot(Math.round(turn*2.2),Math.round(s*25),sd+3)+.025*smooth(.8,2.4,Math.abs(turn))*Math.abs(soft(s*8,turn*.7,sd+4))})
      // The sleeve is a shell over a boxy tube, with a dark gap below the edge of the
      // shell on its outer side (5915, 5929).
      turned('strut_sleeve_grey',side,low?[[m,.08],[n,.08]]:[[m,.05],[m+.001,.08],[n-.001,.08],[n,.05]],{sides:8,flat:true,start:Math.PI/8})
      turned('strut_sleeve_grey',side,low?[[m+.004,.089],[n-.004,.089]]:[[m+.004,.08],[m+.005,.089],[n-.005,.089],[n-.004,.08]],{sides:7,start:-Math.PI/2-.12,sweep:Math.PI+.24})
      turned('inconel_black',side,[[m-.0005,.04],[m,.088]],{sides:8,flat:true,start:Math.PI/8})
      turned('inconel_black',side,[[m+.006,.0825],[n-.006,.0825]],{sides:1,flat:true,start:e<0?Math.PI/2+.12:-Math.PI/2-.4,sweep:.28})
      for(const s of k?[m-.002,n-.02]:[n-.02])turned('panel_pale',side,low?[[s,.0895],[s+.012,.0895]]:[[s,.08],[s+.001,.0895],[s+.012,.0895],[s+.013,.08]],{sides:8,flat:true,start:Math.PI/8})
      if(!k&&e>0)quad('panel_pale',side.on(m-.04,-.093,-.012),side.on(m+.002,-.093,-.012),side.on(m+.002,-.093,.006),side.on(m-.04,-.093,.006))
      // Crumpled silver and gold foil with bits of orange tape is wound round the knee
      // and the ends of the other rods. At the ladder nearly all of it is black.
      const bits=(s,turn,name)=>{const q=spot(Math.round(s*21),Math.round(turn*1.5),sd+11);return name!=='foil_silver'?name:q>.6?'tape':q>.15?'pad_gold':q>-.6?'foil_silver':'crushed_film'}
      const dark=(s,turn)=>{const q=spot(Math.round(s*24),Math.round(turn*1.5),sd+12);return q>.8?'foil_silver':q>.66?'kapton_gold':q>.4?'crushed_film':'inconel_black'}
      const up=k?line([e*.94+turn,1.438,2.664],[e*.739+turn,1.71,2.218],[0,1,0]):line([e*.915,1.48,2.68],[e*.72,1.76,2.155],[0,1,0]),down=line(knee,root,[0,1,0]),U=up.length,W=down.length,across=line([-e*.784+turn,root[1]+e*.025,2.097],knee,[0,1,0]),X=across.length
      wind(line(add(knee,[-e*.01,.075,-.04]),add(knee,[e*.005,-.105,.0])),[[0,k?'foil_silver':'inconel_black','bunch',k?.04:.034,k?.022:.018],[k?.18:.13]],{around:8,seed:sd+13,coarse:low?3:1.9,pick:k?bits:dark})
      if(k){
        rod('strut_sleeve_grey',up.on(.02),up.on(U-.03),.037);rod('strut_sleeve_grey',down.on(.04),down.on(W-.03),.035)
        if(!low){
          for(const s of [.22,.42])turned('tape',down,[[s,.0365],[s+.028,.0365]],{sides:7})
          wind(up,[[U-.12,'foil_silver','bunch',.04,.018],[U+.01]],{around:7,seed:sd+14,coarse:2,pick:bits})
          // A narrow web of grey film with a golden edge hangs from the upper rod.
          const w=6;skin('blanket_grey_q2',w,2,(u,v,i,j)=>up.on(mix(.1,U-.1,u),spot(i,j,sd+15)*.004,-.03-.045*(1-v)-(j?0:.012*spot(i,0,sd+16))),{crisp:.6,wide:.5,tall:.05,both:true,pick:(u,v,i,j)=>j?'blanket_grey_q2':'kapton_gold'})
        }
        // A post stands on the corner, hidden in the same foil.
        wind(line(add(top,[0,-.01,0]),root),[[0,'foil_silver','bunch',.034,.016],[.38]],{around:7,seed:sd+17,coarse:low?4:3.2,pick:bits})
        // Rods run across to the other side in dark film, their ends in silver.
        wind(across,[[0,'foil_silver','bunch',.034,.012],[.13,'crushed_film','loose',.034,.014],[X-.16,'foil_silver','bunch',.034,.012],[X-.03]],{around:6,seed:sd+18,coarse:low?5:3.9,pick:bits})
      }else{
        wind(up,[[-.02,'inconel_black','smooth',.037,.004],[U]],{around:9,seed:sd+14,coarse:3.4});rod('inconel_black',knee,root,.034)
        wind(across,[[0,'inconel_black','loose',.034,.014],[X-.05]],{around:6,seed:sd+18,coarse:low?5:2.8,pick:(s,turn)=>spot(Math.round(s*7),Math.round(turn),e+91)>.5?'crushed_film':'inconel_black'})
        rod('aluminium_grey',[e*.605,1.68,2.2],[e*.67,1.525,2.22],.005,{sides:4});wind(line([e*.59,1.8,2.15],[e*.68,1.79,2.18]),[[0,'kapton_gold','bunch',.024,.02],[.1]],{around:6,seed:sd+19,coarse:1.6})
      }
      box('panel_pale',[.125,.012,.09],add(top,[0,.007,0]),[.32,0,.03*e,.947])
      // At the ladder film hangs from the lower rod like a web (5866). On the other legs
      // nothing does: the red below that rod in 5850, 5858, 5892, 5914 and 5919 is the rod
      // that crosses behind it, in 5927 and 5929 it is the skirt of the body, and in 5850,
      // 5864 and 5871 the Sun shines past right under the rod.
      if(!k){
        const foot=add(knee,[0,e>0?-.06:-.05,0]),in1=add(root,[0,-.09,-.03])
        cloth('crushed_film',e>0?[foot,in1,root,knee]:[in1,foot,knee,root],{cell:.13,rise:.09,deep:.014,big:.035,sag:.4,crisp:.5,hem:.05,dark:.3,seed:sd+20,both:true})
      }
    }
    // From corner to corner runs a line of the same crumpled foil, a sleeve in its middle.
    {
      const aside=k?-.03:0,l2=line([aside-.784,1.447,2.16],[aside+.784,1.447,2.16],[0,0,1]),q=k+140
      const bits=(s,turn,name)=>{const w=spot(Math.round(s*21),Math.round(turn*1.5),q);return name!=='foil_silver'?name:w>.6?'tape':w>.15?'pad_gold':w>-.4?'foil_silver':'crushed_film'}
      if(k)wind(l2,[[0,'foil_silver','bunch',.033,.024],[.5,'strut_sleeve_grey','smooth',.036,.002],[.62,'tape','tight',.037,.001],[.65,'strut_sleeve_grey','smooth',.036,.002],[1.02,'foil_silver','bunch',.033,.024],[1.568]],{around:6,seed:q,coarse:low?6:3.9,pick:bits})
      else wind(l2,[[0,'inconel_black','bunch',.026,.014],[1.568]],{around:6,seed:q,coarse:low?7:3.4,pick:(s,turn)=>spot(Math.round(s*12),Math.round(turn),q)>.75?'foil_silver':'inconel_black'})
      // Below it the gap between the crossing rods and the body is open on every leg:
      // 5899 shows the lit ground through it at the ladder, and in 5850, 5864, 5868, 5871,
      // 5901 and 5919 the Sun shines through it onto the ground.
    }
    box('panel_pale',[.15,.1,.016],l.on(-.005,0,.0),[-.24,0,0,.97]);box('inconel_black',[.045,.12,.035],l.on(.03,0,.028),[-.22,0,0,.975])
  }
  // Torn ends of tape and foil that stand off the strut and catch the light.
  function shreds(l,k){
    // None hangs at the uppermost tape of the rear leg (5924).
    for(let q=0;q<(low?5:14);q++)if(k!==2||q%8){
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
    const section=[[-.003,-.0135],[.003,-.0135],[.0048,-.0117],[.0048,.0117],[.003,.0135],[-.003,.0135],[-.0048,.0117],[-.0048,-.0117]] // as thin as in 5899
    for(const e of [-1,1]){
      beam('ladder',[[2.637,2.991],[2.304,3.28],[1.15,3.912]].map(([y,z])=>[askew(y)+e*RAIL,y,z]),section)
      if(!low)for(const [y,z] of RUNGS)turned('panel_pale',line([askew(y)+e*(RAIL+.004),y,z],[askew(y)+e*(RAIL+.01),y,z]),[[0,.0072],[.0045,.0066],[.006,0]],{sides:6})
    }
    RUNGS.forEach(([y,z],i)=>{
      const x=askew(y)
      // The two highest end at the strut, one half on each side.
      if(i<2)for(const e of [-1,1])turned('ladder',line([x+e*.247,y,z],[x+e*.07,y,z]),[[0,.0066],[.012,.0068],[.075,.012],[.13,.012],[.131,.0165],[.152,.0165],[.153,.0118],[.174,.0118]],{sides:12})
      else turned('ladder',line([x-.247,y,z],[x+.247,y,z]),[[0,.0066],[.012,.0068],[.085,.012],[.409,.012],[.482,.0068],[.494,.0066]],{sides:12})
      // Clamps hold the plaque to the rungs above and below it.
      if(i===5||i===6)for(const e of [-1,1]){
        turned('panel_pale',line([x+e*.0602,y,z],[x+e*.0748,y,z]),[[0,.012],[.0002,.0133],[.0144,.0133],[.0146,.012]],{sides:12})
        const a=e*.0675/.0957,s=i===5?1.316:1.494;box('ladder',[.0135,.03,.0016],blend(shin.on(s,Math.sin(a)*.097,Math.cos(a)*.097),[x+e*.067,y,z],.45),[-.24,a*.35,0,.95])
      }
    })
    box('ladder',[.03,.032,.04],[askew(1.243)-RAIL,1.243,3.858],[.24,0,0,.97])
    // A small bright tab of tape on the black foil above the plaque.
    box('foil_silver',[.018,.011,.002],shin.on(1.256,.004,.0945),[-.05,0,0,1])
  }
  // The plaque is bent round the strut.
  const plate=(name,bag,r,s0,s1,wide)=>bag.skin(name,low?12:22,1,(u,v)=>{const a=(u-.5)*wide/r;return shin.on(mix(s1,s0,v),Math.sin(a)*r,Math.cos(a)*r)},{crisp:0})
  plate('plaque',still,.0957,1.308,1.502,.2286)
  // Before the crew took them away: the plaque's steel cover, the flag in its
  // case beside the strut, the equipment table shut, the door of the bay shut.
  const before=[UNVEILED,FLAG,TABLE,BAY].map(()=>workshop(T,fine,same)),[cover,flag,shut,door]=before
  plate('steel',cover,.101,1.306,1.504,.222);cover.rod('panel_pale',shin.on(1.36,-.02,.104),shin.on(1.385,.055,.09),.004)
  // The case hangs behind the left rail, dark film on its front. A strap ties its
  // upper end to the rail. Its edges were found in 5862, 5863, 5866 and 5869.
  const tube=[[-.034,-.03],[.034,-.03],[.034,.034],[-.034,.034]],hang=(s,x=0,r=0)=>shin.on(s,x-.291,r-.009)
  flag.beam('case',[hang(.765),hang(1.95)],tube)
  flag.cloth('crushed_film',[hang(1.952,-.036,.043),hang(1.952,.036,.043),hang(.763,.036,.043),hang(.763,-.036,.043)],{cell:.035,rise:.16,deep:.004,big:.004,hem:0,back:.12,dark:.5,seed:303})
  for(const t of [1.21,1.66])flag.beam('case',[hang(t-.013),hang(t+.013)],tube.map(([x,y])=>[x*1.07,y*1.07]))
  flag.beam('case',[shin.on(.64,-.262,.1),shin.on(.71,-.262,.015),shin.on(.79,-.262,-.07)],[[-.003,-.018],[.003,-.018],[.003,.018],[-.003,.018]])
  shut.cloth('crushed_film',patch(7,.7,1.4,1.94,2.16,.075),{cell:.12,deep:.018,big:.04,seed:301})
  door.cloth('blanket_grey_q2',patch(3,.1,1.4,1.89,2.39,.03),{cell:.13,deep:.01,big:.02,seed:302})

  // ---- the porch: its rails were fitted to 5862, 5863 and 5866, their tan to the white
  // suit beside them in 5862 ----
  beam('inconel_dark',[[0,3.274,1.846],[0,3.062,2.79]],[[-.385,-.02],[.385,-.02],[.385,.018],[-.385,.018]])
  for(let i=0;i<(low?6:13);i++){const t=(i+.5)/(low?6:13);box('panel_pale',[.75,.012,low?.05:.026],[0,mix(3.302,3.09,t),mix(1.846,2.79,t)],[.11,0,0,.994])}
  for(const e of [-1,1]){
    rod('rail',[e*.385,3.297,1.846],[e*.385,3.085,2.79],.013)
    cord('rail',[[3.28,1.88],[3.4,1.93],[3.55,2.05],[3.63,2.17],[3.575,2.39],[3.5,2.6],[3.42,2.69],[3.25,2.73],[3.1,2.78]].map(([y,z])=>[e*.392,y,z]),.012,18)
  }
  rod('rail',[-.4,3.092,2.787],[.4,3.092,2.787],.018)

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
    },{ring:true,crisp:.6,wide:3.6,tall:1.4,back:u=>-.5*smooth(.22,.4,u)*(1-smooth(.6,.7,u))})
    // Its ends are covered with crumpled film: gold on one side, silver with dark
    // red toward the ladder, as in 5915 and 5900.
    for(const [t,name,o] of [[1,'film',{back:-.3,pick:(u,v)=>{const m=soft(u*17,v*9,222);return m>.6?'foil_silver':m<-.5?'sack':'film'}}],[0,'foil_silver',{pick:mostly(226,'kapton_copper','inconel_black','foil_silver')}]])table.skin(name,t&&!low?36:n,t&&!low?7:4,(u,v,i,j)=>{
      const c=t?u*n%n:(n-i%n)%n,q=along(c,t),s=1-v,e=v&&v<1?1:0;return hung(mix(t?-.63:.56,q[0],s)+(t?-1:1)*(.012+e*(.03*spot(i,j,227)+.03*soft(c/2,v*4,228))),q[1]*s+e*.04*spot(i,j,229),(q[2]+.1)*s-.1+e*.04*spot(i,j,230)).concat((t?.55:.6)+.32*spot(i,j,231))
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
    // Through its holes one looks into the dark.
    for(const [z,y,r] of [[-.28,.3,.12],[-.05,.09,.1]])table.turned('sack',line(hung(-.7,y,z),hung(-.6,y,z)),[[0,0],[.001,r]],{sides:9})
    // Thin straps cross the packages, no two of them alike.
    const strap=(...points)=>table.beam('strut_sleeve_grey',points.map(q=>hung(...q)),[[-.008,-.0015],[.008,-.0015],[.008,.0015],[-.008,.0015]],way(0,1,0))
    strap([-.27,.31,.3],[-.22,.31,.375],[.04,.32,.375],[.09,.33,.24]);strap([-.29,-.2,.32],[-.24,-.19,.405],[.46,-.17,.405],[.53,-.17,.3]);strap([-.72,-.02,.3],[-.5,-.12,.34],[-.28,-.14,.4]);strap([.05,.13,.3],[.2,.15,.27],[.33,.16,.2])
  }
  {
    const p=on(7)
    // Torn ends of film look out below its edge, and straps hang beside them.
    for(const [x,z,w,l] of [[1.04,.9,.13,.1],[1.2,.92,.08,.06],[1.53,.87,.12,.07],[1.66,.84,.1,.1],[1.81,.8,.07,.06]])table.cloth('film',[p(x-w*.2,.7-l,z+.02),p(x+w*.35,.7-l*.6,z+.03),p(x+w/2,.72,z),p(x-w/2,.72,z)],{cell:.03,deep:.014,big:.02,hem:0,crisp:.8,seed:240+x*10|0,both:true})
    for(const [x,z,l] of [[1.05,1.07,.2],[1.36,1.08,.16],[1.66,1.05,.22]])table.beam('sack',[p(x,.95,z),p(x+.01,.95-l*.6,z+.03),p(x+.03,.95-l*1.4,z+.02)],[[-.013,-.001],[.013,-.001],[.013,.001],[-.013,.001]],p.right)
    table.rod('panel_pale',[-1.73,2.2,1.09],[-1.95,1.66,1.5],.005);table.rod('panel_pale',[-1.03,2.2,1.79],[-1.25,1.66,2.2],.005)
    // A sheet of gold film with a notch hangs from its near end. It is drawn about
    // the line it hangs from, because it swings when somebody touches it.
    const half=(q,seed)=>tail.cloth('film',q,{cell:.045,deep:.013,big:.03,seed,hem:.03,both:true,dark:.3,dull:.75})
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
  const behind=workshop(T,fine,same)
  {
    // The one on the left broke off and stands bent up beside its foot: 5850, 5887, 5927.
    const stub=line([3.62,high(3.62,-.05)-.02,-.05],[3.38,.86,.42],[1,0,0]),tall=stub.length
    wind(stub,[[0,'tape','bunch',.016,.004],[.26,'kapton_gold','tight',.018,.002],[.29,'tape','bunch',.016,.004],[tall-.1,'kapton_gold','tight',.018,.002],[tall-.07]],{around:8,seed:251,pick:(s,turn,name)=>name==='tape'&&spot(Math.round(s*20),Math.round(turn),252)>.6?'kapton_gold':name})
    turned('rack',stub,[[tall-.08,.019],[tall-.075,.024],[tall-.03,.026],[tall-.01,.02],[tall,0]],{sides:12})
    // The one behind comes up out of the soil beside the foot, grey film above and golden tape
    // below, with a switch on top. Its line is from 5914, 5925, 5926, 5927 and 5931, good to
    // 3 centimetres, and its end throws the end of the shadow in 5925.
    const back=line([-.56,.08,-4.227],[-1.344,.574,-5.085],[0,1,0]),far=back.length
    turned('panel_lavender',back,[[0,.019],[.75,.02],[.765,.015],[.78,.022],[far-.09,.022]],{sides:9});turned('panel_pale',back,[[far-.09,.021],[far-.01,.021],[far,.012],[far+.001,0]],{sides:9})
    beam('kapton_gold',[back.on(.05,0,-.019),back.on(far-.12,0,-.019)],[[-.014,-.003],[.014,-.003],[.014,.003],[-.014,.003]],back.side)
    if(!low)rod('panel_pale',back.on(.81,0,.014),back.on(.813,0,.088),.007,{sides:5})
    // The shadow map has one dot for every 14, 28 or 57 millimetres, and the shadow of a
    // thinner rod falls to pieces there. So a stouter one stands behind each of these two,
    // a little farther from the Sun, which nobody else sees.
    const r=low?.038:quality==='high'?.0125:.024,away=[ex,ey,ez].map(a=>-.97*a.x-.25*a.y+.02*a.z),stout=(l,s,side)=>behind.beam('sack',[l.on(s),l.on(l.length)].map(p=>add(p,away,r+.004)),[[-r,-r],[r,-r],[r,r],[-r,r]],side)
    stout(stub,.03,[1,0,0]);stout(back,0,[0,1,0])
    // Of the one on the right only the end shows, read in nine photographs. The rest lies in the
    // soil of the trench that scour.js draws. But 5870, 5902 and 5903 have scraps of its film on
    // one line, good to 2 centimetres, that goes down from there towards the pad.
    const lie=(x,z,y)=>[x,Math.max(y,high(x,z)+.02),z],end=line(lie(-5.27,.047,.139),lie(-5.593,.065,.161),[0,1,0]),tray=[[-.036,-.012],[.036,-.012],[.041,.012],[.035,.012],[.031,-.005],[-.031,-.005],[-.035,.012],[-.041,.012]]
    wind(end,[[0,'kapton_gold','bunch',.027,.005],[.12,'kapton_copper','bunch',.028,.005],[.2,'kapton_gold','bunch',.031,.007],[end.length-.01]],{around:10,seed:254,oval:[1,.85],hull:(s,turn,r)=>r*(.4+.6*smooth(0,.12,s))})
    beam('panel_lavender',[end.on(.08,0,-.014),end.on(end.length+.01,0,-.014)],tray,end.side)
    const rest=line([-4.757,.055,.019],end.on(.02),[0,1,0]),scrap=['kapton_gold','bunch',.016,.004]
    wind(rest,[[.295,...scrap],[.32],[.375,...scrap],[.4,'kapton_gold','tight',.008,.002],[rest.length]],{around:low?6:8,seed:255})
  }

  // Lines that hang loose: a strap from the ladder leg, a cable loop, and once
  // the bay was open the white tapes with which its door had been raised.
  cord('inconel_black',[[.075,1.17,3.73],[.17,.8,3.87],[.24,.42,3.96],[.3,high(.3,4.02)+.006,4.02],[.42,high(.42,4.2)+.006,4.2],[.38,high(.38,4.5)+.006,4.5]],.006,16)
  cord('inconel_dark',[[.055,1.2,3.75],[.15,1.08,3.8],[.16,.92,3.87],[.09,.93,3.88],[.06,1.1,3.81]],.006,14)
  // Where they lie: 5927 and 5929. Some have black marks every three centimetres.
  const tapes=workshop(T,fine,same),strip=(name,wide,...points)=>tapes.beam(name,points,[[-wide/2,-.0015],[wide/2,-.0015],[wide/2,.0015],[-wide/2,.0015]],[.8,0,.6])
  const marked=(a,b,wide)=>{const n=Math.max(2,Math.round(apart(a,b)/(low?.06:.03)));for(let q=0;q<n;q++)strip(q&1?'panel_pale':'inconel_black',wide,blend(a,b,q/n),blend(a,b,(q+1)/n))}
  strip('panel_pale',.022,[.475,1.342,-3.33],[.594,1.361,-3.167]);marked([.655,1.33,-3.225],[.668,.95,-3.215],.022)
  strip('panel_pale',.022,[.668,.95,-3.215],[.66,.5,-3.2],[.65,high(.65,-3.18)+.01,-3.18])
  // On the ground it goes on for more than half a metre, half on its edge (5929).
  tapes.beam('panel_pale',[[.65,-3.18],[.88,-3.42],[.98,-3.35],[1.16,-3.23],[1.23,-3.02],[1.22,-2.87]].map(([x,z])=>[x,high(x,z)+.011,z]),[[-.012,-.0015],[.012,-.0015],[.012,.0015],[-.012,.0015]],unit([.25,.9,.35]))
  strip('panel_pale',.04,[1.76,high(1.76,-1.8)+.006,-1.8],[1.63,high(1.63,-2.02)+.02,-2.02])
  {const p=on(3);marked(p(1.364,2.227,.01),p(1.482,1.5,.02),.02);marked(p(.617,2.236,.01),p(.63,1.72,.02),.018);marked(p(.685,2.2,.0),p(.72,1.78,.02),.016)}
  tapes.cord('panel_pale',[[.86,1.72,-1.99],[.93,1.5,-2.09],[.95,1,-2.15],[.97,.62,-2.2]],.004,10)
  tapes.cord('panel_pale',[[.97,.63,-2.2],[.98,.48,-2.23],[1.0,.3,-2.32],[1.07,high(1.07,-2.48)+.006,-2.48]],.0095,10)
  // Dark straps hang from the sleeve beside the equipment table in 5872. In 5869,
  // an hour earlier, they are not there yet. Each is given as places along the
  // sleeve, counted from the knee, and how far below it.
  const straps=workshop(T,fine,same),beside=line([-.158,1.257,3.745],[-.89,1.385,2.775],[0,1,0])
  if(!low)for(const [r,...q] of [[.006,-.01,0,-.01,.17,-.035,.27,-.065,.25,-.05,.1,-.045,0],[.006,-.12,0,-.115,.1,-.1,.16],[.006,-.2,0,-.225,.1,-.24,.17],[.0045,-.255,0,-.24,.17,-.28,.27,-.37,.34,-.47,.28,-.52,.15,-.535,0],[.009,-.62,0,-.61,.2,-.595,.4,-.565,.55,-.58,.72,-.555,.8]])
    straps.cord('inconel_black',Array.from({length:q.length/2},(_,i)=>add(beside.on(beside.length+q[i*2],.02*spot(i,q.length,290),-.07),[0,-q[i*2+1],0])),r,q.length)
  // A drum of silver film with a rag of copper film was left beside the rear pad
  // (5929). What it was is not known.
  {
    const l=line([.17,high(.17,-3.6)+.32,-3.6],[.19,high(.17,-3.6)-.02,-3.62])
    tapes.wind(l,[[0,'foil_silver','pleat',.2,.016],[.32]],{around:low?10:24,seed:261,oval:[1,.8],hull:(s,turn,r)=>r*(1+.05*soft(turn*4+3,s*2,263))});tapes.turned('sack',l,[[.05,.185],[.051,0]],{sides:10})
    bundle('crushed_film',[-.04,.2,-3.76],[.1,.2,.16,.95],[.24,.3,.2],{seed:262,cell:.05,deep:.03,big:.03,bag:tapes})
  }

  yield

  // ---- what it is made of ----
  // Pushed soil is lit by the same rule as the ground beside it, and carries the
  // same grain, or there would be an edge round each pad.
  const soil=matter({color:new T.Color().setRGB(...SOIL),roughness:1}),plain=soil.onBeforeCompile
  if(regolith){
    soil.onBeforeCompile=(shader,r)=>{
      plain.call(soil,shader,r)
      const {shapeA,shadeA,shapeB,shadeB,spans,sunLight,moonSunTangent,earth,earthLight,seenHow,seenLaid}=regolith.uniforms
      Object.assign(shader.uniforms,{shapeA,shadeA,shapeB,shadeB,spans,sunLight,moonSunTangent,earth,earthLight,seenHow,seenLaid})
      shader.fragmentShader=shader.fragmentShader.replace('void main() {',`${soilCode}
        uniform sampler2D shapeA,shadeA,shapeB,shadeB;uniform vec2 spans;uniform vec3 sunLight,earth,earthLight;uniform float moonSunTangent,seenHow,seenLaid;
        float clears(vec2 h,float rise){return smoothstep(-1.15,1.15,(moonSunTangent-h.x-rise)/(sqrt(max(h.y-h.x*h.x,0.))+.0047));}
        void main() {
          // This soil is ours. When the photographs lie on the ground it makes room for them (underfoot.js).
          if(seenHow*seenLaid>.5)discard;`).replace('#include <opaque_fragment>',`
        vec3 level=inverseTransformDirection(normalize(vNormal),viewMatrix),toEye=normalize(cameraPosition-moonAt);
        vec2 sunWay=normalize(moonSun.xz),tilt=-level.xz/max(level.y,.35),A=moonAt.xz/spans.x,B=moonAt.xz/spans.y;
        vec4 a=texture2D(shapeA,A),b=texture2D(shapeB,B);
        float reached=clears(texture2D(shadeA,A).rg,dot(tilt,sunWay));tilt+=a.yz;
        reached*=clears(texture2D(shadeB,B).rg,dot(tilt,sunWay));tilt+=b.yz;
        if(reached>.002)reached*=moonEclipse(moonAt,level,moonSun);
        vec3 face=normalize(vec3(-tilt.x,1.,-tilt.y));
        float a0=max(dot(level,moonSun),.02),a1=max(dot(level,toEye),.03),b0=max(dot(face,moonSun),0.),b1=max(dot(face,toEye),a1*.35);
        float glow=moonSoil(a0,a1,acos(clamp(dot(moonSun,toEye),-1.,1.)))*min(pow(b0/(b0+b1)*(a0+a1)/a0,.9),2.6);
        float bounce=.0016+.0030*max(0.,-dot(face.xz,sunWay))+.0012*(1.-face.y);bounce*=min(1.,4.*moonSun.y);
        vec3 light=sunLight*(glow*reached+bounce*6.*(1.-.8*reached));
        if(earthLight.g>0.){
          a0=max(dot(level,earth),.02);b0=max(dot(face,earth),0.);
          light+=earthLight*moonSoil(a0,a1,acos(clamp(dot(earth,toEye),-1.,1.)))*min(pow(b0/(b0+b1)*(a0+a1)/a0,.9),2.6);
        }
        outgoingLight=diffuseColor.rgb*(1.+a.w+b.w*.6)*light;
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
    const m=light(new T.MeshStandardMaterial({color:new T.Color().setRGB(...color),metalness,roughness,vertexColors:!!film?.toned,normalMap:a.normalMap,normalScale:a.normalScale.clone().multiplyScalar(film?.calm??1)}))
    m.defines={...a.defines,...m.defines};m.customProgramCacheKey=film?()=>a.customProgramCacheKey()+'|film':a.customProgramCacheKey
    m.onBeforeCompile=(shader,r)=>{
      a.onBeforeCompile(shader,r)
      if(!film)return
      const u=shader.uniforms
      if(u.coverMore&&film.deep!==undefined)u.coverMore={value:u.coverMore.value.clone().setY(film.deep)}
      if(u.coverSoil&&film.clean)u.coverSoil={value:new T.Vector4()}
      if(u.coverFold&&film.bend!==undefined)u.coverFold={value:u.coverFold.value.clone().setY(film.bend)}
      u.filmGlow={value:new T.Vector2(film.glow??0,film.dusk??0)};u.filmLamp={value:sun.light}
      // At the edge of a very thin fold the tone is read beside it, far below 0 or
      // above 1. That made single glaring points, so it is held.
      shader.fragmentShader=shader.fragmentShader.replace('void main() {','uniform vec2 filmGlow;uniform vec3 filmLamp;\nvoid main() {').replace('#include <color_fragment>','#ifdef USE_COLOR\ndiffuseColor.rgb*=clamp(vColor.rgb,0.,1.);\n#endif').replace('#include <opaque_fragment>',`
        vec2 toLeg=vec2(${ez.x.toFixed(4)},${ez.z.toFixed(4)});
        vec3 fold=inverseTransformDirection(normal,viewMatrix),lie=inverseTransformDirection(normalize(vNormal),viewMatrix);
        float deep=clamp(dot(fold,normalize(vec3(-moonSun.x,.45,-moonSun.z))),0.,1.)*smoothstep(-.1,.6,lie.y)*(1.-smoothstep(2.4,3.2,dot(moonAt.xz,toLeg)));
        outgoingLight+=filmLamp*vec3(.092,.029,.0105)*deep*deep*filmGlow.x+reflectedLight.indirectDiffuse*(vec3(1.,.7,.85)*filmGlow.y*(.5+1.3*clamp(.35-.9*fold.y,0.,1.))-.8);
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
  const own={lid,soil,film:like(foil('pad_gold'),[.92,.62,.27],.24,.95,{toned:true,clean:true,glow:.7}),
    kapton_amber:like(foil('kapton_amber'),[.86,.47,.23],.075,.95,{toned:true,dusk:3,deep:.25,calm:.2,bend:.004}),
    kapton_copper:like(foil('kapton_copper'),[.84,.37,.24],.11,.94,{toned:true,dusk:3.2,deep:.25,calm:.26,bend:.006}),
    crushed_film:like(foil('kapton_copper'),[.68,.31,.21],.1,.95,{toned:true,deep:.35,calm:1.2,bend:.03,dusk:4}),
    rack:matter({color:new T.Color().setRGB(.085,.084,.087),roughness:.6}),
    case:matter({color:new T.Color().setRGB(.27,.2,.18),roughness:.5}),rail:matter({color:new T.Color().setRGB(.215,.157,.12),roughness:.55}),steel:matter({color:new T.Color().setRGB(.42,.41,.43),metalness:.95,roughness:.3}),
    tape:like(foil('kapton_gold'),[.5,.2,.06],.28,.7),satin:like(silver,[.8,.8,.86],.3,.8),sack:like(silver,[.085,.08,.095],.3,.75),
    ladder:matter({color:new T.Color().setRGB(.44,.41,.41),metalness:.35,roughness:.55}),blanket_grey_q2:like(foil('blanket_grey_q2'),[.0268,.0236,.0275],.74,0),
    blanket_grey_q3:like(foil('blanket_grey_q3'),[.0282,.0256,.0289],.78,0),plaque:matter({map:engraved,metalness:.35,roughness:.5}),
    plates:matter({map:painted,roughness:.6})}
  const skinOf=name=>own[name]??foil(name)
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
  // Tapes and straps are too thin for the shadow map: their shadows would break up
  // into rows of dots, so they throw none.
  const asGroup=(bag,thin)=>{const g=new T.Group();for(const m of bag.build(g,skinOf))m.userData.clear=thin===true&&/pale|black|aluminium/.test(m.name);group.add(g);return g}
  const [covered,rolled,folded,closed]=before.map(asGroup),loose=asGroup(tapes,true),slung=asGroup(straps,true),open=asGroup(table)
  for(const m of behind.build(group,skinOf))m.layers.set(1)
  // The loose sheet hangs from its upper edge: a pendulum that weighs a sixth of
  // what it would on Earth, and no air slows it. On one side the table stops it.
  const hinge=asGroup(tail),LONG=.3 // two thirds of its length
  hinge.position.set(-2.05,1.02,1.52);hinge.rotation.order='YXZ';hinge.rotation.y=Math.atan2(-.85,-.53);open.add(hinge)
  let lean=0,rate=0,flicked=false

  // ---- where nobody walks through, and what there is to look at ----
  // Obstacles are upright, and Eagle leans. So each part counts where it is at the height
  // at which it meets a visitor: knee, hip or helmet.
  const under=p=>{const q=at(...p);return [q.x,q.z]},post=(p,r,o)=>{const [x,z]=under(p);return {x,z,r,...o}},rail=(a,b,r,o)=>({from:under(a),to:under(b),r,...o})
  const solid=[post([0,1.5,0],2.08),rail([-.01,2.2,3.3],[-.04,1.15,3.78],.26)]
  for(let k=0;k<4;k++){
    const t=([x,y,z])=>[[x,y,z],[z,y,-x],[-x,y,-z],[-z,y,x]][k],l=strut(k),by=y=>t(l.on((2.85-y)/(2.85-l.to[1])*l.length)),[x,y,z]=FEET[k]
    solid.push(post(t([x,y,z]),k?.42:.38,{top:.16}));if(k)solid.push(rail(by(2),by(.55),.12))
    for(const e of [-1,1])solid.push(rail(t([l.on(1.8)[0]+e*.12,1.2,3.73]),t([e*.95,1.36,2.775]),.09),rail(t([e*.95,1.36,2.775]),t([e*.78,1.45,2.1]),.07))
  }
  solid.push(rail([-2.1,1.14,1.52],[-1.33,1.14,2.33],.5),rail([3.62,.3,-.05],[3.38,.86,.42],.05,{top:.66}),rail([-.64,.14,-4.32],[-1.344,.574,-5.085],.04,{top:.45}))
  const see=(id,x,y,z,r,name,line,source,kind,o)=>{const p=at(x,y,z);return {id,x:p.x,y:p.y,z:p.z,r,name,line,source,kind,...o}}
  const spots=[
    // Nobody is let in here. What they look for up there is a window, some hours earlier.
    see('ladder',0,2,3.45,.5,'The ladder','Nine rungs lead down, and the lowest still hangs about a metre above the ground. Nobody can climb in from here, but you can stand at Eagle’s window as she comes down.','Measured on AS11-40-5862, 5863, 5866, 5869, 5897, 5899 and 5900','measured',{act:{name:'Be at Eagle’s window as she lands',reach:3.2,run:({board})=>board?.()}}),
    see('plaque',0,1.63,3.6,.16,'The plaque','Here men from the planet Earth first set foot upon the Moon, it says, and it is still there.','AS11-40-5899. Read aloud at 109:52:40 of the flight','photographed',{from:UNVEILED}),
    see('pad',-4.212,.19,-.06,.5,'A foot pad','The pads sank only a few centimetres into the soil.','AS11-40-5917 to 5920. Apollo 11 Mission Report, section 11. Said from the ladder at 109:23:38','photographed'),
    see('bare-leg',-.06,.3,4.3,.45,'The leg without a probe','Three legs carried a rod to feel for the ground, and the one under the ladder had none.','Apollo 11 Mission Report, appendix A.2.1. AS11-40-5866','photographed'),
    see('probe',3.5,.55,.19,.3,'A broken probe','A rod like this touched the Moon before the feet did. This one broke off and was bent back up.','Described from the ground at 109:46:30 and 109:56:25. AS11-40-5850 and 5865','photographed'),
    see('table',-1.75,1.05,2.0,.6,'The equipment table',()=>flicked?'With a sixth of its weight and no air around it, the loose film swings slowly and for long.':'Tools, sample boxes and the television camera travelled on this table, which folded down from the side.','AS11-40-5872 and 5900. Reported down at 109:21:18. The bundle is reconstructed in its details','photographed',{from:TABLE,act:{name:'Flick the loose film',run(){rate=reduced?.()?-.4:-1;flicked=true}}}),
    see('bell',0,.3,0,.7,'Under the engine','The engine left no crater here, only ground swept clean by its exhaust.','AS11-40-5921. Described at 109:25:45','photographed'),
    see('united-states',1.35,1.78,1.48,.35,'The name on the side','The name of the country stands beside the ladder in black letters on white.','AS11-40-5863 and 5894','photographed'),
    see('flag-plate',-1.93,2.03,.91,.35,'The painted flag','This flag is painted on the half of the lander that stayed behind.','AS11-40-5872','photographed'),
    see('flag-case',-.29,1.64,3.5,.2,'A long case','The flag flew here rolled up in this case beside the ladder.','NASA CR-188251, Where No Flag Has Gone Before. AS11-40-5866','photographed',{until:FLAG})
  ]
  const shown=[[covered,t=>t<UNVEILED],[rolled,t=>t<FLAG],[folded,t=>t<TABLE],[open,t=>t>=TABLE],[closed,t=>t<BAY],[loose,t=>t>=BAY],[slung,t=>t>=FLAG]]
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
