// The ascent stage: the upper half of Eagle, in which two people lived for a
// day and flew home. Lander frame: metres, x to crew left, y up, z to the front.
//
// Most corners below were measured on pairs of photographs of the walk
// (AS11-40-5862 to 5947), good to two or three centimetres. What no photograph
// shows, such as the backs of plates, is reconstructed.
// Sizes: Apollo News Reference, https://apollojournals.org/alsj/LM04_Lunar_Module_ppLV1-17.pdf
//   and https://apollojournals.org/alsj/CSM08_LM_&_SLA_Overview_pp61-68.pdf
// Structure: NASA TN D-7084, https://apollojournals.org/alsj/tnd7084-LM-StructuralSubsystem.pdf
// Windows: https://www.lpi.usra.edu/lunar/documents/apolloSpacecraftWindows.pdf
// Thrusters: https://www.enginehistory.org/Rockets/RPE09.45/RPE09.45.shtml
// Radar: NASA TN D-6849, https://ntrs.nasa.gov/api/citations/19720016521/downloads/19720016521.pdf
// Steerable antenna: https://ntrs.nasa.gov/api/citations/19720023255/downloads/19720023255.pdf
import {dice,parse,LANDING,HATCH,INSIDE,LIFTOFF} from './frame.js'

// The hatch was drawn partly closed at about this time, so that nobody could be
// locked out: Apollo 11 Lunar Surface Journal, 'One Small Step'.
const AJAR=parse('109:41:00')
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
const mix=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l]}
const far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
const face=(a,b,c)=>unit(cross(add(b,a,-1),add(c,a,-1)))
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
// The same shape on the other side of the lander, still facing outward.
const side=(s,list)=>s>0?list:list.map(([x,y,z])=>[-x,y,z]).reverse()
// Corners in the order that makes the face look toward 'way'.
const look=(list,way)=>dot(face(list[0],list[1],list[2]),way)<0?[...list].reverse():list
// A place along a bent line, k from 0 to 1.
const along=(line,k)=>{const s=Math.min(line.length-1.0001,k*(line.length-1)),i=s|0;return mix(line[i],line[i+1],s-i)}
// A row between the rows of a table, by the first number of each.
const between=(rows,y)=>{let i=0;while(i<rows.length-2&&(y-rows[i+1][0])*(rows[1][0]-rows[0][0])>0)i++;const a=rows[i],b=rows[i+1],k=(y-a[0])/(b[0]-a[0]);return a.map((v,j)=>v+(b[j]-v)*k)}

// Folds in thin sheet, of the same kind as folds() in shapes.js: tilted planes, of
// which the topmost is the surface. All of them come from one table of random
// cells here, because this half asks for some ten thousand places.
const cells=new Float32Array(32*32*5),luck=dice(7)
for(let i=0;i<cells.length;i+=5){cells[i]=.15+.7*luck();cells[i+1]=.15+.7*luck();for(let k=2;k<5;k++)cells[i+k]=luck()*2-1}
const folds=(seed,{size,depth})=>(u,v)=>{
  const x=u/size,y=v/size,i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j;let high=-1
  for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){
    const k=((j+b+seed*13&31)*32+(i+a+seed*7&31))*5,dx=fx-a-cells[k],dy=fy-b-cells[k+1],h=cells[k+4]*.35+(cells[k+2]*dx+cells[k+3]*dy)*.8-(dx*dx+dy*dy)*.9
    if(h>high)high=h
  }
  return depth*Math.min(1.2,high)
}
// A number from 0 to 1 that is the same for all places in one patch.
const blot=(x,y)=>{
  const i=Math.floor(x),j=Math.floor(y);let best=9,r=0
  for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const k=((j+b&31)*32+(i+a&31))*5,dx=x-i-a-cells[k],dy=y-j-b-cells[k+1],d=dx*dx+dy*dy;if(d<best){best=d;r=cells[k+4]*.5+.5}}
  return r
}
// The four corners of a small bump.
const QUARTER=[0,1,2,3].map(i=>[Math.cos(i*Math.PI/2+.4),Math.sin(i*Math.PI/2+.4)])

// The middle of the rim of the steerable dish, found in five photographs.
const DISH=[-2.32,6.09,-.22]
// Paints for what is too small for a covering of its own: linear reflectance.
// The pale plates of the aft bay have .21, so white things are held down beside
// them. Film lost them in a glare, but not all of them.
const CREAM=[.36,.33,.27],PALE=[.3,.29,.275],WHITE=[.66,.65,.61],GREY=[.2,.2,.21],SILVER=[.34,.34,.35],LAVENDER=[.06,.054,.06],
  DARK=[.03,.028,.029],COAL=[.01,.01,.01],RIVET=[.21,.195,.175],BRIGHT=[.6,.59,.56],COOL=[.21,.215,.195],WARM=[.208,.203,.17],SHADE=[.2,.165,.14],
  // Tape of dark film. Where it is thin it glows amber.
  RUST=[.06,.03,.017],AMBER=[.14,.066,.015],
  // Orange film in the shade, with the share of each tone.
  REDFILM=[[.34,[.17,.034,.018]],[.33,[.115,.021,.012]],[.33,[.075,.013,.009]]],SILL=[[.4,[.34,.095,.038]],[.35,[.24,.062,.026]],[.25,[.42,.14,.06]]],
  // Foil as metal: clean, dull, under film, and stained.
  FOIL=[.64,.62,.6],DULL=[.42,.4,.38],BRONZE=[.36,.285,.25],STAIN=[.3,.13,.035]

export function upper({T,group,foil,matter,quality,at,sun,sky}){
  const low=quality==='low',dense=low?.5:quality==='high'?1.6:1
  // What flies away at the end, and what stays behind on the descent stage.
  const goes=new T.Group(),stays=new T.Group()
  goes.name='Ascent stage';stays.name='Plume deflectors';group.add(goes,stays)
  const paint=matter({vertexColors:true,roughness:.62});paint.name='upper_paint'
  const metal=matter({vertexColors:true,metalness:.9,roughness:.32});metal.name='upper_metal'
  const bare=(rgb=FOIL)=>({on:metal,rgb}),roll=dice(1969);let seed=11
  // A covering of foil.js in another state: its own colour and polish, the same
  // creases, and the same program on the graphics card.
  function like(name,label,rgb,roughness,tilt=1){
    const a=foil(name),m=matter({color:new T.Color().setRGB(...rgb),metalness:a.metalness,roughness,normalMap:a.normalMap,normalScale:a.normalScale.clone().multiplyScalar(tilt)})
    m.name='upper_'+label;m.defines={...a.defines};m.onBeforeCompile=a.onBeforeCompile;m.customProgramCacheKey=a.customProgramCacheKey
    return {on:m}
  }
  // The black panels shimmer more than those of the descent stage. The foil of the
  // thruster groups is satin, not a mirror, and brown on the underside.
  const black=like('inconel_black','black',[.04,.036,.042],.42),satin=like('foil_silver','satin',[.36,.34,.33],.45,.55),burnt=like('foil_silver','burnt',[.22,.16,.135],.4,.9)

  // --- Pencils ---------------------------------------------------------------
  // Everything is written straight into the arrays that go to the graphics card,
  // one set for each covering: place, normal, metres on the covering, colour.
  // This half has some thirty thousand corners and must stand in a blink.
  let pens=new Map()
  function pen(what){
    const m=typeof what==='string'?foil(what):Array.isArray(what)?paint:what.on
    let q=pens.get(m);if(!q)pens.set(m,q={n:0,i:0,p:new Float32Array(6144),q:new Float32Array(6144),uv:new Float32Array(4096),c:m.vertexColors?new Float32Array(6144):null,index:new Uint32Array(12288),rgb:WHITE})
    q.rgb=Array.isArray(what)?what:what.rgb??WHITE
    return q
  }
  const more=a=>{const b=new a.constructor(a.length*2);b.set(a);return b}
  function corner(q,x,y,z,a,b,c,u,v,rgb=q.rgb){
    const n=q.n++,k=n*3
    if(k>=q.p.length){q.p=more(q.p);q.q=more(q.q);q.uv=more(q.uv);if(q.c)q.c=more(q.c)}
    q.p[k]=x;q.p[k+1]=y;q.p[k+2]=z;q.q[k]=a;q.q[k+1]=b;q.q[k+2]=c;q.uv[n*2]=u;q.uv[n*2+1]=v
    if(q.c){q.c[k]=rgb[0];q.c[k+1]=rgb[1];q.c[k+2]=rgb[2]}
    return n
  }
  function three(q,a,b,c){if(q.i+3>q.index.length)q.index=more(q.index);q.index[q.i++]=a;q.index[q.i++]=b;q.index[q.i++]=c}
  const four=(q,a,b,c,d)=>{three(q,a,b,c);three(q,a,c,d)}
  // One mesh for each covering.
  function close(to){
    for(const [m,q] of pens){
      const g=new T.BufferGeometry(),give=(name,list,size)=>g.setAttribute(name,new T.BufferAttribute(list.slice(0,q.n*size),size))
      give('position',q.p,3);give('normal',q.q,3);give('uv',q.uv,2);if(q.c)give('color',q.c,3)
      g.setIndex(new T.BufferAttribute(q.n>65535?q.index.slice(0,q.i):new Uint16Array(q.index.subarray(0,q.i)),1))
      to.add(new T.Mesh(g,m))
    }
    pens=new Map()
  }

  // A surface given by a formula, f(u,v), both from 0 to 1. Seen from its front
  // u runs to the right and v upward. With 'facets' every face stays flat.
  // 'tint' gives a colour of its own to a place, or to a flat face.
  function weave(f,nu,nv,what,{facets=false,uv=null,tint=null}={}){
    const q=pen(what),w=nu+1,n=w*(nv+1),p=new Float32Array(n*3),m=facets?null:new Float32Array(n*3),first=q.n
    for(let j=0,k=0;j<=nv;j++)for(let i=0;i<=nu;i++){const a=f(i/nu,j/nv);p[k++]=a[0];p[k++]=a[1];p[k++]=a[2]}
    if(!uv){
      const gap=(a,b)=>Math.hypot(p[a*3]-p[b*3],p[a*3+1]-p[b*3+1],p[a*3+2]-p[b*3+2]),row=(nv>>1)*w,column=nu>>1
      uv=[roll()*3,roll()*3,0,0]
      for(let i=0;i<nu;i++)uv[2]+=gap(row+i,row+i+1)
      for(let j=0;j<nv;j++)uv[3]+=gap(j*w+column,(j+1)*w+column)
    }
    const put=(k,x,y,z,rgb)=>corner(q,p[k*3],p[k*3+1],p[k*3+2],x,y,z,uv[0]+k%w/nu*uv[2],uv[1]+(k/w|0)/nv*uv[3],rgb)
    const lean=(k,X,Y,Z)=>{m[k]+=X;m[k+1]+=Y;m[k+2]+=Z}
    function tri(a,b,c,rgb){
      const x=p[a*3],y=p[a*3+1],z=p[a*3+2],bx=p[b*3]-x,by=p[b*3+1]-y,bz=p[b*3+2]-z,cx=p[c*3]-x,cy=p[c*3+1]-y,cz=p[c*3+2]-z
      const X=by*cz-bz*cy,Y=bz*cx-bx*cz,Z=bx*cy-by*cx
      if(facets){const l=Math.hypot(X,Y,Z);if(l>1e-9)three(q,put(a,X/l,Y/l,Z/l,rgb),put(b,X/l,Y/l,Z/l,rgb),put(c,X/l,Y/l,Z/l,rgb));return}
      lean(a*3,X,Y,Z);lean(b*3,X,Y,Z);lean(c*3,X,Y,Z);three(q,first+a,first+b,first+c)
    }
    // Every other diagonal the other way, or all creases would lean together.
    const own=(i,j)=>facets&&tint?tint(uv[0]+i/nu*uv[2],uv[1]+j/nv*uv[3]):undefined
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const k=j*w+i,one=own(i+.4,j+.4),two=own(i+.6,j+.6);if(i*7+j*3&1){tri(k,k+1,k+w+1,one);tri(k,k+w+1,k+w,two)}else{tri(k,k+1,k+w,one);tri(k+1,k+w+1,k+w,two)}}
    if(!facets)for(let k=0;k<n;k++){const l=Math.hypot(m[k*3],m[k*3+1],m[k*3+2])||1;put(k,m[k*3]/l,m[k*3+1]/l,m[k*3+2]/l,tint?.(k%w/nu,(k/w|0)/nv))}
  }
  // Every small face takes one of a few colours, each with its share. They come
  // in patches of a few centimetres, and here and there one face is different.
  const mixed=(...list)=>(x,y)=>{let r=roll()<.75?blot(x*21,y*26):roll();for(const [k,rgb] of list)if((r-=k)<0)return rgb;return list[0][1]}
  const worn=mixed([.54,FOIL],[.22,DULL],[.15,BRONZE],[.09,STAIN])
  const steps=(l,step)=>Math.max(1,Math.min(48,Math.round(l/step*dense)))
  // A thin plate with three or four corners, held at its edges and never flat
  // between them. 'bend' is the depth of its dents, 'swell' lifts its middle.
  // The coverings of sheet have a row of rivets every half metre: 'rows' puts
  // them on the edges of the plate, otherwise the plate is cut between them.
  // 'rough' keeps its faces flat, 'soft' bends it without a crease, and 'more'
  // adds folds of another kind.
  function plate([a,b,c,d=c],what,{bend=.012,size=.32,swell=0,step=.12,pin=.07,rough=false,rows=false,soft=false,tint=null,more=null}={}){
    const wide=(far(a,b)+far(d,c))/2,tall=(far(a,d)+far(b,c))/2,n=unit(cross(add(b,a,-1),add(d,a,-1))),su=roll()*3,sv=roll()*3
    const wave=soft?(x,y)=>bend*.5*(Math.sin(x*3/size)+Math.sin((y*2.6+x*1.4)/size)):folds(seed+=3,{size,depth:bend})
    const fit=l=>rough?[roll()*3,l]:rows&&l>.35?[0,Math.round(l*2)/2||.5]:l<.44?[.03+roll()*(.44-l),l]:[.03,.45]
    const [u0,du]=fit(wide),[v0,dv]=fit(tall)
    weave((u,v)=>{
      const x=u*wide,y=v*tall,e=Math.min(x,wide-x,y,tall-y)/pin,k=e<=0?0:ease(e)*(wave(x+su,y+sv)+swell+(more?more(u,v):0)),i=(1-u)*(1-v),j=u*(1-v),l=u*v,m=(1-u)*v
      return [a[0]*i+b[0]*j+c[0]*l+d[0]*m+n[0]*k,a[1]*i+b[1]*j+c[1]*l+d[1]*m+n[1]*k,a[2]*i+b[2]*j+c[2]*l+d[2]*m+n[2]*k]
    },steps(wide,step),steps(tall,step),what,{facets:rough,uv:[u0,v0,du,dv],tint})
  }
  // Foil on a stiff backing: small flat faces, like paper that was folded and
  // pulled straight again. Its covering has the creases that are smaller still.
  const crumple=(corners,how,what=satin)=>plate(corners,what,{bend:.016,size:.05,step:.03,pin:.01,rough:true,...how})
  // A flat piece with any number of corners.
  function shut(list,what){
    const q=pen(what),n=[0,0,0],k=q.n
    list.forEach((a,i)=>{const b=list[(i+1)%list.length];n[0]+=(a[1]-b[1])*(a[2]+b[2]);n[1]+=(a[2]-b[2])*(a[0]+b[0]);n[2]+=(a[0]-b[0])*(a[1]+b[1])})
    const [x,y,z]=unit(n),u=unit(cross(Math.abs(y)>.9?[0,0,-1]:[0,1,0],[x,y,z])),w=cross([x,y,z],u)
    for(const a of list)corner(q,a[0],a[1],a[2],x,y,z,dot(a,u),dot(a,w))
    for(let i=2;i<list.length;i++)three(q,k,k+i-1,k+i)
  }
  // A place where a hand or the heat pressed thin sheet: sharp folds, 'l' long,
  // that run out from one point toward 'way'.
  function dent(at,n,way,l,what='panel_tan',wide=1.4){
    const x=unit(add(way,n,-dot(way,n))),y=cross(n,x),m=low?4:9,top=add(at,n,l*.05)
    const ends=Array.from({length:m+1},(_,i)=>{const t=(i/m-.5)*wide,k=l*(i%2?.6+.5*roll():.4+.3*roll());return add(add(add(at,x,Math.cos(t)*k),y,Math.sin(t)*k),n,i%2?.001:l*.045)})
    for(let i=0;i<m;i++)shut([top,ends[i],ends[i+1]],what)
  }
  // The flat ring between two outlines with the same number of points.
  function rim(outer,inner,what,way=face(outer[0],outer[outer.length/3|0],outer[outer.length*2/3|0])){
    const q=pen(what),n=outer.length,k=q.n
    for(let i=0;i<n;i++)for(const a of [outer[i],inner[i]])corner(q,a[0],a[1],a[2],way[0],way[1],way[2],a[0],a[1])
    for(let i=0;i<n;i++){const a=k+i*2,b=k+(i+1)%n*2;four(q,a,b,b+1,a+1)}
  }
  // The belly stands a hand above the lower stage, where no light comes. Its
  // normals point up into the black sky, or it would shine with the ground.
  function under(list){const q=pen(COAL),k=q.n;for(const [x,y,z] of list)corner(q,x,y,z,0,1,0,x,z);for(let i=2;i<list.length;i++)three(q,k,k+i-1,k+i)}
  // A strip of tape, 'width' across, laid along points. Hands left it uneven.
  // With 'spot' it has patches of that colour, broader than the rest.
  function tape(points,up,width,what=CREAM,{lift=.003,rag=.12,spot=null,every=.12}={}){
    const q=pen(what);let run=0,last=-1
    for(let k=0;k+1<points.length;k++){
      const a=points[k],b=points[k+1],l=far(a,b),n=Math.max(1,Math.round(l/(low?every*5:every))),x=unit(cross(up,add(b,a,-1)))
      for(let i=k?1:0;i<=n;i++){
        const bit=spot&&roll()<.34,c=add(mix(a,b,i/n),up,lift),w=width/2*(bit?1.6:1)*(1+rag*(roll()*2-1)),o=width*rag*.4*(roll()*2-1),s=q.n
        for(const d of [o-w,o+w])corner(q,c[0]+x[0]*d,c[1]+x[1]*d,c[2]+x[2]*d,up[0],up[1],up[2],d,run+l*i/n,bit?spot:undefined)
        if(last>=0)four(q,last,s,s+1,last+1)
        last=s
      }
      run+=l
    }
  }
  const amber=(points,up,width=.009,how)=>tape(points,up,width,RUST,{lift:.012,rag:.8,spot:AMBER,every:.045,...how})
  // A strip along the edge between two faces of a box around 'heart'.
  function seam(a,b,heart,width,what=CREAM,how){const n=add(mix(a,b,.5),heart,-1),e=unit(add(b,a,-1));tape([a,b],unit(add(n,e,-dot(n,e))),width,what,{lift:.006,...how})}
  // The head of a rivet, or any other small bump: four faces round a point.
  function cap([x,y,z],up,s,rgb=RIVET){
    const q=pen(rgb),[a,b,c]=up,[[d,e,f],[g,h,i]]=frame(up),k=q.n
    for(let n=0;n<4;n++){
      const [m,o]=QUARTER[n],X=d*m+g*o,Y=e*m+h*o,Z=f*m+i*o
      corner(q,x+X*s+a*.0012,y+Y*s+b*.0012,z+Z*s+c*.0012,(a+X*.8)*.781,(b+Y*.8)*.781,(c+Z*.8)*.781,0,0);three(q,k+n,k+(n+1)%4,k+4)
    }
    corner(q,x+a*s*.5,y+b*s*.5,z+c*s*.5,a,b,c,0,0)
  }
  function rivets(a,b,up,{gap=.05,size=.006,rgb=RIVET,always=false}={}){
    if(low&&!always)return
    const n=Math.max(1,Math.round(far(a,b)/gap/(low?2:1)))
    for(let i=0;i<=n;i++)cap(mix(a,b,i/n),up,size*(low?1.5:1),rgb)
  }
  // Round things: a straight rod, and a turned piece. The profile of the latter
  // is [radius,height,colour?] from its foot upward, and downward again inside.
  // 'slip' moves its covering along it, so that no two look the same.
  const frame=way=>{const x=unit(cross(Math.abs(way[1])>.9?[1,0,0]:[0,1,0],way));return [x,cross(way,x)]}
  function rod(a,b,r,what=WHITE,sides=7,end=r){
    const way=unit(add(b,a,-1)),[x,y]=frame(way),n=low?Math.min(5,sides):sides,l=far(a,b),q=pen(what),k=q.n
    for(let i=0;i<=n;i++){
      const t=i/n*Math.PI*2,c=Math.cos(t),s=Math.sin(t),X=x[0]*c+y[0]*s,Y=x[1]*c+y[1]*s,Z=x[2]*c+y[2]*s
      corner(q,a[0]+X*r,a[1]+Y*r,a[2]+Z*r,X,Y,Z,t*r,0);corner(q,b[0]+X*end,b[1]+Y*end,b[2]+Z*end,X,Y,Z,t*r,l)
      if(i<n)four(q,k+i*2,k+i*2+2,k+i*2+3,k+i*2+1)
    }
  }
  function spin(profile,from,way,what,sides=16,uneven=0,slip=0){
    way=unit(way);const [x,y]=frame(way),n=Math.max(5,Math.round(sides*(low?.6:quality==='high'?1.4:1))),q=pen(what),k=q.n,rows=profile.length
    const slope=profile.map((p,j)=>{const a=profile[Math.max(0,j-1)],b=profile[Math.min(rows-1,j+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [(b[1]-a[1])/l,-(b[0]-a[0])/l]})
    for(let i=0;i<=n;i++){
      const t=i%n/n*Math.PI*2,c=Math.cos(t),s=Math.sin(t),X=x[0]*c+y[0]*s,Y=x[1]*c+y[1]*s,Z=x[2]*c+y[2]*s
      for(let j=0;j<rows;j++){
        const [r0,h,rgb]=profile[j],[a,b]=slope[j],r=uneven?r0*(1+uneven*Math.sin(t*2+j*2.4)*Math.cos(t*3+j)):r0
        corner(q,from[0]+X*r+way[0]*h,from[1]+Y*r+way[1]*h,from[2]+Z*r+way[2]*h,X*a+way[0]*b,Y*a+way[1]*b,Z*a+way[2]*b,i/n*Math.PI*2*r0,h+slip,rgb??q.rgb)
        if(i<n&&j+1<rows){const e=k+i*rows+j;four(q,e,e+rows,e+rows+1,e+1)}
      }
    }
  }
  // Foil wrapped round something: rings of [middle, direction, radius], crumpled
  // between them, and every small face flat. Hands and film have stained it.
  function wrap(rings,{sides=11,deep=.011,size=.05,rows=1,tint=worn}={}){
    const lump=folds(seed+=3,{size,depth:deep}),n=rings.length-1,o=roll()*3
    weave((u,v)=>{
      const t=Math.min(n-1e-6,v*n),i=t|0,A=rings[i],B=rings[i+1],k=t-i,c=mix(A[0],B[0],k),[x,y]=frame(unit(mix(A[1],B[1],k))),a=u*Math.PI*2,r=A[2]+(B[2]-A[2])*k
      const R=r+(u>0&&u<1?lump(a*r*1.1+o,v*n*.1+o):0)*(v>0&&v<1?1:.5);return add(add(c,x,Math.cos(a)*R),y,Math.sin(a)*R)
    },low?6:sides,n*(low?1:rows),bare(),{facets:true,tint})
  }
  const ball=(a,r,what=WHITE)=>spin([[0,-r],[r*.8,-r*.6],[r,0],[r*.8,r*.6],[0,r]],a,[0,1,0],what,8)
  // A box round 'm' with its own three directions.
  function box(m,[x,y,z],w,h,d,what){
    const q=pen(what)
    for(const [n,a,b,i,j,l] of [[x,y,z,w,h,d],[y,z,x,h,d,w],[z,x,y,d,w,h]])for(const s of [1,-1]){
      const c=add(m,n,s*i/2),k=q.n
      for(const [e,f] of [[-1,-1],[1,-1],[1,1],[-1,1]])corner(q,...add(add(c,a,e*s*j/2),b,f*l/2),n[0]*s,n[1]*s,n[2]*s,e*j/2,f*l/2)
      four(q,k,k+1,k+2,k+3)
    }
  }
  const square=[[1,0,0],[0,1,0],[0,0,1]]
  // A flat bar with an edge, along points. 'ups' tells where its broad face looks.
  function strap(points,ups,wide,thick,what){
    for(let k=0;k+1<points.length;k++){const a=points[k],b=points[k+1],u=ups[k]??ups[0],y=unit(add(b,a,-1)),z=unit(add(u,y,-dot(u,y)));box(mix(a,b,.5),[cross(y,z),y,z],wide,far(a,b)+thick,thick,what)}
  }
  // A flat outline with round corners.
  function rounded(corners,r){
    const n=low?3:6,out=[]
    corners.forEach((c,i)=>{
      const a=unit(add(corners[(i+corners.length-1)%corners.length],c,-1)),b=unit(add(corners[(i+1)%corners.length],c,-1)),half=Math.acos(Math.max(-1,Math.min(1,dot(a,b))))/2
      const p=add(c,a,r/Math.tan(half)),q=add(c,b,r/Math.tan(half)),o=add(c,unit(add(a,b)),r/Math.sin(half))
      for(let k=0;k<=n;k++)out.push(add(o,unit(add(mix(p,q,k/n),o,-1)),r))
    })
    return out
  }

  midsection();tank();bay();cabin();thrusters();roof();aerials();close(goes)
  deflectors();close(stays)
  const hatch=swing(),dish=steerable()

  // --- The middle of the ship ------------------------------------------------
  // Thin sheets stand off its frames, folded from corner to corner.
  function midsection(){
    const left={ta:[1.377,5.773,-.828],tf:[1.35,5.76,.81],ma:[1.366,5.101,-.8],mf:[1.36,5.09,.81],c1:[1.568,5.086,-.312],c2:[1.543,5.088,.274],d1:[1.572,4.657,-.305],d2:[1.552,4.66,.27],ba:[1.4,4.7,-.82],bf:[1.4,4.7,.81],u1:[1.383,5.76,-.3],u2:[1.378,5.76,.224],ra:[.79,6.13,-.82],rf:[.785,6.105,.81]}
    // The other side is written with x turned round, so that both read alike.
    const right={ta:[1.397,5.75,-.836],tf:[1.411,5.744,.777],ma:[1.397,5.07,-.83],mf:[1.397,5.079,.778],c1:[1.588,5.058,-.297],c2:[1.583,5.068,.246],d1:[1.575,4.651,-.294],d2:[1.578,4.65,.237],ba:[1.399,4.66,-.85],bf:[1.395,4.672,.727],u1:[1.41,5.735,-.3],u2:[1.41,5.735,.24],ra:[.79,6.13,-.82],rf:[.79,6.105,.81],
      fa:[1.399,4.442,-.857],ff:[1.41,4.3,.74],e1:[1.693,4.503,-.314],e2:[1.652,4.515,.228],ga:[1.526,4.015,-.844],g1:[1.9,3.978,-.314],g2:[1.899,4.003,.227],gf:[1.329,4.027,.747],h1:[1.715,3.54,-.3],h2:[1.715,3.54,.24],ha:[1.5,3.45,-.81],hf:[1.5,3.45,.78]}
    for(const [s,p] of [[1,left],[-1,right]]){
      const list=names=>side(s,names.split(' ').map(k=>p[k])),heart=[s*.6,4.9,0]
      for(const f of ['mf c2 tf','c2 u2 tf','c2 c1 u1 u2','c1 ma ta','c1 ta u1','bf d2 c2 mf','d2 d1 c1 c2','d1 ma c1','d1 ba ma','tf ta ra rf'])plate(list(f),'panel_tan',{bend:.016,size:.34})
      if(s<0){
        // The Sun grazes the lower ones, and a deep dent would throw waves there.
        for(const f of ['e1 fa ba d1','g1 ga fa e1','e2 e1 d1 d2','g2 g1 e1 e2','ff e2 d2 bf','gf g2 e2 ff','h1 ha ga g1'])plate(list(f),'panel_tan',{bend:.003,size:.3})
        // Five dents that AS11-40-5922 shows.
        const flank=[-.97,.25,0];for(const [at,n,way,l] of [[[-1.44,5.61,-.38],flank,[0,-1,.1],.17],[[-1.42,5.7,.02],flank,[0,-1,-.35],.15],[[-1.43,5.66,.5],flank,[0,-.3,1],.14],[[-1.49,5.44,.47],flank,[0,-.5,.8],.13],[[-1.68,4.44,-.3],[-.82,.32,-.48],[-.1,-.8,-.7],.24]])dent(at,n,way,l)
        for(const f of ['g2 g1 h1 h2','gf g2 h2 hf'])plate(look(list(f),[-1,0,.3]),black)
        for(const [a,b] of [['g1','h1'],['g2','h2'],['gf','g2']])seam(...list(a+' '+b),[s*1.2,4,0],.014,PALE)
      }else shut([add(p.c1,[.006,.004,0]),add(p.c1,[.006,-.002,0]),add(p.c2,[.008,-.02,0]),add(p.c2,[.008,.002,0])],COAL)
      // A small white scoop on each side. What it is for has not been found.
      spin([[.037,0],[.034,.014],[.02,.028],[0,.032]],s>0?[1.561,4.944,-.17]:[-1.581,4.929,-.208],[s,.1,0],BRIGHT,9)
      // Where sheets meet, a dark line; where hands closed it, a strip of tape.
      for(const f of ['ma c1','c1 c2','c2 mf','c1 u1','c2 u2','c1 d1','c2 d2']){
        const [a,b]=list(f);seam(a,b,heart,.009,DARK,{lift:.004,rag:.5})
        if(!low)for(let i=0;i<2;i++){const m=mix(a,b,.1+roll()*.8);seam(m,add(m,unit(add(b,a,-1)),.03+roll()*.05),heart,.016,PALE,{lift:.007})}
      }
      seam(...list('ta tf'),heart,.012,PALE);seam(...list('ra rf'),[0,4.9,0],.009,PALE)
    }
    // The aft wall, with a bright strip down its crew-left corner. Below the
    // equipment bay everything is black.
    const z=-.832,back=(list,what,d=0,how)=>plate(look(list.map(([x,y])=>[x,y,z-d]),[0,0,-1]),what,{bend:.01,step:.16,...how})
    back([[1.375,5.1],[0,5.1],[0,5.77],[1.375,5.77]],'panel_lavender');back([[0,5.1],[-1.396,5.1],[-1.396,5.75],[0,5.77]],'panel_lavender')
    back([[1.375,5.77],[-1.396,5.75],[-.79,6.13],[.79,6.13]],'panel_lavender')
    shut(look([[1.375,4.6,z],[-1.396,4.6,z],[-1.396,5.1,z],[1.375,5.1,z]],[0,0,-1]),'panel_lavender');shut(look([[1.375,3.45,z],[-1.396,3.45,z],[-1.396,4.6,z],[1.375,4.6,z]],[0,0,-1]),black)
    tape([[1.366,5.77,z],[1.372,4.72,z],[1.38,4.3,z]],[0,0,-1],.02,CREAM,{lift:.006});rivets([1.366,5.74,z-.007],[1.372,4.72,z-.007],[0,0,-1],{gap:.11,size:.007})
    tape([[1.37,5.773,z],[.79,6.132,z],[-.79,6.132,z],[-1.39,5.752,z]],[0,0,-1],.009,PALE,{lift:.005})
    // Thin rods that braced the two stages against each other cross it low on
    // crew right, seen in AS11-40-5922 and 5927.
    for(const [a,b] of [[[-1.381,4.431,-.85],[-.43,3.85,-.852]],[[-1.492,4.006,-.842],[-1.033,3.472,-.866]],[[-.523,3.871,-.862],[-1.229,3.709,-.847]]])rod(a,b,.0085,[.24,.19,.175],5)
    // The foot of the aerial for the walk stands before a pale plate, under a
    // small open hood.
    back([[.4,5.76],[-.545,5.76],[-.545,6.095],[.4,6.115]],COOL,.012,{bend:.005});tape([[.42,6.12,z-.014],[.4,5.7,z-.014]],[0,0,-1],.03,CREAM)
    shut(look([[-.1,6.1,z-.04],[-.47,6.09,z-.04],[-.47,6.165,z+.02],[-.1,6.175,z+.02]],[0,-.3,-1]),COAL)
    strap([[-.09,6.178,z+.01],[-.475,6.168,z+.01]],[[0,1,-.2]],.1,.01,WHITE);for(const x of [-.1,-.22,-.345,-.468])strap([[x,6.1,z-.04],[x,6.17,z-.03]],[[0,0,-1]],.02,.012,PALE)
    // The front wall, seen over the brow: tan beside the cabin, black farther out.
    const f=.808;shut([[-1.4,3.45,f],[1.17,3.45,f],[1.2,4.72,f],[-1.4,4.72,f]],black);shut([[-1.4,4.72,f],[1.36,4.72,f],[1.35,5.76,f],[-1.405,5.745,f]],black);shut([[-1.405,5.745,f],[1.35,5.76,f],[.785,6.105,f],[-.785,6.105,f]],black)
    const tan=[[.47,6.08],[.5,5.74],[.806,5.63],[.896,5.545],[.925,5.615],[1.017,5.927],[.77,6.09]]
    shut(tan.map(([x,y])=>[x,y,f+.006]),'panel_tan');shut([[-.475,6.08],[-.907,6.075],[-1.06,5.826],[-.921,5.448],[-.495,5.741]].map(([x,y])=>[x,y,f+.006]),'panel_tan')
    tape([[.925,5.615,f],[1.017,5.927,f]],[0,0,1],.012,PALE,{lift:.01});for(let i=0;i<6;i++)cap([.49+i*.045,6.092+roll()*.006,f],[0,1,0],.007+roll()*.007,BRIGHT)
    // Its belly and its roof.
    under([[-1.5,3.45,-.83],[1.4,3.45,-.83],[1.4,3.45,.8],[-1.5,3.45,.8]])
    plate(look([[.785,6.105,.8],[.79,6.13,-.82],[-.79,6.13,-.82],[-.785,6.105,.8]],[0,1,0]),'panel_tan',{step:.25})
  }

  // The big fuel tank stands out on crew left under flat plates with taped
  // seams. The smaller one on the other side is part of the midsection above.
  function tank(){
    const p=[[2.06,4.7],[2.49,4.29],[2.49,3.67],[2.1,3.27]],q=[[1.88,4.19],[2.01,4.07],[2.01,3.89],[1.86,3.27]],heart=[1.7,4,0]
    const P=(i,s)=>[...p[i],s*.27],Q=(i,s)=>[...q[i],s*.82],how={bend:.012,size:.3}
    for(let i=0;i<3;i++){
      plate([P(i+1,1),P(i+1,-1),P(i,-1),P(i,1)],i===1?'panel_tan':'panel_lavender',how)
      plate([Q(i+1,1),P(i+1,1),P(i,1),Q(i,1)],black,how)
      // The lowest one on the aft end is folded along a line from corner to corner.
      if(i<2)plate([P(i+1,-1),Q(i+1,-1),Q(i,-1),P(i,-1)],'panel_lavender',how);else{plate([P(3,-1),Q(3,-1),Q(2,-1)],'panel_lavender',how);plate([P(3,-1),Q(2,-1),P(2,-1)],'panel_lavender',how)}
    }
    const d1=[1.572,4.657,-.305],d2=[1.552,4.66,.27],ba=[1.4,4.7,-.82],bf=[1.4,4.7,.81],out=(l,way,what='panel_tan')=>plate(look(l,way),what,how)
    out([P(0,1),P(0,-1),d1,d2],[0,1,0]);out([P(0,-1),Q(0,-1),d1],[0,1,-1]);out([d1,Q(0,-1),ba],[1,1,-.2]);out([P(0,1),Q(0,1),d2],[0,1,1]);out([d2,Q(0,1),bf],[1,1,.2])
    out([Q(3,-1),[1.37,3.3,-.82],ba,Q(0,-1)],[0,0,-1],'panel_lavender');shut(look([Q(3,-1),Q(0,-1),Q(1,-1),Q(2,-1)],[0,0,-1]),'panel_lavender')
    // In front the black wall ends low. Above it a sheet of bare metal leans
    // back into the ship: from the west it mirrors the ground, from the north
    // the shadow of the lander.
    shut([[1.17,3.3,.82],[1.86,3.27,.82],[2.01,3.89,.82],[1.95,3.97,.82],[1.17,3.75,.82]],black);shut([[1.95,3.97,.82],[2.01,3.89,.82],[2.01,4.07,.82],[1.88,4.2,.82]],black)
    const sheet=like('aluminium_grey','sheet',[.58,.56,.55],.34),stiff={bend:.014,size:.42,swell:.01,step:.07,pin:.12,soft:true},a=[1.09,3.95,.45],b=[1.562,4.11,.53],c=[1.95,4,.75],d=[1.88,4.205,.822],e=[1.59,4.425,.822],f=[1.2,4.722,.822]
    plate([a,b,e,f],sheet,stiff);plate([b,c,d,e],sheet,{...stiff,bend:.006,swell:.002})
    rivets([1.54,4.14,.56],[1.565,4.41,.825],[0,-.4,.9],{gap:.045,rgb:GREY});rivets(add(a,[.05,.04,.025]),add(b,[-.03,.03,.02]),[0,-.4,.9],{gap:.06,rgb:GREY});rivets(add(f,[.03,-.04,.004]),add(d,[-.03,-.01,.004]),[0,-.1,1],{gap:.07,rgb:GREY})
    shut([[1.17,3.4,.4],[2,3.4,.4],[2,4.4,.4],[1.17,4.7,.4]],COAL);shut([[1.18,3.4,.82],[1.18,3.4,.4],[1.2,4.72,.4],[1.2,4.72,.82]],black);shut([[1.17,3.75,.82],[1.95,3.97,.82],[1.95,3.97,.4],[1.17,3.75,.4]],COAL)
    shut([[1.324,4.656,.826],[1.444,4.552,.826],[1.448,4.728,.826],[1.331,4.739,.826]],'panel_tan');tape([[1.2,4.735,.826],[1.88,4.215,.826]],[0,0,1],.016,PALE,{lift:.004})
    // A polished pipe with flutes comes out from under the cabin and ends behind
    // the wall. The flutes draw light and dark lines along it.
    const pipe=[[[.69,3.563,1.56],.047],[[1.25,3.843,.9],.06],[[1.62,4.01,.55],.068]],shine=bare([.6,.58,.56])
    for(let i=0;i<2;i++){
      const [a,r]=pipe[i],[b,R]=pipe[i+1],[x,y]=frame(unit(add(b,a,-1)))
      weave((u,v)=>{const t=u*Math.PI*2,k=(r+(R-r)*v)*(1+.075*Math.cos(t*7+.6));return add(add(mix(a,b,v),x,Math.cos(t)*k),y,Math.sin(t)*k)},low?14:42,1,shine)
    }
    amber([0,1,2,3,4,5,6,7,8].map(i=>{const [a,r]=pipe[0],[x,y]=frame(unit(add(pipe[1][0],a,-1))),t=i*Math.PI/4;return add(add(a,x,Math.cos(t)*r*1.06),y,Math.sin(t)*r*1.06)}),[-.4,-.3,.8],.022)
    shut([[1.563,3.9,.62],[1.697,3.81,.62],[1.714,3.914,.62],[1.683,4.02,.62]],WHITE)
    spin([[.046,0],[.046,.012],[.03,.05],[.02,.085],[0,.09]],[1.234,3.698,.82],[0,0,1],[.24,.225,.2],14)
    // A small pale flap on the side of the drum, purpose not found.
    shut(rounded([[1.2,4.32,1.09],[1.235,4.32,1.0],[1.235,4.44,.99],[1.2,4.44,1.08]],.018),PALE)
    under(look([[1.17,3.3,.82],[1.17,3.3,-.82],Q(3,-1),P(3,-1),P(3,1),Q(3,1)],[0,-1,0]))
    // Most edges are taped. Some have only a row of small rivets.
    const strip=(a,b)=>seam(a,b,heart,.013,CREAM),dots=(a,b)=>{const n=unit(add(mix(a,b,.5),heart,-1));rivets(add(mix(a,b,.04),n,.004),add(mix(a,b,.96),n,.004),n,{gap:.05,size:.0045})}
    for(const s of [-1,1]){
      for(const [a,b] of [[P(0,s),P(1,s)],[P(1,s),P(2,s)],[P(1,s),Q(1,s)],[P(0,s),Q(0,s)],[Q(0,s),Q(1,s)],[Q(1,s),Q(2,s)],[Q(2,s),Q(3,s)]])strip(a,b)
      for(const [a,b] of [[P(2,s),Q(2,s)],[P(2,s),P(3,s)],[Q(2,s),P(3,s)]])dots(a,b)
    }
    for(let i=0;i<4;i++)strip(P(i,1),P(i,-1));strip(P(0,-1),d1);strip(Q(0,-1),ba)
    for(const [u,v] of [[.3,.5],[.72,.4],[.5,.8]])cap(add(mix(mix(P(1,1),P(1,-1),u),mix(P(2,1),P(2,-1),u),v),[1,0,0],.012),[1,0,0],.008,DARK)
  }

  // The aft equipment bay: pale plates so thin that every seam gapes in waves.
  function bay(){
    const z=-1.782,out=[0,0,-1],on=(x,y,d=0)=>[x,y,z-d],crest=x=>{const a=Math.abs(x);return a>.46?5.46-(a-.46)*.49:5.46}
    shut(look([on(1.03,3.94,-.02),on(-1.04,3.94,-.02),on(-1.04,5.19,-.02),on(-.46,5.45,-.02),on(.46,5.45,-.02),on(1.03,5.19,-.02)],out),COAL)
    // Two plates above, four below. Each edge draws back a few millimetres and
    // lifts off in waves, nowhere the same.
    const sill=x=>4.98+(x<0?-x:0)*.017,near=t=>(t<.5?1:-1)*Math.max(0,1-Math.min(t,1-t)*8),rise=(t,k)=>.017*Math.max(0,Math.sin(t*5.3+k))**2,rim9=t=>Math.max(0,1-t*9)
    function lay(x0,x1,foot,head,rgb){
      const wave=folds(seed+=3,{size:.42,depth:.009}),k=roll()*6,o=roll()*2
      weave((u,v)=>{
        const x=x0+(x1-x0)*u,y0=foot(x),y=y0+(head(x)-y0)*v,e=ease(Math.min(u,1-u,v,1-v)*6),loose=rise(v,k)*rim9(u)+rise(v,k+2)*rim9(1-u)+rise(u*1.4,k+4)*rim9(v)+rise(u*1.4,k+1)*rim9(1-v)
        return on(x-near(u)*(.002+.003*Math.sin(v*7+k)),y+near(v)*(.002+.003*Math.sin(u*6+k)),.002+e*(wave(u+o,v*1.4)+.007)+loose)
      },steps(x0-x1,.075),steps(1,.08),rgb,{uv:[0,0,1,1],tint:(u,v)=>{const g=1+.03*Math.sin(u*4+k)+.03*Math.sin(v*6+k*2);return rgb.map(c=>c*g)}})
    }
    lay(1.03,-.185,sill,crest,COOL);lay(-.185,-1.035,sill,crest,WARM)
    lay(1.03,.545,()=>3.937,sill,COOL);lay(.545,0,()=>3.935,sill,WARM);lay(0,-.558,()=>3.935,sill,COOL);lay(-.558,-1.035,()=>3.937,sill,WARM)
    // Pale tape closes the upright seams of the lower ones. Tabs hold the corners.
    for(const x of [.545,0,-.558])tape([on(x,3.95),on(x,4.97)],out,.006,[.225,.24,.245],{lift:.013,rag:.5,every:.07})
    for(const [x,y] of [[.545,4.97],[0,4.97],[-.558,4.985],[-.185,4.985],[.99,4.96],[-1.0,4.99],[.545,4.42],[0,4.36],[-.558,4.4],[.545,3.97],[0,3.965],[-.558,3.97],[.14,5.4],[-.62,5.3],[.99,4.3],[-1.0,4.2]])spin([[.013,-.002],[.013,.004],[0,.005]],on(x,y,.013),out,[.165,.18,.2],8)
    if(!low)for(let i=0;i<9;i++)cap(on(roll()*1.9-.95,4.05+roll()*1.1,.016),out,.004,[.12,.11,.105])
    // A narrow rim follows the crest, with half-round tabs that come down over the plates.
    tape([on(1.03,5.182),on(.46,5.459),on(-.46,5.459),on(-1.035,5.178)],out,.018,[.26,.27,.27],{lift:.02,rag:.08})
    for(const [x,y] of [[.81,5.285],[.53,5.421],[.378,5.455],[.178,5.455],[-.173,5.455],[-.36,5.455],[-.52,5.426],[-.81,5.284]])shut(look([0,1,2,3,4,5,6].map(i=>{const a=Math.PI*(1+i/6);return on(x+.028*Math.cos(a),y+.03*Math.sin(a),.021)}),out),[.25,.26,.26])
    // Pale blue tape at the crew-left end of the upper seam.
    tape([on(1.012,4.995),on(1.01,5.17)],out,.04,[.19,.215,.24],{lift:.016});tape([on(-1.035,4.98),on(-1.035,5.165)],out,.018,[.12,.125,.145],{lift:.018,rag:.7,every:.03})
    // A small brown cover, pressed in the shape of a capsule.
    const lean=Math.sin(-.28),pill=(r,d)=>Array.from({length:16},(_,i)=>{const a=i/16*Math.PI*2,y=r*Math.sin(a)+(Math.sin(a)>=0?1:-1)*.036;return on(.8-r*Math.cos(a)-lean*y,4.13+y,d)})
    rim(pill(.047,.016),pill(.034,.022),WARM);shut(look(pill(.034,.022),out),[.23,.15,.085]);if(!low)for(const a of pill(.041,.02))cap(a,out,.003,[.09,.07,.05])
    shut(look([on(-.36,5.33,.017),on(-.4,5.33,.017),on(-.4,5.3,.017),on(-.36,5.3,.017)],out),DARK)
    // Up both sides a plain edge, then a column of crinkled foil held by tape.
    for(const s of [1,-1]){
      plate(look([on(s*1.032,3.94),on(s*1.18,4.05),on(s*1.158,5.1),on(s*1.032,5.18)],out),WARM,{bend:.006});rivets(on(s*1.07,4,.012),on(s*1.06,5.1,.012),out,{gap:.19,size:.007,rgb:GREY})
      const a=on(s*1.18,4.06),b=on(s*1.305,4.15),c=on(s*1.287,5.02),d=on(s*1.16,5.085)
      crumple(look([a,b,c,d],out),{step:.024});amber([a,d],out,.01);amber([b,c],out,.01)
      // The side of the bay.
      plate(look([[s*1.305,4.15,z],[s*1.33,4.05,-.84],[s*1.37,4.62,-.84],[s*1.297,4.58,z]],[s,0,0]),SHADE);plate(look([[s*1.297,4.58,z],[s*1.37,4.62,-.84],[s*1.37,5.02,-.84],[s*1.287,5.02,z]],[s,0,0]),'panel_lavender')
      tape([[s*1.305,4.585,z+.02],[s*1.376,4.625,-.86]],[s,0,0],.01,PALE,{lift:.004})
    }
    spin([[.066,0],[.066,.007],[.042,.01]],on(-1.13,4.765,.004),out,BRIGHT,20);crumple(look([on(-1.07,4.72,.012),on(-1.17,4.715,.012),on(-1.2,4.83,.02),on(-1.09,4.81,.012)],out),{step:.017,bend:.024,size:.03,tint:mixed([.4,DULL],[.35,BRONZE],[.25,[.12,.09,.08]])},bare())
    // Its roof falls to both sides: grey on crew left, crinkled foil on crew right.
    const f=-.835
    plate(look([[.455,5.462,z],[.455,5.48,f],[-.455,5.48,f],[-.455,5.462,z]],[0,1,0]),'panel_lavender',{step:.25})
    plate(look([[.455,5.462,z],[.455,5.48,f],[1.37,5.02,f],[1.287,5.02,z]],[1,2,0]),'panel_lavender',{bend:.008});crumple(look([[-.455,5.462,z],[-.455,5.48,f],[-1.37,5.02,f],[-1.287,5.02,z]],[-1,2,0]),{step:.08,bend:.02,size:.13})
    // A pale dome stands on it, and a white cone, probably the rear
    // one of the two small aerials that were used in flight.
    spin([[.045,0],[.041,.02],[.025,.042],[0,.05]],[.48,5.468,-1.53],[.2,1,0],PALE,10)
    const tip=[1.162,5.433,-.859],base=[1.25,5.244,-.98],up=add(tip,base,-1);spin([[.024,0],[.018,.05],[.009,.16],[0,.241]],base,up,BRIGHT,9);rod(base,add(base,up,-.7),.007,DARK,5)
    // Its floor is ribbed sheet that runs forward and in.
    // Sunlight thrown up by the foil on the deck below makes it glow brown in
    // AS11-40-5924 and 5927. Our light does not bounce like that, so its paint is
    // much lighter than the real one. The Sun itself never reaches it.
    const n=low?24:90,rib=(x,k)=>[x*(1-.6*k),3.934-.072*k,z+1.022*k],lit=[1.5,.76,.6],glow=[1.1,.66,.52]
    weave((u,v)=>{const [x,y,w]=rib(-1.035+2.055*u,v);return [x,y-(Math.round(u*n)&1)*.0038,w]},n,1,lit,{facets:true})
    strap([[0,3.923,-1.76],[-.02,3.855,-.78]],[[0,-1,0]],.045,.012,lit)
    for(const s of [1,-1]){shut(look([[s*1.03,3.934,z],[s*.41,3.862,-.76],[s*1.33,3.8,-.84],[s*1.3,4.1,z]],[0,-1,0]),glow);strap([[s*1.03,3.925,-1.76],[s*.414,3.852,-.78]],[[0,-1,0]],.02,.012,lit)}
    crumple(look([on(-.62,3.93),on(-.98,3.93),[-.9,3.84,z+.07],[-.62,3.87,z+.05]],[0,-1,-1]),null,burnt);tape([on(1.03,3.936),on(-1.035,3.936)],out,.012,PALE,{lift:.012})
  }

  // --- The front of the cabin, where the crew stood at their windows ---------
  function cabin(){
    // The cabin is a drum 2.34 m across that lies fore and aft. The wall with
    // the window leans back: 'glass' tells how far forward it is at a place.
    const mid=4.5,R=1.19,glass=(x,y)=>(-.0146-.718*x+.29*y)/.632,arc=a=>[R*Math.cos(a),mid+R*Math.sin(a)]
    for(const s of [1,-1]){
      const S=list=>side(s,list),f=folds(seed+=3,{size:.3,depth:.01}),dark=(l,how)=>plate(S(l),black,{rows:true,...how})
      // The cheek below the window: one flat sheet on each side of a taped seam.
      // On crew left it ends with the drum, on crew right in a line of its own.
      const brim=s>0?Array.from({length:low?7:11},(_,i,n=low?6:10)=>{const [x,y]=arc(-1.02+i/n*1.04);return [y,x]}):[[3.6,.625],[3.656,.813],[3.717,1.058],[3.759,1.105],[3.804,1.125],[4.028,1.192],[4.28,1.26],[4.561,1.237]]
      const inner=y=>.511+(4.523-y)*.124,outer=s>0?y=>Math.sqrt(Math.max(.01,R*R-(y-mid)**2)):y=>between(brim,y)[1],deep=y=>1.727-.012*(4.523-y)-Math.max(0,3.86-y)*.11
      const cheek=(y0,y1,step,rows)=>weave((u,v)=>{
        const k=s>0?u:1-u,y=rows?rows[Math.round(v*(rows.length-1))]:y0+(y1-y0)*v,a=inner(y),b=Math.max(a+.004,outer(y)),x=a+(b-a)*k,e=ease(Math.min(Math.min(k,1-k)*(b-a)/.06,(y-y0)/.05,(y1-y)/.05))
        return [s*x,y,deep(y)+e*(f(x,y)+.004)+(y0<3.6?-.004:0)]
      },steps(.65,step),rows?rows.length-1:steps(y1-y0,step),s>0?'panel_tan':black,{uv:s>0?[.03,.03,.44,Math.min(.45,y1-y0)]:[0,0,.5,Math.round((y1-y0)*2)/2]})
      const cut=s>0?3.825:4.07,on=(x,y,d=.006)=>[s*x,y,deep(y)+d]
      cheek(cut,4.523,.09);if(s>0)cheek(3.515,cut,.07);else cheek(3.6,cut,.07,[3.6,3.63,3.656,3.69,3.717,3.759,3.804,3.88,3.96,4.028,4.07])
      // The sheets behind, from the edge of a flat face back to the wide middle.
      const hull=line=>weave((u,v)=>{const a=line[Math.round(v*(line.length-1))],k=s>0?u:1-u;return [s*a[0],a[1],a[2]+(.806-a[2])*k]},2,line.length-1,black,{uv:[0,0,1,1]})
      const curve=brim.map(([y,x])=>[x,y,deep(y)]);hull(curve.map(([x,y,z])=>[x,y,z-.004]))
      if(s>0)for(const a of [-.85,-.55,-.25]){const n=[Math.cos(a),Math.sin(a),0],p=z=>[n[0]*(R+.002),mid+n[1]*(R+.002),z];rivets(p(1.66),p(.84),n,{gap:.09})}
      for(const [i,j] of s>0?[[0,1]]:[[0,.22],[.27,.5],[.56,.6],[.66,.93]])tape([on(.505+.685*i,4.518),on(.505+.685*j,4.517)],[0,0,1],s>0?.015:.014,s>0?BRIGHT:[.5,.48,.46],{lift:.008,rag:.5});tape([on(inner(cut),cut),on(outer(cut),cut)],[0,0,1],s>0?.009:.007,s>0?SILVER:[.2,.19,.18],{lift:.008,rag:.6})
      const hem=curve.map(([x,y,z])=>[s*x,y,z]);tape(s>0?hem:hem.slice(1),[0,0,1],s>0?.012:.008,s>0?[.2,.17,.13]:[.12,.1,.1],{lift:.004})
      if(s<0){
        rod([-.64,3.612,1.71],[-1.06,3.714,1.716],.004,PALE,5);for(const y of [4.49,4.1,4.04])rivets(on(inner(y)+.02,y,.012),on(outer(y)-.03,y,.012),[0,0,1],{gap:.055})
        const heart=[-.86,4.14,1.73];for(let i=1;i<7;i++)rivets(mix(hem[i],heart,.07),mix(hem[i+1],heart,.07),[0,0,1],{gap:.06})
      }else{rivets(on(.6,3.87,.012),on(.95,3.87,.012),[0,0,1],{gap:.12,rgb:DARK});for(const i of [1,4,7])if(hem[i+1])amber([hem[i],mix(hem[i],hem[i+1],.5)],[0,0,1],.02,{lift:.007})}
      // A round valve cover on one side, a small horn on the other.
      if(s>0)spin([[.036,0],[.036,.008],[.03,.014],[0,.016]],on(.7,3.93),[0,0,1],[.16,.15,.16],6);else spin([[.03,-.01],[.036,.03],[.012,.06],[0,.062]],on(.986,3.85,.012),[0,.25,1],[.15,.13,.12],9)
      // Above the cheek a black face leans back and meets the window along a
      // slanting edge. The window itself looks inward and down.
      const lean=[[1.225,4.525],[1.23,4.68],[1.235,4.89],[1.196,5.03],[1.16,5.06],[1.048,5.09]].map(([x,y])=>[x,y,1.727-.378*(y-4.525)]),fold=[.66,5,1.53],peak=[.929,5.254,1.387]
      shut(look(S([[.51,4.525,1.727],...lean,fold,[.515,4.835,1.61],[.41,4.7,1.664],[.41,4.6,1.7]]),[0,.4,1]),black);shut(look(S([fold,lean[5],peak,[.875,5.243,1.389]]),[0,.6,1]),black);hull([...lean,peak])
      rivets([s*.6,4.56,1.716],[s*1.19,4.56,1.716],[0,.35,.93],{gap:.055});rivets([s*1.2,4.6,1.7],[s*1.2,4.9,1.587],[0,.35,.93],{gap:.055});rivets([s*.56,4.87,1.602],[s*.85,5.2,1.42],[0,.35,.93],{gap:.055})
      // A sliver of sheet on crew left that the Sun reaches through the gap behind
      // it. It looks to the side: AS11-40-5863 and 5866 show it as a white blade,
      // from the foot of the ladder it is hidden.
      if(s>0){const q=pen([.36,.355,.33]),k=q.n;for(const a of [[1.224,5.008,1.499],[1.283,4.742,1.655],[1.27,4.843,1.488],[1.24,4.94,1.47]])corner(q,...a,.6,.3,-.74,0,0);four(q,k,k+1,k+2,k+3)}
      pane(s,glass)
      // The sides of the nose, black below and tan above.
      dark([[.41,4.66,2.245],[.41,4.7,1.668],[.423,5.361,1.957],[.405,5.36,2.212]],{bend:.006})
      plate(S([[.405,5.36,2.212],[.423,5.361,1.957],[.392,5.736,2.007],[.34,5.7,2.18]]),'panel_tan',{bend:.005});tape(S([[.427,5.357,1.963],[.397,5.732,2.015]]),[s*.75,.1,.65],.022,COAL,{lift:.006})
      rivets([s*.424,5.4,1.98],[s*.402,5.7,2.02],[s*.75,.1,.65],{gap:.045,size:.005,rgb:WHITE});rivets([s*.402,4.72,2.25],[s*.398,5.34,2.217],[0,0,1],{gap:.05})
      // The brow, a long tan plate over the window that ends in a curve.
      const brow=[[.392,5.738,2.006],[.51,5.69,1.872],[.6,5.635,1.77],[.7,5.575,1.658],[.78,5.51,1.566],[.86,5.42,1.472],[.94,5.32,1.378]],wave=folds(seed+=3,{size:.3,depth:.01})
      weave((u,v)=>{const k=s>0?u:1-u,a=mix([.425,5.36,1.957],[.929,5.254,1.387],k),b=along(brow,k),e=ease(Math.min(k,1-k,v,1-v)*5)*(wave(k*.8,v*.4)+.004);return [s*(a[0]+(b[0]-a[0])*v+.747*e),a[1]+(b[1]-a[1])*v,a[2]+(b[2]-a[2])*v+.665*e]},steps(.8,.1),steps(.3,.1),'panel_tan',{uv:[.03,.03,.45,.35]})
      if(s>0)spin([[.042,0],[.042,.004],[0,.006]],[.596,5.533,1.822],[.74,-.03,.66],[.07,.055,.045],14)
      for(const [x,y,z] of [[.52,5.45,1.875],[.68,5.45,1.71],[.8,5.38,1.565],[.47,5.62,1.94]])cap([s*(x+.01),y,z+.012],[s*.74,-.03,.66],.007,DARK)
      // Behind the brow lies a dark valley beside the raised middle of the roof.
      dark(brow.filter((_,i)=>i%3===0).slice(0,2).concat([[.68,5.55,.81],[.4,5.72,.81]]),{bend:.006});dark([brow[3],brow[6],[.96,5.31,.81],[.68,5.55,.81]],{bend:.006})
      dark([[.372,5.985,1.985],[.392,5.73,2.0],[.4,5.72,.81],[.372,s>0?5.975:6.05,.81]],{bend:.006});dark([[.933,5.239,1.39],[.933,5.239,.806],[.96,5.31,.81],[.94,5.32,1.378]],{bend:0})
      recess(s,S)
    }
    // The nose: a black front with a row of rivets up its middle line.
    plate([[-.405,4.7,2.236],[.405,4.655,2.251],[.4,5.36,2.212],[-.4,5.36,2.212]],black,{bend:.007,size:.4});plate([[-.4,5.36,2.212],[.4,5.36,2.212],[.335,5.6,2.198],[-.335,5.6,2.198]],black,{bend:.004})
    rivets([0,5.19,2.22],[0,5.59,2.204],[0,0,1],{gap:.047,size:.0065,rgb:[.34,.25,.21],always:true});for(const s of [1,-1])rivets([s*.39,4.76,2.246],[s*.385,5.34,2.219],[0,0,1],{gap:.06})
    // Four plates lean back from it to the roof: tan at the corners, bare
    // metal beside them, black in the middle.
    const foot=[[-.335,5.6,2.198],[-.2,5.6,2.2],[.2,5.6,2.2],[.335,5.6,2.198]],head=[[-.404,6.015,1.98],[-.225,6.012,1.997],[.225,6.0,1.997],[.375,5.985,1.985]]
    for(const [i,what] of [[0,'panel_tan'],[1,black],[2,'panel_tan']])plate([foot[i],foot[i+1],head[i+1],head[i]],what,{bend:.005})
    shut([[-.325,5.612,2.202],[-.19,5.605,2.207],[-.085,5.75,2.126],[-.172,5.945,2.042]],[.2,.19,.2]);shut([[.19,5.605,2.207],[.3,5.61,2.204],[.24,5.76,2.136],[.15,5.7,2.158]],[.2,.19,.2])
    for(const s of [1,-1])shut(look([[s*.335,5.6,2.198],[s*.34,5.7,2.18],[s*.392,5.736,2.007],s<0?head[0]:head[3]],[s,0,1]),'panel_tan')
    // The raised middle, with crinkled tape along the edge that the Sun meets.
    plate(look([head[0],head[3],[.372,5.975,.81],[-.4,6.05,.81]],[0,1,0]),black,{step:.25})
    wrap([0,1,2,3,4,5].map(i=>[[-.4,6.03+.012*Math.sin(i*2.1),1.72-.13*i],[0,0,-1],.02+.012*Math.sin(i*3.3)]),{sides:7,rows:3,tint:null})
    // A small round block stands on it, tan, with one flat side to the front and
    // the round one to the crew's right. What it is has not been found.
    spin([[0,.035],[.066,.035],[.066,-.035],[0,-.035]].reverse(),[.1,6.23,1.345],[1,0,0],[.3,.25,.2],12);box([.1,6.09,1.345],square,.05,.2,.05,DARK)
    beacon();fittings()
  }

  // A window: an opening in the black wall, brown tape round it, and a pane.
  function pane(s,glass){
    const way=unit([.718*s,-.29,.632]),flat=([x,y])=>[x,y,glass(x,y)]
    const wall=[[.41,4.7],[.5,4.75],[.94,5.2],[.929,5.254],[.423,5.361]].map(flat),corners=[[.439,5.311],[.511,4.824],[.856,5.23]].map(flat),c=[0,1,2].map(i=>(corners[0][i]+corners[1][i]+corners[2][i])/3)
    // An outline inside or outside the opening, 'd' in front of the wall.
    const at=(k,d)=>{const l=rounded(corners.map(a=>mix(c,a,k)),.036*k).map(a=>add(a,[.718,-.29,.632],d));return s>0?l:l.map(([x,y,z])=>[-x,y,z]).reverse()}
    const hole=at(1,0),q=pen(black),first=q.n,edge=side(s,wall),flatly=l=>l.map(([x,y])=>new T.Vector2(x,y))
    for(const [x,y,z] of [...edge,...hole])corner(q,x,y,z,...way,x,y)
    for(const [i,j,k] of T.ShapeUtils.triangulateShape(flatly(edge),[flatly(hole)]))three(q,first+i,first+j,first+k)
    const band=(a,b,what)=>rim(a,b,what,way)
    band(at(1.05,.004),at(1.008,.005),[.17,.09,.052]);band(at(1.008,.005),at(.98,.004),[.06,.038,.03]);band(at(.98,.004),at(.955,-.012),[.11,.062,.04])
    // Amber tape goes round its two upper corners.
    for(const [a,b,l] of [[0,2,.06],[0,1,.07],[2,0,.07],[2,1,.06]]){const e=unit(add(corners[b],corners[a],-1)),m=k=>{const [x,y,z]=add(corners[a],e,k);return [s*x,y,z]};tape([m(.012),m(.012+l)],way,.016,AMBER,{lift:.007,rag:.4})}
    // Inside the pane there is a second one with a frame of its own, and the
    // dark cabin with a card and a cord that AS11-40-5862 shows.
    band(at(.965,-.012),at(.965,-.055),COAL);band(at(.965,-.05),at(.915,-.05),[.12,.065,.04]);band(at(.915,-.05),at(.96,-.34),COAL);shut(at(.96,-.34),COAL)
    const thing=(list,what)=>shut(look(list.map(([x,y,z])=>[s*x,y,z]),way),what)
    thing([[.543,5.31,1.47],[.603,5.325,1.408],[.609,5.24,1.363],[.541,5.226,1.434]],[.1,.075,.06])
    rod([s*.541,5.37,1.49],[s*.527,5.03,1.36],.006,[.1,.07,.045],5);rod([s*.459,5.2,1.515],[s*.621,5.18,1.322],.009,[.08,.06,.05],5)
    // The pane hangs a little steeper than its wall. Seen from the ladder it
    // mirrors the ground and not the sky.
    const g=pen('window_glass'),n=unit([.718*s,-.325,.632]),o=at(.962,-.008),k0=g.n
    for(const [x,y,z] of o)corner(g,x,y,z,...n,x,y);for(let i=2;i<o.length;i++)three(g,k0,k0+i-1,k0+i)
  }

  // One side of the hollow in front of the hatch. Its wall is loose orange film:
  // dull red in the shade toward the hatch, shining on the rounded front edge,
  // which looks at the ground.
  function recess(s,S){
    const front=[[4.66,.411,2.238],[4.52,.42,2.21],[4.14,.488,2.085],[3.97,.512,1.985],[3.62,.532,1.862]]
    const edge=y=>between(front,y).slice(1),a=folds(seed+=3,{size:.09,depth:.014}),b=folds(seed+=3,{size:.2,depth:.016}),nv=low?10:quality==='high'?40:27
    const at=v=>3.55+1.095*v,round=y=>s>0?.015+.027*ease((4.62-y)/.5):.021+.007*ease((4.16-y)/.12),cheek=y=>[.511+(4.523-y)*.124,1.725]
    weave((u,v)=>{
      const k=s>0?u:1-u,y=at(v),[x,z]=edge(y),b0=[.447,1.715+(4.44-Math.min(4.44,y))*.13],c0=[x-.02,z-round(y)],d=(a(k*.9+s,y*1.3)+b(k*.9,y*.6+s))*Math.min(1,k*6,(1-k)*6)
      return [s*(b0[0]+(c0[0]-b0[0])*k-d),y,b0[1]+(c0[1]-b0[1])*k+d*.3]
    },low?3:quality==='high'?9:6,nv,REDFILM[0][1],{facets:true,tint:mixed(...REDFILM)})
    // On crew left the film hangs loose round a broad edge, in pleats that overlap
    // like shingles, and ends a hand behind it. On crew right it is drawn tight as
    // far as the cheek, and creased only below.
    const ends=(y,part)=>{const [x,z]=edge(y),r=round(y),e=[x-.02+2*r,z-r],c=cheek(y);return [e[0]+(c[0]-e[0])*part,e[1]+(c[1]-e[1])*part]}
    weave((u,v)=>{
      const k=s>0?u:1-u,y=at(v),[x,z]=edge(y),r=round(y);let p,way
      if(k<.64){const q=k/.64*Math.PI;p=[x-.02+r-r*Math.cos(q),z-r+r*Math.sin(q)];way=[-Math.cos(q),Math.sin(q)]}else{p=ends(y,(k-.64)/.36*(s>0?.2:1));way=[1,.4]}
      const held=Math.min(1,k*6,(1-k)*6),loose=s>0?1:.12+.88*ease((4.12-y)/.08),pleat=s>0?.022*((y*6.3+b(k*2,y)*40+9)%1):0,d=((a(k*.5+s,y*1.3)+b(k*.5,y*.6+s))*loose*.6+pleat)*held
      return [s*(p[0]+d*way[0]),y+d*.2,p[1]+d*way[1]]
    },low?6:quality==='high'?16:10,nv,'kapton_copper',{facets:true})
    if(s>0)weave((u,v)=>{const y=at(v),p=mix([...ends(y,.17),0],[...ends(y,1),0],u);return [p[0],y,p[1]]},1,low?3:8,black,{uv:[0,0,.25,1]})
    // Bands hold the film: dark tape on crew left, on crew right two wraps of foil
    // with a pale strap between them.
    for(const y of s<0?[4.09,3.965]:[4.33,3.84]){const [x,z]=edge(y),r=s<0?.034:.043;wrap([-.022,-.008,.008,.022].map((d,i)=>[[s*(x+.002),y+d,z-r+.006],[0,1,0],r*(i%3?1.12:.95)]),{sides:9,deep:.007,size:.03,tint:s<0?null:mixed([.7,RUST],[.3,AMBER])})}
    if(s<0)strap([[-.527,3.99,2.0],[-.515,4.065,2.055]],[[-.6,0,1]],.03,.008,PALE)
    const fold=[[.411,4.655,2.236],[.413,4.518,2.203],[.312,4.572,2.11]]
    shut(look(S(fold),[-s,-.4,0]),GREY);shut(look(S([fold[0],fold[2],[.33,4.6,2.11]]),[0,-1,0]),GREY)
  }

  // The round light by which the command module could find Eagle in the dark.
  function beacon(){
    const from=[.004,5.002,2.224],out=[0,.03,1]
    spin([[.156,0],[.156,.012],[.148,.018],[.142,.018],[.14,.022],[.128,.022],[.126,.026],[.112,.026],[.104,.02],[.1,.006]],from,out,WHITE,40)
    // The glass is ribbed from side to side, not evenly.
    const n=low?5:9,row=i=>{const y=-.1+.2*(i+(i%n?.35*Math.sin(i*2.3):0))/n,x=Math.sqrt(Math.max(0,.0101-y*y));return [x,from[1]+y,from[2]+.012+(i%2)*.006]}
    for(let i=0;i<n;i++){const [a,b,c]=row(i),[d,e,f]=row(i+1);shut([[from[0]-a,b,c],[from[0]+a,b,c],[from[0]+d,e,f],[from[0]-d,e,f]],i%2?[.056,.041,.034]:[.085,.063,.053])}
    for(const [x,y] of [[-.27,5.016],[.279,5.006]]){spin([[.034,0],[.03,.012],[.018,.024],[0,.03]],[x,y,2.224],out,[.5,.46,.45],12);cap([x,y+.012,2.252],out,.008,DARK)}
    for(const [x,y] of [[-.091,5.184],[.108,5.187],[-.36,4.86],[.33,5.3],[-.3,5.42]])cap([x,y,2.228],out,.012,[.24,.19,.17])
    // An aerial that was used in flight, under an eight-sided cover.
    spin([[.062,0],[.062,.014],[.05,.04],[.03,.05],[0,.052]],[.182,5.449,2.204],out,[.045,.037,.036],8)
    amber(Array.from({length:17},(_,i)=>[.182+.067*Math.cos(i*Math.PI/8),5.449+.067*Math.sin(i*Math.PI/8),2.207]),out,.011,{every:.02,lift:.006,rag:1.4})
    // A crumpled hose runs up from it.
    wrap([[.215,5.49],[.18,5.53],[.13,5.565],[.095,5.6]].map(([x,y])=>[[x,y,2.216],[-.75,.65,0],.009]),{sides:6,deep:.003,size:.02,tint:mixed([.3,FOIL],[.4,BRONZE],[.3,DULL])})
  }

  // Everything round the hatch that does not swing: ceiling, frame, sill, rail.
  function fittings(){
    const down=unit([0,-.92,.42]),ceil=(x,z)=>[x,4.445+(z-1.72)*.43-(x+.4)*.03*(z-1.72)/.52,z]
    // It looks at ground that lies in the shadow of the lander, so it is dim.
    plate([ceil(.402,2.246),ceil(-.403,2.236),ceil(-.44,1.715),ceil(.44,1.715)],[.17,.14,.108],{bend:.004,size:.4,tint:(u,v)=>{const g=1+.06*Math.sin(u*9+v*4)+.05*Math.sin(v*13-u*3);return [.17*g,.14*g,.108*g]}})
    // The lip of the overhang, with a piece of crinkled tape.
    strap([[-.405,4.683,2.243],[.405,4.638,2.256]],[[0,.1,1]],.026,.012,[.5,.43,.34]);rivets([-.38,4.682,2.252],[.38,4.64,2.264],[0,.1,1],{gap:.19,size:.006,rgb:GREY})
    // The tape looks a little down, and so it mirrors bright ground.
    plate([[.13,4.628,2.246],[.41,4.611,2.248],[.41,4.657,2.268],[.13,4.674,2.266]],bare(),{rough:true,bend:.014,size:.03,step:.016,pin:.004,tint:mixed([.6,[.8,.78,.76]],[.4,DULL])})
    // Two channels with a slot, light in front and brown behind.
    for(const x of [-.163,.17]){
      const a=add(ceil(x,2.215),down,.004),b=add(ceil(x,1.735),down,.004),m=k=>add(mix(a,b,k),down,.007)
      strap([a,b],[down],.062,.014,[.036,.028,.026]);strap([m(.03),m(.66)],[down],.026,.004,[.11,.05,.028]);strap([m(.04),m(.27)],[down],.017,.009,[.3,.27,.25])
      for(const d of [-.025,.025])rivets(add(m(0),[d,0,0]),add(m(1),[d,0,0]),down,{gap:.055,size:.0035,rgb:[.2,.18,.165]})
    }
    for(const [z,x0,x1] of [[2.02,-.33,.37],[1.865,-.38,.4]])rivets(add(ceil(x0,z),down,.002),add(ceil(x1,z),down,.002),down,{gap:.032,size:.0032,rgb:[.3,.27,.235]})
    spin([[.047,0,[.045,.035,.032]],[.045,.008,[.045,.035,.032]],[.034,.012,[.2,.165,.1]],[.024,.012,[.2,.165,.1]],[.02,.004,COAL],[0,.004,COAL]],ceil(.075,1.918),down,COAL,14)
    // The frame of the opening, .82 m wide, with a black seal round it.
    const wall=(x,y,d=0)=>[x,y,1.72+(4.44-y)*.13+d],hole=(w,h,r,d)=>rounded([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(([x,y])=>wall(x+.01,y+4.075,d)),r)
    rim(rounded([[-.455,3.66],[.455,3.66],[.455,4.45],[-.455,4.45]].map(([x,y])=>wall(x,y)),.004),hole(.86,.76,.09,0),'panel_tan');rim(hole(.866,.766,.093,.008),hole(.826,.726,.076,.012),COAL)
    amber([wall(-.22,4.452,.004),wall(.44,4.452,.004)],[0,0,1],.014,{lift:.003});amber([wall(-.41,4.36,.014),wall(-.37,4.42,.014),wall(-.3,4.45,.014)],[0,0,1],.018,{lift:.003})
    // Behind it the cabin is a dark room.
    const room=[[-.41,3.7],[.43,3.7],[.43,4.45],[-.41,4.45]],shade=[.009,.009,.0095]
    for(let i=0;i<4;i++){const a=room[i],b=room[(i+1)%4];shut(look([wall(...a,-.005),wall(...b,-.005),[b[0],b[1],.95],[a[0],a[1],.95]],add([.01,4.07,0],[...mix([...a,0],[...b,0],.5)],-1)),shade)}
    shut(room.map(([x,y])=>[x,y,.96]),shade)
    // The sill, under more of the orange film.
    plate([[-.45,3.59,1.85],[.47,3.59,1.87],[.47,3.665,1.862],[-.45,3.665,1.842]],SILL[0][1],{bend:.014,size:.08,step:.04,pin:.02,rough:true,tint:mixed(...SILL)});plate(look([[-.45,3.665,1.842],[.47,3.665,1.862],[.455,3.69,1.815],[-.455,3.69,1.815]],[0,1,0]),SILL[1][1],{bend:.004,size:.1,step:.08,pin:.02,rough:true,tint:mixed(...SILL)})
    for(const x of [-.235,.191]){strap([[x-.045,3.64,1.872],[x+.045,3.64,1.875]],[[0,.3,1]],.014,.01,SILVER);strap([[x-.028,3.648,1.88],[x+.028,3.648,1.882]],[[0,.3,1]],.034,.012,BRIGHT)}
    // Under the hatch the cabin is black.
    plate([[-.62,3.5,1.72],[.62,3.5,1.72],[.53,3.6,1.84],[-.53,3.6,1.84]],black,{bend:.006});under(look([[-.66,3.5,1.7],[.66,3.5,1.7],[.66,3.47,.8],[-.66,3.47,.8]],[0,-1,0]))
    for(const [x,y] of [[-.02,3.555],[.36,3.545]])spin([[.04,-.01],[.036,.012],[.016,.035],[0,.04]],[x,y,1.8],[0,-.35,1],[.3,.28,.26],9)
    // The white rail that a hand finds first. It turns back over the roof.
    const rail=[[.524,3.64,1.858],[.486,4.056,2.113],[.437,4.539,2.268],[.391,4.975,2.27],[.312,5.7,2.245],[.33,5.84,2.232],[.37,5.915,2.19],[.413,5.937,2.136],[.398,6.005,1.296]]
    strap(rail.slice(0,5),[[.05,.4,1],[.05,.3,1],[.03,.05,1],[.03,.05,1]],.04,.013,WHITE);strap(rail.slice(4),[[.1,.3,1],[-.1,.7,1],[0,1,.6],[0,1,0]],.04,.013,WHITE)
    for(const [i,k] of [[2,0],[1,.02],[0,.04],[3,.02]]){const a=mix(rail[i],rail[i+1],k);for(const x of [-.009,.009])for(const y of [0,.028])cap(add(a,[x,y,.0085]),[.03,.1,1],.0035,GREY)}
    for(const [a,b] of [[[.392,4.97,2.262],[.392,4.97,2.24]],[[.435,4.55,2.26],[.42,4.58,2.225]],[[.35,5.35,2.25],[.35,5.35,2.21]],[[.4,5.96,1.8],[.4,5.88,1.8]],[[.398,6,1.32],[.42,5.93,1.32]]])rod(a,b,.009,GREY,6)
    // Under it stands a white frame, which the Sun catches from behind.
    const w1=[.405,5.93,2.06],w2=[.4,5.79,2.02],w3=[.4,5.88,1.68],w4=[.4,5.96,1.68]
    strap([w1,w2,w3],[[1,0,0]],.05,.012,WHITE);strap([w2,mix(w1,w4,.55)],[[1,0,0]],.035,.012,WHITE);strap([mix(w1,w2,.4),w3],[[1,0,0]],.02,.012,WHITE)
  }

  // --- Four groups of four small rockets -------------------------------------
  function thrusters(){
    // The housing seen from above, from the body out, round its end and back:
    // across, along, then the heights of its lower edge, its taped seam and its
    // lid. Measured aft on crew right and in front on crew left, then mirrored.
    const aft=[[1.297,1.777,4.14,4.6,5.02],[1.583,1.838,4.44,4.588,4.79],[1.67,1.9,4.43,4.578,4.8],[1.82,1.82,4.45,4.57,4.815],[1.9,1.67,4.43,4.578,4.8],[1.838,1.583,4.44,4.588,4.79],[1.36,1.2,4.3,4.62,4.9]]
    const front=[[1.305,1.74,4.364,4.577,4.68],[1.505,1.765,4.452,4.597,4.77],[1.6,1.83,4.425,4.575,4.775],[1.752,1.793,4.42,4.55,4.785],[1.832,1.643,4.4,4.548,4.77],[1.77,1.556,4.41,4.558,4.76],[1.3,1.173,4.45,4.62,4.8]]
    const hot=like('rcs_nozzle','bell',[.33,.27,.235],.3),steel=like('rcs_nozzle','steel',[.27,.32,.36],.3)
    for(const sx of [1,-1])for(const sz of [1,-1]){
      const ahead=sz>0,plan=ahead?sx>0?front:[[1.328,...front[0].slice(1)],...front.slice(1)]:aft,near=sx>0?1.195:1.237
      const M=p=>[sx*p[0],p[1],sz*p[2]],P=(i,h)=>M([plan[i][0],plan[i][h],plan[i][1]]),dark=ahead?black:'panel_lavender',heart=M([1.6,4.6,1.5])
      const outward=l=>look(l,add([0,1,2].map(i=>l.reduce((s,a)=>s+a[i],0)/l.length),heart,-1)),normal=(a,b)=>{const n=unit(cross(add(b,a,-1),[0,1,0]));return dot(n,add(a,heart,-1))<0?n.map(v=>-v):n}
      for(let i=0;i<6;i++){
        plate(outward([P(i,3),P(i+1,3),P(i+1,4),P(i,4)]),i===5?black:dark,{bend:.006,size:.2,pin:.03})
        // The outer face of the aft groups is gathered in upright pleats.
        crumple(outward([P(i,2),P(i+1,2),P(i+1,3),P(i,3)]),{step:ahead?.026:.03,more:!ahead&&i===3?(u=>.012*Math.abs((u*6)%1-.5)):null})
        amber([P(i,3),P(i+1,3)],normal(P(i,3),P(i+1,3)),ahead?.006:.009);if(i<4)amber([P(i,2),P(i+1,2)],normal(P(i,2),P(i+1,2)),ahead?.006:.011,{lift:.008,rag:1.2})
      }
      const lid=[0,1,2,3,4,5,6].map(i=>P(i,4));plate(look([lid[0],lid[1],lid[5],lid[6]],[0,1,0]),dark,{bend:.006});shut(look([lid[1],lid[2],lid[3],lid[4],lid[5]],[0,1,0]),dark)
      // Below, foil runs down to the frame of the deflector and back up to the body.
      const deep=M(ahead?[1.565,4.28,1.67]:[1.58,4.24,1.62]),body=M(ahead?[1.2,4.52,1.15]:[1.5,4.3,1.31]),lip=ahead?M([1.21,4.24,1.7]):P(0,2),below=(l,way=[0,-1,sz*.4])=>crumple(look(l,way),{step:ahead?.036:.042,bend:.02,size:.07},ahead?satin:burnt)
      for(let i=ahead?1:0;i<5;i++)below([P(i,2),P(i+1,2),deep])
      below([lip,deep,body],[0,-1,-sz*.4])
      if(ahead)below([deep,P(5,2),P(6,2),body],[0,-1,-sz*.2])
      else{
        // Its inner end stops short of the body. A mauve sheet closes the gap.
        const inner=M([1.6,4.4,1.235]);below([deep,P(5,2),inner,body],[0,-1,-sz*.2]);shut(look([body,inner,M([1.353,4.454,.838])],[0,-1,0]),[.13,.09,.085])
        // Pale blue labels on its outer corner, and a few small ones behind.
        const a=P(2,3),b=P(3,3),n=normal(a,b),e=unit(add(b,a,-1)),label=(k,y,w,h,rgb)=>{const c=add(add(mix(a,b,k),n,.016),[0,y,0]);shut(look([[-w,-h],[w,-h],[w,h],[-w,h]].map(([d,g])=>add(add(c,e,d/2),[0,g/2,0])),n),rgb)}
        label(.52,.1,.045,.062,[.028,.042,.07]);label(.55,-.075,.045,.066,[.03,.045,.076]);label(.2,.17,.02,.03,PALE)
        for(const [x,y,z] of [[1.38,4.9,1.8],[1.4,4.72,1.805]])shut(look([[-.012,-.016],[.012,-.016],[.012,.016],[-.012,.016]].map(([a,b])=>M([x+a,y+b,z+a*.2+.014])),[0,0,sz]),[.14,.16,.2])
      }
      amber([P(0,2),P(0,3)],[0,0,sz])
      if(ahead){
        // In front the foil goes on to the cabin, and its lower edge hangs free.
        // On crew right it is torn into pieces.
        const a=M([near,4.285,1.715]),b=M([near,4.575,1.705]),c=P(0,2),d=P(0,3)
        for(const [i,j] of sx>0?[[0,1]]:[[.05,.3],[.36,.5],[.55,.7],[.78,1]])crumple(look([mix(a,b,i),mix(c,d,i),mix(c,d,j),mix(a,b,j)],[0,0,1]),{step:.024})
        amber([a,b],[0,0,1],.007)
        below([lip,deep,P(1,2),P(0,2)]);below([lip,P(0,2),a]);below([a,lip,body,M([near-.005,4.52,1.15])],[0,-1,-.4])
        // Amber stains round the lower bell and along the edge.
        for(const [x,y,z,l] of [[1.6,4.33,1.75,.07],[1.68,4.35,1.72,.055],[1.42,4.36,1.735,.08],[1.5,4.3,1.7,.05]])dent(M([x,y,z]),unit(M([.1,-1,.5])),M([1,.1,.2]),l,STAIN,2.6)
        shut(look([b,d,M([plan[0][0],4.665,1.735]),M([near+.035,4.65,1.64])],[0,0,1]),black);shut(look([d,P(6,3),P(6,4),P(0,4)],[-sx,0,0]),black)
        for(const [x,y,z] of [[1.331,4.626,1.752],[1.489,4.64,1.768],[1.68,4.63,1.82]])rod(M([x,y-.03,z]),M([x,y+.025,z]),.012,PALE,6)
      }
      const bells=ahead?[[1.638,sx>0?4.785:4.82,1.7],[1.627,4.39,1.705],[1.53,4.605,1.765],[1.742,4.6,1.585]]:[[1.705,4.835,1.715],[1.707,4.412,1.719],[1.585,4.632,1.808],[1.808,4.63,1.61]]
      bells.forEach((a,i)=>nozzle(M(a),[[0,1,0],[0,-1,0],[0,.03,sz],[sx,.03,0]][i],ahead?hot:steel,!ahead&&i===2))
    }
  }
  // One bell, 146 mm across its mouth, with fine ribs. Heat has coloured it, each
  // in its own way. The Sun looks into those that point aft.
  function nozzle(from,way,what,lit){
    const n=low?2:quality==='high'?8:4,l=.176,out=[],inside=[],end=lit?[.17,.17,.145]:[.03,.027,.025]
    for(let i=0;i<=n;i++){const k=i/n,r=.0225+.0505*k**.8;out.push([r,l*k]);inside.push([r-.003,l*k,mix(lit?[.05,.048,.04]:COAL,end,k)])}
    spin([[.036,-.05],[.036,-.014],[.024,-.01],[.024,.004]],from,way,[.05,.042,.04],8)
    spin([...out,[.0755,l+.001]],from,way,what,18,0,roll()*.05-.055);spin([[.0755,l+.001,[.3,.27,.24]],...inside.reverse(),[0,.004,COAL]],from,way,COAL,18)
  }

  // --- On the roof -----------------------------------------------------------
  // The tunnel to the command module, a small window beside it, and the white
  // cross that was lined up on when the ships met again.
  function roof(){
    spin([[.47,-.02],[.47,.05],[.455,.066],[.42,.066],[.4,.045],[.4,0]],[0,6.135,0],[0,1,0],PALE,28);spin([[.4,.01],[.2,.04],[0,.05]],[0,6.135,0],[0,1,0],[.09,.085,.08],20)
    const a=[.392,5.73,2.0],n=face(a,[.94,5.32,1.378],[.54,5.635,.81]),on=(x,z,d)=>add([x,a[1]-((x-a[0])*n[0]+(z-a[2])*n[2])/n[1],z],n,d)
    const frame=(w,l,d)=>rounded([[.62-w,1.12+l],[.62+w,1.12+l],[.62+w,1.12-l],[.62-w,1.12-l]].map(([x,z])=>on(x,z,d)),.02)
    rim(frame(.09,.19,.012),frame(.0635,.16,.024),[.1,.09,.085]);shut(frame(.0635,.16,.016),COAL);shut(frame(.0635,.16,.02),'window_glass')
    const foot=[1.21,5.888,-.012],t=[1.205,6.2,-.03],s=unit([.52,.855,0]),post=add(t,foot,-1),arm=add(foot,post,.87)
    spin([[.066,0],[.066,.012],[.05,.03],[.016,.04]],add(foot,s,-.012),s,PALE,14);rod(foot,t,.011,WHITE,8);ball(t,.015)
    rod(add(arm,[.03,0,0]),add(arm,[-.15,0,0]),.008,WHITE,6);rod(add(foot,post,.6),add(arm,[-.09,0,0]),.007,WHITE,6);rod(add(arm,[0,0,.055]),add(arm,[0,0,-.055]),.006,WHITE,6)
  }

  function aerials(){
    const film=mixed([.6,[.4,.2,.09]],[.25,STAIN],[.15,[.5,.36,.24]])
    vhf([1.354,6.101,.685],[.817,.5,.286],[.066,-.234,.236],.11,[[[1.113,5.906,.721],.044],[[1.242,5.827,.737],.036],[[.79,6.12,.3],.026]],film)
    vhf([-.705,6.055,-1.385],[-.473,.496,-.729],[-.268,-.228,.018],.17,[[[-.5,6.07,-.85],.028],[[-.25,5.52,-.84],.03],[[-.5,5.47,-1.15],.042,film]],film)
    // A flap of brown film stands on the roof behind the aft one.
    for(const way of [1,-1])shut(look([[-.5,6.05,-.95],[-.62,6.05,-.97],[-.57,6.15,-.965]],[0,0,way]),[.27,.17,.11])
    // The aerial for the walk: a mast with a cone of thin wires, opened from inside.
    const foot=[.327,5.98,-.95],tip=[.309,7.1,-1.005],up=unit(add(tip,foot,-1)),m=h=>add(foot,up,h),x=unit(cross(up,[0,0,1])),y=cross(up,x),n=low?6:12,hoop=(a,r,h)=>add(add(m(h),x,Math.cos(a)*r),y,Math.sin(a)*r)
    rod(m(0),m(.6),.012,[.45,.45,.46],8);rod(m(.6),tip,.0085,[.5,.5,.51],7);ball(tip,.013,PALE);spin([[.02,-.02],[.02,.02],[0,.025]],m(.6),up,GREY,8);spin([[.017,-.015],[.017,.015],[0,.02]],m(.95),up,GREY,8)
    for(let i=0;i<n;i++){const a=i/n*Math.PI*2,b=(i+1)/n*Math.PI*2,c=(a+b)/2;rod(hoop(a,.012,.955),hoop(a,.066,.7),.0016,PALE,3);rod(hoop(a,.05,.775),hoop(b,.05,.775),.0014,PALE,3);rod(hoop(a,.066,.7),hoop(c,.066,.685),.0014,PALE,3);rod(hoop(c,.066,.685),hoop(b,.066,.7),.0014,PALE,3)}
    box([.31,6.0,-.905],square,.17,.05,.09,bare([.7,.69,.67]));box([.31,6.03,-.905],square,.19,.012,.11,PALE);box([.31,5.965,-.895],square,.13,.03,.06,DARK)
    radar();mount()
  }
  // One of the two aerials for talking in flight: two crossed rods 70 cm long
  // with white balls on their ends, and over them a post with four bent blades.
  // Its head and its legs are wrapped in foil of many tones, with a collar of
  // brown film. 'half' is half of the first rod, 'back' the length of the head.
  function vhf(m,way,half,back,legs,film){
    way=unit(way);half=add(half,way,-dot(half,way))
    const other=cross(way,half),x=unit(half),y=cross(way,x),p=(u,v,w)=>add(add(add(m,x,u),y,v),way,w),k=low?3:7
    wrap([[-.02-back,.042],[-.02-back*.6,.058],[-.055,.064],[-.02,.066]].map(([h,r])=>[p(0,0,h),way,r]),{rows:2});wrap([[-.06,.069],[-.035,.074],[-.018,.071]].map(([h,r])=>[p(0,0,h),way,r]),{tint:film})
    for(const [g,r,tint] of legs){const a=p(0,0,-.01-back),w=add(g,a,-1);wrap([0,.25,.5,.75,1].map((q,i)=>[add(a,w,q),unit(w),r*(i%2?.9:1.08)]),{sides:8,rows:Math.max(1,Math.round(Math.hypot(...w)/.16)),deep:r*.25,size:.035,tint})}
    // The long rods, and a thin plate under a small box.
    for(const h of [half,other]){rod(add(m,h),add(m,h,-1),.0036,[.2,.17,.17],4);ball(add(m,h),.0135);ball(add(m,h,-1),.0135)}
    spin([[0,-.012],[.07,-.012],[.07,-.007],[0,-.007]],m,way,[.16,.13,.15],14);box(p(0,0,.018),[x,y,way],.075,.062,.045,PALE)
    // The post carries a small plate with a thin bar across.
    rod(p(0,0,.04),p(0,0,.14),.0095,WHITE,7);box(p(0,0,.142),[x,y,way],.062,.024,.008,WHITE);rod(p(-.082,0,.146),p(.082,0,.146),.0035,[.3,.28,.28],4)
    // Blades: narrow at their foot, bowed out by nine centimetres, joined at the post.
    for(let i=0;i<4;i++){
      const t=i*Math.PI/2+.7,c=Math.cos(t),d=Math.sin(t),radial=add([0,0,0],add(x.map(v=>v*c),y,d)),flat=cross(way,radial),at=q=>add(p(0,0,.035+.1*q),radial,.022+.092*Math.sin(q*Math.PI*.9))
      for(const s of [1,-1])weave((u,v)=>add(at(v),flat,s*(u-.5)*(.004+.006*Math.sin(v*Math.PI))),1,k,[.27,.26,.27])
    }
  }

  // The rendezvous radar, as it was parked: two dark legs, and a dish that
  // looks up past the front of the cabin.
  function radar(){
    const leg=(l,w,t=.03)=>strap(l,[[0,.1,1]],w,t,[.036,.029,.028])
    leg([[.03,5.6,2.16],[-.225,6.3,2.2]],.07);leg([[.2,5.6,2.17],[.235,6.3,2.18]],.06);leg([[-.235,6.25,2.18],[.24,6.29,2.18]],.04);leg([[-.04,6.24,2.15],[.19,5.86,2.13]],.03);leg([[.1,5.62,2.1],[-.02,5.95,2]],.045)
    // Bundles of cable in crumpled foil. The thickest lies along the roof.
    for(const [a,b,r] of [[[-.055,6.19,1.75],[.075,6.25,2.14],.056],[[.29,6.17,2.17],[.32,5.97,2.12],.03],[[-.19,6.24,2.2],[-.13,6.1,2.12],.026]]){const w=add(b,a,-1),l=unit(w);wrap([0,.25,.5,.75,1].map((q,i)=>[add(a,w,q),l,r*(i%2?1.06:.94)]),{sides:12,rows:3,deep:r*.22,size:.035,tint:mixed([.6,FOIL],[.4,[.42,.4,.39]])})}
    spin([[.052,.004],[0,.004]],[-.055,6.19,1.75],[-.3,-.1,-.95],[.27,.23,.185],10)
    box([0,6.335,2.27],square,.36,.12,.2,[.05,.042,.04]);box([.1,6.27,2.42],square,.15,.1,.26,[.06,.05,.047]);box([-.24,6.3,2.24],square,.08,.08,.1,bare([.72,.71,.69]))
    const c=[0,6.405,2.545],way=unit([0,.98,.19]),R=.305,D=.125,back=[],inner=[],n=low?4:7
    for(let i=0;i<=n;i++){const r=i/n;back.push([Math.max(.02,R*r),D*r*r-D,[.05,.043,.042]]);inner.push([R*r*.985,D*r*r-D+.006,[.075,.066,.064]])}
    spin([[.07,-D-.07,DARK],[.09,-D-.01,DARK],...back,[R+.003,.004,[.26,.23,.21]],...inner.reverse()],c,way,WHITE,26)
    // Four thin struts carry the small mirror in front of the dish.
    const [x,y]=frame(way),q=(u,v,w)=>add(add(add(c,x,u),y,v),way,w)
    for(const [u,v] of [[1,1],[-1,1],[1,-1],[-1,-1]])rod(q(u*.12,v*.12,-.1),q(u*.02,v*.02,.12),.0055,[.3,.27,.25],4)
    spin([[.02,-.03],[.045,-.012],[.045,.006],[0,.012]],q(0,0,.135),way,PALE,10)
  }

  // What carries the steerable dish, out on the crew's right, as AS11-40-5922
  // shows it from below: three legs in foil, a head, a bellows of ten silver ribs
  // that droops from it, two arms, and a box with cooling fins.
  function mount(){
    for(const [top,foot,r] of [[[-1.66,6.072,-.09],[-1.37,5.8,-.475],.034],[[-1.66,6.035,-.05],[-1.37,5.787,-.23],.054],[[-1.66,6.05,.04],[-1.37,5.803,.265],.046]]){
      const way=add(foot,top,-1),l=Math.hypot(...way);wrap([0,.35,.7,1].map((k,i)=>[add(top,way,k),way,r*(i%2?1.02:.9)]),{rows:4,sides:9,deep:r*.22,size:.035})
      spin([[r*.3,-.03],[r,-.02],[r*1.05,.02]],top,way,[.17,.075,.022],9,.12);spin([[r*.97,-.008],[r*1.03,0],[r*.97,.008]],add(top,way,.86),way,RUST,9,.1)
    }
    // The head is a crumpled sleeve that widens and turns outward. From it droops
    // a white boot with ten ribs.
    const neck=[[[-1.65,6.03,-.03],[-.72,.69,.03],.05],[[-1.69,6.08,-.025],[-.72,.65,.1],.062],[[-1.73,6.115,-.022],[-.8,.4,.4],.072],[[-1.772,6.14,-.018],[-.67,-.09,.74],.074]];wrap(neck,{sides:12,rows:3,size:.04})
    spin([[.074,-.012],[.078,0],[.072,.006],[.02,.008],[0,.008]],neck[3][0],neck[3][1],AMBER,12,.08)
    const rib=k=>[-1.83-.054*k,6.178-.305*k-.014*k*k,.019-.091*k+.044*k*k],n=low?6:10
    for(let i=0;i<n;i++){const k=i/(n-1),w=k<.55?.066-.012*k:.052-.05*(k-.55),h=.33/n;spin([[w*.55,-h*.5,[.12,.11,.115]],[w*.86,-h*.42,[.2,.19,.19]],[w,-h*.15,BRIGHT],[w,h*.15,BRIGHT],[w*.86,h*.42,[.2,.19,.19]],[w*.55,h*.5,[.12,.11,.115]]],rib(k),[.6-.1*k,-.68,.3+.16*k],BRIGHT,11)}
    // The box: a dark back, fins across it, and three bars that catch the Sun
    // between them. In its gap hangs a small ribbed cylinder.
    const m=[-1.95,5.743,.171],long=unit([-.243,-.055,.144]),wide=unit([.105,-.037,.163]),up=unit(cross(long,wide)),q=(l,w,h)=>add(add(add(m,long,l),wide,w),up,h),N=low?6:11
    box(q(0,.03,.045),[long,wide,up],.29,.26,.05,[.06,.05,.054])
    for(let i=0;i<N;i++){const l=(i/(N-1)-.5)*.285;if(!low&&Math.abs(l)<.02)continue;box(q(l,.032,-.004),[long,wide,up],.004,.265,.055,[.065,.05,.048])}
    for(const w of [-.099,-.03,.085])for(const [a,b] of w<-.05?[[-.145,-.01],[.02,.145]]:[[-.145,-.03],[.035,.145]])rod(q(a,w,-.012),q(b,w,-.012),.0055,bare([.85,.84,.8]),6)
    const tin=[[.012,-.008,GREY]];for(let i=0;i<7;i++)tin.push([.026,i*.02,[.85,.84,.8]],[.019,i*.02+.01,[.12,.11,.11]]);spin(tin,q(0,.03,-.03),wide,bare(),10);ball(q(0,.01,-.03),.017,[.4,.3,.28])
    // The arms run from the box to the back of the dish.
    strap([q(.05,-.08,.05),[-2.09,5.805,.052],[-2.15,5.862,-.008],[-2.27,5.96,-.14]],[[-.5,-.6,-.6]],.038,.012,[.3,.2,.15]);strap([q(-.09,-.08,.05),[-2.02,5.82,-.047],[-2.11,5.875,-.145],[-2.26,5.92,-.3]],[[-.5,-.6,-.6]],.03,.014,[.1,.07,.065])
    spin([[.03,-.05],[.052,-.035],[.052,.035],[.03,.05]],[-2.285,5.88,-.341],[1,0,.29],GREY,10);for(const a of [[-2.2,5.84,-.2],[-1.99,5.82,.02]])ball(a,.013)
  }
  // The dish itself turns, so it is a piece of its own. Its middle is the hub.
  function steerable(){
    const holder=new T.Group(),R=.335,D=.11,H=.245,back=[],inner=[],n=low?4:8
    for(let i=0;i<=n;i++){const r=i/n;back.push([Math.max(.03,R*r),H+D*r*r-D,[.3,.27,.255]]);inner.push([R*r*.985,H+D*r*r-D+.007,[.5,.47,.43]])}
    spin([[.05,0,GREY],[.07,H-D-.03,GREY],[.05,H-D-.004,GREY],...back,[R+.003,H+.005,FOIL],...inner.reverse()],[0,0,0],[0,1,0],bare(),36)
    // Its small feed stands on a stem where the dish gathers the beam.
    const f=H+.14
    rod([0,H-D,0],[.025,f-.03,-.01],.0125,bare(),8);spin([[.018,-.045],[.058,-.036],[.067,-.03],[.067,.03],[.06,.037],[0,.037]],[.03,f,-.012],[.12,1,-.05],bare([.8,.79,.76]),16)
    for(const s of [1,-1])box([s*.2,H-.012,.262],square,.05,.006,.012,bare([.55,.45,.2]))
    // Its back is satin metal, dark against the sky and pale above the ground.
    close(holder);holder.position.set(...DISH);goes.add(holder);return {holder,H}
  }

  // --- Four curved sheets that keep the lower rockets from scorching the legs
  // They belong to the descent stage and stayed on the Moon. The two in front
  // hang a little closer to the body and are drawn in at their sides.
  function deflectors(){
    const aft={foot:[[1.58,3.165,2.045],[2.045,3.14,1.62]],head:[[1.49,4.23,1.81],[1.82,4.17,1.53]],bow:0,U:[1.52,4.19,1.55],J:[1.66,3.09,1.7],
      ends:[[1.94,3.29,.86],[.85,3.29,1.99],[1.95,3.16,.85],[.82,3.16,2],[1.97,2.85,.86],[.85,2.85,2]]}
    const fore={foot:[[1.548,3.147,2.012],[2.004,3.133,1.545]],head:[[1.474,4.223,1.707],[1.79,4.17,1.45]],bow:.037,U:[1.56,4.233,1.494],J:[1.67,3.1,1.665],
      ends:[[1.926,3.281,.883],[.873,3.296,1.922],[1.893,3.095,.911],[.887,3.141,1.974],[1.9,2.8,.966],[.86,2.83,2.01]]}
    const sheet=like('deflector_sheet','deflector',[.034,.0295,.034],.7)
    for(const sx of [1,-1])for(const sz of [1,-1]){
      const {foot,head,bow,U,J,ends}=sz>0?fore:aft,M=p=>[sx*p[0],p[1],sz*p[2]],odd=sx*sz<0,wave=folds(seed+=3,{size:.16,depth:.02}),fine=folds(seed+=3,{size:.05,depth:.007}),k0=roll()*5
      // A round line from a to b that bends 'deep' toward the ship.
      const arc=([a,b],deep)=>{const c=mix(a,b,.5),half=far(a,b)/2,R=(half*half+deep*deep)/(2*deep),m=Math.asin(Math.min(1,half/R)),e=unit(add(b,a,-1)),n=unit([-c[0],0,-c[2]]);return u=>{const t=(u*2-1)*m,i=R*Math.sin(t),j=R*Math.cos(t)-R+deep;return [c[0]+e[0]*i+n[0]*j,c[1]+e[1]*i,c[2]+e[2]*i+n[2]*j]}}
      const below=arc(foot,.145),above=arc(head,.125)
      const on=(u,v)=>{const a=below(u),b=above(u),d=bow*Math.sin(Math.PI*Math.min(1,v*1.1));return [a[0]+(b[0]-a[0])*v-d*(1-u),a[1]+(b[1]-a[1])*v,a[2]+(b[2]-a[2])*v-d*u]},how={uv:[.03,.03,.45,.45]}
      // It hangs like cloth: long folds that run from edge to edge.
      const cloth=(u,v,d)=>{const [x,y,z]=on(u,v),l=Math.hypot(x,z),k=(d+ease(Math.min(u,1-u,v,1-v)*8)*(wave(u*.72+k0,v*.33)+fine(u*.45+k0,v*1.1)+.008*Math.sin(u*17+v*2+k0)))/l;return [sx*x*(1+k),y,sz*z*(1+k)]}
      const nu=low?8:quality==='high'?34:24,nv=low?5:quality==='high'?34:22
      weave((u,v)=>cloth(odd?u:1-u,v,0),nu,nv,sheet,how);weave((u,v)=>cloth(odd?1-u:u,v,-.006),nu,nv>>1,sheet,how)
      // White rivets run closely along its edges.
      const line=(f,n)=>{for(let i=0;i<=n;i++){const [u,v]=f(i/n),a=on(u,v),o=unit([a[0],0,a[2]]);for(const d of [1,-1])cap(M(add(a,o,d>0?.002:-.008)),M(o.map(x=>x*d)),.0044,[.34,.33,.31])}}
      if(!low){line(t=>[.018,t],38);line(t=>[.982,t],38);line(t=>[t,.014],22)}
      // A pale curved rib with pointed ends holds the lower edge, a small one the upper.
      const rib=(e,h,out)=>weave((u,v)=>{const a=add(e(odd===out>0?u:1-u),[0,1,0],(v-.4)*h*(.25+.75*Math.sin(Math.PI*u))),n=unit([a[0],0,a[2]]);return M(add(a,n,out>0?-.004:-.016))},low?6:12,1,[.3,.245,.21])
      rib(below,.05,-1);rib(below,.05,1);rib(above,.035,-1)
      for(const u of [0,1])box(M(add(below(u),[0,1,0],.006)),square,.024,.028,.024,PALE)
      // The frame of tubes: a spine, and six struts to the corners below.
      const u=M(U),j=M(J),tube=(a,b,r=.0172)=>{rod(a,b,r,[.32,.315,.32],9);for(const [p,q] of [[a,b],[b,a]])spin([[r*.55,-.012],[r*1.22,.022],[r*1.18,.05],[r,.056]],p,add(q,p,-1),[.2,.185,.185],7)}
      tube(u,j,.014)
      ends.forEach((b,i)=>{const a=i<2?u:j;tube(a,M(b));spin([[.021,0],[.026,.02],[.022,.05]],M(b),add(a,M(b),-1),i%3?[.055,.045,.043]:AMBER,7)})
      spin([[.03,-.03],[.034,0],[.026,.035],[0,.04]],j,[sx*.4,-.3,sz*.4],[.24,.215,.2],8);spin([[.024,-.025],[.026,0],[.02,.03],[0,.034]],u,[0,1,0],[.3,.28,.26],8)
    }
  }

  // --- The door --------------------------------------------------------------
  // Two shades of tan, labels in silver tape, a round valve. It turns on the
  // crew's right, into the cabin.
  function swing(){
    const pivot=new T.Group(),X=.41,shape=(d,k=0)=>rounded([[.01+k,-.355+k],[.81-k,-.355+k],[.81-k,.355-k],[.01+k,.355-k]].map(([x,y])=>[x,y,d]),.075),front=[0,0,1]
    const edge=shape(0),back=shape(-.03);shut(shape(.018,.004),[.32,.275,.215]);shut([...back].reverse(),GREY);rim(edge,shape(.018,.004),[.2,.17,.14])
    edge.forEach((a,i)=>{const j=(i+1)%edge.length;shut([edge[j],a,back[i],back[j]],[.16,.14,.13])})
    shut([[.5,-.34,.02],[.78,-.34,.02],[.78,.34,.02],[.5,.34,.02]],[.33,.3,.27])
    const on=(x,y)=>[x+X,y-4.07,.02]
    spin([[.1,0],[.1,.01],[.085,.014],[.08,.004],[.05,.012],[.03,.004],[0,.006]],on(-.262,4.181),front,[.24,.17,.09],16,.05);spin([[.106,0],[.106,.008],[.097,.013]],on(-.262,4.181),front,SILVER,20)
    spin([[.128,0],[.128,.007],[.112,.011],[0,.008]],on(.316,3.966),front,[.08,.028,.02],20)
    for(const [x0,y0,x1,y1] of [[-.142,4.253,-.007,4.241],[-.111,4.179,.069,4.159],[.093,4.053,.236,4.037],[.068,3.998,.241,3.968]])tape([on(x0,y0),on(x1,y1)],front,.024,[.21,.2,.2],{lift:.004})
    close(pivot);pivot.position.set(-X,4.07,1.755);goes.add(pivot);return pivot
  }

  // --- The clock --------------------------------------------------------------
  const earth=new T.Vector3(),flat=new T.Quaternion(),up=new T.Vector3(0,1,0);let shown=''
  function time(t){
    const here=t>=LANDING,flying=t<LIFTOFF,k=(from,length)=>ease((t-from)/length)
    stays.visible=here;goes.visible=here&&flying
    // The hatch opens inward, is drawn nearly shut, and closes behind the crew.
    hatch.rotation.y=1.5*k(HATCH,20)-1.34*k(AJAR,15)-.16*k(INSIDE-12,12)
    if(sky?.earth){
      group.getWorldQuaternion(flat).invert();earth.copy(sky.earth).applyQuaternion(flat).normalize()
      dish.holder.quaternion.setFromUnitVectors(up,earth);dish.holder.position.set(...DISH).addScaledVector(earth,-dish.H)
    }
    if(shown!==here+'|'+flying){shown=here+'|'+flying;sun?.touch?.()}
  }

  const about=(id,[x,y,z],r,name,line,source,kind='photographed',rest)=>{const p=at(x,y,z);return {id,x:p.x,y:p.y,z:p.z,r,name,line,source,kind,until:LIFTOFF,...rest}}
  const news='Apollo News Reference, Lunar Module, Grumman 1969',walk=(...n)=>'AS11-40-'+n.join(', ')
  const spots=[
    about('window',[.61,5.12,1.63],.4,'Window','Through two of these triangles, each about a fifth of a square metre, two people looked down for a place to land; coated glass turns the sunlit ground pale blue.',walk(5863,5866,5872)+'; '+news),
    about('hatch',[0,4.07,1.8],.5,'Front hatch','A door about 80 centimetres square: it opened at 109:07:33, and half an hour later it was drawn nearly shut.',walk(5862,5866,5867)+'; Apollo 11 Lunar Surface Journal'),
    about('tracking-light',[0,5,2.24],.2,'Tracking light','A lamp that flashed in the dark so that the command module could find Eagle from far away; here it is off.',walk(5862,5866)+'; '+news),
    about('thrusters',[-1.7,4.62,-1.72],.4,'Thrusters','Sixteen small rockets in groups of four turned Eagle and held it level; heat has coloured their bells.',walk(5862,5923,5924)+'; bell 146 mm across: enginehistory.org, RPE 9.45'),
    about('steerable-dish',[-2.32,6.1,-.24],.4,'Steerable antenna','This dish, 66 centimetres wide, is turned to the Earth and followed it by itself.',walk(5866,5872,5923)+'; NASA NTRS 19720023255'),
    about('rendezvous-radar',[0,6.4,2.5],.4,'Rendezvous radar','Parked looking up, this dish of 61 centimetres would find the command module again on the way home.',walk(5866,5872)+'; NASA TN D-6849'),
    about('eva-antenna',[.31,6.8,-.99],.3,'Antenna for the walk','It caught the small radios in the suits, and Eagle passed them on to the Earth.',walk(5872,5927,5947)+'; '+news),
    about('docking-target',[1.2,6.05,-.02],.3,'Docking target','A white cross on a post: seen from the command module it showed whether the two ships stood in line.',walk(5927,5947)+'; '+news),
    about('plume-deflector',[-1.8,3.7,-1.8],.5,'Plume deflector','Curved sheets kept the hot gas of the lower rockets off the descent stage, and stayed on the Moon with it.',walk(5862,5924,5927),'photographed',{until:undefined})
  ]
  return {time,spots}
}
